import { trimMainCamerasToProgram } from './camera-retime'
import { inspectMotionContinuity } from './motion-continuity'
import { resolveCanvasSize } from './canvas-size'
import { authorizedMotionIntensity, motionIntensitySchema, motionSettingFields, resolveMotionIntensity, type MotionIntensity } from './motion-intensity'
import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { constants, createReadStream, createWriteStream } from 'node:fs'
import {
  copyFile,
  lstat,
  link,
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
  stat,
  symlink,
  unlink,
} from 'node:fs/promises'
import { homedir } from 'node:os'
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  posix,
  relative,
  resolve,
  sep,
} from 'node:path'
import { z } from 'zod'
import { isDeepStrictEqual, promisify } from 'node:util'
import {
  imageDimensions,
  referenceImageMediaType,
} from '../attachments/image-dimensions'
import { EmperorError } from '../errors'
import { DRAFT_SESSION_PREFIX } from '../sessions/constants'
import { readJson, writeJsonAtomic } from '../store/atomic-json'
import { withPersistenceLock } from '../store/persistence/io'
import { DEFAULT_MASTER_LOUDNESS } from './types'
import { applyVideoProjectCommand, assertValidVideoProject } from './commands'
import { MIN_CLIP_SECONDS, timelineLayout } from './timeline'
import { probeMedia, runMedia, streamInput } from './analysis/media-process'
import { findExecutable } from './analysis/paths'
import {
  prepareProjectLayout,
  readPrivateMetadata,
  PROJECT_PRIVATE_DIR,
} from './project-layout'
import {
  defaultProjectSettings,
  isProjectStatsFresh,
  mergeProjectSettings,
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  readProjectCoverFile,
  readProjectManifest,
  readProjectStamps,
  sanitizeProjectFolderName,
  writeProjectManifest,
  type ProjectBaseSettings,
  type ProjectBaseSettingsPatch,
  type ProjectCoverMeta,
  type ProjectManifest,
  type ProjectStatsSnapshot,
} from './project-manifest'
import { recoverEditingStaging } from './staging'
import { EditingMediaCache } from './media-cache'
import {
  fingerprintLinkedVideo,
  isLinkedVideoSource,
  isManagedVideoPath,
  isMissingFile,
  matchLinkedVideoSources,
  resolveLinkedVideo,
} from './linked-media'
import type { PreviewMediaCache, PreviewMediaKind } from './preview-media'
import { previewQualitySchema, type PlaybackHeight, type PreviewQuality } from './preview-quality'
import type {
  AnalysisConfig,
  LocalHfMirror,
  LocalSpeechModelTier,
  ResolvedAnalysisConfig,
  TtsProvider,
} from './analysis/config'
import type { LocalSpeechHardwareAdvice } from './analysis/hardware-advisor'
import type {
  LocalSpeechRuntimeStatus,
  LocalSpeechSetupProgress,
} from './analysis/local-speech-runtime'
import type {
  AnalysisProgress,
  AnalysisStatus,
  TranscriptCache,
  TranscriptResult,
  VideoAnalysisService,
} from './analysis/service'
import {
  MotionAuthoring,
  motionInspectionCaptions,
  type MotionContext,
  type MotionFrameValidationResult,
  type MotionInspectionResult,
  type MotionInspectionCaption,
  motionTargetChanged,
  type MotionTarget,
  type MotionWork,
} from './motion-authoring'
import type { MotionCanvasSize, MotionScene } from './motion'
import type { EditRunAction, EditRunMode, EditRunService } from './edit-run'
import { equalsTimeline } from './draft-observation'
import {
  videoProjectSchema,
  videoProjectSchemaV1,
  type VideoAsset,
  type VideoProject,
  type VideoProjectCommand,
  type VideoProjectCommitDraftInput,
  type VideoProjectImportInput,
  type VideoProjectMetadataInput,
  type VideoProjectMutateInput,
  type VideoProjectOpenInput,
  type VideoProjectReconnectInput,
  type VideoProjectResult,
  type VideoProjectRelinkInput,
  type VideoProjectRemoveMissingAssetInput,
  type VideoProjectRevisionInput,
  type VideoProjectSession,
  type VideoProjectV1,
} from './types'

const runFile = promisify(execFile)

const TIMELINE_FILE = 'timeline.json'
// An unbound folder with both files may be an older project with an unrelated timeline.json.
export const VIDEO_PROJECT_MANIFEST_FILES = [
  'video-edit.json',
  TIMELINE_FILE,
] as const
type ProjectManifestFile = (typeof VIDEO_PROJECT_MANIFEST_FILES)[number]
const WORKSPACE_DIRECTORY = PROJECT_PRIVATE_DIR
const WORKSPACE_FILE = `${WORKSPACE_DIRECTORY}/workspace.json`
const MIGRATIONS_DIRECTORY = `${WORKSPACE_DIRECTORY}/migrations`
const projectAssetsSchema = videoProjectSchema.pick({ assets: true }).strip()
const workspaceMetadataSchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: z.string().min(1).max(128),
    chatSessionId: z.string().min(1).max(256),
    motionEnabled: z.boolean().optional(),
    motionIntensity: motionIntensitySchema.optional(),
    manifest: z.enum(VIDEO_PROJECT_MANIFEST_FILES).optional(),
  })
  .strict()

type WorkspaceMetadata = z.infer<typeof workspaceMetadataSchema>

function migrateVideoProjectV1(project: VideoProjectV1): VideoProject {
  const track = { id: 'main', kind: 'video' as const, name: '主画面', index: 0 }
  let start = 0
  const clips = project.clips.map((clip) => {
    const duration = (clip.sourceOut - clip.sourceIn) / clip.speed
    const migrated = { ...clip, trackId: 'main', timelineStart: start }
    start += duration
    return migrated
  })
  return {
    ...project,
    schemaVersion: 2,
    tracks: [track],
    clips,
    subtitles: [],
  }
}

export interface VideoProjectSummary {
  revision?: number
  projectPath: string
  name?: string
  sessionId?: string
  updatedAt?: string
  lastOpenedAt?: string
  assetCount?: number
  offlineSourceCount?: number
  clipCount?: number
  durationSeconds?: number
  sourceDurationSeconds?: number
  sizeBytes?: number
  width?: number
  height?: number
  coverUrl?: string
  settings?: ProjectBaseSettings
  missing?: boolean
}

export interface VideoProjectCreateInput {
  name?: string
  parentDir?: string
  settings?: ProjectBaseSettingsPatch
}

export interface VideoProjectRenameInput {
  expectedRevision?: number
  sessionId?: string
  projectPath?: string
  name: string
}

export interface VideoProjectImportProgress {
  sessionId: string
  importId: string
  phase: 'copying' | 'finalizing'
  completed: number
  total: number
  currentFile: string
  copiedBytes: number
  totalBytes: number
}

export interface VideoProjectServiceOptions {
  getSession(sessionId: string): VideoProjectSession | null
  createBuildSession(projectPath: string, title: string): VideoProjectSession
  /** Sync renamed project display name to its bound Build session. */
  renameSession?(sessionId: string, title: string): void
  /** Default workspace root for newly created projects (e.g. ~/.cutroom/projects). */
  defaultProjectsRoot?(): Promise<string> | string
  /** Open the session's runtime log so the renderer can read its history. */
  ensureSession?(sessionId: string): void
  stateRoot?: string
  grantPreview?(input: {
    sessionId: string
    file: string
    source: string
    identity?: string
  }): string
  analysis?: VideoAnalysisService
  editRuns?(): Promise<EditRunService>
  validateMotionFrame?(
    scene: MotionScene,
    frame: number,
    signal?: AbortSignal,
    options?: {
      validatedWorkId?: string
      canvas?: MotionCanvasSize
      assets?: Record<string, string>
    },
  ): Promise<MotionFrameValidationResult | void>
  inspectMotionScene?(
    scene: MotionScene,
    options: {
      canvas: MotionCanvasSize
      frames: number[]
      probes?: import('./motion-inspection').MotionBeatProbe[]
      captions?: (MotionInspectionCaption | null)[]
      readingCaptions?: Record<number, MotionInspectionCaption>
      assets?: Record<string, string>
      includeMobileCheck?: boolean
      signal?: AbortSignal
    },
  ): Promise<MotionInspectionResult>
  currentTurn?(sessionId: string): number | undefined
  onMotionWork?(sessionId: string, work: MotionWork): void
  onMotionCommit?(snapshot: VideoProjectResult): void
  onImportProgress?(event: VideoProjectImportProgress): void
  onSpeechSetupProgress?(event: LocalSpeechSetupProgress): void
  onAnalysisProgress?(event: {
    sessionId: string
    assetId: string
    stage: AnalysisProgress['stage']
    progress: number
  }): void
  now?: () => Date
}

interface ProjectSettingsChange {
  settings: ProjectBaseSettings
  expectedSettings: ProjectBaseSettings
}
type HistorySnapshot = VideoProject | ProjectSettingsChange

interface HistoryEntry {
  projectId: string
  revision: number
  undo: HistorySnapshot[]
  redo: HistorySnapshot[]
}

function error(message: string, code: string): never {
  throw new EmperorError(message, code)
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

export class VideoProjectService {
  readonly motion: MotionAuthoring
  private readonly motionSessions = new Map<string, MotionIntensity>()
  private readonly motionProposalConsents = new Map<string, MotionIntensity>()
  readonly mediaCache: EditingMediaCache
  private previewCache?: Promise<PreviewMediaCache>
  private inMemoryQuality: PreviewQuality = 'auto'
  private readonly blockedLayouts = new Map<string, string>()
  private readonly histories = new Map<string, HistoryEntry>()
  private readonly locks = new Map<string, Promise<void>>()
  private readonly missingAssets = new WeakMap<VideoProject, string[]>()
  private readonly manifestPaths = new WeakMap<VideoProject, string>()
  private readonly now: () => Date

  constructor(private readonly options: VideoProjectServiceOptions) {
    this.mediaCache =
      options.analysis?.mediaCache ??
      new EditingMediaCache(options.stateRoot ?? 'cutroom')
    if (options.stateRoot) void recoverEditingStaging()
    this.now = options.now ?? (() => new Date())
    this.motion = new MotionAuthoring({
      inspect: (ctx) => this.motionTarget(ctx),
      commit: (ctx, target, scene) => this.commitMotion(ctx, target, scene),
      validate: options.validateMotionFrame,
      inspectScene: options.inspectMotionScene,
      resolveAssets: (ctx, target, scene, signal) =>
        this.resolveMotionAssets(ctx.sessionId, target.project, scene, signal),
      emit: (sessionId, work) => options.onMotionWork?.(sessionId, work),
    })
  }

  private async resolveFfmpegPath(): Promise<string | null> {
    if (this.options.analysis) {
      return (
        (await this.options.analysis.status().catch(() => null))?.ffmpegPath ??
        null
      )
    }
    return findExecutable('ffmpeg')
  }

  async resolveDefaultProjectsRoot(): Promise<string> {
    if (this.options.defaultProjectsRoot) {
      return resolve(await this.options.defaultProjectsRoot())
    }
    if (this.options.stateRoot) {
      return join(this.options.stateRoot, 'user-projects')
    }
    return join(homedir(), '.cutroom', 'projects')
  }

  /** Read-only discovery of projects sitting inside the default projects workspace (1 level deep). */
  async discoverDefaultWorkspaceProjects(limit = 100): Promise<string[]> {
    const baseDir = await this.resolveDefaultProjectsRoot()
    let entries
    try {
      entries = await readdir(baseDir, { withFileTypes: true })
    } catch {
      return []
    }
    const discovered: string[] = []
    for (const entry of entries) {
      if (discovered.length >= limit) break
      if (
        entry.name.startsWith('.') ||
        entry.isSymbolicLink() ||
        !entry.isDirectory()
      )
        continue
      const candidate = resolve(baseDir, entry.name)
      const [hasProjectJson, hasTimeline, hasLegacyTimeline] =
        await Promise.all([
          this.isRegularFile(resolve(candidate, PROJECT_MANIFEST_FILE)),
          this.isRegularFile(resolve(candidate, TIMELINE_FILE)),
          this.isRegularFile(resolve(candidate, 'video-edit.json')),
        ])
      if (!hasProjectJson && !hasTimeline && !hasLegacyTimeline) continue
      const canonical = await realpath(candidate).catch(() => candidate)
      discovered.push(canonical)
    }
    return discovered
  }

  /** Read-only summaries for home project cards (never mutates, migrates, or creates sessions). */
  async listSummaries(
    projectPaths: readonly string[],
  ): Promise<VideoProjectSummary[]> {
    const unique = [
      ...new Set(
        projectPaths
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    ].slice(0, 100)
    let ffmpegPromise: Promise<string | null> | null = null
    const getFfmpeg = () => {
      ffmpegPromise ??= this.resolveFfmpegPath()
      return ffmpegPromise
    }
    const results: VideoProjectSummary[] = []
    for (let index = 0; index < unique.length; index += 4) {
      const batch = await Promise.all(
        unique
          .slice(index, index + 4)
          .map((projectPath) => this.summarizeProject(projectPath, getFfmpeg)),
      )
      results.push(...batch)
    }
    return results
  }

  private async summarizeProject(
    projectPath: string,
    getFfmpeg: () => Promise<string | null>,
  ): Promise<VideoProjectSummary> {
    let root: string
    try {
      root = await this.canonicalRoot(projectPath)
    } catch {
      return { projectPath, missing: true }
    }
    let metadata: WorkspaceMetadata | null = null
    try {
      metadata =
        (await this.readWorkspaceMetadata(root)) ??
        (await this.readWorkspaceMetadata(root, true))
    } catch {
      metadata = null
    }
    const manifestFile = metadata?.manifest ?? (await this.findManifest(root))
    if (!manifestFile) return { projectPath, missing: true }
    let sessionId: string | undefined
    if (metadata?.chatSessionId) {
      try {
        if ((await this.rootForSession(metadata.chatSessionId)) === root)
          sessionId = metadata.chatSessionId
      } catch {
        sessionId = undefined
      }
    }
    const [projectManifest, stamps] = await Promise.all([
      readProjectManifest(root),
      readProjectStamps(root, manifestFile),
    ])
    const existingCoverFile = await readProjectCoverFile(root)
    if (
      projectManifest &&
      isProjectStatsFresh(projectManifest, stamps) &&
      (!projectManifest.cover || existingCoverFile)
    ) {
      // A source can move outside the project without changing either stamp.
      const offlineSourceCount = projectManifest.stats.assetCount
        ? await this.countOfflineSources(root, manifestFile)
        : 0
      let coverUrl: string | undefined
      if (existingCoverFile && this.options.grantPreview) {
        const grantSessionId =
          sessionId ?? `home-cover:${projectManifest.projectId}`
        try {
          coverUrl = this.options.grantPreview({
            sessionId: grantSessionId,
            file: existingCoverFile,
            source: existingCoverFile,
          })
        } catch {
          coverUrl = undefined
        }
      }
      return {
        projectPath,
        name: projectManifest.name,
        revision: projectManifest.stats.timelineRevision,
        ...(sessionId ? { sessionId } : {}),
        updatedAt: projectManifest.updatedAt,
        lastOpenedAt: projectManifest.lastOpenedAt,
        assetCount: projectManifest.stats.assetCount,
        ...(offlineSourceCount === undefined ? {} : { offlineSourceCount }),
        clipCount: projectManifest.stats.clipCount,
        durationSeconds: projectManifest.stats.durationSeconds,
        sourceDurationSeconds: projectManifest.stats.sourceDurationSeconds,
        sizeBytes: projectManifest.stats.sizeBytes,
        ...(projectManifest.stats.width && projectManifest.stats.height
          ? {
              width: projectManifest.stats.width,
              height: projectManifest.stats.height,
            }
          : {}),
        ...(coverUrl ? { coverUrl } : {}),
        settings: projectManifest.settings,
        missing: false,
      }
    }
    let project: VideoProject
    try {
      project = (await this.loadProject(root, manifestFile)).project
    } catch {
      return { projectPath }
    }
    const missingAssetIds = new Set(this.missingAssets.get(project) ?? [])
    const offlineSourceCount = project.assets.filter(
      (asset) =>
        asset.kind === 'video' &&
        asset.linkedSource &&
        missingAssetIds.has(asset.id),
    ).length
    const stats = await this.computeProjectStats(root, project, manifestFile)
    const coverCandidate = this.selectCoverCandidate(project, missingAssetIds)
    let coverUrl: string | undefined
    if (this.options.grantPreview) {
      const grantSessionId = sessionId ?? `home-cover:${project.projectId}`
      const matchingManifest =
        projectManifest?.projectId === project.projectId
          ? projectManifest
          : null
      const savedCover = matchingManifest?.cover
      if (
        existingCoverFile &&
        (savedCover?.mode === 'custom' ||
          this.isOfflineLinkedCover(project, savedCover, missingAssetIds))
      ) {
        try {
          coverUrl = this.options.grantPreview({
            sessionId: grantSessionId,
            file: existingCoverFile,
            source: existingCoverFile,
          })
        } catch {
          coverUrl = undefined
        }
      } else if (coverCandidate) {
        const coverFingerprint = await this.coverFingerprint(
          root,
          coverCandidate.asset,
          coverCandidate.posterTime,
        )
        if (
          existingCoverFile &&
          coverFingerprint &&
          matchingManifest?.cover?.fingerprint === coverFingerprint
        ) {
          try {
            coverUrl = this.options.grantPreview({
              sessionId: grantSessionId,
              file: existingCoverFile,
              source: existingCoverFile,
            })
          } catch {
            coverUrl = undefined
          }
        }
        if (!coverUrl) {
          try {
            if (coverCandidate.asset.kind === 'image') {
              const source = this.assetPath(root, coverCandidate.asset.path)
              coverUrl = this.options.grantPreview({
                sessionId: grantSessionId,
                file: source,
                source,
              })
            } else if (coverCandidate.asset.kind === 'video') {
              const ffmpeg = await getFfmpeg()
              if (ffmpeg) {
                this.previewCache ??= import('./preview-media').then(
                  ({ PreviewMediaCache }) =>
                    new PreviewMediaCache(this.mediaCache),
                )
                const prepared = await (
                  await this.previewCache
                ).prepare(
                  root,
                  coverCandidate.asset,
                  ffmpeg,
                  'poster',
                  false,
                  coverCandidate.posterTime,
                )
                if (prepared.proxy) {
                  const source = await this.resolveAssetFile(
                    root,
                    coverCandidate.asset,
                  )
                  if (!source) error('视频原片不可用。', 'asset_missing')
                  coverUrl = this.options.grantPreview({
                    sessionId: grantSessionId,
                    file: prepared.path,
                    source,
                  })
                }
              }
            }
          } catch {
            coverUrl = undefined
          }
        }
      }
    }
    const matchedManifest =
      projectManifest?.projectId === project.projectId ? projectManifest : null
    return {
      projectPath,
      revision: project.revision,
      name: project.name,
      ...(sessionId ? { sessionId } : {}),
      updatedAt: project.updatedAt,
      ...(matchedManifest
        ? { lastOpenedAt: matchedManifest.lastOpenedAt }
        : {}),
      assetCount: stats.assetCount,
      offlineSourceCount,
      clipCount: stats.clipCount,
      durationSeconds: stats.durationSeconds,
      sourceDurationSeconds: stats.sourceDurationSeconds,
      sizeBytes: stats.sizeBytes,
      ...(stats.width && stats.height
        ? { width: stats.width, height: stats.height }
        : {}),
      ...(coverUrl ? { coverUrl } : {}),
      ...(matchedManifest ? { settings: matchedManifest.settings } : {}),
      missing: false,
    }
  }

  private async countOfflineSources(
    root: string,
    manifestFile: ProjectManifestFile,
  ): Promise<number | undefined> {
    const raw = await this.readManifestJson(resolve(root, manifestFile)).catch(() => null)
    const parsed = projectAssetsSchema.safeParse(raw)
    if (!parsed.success) return undefined

    let count = 0
    for (const asset of parsed.data.assets) {
      if (asset.kind !== 'video' || !asset.linkedSource) continue
      if (!(await resolveLinkedVideo(root, asset).catch(() => null))) count += 1
    }
    return count
  }

  /** Allocate a fresh project folder inside the default workspace (or parentDir) and initialize all base files. */
  async create(input?: VideoProjectCreateInput): Promise<VideoProjectResult> {
    let baseDir: string
    if (input?.parentDir !== undefined) {
      if (!isAbsolute(input.parentDir))
        error('项目父目录必须是绝对路径。', 'invalid_project_path')
      await mkdir(input.parentDir, { recursive: true })
      baseDir = await this.canonicalRoot(input.parentDir)
    } else {
      const configuredRoot = await this.resolveDefaultProjectsRoot()
      await mkdir(configuredRoot, { recursive: true })
      baseDir = await this.canonicalRoot(configuredRoot)
    }
    const now = this.now()
    const year = String(now.getFullYear())
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const explicitName = input?.name?.trim().slice(0, 200) || ''
    const baseDisplayName = explicitName || `未命名剪辑 ${month}-${day}`
    const folderSlug = explicitName
      ? `${year}${month}${day}-${sanitizeProjectFolderName(explicitName)}`
      : `${year}${month}${day}-未命名剪辑`

    let allocatedDir: string | null = null
    let displayName = baseDisplayName
    for (let attempt = 1; attempt <= 200; attempt += 1) {
      const folderName = attempt === 1 ? folderSlug : `${folderSlug}-${attempt}`
      const candidate = resolve(baseDir, folderName)
      try {
        await mkdir(candidate, { mode: 0o755 })
        allocatedDir = candidate
        if (!explicitName && attempt > 1) {
          displayName = `${baseDisplayName} (${attempt})`
        }
        break
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'EEXIST') continue
        throw cause
      }
    }
    if (!allocatedDir) {
      const fallback = resolve(
        baseDir,
        `${folderSlug}-${randomUUID().slice(0, 8)}`,
      )
      await mkdir(fallback, { mode: 0o755 })
      allocatedDir = fallback
    }
    const createdRoot = await this.canonicalRoot(allocatedDir)
    try {
      return await this.serialized(createdRoot, () =>
        this.openAt(
          createdRoot,
          { projectPath: createdRoot, initialize: true },
          {
            initialName: displayName,
            initialSettings: input?.settings,
          },
        ),
      )
    } catch (cause) {
      await rm(createdRoot, { recursive: true, force: true }).catch(
        () => undefined,
      )
      throw cause
    }
  }

  /** Rename a project without moving its directory on disk. */
  async rename(input: VideoProjectRenameInput): Promise<{
    projectPath: string
    sessionId?: string
    name: string
    revision: number
  }> {
    const trimmed = input.name.trim()
    if (!trimmed || trimmed.length > 200)
      error('项目名称不能为空且不能超过 200 个字符。', 'invalid_project_name')
    const root = input.sessionId
      ? await this.rootForSession(input.sessionId)
      : input.projectPath
        ? await this.canonicalRoot(input.projectPath)
        : error('需要指定要重命名的项目。', 'invalid_project_path')
    return this.serialized(root, async () => {
      if (this.blockedLayouts.has(root))
        error(this.blockedLayouts.get(root)!, 'project_migration_blocked')
      let current: VideoProject
      let boundSessionId: string | undefined
      let manifestFile: ProjectManifestFile
      if (input.sessionId) {
        current = await this.readBoundProject(root, input.sessionId)
        boundSessionId = input.sessionId
        manifestFile = basename(
          this.manifestPath(current),
        ) as ProjectManifestFile
      } else {
        const metadata = await this.readWorkspaceMetadata(root)
        const found = metadata?.manifest ?? (await this.findManifest(root))
        if (!found)
          error('这个文件夹还没有剪辑工程。', 'project_not_initialized')
        manifestFile = found
        current = (await this.loadProject(root, found)).project
        if (metadata?.chatSessionId) {
          try {
            if ((await this.rootForSession(metadata.chatSessionId)) === root)
              boundSessionId = metadata.chatSessionId
          } catch {
            boundSessionId = undefined
          }
        }
      }
      if (input.expectedRevision !== undefined)
        this.assertRevision(current, input.expectedRevision)
      if (current.name === trimmed) {
        await this.syncProjectManifest(root, current, { manifestFile })
        if (boundSessionId) {
          try {
            this.options.renameSession?.(boundSessionId, trimmed)
          } catch {
            // Keep rename atomic even if session title sync fails.
          }
        }
        return {
          projectPath: root,
          ...(boundSessionId ? { sessionId: boundSessionId } : {}),
          name: trimmed,
          revision: current.revision,
        }
      }
      const next = clone(current)
      next.name = trimmed
      const saved = await this.saveNext(root, current, next, {
        source: 'user-ui',
        summary: '重命名工程',
      })
      this.history(root, current).revision = saved.revision
      if (boundSessionId) {
        try {
          this.options.renameSession?.(boundSessionId, trimmed)
        } catch {
          // Keep rename atomic even if session title sync fails.
        }
      }
      return {
        projectPath: root,
        ...(boundSessionId ? { sessionId: boundSessionId } : {}),
        name: trimmed,
        revision: saved.revision,
      }
    })
  }

  async getProjectManifest(sessionId: string): Promise<ProjectManifest> {
    const root = await this.rootForSession(sessionId)
    return this.serialized(root, async () => {
      const project = await this.readBoundProject(root, sessionId)
      const manifestFile = basename(
        this.manifestPath(project),
      ) as ProjectManifestFile
      const existing = await readProjectManifest(root)
      const motionIntensity = this.motionSessions.get(sessionId) ?? 'none'
      if (
        existing?.projectId === project.projectId &&
        existing.settings.motionIntensity === motionIntensity
      ) {
        const stamps = await readProjectStamps(root, manifestFile)
        if (isProjectStatsFresh(existing, stamps)) return existing
      }
      return this.syncProjectManifest(root, project, {
        manifestFile,
        motionIntensity,
      })
    })
  }

  async updateProjectSettings(input: {
    sessionId: string
    settings: ProjectBaseSettingsPatch
  }): Promise<ProjectManifest> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      const project = await this.readBoundProject(root, input.sessionId)
      const { previous, manifest } = await this.applySettingsPatch(
        root,
        input.sessionId,
        project,
        input.settings,
      )
      if (!isDeepStrictEqual(previous, manifest.settings)) {
        this.pushUndo(
          this.history(root, project),
          { settings: previous, expectedSettings: manifest.settings },
          project.revision,
        )
      }
      return manifest
    })
  }

  private async applySettingsPatch(
    root: string,
    sessionId: string,
    project: VideoProject,
    patch: ProjectBaseSettingsPatch,
    expected?: ProjectBaseSettings,
  ) {
    const metadata = await this.readWorkspaceMetadata(root)
    const existing = await readProjectManifest(root)
    const previous =
      existing?.projectId === project.projectId
        ? {
            ...existing.settings,
            ...motionSettingFields(
              resolveMotionIntensity(
                metadata,
                existing.settings.motionIntensity,
              ),
            ),
          }
        : defaultProjectSettings({
            motionIntensity: resolveMotionIntensity(metadata),
          })
    if (expected && !isDeepStrictEqual(expected, previous))
      error('工程设置已在其他位置更改，请先重新读取。', 'revision_conflict')
    const next = mergeProjectSettings(previous, patch)
    const updateMetadata =
      metadata && resolveMotionIntensity(metadata) !== next.motionIntensity
    if (updateMetadata) {
      await this.writeWorkspaceMetadata(root, {
        ...metadata,
        ...motionSettingFields(next.motionIntensity),
      })
    }
    let manifest: ProjectManifest
    try {
      manifest = await this.syncProjectManifest(root, project, {
        manifestFile: basename(
          this.manifestPath(project),
        ) as ProjectManifestFile,
        settingsOverride: next,
      })
    } catch (cause) {
      if (updateMetadata) await this.writeWorkspaceMetadata(root, metadata)
      throw cause
    }
    const explicitlyDisabled =
      patch.motionIntensity === 'none' ||
      (patch.motionIntensity === undefined && patch.motionEnabled === false)
    this.rememberMotionSetting(
      sessionId,
      next.motionIntensity,
      expected
        ? previous.motionIntensity !== 'none' && next.motionIntensity === 'none'
        : explicitlyDisabled,
    )
    return { previous, manifest }
  }

  async open(input: VideoProjectOpenInput): Promise<VideoProjectResult> {
    const root =
      'sessionId' in input
        ? await this.rootForSession(input.sessionId)
        : await this.canonicalRoot(input.projectPath)
    return this.serialized(root, () => this.openAt(root, input))
  }

  private async openAt(
    root: string,
    input: VideoProjectOpenInput,
    options?: {
      initialName?: string
      initialSettings?: ProjectBaseSettingsPatch
    },
  ): Promise<VideoProjectResult> {
    let metadata: WorkspaceMetadata | null = null
    let metadataProblem: unknown
    let editRunRecovery: string | undefined
    let hadCurrentBinding = false
    try {
      metadata = await this.readWorkspaceMetadata(root)
      hadCurrentBinding = Boolean(metadata)
      metadata ??= await this.readWorkspaceMetadata(root, true)
    } catch (cause) {
      metadataProblem = cause
    }
    const existingManifest =
      metadata?.manifest ?? (await this.findManifest(root))
    if (!existingManifest && !input.initialize)
      error('这个文件夹还没有剪辑工程，请先初始化。', 'project_not_initialized')
    let sessionId = 'sessionId' in input ? input.sessionId : null
    const manifest = existingManifest ?? TIMELINE_FILE
    const loaded = existingManifest
      ? await this.loadProject(root, manifest)
      : null
    if (loaded) {
      try {
        if (metadataProblem) throw metadataProblem
        editRunRecovery = await prepareProjectLayout(
          root,
          loaded.project.projectId,
          loaded.project.assets,
          this.options.stateRoot,
        )
        if (!hadCurrentBinding && metadata)
          hadCurrentBinding = Boolean(await this.readWorkspaceMetadata(root))
        this.blockedLayouts.delete(root)
      } catch (cause) {
        const reason = cause instanceof Error ? cause.message : String(cause)
        this.blockedLayouts.set(root, reason)
        return {
          ...this.result(root, metadata?.chatSessionId ?? '', loaded.project),
          readOnlyReason: reason,
          canUndo: false,
          canRedo: false,
        }
      }
    } else if (metadataProblem || metadata) {
      error('已有工程绑定缺少有效的时间线，请恢复后重试。', 'project_invalid')
    }
    if (sessionId !== null && metadata && metadata.chatSessionId !== sessionId)
      error('当前会话未绑定这个剪辑工程。', 'workspace_session_required')
    const project =
      loaded?.project ?? (await this.initialize(root, options?.initialName))
    if (metadata?.projectId === project.projectId && sessionId === null) {
      try {
        if ((await this.rootForSession(metadata.chatSessionId)) === root)
          sessionId = metadata.chatSessionId
      } catch {
        // The old Build session is no longer available.
      }
    }
    if (
      'sessionId' in input &&
      metadata &&
      metadata.projectId !== project.projectId
    )
      error(
        '工程绑定已经改变，请从文件夹重新打开。',
        'workspace_session_required',
      )
    if (!sessionId) {
      sessionId = this.options.createBuildSession(root, project.name).id
      if ((await this.rootForSession(sessionId)) !== root)
        error('无法建立工作区会话。', 'workspace_session_required')
    }
    const current = loaded?.migrated
      ? await this.persistMigration(root, project)
      : project
    const boundMetadata =
      metadata?.projectId === project.projectId ? metadata : null
    const previousManifest = await readProjectManifest(root)
    const storedIntensity = resolveMotionIntensity(
      boundMetadata,
      previousManifest?.projectId === project.projectId
        ? previousManifest.settings.motionIntensity
        : 'none',
    )
    const motionIntensity = resolveMotionIntensity(
      options?.initialSettings,
      storedIntensity,
    )
    if (
      !hadCurrentBinding ||
      !boundMetadata ||
      boundMetadata.chatSessionId !== sessionId ||
      boundMetadata.manifest !== manifest ||
      boundMetadata.motionIntensity !== motionIntensity ||
      boundMetadata.motionEnabled !== (motionIntensity !== 'none')
    )
      await this.writeWorkspaceMetadata(root, {
        ...(boundMetadata ?? {}),
        schemaVersion: 1,
        projectId: project.projectId,
        chatSessionId: sessionId,
        manifest,
        ...motionSettingFields(motionIntensity),
      })
    await this.syncProjectManifest(root, current, {
      manifestFile: manifest,
      touchOpenedAt: true,
      initialSettings: options?.initialSettings,
      motionIntensity,
    })
    this.rememberMotionSetting(sessionId, motionIntensity)
    this.motion.reopen(sessionId)
    this.options.ensureSession?.(sessionId)
    this.warmPlaybackProxies(root, current.assets)
    return {
      ...this.result(root, sessionId, current),
      ...(editRunRecovery ? { editRunRecovery } : {}),
    }
  }

  /** Read the bound project without writing metadata or touching history. */
  async inspect(sessionId: string): Promise<VideoProjectResult> {
    const root = await this.rootForSession(sessionId)
    return this.serialized(root, async () =>
      this.result(
        root,
        sessionId,
        await this.readBoundProject(root, sessionId),
      ),
    )
  }

  private rememberMotionSetting(
    sessionId: string,
    intensity: MotionIntensity,
    explicitDisable = false,
  ) {
    if (intensity !== 'none') this.motionSessions.set(sessionId, intensity)
    else {
      this.motionSessions.delete(sessionId)
      if (explicitDisable) {
        this.motionProposalConsents.delete(sessionId)
        this.motion.end(sessionId, '项目动效制作已关闭。')
      }
    }
  }

  motionEnabled(sessionId: string): boolean {
    return this.motionSessions.has(sessionId)
  }

  hasMotionConsent(sessionId: string): boolean {
    return (
      this.motionSessions.has(sessionId) ||
      this.motionProposalConsents.has(sessionId)
    )
  }

  async grantMotionConsent(
    sessionId: string,
    options?: { persistent?: boolean; motionIntensity?: MotionIntensity },
  ): Promise<{ enabled: boolean; persistent: boolean }> {
    if (options?.persistent) {
      if (options.motionIntensity)
        await this.setMotionIntensity({
          sessionId,
          motionIntensity: options.motionIntensity,
        })
      else await this.setMotionEnabled({ sessionId, enabled: true })
      return { enabled: true, persistent: true }
    }
    this.motionProposalConsents.set(
      sessionId,
      authorizedMotionIntensity(
        options?.motionIntensity ??
          this.motionSessions.get(sessionId) ??
          'medium',
      ),
    )
    return { enabled: true, persistent: false }
  }

  async resolveMotionAssets(
    sessionId: string,
    project: VideoProject,
    scene: MotionScene,
    signal?: AbortSignal,
  ): Promise<Record<string, string>> {
    if (!scene.assets?.length) return {}
    const root = await realpath(await this.rootForSession(sessionId))
    const resolved: Record<string, string> = {}
    const mimeByExt: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
    }
    for (const ref of scene.assets) {
      signal?.throwIfAborted()
      const asset = project.assets.find((item) => item.id === ref.assetId)
      if (!asset)
        error(`找不到动效引用的工程素材「${ref.assetId}」。`, 'asset_not_found')
      const real = await this.resolveAssetFile(root, asset)
      if (!real)
        error(
          `动效引用的素材不可用：${asset.displayName}`,
          'invalid_asset_path',
        )
      if (asset.kind === 'image') {
        const info = await stat(real)
        if (info.size > 12 * 1024 * 1024)
          error(
            `素材「${asset.displayName}」超过 12MB 限制，请压缩后再用于动效。`,
            'motion_asset_too_large',
          )
        const mime = mimeByExt[extname(real).toLowerCase()] ?? 'image/png'
        const bytes = await readFile(real)
        resolved[ref.key] = `data:${mime};base64,${bytes.toString('base64')}`
      } else if (asset.kind === 'video') {
        if (!this.options.analysis)
          error(
            '当前环境无法从视频素材提取动效参考帧。',
            'motion_renderer_unavailable',
          )
        const frames = await this.options.analysis.frames(
          root,
          asset,
          [ref.sourceTime ?? 0],
          signal,
          undefined,
          true,
        )
        const frame = frames[0]
        if (!frame)
          error(
            `无法从素材「${asset.displayName}」提取参考帧。`,
            'frames_unavailable',
          )
        resolved[ref.key] =
          `data:image/jpeg;base64,${frame.bytes.toString('base64')}`
      }
    }
    return resolved
  }

  async inspectMotionFilm(
    sessionId: string,
    project: VideoProject,
    options: {
      startSecond?: number
      maxSeconds?: number
      signal?: AbortSignal
    } = {},
  ) {
    const painter = this.options.inspectMotionScene
    const canvas = resolveCanvasSize(project.canvas)
    let lastAssetScene: string | undefined
    let assets: Record<string, string> | undefined
    return inspectMotionContinuity(
      project.motionScenes ?? [],
      timelineLayout(project).totalDuration,
      painter
        ? async (scene, probes) => {
            if (lastAssetScene !== scene.id) {
              assets = scene.assets?.length
                ? await this.resolveMotionAssets(
                    sessionId,
                    project,
                    scene,
                    options.signal,
                  )
                : undefined
              lastAssetScene = scene.id
            }
            const { readingCaptions } = motionInspectionCaptions(
              project,
              scene,
              probes,
            )
            const result = await painter(scene, {
              readingCaptions,
              canvas,
              frames: [probes[0]!.frame],
              probes,
              assets,
              signal: options.signal,
              includeMobileCheck: false,
            })
            return result.subjectChecks
          }
        : undefined,
      options,
    )
  }

  async motionSettings({ sessionId }: { sessionId: string }) {
    const root = await this.rootForSession(sessionId)
    return this.serialized(root, async () => {
      await this.readBoundProject(root, sessionId)
      return {
        enabled: this.motionEnabled(sessionId),
        motionIntensity:
          this.motionSessions.get(sessionId) ?? ('none' as const),
      }
    })
  }

  async setMotionEnabled({
    sessionId,
    enabled,
  }: {
    sessionId: string
    enabled: boolean
  }) {
    const manifest = await this.updateProjectSettings({
      sessionId,
      settings: { motionEnabled: enabled },
    })
    return { enabled: manifest.settings.motionEnabled }
  }

  async setMotionIntensity(input: {
    sessionId: string
    motionIntensity: MotionIntensity
  }) {
    const manifest = await this.updateProjectSettings({
      sessionId: input.sessionId,
      settings: {
        motionIntensity: motionIntensitySchema.parse(input.motionIntensity),
      },
    })
    return {
      enabled: manifest.settings.motionEnabled,
      motionIntensity: manifest.settings.motionIntensity,
    }
  }

  leaveMotionWorkspace({ sessionId }: { sessionId: string }): Promise<void> {
    if (!this.options.getSession(sessionId)) return Promise.resolve()
    return this.motion.leave(sessionId, this.options.currentTurn?.(sessionId))
  }

  async motionWork({ sessionId }: { sessionId: string }) {
    await this.motionSettings({ sessionId })
    return this.motion.latest(sessionId)
  }

  async motionTarget(
    ctx: MotionContext,
    readOnly = false,
  ): Promise<MotionTarget> {
    const current = await this.inspect(ctx.sessionId)
    const runs = await this.options.editRuns?.()
    const draft = await runs?.motionTarget(
      ctx.sessionId,
      ctx.scope,
      ctx.precisionTurn,
      readOnly,
    )
    if (ctx.precisionTurn && !draft)
      error('当前精剪回合已结束。', 'edit_run_inactive')
    if (draft) {
      const preferred = this.motionSessions.get(ctx.sessionId)
      const once = this.motionProposalConsents.get(ctx.sessionId)
      const disabledSinceApproval =
        draft.motionSettingAtProposal !== undefined &&
        draft.motionSettingAtProposal !== 'none' &&
        !preferred
      // A legacy approved precision run has no level. Retain its historical one-time scope.
      const approved =
        draft.motionIntensity === undefined ? 'medium' : draft.motionIntensity
      const motionAuthorized =
        draft.treatmentApproved &&
        Boolean(
          preferred || once || (approved !== 'none' && !disabledSinceApproval),
        )
      if (!readOnly && !motionAuthorized)
        error(
          '当前工程动效为无，请先提交动效分镜并取得本次授权。',
          'motion_disabled',
        )
      return {
        ...draft,
        motionAuthorized,
        motionIntensity: motionAuthorized
          ? (preferred ?? once ?? approved)
          : undefined,
        liveRevision: current.project.revision,
        lastMutation: current.project.lastMutation,
      }
    }
    if (!readOnly && !this.hasMotionConsent(ctx.sessionId))
      error(
        '请先调用 video_motion_propose 向用户建议动效方案，经用户同意后再开始制作。',
        'motion_disabled',
      )
    return {
      project: current.project,
      motionAuthorized: this.hasMotionConsent(ctx.sessionId),
      motionIntensity:
        this.motionSessions.get(ctx.sessionId) ??
        this.motionProposalConsents.get(ctx.sessionId),
    }
  }

  private async commitMotion(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
  ) {
    try {
      return await this.commitMotionTarget(ctx, target, scene)
    } catch (cause) {
      if (
        cause instanceof EmperorError &&
        [
          'motion_target_changed',
          'revision_conflict',
          'draft_generation_conflict',
          'edit_run_wrong_stage',
        ].includes(cause.code)
      )
        motionTargetChanged(await this.inspect(ctx.sessionId), cause.message)
      throw cause
    }
  }

  private async commitMotionTarget(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
  ) {
    const runs = await this.options.editRuns?.()
    if (target.runId) {
      if (!runs) error('精剪任务已结束。', 'motion_target_changed')
      const result = await runs.stageMotion(
        ctx.sessionId,
        ctx.scope,
        target.runId,
        target.generation!,
        scene,
        ctx.signal,
      )
      return { generation: result.generation }
    }
    const write = () =>
      this.applyMutation(
        {
          sessionId: ctx.sessionId,
          expectedRevision: target.project.revision,
          command: { type: 'upsertMotionScene', scene },
          signal: ctx.signal,
        },
        true,
      )
    const committed = runs
      ? await runs.withLiveMotionTarget(ctx.sessionId, write)
      : await write()
    this.options.onMotionCommit?.(committed)
    return { revision: committed.project.revision }
  }

  async previewQuality(input: {
    sessionId: string
    quality?: PreviewQuality
  }): Promise<PreviewQuality> {
    // Validate the bound editing session even though this is a device preference.
    await this.inspect(input.sessionId)
    const root = this.options.stateRoot
    const file = root && join(root, 'editor-preview-quality.json')
    if (input.quality !== undefined) {
      const quality = previewQualitySchema.parse(input.quality)
      if (file) await writeJsonAtomic(file, quality, { mode: 0o600 })
      else this.inMemoryQuality = quality
    }
    return file
      ? readJson<PreviewQuality>(file, 'auto', {
          validate: (value) => previewQualitySchema.parse(value),
        })
      : this.inMemoryQuality
  }

  async previewMedia(input: {
    sessionId: string
    assetId: string
    kind: PreviewMediaKind | 'source'
    height?: PlaybackHeight
    posterTime?: number
    posterEnd?: number
    force?: boolean
  }) {
    const snapshot = await this.inspect(input.sessionId)
    const asset = await this.previewAsset(snapshot, input.assetId)
    if (input.kind === 'source') return { path: asset.path, proxy: false }
    const ffmpeg = this.options.analysis
      ? (await this.options.analysis.status()).ffmpegPath
      : findExecutable('ffmpeg')
    this.previewCache ??= import('./preview-media').then(
      ({ PreviewMediaCache }) => new PreviewMediaCache(this.mediaCache),
    )
    const result = await (
      await this.previewCache
    ).prepare(
      snapshot.projectPath,
      asset,
      ffmpeg,
      input.kind,
      input.force ?? false,
      input.posterTime,
      input.posterEnd,
      'foreground',
      input.height,
    )
    if (!result.proxy && !asset.linkedSource)
      return { path: result.path, proxy: false }
    const source = await this.resolveAssetFile(snapshot.projectPath, asset)
    if (!source) error('视频原片不可用。', 'asset_missing')
    const media = result.proxy
      ? { file: result.path, signature: result.signature }
      : {
          file: source,
          signature: await (
            await import('./preview-media')
          ).previewSourceIdentity(source),
        }
    const handle = this.mediaCache.handle({
      sessionId: input.sessionId,
      projectId: snapshot.project.projectId,
      assetId: asset.id,
      source,
      ...media,
    })
    return { path: 'cutroom-preview:' + handle, proxy: result.proxy }
  }

  async linkedVideoMediaUrl(
    sessionId: string,
    path: string,
  ): Promise<string | null> {
    if (!isManagedVideoPath(path) || !this.options.grantPreview) return null
    const root = await this.rootForSession(sessionId).catch(() => null)
    if (!root) return null
    const info = await lstat(join(root, path)).catch(() => null)
    if (!info?.isSymbolicLink()) return null
    const project = await this.readBoundProject(root, sessionId)
    const asset = project.assets.find(
      (item) => item.path === path && item.linkedSource,
    )
    if (!asset) return null
    const file = await resolveLinkedVideo(root, asset)
    if (!file) error('视频原片不可用，请重新导入。', 'asset_missing')
    const { previewSourceIdentity } = await import('./preview-media')
    return this.options.grantPreview({
      sessionId,
      file,
      source: file,
      identity: await previewSourceIdentity(file),
    })
  }

  private warmPlaybackProxies(
    root: string,
    assets: readonly VideoAsset[],
  ): void {
    if (!this.options.grantPreview) return
    const videos = assets.filter(
      (asset) =>
        asset.kind === 'video' && asset.duration !== null && asset.duration > 0,
    )
    if (!videos.length) return
    void (async () => {
      const ffmpeg =
        typeof this.options.analysis?.status === 'function'
          ? (await this.options.analysis.status()).ffmpegPath
          : findExecutable('ffmpeg')
      if (!ffmpeg) return
      this.previewCache ??= import('./preview-media').then(
        ({ PreviewMediaCache }) => new PreviewMediaCache(this.mediaCache),
      )
      const cache = await this.previewCache
      for (const asset of videos) {
        await cache
          .prepare(
            root,
            asset,
            ffmpeg,
            'playback',
            false,
            0,
            undefined,
            'background',
          )
          .catch(() => undefined)
      }
    })().catch(() => undefined)
  }

  private async previewAsset(snapshot: VideoProjectResult, assetId: string) {
    const live = snapshot.project.assets.find((asset) => asset.id === assetId)
    if (live) return live
    const runs = await this.options.editRuns?.()
    const draft = await runs?.draftSnapshot(snapshot.sessionId)
    const asset = draft?.project.assets.find((asset) => asset.id === assetId)
    if (!asset) error('当前工程没有此素材。', 'asset_not_found')
    return asset
  }

  async masterAudio(input: { sessionId: string; runId?: string }) {
    const live = await this.inspect(input.sessionId)
    const draft = input.runId ? await this.editRunDraft(input) : null
    if (input.runId && !draft) error('精剪草稿已失效。', 'edit_run_inactive')
    const snapshot = draft
      ? {
          ...live,
          project: draft.project,
          missingAssetIds: draft.missingAssetIds,
        }
      : live
    const directory = await this.mediaCache.directory(
      snapshot.projectPath,
      'proxies',
    )
    const { prepareMasterAudioPreview } = await import('./master-audio')
    const ffmpeg = (await this.options.analysis?.status())?.ffmpegPath
    const { calibration, file } = await prepareMasterAudioPreview(
      snapshot,
      directory,
      ffmpeg,
      (file) => this.mediaCache.begin(file),
    )
    const url =
      file && this.options.grantPreview
        ? this.options.grantPreview({
            sessionId: input.sessionId,
            file,
            source: file,
          })
        : null
    const handle =
      file && url
        ? this.mediaCache.handle({
            sessionId: input.sessionId,
            projectId: snapshot.project.projectId,
            assetId: 'master',
            file,
            source: file,
            signature: basename(file),
          })
        : null
    return {
      revision: snapshot.project.revision,
      runId: draft?.runId,
      generation: draft?.generation,
      calibration,
      url,
      handle,
    }
  }

  async cacheMediaUrl(input: { sessionId: string; handle: string }) {
    const snapshot = await this.inspect(input.sessionId)
    const entry = this.mediaCache.resolveHandle(input.sessionId, input.handle)
    const asset = await this.previewAsset(snapshot, entry.assetId)
    const { previewSourceIdentity } = await import('./preview-media')
    let valid = false
    try {
      valid =
        entry.projectId === snapshot.project.projectId &&
        entry.source ===
          (await this.resolveAssetFile(snapshot.projectPath, asset)) &&
        (await realpath(entry.source)) === entry.source &&
        (await previewSourceIdentity(entry.source)) === entry.signature &&
        Boolean(this.options.grantPreview) &&
        (await realpath(entry.file)) === entry.file &&
        (await lstat(entry.file)).isFile()
    } catch {
      valid = false
    }
    if (!valid || !this.options.grantPreview)
      error('预览文件已失效。', 'preview_unavailable')
    return {
      url: this.options.grantPreview({
        sessionId: input.sessionId,
        file: entry.file,
        source: entry.source,
        ...(asset.linkedSource && entry.file === entry.source
          ? { identity: entry.signature }
          : {}),
      }),
    }
  }

  async startEditRun(
    input: {
      sessionId: string
      brief: string
      mode?: EditRunMode
    },
    fromConversation = false,
  ) {
    const runs = await this.requireEditRuns()
    const status = await runs.create(input.sessionId, input.brief, input.mode)
    this.motion.end(input.sessionId, '已开始新的精剪任务。')
    runs.launch(input.sessionId, input.brief, fromConversation)
    return status
  }

  async editRunStatus(input: { sessionId: string }) {
    return (await this.requireEditRuns()).status(input.sessionId)
  }

  async editRunDraft(input: { sessionId: string; runId?: string }) {
    return (await this.requireEditRuns()).draftSnapshot(
      input.sessionId,
      input.runId,
    )
  }

  async editRunAction(input: {
    sessionId: string
    action: EditRunAction
    runId?: string
    expectedRevision?: number
  }) {
    const status = await (
      await this.requireEditRuns()
    ).action(input.sessionId, input.action, input.runId, input.expectedRevision)
    this.motion.end(input.sessionId, '精剪任务状态已变化。')
    return status
  }

  private async requireEditRuns(): Promise<EditRunService> {
    if (!this.options.editRuns)
      error('自主精剪服务不可用。', 'edit_run_unavailable')
    return this.options.editRuns()
  }

  async setGeneratedProjectCover(input: {
    sessionId: string
    projectId: string
    assetId: string
  }): Promise<ProjectCoverMeta> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      const project = await this.readBoundProject(root, input.sessionId)
      if (project.projectId !== input.projectId)
        error('封面工程已切换。', 'revision_conflict')
      const asset = project.assets.find(
        (item) => item.id === input.assetId && item.generation?.cover,
      )
      if (!asset || !(await this.assertAssetContained(root, asset.path)))
        error('找不到这张封面原图。', 'asset_missing')
      const ffmpeg = await this.resolveFfmpegPath()
      if (!ffmpeg) error('工程缩略图需要 FFmpeg。', 'ffmpeg_missing')
      await this.ensureDirectory(root, PROJECT_PRIVATE_DIR)
      const target = join(root, PROJECT_COVER_FILE)
      const temp = join(
        root,
        PROJECT_PRIVATE_DIR,
        '.cover-' + randomUUID() + '.jpg',
      )
      const backup = temp + '.previous'
      const sourceSnapshot = temp + '.source.png'
      try {
        await copyFile(
          this.assetPath(root, asset.path),
          sourceSnapshot,
          constants.COPYFILE_EXCL,
        )
        const expected = asset.generation?.cover?.pngSha256
        if (expected) {
          const hash = createHash('sha256')
          for await (const chunk of createReadStream(sourceSnapshot))
            hash.update(chunk)
          if (hash.digest('hex') !== expected)
            error(
              '封面原图内容已变化，请重新选择版本。',
              'cover_original_changed',
            )
        }
        await runMedia(
          ffmpeg,
          [
            '-nostdin',
            '-v',
            'error',
            '-xerror',
            ...streamInput(sourceSnapshot),
            '-map',
            '0:V:0',
            '-map_metadata',
            '-1',
            '-vf',
            "scale='min(960,iw)':'min(960,ih)':force_original_aspect_ratio=decrease",
            '-frames:v',
            '1',
            '-q:v',
            '2',
            '-update',
            '1',
            temp,
          ],
          { timeoutMs: 15_000 },
        )
        const cover: ProjectCoverMeta = {
          mode: 'custom',
          file: PROJECT_COVER_FILE,
          assetId: asset.id,
        }
        const manifest = await this.syncProjectManifest(root, project, {
          manifestFile: basename(
            this.manifestPath(project),
          ) as ProjectManifestFile,
        })
        return await withPersistenceLock(
          join(root, PROJECT_MANIFEST_FILE),
          async () => {
            const latest = await readProjectManifest(root)
            if (
              !latest ||
              latest.projectId !== manifest.projectId ||
              (await this.rootForSession(input.sessionId)) !== root
            )
              error('封面工程已切换。', 'revision_conflict')
            const previous = await readProjectCoverFile(root)
            if (previous) await link(previous, backup)
            await rename(temp, target)
            try {
              await writeProjectManifest(root, { ...latest, cover })
            } catch (cause) {
              if (previous) await rename(backup, target)
              else await unlink(target)
              throw cause
            }
            return cover
          },
        )
      } finally {
        await Promise.all(
          [sourceSnapshot, temp, backup].map((file) =>
            rm(file, { force: true }),
          ),
        )
      }
    })
  }

  async imageGenerationStaging(
    sessionId: string,
    expected: { projectPath: string; projectId: string },
  ) {
    const root = await this.rootForSession(sessionId)
    return this.serialized(root, async () => {
      const project = await this.readBoundProject(root, sessionId)
      if (
        root !== expected.projectPath ||
        project.projectId !== expected.projectId
      )
        error('生图工程已切换。', 'revision_conflict')
      await this.ensureDirectory(
        root,
        PROJECT_PRIVATE_DIR + '/image-gen-staging',
      )
      return mkdtemp(
        join(root, PROJECT_PRIVATE_DIR, 'image-gen-staging', 'job-'),
      )
    })
  }

  async imageReference(
    snapshot: VideoProjectResult,
    ref: { assetId: string; time?: number },
    signal?: AbortSignal,
  ): Promise<{
    bytes: Buffer
    mediaType: NonNullable<ReturnType<typeof referenceImageMediaType>>
  }> {
    signal?.throwIfAborted()
    const current = await this.inspect(snapshot.sessionId)
    const original = snapshot.project.assets.find((a) => a.id === ref.assetId)
    const asset = current.project.assets.find((a) => a.id === ref.assetId)
    if (
      current.projectPath !== snapshot.projectPath ||
      current.project.projectId !== snapshot.project.projectId ||
      !asset ||
      !original ||
      asset.path !== original.path
    )
      error('参考素材已变化或不在此工程。', 'image_reference_changed')
    if (asset.kind === 'video') {
      const time = ref.time ?? 0
      if (asset.duration !== null && time >= asset.duration)
        error('参考帧超出视频时长。', 'invalid_image_reference')
      const { frames } = await this.inspectFrames({
        sessionId: current.sessionId,
        assetId: asset.id,
        times: [time],
        signal,
        expected: {
          projectId: current.project.projectId,
          revision: current.project.revision,
          projectPath: current.projectPath,
        },
      })
      const frame = frames[0]
      if (!frame) error('未能提取视频参考帧。', 'invalid_image_reference')
      return { bytes: frame.bytes, mediaType: 'image/jpeg' as const }
    }
    if (asset.kind !== 'image' || ref.time !== undefined)
      error('参考图仅支持工程图片或视频源时间点。', 'invalid_image_reference')
    if (!(await this.assertAssetContained(current.projectPath, asset.path)))
      error('参考图已缺失。', 'asset_missing')
    const path = this.assetPath(current.projectPath, asset.path)
    if ((await stat(path)).size > 16 * 1024 * 1024)
      error('单张参考图不能超过 16 MB。', 'invalid_image_reference')
    const bytes = await readFile(path, { signal })
    const coverHash = asset.generation?.cover?.pngSha256
    if (
      coverHash &&
      createHash('sha256').update(bytes).digest('hex') !== coverHash
    )
      error(
        '历史封面原图内容已变化，请恢复原图或选择其他版本。',
        'cover_original_changed',
      )
    const mediaType = referenceImageMediaType(bytes)
    if (
      bytes.length > 16 * 1024 * 1024 ||
      !mediaType ||
      !imageDimensions(bytes)
    )
      error(
        '参考图片须为 16 MB 以内的有效 PNG、JPEG 或 WebP。',
        'invalid_image_reference',
      )
    return { bytes, mediaType }
  }

  async importAssets(
    input: VideoProjectImportInput & {
      source?: 'agent-edit' | 'user-ui'
      signal?: AbortSignal
      generated?: {
        id: string
        metadata: NonNullable<VideoAsset['generation']>
        projectPath: string
        projectId: string
        signal?: AbortSignal
      }
    },
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      if (input.expectedRevision !== undefined)
        this.assertRevision(current, input.expectedRevision)
      if (input.generated) {
        const { id, projectPath, projectId, signal } = input.generated
        if (root !== projectPath || projectId !== current.projectId)
          error('生图工程已切换。', 'revision_conflict')
        signal?.throwIfAborted()
        const source = input.sourcePaths[0]!
        const staged = relative(root, source)
        if (
          !staged.startsWith(PROJECT_PRIVATE_DIR + '/image-gen-staging/') ||
          !(await this.assertAssetContained(root, staged))
        )
          error('生图暂存文件无效。', 'invalid_generated_image')
        const bytes = await readFile(source, { signal })
        const metadata = input.generated.metadata.cover
          ? {
              ...input.generated.metadata,
              cover: {
                ...input.generated.metadata.cover,
                pngSha256: createHash('sha256').update(bytes).digest('hex'),
              },
            }
          : input.generated.metadata
        const size = imageDimensions(bytes)
        if (!size || referenceImageMediaType(bytes) !== 'image/png')
          error('生图结果不是有效 PNG。', 'invalid_generated_image')
        await this.ensureDirectory(root, 'assets/generated')
        const slug =
          metadata.prompt
            .replace(/[^\p{L}\p{N}]+/gu, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 36) || 'image'
        const stamp = metadata.createdAt
          .replace(/[-:]/g, '')
          .replace('T', '-')
          .slice(0, 15)
        const path =
          'assets/generated/' + stamp + '-' + slug + '-' + id + '.png'
        const target = this.assetPath(root, path)
        const sidecar = target.slice(0, -4) + '.meta.json'
        const asset: VideoAsset = {
          id,
          kind: 'image',
          displayName: slug + '.png',
          path,
          ...size,
          duration: null,
          generation: metadata,
        }
        await link(source, target)
        try {
          await writeJsonAtomic(
            sidecar,
            { ...metadata, assetId: id, path, ...size },
            { signal },
          )
          const next = { ...current, assets: [...current.assets, asset] }
          const saved = await this.saveNext(
            root,
            current,
            next,
            {
              source: input.source ?? 'user-ui',
              summary: '登记生成图片 ' + asset.displayName,
              generatedAssetId: asset.id,
            },
            signal,
          )
          this.history(root, current).revision = saved.revision
          return this.result(root, input.sessionId, saved)
        } catch (cause) {
          await Promise.all(
            [unlink(target), unlink(sidecar)].map((p) =>
              p.catch(() => undefined),
            ),
          )
          throw cause
        }
      }
      await this.ensureDirectory(root, 'assets')
      const sources = await Promise.all(
        input.sourcePaths.map((sourcePath) => this.importSource(sourcePath)),
      )
      const importId = randomUUID()
      const total = sources.length
      const totalBytes = sources.reduce((sum, item) => sum + item.size, 0)
      let copiedBytes = 0
      const emitProgress = (
        phase: VideoProjectImportProgress['phase'],
        completed: number,
        currentFile: string,
        bytes: number,
      ) => {
        this.options.onImportProgress?.({
          sessionId: input.sessionId,
          importId,
          phase,
          completed,
          total,
          currentFile,
          copiedBytes: Math.min(totalBytes, bytes),
          totalBytes,
        })
      }
      if (total > 0) {
        emitProgress('copying', 0, basename(sources[0]!.canonicalPath), 0)
      }
      const rollback: Array<() => Promise<void>> = []
      try {
        const ffmpeg =
          typeof this.options.analysis?.status === 'function'
            ? (await this.options.analysis.status()).ffmpegPath
            : findExecutable('ffmpeg')
        const next = clone(current)
        const offline = new Set(this.missingAssets.get(current) ?? [])
        const assets: VideoAsset[] = []
        for (let index = 0; index < sources.length; index += 1) {
          input.signal?.throwIfAborted()
          const source = sources[index]!
          const displayName = basename(source.canonicalPath)
          const fileStartBytes = copiedBytes
          emitProgress('copying', index, displayName, fileStartBytes)
          const progress = (bytes: number) =>
            emitProgress('copying', index, displayName, fileStartBytes + bytes)
          const linkedSource =
            source.kind === 'video'
              ? await fingerprintLinkedVideo(source.canonicalPath, {
                  signal: input.signal,
                  progress,
                })
              : undefined
          const matches = linkedSource
            ? next.assets.filter(
                (asset) =>
                  offline.has(asset.id) &&
                  asset.linkedSource?.sha256 === linkedSource.sha256,
              )
            : []
          if (linkedSource && matches.length) {
            for (const asset of matches) {
              rollback.push(
                await this.replaceVideoLink(root, asset, linkedSource.path),
              )
              asset.linkedSource = linkedSource
              offline.delete(asset.id)
              assets.push(asset)
            }
            copiedBytes += source.size
            emitProgress('copying', index + 1, displayName, copiedBytes)
            continue
          }
          const id = randomUUID()
          const path = `assets/${id}${source.extension}`
          const destination = this.assetPath(root, path)
          if (linkedSource) {
            await symlink(linkedSource.path, destination, 'file')
          } else {
            await this.copyAssetFile(
              source.canonicalPath,
              destination,
              progress,
            )
          }
          copiedBytes = fileStartBytes + source.size
          rollback.push(() => unlink(destination))
          let duration: number | null = null
          let width: number | null = null
          let height: number | null = null
          if (ffmpeg && source.kind !== 'image') {
            const probed = await probeMedia(
              ffmpeg,
              linkedSource?.path ?? destination,
            ).catch(() => null)
            if (probed?.duration && probed.duration > 0) {
              duration = probed.duration
              if (source.kind === 'video') {
                width = probed.video?.width ?? null
                height = probed.video?.height ?? null
              }
            }
          }
          const asset: VideoAsset = {
            id,
            kind: source.kind,
            path,
            displayName,
            duration,
            width,
            height,
            ...(linkedSource ? { linkedSource } : {}),
          }
          assets.push(asset)
          next.assets.push(asset)
          emitProgress('copying', index + 1, displayName, copiedBytes)
        }
        if (total > 0) {
          emitProgress(
            'finalizing',
            total,
            basename(sources[sources.length - 1]!.canonicalPath),
            totalBytes,
          )
        }
        const saved = await this.saveNext(
          root,
          current,
          next,
          {
            source: input.source ?? 'user-ui',
            summary:
              offline.size < (this.missingAssets.get(current)?.length ?? 0)
                ? '导入并重新连接素材'
                : '导入素材',
          },
          input.signal,
        )
        rollback.length = 0
        this.history(root, current).revision = saved.revision
        this.warmPlaybackProxies(root, assets)
        return this.result(root, input.sessionId, saved)
      } catch (cause) {
        for (const undo of rollback.reverse())
          await undo().catch(() => undefined)
        throw cause
      }
    })
  }

  async reconnectLinkedVideos(
    input: VideoProjectReconnectInput & {
      source?: 'agent-edit' | 'user-ui'
      signal?: AbortSignal
      allowPath?: (path: string) => Promise<boolean>
    },
  ): Promise<{ result: VideoProjectResult; reconnectedAssetIds: string[] }> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      const missing = new Set(this.missingAssets.get(current))
      const requested = new Set(input.assetIds)
      const targets = current.assets.filter(
        (asset) =>
          asset.linkedSource && missing.has(asset.id) && requested.has(asset.id),
      )
      const readback = (
        project: VideoProject,
        reconnectedAssetIds: string[] = [],
      ) => ({
        result: this.result(root, input.sessionId, project),
        reconnectedAssetIds,
      })
      if (!targets.length) return readback(current)
      const matches = await matchLinkedVideoSources(
        targets,
        input.selection,
        input,
      )
      if (!matches.size) return readback(current)

      const next = clone(current)
      const offlineIds = new Set(targets.map((asset) => asset.id))
      const reconnected: VideoAsset[] = []
      for (const asset of next.assets) {
        if (!asset.linkedSource || !offlineIds.has(asset.id)) continue
        const source = matches.get(asset.linkedSource.sha256)
        if (!source) continue
        asset.linkedSource = source
        reconnected.push(asset)
      }
      const saved = await this.saveNext(
        root,
        current,
        next,
        { source: input.source ?? 'user-ui', summary: '重新连接视频原片' },
        input.signal,
        undefined,
        async (recordRollback) => {
          await this.ensureDirectory(root, 'assets')
          for (const asset of reconnected) {
            input.signal?.throwIfAborted()
            recordRollback(
              await this.replaceVideoLink(root, asset, asset.linkedSource!.path),
            )
            if (!(await resolveLinkedVideo(root, asset)))
              error('选中的视频原片已发生变化，请重新选择。', 'invalid_import')
          }
        },
      )
      this.history(root, current).revision = saved.revision
      this.warmPlaybackProxies(root, reconnected)
      return readback(saved, reconnected.map((asset) => asset.id))
    })
  }

  private async replaceVideoLink(
    root: string,
    asset: VideoAsset,
    source: string,
  ) {
    const existing = asset.linkedSource
    if (!existing) error('工程视频链接不存在。', 'asset_missing')
    const path = this.assetPath(root, asset.path)
    const previous = await readlink(path).catch((cause) => {
      if (isMissingFile(cause)) return null
      throw cause
    })
    if (previous !== null && !isAbsolute(previous))
      error('工程视频链接已被替换。', 'workspace_path_escape')
    if (previous === null) {
      await symlink(source, path, 'file')
      return () => unlink(path)
    }
    const replace = async (target: string) => {
      const pending = path + '.' + randomUUID() + '.tmp'
      await symlink(target, pending, 'file')
      try {
        await rename(pending, path)
      } finally {
        await unlink(pending).catch(() => undefined)
      }
    }
    await replace(source)
    return () => replace(previous)
  }

  private async copyAssetFile(
    sourcePath: string,
    destinationPath: string,
    onProgress?: (copiedForFile: number) => void,
  ): Promise<void> {
    if (constants.COPYFILE_FICLONE_FORCE) {
      try {
        await copyFile(
          sourcePath,
          destinationPath,
          constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE_FORCE,
        )
        return
      } catch (cause) {
        const errCode = (cause as NodeJS.ErrnoException).code
        if (errCode === 'EEXIST') throw cause
        await unlink(destinationPath).catch(() => undefined)
      }
    }
    await new Promise<void>((resolvePromise, rejectPromise) => {
      const reader = createReadStream(sourcePath, {
        highWaterMark: 1024 * 1024,
      })
      const writer = createWriteStream(destinationPath, { flags: 'wx' })
      let written = 0
      let lastReport = 0
      let settled = false
      const fail = (cause: unknown) => {
        if (settled) return
        settled = true
        reader.destroy()
        writer.destroy()
        void unlink(destinationPath)
          .catch(() => undefined)
          .finally(() => rejectPromise(cause))
      }
      reader.on('data', (chunk: string | Buffer) => {
        written +=
          typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length
        const now = Date.now()
        if (onProgress && now - lastReport >= 150) {
          lastReport = now
          onProgress(written)
        }
      })
      reader.on('error', fail)
      writer.on('error', fail)
      writer.on('finish', () => {
        if (settled) return
        settled = true
        onProgress?.(written)
        resolvePromise()
      })
      reader.pipe(writer)
    })
  }

  async relinkAsset(
    input: VideoProjectRelinkInput,
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      this.assertMissing(current, input.assetId)
      const next = clone(current)
      const asset = next.assets.find((item) => item.id === input.assetId)!
      const source = await this.importSource(input.sourcePath)
      if (source.kind !== asset.kind)
        error('替换文件的素材类型不匹配。', 'invalid_import')
      await this.ensureDirectory(root, 'assets')
      const linkedSource =
        source.kind === 'video'
          ? await fingerprintLinkedVideo(source.canonicalPath)
          : undefined
      if (linkedSource && linkedSource.sha256 === asset.linkedSource?.sha256) {
        const rollback = await this.replaceVideoLink(
          root,
          asset,
          linkedSource.path,
        )
        asset.linkedSource = linkedSource
        let saved: VideoProject
        try {
          saved = await this.saveNext(root, current, next, {
            source: 'user-ui',
            summary: '重新连接视频原片',
          })
        } catch (cause) {
          await rollback().catch(() => undefined)
          throw cause
        }
        this.history(root, current).revision = saved.revision
        this.warmPlaybackProxies(root, [asset])
        return this.result(root, input.sessionId, saved)
      }
      const path = `assets/${randomUUID()}${source.extension}`
      const destination = this.assetPath(root, path)
      if (linkedSource) await symlink(linkedSource.path, destination, 'file')
      else
        await copyFile(
          source.canonicalPath,
          destination,
          constants.COPYFILE_EXCL,
        )
      let saved: VideoProject
      try {
        if (asset.kind !== 'image') {
          const history = this.history(root, current)
          let requiredEnd = 0
          for (const version of [current, ...history.undo, ...history.redo]) {
            if ('settings' in version) continue
            for (const clip of version.clips)
              if (clip.assetId === asset.id)
                requiredEnd = Math.max(requiredEnd, clip.sourceOut)
          }
          if (requiredEnd > 0) {
            const metadata = await this.probeReplacementVideo(
              linkedSource?.path ?? destination,
              asset.kind,
            )
            if (metadata.duration + 1e-6 < requiredEnd)
              error(
                '替换视频太短，无法覆盖当前片段及可撤销编辑所需的源区间。',
                'replacement_too_short',
              )
            Object.assign(asset, metadata)
          } else {
            asset.duration = null
            asset.width = null
            asset.height = null
          }
        }
        asset.path = path
        if (linkedSource) asset.linkedSource = linkedSource
        asset.displayName = basename(source.canonicalPath)
        saved = await this.saveNext(root, current, next, {
          source: 'user-ui',
          summary: '重新定位素材',
        })
      } catch (cause) {
        await unlink(destination).catch(() => undefined)
        throw cause
      }
      this.history(root, current).revision = saved.revision
      return this.result(root, input.sessionId, saved)
    })
  }

  private async probeReplacementVideo(
    path: string,
    kind: VideoAsset['kind'],
  ): Promise<{
    duration: number
    width: number | null
    height: number | null
  }> {
    const ffmpeg = (await this.options.analysis?.status())?.ffmpegPath
    const ffprobe = findExecutable(
      'ffprobe',
      ffmpeg ? resolve(dirname(ffmpeg), 'ffprobe') : undefined,
    )
    if (!ffprobe)
      error(
        '重新定位时间线中的视频需要 ffprobe 来验证素材时长。',
        'ffprobe_missing',
      )
    try {
      const { stdout } = await runFile(
        ffprobe,
        [
          '-v',
          'error',
          '-protocol_whitelist',
          'file,pipe',
          '-select_streams',
          kind === 'audio' ? 'a:0' : 'v:0',
          '-show_entries',
          'stream=index,width,height:format=duration',
          '-of',
          'json',
          path,
        ],
        { timeout: 15_000, maxBuffer: 65_536 },
      )
      const media = JSON.parse(stdout) as {
        streams?: Array<{ width?: number; height?: number }>
        format?: { duration?: string }
      }
      const stream = media.streams?.[0]
      const duration = Number(media.format?.duration)
      if (
        !stream ||
        (kind !== 'audio' && (!stream.width || !stream.height)) ||
        !Number.isFinite(duration) ||
        duration <= 0
      )
        error('替换文件没有有效的视频信息。', 'invalid_import')
      return {
        duration,
        width: stream.width ?? null,
        height: stream.height ?? null,
      }
    } catch {
      error(
        '无法读取替换文件的视频信息，请选择可播放的视频。',
        'invalid_import',
      )
    }
  }

  async removeMissingAsset(
    input: VideoProjectRemoveMissingAssetInput,
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      this.assertMissing(current, input.assetId)
      const next = clone(current)
      next.assets = next.assets.filter((item) => item.id !== input.assetId)
      next.clips = next.clips.filter((item) => item.assetId !== input.assetId)
      const remainingClips = new Set(next.clips.map((clip) => clip.id))
      for (const scene of next.motionScenes ?? [])
        if (scene.anchor && !remainingClips.has(scene.anchor.clipId))
          scene.anchor.status = 'lost'
      trimMainCamerasToProgram(next)
      const saved = await this.saveNext(root, current, next, {
        source: 'user-ui',
        summary: '移除缺失素材',
      })
      this.histories.delete(root)
      return this.result(root, input.sessionId, saved)
    })
  }

  private assertMissing(project: VideoProject, assetId: string): void {
    if (!project.assets.some((asset) => asset.id === assetId))
      error('找不到这个素材。', 'asset_not_found')
    if (!this.missingAssets.get(project)?.includes(assetId))
      error('素材文件仍然存在。', 'asset_not_missing')
  }

  async updateAssetMetadata(
    input: VideoProjectMetadataInput,
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      const next = clone(current)
      const asset = next.assets.find((item) => item.id === input.assetId)
      if (!asset) error('找不到这个素材。', 'asset_not_found')
      if (asset.kind === 'image' && input.duration !== null)
        error('图片素材没有媒体时长。', 'invalid_metadata')
      asset.duration = input.duration
      asset.width = input.width
      asset.height = input.height
      const saved = await this.saveNext(root, current, next, {
        source: 'user-ui',
        summary: '更新素材信息',
      })
      this.history(root, current).revision = saved.revision
      return this.result(root, input.sessionId, saved)
    })
  }

  async mutate(
    input: VideoProjectMutateInput & {
      signal?: AbortSignal
      mutation?: VideoProjectCommitDraftInput['mutation']
      requireMotionEnabled?: boolean
    },
  ): Promise<VideoProjectResult> {
    return this.applyMutation(input, false)
  }

  async mutateBatch(input: {
    sessionId: string
    expectedRevision: number
    commands: VideoProjectCommand[]
    signal?: AbortSignal
    mutation?: VideoProjectCommitDraftInput['mutation']
  }): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      let working = current
      let selectedClipId: string | null | undefined
      let selectedSubtitleId: string | null | undefined
      let selectedCameraClipId: string | null | undefined
      let selectedMotionSceneId: string | null | undefined
      for (const command of input.commands) {
        if (command.type === 'upsertMotionScene')
          error('请使用逐对象动效工具写入场景。', 'motion_authoring_required')
        if (
          'sceneId' in command &&
          this.motion.isEditingLiveScene(input.sessionId, command.sceneId)
        )
          error('这幕动效正在制作中。', 'motion_work_active')
        if (
          'sceneId' in command &&
          !this.hasMotionConsent(input.sessionId) &&
          !working.motionScenes?.some((s) => s.id === command.sceneId)
        )
          error('请先通过动效提案确认或开启动效授权。', 'motion_disabled')
        if (
          command.type === 'addClip' &&
          command.placement &&
          this.missingAssets.get(working)?.includes(command.assetId)
        )
          error('素材文件缺失，请先重新链接。', 'asset_missing')
        const applied = applyVideoProjectCommand(working, command)
        working = applied.project
        if (applied.selectedClipId !== undefined)
          selectedClipId = applied.selectedClipId
        if (applied.selectedSubtitleId !== undefined)
          selectedSubtitleId = applied.selectedSubtitleId
        if (applied.selectedCameraClipId !== undefined) selectedCameraClipId = applied.selectedCameraClipId
        if (applied.selectedMotionSceneId !== undefined)
          selectedMotionSceneId = applied.selectedMotionSceneId
      }
      if (JSON.stringify(working) === JSON.stringify(current))
        return this.result(
          root,
          input.sessionId,
          current,
          selectedClipId,
          selectedSubtitleId,
          selectedMotionSceneId,
          selectedCameraClipId,
        )
      const history = this.history(root, current)
      const saved = await this.saveNext(
        root,
        current,
        working,
        input.mutation ?? {
          source: 'agent-edit',
          summary: `批量编辑（${input.commands.length} 步）`,
        },
        input.signal,
      )
      this.pushUndo(history, current, saved.revision)
      return this.result(
        root,
        input.sessionId,
        saved,
        selectedClipId,
        selectedSubtitleId,
        selectedMotionSceneId,
        selectedCameraClipId,
      )
    })
  }

  private async applyMutation(
    input: VideoProjectMutateInput & {
      signal?: AbortSignal
      mutation?: VideoProjectCommitDraftInput['mutation']
      requireMotionEnabled?: boolean
    },
    authoredMotion: boolean,
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      if (
        (authoredMotion || input.requireMotionEnabled) &&
        !this.hasMotionConsent(input.sessionId)
      )
        error('请先通过动效提案确认或开启动效授权。', 'motion_disabled')
      if (
        'sceneId' in input.command &&
        this.motion.isEditingLiveScene(input.sessionId, input.command.sceneId)
      )
        error('这幕动效正在制作中。', 'motion_work_active')
      if (input.command.type === 'upsertMotionScene' && !authoredMotion)
        error('请使用逐对象动效工具写入场景。', 'motion_authoring_required')
      if (
        input.command.type === 'addClip' &&
        input.command.placement &&
        this.missingAssets.get(current)?.includes(input.command.assetId)
      )
        error('素材文件缺失，请先重新链接。', 'asset_missing')
      const applied = applyVideoProjectCommand(current, input.command)
      if (JSON.stringify(applied.project) === JSON.stringify(current))
        return this.result(
          root,
          input.sessionId,
          current,
          applied.selectedClipId,
          applied.selectedSubtitleId,
          applied.selectedMotionSceneId,
          applied.selectedCameraClipId,
        )
      const history = this.history(root, current)
      const saved = await this.saveNext(
        root,
        current,
        applied.project,
        input.mutation ?? {
          source: authoredMotion ? 'agent-motion' : 'user-ui',
          summary: input.command.type,
        },
        input.signal,
      )
      this.pushUndo(history, current, saved.revision)
      return this.result(
        root,
        input.sessionId,
        saved,
        applied.selectedClipId,
        applied.selectedSubtitleId,
        applied.selectedMotionSceneId,
        applied.selectedCameraClipId,
      )
    })
  }

  /** Commit a completed draft as a single compare-and-swap and undo step. */
  async commitEditDraft(
    input: VideoProjectCommitDraftInput,
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      // A crash can leave a durable timeline write ahead of the signed run record.
      if (
        input.commitId &&
        current.precisionCommitId === input.commitId &&
        current.revision === input.expectedRevision + 1 &&
        equalsTimeline(current, input.draft)
      )
        return this.result(root, input.sessionId, current)
      this.assertRevision(current, input.expectedRevision)
      if (current.projectId !== input.draft.projectId)
        error('草稿属于另一个工程。', 'draft_project_mismatch')
      const sourceById = new Map(
        input.draft.assets.map((asset) => [asset.id, asset]),
      )
      const currentById = new Map(
        current.assets.map((asset) => [asset.id, asset]),
      )
      const workspaceIds = new Set(input.workspaceAssetIds)
      const referencedIds = new Set<string>(
        input.draft.clips.map((clip) => clip.assetId),
      )
      for (const scene of input.draft.motionScenes ?? []) {
        for (const ref of scene.assets ?? []) referencedIds.add(ref.assetId)
      }
      for (const assetId of referencedIds) {
        const source = sourceById.get(assetId)
        if (
          source &&
          !currentById.has(assetId) &&
          workspaceIds.has(assetId) &&
          (await this.assertAssetContained(root, source.path))
        )
          currentById.set(assetId, source)
        if (!source || currentById.get(assetId)?.path !== source.path)
          error('草稿使用的素材已经变化。', 'draft_asset_changed')
      }
      const next = {
        ...input.draft,
        name: current.name,
        createdAt: current.createdAt,
        assets: [...currentById.values()],
      }
      if (input.confirmUnchanged && equalsTimeline(current, next))
        return this.result(root, input.sessionId, current)
      const saved = await this.saveNext(
        root,
        current,
        next,
        input.mutation ?? { source: 'agent-edit', summary: '提交精剪草稿' },
        input.signal,
        input.commitId,
      )
      const history = this.history(root, current)
      this.pushUndo(history, current, saved.revision)
      return this.result(root, input.sessionId, saved)
    })
  }

  async undo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ): Promise<VideoProjectResult> {
    return this.restoreHistory(input, 'undo')
  }

  async redo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ): Promise<VideoProjectResult> {
    return this.restoreHistory(input, 'redo')
  }

  async analysisStatus(): Promise<AnalysisStatus> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.options.analysis.status()
  }

  async getAnalysisConfig(): Promise<ResolvedAnalysisConfig> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.options.analysis.readConfig()
  }

  async setAnalysisConfig(
    input: AnalysisConfig,
  ): Promise<ResolvedAnalysisConfig> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.options.analysis.saveConfig(input)
  }

  async speechHardwareAdvice(
    force = false,
  ): Promise<LocalSpeechHardwareAdvice> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.options.analysis.hardwareAdvice(force)
  }

  async installLocalSpeech(input?: {
    tier?: LocalSpeechModelTier
    mirror?: LocalHfMirror
    components?: ('runtime' | 'asr' | 'tts')[]
  }): Promise<LocalSpeechRuntimeStatus> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.options.analysis.installLocalSpeech({
      ...(input ?? {}),
      onProgress: (progress) => this.options.onSpeechSetupProgress?.(progress),
    })
  }

  cancelLocalSpeechInstall(): { cancelled: boolean } {
    if (!this.options.analysis) return { cancelled: false }
    return { cancelled: this.options.analysis.cancelLocalSpeechInstall() }
  }

  async previewTts(input: {
    text: string
    voice?: string
    language?: 'auto' | 'zh' | 'en'
    instruct?: string
  }): Promise<{
    url: string
    duration: number
    provider: TtsProvider
    model: string
    voice: string
  }> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    if (!this.options.grantPreview)
      error('音频试听预览服务不可用。', 'preview_unavailable')
    const baseDir = join(
      this.options.stateRoot ?? join(homedir(), '.cutroom'),
      'media',
      'tts-preview',
    )
    await mkdir(baseDir, { recursive: true })
    // Keep preview directory tidy by removing old samples.
    try {
      const existing = await readdir(baseDir)
      if (existing.length > 12) {
        const ordered = existing.sort()
        for (const stale of ordered.slice(0, existing.length - 10)) {
          await unlink(join(baseDir, stale)).catch(() => undefined)
        }
      }
    } catch {
      // Ignore cleanup errors.
    }
    const outputPath = join(
      baseDir,
      `${Date.now()}-${randomUUID().slice(0, 8)}.wav`,
    )
    const generated = await this.options.analysis.synthesizeSpeech({
      text: input.text,
      outputPath,
      voice: input.voice,
      language: input.language,
      instruct: input.instruct,
    })
    const url = this.options.grantPreview({
      sessionId: 'tts-preview',
      file: generated.path,
      source: generated.path,
    })
    return {
      url,
      duration: generated.duration,
      provider: generated.provider,
      model: generated.model,
      voice: generated.voice,
    }
  }

  async generateVoiceover(input: {
    sessionId: string
    expectedRevision?: number
    expected?: { projectId: string; projectPath: string; provider: TtsProvider }
    text: string
    voice?: string
    language?: 'auto' | 'zh' | 'en'
    instruct?: string
    insertAtTime?: number
    trackId?: string
    addSubtitle?: boolean
    displayName?: string
    signal?: AbortSignal
  }): Promise<
    VideoProjectResult & {
      asset: VideoAsset
      clipId: string | null
      subtitleId: string | null
      provider: TtsProvider
      model: string
      voice: string
    }
  > {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.rootForSession(input.sessionId)
    // Pre-validate binding and track capacity before slow TTS synthesis so we
    // never hold the project lock during synthesis or waste synthesis calls.
    const origin = await this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      if (input.expectedRevision !== undefined)
        this.assertRevision(current, input.expectedRevision)
      if (
        input.expected &&
        (input.expected.projectPath !== root ||
          input.expected.projectId !== current.projectId)
      )
        error('工程已修改，请重新确认配音生成。', 'revision_conflict')
      if (input.insertAtTime !== undefined || input.trackId) {
        const existingAudio = input.trackId
          ? current.tracks.find(
              (item) => item.id === input.trackId && item.kind === 'audio',
            )
          : current.tracks.find((item) => item.kind === 'audio')
        if (!existingAudio && current.tracks.length >= 8)
          error(
            '轨道数量已达上限（8 条），请删除空轨道后再插入配音。',
            'track_limit_reached',
          )
      }
      await this.ensureDirectory(root, 'assets')
      return { revision: current.revision, projectId: current.projectId }
    })

    const assetId = randomUUID()
    const relPath = `assets/${assetId}.wav`
    const absPath = this.assetPath(root, relPath)
    let generated: Awaited<ReturnType<VideoAnalysisService['synthesizeSpeech']>>
    try {
      generated = await this.options.analysis.synthesizeSpeech({
        expectedProvider: input.expected?.provider,
        text: input.text,
        outputPath: absPath,
        voice: input.voice,
        language: input.language,
        instruct: input.instruct,
        signal: input.signal,
      })
    } catch (cause) {
      await unlink(absPath).catch(() => undefined)
      throw cause
    }

    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      if (origin.projectId !== current.projectId)
        error('配音生成期间工程已切换。', 'revision_conflict')
      this.assertRevision(current, origin.revision)
      const rawDuration =
        Number.isFinite(generated.duration) && generated.duration > 0
          ? Math.round(generated.duration * 1000) / 1000
          : Math.max(1, Math.round(input.text.trim().length * 0.25 * 100) / 100)
      const duration = Math.max(MIN_CLIP_SECONDS, rawDuration)
      const shortTitle = input.text.trim().replace(/\s+/g, ' ').slice(0, 18)
      const asset: VideoAsset = {
        id: assetId,
        kind: 'audio',
        path: relPath,
        displayName:
          input.displayName?.trim() ||
          `配音-${generated.voice}-${shortTitle || '语音'}.wav`,
        duration,
        width: null,
        height: null,
      }
      const next = clone(current)
      next.assets.push(asset)
      let clipId: string | null = null
      let subtitleId: string | null = null
      if (input.insertAtTime !== undefined || input.trackId) {
        let track = input.trackId
          ? next.tracks.find(
              (item) => item.id === input.trackId && item.kind === 'audio',
            )
          : next.tracks.find((item) => item.kind === 'audio')
        if (!track && next.tracks.length < 8) {
          const maxIndex = next.tracks.reduce(
            (max, item) => Math.max(max, item.index),
            0,
          )
          track = {
            id: `audio-${randomUUID().slice(0, 8)}`,
            kind: 'audio',
            name: '配音',
            index: maxIndex + 1,
          }
          next.tracks.push(track)
        }
        if (track) {
          let start = Math.max(0, input.insertAtTime ?? 0)
          // Avoid overlapping an existing clip on the same audio track.
          const trackClips = next.clips
            .filter((clip) => clip.trackId === track!.id)
            .sort((a, b) => a.timelineStart - b.timelineStart)
          for (const existing of trackClips) {
            const existingEnd =
              existing.timelineStart +
              (existing.sourceOut - existing.sourceIn) / existing.speed
            if (
              start < existingEnd - 1e-4 &&
              start + duration > existing.timelineStart + 1e-4
            ) {
              start = existingEnd
            }
          }
          start = Math.round(start * 1000) / 1000
          clipId = randomUUID()
          next.clips.push({
            id: clipId,
            assetId: asset.id,
            trackId: track.id,
            timelineStart: start,
            sourceIn: 0,
            sourceOut: duration,
            speed: 1,
            volume: 1,
            muted: false,
            transform: { scale: 1, x: 0, y: 0 },
          })
          if (input.addSubtitle) {
            // Find a non-overlapping span inside [start, start + duration]; if
            // existing subtitles fully occupy it, skip the subtitle cleanly
            // instead of failing and unlinking the synthesized WAV asset.
            let subStart = start
            let subEnd = Math.round((start + duration) * 1000) / 1000
            const sortedCues = [...next.subtitles].sort(
              (a, b) => a.start - b.start,
            )
            for (const cue of sortedCues) {
              if (cue.end <= subStart + 1e-6) continue
              if (cue.start >= subEnd - 1e-6) break
              if (cue.start > subStart + 0.05) {
                subEnd = Math.round(cue.start * 1000) / 1000
                break
              }
              subStart = Math.round(cue.end * 1000) / 1000
            }
            if (subEnd - subStart >= 0.05) {
              subtitleId = randomUUID()
              next.subtitles.push({
                id: subtitleId,
                start: subStart,
                end: subEnd,
                text: input.text.trim().slice(0, 200),
              })
              next.subtitles.sort((a, b) => a.start - b.start)
            }
          }
        }
      }
      const saved = await this.saveNext(
        root,
        current,
        next,
        {
          source: input.expected ? 'agent-edit' : 'user-ui',
          summary: '生成配音',
        },
        input.signal,
      )
      const history = this.history(root, current)
      this.pushUndo(history, current, saved.revision)
      return {
        ...this.result(
          root,
          input.sessionId,
          saved,
          clipId ?? undefined,
          subtitleId ?? undefined,
        ),
        asset,
        clipId,
        subtitleId,
        provider: generated.provider,
        model: generated.model,
        voice: generated.voice,
      }
    }).catch(async (cause) => {
      await unlink(absPath).catch(() => undefined)
      throw cause
    })
  }

  async transcribe(input: {
    sessionId: string
    assetId: string
    language?: 'auto' | 'zh' | 'en'
    force?: boolean
    signal?: AbortSignal
  }): Promise<{ asset: VideoAsset; transcript: TranscriptResult }> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.rootForSession(input.sessionId)
    const project = await this.readBoundProject(root, input.sessionId)
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const transcript = await this.options.analysis.transcribe(
      root,
      asset,
      { language: input.language, force: input.force, signal: input.signal },
      (progress) =>
        this.options.onAnalysisProgress?.({
          sessionId: input.sessionId,
          assetId: asset.id,
          stage: progress.stage,
          progress: progress.progress,
        }),
    )
    return { asset, transcript }
  }

  async waveform(input: { sessionId: string; assetId: string }): Promise<number[]> {
    const analysis = this.options.analysis
    if (!analysis) return []
    const root = await this.rootForSession(input.sessionId)
    const project = await this.readBoundProject(root, input.sessionId)
    const asset = project.assets.find(item => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const { ffmpegPath } = await analysis.status()
    return analysis.waveform(root, asset, ffmpegPath, undefined, 'timeline')
  }

  async transcript(input: {
    sessionId: string
    assetId: string
  }): Promise<{ asset: VideoAsset; transcript: TranscriptCache } | null> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.rootForSession(input.sessionId)
    const project = await this.readBoundProject(root, input.sessionId)
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const status = await this.options.analysis.status()
    const transcript = await this.options.analysis.readTranscript(
      root,
      asset,
      status,
    )
    if (!transcript) return null
    const peaks = await this.options.analysis.waveform(
      root,
      asset,
      status.ffmpegPath,
    )
    return { asset, transcript: { ...transcript, peaks } }
  }

  async transcripts(
    snapshot: VideoProjectResult,
    assetIds: readonly string[],
  ): Promise<Map<string, TranscriptCache>> {
    const result = new Map<string, TranscriptCache>()
    const analysis = this.options.analysis
    if (!analysis || assetIds.length === 0) return result
    const status = await analysis.status()
    const ids = new Set(assetIds)
    const missing = new Set(snapshot.missingAssetIds)
    const assets = snapshot.project.assets.filter(
      (asset) =>
        asset.kind !== 'image' && ids.has(asset.id) && !missing.has(asset.id),
    )
    for (let i = 0; i < assets.length; i += 8) {
      await Promise.all(
        assets.slice(i, i + 8).map(async (asset) => {
          const transcript = await analysis.readTranscript(
            snapshot.projectPath,
            asset,
            status,
          )
          if (transcript) result.set(asset.id, transcript)
        }),
      )
    }
    return result
  }

  async inspectFrames(input: {
    sessionId: string
    assetId: string
    times: number[]
    signal?: AbortSignal
    expected?: { projectId: string; revision: number; projectPath?: string }
  }): Promise<{
    asset: VideoAsset
    frames: Awaited<ReturnType<VideoAnalysisService['frames']>>
  }> {
    if (!this.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.rootForSession(input.sessionId)
    const project = await this.readBoundProject(root, input.sessionId)
    if (input.expected) {
      if (
        project.projectId !== input.expected.projectId ||
        (input.expected.projectPath !== undefined &&
          input.expected.projectPath !== root)
      )
        error('工程已修改，请重新确认要发送的关键帧。', 'revision_conflict')
      this.assertRevision(project, input.expected.revision)
    }
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const frames = await this.options.analysis.frames(
      root,
      asset,
      input.times,
      input.signal,
    )
    return { asset, frames }
  }

  /** Compare the most recent undo snapshot against the current live Film Structure Tree. */
  async treeDiff(input: { sessionId: string }) {
    const root = await this.rootForSession(input.sessionId)
    const current = await this.readBoundProject(root, input.sessionId)
    const history = this.history(root, current)
    let previous: VideoProject | null = null
    for (let i = history.undo.length - 1; i >= 0; i--) {
      const entry = history.undo[i]
      if (entry && !('settings' in entry)) {
        previous = entry
        break
      }
    }
    if (!previous) return null
    const { diffFilmStructureTrees, resolveFilmStructureTree } = await import(
      './structure-tree'
    )
    return diffFilmStructureTrees(
      resolveFilmStructureTree(previous),
      resolveFilmStructureTree(current),
    )
  }

  /** Generate or fetch a cached 1fps contact-sheet JPEG strip for hover-to-scrub on a scene card. */
  async sceneFilmstrip(input: {
    sessionId: string
    assetId: string
    sourceIn: number
    sourceOut: number
    maxFrames?: number
    signal?: AbortSignal
  }): Promise<{
    url: string | null
    frameCount: number
    frameWidth: number
    frameHeight: number
    sourceIn: number
    sourceOut: number
  }> {
    const snapshot = await this.inspect(input.sessionId)
    const asset = snapshot.project.assets.find((a) => a.id === input.assetId)
    if (!asset || asset.kind !== 'video') {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const ffmpeg = await this.resolveFfmpegPath()
    if (!ffmpeg || !this.options.grantPreview) {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const sourceFile = await this.resolveAssetFile(snapshot.projectPath, asset)
    if (!sourceFile) {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const cacheDir = await this.mediaCache.directory(
      snapshot.projectPath,
      'thumbnails',
    )
    const { prepareSceneFilmstrip } = await import('./filmstrip')
    const strip = await prepareSceneFilmstrip({
      sourceFile,
      cacheDir,
      ffmpegPath: ffmpeg,
      sourceIn: input.sourceIn,
      sourceOut: input.sourceOut,
      maxFrames: input.maxFrames,
      beginWrite: (file) => this.mediaCache.begin(file),
      signal: input.signal,
    })
    const url = this.options.grantPreview({
      sessionId: input.sessionId,
      file: strip.file,
      source: sourceFile,
    })
    return {
      url,
      frameCount: strip.frameCount,
      frameWidth: strip.frameWidth,
      frameHeight: strip.frameHeight,
      sourceIn: strip.sourceIn,
      sourceOut: strip.sourceOut,
    }
  }

  private async restoreHistory(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
    direction: 'undo' | 'redo',
  ): Promise<VideoProjectResult> {
    const root = await this.rootForSession(input.sessionId)
    return this.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.readBoundProject(root, input.sessionId)
      this.assertRevision(current, input.expectedRevision)
      const history = this.history(root, current)
      const source = history[direction]
      const target = source.at(-1)
      if (!target) error('没有可以恢复的操作。', 'history_empty')
      if ('settings' in target) {
        const { previous, manifest } = await this.applySettingsPatch(
          root,
          input.sessionId,
          current,
          target.settings,
          target.expectedSettings,
        )
        source.pop()
        history[direction === 'undo' ? 'redo' : 'undo'].push({
          settings: previous,
          expectedSettings: manifest.settings,
        })
        return this.result(root, input.sessionId, current)
      }
      const restored = {
        ...current,
        tracks: target.tracks,
        clips: target.clips,
        subtitles: target.subtitles,
        masterLoudness: target.masterLoudness,
        captionStyle: target.captionStyle,
        annotations: target.annotations,
        cameraClips: target.cameraClips,
        motionScenes: target.motionScenes,
        structure: target.structure,
        canvas: target.canvas,
      }
      const saved = await this.saveNext(
        root,
        current,
        restored,
        {
          source: input.source ?? 'user-undo',
          summary: direction === 'undo' ? '撤销' : '重做',
        },
        input.signal,
      )
      history.revision = saved.revision
      source.pop()
      history[direction === 'undo' ? 'redo' : 'undo'].push(clone(current))
      return this.result(root, input.sessionId, saved)
    })
  }

  private async initialize(
    root: string,
    initialName?: string,
  ): Promise<VideoProject> {
    const timestamp = this.now().toISOString()
    const project: VideoProject = {
      schemaVersion: 2,
      projectId: randomUUID(),
      masterLoudness: { ...DEFAULT_MASTER_LOUDNESS },
      name: initialName?.trim().slice(0, 200) || basename(root) || '未命名剪辑',
      revision: 0,
      lastMutation: {
        revision: 0,
        source: 'user-ui',
        summary: '创建工程',
        at: timestamp,
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      assets: [],
      tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
      clips: [],
      subtitles: [],
      canvas: { fit: 'contain', background: '#000000' },
    }
    await this.validateProject(root, project)
    await prepareProjectLayout(
      root,
      project.projectId,
      project.assets,
      this.options.stateRoot,
    )
    await this.ensureDirectory(root, 'assets')
    await this.ensureDirectory(root, WORKSPACE_DIRECTORY)
    const timelinePath = resolve(root, TIMELINE_FILE)
    await withPersistenceLock(timelinePath, async () => {
      if (await this.isRegularFile(timelinePath))
        error('工程已在其他位置创建，请重新打开。', 'revision_conflict')
      await writeJsonAtomic(timelinePath, project)
    })
    this.manifestPaths.set(project, timelinePath)
    return project
  }

  private async readBoundProject(
    root: string,
    sessionId: string,
  ): Promise<VideoProject> {
    if (this.blockedLayouts.has(root))
      error(this.blockedLayouts.get(root)!, 'project_migration_blocked')
    const metadata = await this.readWorkspaceMetadata(root)
    if (metadata?.chatSessionId !== sessionId)
      error('当前会话未绑定这个剪辑工程。', 'workspace_session_required')
    const manifest = metadata.manifest ?? (await this.findManifest(root))
    if (!manifest) error('剪辑工程清单无法读取。', 'project_invalid')
    const loaded = await this.loadProject(root, manifest)
    if (metadata.projectId !== loaded.project.projectId)
      error(
        '工程绑定已经改变，请从文件夹重新打开。',
        'workspace_session_required',
      )
    this.rememberMotionSetting(sessionId, resolveMotionIntensity(metadata))
    return loaded.project
  }

  private async persistMigration(
    root: string,
    project: VideoProject,
  ): Promise<VideoProject> {
    const migrations = resolve(root, MIGRATIONS_DIRECTORY)
    await this.ensureDirectory(root, MIGRATIONS_DIRECTORY)
    const stamp = this.now().toISOString().replace(/[:.]/g, '-')
    const path = this.manifestPath(project)
    await copyFile(
      path,
      resolve(migrations, `${basename(path, '.json')}-v1-${stamp}.json`),
    )
    return this.saveNext(root, project, project, {
      source: 'user-ui',
      summary: '打开并迁移旧版工程',
    })
  }

  private async readManifestJson(path: string): Promise<unknown> {
    try {
      if (!(await lstat(path)).isFile() || (await realpath(path)) !== path)
        throw new Error('invalid manifest')
      return JSON.parse(await readFile(path, 'utf8')) as unknown
    } catch {
      error(
        `剪辑工程已损坏或无法读取，请恢复 ${basename(path)} 后重试。`,
        'project_invalid',
      )
    }
  }

  private async loadProject(
    root: string,
    manifest: ProjectManifestFile,
  ): Promise<{ project: VideoProject; migrated: boolean }> {
    const path = resolve(root, manifest)
    const raw = await this.readManifestJson(path)
    const version =
      raw && typeof raw === 'object' && 'schemaVersion' in raw
        ? (raw as { schemaVersion?: unknown }).schemaVersion
        : undefined
    let project: VideoProject
    let migrated = false
    if (version === 1) {
      const parsed = videoProjectSchemaV1.safeParse(raw)
      if (!parsed.success)
        error(`剪辑工程格式无效，请恢复有效的 ${manifest}。`, 'project_invalid')
      project = migrateVideoProjectV1(parsed.data)
      migrated = true
    } else {
      const parsed = videoProjectSchema.safeParse(raw)
      if (!parsed.success)
        error(`剪辑工程格式无效，请恢复有效的 ${manifest}。`, 'project_invalid')
      project = parsed.data
    }
    await this.validateProject(root, project)
    this.manifestPaths.set(project, path)
    return { project, migrated }
  }

  private async validateProject(
    root: string,
    project: VideoProject,
  ): Promise<void> {
    assertValidVideoProject(project)
    const missing: string[] = []
    for (const asset of project.assets) {
      if (!(await this.resolveAssetFile(root, asset))) missing.push(asset.id)
    }
    this.missingAssets.set(project, missing)
  }

  private async saveNext(
    root: string,
    current: VideoProject,
    next: VideoProject,
    mutation: NonNullable<VideoProjectCommitDraftInput['mutation']> & {
      generatedAssetId?: string
    },
    signal?: AbortSignal,
    commitId?: string,
    prepareLinks?: (
      recordRollback: (rollback: () => Promise<void>) => void,
    ) => Promise<void>,
  ): Promise<VideoProject> {
    const saved = clone(next)
    if (commitId) saved.precisionCommitId = commitId
    else delete saved.precisionCommitId
    saved.revision = current.revision + 1
    saved.updatedAt = this.now().toISOString()
    saved.lastMutation = {
      ...mutation,
      revision: saved.revision,
      at: saved.updatedAt,
    }
    if (!prepareLinks) await this.validateProject(root, saved)
    signal?.throwIfAborted()
    const manifestPath = this.manifestPath(current)
    // Different Core instances can share a project directory. Recheck the durable revision inside the file lock.
    await withPersistenceLock(manifestPath, async () => {
      const disk = await this.readManifestJson(manifestPath)
      if (
        !disk ||
        typeof disk !== 'object' ||
        !('projectId' in disk) ||
        !('revision' in disk) ||
        disk.projectId !== current.projectId ||
        disk.revision !== current.revision
      )
        error('工程已在其他位置更新，请重新加载后再编辑。', 'revision_conflict')
      const rollback: Array<() => Promise<void>> = []
      try {
        if (prepareLinks) {
          await prepareLinks((undo) => rollback.push(undo))
          await this.validateProject(root, saved)
        }
        await writeJsonAtomic(manifestPath, saved, { signal })
      } catch (cause) {
        for (const undo of rollback.reverse()) await undo().catch(() => undefined)
        throw cause
      }
    })
    this.manifestPaths.set(saved, manifestPath)
    try {
      await this.syncProjectManifest(root, saved, {
        manifestFile: basename(manifestPath) as ProjectManifestFile,
      })
    } catch {
      // Timeline write already succeeded; manifest stats will self-heal on next open/save.
    }
    return saved
  }

  private async importSource(sourcePath: string): Promise<{
    canonicalPath: string
    extension: string
    kind: VideoAsset['kind']
    size: number
  }> {
    if (!isAbsolute(sourcePath))
      error('导入路径必须是绝对路径。', 'invalid_import')
    const extension = extname(sourcePath).toLowerCase()
    const kind = isLinkedVideoSource(sourcePath)
      ? ('video' as const)
      : ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(extension)
        ? ('image' as const)
        : ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg'].includes(extension)
          ? ('audio' as const)
          : null
    if (kind === null)
      error(
        `不支持 ${extension || '这种'} 文件，请选择视频、音频或图片。`,
        'unsupported_media',
      )
    let canonicalPath: string
    let size = 0
    try {
      canonicalPath = await realpath(sourcePath)
      const info = await stat(canonicalPath)
      if (!info.isFile()) throw new Error('not file')
      size = info.size
    } catch {
      error('导入素材不存在或不是文件。', 'invalid_import')
    }
    return { canonicalPath, extension, kind, size }
  }

  private async rootForSession(sessionId: string): Promise<string> {
    if (!sessionId || sessionId.startsWith(DRAFT_SESSION_PREFIX))
      error('剪辑操作需要持久 Build 会话。', 'workspace_session_required')
    const session = this.options.getSession(sessionId)
    if (
      !session ||
      session.archived_at ||
      session.mode !== 'build' ||
      !session.project_path
    )
      error(
        '剪辑操作需要有效的 Build 工作区会话。',
        'workspace_session_required',
      )
    return this.canonicalRoot(session.project_path)
  }

  private async canonicalRoot(projectPath: string): Promise<string> {
    try {
      const root = await realpath(resolve(projectPath))
      if (!(await stat(root)).isDirectory()) throw new Error('not directory')
      return root
    } catch {
      error('工作区文件夹不存在或不可读。', 'workspace_not_found')
    }
  }

  private manifestPath(project: VideoProject): string {
    const path = this.manifestPaths.get(project)
    if (!path) error('剪辑工程清单无法读取。', 'project_invalid')
    return path
  }

  private async findManifest(
    root: string,
  ): Promise<ProjectManifestFile | undefined> {
    for (const filename of VIDEO_PROJECT_MANIFEST_FILES)
      if (await this.exists(resolve(root, filename))) return filename
  }

  private assetPath(root: string, projectRelativePath: string): string {
    if (
      isAbsolute(projectRelativePath) ||
      projectRelativePath.includes('\\') ||
      projectRelativePath.includes('\0') ||
      posix.normalize(projectRelativePath) !== projectRelativePath ||
      projectRelativePath.startsWith('../') ||
      projectRelativePath === '..'
    )
      error('工程包含无效素材路径。', 'project_invalid')
    const target = resolve(root, projectRelativePath)
    const rel = relative(root, target)
    if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel))
      error('工程素材路径超出工作区。', 'project_invalid')
    return target
  }

  private async resolveAssetFile(
    root: string,
    asset: VideoAsset,
  ): Promise<string | null> {
    if (asset.linkedSource) return resolveLinkedVideo(root, asset)
    return (await this.assertAssetContained(root, asset.path))
      ? this.assetPath(root, asset.path)
      : null
  }

  private async assertAssetContained(
    root: string,
    projectRelativePath: string,
  ): Promise<boolean> {
    const target = this.assetPath(root, projectRelativePath)
    // Inspect each existing parent even when the last path component is missing.
    let parent = root
    for (const component of relative(root, dirname(target))
      .split(sep)
      .filter(Boolean)) {
      parent = resolve(parent, component)
      if (!(await this.checkDirectory(parent))) return false
    }
    try {
      const info = await lstat(target)
      if (
        info.isSymbolicLink() ||
        !info.isFile() ||
        (await realpath(target)) !== target
      )
        error('工作区素材必须是工作区内的普通文件。', 'workspace_path_escape')
      return true
    } catch (cause) {
      if (cause instanceof EmperorError) throw cause
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      error('工程素材不可读。', 'asset_missing')
    }
  }

  private async checkDirectory(path: string): Promise<boolean> {
    try {
      if (!(await lstat(path)).isDirectory())
        error('工作区目录必须是普通目录。', 'workspace_path_escape')
      return true
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      throw cause
    }
  }

  private async ensureDirectory(
    root: string,
    relativePath: string,
  ): Promise<void> {
    let path = root
    for (const component of relativePath.split('/')) {
      path = resolve(path, component)
      if (await this.checkDirectory(path)) continue
      try {
        await mkdir(path)
      } catch (cause) {
        if (
          (cause as NodeJS.ErrnoException).code !== 'EEXIST' ||
          !(await this.checkDirectory(path))
        )
          throw cause
      }
    }
  }

  private async readWorkspaceMetadata(
    root: string,
    legacy = false,
  ): Promise<WorkspaceMetadata | null> {
    const raw = await readPrivateMetadata(root, legacy)
    if (raw === null) return null
    const parsed = workspaceMetadataSchema.safeParse(raw)
    if (!parsed.success)
      error('工作区绑定无效，请从备份恢复后重试。', 'project_invalid')
    return parsed.data
  }

  private async writeWorkspaceMetadata(
    root: string,
    metadata: WorkspaceMetadata,
  ): Promise<void> {
    await this.ensureDirectory(root, WORKSPACE_DIRECTORY)
    await writeJsonAtomic(resolve(root, WORKSPACE_FILE), metadata)
  }

  private assertRevision(
    project: VideoProject,
    expectedRevision: number,
  ): void {
    if (project.revision !== expectedRevision)
      error('工程已在其他位置更新，请重新加载后再编辑。', 'revision_conflict')
  }

  private pushUndo(
    history: HistoryEntry,
    previous: HistorySnapshot,
    nextRevision: number,
  ): void {
    history.revision = nextRevision
    history.undo.push(clone(previous))
    if (history.undo.length > 100) history.undo.shift()
    history.redo = []
  }

  private history(root: string, project: VideoProject): HistoryEntry {
    let history = this.histories.get(root)
    if (
      history?.projectId !== project.projectId ||
      history.revision !== project.revision
    ) {
      history = {
        projectId: project.projectId,
        revision: project.revision,
        undo: [],
        redo: [],
      }
    }
    this.histories.delete(root)
    this.histories.set(root, history)
    while (this.histories.size > 8) {
      const oldest = this.histories.keys().next().value
      if (oldest === undefined) break
      this.histories.delete(oldest)
    }
    return history
  }

  private result(
    root: string,
    sessionId: string,
    project: VideoProject,
    selectedClipId?: string | null,
    selectedSubtitleId?: string | null,
    selectedMotionSceneId?: string | null,
    selectedCameraClipId?: string | null,
  ): VideoProjectResult {
    const history = this.history(root, project)
    return {
      motionIntensity: this.motionSessions.get(sessionId) ?? 'none',
      missingAssetIds: this.missingAssets.get(project) ?? [],
      project,
      sessionId,
      projectPath: root,
      ...(selectedClipId !== undefined ? { selectedClipId } : {}),
      ...(selectedSubtitleId !== undefined ? { selectedSubtitleId } : {}),
      ...(selectedCameraClipId !== undefined ? { selectedCameraClipId } : {}),
      ...(selectedMotionSceneId !== undefined ? { selectedMotionSceneId } : {}),
      canUndo: (history?.undo.length ?? 0) > 0,
      canRedo: (history?.redo.length ?? 0) > 0,
    }
  }

  /** Resolve the actual timeline rather than trusting the recent-project card. */
  async inspectDeletionTarget(root: string) {
    const metadata =
      (await this.readWorkspaceMetadata(root)) ??
      (await this.readWorkspaceMetadata(root, true))
    const manifest = metadata?.manifest ?? (await this.findManifest(root))
    if (!manifest) error('找不到有效的剪辑工程。', 'project_invalid')
    const { project } = await this.loadProject(root, manifest)
    if (metadata && project.projectId !== metadata.projectId)
      error('剪辑工程与工作区绑定不匹配。', 'project_invalid')
    return {
      projectId: project.projectId,
      name: project.name,
      revision: project.revision,
    }
  }

  /** Run the desktop's final checks and deletion inside the timeline write lock. */
  withProjectDeletionLock<T>(
    root: string,
    action: () => Promise<T>,
  ): Promise<T> {
    return this.serialized(root, action)
  }

  private async serialized<T>(
    root: string,
    action: () => Promise<T>,
  ): Promise<T> {
    const previous = this.locks.get(root) ?? Promise.resolve()
    const run = previous.catch(() => undefined).then(action)
    const settled = run.then(
      () => undefined,
      () => undefined,
    )
    this.locks.set(root, settled)
    try {
      return await run
    } finally {
      if (this.locks.get(root) === settled) this.locks.delete(root)
    }
  }

  private selectCoverCandidate(
    project: VideoProject,
    missingAssetIds: ReadonlySet<string>,
  ): { asset: VideoAsset; posterTime: number } | null {
    const assetsById = new Map(project.assets.map((asset) => [asset.id, asset]))
    const orderedClips = [...project.clips].sort(
      (a, b) => a.timelineStart - b.timelineStart,
    )
    for (const clip of orderedClips) {
      const candidate = assetsById.get(clip.assetId)
      if (
        candidate &&
        !candidate.generation?.cover &&
        !missingAssetIds.has(candidate.id) &&
        (candidate.kind === 'video' || candidate.kind === 'image')
      ) {
        return {
          asset: candidate,
          posterTime: candidate.kind === 'video' ? clip.sourceIn : 0,
        }
      }
    }
    const presentVisual = project.assets.find(
      (asset) =>
        !missingAssetIds.has(asset.id) &&
        !asset.generation?.cover &&
        (asset.kind === 'video' || asset.kind === 'image'),
    )
    if (!presentVisual) return null
    const posterTime =
      presentVisual.kind === 'video' &&
      presentVisual.duration &&
      presentVisual.duration > 1.5
        ? Math.min(1, presentVisual.duration * 0.15)
        : 0
    return { asset: presentVisual, posterTime }
  }

  private async coverFingerprint(
    root: string,
    asset: VideoAsset,
    posterTime: number,
  ): Promise<string | null> {
    try {
      const source = await this.resolveAssetFile(root, asset)
      if (!source) return null
      const info = await lstat(source)
      if (!info.isFile()) return null
      const roundedTime = Math.round(posterTime * 100) / 100
      return [
        asset.id,
        asset.path,
        info.size,
        Math.round(info.mtimeMs),
        roundedTime,
      ].join(':')
    } catch {
      return null
    }
  }

  private async computeProjectStats(
    root: string,
    project: VideoProject,
    manifestFile: ProjectManifestFile,
  ): Promise<ProjectStatsSnapshot> {
    const missingAssetIds = new Set(this.missingAssets.get(project) ?? [])
    const stamps = await readProjectStamps(root, manifestFile)
    let sizeBytes = 0
    try {
      const manifestStat = await lstat(resolve(root, manifestFile))
      if (manifestStat.isFile()) sizeBytes += manifestStat.size
    } catch {
      // Ignore manifest stat errors.
    }
    const presentAssets = project.assets.filter(
      (asset) => !missingAssetIds.has(asset.id),
    )
    for (let index = 0; index < presentAssets.length; index += 16) {
      const sizes = await Promise.all(
        presentAssets.slice(index, index + 16).map(async (asset) => {
          try {
            const info = await lstat(this.assetPath(root, asset.path))
            return info.isFile() ? info.size : 0
          } catch {
            return 0
          }
        }),
      )
      for (const value of sizes) sizeBytes += value
    }
    const durationSeconds = timelineLayout(project).totalDuration
    const sourceDurationSeconds = project.assets.reduce(
      (sum, asset) =>
        sum +
        (typeof asset.duration === 'number' && Number.isFinite(asset.duration)
          ? asset.duration
          : 0),
      0,
    )
    const coverCandidate = this.selectCoverCandidate(project, missingAssetIds)
    const dimensioned =
      (coverCandidate?.asset.width && coverCandidate?.asset.height
        ? coverCandidate.asset
        : undefined) ??
      project.assets.find((asset) => asset.width && asset.height)
    const width =
      dimensioned?.width &&
      dimensioned.width >= 1 &&
      dimensioned.width <= 32_768
        ? Math.round(dimensioned.width)
        : undefined
    const height =
      dimensioned?.height &&
      dimensioned.height >= 1 &&
      dimensioned.height <= 32_768
        ? Math.round(dimensioned.height)
        : undefined
    return {
      timelineRevision: project.revision,
      timelineMtimeMs: stamps.timelineMtimeMs,
      assetsDirMtimeMs: stamps.assetsDirMtimeMs,
      assetCount: project.assets.length,
      clipCount: project.clips.length,
      subtitleCount: project.subtitles.length,
      durationSeconds,
      sourceDurationSeconds,
      sizeBytes,
      ...(width && height ? { width, height } : {}),
    }
  }

  private async syncProjectCover(
    root: string,
    project: VideoProject,
    existingCover?: ProjectCoverMeta,
  ): Promise<ProjectCoverMeta | undefined> {
    const missingAssetIds = new Set(this.missingAssets.get(project) ?? [])
    if (
      (existingCover?.mode === 'custom' ||
        this.isOfflineLinkedCover(project, existingCover, missingAssetIds)) &&
      (await readProjectCoverFile(root))
    )
      return existingCover
    const candidate = this.selectCoverCandidate(project, missingAssetIds)
    const target = resolve(root, PROJECT_COVER_FILE)
    if (!candidate) {
      await rm(target, { force: true }).catch(() => undefined)
      return undefined
    }
    const fingerprint = await this.coverFingerprint(
      root,
      candidate.asset,
      candidate.posterTime,
    )
    if (!fingerprint) return existingCover
    if (
      existingCover?.mode === 'auto' &&
      existingCover.fingerprint === fingerprint &&
      (await readProjectCoverFile(root))
    ) {
      return existingCover
    }
    const privateDir = resolve(root, WORKSPACE_DIRECTORY)
    const temp = resolve(privateDir, `.cover-${randomUUID()}.tmp.jpg`)
    try {
      await this.ensureDirectory(root, WORKSPACE_DIRECTORY)
      let written = false
      if (candidate.asset.kind === 'video') {
        const ffmpeg = await this.resolveFfmpegPath()
        if (ffmpeg) {
          this.previewCache ??= import('./preview-media').then(
            ({ PreviewMediaCache }) => new PreviewMediaCache(this.mediaCache),
          )
          const prepared = await (
            await this.previewCache
          ).prepare(
            root,
            candidate.asset,
            ffmpeg,
            'poster',
            false,
            candidate.posterTime,
          )
          if (prepared.proxy) {
            await copyFile(prepared.path, temp)
            written = true
          }
        }
      } else if (candidate.asset.kind === 'image') {
        const source = this.assetPath(root, candidate.asset.path)
        const ffmpeg = await this.resolveFfmpegPath()
        if (ffmpeg) {
          try {
            await runMedia(
              ffmpeg,
              [
                '-nostdin',
                '-v',
                'error',
                '-threads',
                '2',
                ...streamInput(source),
                '-map',
                '0:V:0',
                '-map_metadata',
                '-1',
                '-vf',
                "scale=w='max(2,trunc(oh*dar/2)*2)':h='max(2,trunc(min(ih,min(360,360/dar))/2)*2)',setsar=1",
                '-frames:v',
                '1',
                '-q:v',
                '3',
                '-update',
                '1',
                temp,
              ],
              { timeoutMs: 10_000 },
            )
            const scaled = await lstat(temp).catch(() => null)
            if (scaled?.isFile() && scaled.size > 0) written = true
          } catch {
            written = false
          }
        }
        if (!written) {
          const info = await lstat(source).catch(() => null)
          if (info?.isFile() && info.size > 0 && info.size <= 4 * 1024 * 1024) {
            await copyFile(source, temp)
            written = true
          }
        }
      }
      if (!written) {
        await rm(target, { force: true }).catch(() => undefined)
        return undefined
      }
      const statTemp = await lstat(temp).catch(() => null)
      if (!statTemp?.isFile() || statTemp.size <= 0) {
        await rm(target, { force: true }).catch(() => undefined)
        return undefined
      }
      await rename(temp, target)
      return {
        mode: 'auto',
        file: PROJECT_COVER_FILE,
        assetId: candidate.asset.id,
        posterTime: Math.round(candidate.posterTime * 100) / 100,
        fingerprint,
      }
    } catch {
      return undefined
    } finally {
      await unlink(temp).catch(() => undefined)
    }
  }

  private isOfflineLinkedCover(
    project: VideoProject,
    cover: ProjectCoverMeta | undefined,
    missingAssetIds: ReadonlySet<string>,
  ): boolean {
    const assetId = cover?.assetId
    return Boolean(
      assetId &&
        missingAssetIds.has(assetId) &&
        project.assets.some(
          (asset) => asset.id === assetId && asset.kind === 'video' && asset.linkedSource,
        ),
    )
  }

  private async syncProjectManifest(
    root: string,
    project: VideoProject,
    options: {
      manifestFile: ProjectManifestFile
      touchOpenedAt?: boolean
      initialSettings?: ProjectBaseSettingsPatch
      settingsOverride?: ProjectBaseSettings
      motionIntensity?: MotionIntensity
    },
  ): Promise<ProjectManifest> {
    return withPersistenceLock(join(root, PROJECT_MANIFEST_FILE), async () => {
      const existingRaw = await readProjectManifest(root)
      const existing =
        existingRaw?.projectId === project.projectId ? existingRaw : null
      let settings: ProjectBaseSettings
      if (options.settingsOverride) {
        settings = options.settingsOverride
      } else if (existing) {
        const patch: ProjectBaseSettingsPatch = {
          ...(options.initialSettings ?? {}),
          ...(options.motionIntensity !== undefined
            ? { motionIntensity: options.motionIntensity }
            : {}),
        }
        settings =
          Object.keys(patch).length > 0
            ? mergeProjectSettings(existing.settings, patch)
            : existing.settings
      } else {
        settings = defaultProjectSettings({
          ...(options.initialSettings ?? {}),
          ...(options.motionIntensity !== undefined
            ? { motionIntensity: options.motionIntensity }
            : {}),
        })
      }
      const [stats, cover] = await Promise.all([
        this.computeProjectStats(root, project, options.manifestFile),
        this.syncProjectCover(root, project, existing?.cover),
      ])
      const nowIso = this.now().toISOString()
      const manifest: ProjectManifest = {
        schemaVersion: 1,
        projectId: project.projectId,
        name:
          project.name.trim().slice(0, 200) || basename(root) || '未命名剪辑',
        createdAt: existing?.createdAt ?? project.createdAt,
        updatedAt: project.updatedAt,
        lastOpenedAt: options.touchOpenedAt
          ? nowIso
          : (existing?.lastOpenedAt ?? project.updatedAt),
        settings,
        ...(cover ? { cover } : {}),
        stats,
      }
      await writeProjectManifest(root, manifest)
      return manifest
    })
  }

  private async isRegularFile(path: string): Promise<boolean> {
    try {
      const info = await lstat(path)
      return !info.isSymbolicLink() && info.isFile()
    } catch {
      return false
    }
  }

  private async exists(path: string): Promise<boolean> {
    try {
      await lstat(path)
      return true
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      error('剪辑工程清单无法读取。', 'project_invalid')
    }
  }
}
