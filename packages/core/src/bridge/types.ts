/**
 * Contracts for Official CLI in-app integrated bridge (`antigravity_cli` /
 * `gemini_cli`) and `cutroom-mcp` host.
 *
 * Strictly isolated from `LlmClient` / `PiAiAdapter` and never stores or reads
 * external CLI account secrets.
 */
import type { CliBridgeProviderId } from '../config/model-config'

export type CliBridgeId = CliBridgeProviderId

export type CliAccountState = 'unknown' | 'not_installed' | 'signed_out' | 'signed_in'

export interface CliBridgeModel {
  /** Native CLI model slug ('' = CLI default). */
  slug: string
  name: string
  description: string
  efforts: string[]
  defaultEffort: string | null
}

export interface ExternalCliMcpState {
  connected: boolean
  outdated: boolean
  configPath: string
}

export interface CliBridgeStatus {
  id: CliBridgeId
  title: string
  executable: string
  executablePath: string | null
  installed: boolean
  accountState: CliAccountState
  models: CliBridgeModel[]
  externalMcp: ExternalCliMcpState
  error: string | null
}

export type CliBridgeStreamEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'tool_start'; name: string; detail?: string }
  | { type: 'tool_end'; name: string }
  | { type: 'conversation_id'; id: string }
  | { type: 'done'; reply: string }
  | { type: 'error'; message: string }

export interface CliBridgeTurnInput {
  sessionId: string
  workspaceDir: string
  mcpLauncherPath: string
  modelSlug: string
  reasoningEffort: string | null
  prompt: string
  conversationId?: string | null
  signal: AbortSignal
  onEvent: (event: CliBridgeStreamEvent) => void
}

export interface CliBridgeTurnOutcome {
  reply: string
  conversationId: string | null
  aborted: boolean
  error?: string
}

export interface CliDetectOptions {
  /** `fast` uses local binary/credential files only (~2ms); `full` probes remote CLI model catalogs. */
  mode?: 'fast' | 'full'
}

export interface CliBridgeAdapter {
  readonly id: CliBridgeId
  readonly title: string
  readonly executable: string
  detectStatus(
    options?: CliDetectOptions,
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>>
  runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome>
  disposeSession(sessionId: string): void
  disposeAll(): void
}
