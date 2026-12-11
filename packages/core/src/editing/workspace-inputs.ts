import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, mkdir, readFile, readdir, realpath } from 'node:fs/promises'
import { basename, extname, join, relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'
import { probeMedia } from './analysis/media-process'
import { resolveLinkedVideo } from './linked-media'
import type { VideoAsset, VideoProjectResult } from './types'

const kinds = new Map<string, VideoAsset['kind']>([
  ...['.mp4', '.mov', '.m4v', '.webm'].map((ext) => [ext, 'video'] as const),
  ...['.png', '.jpg', '.jpeg', '.webp', '.gif'].map(
    (ext) => [ext, 'image'] as const,
  ),
  ...['.wav', '.m4a', '.mp3', '.aac', '.flac', '.ogg'].map(
    (ext) => [ext, 'audio'] as const,
  ),
])
const referenceExts = new Set(['.txt', '.md', '.srt', '.vtt'])
const receiptFolder = '.cutroom'
const receiptFile = `${receiptFolder}/output-receipts.json`
const receiptLocks = new Map<string, Promise<unknown>>()
const receiptEntrySchema = z.object({
  path: z.string().min(1).max(4096),
  fingerprint: z.string().min(1).max(4500),
  sizeBytes: z.number().int().positive().optional(),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  revision: z.number().int().nonnegative().optional(),
  recordedAt: z.string().max(64).optional(),
  source: z.enum(['export', 'managed', 'verified_legacy_receipt']).optional(),
})
const receiptSchema = z.object({
  projectId: z.string().min(1).max(128),
  outputs: z.array(receiptEntrySchema).max(2000),
})

export type WorkspaceOutputReceipt = z.infer<typeof receiptEntrySchema>

export interface VerifiedLegacyReceipt {
  projectId: string
  revision: number | null
  path: string
  sizeBytes: number
  sha256: string
  receiptPath: string
  verified: true
}

export interface WorkspaceMediaCandidate {
  path: string
  kind: VideoAsset['kind']
  displayName: string
}

export interface WorkspaceMediaInventory {
  sources: VideoAsset[]
  outputs: WorkspaceMediaCandidate[]
  unresolved: WorkspaceMediaCandidate[]
}

export async function workspaceInputs(
  root: string,
  limit = 1000,
  accepts: (extension: string) => boolean = (ext) =>
    kinds.has(ext) || referenceExts.has(ext),
): Promise<string[]> {
  const files: string[] = []
  const pending = [{ path: '', depth: 0 }]
  let inspected = 0
  while (pending.length && files.length < limit && inspected < 12_000) {
    const { path, depth } = pending.shift()!
    const absolute = resolve(root, path)
    if (absolute !== root && !(await safeWorkspaceFile(root, path, true)))
      continue
    const entries = await readdir(absolute, { withFileTypes: true })
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (++inspected > 12_000 || files.length >= limit) break
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const relative = path ? `${path}/${entry.name}` : entry.name
      if (entry.isDirectory() && depth < 6)
        pending.push({ path: relative, depth: depth + 1 })
      if (!entry.isFile()) continue
      const ext = extname(entry.name).toLowerCase()
      if (accepts(ext)) files.push(relative)
    }
  }
  return files
}

export async function safeWorkspaceFile(
  root: string,
  path: string,
  directory = false,
): Promise<string | null> {
  const absolute = resolve(root, path)
  if (!absolute.startsWith(`${root}${sep}`)) return null
  try {
    const info = await lstat(absolute)
    if (!(directory ? info.isDirectory() : info.isFile())) return null
    return (await realpath(absolute)) === absolute ? absolute : null
  } catch (cause) {
    if (
      ['ENOENT', 'ENOTDIR'].includes(
        (cause as NodeJS.ErrnoException).code ?? '',
      )
    )
      return null
    throw cause
  }
}

export async function sourceFileFingerprint(
  root: string,
  file: string | VideoAsset,
): Promise<string | undefined> {
  if (typeof file !== 'string' && file.linkedSource)
    return (await resolveLinkedVideo(root, file))
      ? `sha256:${file.linkedSource.sha256}`
      : undefined
  const path = typeof file === 'string' ? file : file.path
  const absolute = await safeWorkspaceFile(root, path)
  if (!absolute) return undefined
  const info = await lstat(absolute, { bigint: true }).catch(
    (cause: NodeJS.ErrnoException) => {
      if (cause.code === 'ENOENT') return null
      throw cause
    },
  )
  if (!info?.isFile() || !info.size) return undefined
  return JSON.stringify([
    path,
    String(info.size),
    String(info.mtimeNs),
    String(info.ino),
    String(info.ctimeNs),
  ])
}

export function editingReferences(
  files: readonly string[],
  extraPaths: readonly string[] = [],
): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const push = (file: string) => {
    const lower = file.toLowerCase()
    if (lower === 'timeline.json' || lower === 'video-edit.json') return
    if (seen.has(file)) return
    seen.add(file)
    out.push(file)
  }
  for (const file of extraPaths) push(file)
  for (const file of files) {
    if (referenceExts.has(extname(file).toLowerCase())) push(file)
  }
  return out.slice(0, 100)
}

function parseLocalFingerprintTuple(
  fingerprint: string,
): [string, string, string, string, string] | null {
  try {
    const parsed = JSON.parse(fingerprint)
    if (
      Array.isArray(parsed) &&
      parsed.length === 5 &&
      parsed.every((item) => typeof item === 'string')
    ) {
      return parsed as [string, string, string, string, string]
    }
  } catch {
    // not a local tuple
  }
  return null
}

/**
 * Matches a stored output fingerprint against the live file fingerprint.
 * Tolerates benign macOS `ctimeNs` metadata updates (e.g. Spotlight/xattr)
 * ONLY when path, size, mtimeNs, AND inode all match identically; any byte
 * overwrite or file replacement changes size/mtimeNs/ino and is rejected.
 */
function fingerprintMatches(
  stored: string,
  current: string | undefined,
): boolean {
  if (!current) return false
  if (stored === current) return true
  const a = parseLocalFingerprintTuple(stored)
  const b = parseLocalFingerprintTuple(current)
  if (!a || !b) return false
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]
}

export async function readWorkspaceOutputReceipts(
  root: string,
  projectId: string,
): Promise<WorkspaceOutputReceipt[]> {
  const canonicalRoot = await realpath(root).catch(() => null)
  if (!canonicalRoot) return []
  return outputReceipts(canonicalRoot, projectId)
}

async function outputReceipts(
  root: string,
  projectId: string,
): Promise<WorkspaceOutputReceipt[]> {
  const path = await safeWorkspaceFile(root, receiptFile)
  if (!path || (await lstat(path)).size > 12 * 1024 * 1024) return []
  const raw: unknown = await readFile(path, 'utf8')
    .then((text) => JSON.parse(text))
    .catch(() => undefined)
  const data = receiptSchema.safeParse(raw)
  return data.success && data.data.projectId === projectId
    ? data.data.outputs
    : []
}

async function exportJobOutputs(
  root: string,
  projectId: string,
): Promise<Map<string, { sizeBytes: number; sha256: string }>> {
  const result = new Map<string, { sizeBytes: number; sha256: string }>()
  const folder = `${receiptFolder}/export-jobs`
  const directory = await safeWorkspaceFile(root, folder, true)
  if (!directory) return result
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  )
  for (const entry of entries
    .filter((item) => item.isFile() && item.name.endsWith('.json'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(-200)) {
    const file = await safeWorkspaceFile(root, `${folder}/${entry.name}`)
    if (!file) continue
    try {
      const info = await lstat(file)
      if (!info.isFile() || info.size > 1024 * 1024) continue
      const parsed = JSON.parse(await readFile(file, 'utf8')) as {
        projectId?: unknown
        status?: unknown
        output?: { path?: unknown; sizeBytes?: unknown; sha256?: unknown }
        audioOutput?: { path?: unknown; sizeBytes?: unknown; sha256?: unknown }
      }
      if (parsed.projectId !== projectId || parsed.status !== 'succeeded')
        continue
      for (const media of [parsed.output, parsed.audioOutput]) {
        if (
          media &&
          typeof media.path === 'string' &&
          typeof media.sizeBytes === 'number' &&
          media.sizeBytes > 0 &&
          typeof media.sha256 === 'string' &&
          /^[a-f0-9]{64}$/.test(media.sha256)
        ) {
          const normalized = media.path.split('\\').join('/')
          result.set(normalized, {
            sizeBytes: media.sizeBytes,
            sha256: media.sha256,
          })
        }
      }
    } catch {
      // ignore malformed export job record
    }
  }
  return result
}

/** Records the exact in-workspace file produced by an explicit or verified export action. */
export async function recordWorkspaceOutput(
  snapshot: VideoProjectResult,
  absolutePath: string,
  meta?: {
    sha256?: string
    sizeBytes?: number
    revision?: number
    source?: WorkspaceOutputReceipt['source']
  },
): Promise<void> {
  const root = await realpath(snapshot.projectPath)
  const path = relative(root, absolutePath).split(sep).join('/')
  if (
    !path ||
    path.startsWith('../') ||
    path === '..' ||
    path.split('/').some((part) => part.startsWith('.'))
  )
    return
  const before = receiptLocks.get(root) ?? Promise.resolve()
  const operation = before
    .catch(() => {})
    .then(async () => {
      const fingerprint = await sourceFileFingerprint(root, path)
      if (!fingerprint) return
      const abs = await safeWorkspaceFile(root, path)
      if (!abs) return
      const stat = await lstat(abs)
      const sizeBytes = meta?.sizeBytes ?? stat.size
      const sha256 =
        meta?.sha256 ??
        (sizeBytes > 0 && sizeBytes <= 512 * 1024 * 1024
          ? await digestFile(abs, sizeBytes)
          : undefined)
      const directory = join(root, receiptFolder)
      await mkdir(directory, { recursive: true })
      if (!(await safeWorkspaceFile(root, receiptFolder, true)))
        throw new EmperorError(
          '无法记录工程内的已导出文件。',
          'output_receipt_unavailable',
        )
      const existing = await outputReceipts(root, snapshot.project.projectId)
      const entry: WorkspaceOutputReceipt = {
        path,
        fingerprint,
        ...(sizeBytes > 0 ? { sizeBytes } : {}),
        ...(sha256 ? { sha256 } : {}),
        revision: meta?.revision ?? snapshot.project.revision,
        recordedAt: new Date().toISOString(),
        source: meta?.source ?? 'export',
      }
      const outputs = [
        ...existing.filter((output) => output.path !== path),
        entry,
      ].slice(-2000)
      await writeJsonAtomic(
        join(root, receiptFile),
        { projectId: snapshot.project.projectId, outputs },
        { mode: 0o600 },
      )
    })
  receiptLocks.set(root, operation)
  try {
    await operation
  } finally {
    if (receiptLocks.get(root) === operation) receiptLocks.delete(root)
  }
}

const LEGACY_EXPORT_RECEIPT_WHITELIST = new Set([
  'production/导出回执.json',
  'production/export-receipt.json',
])

/**
 * Strictly adapts and verifies a whitelisted legacy `导出回执.json` file
 * (supporting both `{ projectId, revision, path, sha256 }` and
 * `{ kind: "done", path, revision, sizeBytes }` shapes). Rejects malformed JSON,
 * mismatched project IDs, symlinked/escaping targets, or modified file bytes.
 */
export async function verifyLegacyExportReceipt(
  snapshot: VideoProjectResult,
  receiptRelativePath = 'production/导出回执.json',
): Promise<VerifiedLegacyReceipt | null> {
  const normalizedReceipt = receiptRelativePath.replace(/\\/g, '/').trim()
  if (!LEGACY_EXPORT_RECEIPT_WHITELIST.has(normalizedReceipt)) return null
  const root = await realpath(snapshot.projectPath).catch(() => null)
  if (!root) return null
  const receiptAbs = await safeWorkspaceFile(root, normalizedReceipt)
  if (!receiptAbs) return null
  let raw: Record<string, unknown>
  try {
    const info = await lstat(receiptAbs)
    if (!info.isFile() || info.size > 512 * 1024) return null
    const parsed = JSON.parse(await readFile(receiptAbs, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return null
    raw = parsed as Record<string, unknown>
  } catch {
    return null
  }

  // Project ID check when present in receipt
  if (raw.projectId !== undefined) {
    if (
      typeof raw.projectId !== 'string' ||
      raw.projectId !== snapshot.project.projectId
    ) {
      return null
    }
  }

  if (typeof raw.path !== 'string' || !raw.path.trim()) return null
  const rawTarget = raw.path.trim()
  let relTarget: string
  if (rawTarget.startsWith('/')) {
    const resolvedTarget = resolve(rawTarget)
    if (!resolvedTarget.startsWith(`${root}${sep}`)) return null
    relTarget = relative(root, resolvedTarget).split(sep).join('/')
  } else {
    relTarget = rawTarget.replace(/\\/g, '/')
  }
  if (
    !relTarget ||
    relTarget.startsWith('../') ||
    relTarget === '..' ||
    relTarget.split('/').some((part) => !part || part.startsWith('.'))
  ) {
    return null
  }
  if (!kinds.has(extname(relTarget).toLowerCase())) return null
  const targetAbs = await safeWorkspaceFile(root, relTarget)
  if (!targetAbs) return null
  const targetInfo = await lstat(targetAbs).catch(() => null)
  if (!targetInfo?.isFile() || targetInfo.size <= 0) return null

  const declaredSha =
    typeof raw.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(raw.sha256)
      ? raw.sha256.toLowerCase()
      : null
  const declaredSize =
    typeof raw.sizeBytes === 'number' &&
    Number.isInteger(raw.sizeBytes) &&
    raw.sizeBytes > 0
      ? raw.sizeBytes
      : null
  const declaredRevision =
    typeof raw.revision === 'number' &&
    Number.isInteger(raw.revision) &&
    raw.revision >= 0
      ? raw.revision
      : null

  // Require verifiable byte-level evidence (SHA-256 OR explicit done receipt + matching sizeBytes)
  const hasDoneReceiptEvidence =
    raw.kind === 'done' && declaredSize !== null && declaredRevision !== null
  if (!declaredSha && !hasDoneReceiptEvidence) return null
  if (declaredSize !== null && targetInfo.size !== declaredSize) return null

  const actualSha = await digestFile(targetAbs, targetInfo.size)
  if (!actualSha) return null
  if (declaredSha && actualSha !== declaredSha) return null

  return {
    projectId: snapshot.project.projectId,
    revision: declaredRevision,
    path: relTarget,
    sizeBytes: targetInfo.size,
    sha256: actualSha,
    receiptPath: normalizedReceipt,
    verified: true,
  }
}

/** Verifies a whitelisted legacy export receipt and registers it into `.cutroom/output-receipts.json`. */
export async function registerVerifiedLegacyExportReceipt(
  snapshot: VideoProjectResult,
  receiptRelativePath = 'production/导出回执.json',
): Promise<VerifiedLegacyReceipt | null> {
  const verified = await verifyLegacyExportReceipt(
    snapshot,
    receiptRelativePath,
  )
  if (!verified) return null
  const root = await realpath(snapshot.projectPath)
  const targetAbs = await safeWorkspaceFile(root, verified.path)
  if (!targetAbs) return null
  await recordWorkspaceOutput(snapshot, targetAbs, {
    sha256: verified.sha256,
    sizeBytes: verified.sizeBytes,
    revision: verified.revision ?? snapshot.project.revision,
    source: 'verified_legacy_receipt',
  })
  return verified
}

async function legacyReviewSizes(root: string): Promise<Map<number, string[]>> {
  const folder = `${receiptFolder}/precision`
  const directory = await safeWorkspaceFile(root, folder, true)
  const filesBySize = new Map<number, string[]>()
  if (!directory) return filesBySize
  const runs = await readdir(directory, { withFileTypes: true })
  for (const run of runs
    .filter(
      (entry) => entry.isDirectory() && /^[a-f\d-]{36}$/i.test(entry.name),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 40)) {
    const runPath = `${folder}/${run.name}`
    const current = await safeWorkspaceFile(root, runPath, true)
    if (!current) continue
    const entries = await readdir(current, { withFileTypes: true })
    const reviews = entries
      .filter((entry) => entry.isFile() && /^review-\d+\.mp4$/.test(entry.name))
      .sort((a, b) => b.name.localeCompare(a.name, 'en', { numeric: true }))
    for (const review of reviews.slice(0, 24)) {
      const path = await safeWorkspaceFile(root, `${runPath}/${review.name}`)
      if (!path) continue
      const { size } = await lstat(path)
      if (size > 0)
        filesBySize.set(size, [...(filesBySize.get(size) ?? []), path])
    }
  }
  return filesBySize
}

async function digestFile(
  path: string,
  size: number,
): Promise<string | undefined> {
  try {
    const hash = createHash('sha256')
    const before = await lstat(path, { bigint: true })
    if (!before.isFile() || before.size !== BigInt(size)) return undefined
    for await (const chunk of createReadStream(path, { end: size - 1 }))
      hash.update(chunk)
    const after = await lstat(path, { bigint: true })
    if (after.ino !== before.ino || after.ctimeNs !== before.ctimeNs)
      return undefined
    return hash.digest('hex')
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause
    return undefined
  }
}

export async function workspaceMediaInventory(
  snapshot: VideoProjectResult,
): Promise<WorkspaceMediaInventory> {
  const root = await realpath(snapshot.projectPath)
  const sources = snapshot.project.assets
  const registered = new Set(sources.map((asset) => resolve(root, asset.path)))
  const [files, storedOutputs, jobOutputs, legacyReviews] = await Promise.all([
    workspaceInputs(root),
    outputReceipts(root, snapshot.project.projectId),
    exportJobOutputs(root, snapshot.project.projectId),
    legacyReviewSizes(root),
  ])
  const receipts = new Map(storedOutputs.map((output) => [output.path, output]))
  const outputHashes = new Map<string, string | undefined>()
  const outputs: WorkspaceMediaCandidate[] = []
  const unresolved: WorkspaceMediaCandidate[] = []
  let comparisonBytes = 512 * 1024 * 1024
  for (const path of files) {
    const kind = kinds.get(extname(path).toLowerCase())
    if (!kind || registered.has(resolve(root, path))) continue
    const absolute = await safeWorkspaceFile(root, path)
    if (!absolute) continue
    const candidate = { path, kind, displayName: basename(path) }
    const receipt = receipts.get(path)
    const liveFingerprint = await sourceFileFingerprint(root, path)
    let isOutput =
      Boolean(receipt) &&
      fingerprintMatches(receipt!.fingerprint, liveFingerprint)
    if (!isOutput && receipt?.sha256) {
      const { size } = await lstat(absolute)
      if (
        (receipt.sizeBytes === undefined || size === receipt.sizeBytes) &&
        size <= comparisonBytes
      ) {
        comparisonBytes -= size
        const hash = await digestFile(absolute, size)
        if (hash && hash === receipt.sha256) isOutput = true
      }
    }
    if (!isOutput) {
      const jobMedia = jobOutputs.get(path)
      if (jobMedia) {
        const { size } = await lstat(absolute)
        if (size === jobMedia.sizeBytes && size <= comparisonBytes) {
          comparisonBytes -= size
          const hash = await digestFile(absolute, size)
          if (hash && hash === jobMedia.sha256) isOutput = true
        }
      }
    }
    if (!isOutput && kind === 'video') {
      const { size } = await lstat(absolute)
      const matches = legacyReviews.get(size)
      if (matches && size <= comparisonBytes) {
        comparisonBytes -= size
        const hash = await digestFile(absolute, size)
        for (const match of matches) {
          if (!hash) break
          if (!outputHashes.has(match)) {
            if (size > comparisonBytes) continue
            comparisonBytes -= size
            outputHashes.set(match, await digestFile(match, size))
          }
          isOutput = hash === outputHashes.get(match)
          if (isOutput) break
        }
      }
    }
    // Receipts, export jobs, and matching review bytes identify previous renders.
    if (isOutput) outputs.push(candidate)
    else unresolved.push(candidate)
  }
  return { sources, outputs, unresolved }
}

export async function discoverWorkspaceMedia(
  snapshot: VideoProjectResult,
  ffmpegPath: string,
  selectedPaths: readonly string[] = [],
): Promise<VideoAsset[]> {
  const paths = [...new Set(selectedPaths)]
  if (!paths.length) return []
  const projectPath = await realpath(snapshot.projectPath)
  const { unresolved, sources } = await workspaceMediaInventory(snapshot)
  const candidates = new Map(unresolved.map((item) => [item.path, item]))
  if (
    paths.length + sources.length > 2_000 ||
    paths.some((path) => !candidates.has(path))
  )
    throw new EmperorError(
      '请选择素材清单中待确认的文件。',
      'invalid_workspace_source_selection',
    )
  const assets: VideoAsset[] = []
  for (let index = 0; index < paths.length; index += 4) {
    const batch = await Promise.all(
      paths
        .slice(index, index + 4)
        .map(async (path): Promise<VideoAsset | null> => {
          const file = await safeWorkspaceFile(projectPath, path)
          if (!file) return null
          const { kind, displayName } = candidates.get(path)!
          const media = await probeMedia(ffmpegPath, file).catch(() => null)
          if (!media) return null
          if (kind !== 'image' && (!media.duration || media.duration > 86_400))
            return null
          if (kind !== 'audio' && !media.video) return null
          if (kind === 'audio' && !media.audio) return null
          return {
            id: `workspace-${createHash('sha256').update(path).digest('hex').slice(0, 24)}`,
            kind,
            path,
            displayName,
            origin: { kind: 'imported' },
            ...(kind === 'video' && { hasAudio: Boolean(media.audio) }),
            duration: kind === 'image' ? null : media.duration,
            width: media.video?.width ?? null,
            height: media.video?.height ?? null,
          }
        }),
    )
    assets.push(...batch.filter((asset) => asset !== null))
  }
  if (assets.length !== paths.length)
    throw new EmperorError(
      '有已选择的素材无法读取，请检查文件后重试。',
      'workspace_source_unavailable',
    )
  return assets
}
