import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import {
  copyFile,
  link,
  lstat,
  mkdir,
  readFile,
  realpath,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { portableDigest } from '../project-layout'
import { digest, fail, privateDir } from '../review/tasks'
import type { Action, Source, SourceVersion, Production } from './schema'

export async function inputFile(root: string, path: string) {
  const file = join(root, 'production', path)
  if ((await realpath(file)) !== file || !(await lstat(file)).isFile())
    fail('制作文件不能越界或经过符号链接。')
  return file
}
export function blob(root: string, hash: string, media = false) {
  if (!/^[a-f0-9]{64}$/.test(hash)) fail('内容指纹无效。')
  return join(root, '.cutroom', 'production', hash + (media ? '.mp4' : ''))
}
// Publish by hard-link only after the copy was fully verified. Timeline CAS
// owns reachability. A failed or competing writer can never replace a blob.
export async function storeFile(
  root: string,
  source: string | Buffer,
  sha: string,
  media = false,
) {
  const final = blob(root, sha, media)
  await privateDir(root)
  await mkdir(dirname(final), { recursive: true, mode: 0o700 })
  if ((await realpath(dirname(final))) !== dirname(final))
    fail('制作库位置不安全。')
  if ((await portableDigest(final)) === sha) return final
  const tmp = join(dirname(final), randomUUID() + '.pending')
  try {
    if (typeof source === 'string')
      await copyFile(
        source,
        tmp,
        constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
      )
    else await writeFile(tmp, source, { flag: 'wx', mode: 0o600 })
    if ((await portableDigest(tmp)) !== sha) fail('收集期间制作内容已改变。')
    await link(tmp, final).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== 'EEXIST') throw e
    })
    if ((await portableDigest(final)) !== sha) fail('制作内容冲突。')
    return final
  } finally {
    await unlink(tmp).catch(() => {})
  }
}

export function versionOf(source: Source, id: string) {
  const v = source.versions.find((v) => v.id === id)
  if (!v) fail('找不到制作版本。', 'production_target_lost')
  return v
}
export async function verifyVersion(root: string, v: SourceVersion) {
  for (const f of v.files) {
    if ((await portableDigest(blob(root, f.sha256))) !== f.sha256)
      fail('制作文件缺失或已更改：' + f.path, 'production_file_changed')
  }
}
// A missing blob is recoverable only from its registered, byte-identical
// project input. Never search elsewhere, follow a link or replace a mismatch.
export async function sourceHealth(
  root: string,
  v: SourceVersion,
  cache = new Map<string, string | undefined>(),
) {
  const missing: string[] = []
  const originals = new Map<string, string>()
  for (const f of v.files) {
    const target = blob(root, f.sha256)
    if (!cache.has(target))
      cache.set(target, await portableDigest(target).catch(() => undefined))
    if (cache.get(target) === f.sha256) continue
    missing.push(f.path)
    try {
      const absent = await lstat(target).then(
        () => false,
        (e: NodeJS.ErrnoException) => e.code === 'ENOENT',
      )
      if (!absent) continue
      const source = await inputFile(root, f.path)
      if ((await portableDigest(source)) === f.sha256)
        originals.set(f.sha256, source)
    } catch {
      // Still report the affected input if the original is offline or unsafe.
    }
  }
  return {
    missing,
    recoverable:
      missing.length > 0 &&
      v.files.every(
        (f) =>
          cache.get(blob(root, f.sha256)) === f.sha256 ||
          originals.has(f.sha256),
      ),
    originals,
  }
}

export async function recoverSource(
  root: string,
  v: SourceVersion,
  preview?: boolean,
  signal?: AbortSignal,
) {
  if (digest([v.files, v.bindings]) !== v.id) fail('制作版本指纹无效。')
  const { missing, recoverable, originals } = await sourceHealth(root, v)
  if (missing.length && !recoverable)
    fail(
      '请在工程 production 目录放回相同内容的原件，不会覆盖已变化的文件。',
      'production_file_changed',
    )
  if (!preview && missing.length) {
    for (const [hash, path] of originals) {
      signal?.throwIfAborted()
      await storeFile(root, path, hash)
    }
    await verifyVersion(root, v)
  }
  return { version: v.id, files: missing }
}

function makeVersion(v: Omit<SourceVersion, 'id'>): SourceVersion {
  const { files, bindings } = v
  return { ...v, id: digest([files, bindings]) }
}
const maxTextSize = 16 * 1024 * 1024
function text(data: Buffer) {
  if (data.length > maxTextSize || data.includes(0))
    fail('只能参数化明确指定的 UTF-8 文本或场景旁车文件。')
  return new TextDecoder('utf8', { fatal: true, ignoreBOM: true }).decode(data)
}
function offsets(content: string, bindings: SourceVersion['bindings']) {
  let end = 0
  const entries = bindings
    .map((b) => {
      const start = content.indexOf(b.needle)
      if (start < 0 || content.lastIndexOf(b.needle) !== start)
        fail('参数锚点缺失或不唯一：' + b.id)
      return { start, end: start + b.needle.length, b }
    })
    .sort((a, b) => a.start - b.start)
  for (const item of entries) {
    if (item.start < end) fail('参数锚点互相覆盖。')
    end = item.end
  }
  return entries
}
export async function register(
  root: string,
  p: Production,
  a: Extract<Action, { kind: 'register' }>,
  signal?: AbortSignal,
) {
  if (p.sources.some((s) => s.id === a.sourceId))
    fail('制作源已存在，请从原版本派生。')
  if (
    !a.files.includes(a.entry) ||
    new Set(a.files.map((f) => f.normalize().toLowerCase())).size !==
      a.files.length
  )
    fail('入口缺失或文件同名。')
  if (
    new Set(a.bindings.map((b) => b.id)).size !== a.bindings.length ||
    a.bindings.some((b) => !a.files.includes(b.path))
  )
    fail('参数 ID 重复或路径不存在。')
  const files: SourceVersion['files'] = []
  for (const path of a.files.slice().sort()) {
    signal?.throwIfAborted()
    const src = await inputFile(root, path)
    const sha256 = await portableDigest(src)
    if (!sha256) fail('制作源为空或已变动：' + path)
    const bytes = (await lstat(src)).size
    const bindings = a.bindings.filter((b) => b.path === path)
    if (bindings.length) {
      if (bytes > maxTextSize) fail('参数文件过大。')
      offsets(text(await readFile(src)), bindings)
    }
    if (!a.preview) await storeFile(root, src, sha256)
    files.push({ path, sha256, bytes })
  }
  const version = makeVersion({ files, bindings: a.bindings, note: a.note })
  p.sources.push({
    id: a.sourceId,
    engine: a.engine,
    entry: a.entry,
    fps: a.fps,
    versions: [version],
    head: version.id,
  })
  return { version: version.id, files: files.length }
}
export async function variant(
  root: string,
  s: Source,
  a: Extract<Action, { kind: 'variant' }>,
) {
  const prev = versionOf(s, a.from)
  await verifyVersion(root, prev)
  const { files, bindings } = structuredClone(prev)
  const changes = new Map(a.changes.map((c) => [c.id, c]))
  if (changes.size !== a.changes.length) fail('同一参数不可重复修改。')
  for (const c of changes.values()) {
    const b = bindings.find((b) => b.id === c.id)
    if (!b || b.needle !== c.before || c.before === c.after)
      fail('参数已变化或修改无效：' + c.id, 'revision_conflict')
  }
  for (const f of files) {
    const relevant = bindings.filter((b) => b.path === f.path)
    if (!relevant.some((b) => changes.has(b.id))) continue
    if (f.bytes > maxTextSize) fail('参数文件过大。')
    let content = text(await readFile(blob(root, f.sha256)))
    for (const { start, end, b } of offsets(content, relevant).reverse()) {
      const change = changes.get(b.id)
      if (!change) continue
      b.needle = change.after
      content = content.slice(0, start) + b.needle + content.slice(end)
    }
    const bytes = Buffer.from(content)
    offsets(text(bytes), relevant)
    f.sha256 = createHash('sha256').update(bytes).digest('hex')
    f.bytes = bytes.length
    if (!a.preview) await storeFile(root, bytes, f.sha256)
  }
  const result = makeVersion({ parent: prev.id, files, bindings, note: a.note })
  if (!s.versions.some((v) => v.id === result.id)) s.versions.push(result)
  return { version: result.id, head: s.head }
}
// An explicit checkout creates a fresh working tree, never runs project code.
export async function checkout(
  root: string,
  v: SourceVersion,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  await verifyVersion(root, v)
  const dir = join(root, 'production')
  await mkdir(dir, { recursive: true })
  if ((await realpath(dir)) !== dir) fail('制作目录无效。')
  const path = join(dir, 'take-' + randomUUID())
  await mkdir(path, { mode: 0o700 })
  try {
    for (const f of v.files) {
      signal?.throwIfAborted()
      const target = join(path, f.path)
      await mkdir(dirname(target), { recursive: true })
      if ((await realpath(dirname(target))) !== dirname(target))
        fail('工作目录已变化。')
      await copyFile(
        blob(root, f.sha256),
        target,
        constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
      )
      if ((await portableDigest(target)) !== f.sha256)
        fail('工作副本校验失败。')
    }
    return path
  } catch (error) {
    await rm(path, { recursive: true, force: true })
    throw error
  }
}

// Only remove directories created for this individual operation. An explicit
// checkout remains the caller's editable copy.
export async function inScratchCopy<T>(
  root: string,
  v: SourceVersion,
  signal: AbortSignal | undefined,
  work: (directory: string) => Promise<T>,
) {
  const directory = await checkout(root, v, signal)
  try {
    signal?.throwIfAborted()
    return await work(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
