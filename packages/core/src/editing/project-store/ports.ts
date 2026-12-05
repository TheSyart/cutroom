import type { EditRunService } from '../edit-run'
import type { GeneratedResourceLibrary } from '../../media/resource-library'
import type {
  ProjectBaseSettings,
  ProjectBaseSettingsPatch,
  ProjectCoverMeta,
  ProjectManifest,
  ProjectStatsSnapshot,
} from '../project-manifest'
import type { VideoAnalysisService } from '../analysis/service'
import type { MotionScene } from '../motion'
import type {
  VideoProjectResult,
  VideoProject,
  VideoAsset,
  VideoProjectCommitDraftInput,
  VideoProjectMutateInput,
} from '../types'
import type { MotionIntensity } from '../motion-intensity'
import type { ProjectManifestFile, WorkspaceMetadata } from './manifest-format'
import type { EditingMediaCache } from '../media-cache'
import type { PreviewMediaCache } from '../preview-media'
import type { MotionAuthoring } from '../motion-authoring'
import type { VideoProjectServiceOptions } from './contracts'
import type { HistoryEntry, HistorySnapshot } from './history-types'

/** Internal operations used across domains. Host-facing APIs stay on VideoProjectService. */
export interface ProjectStorePorts {
  readonly options: VideoProjectServiceOptions
  readonly now: () => Date
  files: {
    resolveDefaultProjectsRoot(): Promise<string>
    requireResourceLibrary(): GeneratedResourceLibrary
    rootForSession(sessionId: string): Promise<string>
    canonicalRoot(projectPath: string): Promise<string>
    findManifest(root: string): Promise<ProjectManifestFile | undefined>
    assetPath(root: string, projectRelativePath: string): string
    resolveAssetFile(root: string, asset: VideoAsset): Promise<string | null>
    assertAssetContained(
      root: string,
      projectRelativePath: string,
    ): Promise<boolean>
    ensureDirectory(root: string, relativePath: string): Promise<void>
    readWorkspaceMetadata(
      root: string,
      legacy?: boolean,
    ): Promise<WorkspaceMetadata | null>
    writeWorkspaceMetadata(
      root: string,
      metadata: WorkspaceMetadata,
    ): Promise<void>
    isRegularFile(path: string): Promise<boolean>
  }
  repository: {
    initialize(root: string, initialName?: string): Promise<VideoProject>
    missingAssetIds(project: VideoProject): string[] | undefined
    noteLayoutRecovery(root: string, reason?: string): void
    assertLayoutWritable(root: string): void
    readBoundProject(root: string, sessionId: string): Promise<VideoProject>
    persistMigration(root: string, project: VideoProject): Promise<VideoProject>
    readManifestJson(path: string): Promise<unknown>
    loadProject(
      root: string,
      manifest: ProjectManifestFile,
      manifestOnly?: boolean,
    ): Promise<{ project: VideoProject; migrated: boolean }>
    saveNext(
      root: string,
      current: VideoProject,
      next: VideoProject,
      mutation: NonNullable<VideoProjectCommitDraftInput['mutation']> & {
        generatedAssetId?: string
        removedLibraryAssetId?: string
      },
      signal?: AbortSignal,
      commitId?: string,
      prepareLinks?: (
        recordRollback: (rollback: () => Promise<void>) => void,
      ) => Promise<void>,
      restoreReferences?: boolean,
    ): Promise<VideoProject>
    manifestPath(project: VideoProject): string
    assertRevision(project: VideoProject, expectedRevision: number): void
    serialized<T>(root: string, action: () => Promise<T>): Promise<T>
  }
  manifests: {
    selectCoverCandidate(
      project: VideoProject,
      missingAssetIds: ReadonlySet<string>,
    ): { asset: VideoAsset; posterTime: number } | null
    coverFingerprint(
      root: string,
      asset: VideoAsset,
      posterTime: number,
    ): Promise<string | null>
    computeProjectStats(
      root: string,
      project: VideoProject,
      manifestFile: ProjectManifestFile,
    ): Promise<ProjectStatsSnapshot>
    isOfflineLinkedCover(
      project: VideoProject,
      cover: ProjectCoverMeta | undefined,
      missingAssetIds: ReadonlySet<string>,
    ): boolean
    syncProjectManifest(
      root: string,
      project: VideoProject,
      options: {
        manifestFile: ProjectManifestFile
        touchOpenedAt?: boolean
        initialSettings?: ProjectBaseSettingsPatch
        settingsOverride?: ProjectBaseSettings
        motionIntensity?: MotionIntensity
      },
    ): Promise<ProjectManifest>
  }
  workspace: {
    inspect(sessionId: string): Promise<VideoProjectResult>
  }
  history: {
    pushUndo(
      history: HistoryEntry,
      previous: HistorySnapshot,
      nextRevision: number,
    ): void
    forget(root: string): void
    history(root: string, project: VideoProject): HistoryEntry
    result(
      root: string,
      sessionId: string,
      project: VideoProject,
      selectedClipId?: string | null,
      selectedSubtitleId?: string | null,
      selectedMotionSceneId?: string | null,
      selectedCameraClipId?: string | null,
    ): VideoProjectResult
  }
  settings: {
    updateProjectSettings(input: {
      sessionId: string
      settings: ProjectBaseSettingsPatch
    }): Promise<ProjectManifest>
    applySettingsPatch(
      root: string,
      sessionId: string,
      project: VideoProject,
      patch: ProjectBaseSettingsPatch,
      expected?: ProjectBaseSettings,
    ): Promise<{ previous: ProjectBaseSettings; manifest: ProjectManifest }>
    rememberPermission(sessionId: string, managed: boolean): void
    editRunDraft(input: {
      sessionId: string
      runId?: string
    }): ReturnType<EditRunService['draftSnapshot']>
  }
  motion: {
    readonly motion: MotionAuthoring
    rememberMotionSetting(
      sessionId: string,
      intensity: MotionIntensity,
      explicitDisable?: boolean,
    ): void
    intensity(sessionId: string): MotionIntensity | undefined
    hasMotionConsent(sessionId: string): boolean
    resolveMotionAssets(
      sessionId: string,
      project: VideoProject,
      scene: MotionScene,
      signal?: AbortSignal,
    ): Promise<Record<string, string>>
  }
  playback: {
    readonly mediaCache: EditingMediaCache
    previews(): Promise<PreviewMediaCache>
    resolveFfmpegPath(): Promise<string | null>
    warmPlaybackProxies(root: string, assets: readonly VideoAsset[]): void
  }
  imported: {
    replaceVideoLink(
      root: string,
      asset: VideoAsset,
      source: string,
    ): Promise<() => Promise<void>>
    importSource(sourcePath: string): Promise<{
      canonicalPath: string
      extension: string
      kind: VideoAsset['kind']
      size: number
    }>
  }
  mutations: {
    mutate(
      input: VideoProjectMutateInput & {
        signal?: AbortSignal
        mutation?: VideoProjectCommitDraftInput['mutation']
        requireMotionEnabled?: boolean
      },
    ): Promise<VideoProjectResult>
    applyMutation(
      input: VideoProjectMutateInput & {
        signal?: AbortSignal
        mutation?: VideoProjectCommitDraftInput['mutation']
        requireMotionEnabled?: boolean
        allowMotion?: boolean
      },
      authoredMotion: boolean,
    ): Promise<VideoProjectResult>
  }
  analysis: {
    inspectFrames(input: {
      sessionId: string
      assetId: string
      times: number[]
      signal?: AbortSignal
      expected?: { projectId: string; revision: number; projectPath?: string }
    }): Promise<{
      asset: VideoAsset
      frames: Awaited<ReturnType<VideoAnalysisService['frames']>>
    }>
  }
}
