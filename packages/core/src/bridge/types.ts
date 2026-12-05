/**
 * Contracts for Official CLI Unified Control Surface (`claude_code`,
 * `antigravity_cli`, `codex_cli`) and `cutroom-mcp` host.
 *
 * Strictly isolated from `LlmClient` / `PiAiAdapter` and never stores or reads
 * external CLI account secrets or OAuth tokens.
 */
import type { CliModelSelection } from '../llm/types'
import type { CliBridgeProviderId } from '../config/model-config'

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
  | { type: 'done'; reply: string }
  | { type: 'error'; message: string }

export interface CliBridgeTurnInput {
  sessionId: string
  workspaceDir: string
  mcpLauncherPath: string
  skillsSourceDir?: string
  modelSlug: string
  reasoningEffort: string | null
  prompt: string
  conversationId?: string | null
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
  detectStatus(
    options?: CliDetectOptions,
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>>
  runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome>
  disposeSession(sessionId: string): void
  disposeAll(): void
}
