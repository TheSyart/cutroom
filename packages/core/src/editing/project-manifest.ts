import { lstat, mkdir, readFile, realpath } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import { writeJsonAtomic } from '../store/atomic-json'
import {
  motionIntensitySchema,
  motionSettingFields,
  resolveMotionIntensity,
  type MotionIntensity,
} from './motion-intensity'
import { PROJECT_PRIVATE_DIR } from './project-layout'
import { DEFAULT_PROJECT_FPS, type ExportFps } from './timebase'

export const PROJECT_MANIFEST_FILE = `${PROJECT_PRIVATE_DIR}/project.json`
export const PROJECT_COVER_FILE = `${PROJECT_PRIVATE_DIR}/cover.jpg`

const isoTimestamp = z.string().min(1).max(64)
const positiveInt = z.number().int().min(1).max(32_768)
const nonnegative = z.number().finite().nonnegative()

export const projectResolutionPresetSchema = z.enum([
  'auto',
  '16:9',
  '9:16',
  '1:1',
  'custom',
])

export const projectBaseSettingsSchema = z
  .object({
    resolution: z
      .object({
        preset: projectResolutionPresetSchema,
        width: positiveInt,
        height: positiveInt,
      })
      .strict(),
    fps: z.union([
      z.literal(24),
      z.literal(25),
      z.literal(30),
      z.literal(50),
      z.literal(60),
    ]),
    audioSampleRate: z.union([z.literal(44_100), z.literal(48_000)]),
    defaultExport: z
      .object({
        codec: z.enum(['h264', 'hevc']),
        quality: z.enum(['standard', 'recommended', 'high']),
        format: z.enum(['mp4', 'mov']).default('mp4'),
        resolutionPreset: z
          .enum(['canvas', '720p', '1080p', '2k', '4k'])
          .default('canvas'),
        exportVideo: z.boolean().default(true),
        brandOutro: z.boolean().default(true),
        exportSrt: z.boolean().default(false),
        exportAudio: z.boolean().default(false),
        audioFormat: z.enum(['mp3', 'wav', 'm4a']).default('mp3'),
      })
      .strict(),
    motionEnabled: z.boolean().optional(),
    motionIntensity: motionIntensitySchema.optional(),
  })
  .strict()
  .transform((settings) => ({
    ...settings,
    ...motionSettingFields(resolveMotionIntensity(settings)),
  }))

export const projectCoverMetaSchema = z
  .object({
    mode: z.enum(['auto', 'custom']),
    file: z.literal(PROJECT_COVER_FILE),
    assetId: z.string().min(1).max(128).optional(),
    posterTime: nonnegative.optional(),
    fingerprint: z.string().min(1).max(512).optional(),
  })
  .strict()

export const projectStatsSnapshotSchema = z
  .object({
    timelineRevision: z.number().int().nonnegative(),
    timelineMtimeMs: nonnegative,
    assetsDirMtimeMs: nonnegative,
    assetCount: z.number().int().nonnegative(),
    clipCount: z.number().int().nonnegative(),
    subtitleCount: z.number().int().nonnegative(),
    durationSeconds: nonnegative,
    sourceDurationSeconds: nonnegative,
    sizeBytes: nonnegative,
    width: positiveInt.optional(),
    height: positiveInt.optional(),
  })
  .strict()

export const projectLineageSchema = z
  .object({
    sourceProjectId: z.string().trim().min(1).max(128).optional(),
    sourceProjectName: z.string().trim().min(1).max(200).optional(),
    baseRevision: z.number().int().nonnegative().optional(),
    variantLabel: z.string().trim().min(1).max(120).optional(),
    variantNote: z.string().trim().min(1).max(400).optional(),
    evidence: z.enum(['explicit', 'cloned', 'unknown']).default('explicit'),
    recordedAt: isoTimestamp,
  })
  .strict()

export const projectManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: z.string().min(1).max(128),
    name: z.string().trim().min(1).max(200),
    createdAt: isoTimestamp,
    updatedAt: isoTimestamp,
    lastOpenedAt: isoTimestamp,
    settings: projectBaseSettingsSchema,
    cover: projectCoverMetaSchema.optional(),
    lineage: projectLineageSchema.optional(),
    stats: projectStatsSnapshotSchema,
  })
  .strict()

export type ProjectResolutionPreset = z.infer<
  typeof projectResolutionPresetSchema
>
export type ProjectBaseSettings = z.infer<typeof projectBaseSettingsSchema>
export type ProjectCoverMeta = z.infer<typeof projectCoverMetaSchema>
export type ProjectLineage = z.infer<typeof projectLineageSchema>
export type ProjectStatsSnapshot = z.infer<typeof projectStatsSnapshotSchema>
export type ProjectManifest = z.infer<typeof projectManifestSchema>

export interface ProjectBaseSettingsPatch {
  resolution?: Partial<ProjectBaseSettings['resolution']>
  fps?: ProjectBaseSettings['fps']
  audioSampleRate?: ProjectBaseSettings['audioSampleRate']
  defaultExport?: Partial<ProjectBaseSettings['defaultExport']>
  motionEnabled?: boolean
  motionIntensity?: MotionIntensity
}

export interface ProjectDirectoryStamps {
  timelineMtimeMs: number
  assetsDirMtimeMs: number
}

export function defaultProjectSettings(
  patch?: ProjectBaseSettingsPatch,
): ProjectBaseSettings {
  return {
    resolution: {
      preset: patch?.resolution?.preset ?? 'auto',
      width: patch?.resolution?.width ?? 1920,
      height: patch?.resolution?.height ?? 1080,
    },
    fps: patch?.fps ?? DEFAULT_PROJECT_FPS,
    audioSampleRate: patch?.audioSampleRate ?? 48_000,
    defaultExport: {
      codec: patch?.defaultExport?.codec ?? 'h264',
      quality: patch?.defaultExport?.quality ?? 'high',
      format: patch?.defaultExport?.format ?? 'mp4',
      resolutionPreset: patch?.defaultExport?.resolutionPreset ?? 'canvas',
      exportVideo: patch?.defaultExport?.exportVideo ?? true,
      brandOutro: patch?.defaultExport?.brandOutro ?? true,
      exportSrt: patch?.defaultExport?.exportSrt ?? false,
      exportAudio: patch?.defaultExport?.exportAudio ?? false,
      audioFormat: patch?.defaultExport?.audioFormat ?? 'mp3',
    },
    ...motionSettingFields(resolveMotionIntensity(patch)),
  }
}

export function mergeProjectSettings(
  current: ProjectBaseSettings,
  patch: ProjectBaseSettingsPatch,
): ProjectBaseSettings {
  return projectBaseSettingsSchema.parse({
    resolution: {
      ...current.resolution,
      ...(patch.resolution ?? {}),
    },
    fps: patch.fps ?? current.fps,
    audioSampleRate: patch.audioSampleRate ?? current.audioSampleRate,
    defaultExport: {
      ...current.defaultExport,
      ...(patch.defaultExport ?? {}),
    },
    ...motionSettingFields(
      resolveMotionIntensity(patch, resolveMotionIntensity(current)),
    ),
  })
}

export function sanitizeProjectFolderName(raw: string): string {
  const cleaned = raw
    // eslint-disable-next-line no-control-regex -- Path components must exclude C0 control characters.
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .trim()
    .slice(0, 60)
    .trim()
  return cleaned || '未命名剪辑'
}

async function containedRegularFile(
  root: string,
  relativePath: string,
): Promise<string | null> {
  const canonicalRoot = await realpath(root).catch(() => null)
  if (!canonicalRoot) return null
  const target = resolve(canonicalRoot, relativePath)
  const rel = relative(canonicalRoot, target)
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`)) return null
  try {
    const info = await lstat(target)
    if (info.isSymbolicLink() || !info.isFile()) return null
    if ((await realpath(target)) !== target) return null
    return target
  } catch {
    return null
  }
}

export async function readProjectManifest(
  root: string,
): Promise<ProjectManifest | null> {
  const file = await containedRegularFile(root, PROJECT_MANIFEST_FILE)
  if (!file) return null
  try {
    const parsed = projectManifestSchema.safeParse(
      JSON.parse(await readFile(file, 'utf8')),
    )
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function readProjectOutputFps(
  root: string,
  projectId: string,
): Promise<ExportFps> {
  const manifest = await readProjectManifest(root)
  return manifest?.projectId === projectId
    ? manifest.settings.fps
    : DEFAULT_PROJECT_FPS
}

export async function writeProjectManifest(
  root: string,
  manifest: ProjectManifest,
): Promise<void> {
  const validated = projectManifestSchema.parse(manifest)
  const privateDir = resolve(root, PROJECT_PRIVATE_DIR)
  await mkdir(privateDir, { recursive: true, mode: 0o700 })
  await writeJsonAtomic(resolve(root, PROJECT_MANIFEST_FILE), validated, {
    mode: 0o600,
  })
}

export async function updateProjectLineage(
  root: string,
  projectId: string,
  patch: Omit<ProjectLineage, 'recordedAt'> & { recordedAt?: string },
): Promise<ProjectLineage | null> {
  const manifest = await readProjectManifest(root)
  if (!manifest || manifest.projectId !== projectId) return null
  const nextLineage = projectLineageSchema.parse({
    ...(manifest.lineage ?? {}),
    ...patch,
    recordedAt: patch.recordedAt ?? new Date().toISOString(),
  })
  await writeProjectManifest(root, {
    ...manifest,
    lineage: nextLineage,
  })
  return nextLineage
}

export async function readProjectCoverFile(
  root: string,
): Promise<string | null> {
  const file = await containedRegularFile(root, PROJECT_COVER_FILE)
  if (!file) return null
  try {
    const info = await lstat(file)
    return info.size > 0 ? file : null
  } catch {
    return null
  }
}

export async function readProjectStamps(
  root: string,
  timelineFile: string,
): Promise<ProjectDirectoryStamps> {
  const [timelineInfo, assetsInfo] = await Promise.all([
    lstat(resolve(root, timelineFile)).catch(() => null),
    lstat(resolve(root, 'assets')).catch(() => null),
  ])
  return {
    timelineMtimeMs: timelineInfo?.isFile()
      ? Math.round(timelineInfo.mtimeMs)
      : 0,
    assetsDirMtimeMs: assetsInfo?.isDirectory()
      ? Math.round(assetsInfo.mtimeMs)
      : 0,
  }
}

export function isProjectStatsFresh(
  manifest: ProjectManifest,
  stamps: ProjectDirectoryStamps,
): boolean {
  return (
    stamps.timelineMtimeMs > 0 &&
    Math.abs(manifest.stats.timelineMtimeMs - stamps.timelineMtimeMs) <= 2 &&
    Math.abs(manifest.stats.assetsDirMtimeMs - stamps.assetsDirMtimeMs) <= 2
  )
}
