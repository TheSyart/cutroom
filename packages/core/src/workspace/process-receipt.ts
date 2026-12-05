import type { ContainmentReceipt } from '../sandbox/policy'
import type { StableProcessStartIdentity } from '../util/stable-process-identity'

export type ProcessOwnerKind =
  | 'app'
  | 'session'
  | 'task'
  | 'hook'
  | 'mcp'
  | 'terminal'
  | 'lsp'
  | 'environment'

export interface ProcessOwner {
  kind: ProcessOwnerKind
  id: string
  sessionId: string | null
}

export interface ProcessLease {
  id: string
  revision: number
  acquiredAt: string
}

export type OwnedProcessReceiptStatus =
  | 'starting'
  | 'running'
  | 'completed'
  | 'spawn_error'
  | 'timeout'
  | 'output_limit'
  | 'cancelled'
  | 'interrupted'
  | 'orphan_reaped'
  | 'orphan_unverified'
  /** The containment refused the start (SEC-08); nothing was spawned. */
  | 'refused'

/** One managed install's plan, digested (never the raw ids). */
interface ManagedInstallAuthorizationReceipt {
  kind: 'managed_environment_install'
  source: 'managed_environment_install'
  planIdDigest: string
  recipeDigest: string
  toolId: string
  toolVersion: string
  operationFingerprintDigest: string
  authorizationIdDigest: string
}

export interface OwnedProcessReceipt {
  schemaVersion: 1
  id: string
  owner: ProcessOwner
  lease: ProcessLease
  commandDigest: string
  cwdCapability: {
    access: 'execute'
    cwdDigest: string
    workspaceRootDigest: string
    withinWorkspace: boolean
  }
  containment: ContainmentReceipt
  executionBoundary?: {
    kind: 'sandbox' | 'host'
    authorization:
      | {
          kind: 'run_command'
          source: 'permission_rule' | 'user_approved_once' | 'full_access'
          permissionMode: 'ask_before_edit' | 'smart_auto' | 'full_access'
          rule: string
          operationFingerprintDigest: string
          authorizationIdDigest: string | null
        }
      | ManagedInstallAuthorizationReceipt
      | null
  }
  outputQuota: {
    maxBytes: number
    strategy: 'terminate' | 'truncate_tail'
    scope: 'combined' | 'per_stream'
    observedBytes: number
    capturedBytes: number
    exceeded: boolean
  }
  status: OwnedProcessReceiptStatus
  pid: number | null
  bootMarker: string | null
  processStartIdentity: StableProcessStartIdentity | null
  startedAt: string
  finishedAt: string | null
  exitCode: number | null
  signal: NodeJS.Signals | string | null
  terminalReason: string | null
}
