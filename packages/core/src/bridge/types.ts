/**
 * Contracts for Official CLI Unified Control Surface (`claude_code`,
 * `antigravity_cli`, `codex_cli`) and `cutroom-mcp` host.
 *
 * Strictly isolated from `LlmClient` / `PiAiAdapter` and never stores or reads
 * external CLI account secrets or OAuth tokens.
 */
import type { CliModelSelection, ContentBlock } from '../types/messages'
import type { CliBridgeProviderId } from '../config/model-config'
import type {
  AttachmentDeliveryItem,
  ResolvedCliAttachment,
} from './attachment-delivery'

export type CliBridgeId = CliBridgeProviderId

export type CliAccountState =
  'unknown' | 'not_installed' | 'signed_out' | 'signed_in'

export type CliBridgeProtocol = 'acp' | 'app-server' | 'stream-json'

export type CliBridgePermissionDecision = 'allow' | 'allow_session' | 'deny'

export interface CliBridgePermissionRequest {
  requestId: string
  toolName: string
  summary: string
  raw?: unknown
}

export interface CliBridgeModel {
  /** Native CLI model slug ('' = CLI default). */
  slug: string
  name: string
  resolvedModel?: string
  description: string
  efforts: string[]
  defaultEffort: string | null
}

export interface ExternalCliMcpState {
  connected: boolean
  outdated: boolean
  configPath: string
}

export interface CliBridgeQuotaPool {
  id: string
  label: string
  shortLabel: string
  weeklyUsedPercent: number | null
  weeklyResetsAt: number | null
  fiveHourUsedPercent: number | null
  fiveHourResetsAt: number | null
  limited: boolean
}

export interface CliBridgeQuota {
  mode: 'exact' | 'passive' | 'managed'
  planLabel: string | null
  windowLabel: string | null
  usedPercent: number | null
  resetsAt: number | null
  limited: boolean
  creditsBalance: string | null
  sourceTag: string
  usageUrl: string
  pools?: CliBridgeQuotaPool[] | null
  localStats: {
    turnsToday: number
    imagesToday: number
    sessionTokens?: number
  }
  updatedAt: string | null
}

export interface CliBridgeStatus {
  id: CliBridgeId
  title: string
  executable: string
  executablePath: string | null
  protocol: CliBridgeProtocol
  version: string | null
  installed: boolean
  accountState: CliAccountState
  accountLabel: string | null
  supportsNativeImageGen: boolean
  models: CliBridgeModel[]
  /** Options advertised by the most recently used live ACP session. */
  sessionModels?: {
    models: CliBridgeModel[]
    currentModelId: string | null
    currentEffort: string | null
  }
  externalMcp: ExternalCliMcpState
  quota?: CliBridgeQuota | null
  error: string | null
}

export type CliBridgeStreamEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'thinking_delta'; text: string }
  | { type: 'tool_start'; callId?: string; name: string; detail?: string }
  | {
      type: 'tool_end'
      callId?: string
      name: string
      isError?: boolean
      summary?: string
    }
  | {
      type: 'permission_request'
      requestId: string
      toolName: string
      summary: string
      raw?: unknown
    }
  | { type: 'image_generated'; savedPath: string; revisedPrompt?: string }
  | { type: 'conversation_id'; id: string }
  | {
      type: 'turn_accepted'
      nativeSessionId?: string
      nativeTurnId?: string
      resumeOutcome?: CliBridgeResumeOutcome
      verifiedInstanceKey?: string | null
    }
  | {
      type: 'turn_terminal'
      nativeSessionId?: string
      nativeTurnId?: string
      providerTurnStatus: CliBridgeProviderTurnStatus
      resumeOutcome?: CliBridgeResumeOutcome
      verifiedInstanceKey?: string | null
    }
  | { type: 'done'; reply: string }
  | {
      type: 'usage'
      inputTokens: number
      outputTokens: number
      cacheReadTokens?: number
      cacheWriteTokens?: number
    }
  | { type: 'error'; message: string }

export type CliBridgeResumeOutcomeKind =
  'native_resumed' | 'new_session' | 'handoff_fallback' | 'uncertain'

export type CliBridgeResumeReason =
  | 'native_missing'
  | 'native_unsupported'
  | 'user_new_context'
  | 'timeout'
  | 'disconnected'
  | 'unauthenticated'
  | 'ambiguous_delivery'
  | 'model_switch_unsupported'
  | 'instance_unverified'

export interface CliBridgeResumeOutcome {
  outcome: CliBridgeResumeOutcomeKind
  reason?: CliBridgeResumeReason
}

export type CliBridgeProviderAcceptance = 'accepted' | 'rejected' | 'uncertain'

export type CliBridgeProviderTurnStatus = 'completed' | 'interrupted' | 'failed'

export interface CliProviderInstanceIdentity {
  /** Stable opaque key hashed from executable/profile/verified account; null if identity cannot be verified. */
  instanceKey: string | null
  /** Whether account/profile ownership could be verified for native resume reuse. */
  verified: boolean
  /** Optional sanitized account label (never raw tokens/secrets). */
  accountLabel?: string | null
  /** Optional normalized profile/config directory. */
  profileScope?: string | null
  /** Optional actual executable path used during identity resolution. */
  executablePath?: string | null
  /** Optional machine-readable reason when `verified` is false. */
  reason?: string
}

export interface CliBridgeTurnInput {
  sessionId: string
  workspaceDir: string
  mcpLauncherPath: string
  skillsSourceDir?: string
  modelSlug: string
  reasoningEffort: string | null
  prompt: string
  /** Optional full handoff prompt used when native resume definitively falls back to a fresh session. */
  fallbackPrompt?: string
  /** Shared validated user content blocks persisted in SessionLog (`user/message`). */
  userBlocks?: ContentBlock[]
  /** Dereferenced Cutroom attachments authorized for this project/session/turn. */
  attachments?: ResolvedCliAttachment[]
  conversationId?: string | null
  /**
   * Optional coordinator callback invoked by adapters that verify account/profile
   * identity on the actual executing connection before attempting native resume.
   * Returns the previously bound native session id for that exact verified
   * `providerInstanceKey` (and current project/workspace), or `null` if none.
   */
  resolveNativeSessionForInstance?: (
    providerInstanceKey: string,
  ) => string | null
  /**
   * Optional callback invoked once the adapter knows whether this turn will
   * resume a verified native session (`'resumed'`) or start a fresh one (`'fresh'`).
   * Lets the coordinator supply the exact incremental delta prompt (or zero-history
   * prompt on clean native resume) and persist `handoff-delivery: pending` before send.
   */
  resolveTurnPrompt?: (mode: 'resumed' | 'fresh') => string
  /** Whether the session log already holds at least one durable binding for this driver/project/workspace. */
  hasDurableBindingCandidate?: boolean
  /** Optional home directory override used to derive the CLI profile directory. */
  homeDir?: string
  signal: AbortSignal
  onEvent: (event: CliBridgeStreamEvent) => void
  onPermissionRequest?: (
    request: CliBridgePermissionRequest,
  ) => Promise<CliBridgePermissionDecision>
}

export function cliModelSelection(slug?: string | null): CliModelSelection {
  return { selected: slug || null, sent: null, confirmed: null, source: null }
}

export interface CliBridgeTurnOutcome {
  modelSelection?: CliModelSelection
  reply: string
  conversationId: string | null
  aborted: boolean
  error?: string
  resumeOutcome?: CliBridgeResumeOutcome
  providerAcceptance?: CliBridgeProviderAcceptance
  /** Provider-reported terminal turn status when a `turn/completed` notification arrived (kept separate from user Stop). */
  providerTurnStatus?: CliBridgeProviderTurnStatus
  /** Verified providerInstanceKey observed on the actual executing connection (null if unverified). */
  verifiedInstanceKey?: string | null
  /** Actual CLI executable path used for this turn (for diagnostics/evidence). */
  executablePath?: string | null
  /** Actual app-server / CLI reported user agent or version string, when available. */
  reportedVersion?: string | null
  /** Per-attachment delivery receipt statuses produced by this provider adapter. */
  attachmentDeliveries?: AttachmentDeliveryItem[]
}

export interface CliDetectOptions {
  /** `fast` uses local binary/status checks; `full` probes remote CLI model catalogs. */
  mode?: 'fast' | 'full'
}

export interface CliBridgeAdapter {
  readonly id: CliBridgeId
  readonly title: string
  readonly executable: string
  readonly protocol: CliBridgeProtocol
  /**
   * Set to true only by adapters that implement verified persistent instance
   * identity and native resume semantics. Unmigrated adapters keep the legacy
   * in-memory conversation map until their own identity checks land.
   */
  readonly supportsDurableBinding?: boolean
  detectStatus(
    options?: CliDetectOptions,
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>>
  resolveInstanceIdentity?(options?: {
    homeDir?: string
    signal?: AbortSignal
  }): Promise<CliProviderInstanceIdentity>
  runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome>
  disposeSession(sessionId: string): void
  disposeAll(): void
}
