import type {
  ProductionReviewOptions,
  ProductionStageResult,
} from './production/staging'
import type { SessionHandle as Agent } from '../harness/session-handle'
import type { ApprovalService } from '../harness/approval/service'
import type { AttachmentStore } from '../attachments/store'
import type { VideoProjectService } from './project-store'
import type { ImageGenerationService } from '../media/image-gen/service'
import type { SubscriptionImageProvider } from '../media/image-gen/types'
export interface EditingImageGenerator {
  service: Pick<ImageGenerationService, 'generate'>
  currentProvider(agent: Agent): SubscriptionImageProvider | undefined
}

export type VideoProjectToolEvent =
  | {
      event: 'video_project_changed'
      session_id: string
      revision: number
      selectedClipId?: string | null
      totalDuration: number
    }
  | {
      event: 'video_project_focus'
      useId?: string
      assetId?: string
      projectId?: string
      revision?: number
      end?: number
      motionSceneId?: string
      objectId?: string
      previewQuality?: import('./preview-quality').PreviewQuality
      runId?: string
      generation?: number
      cameraId?: string
      subtitleId?: string
      sceneId?: string
      panel?: 'subtitles' | 'params'
      auditionEnd?: number
      session_id: string
      clipId?: string
      time?: number
    }

export interface VideoProjectToolDeps {
  authorizeReview?: (
    ctx: import('./review/task-schema').Context,
    tool: import('../harness/tools/definition').ToolRunContext,
    kind?: 'asset',
  ) => Promise<
    | { model: string; codex?: boolean; current: () => Promise<boolean> }
    | undefined
  >
  agentExport?: {
    renderer?: Pick<
      import('./export').RenderVideoOptions,
      'brandOutroDirectory' | 'renderMotionFrame' | 'renderPipAssets'
    >
    getReviewServer?: () => Promise<import('./review/server').ReviewServer>
    reviewSiteDirectory?: string
  }
  requestAssessment?: ReturnType<
    typeof import('./production/reviewer').createReviewer
  >
  resourceLibrary?: import('../media/resource-library').GeneratedResourceLibrary
  resourceCandidates?: import('../media/resource-candidates').ResourceCandidates
  resourceScan?: Pick<
    import('../media/resource-library-scan').ResourceLibraryScan,
    'ensure' | 'collect' | 'placements'
  >
  videoGenerator?: Pick<
    import('../media-gen/video-gen-service').VideoGenService,
    'testInvoke' | 'getPublicConfig' | 'awaitResult'
  > & {
    resolveActiveProvider?: import('../media-gen/video-gen-service').VideoGenService['resolveActiveProvider']
  }
  mediaSuite?: import('../media-gen/media-suite-config').MediaSuiteConfigService
  seedAudio?: import('../media-gen/seed-audio-service').SeedAudioService
  voiceSuite?: import('../media-gen/voice-suite-service').VoiceSuiteService
  activeExternalMediaCalls?(sessionId: string): ReadonlySet<string>
  onMediaStage?(
    context: import('../harness/tools/definition').ToolRunContext,
    stage: 'generating' | 'registering' | 'placing',
  ): void
  commitGeneratedAsset?<T extends import('./types').VideoProjectResult>(
    sessionId: string,
    target: import('./generation-location').GenerationScope | undefined,
    write: (revision?: number) => Promise<T>,
  ): Promise<T>
  protectedStateRoot?: string
  withLiveProjectImport?<T>(
    sessionId: string,
    write: () => Promise<T>,
  ): Promise<T>
  narrativeQuestions?: Pick<
    import('../harness/questions/service').UserQuestionService,
    'ask'
  >
  generationDraft?(
    agent: Agent,
    expected?: import('./generation-location').GenerationScope,
  ): Promise<
    | {
        project: import('./types').VideoProject
        runId: string
        generation: number
      }
    | null
    | undefined
  >
  stageProduction?(
    agent: Agent,
    runId: string,
    generation: number,
    project: import('./types').VideoProject,
    signal: AbortSignal,
    review?: ProductionReviewOptions,
  ): Promise<ProductionStageResult>
  focusDraft?(agent: Agent): Promise<
    | {
        treatmentApproved?: boolean
        project: import('./types').VideoProject
        runId: string
        generation: number
      }
    | undefined
  >
  covers?: import('./cover-service').ProjectCoverService
  soundGenerator?: Pick<
    import('../media-gen/audio-gen-service').AudioGenService,
    'testSynthesize'
  >
  imageGenerator?: EditingImageGenerator
  service: Pick<
    VideoProjectService,
    | 'inspect'
    | 'mutate'
    | 'undo'
    | 'redo'
    | 'motionSettings'
    | 'previewQuality'
    | 'analysisStatus'
    | 'transcribe'
    | 'transcripts'
    | 'inspectFrames'
    | 'generateVoiceover'
  > & {
    resolveMotionAssets?: VideoProjectService['resolveMotionAssets']
    editingPermission?: VideoProjectService['editingPermission']
    addLibraryAsset?: VideoProjectService['addLibraryAsset']
    removeLibraryAsset?: VideoProjectService['removeLibraryAsset']
    inspectTimelineFrames?: VideoProjectService['inspectTimelineFrames']
    renderJobs?: VideoProjectService['renderJobs']
    commitEditDraft?: VideoProjectService['commitEditDraft']
    mutateBatch?: VideoProjectService['mutateBatch']
    importAssets?: VideoProjectService['importAssets']
    deriveNarrationTake?: VideoProjectService['deriveNarrationTake']
    reconnectLinkedVideos?: VideoProjectService['reconnectLinkedVideos']
    getProjectManifest?: VideoProjectService['getProjectManifest']
    updateProjectSettings?: VideoProjectService['updateProjectSettings']
    hasMotionConsent?: VideoProjectService['hasMotionConsent']
    treeDiff?: VideoProjectService['treeDiff']
  }
  approval: Pick<ApprovalService, 'request'>
  attachments: AttachmentStore
  visionRecipient(agent: Agent): { label: string; scope: string } | null
  emit(event: VideoProjectToolEvent): void
}
