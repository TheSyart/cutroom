import type { Agent } from '../harness/agent/agent'
import type { ApprovalService } from '../harness/approval/service'
import type { AttachmentStore } from '../attachments/store'
import type { VideoProjectService } from './project-store'
import type { ImageGenerationService } from '../media/image-gen/service'
import type { SubscriptionImageProvider } from '../media/image-gen/types'
export interface EditingImageGenerator {
  service: Pick<ImageGenerationService, 'generate'>
  currentProvider(agent: Agent): SubscriptionImageProvider | undefined
  onImported?(sessionId: string, assetId: string): Promise<void>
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
  protectedStateRoot?: string
  withLiveProjectImport?<T>(sessionId: string, write: () => Promise<T>): Promise<T>
  narrativeQuestions?: Pick<import('../harness/questions/service').UserQuestionService, 'ask'>
  focusDraft?(agent: Agent): Promise<{project: import('./types').VideoProject; runId: string; generation: number} | undefined>
  covers?: import('./cover-service').ProjectCoverService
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
    mutateBatch?: VideoProjectService['mutateBatch']
    importAssets?: VideoProjectService['importAssets']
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
