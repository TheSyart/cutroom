import { lstat, mkdir, readFile, realpath } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { withPersistenceLock } from '../store/persistence/io'
import { writeJsonAtomic } from '../store/atomic-json'
import { PROJECT_PRIVATE_DIR } from './project-layout'
import { safeWorkspaceFile, workspaceInputs } from './workspace-inputs'

export const PRODUCTION_INDEX_FILE = `${PROJECT_PRIVATE_DIR}/production-index.json`

export const productionArtifactRoleSchema = z.enum([
  'script',
  'shotbook',
  'brief',
  'review',
  'delivery',
  'reference',
])

export const productionArtifactFormatSchema = z.enum([
  'markdown',
  'json',
  'text',
  'srt',
  'vtt',
])

export const productionArtifactStatusSchema = z.enum([
  'draft',
  'confirmed',
  'archived',
])

export const productionArtifactEntrySchema = z
  .object({
    role: productionArtifactRoleSchema,
    path: z.string().trim().min(1).max(4096),
    format: productionArtifactFormatSchema,
    status: productionArtifactStatusSchema,
    revision: z.number().int().nonnegative().optional(),
    label: z.string().trim().min(1).max(160).optional(),
    updatedAt: z.string().min(1).max(64),
  })
  .strict()

export const productionIndexSchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: z.string().min(1).max(128),
    entries: z.array(productionArtifactEntrySchema).max(200),
  })
  .strict()

export type ProductionArtifactRole = z.infer<
  typeof productionArtifactRoleSchema
>
export type ProductionArtifactFormat = z.infer<
  typeof productionArtifactFormatSchema
>
export type ProductionArtifactStatus = z.infer<
  typeof productionArtifactStatusSchema
>
export type ProductionArtifactEntry = z.infer<
  typeof productionArtifactEntrySchema
>
export type ProductionIndex = z.infer<typeof productionIndexSchema>

export interface DiscoveredProductionArtifact extends ProductionArtifactEntry {
  source: 'index' | 'fallback'
}

const ROOT_MANIFEST_JSON = new Set([
  'timeline.json',
  'video-edit.json',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
])

export function inferArtifactFormat(
  path: string,
): ProductionArtifactFormat | null {
  switch (extname(path).toLowerCase()) {
    case '.md':
      return 'markdown'
    case '.json':
      return 'json'
    case '.txt':
      return 'text'
    case '.srt':
      return 'srt'
    case '.vtt':
      return 'vtt'
    default:
      return null
  }
}

export function isDisallowedArtifactPath(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, '/')
  if (!normalized || normalized.startsWith('/')) return true
  const parts = normalized.split('/')
  if (
    parts.some(
      (part) =>
        !part ||
        part === '.' ||
        part === '..' ||
        part.startsWith('.') ||
        part === 'node_modules',
    )
  ) {
    return true
  }
  if (parts.length === 1 && ROOT_MANIFEST_JSON.has(parts[0]!.toLowerCase())) {
    return true
  }
  return false
}

export async function readProductionIndex(
  root: string,
  projectId: string,
): Promise<ProductionIndex | null> {
  const canonicalRoot = await realpath(root).catch(() => null)
  if (!canonicalRoot) return null
  const file = await safeWorkspaceFile(canonicalRoot, PRODUCTION_INDEX_FILE)
  if (!file) return null
  try {
    const info = await lstat(file)
    if (!info.isFile() || info.size > 2 * 1024 * 1024) return null
    const parsed = productionIndexSchema.safeParse(
      JSON.parse(await readFile(file, 'utf8')),
    )
    if (!parsed.success || parsed.data.projectId !== projectId) return null
    return parsed.data
  } catch {
    return null
  }
}

export async function prepareProductionArtifacts(
  root: string,
  projectId: string,
  inputs: ReadonlyArray<{
    role: ProductionArtifactRole
    path: string
    status?: ProductionArtifactStatus
    revision?: number
    label?: string
  }>,
) {
  const canonicalRoot = await realpath(root)
  const prepared: ProductionArtifactEntry[] = []
  const now = new Date().toISOString()
  for (const item of inputs) {
    const cleanPath = item.path.replace(/\\/g, '/').trim()
    if (isDisallowedArtifactPath(cleanPath)) {
      throw new EmperorError(
        `制作资料路径「${item.path}」不在允许的工程相对路径范围内。`,
        'invalid_artifact_path',
      )
    }
    const format = inferArtifactFormat(cleanPath)
    if (!format) {
      throw new EmperorError(
        `制作资料「${item.path}」仅支持 .md / .json / .txt / .srt / .vtt 格式。`,
        'invalid_artifact_format',
      )
    }
    const abs = await safeWorkspaceFile(canonicalRoot, cleanPath)
    if (!abs) {
      throw new EmperorError(
        `制作资料「${cleanPath}」不存在或不可访问。`,
        'artifact_not_found',
      )
    }
    const entry: ProductionArtifactEntry = productionArtifactEntrySchema.parse({
      role: item.role,
      path: cleanPath,
      format,
      status: item.status ?? 'confirmed',
      ...(item.revision !== undefined ? { revision: item.revision } : {}),
      ...(item.label?.trim() ? { label: item.label.trim() } : {}),
      updatedAt: now,
    })
    prepared.push(entry)
  }
  return async () => {
    const privateDir = join(canonicalRoot, PROJECT_PRIVATE_DIR)
    await mkdir(privateDir, { recursive: true, mode: 0o700 })
    if ((await realpath(privateDir)) !== privateDir)
      throw new EmperorError('工程资料目录无效。', 'invalid_artifact_path')
    const file = join(canonicalRoot, PRODUCTION_INDEX_FILE)
    return withPersistenceLock(file, async () => {
      const existing = await readProductionIndex(canonicalRoot, projectId)
      const byKey = new Map<string, ProductionArtifactEntry>()
      for (const entry of [...(existing?.entries ?? []), ...prepared]) {
        byKey.set(`${entry.role}:${entry.path}`, entry)
      }
      const next: ProductionIndex = {
        schemaVersion: 1,
        projectId,
        entries: [...byKey.values()].slice(-200),
      }
      await writeJsonAtomic(file, next, { mode: 0o600 })
      return next
    })
  }
}

export async function upsertProductionArtifacts(
  ...args: Parameters<typeof prepareProductionArtifacts>
) {
  const commit = await prepareProductionArtifacts(...args)
  return commit()
}

function classifyLegacyFallback(
  relPath: string,
): { role: ProductionArtifactRole; label?: string } | null {
  if (isDisallowedArtifactPath(relPath)) return null
  const lower = relPath.toLowerCase()
  const base = basename(relPath)
  const lowerBase = base.toLowerCase()
  if (lower === 'editing-brief.md') {
    return { role: 'brief', label: '剪辑简报' }
  }
  if (lowerBase === 'shotbook.md' || lower === 'production/shotbook.md') {
    return { role: 'shotbook', label: '分镜表' }
  }
  if (
    lower.endsWith('.json') &&
    (lower.startsWith('generated-inputs/') ||
      lower.startsWith('production/') ||
      lower.startsWith('scripts/'))
  ) {
    if (
      /口播|旁白|脚本|文案|台词|script|narration/i.test(base) &&
      !/回执|receipt|audit|check|seed-/i.test(base)
    ) {
      return { role: 'script', label: '口播稿' }
    }
    if (/导出回执|export[-_]?receipt/i.test(base)) {
      return { role: 'delivery', label: '导出回执' }
    }
  }
  return null
}

/**
 * Discovers structured production artifacts by logical role (`script`, `shotbook`,
 * `brief`, `review`, `delivery`, `reference`). Combines explicit `.cutroom/production-index.json`
 * entries with a narrow, safe legacy fallback whitelist (never pulling in hidden dirs,
 * symlinks, root manifests, or arbitrary QA JSON files).
 */
export async function discoverProductionArtifacts(
  root: string,
  projectId: string,
  scannedFiles?: readonly string[],
): Promise<DiscoveredProductionArtifact[]> {
  const canonicalRoot = await realpath(root).catch(() => null)
  if (!canonicalRoot) return []
  const result: DiscoveredProductionArtifact[] = []
  const seenPaths = new Set<string>()

  const index = await readProductionIndex(canonicalRoot, projectId)
  if (index) {
    for (const entry of index.entries) {
      if (isDisallowedArtifactPath(entry.path)) continue
      const abs = await safeWorkspaceFile(canonicalRoot, entry.path)
      if (!abs) continue
      result.push({ ...entry, source: 'index' })
      seenPaths.add(entry.path)
    }
  }

  const files =
    scannedFiles ??
    (await workspaceInputs(
      canonicalRoot,
      1000,
      (ext) =>
        ext === '.md' ||
        ext === '.json' ||
        ext === '.txt' ||
        ext === '.srt' ||
        ext === '.vtt',
    ))

  for (const relPath of files) {
    if (seenPaths.has(relPath)) continue
    const match = classifyLegacyFallback(relPath)
    if (!match) continue
    const format = inferArtifactFormat(relPath)
    if (!format) continue
    const abs = await safeWorkspaceFile(canonicalRoot, relPath)
    if (!abs) continue
    const info = await lstat(abs).catch(() => null)
    if (!info?.isFile() || info.size > 1024 * 1024) continue
    result.push({
      role: match.role,
      path: relPath,
      format,
      status: 'draft',
      ...(match.label ? { label: match.label } : {}),
      updatedAt: info.mtime.toISOString(),
      source: 'fallback',
    })
    seenPaths.add(relPath)
  }

  return result
}
