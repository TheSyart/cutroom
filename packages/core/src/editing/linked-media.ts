import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, opendir, readlink, realpath } from 'node:fs/promises'
import type { BigIntStats } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join } from 'node:path'
import { EmperorError } from '../errors'
import type { VideoAsset, VideoProjectReconnectInput } from './types'

const formats = new Set(['.mp4', '.mov', '.m4v', '.webm'])
const managedVideo = /^assets\/[a-f0-9-]+\.(?:mp4|mov|m4v|webm)$/i
const libraryExtensions = {
  audio: new Set(['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg']),
  image: new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']),
  video: formats,
}
const digests = new Map<string, Promise<string>>()

export function isLinkedVideoSource(path: string): boolean {
  return formats.has(extname(path).toLowerCase())
}

export function isImportableMediaSource(path: string): boolean {
  const ext = extname(path).toLowerCase()
  return (
    formats.has(ext) ||
    libraryExtensions.audio.has(ext) ||
    libraryExtensions.image.has(ext)
  )
}

export function isManagedVideoPath(path: string): boolean {
  return managedVideo.test(path)
}

export function isLibraryAssetPath(path: string): boolean {
  return /^assets\/library-[a-f0-9]{64}\.[a-z0-9]{1,12}$/.test(path)
}

export function validLibraryAssetLink(asset: VideoAsset): boolean {
  const id = asset.libraryResourceId
  const source = asset.linkedSource
  if (!id || !source || source.sha256 !== id) return false
  const extension = extname(asset.path)
  return (
    libraryExtensions[asset.kind].has(extension) &&
    asset.path === 'assets/library-' + id + extension &&
    isAbsolute(source.path) &&
    basename(source.path) === id + extension &&
    basename(dirname(source.path)) === id.slice(0, 2) &&
    basename(dirname(dirname(source.path))) === 'originals'
  )
}

function identity(info: BigIntStats): string {
  return [info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs].join(':')
}

export function isMissingFile(cause: unknown): boolean {
  const code = (cause as NodeJS.ErrnoException)?.code
  return code === 'ENOENT' || code === 'ENOTDIR'
}

type HashOptions = { signal?: AbortSignal; progress?: (bytes: number) => void }

async function hashSource(
  path: string,
  signature: string,
  options?: HashOptions,
): Promise<string> {
  options?.signal?.throwIfAborted()
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const before = await file.stat({ bigint: true })
    if (!before.isFile() || identity(before) !== signature)
      throw new Error('视频文件在读取前发生了变化。')
    const hash = createHash('sha256')
    let bytes = 0
    let lastUpdate = 0
    for await (const chunk of file.createReadStream({
      autoClose: false,
      highWaterMark: 1024 * 1024,
      signal: options?.signal,
    })) {
      hash.update(chunk)
      bytes += chunk.length
      if (options?.progress && Date.now() - lastUpdate >= 120) {
        lastUpdate = Date.now()
        options.progress(bytes)
      }
    }
    if (identity(await file.stat({ bigint: true })) !== signature)
      throw new Error('视频文件在读取期间发生了变化，请重新导入。')
    return hash.digest('hex')
  } finally {
    await file.close()
  }
}

async function sourceHash(
  path: string,
  signature: string,
  options?: HashOptions,
): Promise<string> {
  if (options?.signal) return hashSource(path, signature, options)
  const key = JSON.stringify([path, signature])
  let pending = digests.get(key)
  if (!pending) {
    if (digests.size >= 128) digests.delete(digests.keys().next().value!)
    pending = hashSource(path, signature, options)
    digests.set(key, pending)
    void pending.catch(() => {
      if (digests.get(key) === pending) digests.delete(key)
    })
  }
  return pending
}

export async function fingerprintLinkedVideo(
  path: string,
  options?: HashOptions,
): Promise<NonNullable<VideoAsset['linkedSource']>> {
  if (
    !isAbsolute(path) ||
    !isLinkedVideoSource(path) ||
    (await realpath(path)) !== path
  )
    throw new EmperorError('原片必须是本地视频文件。', 'invalid_import')
  const info = await lstat(path, { bigint: true })
  if (!info.isFile())
    throw new EmperorError('原片必须是本地视频文件。', 'invalid_import')
  const signature = identity(info)
  return {
    path,
    sha256: await sourceHash(path, signature, options),
    identity: signature,
  }
}

const reconnectEntryLimit = 10_000
const reconnectDepthLimit = 32
type ReconnectScanOptions = {
  signal?: AbortSignal
  allowPath?: (path: string) => Promise<boolean>
}

export async function matchLinkedVideoSources(
  targets: readonly VideoAsset[],
  selection: VideoProjectReconnectInput['selection'],
  options: ReconnectScanOptions = {},
): Promise<Map<string, NonNullable<VideoAsset['linkedSource']>>> {
  options.signal?.throwIfAborted()
  if (!isAbsolute(selection.path))
    throw new EmperorError('请选择视频原片或素材文件夹。', 'invalid_import')
  const selected = await lstat(selection.path).catch(() => null)
  if (
    selection.kind === 'file' ? !selected?.isFile() : !selected?.isDirectory()
  )
    throw new EmperorError('所选文件或文件夹不可用。', 'invalid_import')
  const root = await realpath(selection.path)
  const rootInfo = await lstat(root, { bigint: true })
  const original = await lstat(selection.path, { bigint: true })
  if (identity(original) !== identity(rootInfo))
    throw new EmperorError('所选文件或文件夹已发生变化。', 'invalid_import')
  if (options.allowPath && !(await options.allowPath(root)))
    throw new EmperorError('该位置受保护，无法重新连接原片。', 'invalid_import')

  const sizes = new Set<string>()
  let sizeUnrecorded = false
  const outstanding = new Set<string>()
  for (const asset of targets) {
    const source = asset.linkedSource!
    const size = source.identity?.split(':')[2]
    if (size && /^\d+$/.test(size)) sizes.add(size)
    else sizeUnrecorded = true
    outstanding.add(source.sha256)
  }
  const matches = new Map<string, NonNullable<VideoAsset['linkedSource']>>()

  const checkFile = async (path: string, info: BigIntStats) => {
    if (
      !isLinkedVideoSource(path) ||
      (!sizeUnrecorded && !sizes.has(info.size.toString())) ||
      (options.allowPath && !(await options.allowPath(path)))
    )
      return
    const source = await fingerprintLinkedVideo(path, {
      signal: options.signal,
    })
    if (!outstanding.delete(source.sha256)) return
    matches.set(source.sha256, source)
  }

  let entries = 0
  const scan = async (folder: string, depth: number): Promise<void> => {
    if (depth > reconnectDepthLimit)
      throw new EmperorError(
        '文件夹层级过深，请选择具体的素材文件夹。',
        'reconnect_folder_too_large',
      )
    if ((await realpath(folder)) !== folder) return
    for await (const entry of await opendir(folder)) {
      options.signal?.throwIfAborted()
      if (!outstanding.size) return
      if (++entries > reconnectEntryLimit)
        throw new EmperorError(
          '文件夹中项目太多，请选择范围更小的素材文件夹。',
          'reconnect_folder_too_large',
        )
      const path = join(folder, entry.name)
      if (
        !entry.isDirectory() &&
        (!entry.isFile() || !isLinkedVideoSource(path))
      )
        continue
      try {
        const info = await lstat(path, { bigint: true })
        if (info.dev !== rootInfo.dev) continue
        if (
          info.isDirectory() &&
          (!options.allowPath || (await options.allowPath(path)))
        )
          await scan(path, depth + 1)
        else if (info.isFile()) await checkFile(path, info)
      } catch (cause) {
        if (
          !isMissingFile(cause) &&
          (cause as NodeJS.ErrnoException).code !== 'EACCES'
        )
          throw cause
      }
    }
  }
  if (selection.kind === 'file') await checkFile(root, rootInfo)
  else await scan(root, 0)
  options.signal?.throwIfAborted()
  return matches
}

// Revalidation can wait on an OS permission dialog. Keep the real digest
// alive after the deadline so a retry cannot spawn duplicate file opens.
// Never trust an unverified link. Limit simultaneous probes so stalled
// files cannot consume all four default libuv workers.
const linkChecks = new Map<string, Promise<string | null>>()
const waitingChecks = new Set<() => void>()
let activeChecks = 0
function verifyLinkedSource(
  path: string,
  signature: string,
): Promise<string | null> {
  const key = JSON.stringify([path, signature])
  const existing = linkChecks.get(key)
  if (existing) return existing
  const check = new Promise<string | null>((resolve, reject) => {
    const timer = setTimeout(() => {
      // Queued work has not started. An active check stays deduplicated
      // until its file handle closes, even after callers see it as offline.
      if (waitingChecks.delete(begin)) linkChecks.delete(key)
      resolve(null)
    }, 2_000)
    function begin() {
      waitingChecks.delete(begin)
      activeChecks++
      void sourceHash(path, signature)
        .then(resolve, reject)
        .then(() => {
          clearTimeout(timer)
          linkChecks.delete(key)
          activeChecks--
          waitingChecks.values().next().value?.()
        })
    }
    if (activeChecks < 2) begin()
    else waitingChecks.add(begin)
  })
  linkChecks.set(key, check)
  return check
}

/** Only a registered video or content-addressed library link may leave the project. */
export async function resolveLinkedVideo(
  root: string,
  asset: VideoAsset,
): Promise<string | null> {
  const source = asset.linkedSource
  if (
    !source ||
    (asset.libraryResourceId
      ? !validLibraryAssetLink(asset)
      : asset.kind !== 'video' ||
        !isManagedVideoPath(asset.path) ||
        !isAbsolute(source.path) ||
        !isLinkedVideoSource(source.path))
  )
    throw new EmperorError('工程视频链接无效。', 'workspace_path_escape')

  const canonicalRoot = await realpath(root)
  const link = join(canonicalRoot, asset.path)
  try {
    const parent = dirname(link)
    if (
      !(await lstat(parent)).isDirectory() ||
      (await realpath(parent)) !== parent
    )
      throw new EmperorError('工程视频链接目录无效。', 'workspace_path_escape')
    if (!(await lstat(link)).isSymbolicLink())
      throw new EmperorError('工程视频链接已被替换。', 'workspace_path_escape')
    const linkedPath = await readlink(link)
    if (
      asset.libraryResourceId
        ? linkedPath !== source.path
        : !isAbsolute(linkedPath) || !isLinkedVideoSource(linkedPath)
    )
      return null
    const target = await lstat(linkedPath, { bigint: true })
    if (!target.isFile() || (await realpath(linkedPath)) !== linkedPath)
      return null
    const signature = identity(target)
    if (
      (asset.libraryResourceId ||
        linkedPath !== source.path ||
        signature !== source.identity) &&
      (await verifyLinkedSource(linkedPath, signature)) !== source.sha256
    )
      return null
    return linkedPath
  } catch (cause) {
    const code = (cause as NodeJS.ErrnoException)?.code
    if (
      isMissingFile(cause) ||
      code === 'EACCES' ||
      code === 'EPERM' ||
      code === 'EINTR' ||
      code === 'ETIMEDOUT'
    )
      return null
    throw cause
  }
}
