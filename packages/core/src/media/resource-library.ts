import { portableDigest } from '../editing/project-layout'
import { ResourceComponents } from './resource-component'
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  createWriteStream,
  fsyncSync,
  mkdirSync,
  openSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { mkdir, open, readdir, rm, stat, realpath } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, extname, isAbsolute, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { pidIsAlive } from '../util/stable-process-identity'
import {
  assertUnused,
  indexManifest,
  readProjectUses,
  referenceManifestPaths,
  recordReferences,
  upgradeReferences,
  upgradeVoiceProfiles,
  type ResourceProjectUse,
  type ResourceReferenceChange,
} from './resource-library-references'
export type {
  ResourceProjectUse,
  ResourceReferenceChange,
} from './resource-library-references'

import {
  logoInfo,
  resourceReview,
  verifyReview,
  type ResourceReview,
} from './resource-review'
const label = z.string().trim().min(1)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const mediaKind = z.enum(['audio', 'image', 'video', 'voice'])
const editorialFields = z.object({ name: label, purpose: label }).strict()
const voiceBindingSchema = z
  .object({
    provider: label,
    model: label,
    externalVoiceId: label,
    createdAt: label,
  })
  .strict()
const voiceProfileSchema = z
  .object({
    originType: z
      .enum([
        'project_extract',
        'local_upload',
        'ai_generated',
        'vendor_preset',
      ])
      .default('project_extract'),
    language: z.string().trim().min(1).max(32).default('zh'),
    styleTags: z.array(z.string().trim().min(1).max(64)).max(16).default([]),
    bindings: z.array(voiceBindingSchema).max(16).default([]),
  })
  .strict()
const sourceSchema = z
  .object({
    logo: logoInfo.optional(),
    projectId: label,
    assetId: label,
    projectName: label,
    sceneId: label.optional(),
    sceneName: label.optional(),
    usage: label.optional(),
    provider: label.optional(),
    model: label.optional(),
    subtype: label.optional(),
    mode: label.optional(),
    voiceResourceId: digest.optional(),
    voiceName: label.optional(),
    duration: z.number().finite().positive().optional(),
    generatedAt: label.optional(),
    // Preserve the generator's prompt verbatim, including intentional whitespace.
    prompt: z.string().min(1).optional(),
    receiptId: label.optional(),
  })
  .strict()
const originalSchema = editorialFields.extend({
  originalPath: z.string().refine(isAbsolute, 'AI 原文件需要绝对路径。'),
  expectedSha256: digest,
  kind: mediaKind,
  source: sourceSchema,
  voiceProfile: voiceProfileSchema.optional(),
})
const querySchema = z
  .object({
    kind: mediaKind.optional(),
    query: z.string().optional(),
    availability: z.enum(['listed', 'unlisted', 'all']).optional(),
  })
  .strict()

export type VoiceProviderBinding = z.infer<typeof voiceBindingSchema>
export type VoiceProfileMetadata = z.infer<typeof voiceProfileSchema>
export type ResourceSource = z.infer<typeof sourceSchema>
export type ResourceOriginal = z.infer<typeof originalSchema>
export type ResourceLibraryQuery = z.infer<typeof querySchema>

export interface GeneratedResource {
  /** SHA-256 of the original generation output. */
  id: string
  kind: ResourceOriginal['kind']
  name: string
  purpose: string
  extension: string
  bytes: number
  listed: boolean
  sources: ResourceSource[]
  review?: ResourceReview
  voiceProfile?: VoiceProfileMetadata
}

const createTables = `
  CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL,
    purpose TEXT NOT NULL, extension TEXT NOT NULL, bytes INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sources (
    resourceId TEXT NOT NULL REFERENCES resources(id),
    sourceKey TEXT NOT NULL, snapshot TEXT NOT NULL,
    PRIMARY KEY(resourceId, sourceKey)
  );
  PRAGMA user_version = 1;
`

/** Recover abandoned large video copies without touching a live writer's file. */
async function stagingFile(root: string) {
  const directory = join(root, 'staging')
  await mkdir(directory, { recursive: true, mode: 0o700 })
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const match = /^(\d+)-[a-f0-9-]{36}\.part$/.exec(entry.name)
    if (entry.isFile() && match && !pidIsAlive(Number(match[1])))
      await rm(join(directory, entry.name), { force: true })
  }
  return join(directory, process.pid + '-' + randomUUID() + '.part')
}

/** Copy and hash the same stream, so that a changed source cannot publish
 * bytes belonging to a different digest. No movie is buffered in memory. */
async function stageOriginal(input: ResourceOriginal, temporary: string) {
  const source = await open(
    input.originalPath,
    constants.O_RDONLY | constants.O_NONBLOCK,
  )
  try {
    const before = await source.stat({ bigint: true })
    if (!before.isFile() || !before.size)
      throw new EmperorError(
        'AI 原文件缺失或为空。',
        'resource_original_invalid',
      )
    const sha = createHash('sha256')
    await pipeline(
      source.createReadStream({ autoClose: false }),
      new Transform({
        transform(chunk: Buffer, _encoding, next) {
          sha.update(chunk)
          next(null, chunk)
        },
      }),
      createWriteStream(temporary, { flags: 'wx', mode: 0o600, flush: true }),
    )
    const after = await source.stat({ bigint: true })
    const id = sha.digest('hex')
    if (
      before.size !== after.size ||
      before.ctimeNs !== after.ctimeNs ||
      input.expectedSha256 !== id
    )
      throw new EmperorError(
        'AI 原文件与生成记录不符或在读取期间发生变化。',
        'resource_original_mismatch',
      )
    return { id, bytes: Number(after.size) }
  } finally {
    await source.close()
  }
}

/** File blobs and provenance belong to the library, independently of projects.
 * Open SQLite lazily. The short synchronous write transaction also serializes
 * different desktop processes without holding a lock during media copying. */
export class GeneratedResourceLibrary {
  get reuseRoot() {
    return join(this.root, 'reuse-v1')
  }
  constructor(private readonly root: string) {}
  get components() {
    return new ResourceComponents(this.root)
  }

  private database<T>(write: boolean, run: (db: DatabaseSync) => T): T {
    mkdirSync(this.root, { recursive: true, mode: 0o700 })
    const sqlite = createRequire(import.meta.url)(
      'node:sqlite',
    ) as typeof import('node:sqlite')
    const db = new sqlite.DatabaseSync(join(this.root, 'catalog.sqlite'))
    try {
      db.exec('PRAGMA busy_timeout = 5000')
      const readVersion = () =>
        Number(db.prepare('PRAGMA user_version').get()?.user_version)
      const observed = readVersion()
      const cleanup =
        observed >= 2 &&
        Boolean(db.prepare('SELECT 1 FROM removed_originals LIMIT 1').get())
      db.exec(observed < 4 || write || cleanup ? 'BEGIN IMMEDIATE' : 'BEGIN')
      const version = readVersion()
      if (version > 4)
        throw new EmperorError(
          '资源库版本超出当前应用支持范围。',
          'resource_library_version',
        )
      if (version === 0) db.exec(createTables)
      if (version < 2) db.exec(upgradeReferences)
      if (version < 3) db.exec(upgradeVoiceProfiles)
      if (version < 4)
        db.exec(`CREATE TABLE IF NOT EXISTS resource_reviews(
        resourceId TEXT PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
        snapshot TEXT NOT NULL
      ); PRAGMA user_version=4;`)
      if (cleanup) this.cleanupRemoved(db)
      const result = run(db)
      db.exec('COMMIT')
      return result
    } finally {
      db.close()
    }
  }

  private records(
    db: DatabaseSync,
    where: string,
    parameters: string[],
  ): GeneratedResource[] {
    const rows = db
      .prepare(
        `
      SELECT r.*, (SELECT snapshot FROM resource_reviews WHERE resourceId=r.id) AS review, (SELECT json_group_array(json(snapshot)) FROM
        (SELECT snapshot FROM sources WHERE resourceId = r.id ORDER BY sourceKey)
      ) AS provenance,
      vp.originType AS vpOriginType,
      vp.language AS vpLanguage,
      vp.styleTags AS vpStyleTags,
      vp.bindings AS vpBindings
      FROM resources r
      LEFT JOIN voice_profiles vp ON vp.resourceId = r.id
      ${where} ORDER BY r.name COLLATE NOCASE, r.id
    `,
      )
      .all(...parameters)
    return rows.map((row) => {
      const kind = mediaKind.parse(row.kind)
      const base: GeneratedResource = {
        id: String(row.id),
        name: String(row.name),
        purpose: String(row.purpose),
        kind,
        extension: String(row.extension),
        bytes: Number(row.bytes),
        listed: row.listed === 1,
        ...(row.review && typeof row.review === 'string'
          ? { review: resourceReview.parse(JSON.parse(row.review)) }
          : {}),
        sources: z
          .array(sourceSchema)
          .parse(JSON.parse(String(row.provenance))),
      }
      if (kind === 'voice' || row.vpOriginType) {
        base.voiceProfile = voiceProfileSchema.parse({
          originType: row.vpOriginType
            ? String(row.vpOriginType)
            : 'project_extract',
          language: row.vpLanguage ? String(row.vpLanguage) : 'zh',
          styleTags: row.vpStyleTags ? JSON.parse(String(row.vpStyleTags)) : [],
          bindings: row.vpBindings ? JSON.parse(String(row.vpBindings)) : [],
        })
      }
      return base
    })
  }

  private required(db: DatabaseSync, id: string): GeneratedResource {
    const resource = this.records(db, 'WHERE id = ?', [digest.parse(id)])[0]
    if (!resource)
      throw new EmperorError('未找到该资源。', 'resource_not_found')
    return resource
  }

  private blobPath(id: string, extension: string) {
    return join(this.root, 'originals', id.slice(0, 2), id + extension)
  }

  private cleanupRemoved(db: DatabaseSync) {
    const forgotten = db.prepare('DELETE FROM removed_originals WHERE id=?')
    for (const row of db
      .prepare('SELECT id,extension FROM removed_originals')
      .all()) {
      try {
        rmSync(this.blobPath(String(row.id), String(row.extension)), {
          force: true,
        })
      } catch {
        // A temporarily locked file remains on the cleanup list. Other assets
        // stay available, and the subsequent delete/read will retry.
        continue
      }
      forgotten.run(row.id!)
    }
  }

  async importOriginal(original: ResourceOriginal): Promise<GeneratedResource> {
    const input = originalSchema.parse(original)
    const temporary = await stagingFile(this.root)
    try {
      const { id, bytes } = await stageOriginal(input, temporary)
      const ext = extname(input.originalPath).toLowerCase()
      const extension = /^\.[a-z0-9]{1,12}$/.test(ext) ? ext : ''
      return this.database(true, (db) => {
        if (db.prepare('SELECT 1 FROM removed_originals WHERE id=?').get(id))
          throw new EmperorError(
            '旧原文件正在清理，请重试。',
            'resource_delete_pending',
          )
        db.prepare(
          `INSERT INTO resources(id, kind, name, purpose, extension, bytes)
          VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
        ).run(id, input.kind, input.name, input.purpose, extension, bytes)
        const record = this.required(db, id)
        if (record.kind !== input.kind)
          throw new EmperorError(
            '相同原文件已登记为其他媒体类型。',
            'resource_kind_conflict',
          )
        const s = input.source
        if (s.logo?.originalResourceId) {
          const original = this.required(db, s.logo.originalResourceId)
          if (
            original.id === id ||
            !original.sources.some(
              (x) =>
                x.logo?.variant === 'original' &&
                x.logo.sourceUrl === s.logo?.sourceUrl,
            )
          )
            throw new EmperorError(
              'Logo 派生版本需要匹配来源的独立原件。',
              'resource_logo_origin',
            )
        }
        const sourceKey = JSON.stringify([
          s.projectId,
          s.assetId,
          s.sceneId ?? s.sceneName ?? '',
          s.receiptId ?? '',
          ...(s.logo ? [s.logo] : []),
        ])
        db.prepare(
          'INSERT INTO sources VALUES (?, ?, ?) ON CONFLICT(resourceId, sourceKey) DO NOTHING',
        ).run(id, sourceKey, JSON.stringify(s))
        if (input.kind === 'voice' || input.voiceProfile) {
          const vp = voiceProfileSchema.parse(input.voiceProfile ?? {})
          db.prepare(
            `INSERT INTO voice_profiles(resourceId, originType, language, styleTags, bindings)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(resourceId) DO UPDATE SET
               originType = excluded.originType,
               language = excluded.language,
               styleTags = excluded.styleTags`,
          ).run(
            id,
            vp.originType,
            vp.language,
            JSON.stringify(vp.styleTags),
            JSON.stringify(vp.bindings),
          )
        }

        // Publish the verified bytes before exposing any record. A crash before
        // COMMIT can leave an unreferenced blob, which the next import reuses.
        const folder = join(this.root, 'originals', id.slice(0, 2))
        mkdirSync(folder, { recursive: true, mode: 0o700 })
        renameSync(temporary, this.blobPath(id, record.extension))
        // Windows does not allow opening a directory handle for fsync.
        if (process.platform !== 'win32') {
          const fd = openSync(folder, 'r')
          try {
            fsyncSync(fd)
          } finally {
            closeSync(fd)
          }
        }
        return this.required(db, id)
      })
    } finally {
      await rm(temporary, { force: true })
    }
  }

  recordReview(id: string, review: ResourceReview) {
    verifyReview(review, id)
    return this.database(true, (db) => {
      const previous = this.required(db, id)
      if (
        review.verdict !== 'passed' ||
        !review.reusable ||
        JSON.stringify(previous.review) !==
          JSON.stringify(resourceReview.parse(review))
      )
        rmSync(this.blobPath(id, previous.extension) + '.review.json', {
          force: true,
        })
      db.prepare('INSERT OR REPLACE INTO resource_reviews VALUES (?,?)').run(
        id,
        JSON.stringify(resourceReview.parse(review)),
      )
      return this.required(db, id)
    })
  }

  get(id: string): GeneratedResource {
    return this.database(false, (db) => this.required(db, id))
  }

  search(input: ResourceLibraryQuery = {}): GeneratedResource[] {
    const { query, kind, availability = 'listed' } = querySchema.parse(input)
    const predicates: string[] = []
    const params: string[] = []
    if (availability !== 'all')
      predicates.push(availability === 'listed' ? 'r.listed=1' : 'r.listed=0')
    if (kind) {
      predicates.push('r.kind = ?')
      params.push(kind)
    }
    for (const term of query?.trim().split(/\s+/).filter(Boolean) ?? []) {
      predicates.push(`(
        instr(lower(r.name || ' ' || r.purpose), lower(?)) > 0 OR EXISTS (
          SELECT 1 FROM sources s, json_each(s.snapshot) field
          WHERE s.resourceId = r.id
            AND field.key IN ('projectName','sceneName','usage','provider','model','subtype','mode','voiceName','generatedAt','prompt','logo')
            AND instr(lower(field.value), lower(?)) > 0
        )
      )`)
      params.push(term, term)
    }
    const where = predicates.length ? 'WHERE ' + predicates.join(' AND ') : ''
    return this.database(false, (db) => this.records(db, where, params))
  }

  async originalPath(id: string): Promise<string> {
    const resource = this.get(id)
    const file = this.blobPath(resource.id, resource.extension)
    const info = await stat(file).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return null
    })
    if (
      !info?.isFile() ||
      info.size !== resource.bytes ||
      (resource.review &&
        (await portableDigest(await realpath(file))) !== resource.id)
    )
      throw new EmperorError(
        '库内原文件缺失或不完整。',
        'resource_original_unavailable',
      )
    return file
  }

  setListed(id: string, listed: boolean): GeneratedResource {
    return this.database(true, (db) => {
      db.prepare('UPDATE resources SET listed=? WHERE id=?').run(
        z.boolean().parse(listed) ? 1 : 0,
        digest.parse(id),
      )
      return this.required(db, id)
    })
  }

  uses(id: string): ResourceProjectUse[] {
    return this.database(false, (db) => {
      this.required(db, id)
      return readProjectUses(db, id)
    })
  }

  /** A placement query verifies these candidates against the current workspace manifest. */
  indexedProjectPaths(id: string): string[] {
    return this.database(false, (db) =>
      referenceManifestPaths(db, digest.parse(id)).map((path) => dirname(path)),
    )
  }

  /** Register a copied or moved project when it is discovered/opened. */
  registerProject(manifestPath: string): void {
    this.database(true, (db) => indexManifest(db, manifestPath))
  }

  /** Call under the project's manifest lock. The ledger covers the period
   * before atomic publication when readers can still see the old asset list. */
  async withProjectReferences<T>(
    change: ResourceReferenceChange,
    publish: () => Promise<T>,
  ): Promise<T> {
    const before = new Set(change.before),
      after = new Set(change.after)
    const added = [...after].filter((id) => !before.has(id))
    if (added.length === 0 && before.size === after.size) return publish()
    const token = randomUUID()
    this.database(true, (db) => {
      const reserve = db.prepare('INSERT INTO reference_writers VALUES (?,?,?)')
      for (const id of added) {
        const resource = this.required(db, id)
        if (!resource.listed && !change.restore)
          throw new EmperorError('这项资源已下架。', 'resource_unlisted')
        reserve.run(id, token, process.pid)
      }
      recordReferences(db, change.manifestPath, [...before, ...added])
    })
    let committed = false
    try {
      const result = await publish()
      committed = true
      return result
    } finally {
      this.database(true, (db) => {
        if (committed) {
          db.prepare('DELETE FROM project_references WHERE manifestPath=?').run(
            change.manifestPath,
          )
          recordReferences(db, change.manifestPath, after)
        }
        db.prepare('DELETE FROM reference_writers WHERE token=?').run(token)
      })
    }
  }

  delete(id: string): void {
    digest.parse(id)
    // Commit the catalogue change before unlinking. On interruption the cleanup
    // record can be retried; a file used by a committed resource is never lost.
    this.database(true, (db) => {
      const existing = db
        .prepare('SELECT extension FROM resources WHERE id=?')
        .get(id)
      if (!existing) return
      assertUnused(db, id)
      if (
        db
          .prepare(
            "SELECT 1 FROM sources WHERE json_extract(snapshot,'$.logo.originalResourceId')=? LIMIT 1",
          )
          .get(id)
      )
        throw new EmperorError(
          '请先移除依赖此原件的 Logo 派生版本。',
          'resource_in_use',
        )
      rmSync(this.blobPath(id, String(existing.extension)) + '.review.json', {
        force: true,
      })
      db.prepare('DELETE FROM resource_reviews WHERE resourceId=?').run(id)
      db.prepare('INSERT OR REPLACE INTO removed_originals VALUES (?,?)').run(
        id,
        String(existing.extension),
      )
      db.prepare('DELETE FROM project_references WHERE resourceId=?').run(id)
      db.prepare('DELETE FROM voice_profiles WHERE resourceId=?').run(id)
      db.prepare('DELETE FROM sources WHERE resourceId=?').run(id)
      db.prepare('DELETE FROM resources WHERE id=?').run(id)
    })
    this.database(true, (db) => {
      const deleted = db
        .prepare('SELECT extension FROM removed_originals WHERE id=?')
        .get(id)
      if (!deleted) return
      rmSync(this.blobPath(id, String(deleted.extension)), { force: true })
      db.prepare('DELETE FROM removed_originals WHERE id=?').run(id)
    })
  }

  update(
    id: string,
    changes: Partial<Pick<GeneratedResource, 'name' | 'purpose'>>,
  ): GeneratedResource {
    const patch = editorialFields.partial().parse(changes)
    return this.database(true, (db) => {
      const record = this.required(db, id)
      db.prepare('UPDATE resources SET name = ?, purpose = ? WHERE id = ?').run(
        patch.name ?? record.name,
        patch.purpose ?? record.purpose,
        id,
      )
      return this.required(db, id)
    })
  }

  addVoiceBinding(
    id: string,
    binding: VoiceProviderBinding,
  ): GeneratedResource {
    const parsedBinding = voiceBindingSchema.parse(binding)
    return this.database(true, (db) => {
      const record = this.required(db, id)
      if (record.kind !== 'voice') {
        throw new EmperorError('该资源不是角色音色。', 'resource_kind_conflict')
      }
      const current = record.voiceProfile ?? voiceProfileSchema.parse({})
      const filtered = current.bindings.filter(
        (b) =>
          !(
            b.provider === parsedBinding.provider &&
            b.model === parsedBinding.model
          ),
      )
      filtered.push(parsedBinding)
      db.prepare(
        `INSERT INTO voice_profiles(resourceId, originType, language, styleTags, bindings)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(resourceId) DO UPDATE SET bindings = excluded.bindings`,
      ).run(
        record.id,
        current.originType,
        current.language,
        JSON.stringify(current.styleTags),
        JSON.stringify(filtered),
      )
      return this.required(db, record.id)
    })
  }

  listVoices(): GeneratedResource[] {
    return this.search({ kind: 'voice', availability: 'listed' })
  }
}
