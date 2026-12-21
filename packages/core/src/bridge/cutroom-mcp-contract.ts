import type { ToolExecutionResult } from '../harness/tools/definition'
import type { ToolSchema } from '../types/messages'
import type { ResolvedSkill } from '../skills/file-loader'

export interface ProjectBinding {
  sessionId: string
  projectId: string
  name: string
  path: string
  identity: string
}
export interface McpConsent {
  client: { name: string; version: string }
  credential: string
  connection: string
  sessionId: string | null
  project: string
  /** Stable project id for the current binding; null before create/open. */
  projectId?: string | null
  /** Changes on every successful project selection so old trust cannot return. */
  selection?: string
  operation: string
  kind: 'write' | 'export' | 'generation'
  detail: string
}
export interface ExternalMcpProjects {
  list(): Promise<
    {
      key: string
      name: string
      path: string
      sessionId?: string
      identity: string
    }[]
  >
  creatorContext?(
    binding: ProjectBinding,
    brief: string,
  ): Promise<ReturnType<import('../memory/creator').CreatorMemory['context']>>
  inspect(sessionId: string): Promise<ProjectBinding>
  open(path: string): Promise<ProjectBinding>
  create(name: string): Promise<ProjectBinding>
  precision?(
    binding: ProjectBinding,
    request?: { brief: string; model: string },
  ): Promise<unknown>
  createRoot(): Promise<string>
  transcripts(project: ProjectBinding): Promise<unknown>
}
export interface McpTurn {
  sessionId: string
  turn: number
  turnId: string
  source: string
  model: string
}
export type McpExecution = McpTurn & {
  callId: string
  retryOf?: string
  clientInfo?: { name: string; version: string }
  externalCurrent?: () => boolean
  externalBinding?: ProjectBinding
  externalScope?: string
  /** Explicit `_meta["cutroom/operationId"]` supplied by the caller (subordinate ID). */
  clientOperationId?: string
  /** Ephemeral transport connection ID (subordinate ID, never part of durable dedup key). */
  connectionId?: string
  /** Sanitized hash of the verifiable caller principal. */
  principalHash?: string
}

export interface CutroomMcpHostDelegate {
  externalProjects?: ExternalMcpProjects
  resolveSessionId(): string | null
  listVideoToolCatalog?(allowed: ReadonlySet<string>): ToolSchema[]
  listToolSchemas(
    sessionId: string,
    allowlist: ReadonlySet<string>,
  ): ToolSchema[]
  executeTool(
    sessionId: string,
    name: string,
    args: unknown,
    signal: AbortSignal,
    execution?: McpExecution,
  ): Promise<ToolExecutionResult>
  /** Notify or select the project in the desktop workspace (create/open). */
  activateProject?: (
    binding: ProjectBinding,
    options?: { focus?: boolean },
  ) => void
  readImageAttachment?: (
    attachmentId: string,
  ) => { bytes: Buffer; mime: string } | null
  /** Optional skill resolver for external MCP `cutroom_skill` & `projectSkills`. */
  resolveSkills?: (projectPath: string | null) => ResolvedSkill[]
  onToolEvent?: (event: {
    sessionId: string
    phase: 'start' | 'end'
    name: string
    detail?: string
  }) => void
}
