import type {
  CoreIpcErrorEnvelope,
  CoreOperationArgs,
  CoreOperationKey,
  CoreOperationResult,
} from '@emperor/core/api'
import type {
  AppMenuCommand,
  DictationEvent,
  DictationPrivacyPane,
  DictationStartRequest,
  DictationStartResult,
  DictationStatus,
  FileDialogFilter,
  OpenPathTarget,
  ProjectDeleteResult,
  RemoteImageResult,
  SelectDirectoryOptions,
  SessionEventBatch,
  VideoExportOwner,
  VideoExportProgress,
  VideoExportRequest,
  VideoExportResponse,
} from './ipc-contract'

export type SkillFolderScope = 'user' | 'project'

export interface MotionPreviewOptions {
  canvas?: { width: number; height: number }
  layerFilter?: 'all' | 'under-pip' | 'over-pip'
  previewScope?: { objectId: string; partId?: string }
  draft?: boolean
  cacheScope?: string
  validatedWorkId?: string
  refresh?: boolean
  prefetch?: boolean
  sessionId?: string
}

export interface DesktopBridge {
  welcomeLocale?: 'zh' | 'en'
  appVersion: () => Promise<string>
  platform: string
  sandboxed: boolean
  dictationStatus: () => Promise<DictationStatus>
  dictationStart: (
    request?: DictationStartRequest,
  ) => Promise<DictationStartResult>
  dictationStop: (session: string) => Promise<{ ok: boolean }>
  dictationCancel: (session: string) => Promise<{ ok: boolean }>
  dictationOpenPrivacy: (
    pane: DictationPrivacyPane,
  ) => Promise<{ opened: boolean }>
  onDictationEvent: (listener: (event: DictationEvent) => void) => () => void
  selectDirectory: (options?: SelectDirectoryOptions) => Promise<string | null>
  deleteProject: (projectPath: string) => Promise<ProjectDeleteResult>
  renderMotionFrame: (
    scene: unknown,
    frame: number,
    width: number,
    options?: MotionPreviewOptions,
  ) => Promise<string | CoreIpcErrorEnvelope>
  listMotionPorts?: () => Promise<
    Record<string, { frames: number; audio: string | null }>
  >
  motionPort?: (
    id: string,
    frame: number | 'audio' | 'poster',
  ) => Promise<string | Uint8Array>
  saveDrawSource: (id: string) => Promise<boolean>
  exportVideo: (request: VideoExportRequest) => Promise<VideoExportResponse>
  cancelVideoExport: (owner: VideoExportOwner) => Promise<void>
  revealVideoExport: (
    owner: VideoExportOwner,
  ) => Promise<{ ok?: boolean; error?: string } | void>
  onVideoExportProgress: (
    listener: (progress: VideoExportProgress) => void,
  ) => () => void
  openPath: (
    target: OpenPathTarget,
  ) => Promise<{ ok?: boolean; error?: string } | void>
  revealReference: (input: {
    sessionId: string
    referenceId: string
  }) => Promise<{ ok?: boolean; error?: string } | void>
  openWorkspaceMedia: (
    url: string,
  ) => Promise<{ ok?: boolean; error?: string } | void>
  revealWorkspaceMedia: (
    url: string,
  ) => Promise<{ ok?: boolean; error?: string } | void>
  openExternal: (
    url: string,
  ) => Promise<{ ok?: boolean; error?: string } | void>
  openLink: (
    url: string,
  ) => Promise<{ ok?: boolean; opened?: 'system' | 'refused' }>
  loadRemoteImage: (url: string) => Promise<RemoteImageResult>
  openSkillsFolder: (input: {
    scope: SkillFolderScope
    sessionId?: string | null
  }) => Promise<{
    ok?: boolean
    error?: string
    code?: string
    path?: string
  } | void>
  selectFile: (input?: {
    title?: string
    filters?: FileDialogFilter[]
    multiple?: boolean
  }) => Promise<string | string[] | null>
  invokeCore: <Key extends CoreOperationKey>(
    operationKey: Key,
    ...args: CoreOperationArgs<Key>
  ) => Promise<CoreOperationResult<Key> | CoreIpcErrorEnvelope>
  /** The session on screen; every core call carries it (KRN-01). */
  setViewingSession: (sessionId: string | null) => void
  onCoreEvent: (listener: (event: unknown) => void) => () => void
  onSessionEvents: (listener: (batch: SessionEventBatch) => void) => () => void
  /** App menu items that act in the window (偏好设置… → 设置). */
  onMenuCommand: (listener: (command: AppMenuCommand) => void) => () => void
  captureMonitorFrame: () => Promise<Uint8Array>
  getWindowFullscreen: () => Promise<boolean>
  setWindowFullscreen: (fullscreen: boolean) => Promise<boolean>
  onWindowFullscreenChange: (
    listener: (fullscreen: boolean) => void,
  ) => () => void
}
