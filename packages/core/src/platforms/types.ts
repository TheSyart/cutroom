/**
 * A local open-platform integration. Cutroom manages authorization and
 * capability discovery here, but the platform's own account data stays with
 * its official CLI. Publishing is optional: a read-only platform must report
 * that boundary instead of pretending an upload succeeded.
 */
export type PlatformId = string

export type PlatformCapability = 'read' | 'publish'

export type PlatformState =
  | 'missing'
  | 'incompatible'
  | 'signedOut'
  | 'pending'
  | 'connected'
  | 'expired'
  | 'denied'
  | 'cancelled'

export interface PlatformCapabilities {
  read: boolean
  publish: boolean
}

export interface PlatformStatus {
  id: PlatformId
  name: string
  state: PlatformState
  installed: boolean
  currentVersion: string | null
  latestVersion: string | null
  updateAvailable: boolean
  checkError: string | null
  capabilities: PlatformCapabilities
  path?: string
  managed?: boolean
  installGuide?: string
  /** The registry can install or update this platform's local CLI. */
  installable?: boolean
  /** The registry can start a local authorization flow for this platform. */
  login?: boolean
}

export interface PlatformPublishInput {
  /** Absolute local video path produced by the generic video_export tool. */
  videoPath: string
  title: string
  description?: string
  topics?: string[]
  coverPath?: string
}

export interface PlatformPublishReceipt {
  platform: PlatformId
  published: boolean
  /** True when the platform has no publishing command at this version. */
  unavailable?: boolean
  code?: string
  message?: string
  /** Platform-side id when a real adapter completed a publish. */
  postId?: string
}

export interface PlatformOperationOptions {
  signal?: AbortSignal
}

export interface PlatformLogin {
  state: 'pending' | 'connected' | 'expired' | 'denied' | 'cancelled'
  loginId?: string
  expiresAt?: number
  nextPollAt?: number
  qrImage?: string
}

export interface PlatformInstallState {
  status:
    | 'idle'
    | 'resolving'
    | 'downloading'
    | 'verifying'
    | 'extracting'
    | 'validating'
    | 'installing'
    | 'done'
    | 'failed'
  percent: number
  message: string
  error?: string
  version?: string
}

export interface PlatformInstallResult {
  install: PlatformInstallState
  status?: PlatformStatus
}

export interface PlatformIntegration {
  readonly id: PlatformId
  readonly name: string
  readonly capabilities: PlatformCapabilities
  status(options?: PlatformOperationOptions): Promise<PlatformStatus>
  publish?(
    input: PlatformPublishInput,
    options?: PlatformOperationOptions,
  ): Promise<PlatformPublishReceipt>
  beginLogin?(
    input: { loginId: string },
    options?: PlatformOperationOptions,
  ): Promise<PlatformLogin>
  completeLogin?(
    input: { loginId: string },
    options?: PlatformOperationOptions,
  ): Promise<PlatformLogin>
  cancelLogin?(
    input: { loginId: string },
    options?: PlatformOperationOptions,
  ): Promise<PlatformLogin>
  logout?(options?: PlatformOperationOptions): Promise<PlatformStatus>
  installOrUpdate?(): Promise<PlatformInstallResult>
  installStatus?(): PlatformInstallState
}
