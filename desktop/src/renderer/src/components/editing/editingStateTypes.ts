import type {
  CoreOperationArgs,
  CoreOperationKey,
  CoreOperationResult,
} from '@emperor/core/api'
import { type TimelineReferenceTarget } from '@emperor/core/editing'
import type { ProjectDeleteResult } from '../../../../shared/ipc-contract'
import type { ConfirmOptions } from '../ui/confirm'

export type EditingCore = <Key extends CoreOperationKey>(
  operation: Key,
  ...args: CoreOperationArgs<Key>
) => Promise<CoreOperationResult<Key>>

export interface WorkspaceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface EditingWorkspaceDependencies {
  core: EditingCore
  selectDirectory(options?: {
    title?: string
    createDirectory?: boolean
  }): Promise<string | null>
  selectMediaFiles(): Promise<string[]>
  deleteProject?(projectPath: string): Promise<ProjectDeleteResult>
  confirm(options: ConfirmOptions): Promise<boolean>
  storage?: WorkspaceStorage
  /** Refresh the renderer's session list after a workspace opens. */
  refreshSessions?: () => Promise<void>
}

export interface ProjectOrigin {
  sessionId: string
  projectId: string
  revision: number
  generation: number
}

export type InspectorTab = 'clip' | 'canvas' | 'speed' | 'audio' | 'subtitle'

export type ProjectView = 'live' | 'draft'

export type EditRunDraft = NonNullable<
  CoreOperationResult<'videoProject.editRunDraft'>
>

export type MotionWork = NonNullable<
  CoreOperationResult<'videoProject.motionWork'>
>

export type EffectTarget = Extract<
  TimelineReferenceTarget,
  { kind: 'camera' | 'annotation' }
>

export interface RecentVideoProject {
  projectPath: string
  name: string
  sessionId: string
  openedAt: string
  /** Unknown until inspected by Core or opened in this app. */
  assetCount?: number
  offlineSourceCount?: number
  clipCount?: number
  durationSeconds?: number
  sourceDurationSeconds?: number
  sizeBytes?: number
  width?: number
  height?: number
  coverUrl?: string
  missing?: boolean
}

export interface ImportJobState {
  phase:
    'copying' | 'finalizing' | 'probing' | 'transcribing' | 'done' | 'error'
  total: number
  completed: number
  currentFile: string
  copiedBytes: number
  totalBytes: number
  percent: number
  message: string
}
