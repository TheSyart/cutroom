import { RenderJobs } from './production/render-jobs'
import { type ProjectBaseSettingsPatch } from './project-manifest'
import { EditingMediaCache } from './media-cache'
import { type PreviewQuality } from './preview-quality'
import type {
  AnalysisConfig,
  LocalHfMirror,
  LocalSpeechModelTier,
} from './analysis/config'
import { MotionAuthoring, type MotionContext } from './motion-authoring'
import type { MotionScene } from './motion'
import type { EditRunAction, EditRunMode } from './edit-run'
import {
  type VideoProject,
  type VideoProjectCommand,
  type VideoProjectCommitDraftInput,
  type VideoProjectMetadataInput,
  type VideoProjectOpenInput,
  type VideoProjectResult,
  type VideoProjectRelinkInput,
  type VideoProjectRemoveMissingAssetInput,
  type VideoProjectRevisionInput,
} from './types'
import {
  type VideoProjectCreateInput,
  type VideoProjectRenameInput,
  type VideoProjectServiceOptions,
} from './project-store/contracts'

import type { ProjectSettings } from './project-store/settings'
import type { ProjectMotion } from './project-store/motion'
import type { ProjectPlayback } from './project-store/media-playback'
import type { ProjectAssetImports } from './project-store/media-import'
import type { ProjectAssetRelinking } from './project-store/media-relink'
import type { ProjectResources } from './project-store/media-resources'
import type { ProjectMutations } from './project-store/mutations'
import type { ProjectAnalysis } from './project-store/media-analysis'
import type { ProjectQueries } from './project-store/queries'

import { ProjectStoreServices } from './project-store/services'

export { VIDEO_PROJECT_MANIFEST_FILES } from './project-store/manifest-format'

export type {
  VideoProjectSummary,
  VideoProjectCreateInput,
  VideoProjectRenameInput,
  VideoProjectImportProgress,
  VideoProjectServiceOptions,
} from './project-store/contracts'

export class VideoProjectService {
  readonly renderJobs = new RenderJobs()
  private readonly services: ProjectStoreServices
  readonly motion: MotionAuthoring
  readonly mediaCache: EditingMediaCache
  constructor(options: VideoProjectServiceOptions) {
    this.services = new ProjectStoreServices(options, (ctx) =>
      this.motionTarget(ctx),
    )
    this.motion = this.services.motion.motion
    this.mediaCache = this.services.playback.mediaCache
  }
  resolveDefaultProjectsRoot() {
    return this.services.files.resolveDefaultProjectsRoot()
  }

  /** Read-only discovery of projects sitting inside the default projects workspace (1 level deep). */
  discoverDefaultWorkspaceProjects(limit = 100) {
    return this.services.queries.discoverDefaultWorkspaceProjects(limit)
  }

  /** Read current or legacy timelines without opening a session or migrating files. */
  readForResourceScan(
    ...args: Parameters<ProjectQueries['readForResourceScan']>
  ) {
    return this.services.queries.readForResourceScan(...args)
  }

  /** Read-only summaries for home project cards (never mutates, migrates, or creates sessions). */
  listSummaries(...args: Parameters<ProjectQueries['listSummaries']>) {
    return this.services.queries.listSummaries(...args)
  }

  /** Allocate a fresh project folder inside the default workspace (or parentDir) and initialize all base files. */
  create(input?: VideoProjectCreateInput) {
    return this.services.workspace.create(input)
  }

  /** Rename a project without moving its directory on disk. */
  rename(input: VideoProjectRenameInput) {
    return this.services.workspace.rename(input)
  }

  getProjectManifest(sessionId: string) {
    return this.services.settings.getProjectManifest(sessionId)
  }

  updateProjectSettings(
    input: {
      sessionId: string
      settings: ProjectBaseSettingsPatch
    },
    onChange?: (changed: boolean) => void,
  ) {
    return this.services.settings.updateProjectSettings(input, onChange)
  }

  open(input: VideoProjectOpenInput) {
    return this.services.workspace
      .open(input)
      .then((s) => this.observeAccepted(s))
  }

  /** Read the bound project without writing metadata or touching history. */
  inspect(sessionId: string) {
    return this.services.workspace.inspect(sessionId)
  }

  addLibraryAsset(...args: Parameters<ProjectResources['addLibraryAsset']>) {
    return this.services.resources.addLibraryAsset(...args)
  }

  removeLibraryAsset(
    input: VideoProjectRevisionInput & {
      assetId: string
      source?: 'agent-edit' | 'user-ui'
    },
  ) {
    return this.services.resources.removeLibraryAsset(input)
  }

  motionEnabled(sessionId: string) {
    return this.services.motion.motionEnabled(sessionId)
  }

  hasMotionConsent(sessionId: string) {
    return this.services.motion.hasMotionConsent(sessionId)
  }

  grantMotionConsent(sessionId: string, options?: { persistent?: boolean }) {
    return this.services.motion.grantMotionConsent(sessionId, options)
  }

  captureReuse(project: VideoProject) {
    const root = this.services.options.resourceLibrary?.reuseRoot
    if (root)
      void import('./reuse/jobs')
        .then((m) => m.capture(root, project))
        .catch(() => {})
  }

  resolveMotionAssets(
    sessionId: string,
    project: VideoProject,
    scene: MotionScene,
    signal?: AbortSignal,
  ) {
    return this.services.motion.resolveMotionAssets(
      sessionId,
      project,
      scene,
      signal,
    )
  }

  inspectMotionFilm(...args: Parameters<ProjectMotion['inspectMotionFilm']>) {
    return this.services.motion.inspectMotionFilm(...args)
  }

  motionSettings(...args: Parameters<ProjectMotion['motionSettings']>) {
    return this.services.motion.motionSettings(...args)
  }

  setMotionEnabled(...args: Parameters<ProjectMotion['setMotionEnabled']>) {
    return this.services.motion.setMotionEnabled(...args)
  }

  leaveMotionWorkspace(
    ...args: Parameters<ProjectMotion['leaveMotionWorkspace']>
  ) {
    return this.services.motion.leaveMotionWorkspace(...args)
  }

  motionWork(...args: Parameters<ProjectMotion['motionWork']>) {
    return this.services.motion.motionWork(...args)
  }

  motionTarget(ctx: MotionContext, readOnly = false) {
    return this.services.motion.motionTarget(ctx, readOnly)
  }

  applyMotionCanvas(
    ctx: MotionContext,
    expectedRevision: number,
    command: Extract<VideoProjectCommand, { type: 'updateCanvas' }>,
  ) {
    return this.services.motion.applyMotionCanvas(
      ctx,
      expectedRevision,
      command,
    )
  }

  editScene3d(...args: Parameters<ProjectMotion['editScene3d']>) {
    return this.services.motion.editScene3d(...args)
  }

  setMotionPart(...args: Parameters<ProjectMotion['setMotionPart']>) {
    return this.services.motion.setMotionPart(...args)
  }

  previewQuality(input: { sessionId: string; quality?: PreviewQuality }) {
    return this.services.playback.previewQuality(input)
  }

  previewMedia(...args: Parameters<ProjectPlayback['previewMedia']>) {
    return this.services.playback.previewMedia(...args)
  }

  linkedVideoMediaUrl(sessionId: string, path: string) {
    return this.services.playback.linkedVideoMediaUrl(sessionId, path)
  }

  pictureBoundaryPreview(
    ...args: Parameters<ProjectPlayback['pictureBoundaryPreview']>
  ) {
    return this.services.playback.pictureBoundaryPreview(...args)
  }

  masterAudio(input: { sessionId: string; runId?: string }) {
    return this.services.playback.masterAudio(input)
  }

  cacheMediaUrl(input: { sessionId: string; handle: string }) {
    return this.services.playback.cacheMediaUrl(input)
  }

  isManaged(sessionId: string) {
    return this.services.settings.isManaged(sessionId)
  }

  editingPermission(input: { sessionId: string; mode?: 'full' | 'managed' }) {
    return this.services.settings.editingPermission(input)
  }

  startEditRun(
    input: {
      sessionId: string
      brief: string
      mode?: EditRunMode
    },
    fromConversation = false,
  ) {
    return this.services.settings.startEditRun(input, fromConversation)
  }

  editRunStatus(input: { sessionId: string }) {
    return this.services.settings.editRunStatus(input)
  }

  editDraftSound(...args: Parameters<ProjectSettings['editDraftSound']>) {
    return this.services.settings.editDraftSound(...args)
  }

  editRunDraft(input: { sessionId: string; runId?: string }) {
    return this.services.settings.editRunDraft(input)
  }

  editRunAction(input: {
    sessionId: string
    action: EditRunAction
    runId?: string
    expectedRevision?: number
  }) {
    return this.services.settings.editRunAction(input)
  }

  setGeneratedProjectCover(input: {
    sessionId: string
    projectId: string
    assetId: string
  }) {
    return this.services.resources.setGeneratedProjectCover(input)
  }

  imageGenerationStaging(
    sessionId: string,
    expected: { projectPath: string; projectId: string },
  ) {
    return this.services.resources.imageGenerationStaging(sessionId, expected)
  }

  imageReference(
    snapshot: VideoProjectResult,
    ref: { assetId: string; time?: number },
    signal?: AbortSignal,
  ) {
    return this.services.resources.imageReference(snapshot, ref, signal)
  }

  deriveNarrationTake(
    ...args: Parameters<ProjectAssetImports['deriveNarrationTake']>
  ) {
    return this.services.imported.deriveNarrationTake(...args)
  }

  importAssets(...args: Parameters<ProjectAssetImports['importAssets']>) {
    return this.services.imported.importAssets(...args)
  }

  reconnectLinkedVideos(
    ...args: Parameters<ProjectAssetRelinking['reconnectLinkedVideos']>
  ) {
    return this.services.relink.reconnectLinkedVideos(...args)
  }

  relinkAsset(input: VideoProjectRelinkInput) {
    return this.services.relink.relinkAsset(input)
  }

  removeMissingAsset(input: VideoProjectRemoveMissingAssetInput) {
    return this.services.relink.removeMissingAsset(input)
  }

  updateAssetMetadata(input: VideoProjectMetadataInput) {
    return this.services.relink.updateAssetMetadata(input)
  }

  mutate(...args: Parameters<ProjectMutations['mutate']>) {
    return this.services.mutations
      .mutate(...args)
      .then((s) => this.observeAccepted(s))
  }

  mutateBatch(...args: Parameters<ProjectMutations['mutateBatch']>) {
    return this.services.mutations
      .mutateBatch(...args)
      .then((s) => this.observeAccepted(s))
  }

  private observeAccepted<S extends import('./types').VideoProjectResult>(
    s: S,
  ) {
    if (!s.readOnlyReason) this.services.options.onReuseSnapshot?.(s)
    return s
  }

  /** Commit a completed draft as a single compare-and-swap and undo step. */
  commitEditDraft(input: VideoProjectCommitDraftInput) {
    return this.services.mutations
      .commitEditDraft(input)
      .then((s) => this.observeAccepted(s))
  }

  undo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ) {
    return this.services.history
      .undo(input)
      .then((s) => this.observeAccepted(s))
  }

  redo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ) {
    return this.services.history
      .redo(input)
      .then((s) => this.observeAccepted(s))
  }

  analysisStatus() {
    return this.services.analysis.analysisStatus()
  }

  getAnalysisConfig() {
    return this.services.analysis.getAnalysisConfig()
  }

  setAnalysisConfig(input: AnalysisConfig) {
    return this.services.analysis.setAnalysisConfig(input)
  }

  speechHardwareAdvice(force = false) {
    return this.services.analysis.speechHardwareAdvice(force)
  }

  installLocalSpeech(input?: {
    tier?: LocalSpeechModelTier
    mirror?: LocalHfMirror
    components?: ('runtime' | 'asr' | 'tts')[]
  }) {
    return this.services.analysis.installLocalSpeech(input)
  }

  cancelLocalSpeechInstall() {
    return this.services.analysis.cancelLocalSpeechInstall()
  }

  previewTts(input: {
    text: string
    voice?: string
    language?: 'auto' | 'zh' | 'en'
    instruct?: string
  }) {
    return this.services.analysis.previewTts(input)
  }

  generateVoiceover(...args: Parameters<ProjectAnalysis['generateVoiceover']>) {
    return this.services.analysis.generateVoiceover(...args)
  }

  transcribe(...args: Parameters<ProjectAnalysis['transcribe']>) {
    return this.services.analysis.transcribe(...args)
  }

  waveform(input: { sessionId: string; assetId: string }) {
    return this.services.analysis.waveform(input)
  }

  transcript(input: { sessionId: string; assetId: string }) {
    return this.services.analysis.transcript(input)
  }

  transcripts(snapshot: VideoProjectResult, assetIds: readonly string[]) {
    return this.services.analysis.transcripts(snapshot, assetIds)
  }

  inspectFrames(...args: Parameters<ProjectAnalysis['inspectFrames']>) {
    return this.services.analysis.inspectFrames(...args)
  }

  inspectTimelineFrames(
    ...args: Parameters<ProjectAnalysis['inspectTimelineFrames']>
  ) {
    return this.services.analysis.inspectTimelineFrames(...args)
  }

  /** Compare the most recent undo snapshot against the current live Film Structure Tree. */
  treeDiff(input: { sessionId: string }) {
    return this.services.history.treeDiff(input)
  }

  /** Generate or fetch a cached 1fps contact-sheet JPEG strip for hover-to-scrub on a scene card. */
  sceneFilmstrip(...args: Parameters<ProjectQueries['sceneFilmstrip']>) {
    return this.services.queries.sceneFilmstrip(...args)
  }

  /** Resolve the actual timeline rather than trusting the recent-project card. */
  inspectDeletionTarget(root: string) {
    return this.services.workspace.inspectDeletionTarget(root)
  }

  /** Run the desktop's final checks and deletion inside the timeline write lock. */
  withProjectDeletionLock<T>(root: string, action: () => Promise<T>) {
    return this.services.repository.withProjectDeletionLock(root, action)
  }
}
