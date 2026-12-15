import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import {
  chmod,
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { z } from 'zod'
import { writeJsonAtomic } from '../../store/atomic-json'
import { withPersistenceLock } from '../../store/persistence/io'
import { assertValidVideoProject } from '../commands'
import {
  DIRECTOR_NOTES_FILE,
  directorNotesDocumentSchema,
} from '../director-notes'
import { resolveLinkedVideo } from '../linked-media'
import {
  PRODUCTION_INDEX_FILE,
  inferArtifactFormat,
  isDisallowedArtifactPath,
  productionIndexSchema,
} from '../production-artifacts'
import { portableDigest } from '../project-layout'
import {
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  projectManifestSchema,
} from '../project-manifest'
import {
  TIMELINE_FILE,
  VIDEO_PROJECT_MANIFEST_FILES,
} from '../project-store/manifest-format'
import {
  active,
  digest,
  fail,
  ledgerIdentity,
  loadTasks,
  own,
  reviewLedgerSchema,
  type Ledger,
} from '../review/tasks'
import { videoProjectSchema, type VideoProjectResult } from '../types'
import { blob } from './files'
import { carryTakes } from './takes'

const taskFile = '.cutroom/review-tasks.json'
const manifestFile = 'archive.json'
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const schema = z.strictObject({
  schemaVersion: z.literal(1),
  project: videoProjectSchema,
  metadata: projectManifestSchema.optional(),
  notes: directorNotesDocumentSchema.optional(),
  documents: productionIndexSchema.optional(),
  ledger: reviewLedgerSchema,
  files: z
    .array(
      z.strictObject({
        path: z.string().min(1).max(4096),
        sha256: hash,
        bytes: z.number().int().positive(),
      }),
    )
    .max(100_000),
})
type Archive = z.infer<typeof schema>
type Entry = Archive['files'][number]
type Need = { path: string; sha256?: string; bytes?: number; label: string }
const bad = (message: string): never => fail(message, 'archive_invalid')
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex')
const missing = (cause: NodeJS.ErrnoException) => {
  if (cause.code !== 'ENOENT') throw cause
  return undefined
}

async function regular(path: string, limit: number) {
  const info = await lstat(path).catch(missing)
  if (!info?.isFile() || info.size > limit || (await realpath(path)) !== path)
    return bad('归档记录缺失、过大或经过链接：' + basename(path))
  return readFile(path)
}

async function optionalRecord<T>(
  root: string,
  file: string,
  shape: z.ZodType<T>,
) {
  const path = join(root, file)
  if (!(await lstat(path).catch(missing))) return undefined
  return shape.parse(
    JSON.parse((await regular(path, 16 * 1024 * 1024)).toString()),
  )
}

function checkName(path: string) {
  const parts = path.split('/')
  if (
    /[\\:\p{Cc}]/u.test(path) ||
    parts.some(
      (part) =>
        !part ||
        part.startsWith('.') ||
        /^(node_modules|__pycache__|credentials?(\..+)?|secrets?(\..+)?|id_rsa|.*\.(key|p12|pem))$/i.test(
          part,
        ),
    )
  )
    bad('文件路径不可移植或可能含有凭据：' + path)
}

// Only explicitly referenced data is portable. Never walk a project's config,
// host credentials, signed precision runs, installed skills or cache folders.
function references(data: Omit<Archive, 'files'>) {
  const refs = new Map<string, Need>()
  const add = (path: string, label = path, sha256?: string, bytes?: number) => {
    const key = path.normalize().toLowerCase()
    const prior = refs.get(key)
    if (
      prior &&
      (prior.path !== path ||
        (sha256 && prior.sha256 && sha256 !== prior.sha256) ||
        (bytes && prior.bytes && bytes !== prior.bytes))
    )
      bad('归档目标路径冲突：' + label)
    refs.set(key, {
      path,
      label,
      sha256: sha256 ?? prior?.sha256,
      bytes: bytes ?? prior?.bytes,
    })
  }
  const { project, metadata, documents, ledger } = data
  assertValidVideoProject(project, 'archive_invalid')
  if (
    (metadata && metadata.projectId !== project.projectId) ||
    (documents && documents.projectId !== project.projectId)
  )
    bad('工程清单和时间线的身份不一致。')
  if (metadata?.cover) add(PROJECT_COVER_FILE)
  for (const asset of project.assets) {
    const pilot = project.production?.pilots.find(
      (v) => asset.path === blob('', v.sha256, true),
    )
    if (!pilot) checkName(asset.path)
    else if (
      asset.kind !== 'video' ||
      asset.origin?.kind !== 'generated' ||
      asset.origin.sha256 !== pilot.sha256
    )
      bad('已采用的试拍与素材来源指纹不一致：' + asset.displayName)
    if (
      asset.linkedSource ||
      asset.libraryResourceId ||
      !/\.(mp4|mov|m4v|webm|mkv|avi|wav|mp3|m4a|aac|flac|ogg|aiff?|opus|png|jpe?g|webp|gif|heic|tiff?|avif)$/i.test(
        asset.path,
      )
    )
      bad('素材不是包内媒体文件：' + asset.displayName)
    add(asset.path, asset.displayName)
  }
  for (const doc of documents?.entries ?? []) {
    checkName(doc.path)
    if (
      isDisallowedArtifactPath(doc.path) ||
      inferArtifactFormat(doc.path) !== doc.format
    )
      bad('制作资料路径无效：' + doc.path)
    add(doc.path)
  }
  for (const source of project.production?.sources ?? []) {
    const versions = new Set(source.versions.map((v) => v.id))
    if (!versions.has(source.head)) bad('制作源缺少当前版本：' + source.id)
    for (const v of source.versions) {
      if (
        digest([v.files, v.bindings]) !== v.id ||
        !v.files.some((f) => f.path === source.entry) ||
        (v.parent && !versions.has(v.parent)) ||
        v.bindings.some((b) => !v.files.some((f) => f.path === b.path))
      )
        bad('制作版本或参数引用无效：' + source.id)
      for (const f of v.files) {
        checkName(f.path)
        add(blob('', f.sha256), f.path, f.sha256, f.bytes)
      }
    }
  }
  for (const pilot of project.production?.pilots ?? []) {
    if (
      !project.production?.sources.some(
        (s) =>
          s.id === pilot.sourceId &&
          s.versions.some((v) => v.id === pilot.version),
      )
    )
      bad('试拍引用的制作版本不存在：' + pilot.id)
    add(blob('', pilot.sha256, true), pilot.id, pilot.sha256, pilot.bytes)
  }
  if (ledger.active && !active(ledger)) bad('归档中的当前任务不存在。')
  for (const task of ledger.tasks) {
    for (const v of task.versions)
      add('.cutroom/reviews/' + v.versionId + '.mp4', v.versionId, v.sha256)
    for (const f of task.feedback) {
      if (
        ![f.versionId, ...f.results.map((r) => r.versionId)].every((id) =>
          task.versions.some((v) => v.versionId === id),
        )
      )
        bad('批注引用的审片版本不存在。')
    }
    for (const d of task.deliveries)
      if (d.status === 'delivered')
        add('exports/Cutroom-' + d.versionId + '.mp4', d.versionId, d.sha256)
  }
  return [...refs.values()]
}

function summary(path: string, data: Archive, sha256: string) {
  const unique = new Map(data.files.map((f) => [f.sha256, f.bytes]))
  return {
    path,
    projectId: data.project.projectId,
    revision: data.project.revision,
    files: data.files.length,
    objects: unique.size,
    bytes: [...unique.values()].reduce((a, b) => a + b, 0),
    sha256,
    sources: data.project.production?.sources.length ?? 0,
    tasks: data.ledger.tasks.length,
    feedback: data.ledger.tasks.reduce((n, t) => n + t.feedback.length, 0),
  }
}

async function verifiedFile(path: string, need: Need): Promise<Entry> {
  const sha256 = await portableDigest(path)
  if (!sha256 || (need.sha256 && sha256 !== need.sha256))
    return bad('文件缺失、非普通文件或内容发生变化：' + need.label)
  const bytes = (await lstat(path)).size
  if (need.bytes !== undefined && need.bytes !== bytes)
    bad('文件长度不符：' + need.label)
  return { path: need.path, sha256, bytes }
}

async function copyVerified(from: string, to: string, entry: Entry) {
  await mkdir(dirname(to), { recursive: true, mode: 0o700 })
  if ((await realpath(dirname(to))) !== dirname(to)) bad('写入位置已变化。')
  await copyFile(from, to, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE)
  await chmod(to, 0o600)
  await verifiedFile(to, { ...entry, label: entry.path })
}

async function readArchive(path: string, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const root = await realpath(path)
  const raw = await regular(join(root, manifestFile), 128 * 1024 * 1024)
  const sha256 = sha(raw)
  if (
    (await regular(join(root, 'archive.sha256'), 128)).toString().trim() !==
    sha256
  )
    bad('归档清单校验失败。')
  const data = schema.parse(JSON.parse(raw.toString()))
  const refs = references(data)
  const byPath = new Map(data.files.map((f) => [f.path, f]))
  if (byPath.size !== data.files.length || byPath.size !== refs.length)
    bad('归档文件清单不完整或含重复条目。')
  for (const need of refs) {
    signal?.throwIfAborted()
    const entry = byPath.get(need.path)
    if (
      !entry ||
      (need.sha256 && need.sha256 !== entry.sha256) ||
      (need.bytes !== undefined && need.bytes !== entry.bytes)
    )
      return bad('归档缺少正确的引用：' + need.label)
    await verifiedFile(join(root, 'objects', entry.sha256), {
      ...entry,
      label: need.label,
    })
  }
  return { root, data, sha256 }
}

export async function verifyProjectArchive(path: string, signal?: AbortSignal) {
  const { root, data, sha256 } = await readArchive(path, signal)
  return summary(root, data, sha256)
}

// Stage on the same volume as the destination. An interrupted or full-disk
// operation cannot replace a previous project or leave a published partial one.
async function stage<T>(
  destination: string,
  excludes: string[],
  signal: AbortSignal | undefined,
  prepare: (
    temp: string,
    final: string,
    publish: () => Promise<void>,
  ) => Promise<T>,
) {
  signal?.throwIfAborted()
  if (!isAbsolute(destination)) bad('请选择绝对路径下的新目录。')
  const final = join(
    await realpath(dirname(destination)),
    basename(destination),
  )
  for (const root of excludes) {
    const rel = relative(await realpath(root), final)
    if (
      !rel ||
      !(rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel))
    )
      bad('请选择原工程和归档以外的独立新目录。')
  }
  const check = async () => {
    signal?.throwIfAborted()
    if (await lstat(final).catch(missing)) bad('目标已存在，不能覆盖。')
  }
  await check()
  const temp = await mkdtemp(join(dirname(final), '.cutroom-transfer-'))
  let published = false
  try {
    return await prepare(temp, final, async () => {
      await check()
      await rename(temp, final)
      published = true
    })
  } finally {
    if (!published) await rm(temp, { recursive: true, force: true })
  }
}

async function timeline(snapshot: VideoProjectResult) {
  const root = snapshot.projectPath
  if ((await realpath(root)) !== root) bad('原工程目录已变化。')
  for (const name of VIDEO_PROJECT_MANIFEST_FILES) {
    const path = join(root, name)
    if (!(await lstat(path).catch(missing))) continue
    const project = videoProjectSchema.parse(
      JSON.parse((await regular(path, 128 * 1024 * 1024)).toString()),
    )
    if (
      project.projectId === snapshot.project.projectId &&
      project.revision === snapshot.project.revision &&
      digest(project) === digest(videoProjectSchema.parse(snapshot.project))
    )
      return path
  }
  return bad('当前工程与磁盘版本不一致，请重新读取。')
}

async function inventory(snapshot: VideoProjectResult, signal?: AbortSignal) {
  const root = snapshot.projectPath
  const project = videoProjectSchema.parse(snapshot.project)
  const originals = new Map<string, string>()
  delete project.precisionCommitId
  for (const asset of project.assets) {
    signal?.throwIfAborted()
    if (!asset.linkedSource) continue
    const file = await resolveLinkedVideo(root, asset)
    if (!file || (await portableDigest(file)) !== asset.linkedSource.sha256)
      return bad('外链素材缺失或发生变化：' + asset.displayName)
    originals.set(asset.path, file)
    delete asset.linkedSource
    delete asset.libraryResourceId
  }
  if (originals.size) carryTakes(snapshot.project, project)
  const metadata = await optionalRecord(
    root,
    PROJECT_MANIFEST_FILE,
    projectManifestSchema,
  )
  const documents = await optionalRecord(
    root,
    PRODUCTION_INDEX_FILE,
    productionIndexSchema,
  )
  const notes = await optionalRecord(
    root,
    DIRECTOR_NOTES_FILE,
    directorNotesDocumentSchema,
  )
  const ledger = await loadTasks(snapshot)
  for (const task of ledger.tasks) task.owner = 'inactive'
  const data: Archive = {
    schemaVersion: 1,
    project,
    metadata,
    documents,
    notes,
    ledger,
    files: [],
  }
  const from = (path: string) => originals.get(path) ?? join(root, path)
  for (const need of references(data)) {
    signal?.throwIfAborted()
    data.files.push(await verifiedFile(from(need.path), need))
  }
  return { data: schema.parse(data), from }
}

export async function createProjectArchive(
  snapshot: VideoProjectResult,
  destination: string,
  signal?: AbortSignal,
) {
  return stage(
    destination,
    [snapshot.projectPath],
    signal,
    async (temp, final, publish) => {
      await timeline(snapshot)
      const { data, from } = await inventory(snapshot, signal)
      const copied = new Set<string>()
      for (const f of data.files) {
        signal?.throwIfAborted()
        if (copied.has(f.sha256)) continue
        await copyVerified(from(f.path), join(temp, 'objects', f.sha256), f)
        copied.add(f.sha256)
      }
      const raw = Buffer.from(JSON.stringify(data))
      await writeFile(join(temp, manifestFile), raw, {
        flag: 'wx',
        mode: 0o600,
      })
      await writeFile(join(temp, 'archive.sha256'), sha(raw) + '\n', {
        flag: 'wx',
        mode: 0o600,
      })
      const checked = await readArchive(temp, signal)
      await timeline(snapshot)
      if ((await loadTasks(snapshot)).sequence !== data.ledger.sequence)
        bad('打包期间审片记录已变化。')
      await publish()
      return summary(final, data, checked.sha256)
    },
  )
}

function rebind(
  ledger: Ledger,
  identity: string,
  mode: 'copy' | 'migrate',
  archive: string,
  exclusive: boolean,
) {
  const db = structuredClone(ledger)
  db.identity = identity
  db.sequence++
  delete db.frozen
  if (mode === 'copy') delete db.active
  else if (!exclusive) db.frozen = { reason: 'unverified', archive }
  for (const task of db.tasks) {
    task.owner = 'inactive'
    task.epoch++
    if (mode === 'copy') {
      task.historyOnly = true
      task.approved = false
      delete task.pending
    } else if (task.pending) task.pending.questionId = randomUUID()
    for (const f of task.feedback) {
      if (f.status === 'working') f.status = 'queued'
      if (f.status === 'queued') delete f.claimId
    }
  }
  return db
}

async function transfer(
  source: VideoProjectResult,
  data: Archive,
  sha256: string,
  publish: () => Promise<void>,
  signal?: AbortSignal,
) {
  if (source.readOnlyReason || source.editRunRecovery)
    bad('原工程当前不能独占交接。')
  const root = source.projectPath
  const path = await timeline(source)
  const current = await inventory(source, signal)
  if (digest(current.data) !== digest(data))
    bad('归档之后工程、素材或批注已变化。')
  const privateDir = join(root, '.cutroom')
  if (
    (await lstat(privateDir).catch(missing)) &&
    (await realpath(privateDir)) !== privateDir
  )
    bad('原工程记录目录无效。')
  const pointer = await optionalRecord(
    root,
    '.cutroom/precision/latest.json',
    z.uuid(),
  )
  if (pointer) {
    // Signed approvals and draft write authority are local to the original host.
    const saved = await optionalRecord(
      root,
      `.cutroom/precision/${pointer}/run.json`,
      z.object({ body: z.string() }),
    )
    if (
      !saved ||
      !['delivered', 'cancelled', 'conflict'].includes(
        JSON.parse(saved.body).state,
      )
    )
      bad('原工程仍有未结束的精剪任务，请先另存副本。')
  }
  const ledgerPath = join(root, taskFile)
  // Follow the same lock order as a normal revision commit. The destination
  // has not been published yet, so at most one side can accept new claims.
  await withPersistenceLock(path, async () => {
    await timeline(source)
    await withPersistenceLock(ledgerPath, async () => {
      const db = await loadTasks(source)
      if (
        db.frozen ||
        db.sequence !== data.ledger.sequence ||
        db.identity !== data.ledger.identity
      )
        bad('原任务已经交接或有新的批注。')
      if (active(db)) own(source, db)
      if (
        db.tasks.some((t) => t.deliveries.some((d) => d.status === 'preparing'))
      )
        bad('正在交付成片，暂时不能迁移。')
      const existing = await lstat(ledgerPath).catch(missing)
      const frozen: Ledger = {
        ...db,
        sequence: db.sequence + 1,
        frozen: { reason: 'transferred', archive: sha256 },
        tasks: db.tasks.map((t) => ({
          ...t,
          epoch: t.epoch + 1,
          owner: 'inactive',
        })),
      }
      await writeJsonAtomic(ledgerPath, frozen, { mode: 0o600, signal })
      try {
        await publish()
      } catch (error) {
        if (existing) await writeJsonAtomic(ledgerPath, db, { mode: 0o600 })
        else await unlink(ledgerPath)
        throw error
      }
    })
  })
}

export async function restoreProjectArchive(
  archivePath: string,
  destination: string,
  mode: 'copy' | 'migrate',
  signal?: AbortSignal,
  source?: VideoProjectResult,
  expectedSha256?: string,
) {
  if (mode !== 'copy' && mode !== 'migrate') bad('请选择迁移或另存副本。')
  const { root, data, sha256 } = await readArchive(archivePath, signal)
  if (expectedSha256 && sha256 !== expectedSha256)
    return bad('待恢复归档已变化。')
  const original = mode === 'migrate' ? source : undefined
  return stage(
    destination,
    [root, ...(source ? [source.projectPath] : [])],
    signal,
    async (temp, final, publish) => {
      const project = structuredClone(data.project)
      if (mode === 'copy') {
        project.projectId = randomUUID()
        carryTakes(data.project, project)
      }
      for (const f of data.files) {
        signal?.throwIfAborted()
        await copyVerified(
          join(root, 'objects', f.sha256),
          join(temp, f.path),
          f,
        )
      }
      const write = (path: string, value: unknown) =>
        writeJsonAtomic(join(temp, path), value, { mode: 0o600, signal })
      await write(TIMELINE_FILE, project)
      await mkdir(join(temp, 'assets'), { recursive: true, mode: 0o700 })
      if (data.metadata)
        await write(PROJECT_MANIFEST_FILE, {
          ...data.metadata,
          projectId: project.projectId,
          settings: { ...data.metadata.settings, motionEnabled: false },
          ...(mode === 'copy'
            ? {
                lineage: {
                  sourceProjectId: data.project.projectId,
                  baseRevision: project.revision,
                  evidence: 'cloned',
                  recordedAt: new Date().toISOString(),
                },
              }
            : {}),
        })
      if (data.documents)
        await write(PRODUCTION_INDEX_FILE, {
          ...data.documents,
          projectId: project.projectId,
        })
      if (data.notes) await write(DIRECTOR_NOTES_FILE, data.notes)
      const identity = ledgerIdentity(
        project.projectId,
        final,
        await lstat(temp),
      )
      const db = rebind(data.ledger, identity, mode, sha256, !!original)
      await write(taskFile, reviewLedgerSchema.parse(db))
      if (original) await transfer(original, data, sha256, publish, signal)
      else await publish()
      return {
        ...summary(final, data, sha256),
        projectId: project.projectId,
        mode,
        taskState:
          mode === 'copy'
            ? 'history'
            : original
              ? 'takeover_required'
              : 'paused',
        activeTaskId: db.active,
        sequence: db.sequence,
      }
    },
  )
}
