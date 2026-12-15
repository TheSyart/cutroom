import type { GeneratedResourceLibrary } from '../../media/resource-library'
import {
  type ProjectBaseSettings,
  type ProjectBaseSettingsPatch,
} from '../project-manifest'
import type { LocalSpeechSetupProgress } from '../analysis/local-speech-runtime'
import type {
  AnalysisProgress,
  VideoAnalysisService,
} from '../analysis/service'
import {
  type MotionFrameValidationResult,
  type MotionInspectionResult,
  type MotionInspectionCaption,
  type MotionWork,
} from '../motion-authoring'
import type { MotionCanvasSize, MotionScene } from '../motion'
import type { EditRunService } from '../edit-run'
import { type VideoProjectResult, type VideoProjectSession } from '../types'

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
  resourceLibrary?: GeneratedResourceLibrary
  grantPreview?(input: {
    sessionId: string
    file: string
    source: string
    identity?: string
  }): string
  analysis?: VideoAnalysisService
  editRuns?(): Promise<EditRunService>
  renderMotionFrame?: import('../motion-export').RenderMotionFrame
  renderPipAssets?: import('../motion-export').RenderPipAssets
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
      probes?: import('../motion-inspection').MotionBeatProbe[]
      captions?: (MotionInspectionCaption | null)[]
      readingCaptions?: Record<number, MotionInspectionCaption>
      assets?: Record<string, string>
      includeMobileCheck?: boolean
      signal?: AbortSignal
    },
  ): Promise<MotionInspectionResult>
  currentTurn?(sessionId: string): number | undefined
  onMotionWork?(sessionId: string, work: MotionWork): void
  onReuseSnapshot?(snapshot: VideoProjectResult): void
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
