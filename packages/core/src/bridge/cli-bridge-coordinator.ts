/**
 * Unified Official Agent Control Surface coordinator (`claude_code`,
 * `antigravity_cli`, `codex_cli`) inside Cutroom (T3 Code architecture).
 *
 * Design guarantees:
 * 1. Zero credential touching: invokes only unmodified official binaries
 *    (`claude`, `agy acp`, `codex app-server`) using the user's local login.
 * 2. Unified SessionLog projection: maps all external harness events
 *    (`text_delta`, `thinking_delta`, `tool_start`, `tool_end`,
 *    `permission_request`, `turn/end`) into Cutroom's standard SessionLog stream.
 * 3. Shared resident CodexAppServerHost: allows concurrent chat threads and
 *    isolated `image_generation` threads without auth lock contention.
 * 4. Full Cutroom capability injection: exposes `cutroom-mcp` (editing,
 *    motion director, image/cover generation, EditRun precision drafts) and
 *    syncs Cutroom domain skills into the session workspace.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { ModelEntry } from '../config/model-config'
import { EmperorError } from '../errors'
import type {
  HarnessHost,
  SubmitInput,
  SubmitResult,
} from '../harness/host/host'
import { createAssistantMessage } from '../llm/message'
import { handoffBrief } from './handoff-history'
import { AntigravityCliAdapter } from './antigravity-adapter'
import { ClaudeCodeAdapter } from './claude-code-adapter'
import { launchCliSignInTerminal } from './cli-executable'
import { CodexAppServerHost } from './codex-app-server-host'
import { CodexCliAdapter } from './codex-cli-adapter'
import { finishBridgeTool } from './tool-history'
import { CutroomMcpHost, CUTROOM_CLI_TURN_TOOLS } from './cutroom-mcp-host'
import {
  inspectExternalCliMcp,
  setExternalCliMcpRegistration,
} from './external-cli-integrations'
import { GrokCliAdapter } from './grok-cli-adapter'
import { CUTROOM_BRIDGE_SKILLS } from './workspace-skills-sync'
import type {
  CliBridgeAdapter,
  CliBridgeId,
  CliBridgePermissionDecision,
  CliBridgeStatus,
} from './types'

export const ACTIVE_CLI_BRIDGES: readonly CliBridgeId[] = [
  'claude_code',
  'antigravity_cli',
  'codex_cli',
  'grok_cli',
]

export interface CliBridgeCoordinatorOptions {
  stateRoot: string
  host: HarnessHost
  externalProjects?: import('./external-mcp-projects').ExternalMcpProjects
  hasActiveEditRun?: (sessionId: string) => Promise<boolean>
  onProjectActivated?: (
    binding: import('./cutroom-mcp-contract').ProjectBinding,
    options?: { focus?: boolean },
  ) => void
  adapters?: Partial<Record<CliBridgeId, CliBridgeAdapter>>
  codexHost?: CodexAppServerHost
  skillsSourceDir?: string
  homeDir?: string
}

function nextTurnNumber(
  events: readonly { type: string; data: unknown }[],
): number {
  let max = 0
  for (const event of events) {
    if (event.type === 'turn/start') {
      const n = (event.data as { turn?: number }).turn ?? 0
      if (n > max) max = n
    }
  }
  return max + 1
}

function resolveBridgeId(entry: ModelEntry): CliBridgeId {
  const candidate = entry.cliBridge?.cli
  if (
    candidate === 'claude_code' ||
    candidate === 'antigravity_cli' ||
    candidate === 'codex_cli' ||
    candidate === 'grok_cli'
  ) {
    return candidate
  }
  if (entry.provider === 'claude_code') return 'claude_code'
  if (entry.provider === 'codex_cli' || entry.provider === 'openai_codex') {
    return 'codex_cli'
  }
  if (entry.provider === 'grok_cli') return 'grok_cli'
  return 'antigravity_cli'
}

const CLI_STATUS_CACHE_TTL_MS = 45_000

/**
 * Preamble for every bound CLI turn. The skill list is derived from the same
 * source of truth as the synced skill folders so it cannot drift when a skill
 * is added or removed.
 */
export function cutroomCliTurnPrompt(): string {
  const skills = CUTROOM_BRIDGE_SKILLS.map((name) => `\`${name}\``).join(', ')
  return [
    'You are working inside Cutroom via the `cutroom` MCP server. For reusable media search video_resource_search first. Use video_resource_use on a suitable result. If missing, call video_resource_generate with a useful name and general purpose. To compare versions, request candidateOnly and use exactly one candidateId; collect other versions only on explicit request.',
    'Use the `cutroom` tools (`video_project_read`, `video_transcribe`, `video_speech_audit`, `video_edit_preview`, `video_edit_apply`, `video_inspect_frames`, `video_motion_*`, `video_scene3d_read`, `video_scene3d_edit`, `video_reconnect_assets`, `video_export`, `video_generate_image`, `video_generate_sound`, `video_cover`, `todo_write`, `ask_user_question`) to inspect, edit, animate, and export the currently open project directly. Reconnect offline originals with `video_reconnect_assets` before starting an autonomous precision edit, and after `video_export` read back the job status, file size and media streams.',
    `Follow the synced Cutroom skills (${skills}). Reply concisely in the user’s language without exposing internal tool JSON variable names.`,
  ].join(' ')
}

export class CliBridgeCoordinator {
  readonly mcpHost: CutroomMcpHost
  readonly codexHost: CodexAppServerHost
  private readonly adapters: Record<CliBridgeId, CliBridgeAdapter>
  private readonly turnFinished = new Map<string, Promise<void>>()
  private readonly activeAborts = new Map<string, AbortController>()
  private readonly conversationIds = new Map<string, string>()
  private readonly sessionAllowedTools = new Map<string, Set<string>>()
  private readonly homeDir?: string
  private lastBoundSessionId: string | null = null
  private fullStatusCache: {
    fetchedAt: number
    statuses: CliBridgeStatus[]
  } | null = null
  private fullDetectInFlight: Promise<CliBridgeStatus[]> | null = null

  constructor(private readonly options: CliBridgeCoordinatorOptions) {
    this.homeDir = options.homeDir
    this.codexHost = options.codexHost ?? new CodexAppServerHost()
    this.adapters = {
      claude_code: options.adapters?.claude_code ?? new ClaudeCodeAdapter(),
      antigravity_cli:
        options.adapters?.antigravity_cli ??
        new AntigravityCliAdapter({ homeDir: options.homeDir }),
      codex_cli:
        options.adapters?.codex_cli ?? new CodexCliAdapter(this.codexHost),
      grok_cli: options.adapters?.grok_cli ?? new GrokCliAdapter(),
    }
    this.mcpHost = new CutroomMcpHost(options.stateRoot, {
      externalProjects: options.externalProjects,
      resolveSessionId: () => this.lastBoundSessionId,
      listVideoToolCatalog: (allowed) =>
        options.host.listVideoToolCatalog(allowed),
      listToolSchemas: (sessionId, allowlist) =>
        options.host.listBridgeToolSchemas(sessionId, allowlist),
      executeTool: (sessionId, name, args, signal, execution) =>
        options.host.executeBridgeTool(
          sessionId,
          name,
          args,
          signal,
          execution,
        ),
      readImageAttachment: (attachmentId) =>
        options.host.readBridgeImageAttachment(attachmentId),
      activateProject: options.onProjectActivated,
    })
  }

  getAdapter(id: CliBridgeId): CliBridgeAdapter {
    return this.adapters[id]
  }

  async detectAllStatuses(
    opts: { forceRefresh?: boolean; mode?: 'fast' | 'full' } = {},
  ): Promise<CliBridgeStatus[]> {
    const mode = opts.mode ?? 'full'
    const now = Date.now()
    if (
      !opts.forceRefresh &&
      this.fullStatusCache &&
      now - this.fullStatusCache.fetchedAt < CLI_STATUS_CACHE_TTL_MS
    ) {
      return structuredClone(this.fullStatusCache.statuses)
    }

    const launcherPath = this.mcpHost.launcher
    if (mode === 'fast') {
      return Promise.all(
        ACTIVE_CLI_BRIDGES.map(async (id) => {
          const base = await this.adapters[id].detectStatus({ mode: 'fast' })
          const externalMcp = inspectExternalCliMcp(
            id,
            launcherPath,
            this.homeDir,
          )
          return { ...base, externalMcp }
        }),
      )
    }

    if (this.fullDetectInFlight && !opts.forceRefresh) {
      return structuredClone(await this.fullDetectInFlight)
    }
    const run: Promise<CliBridgeStatus[]> = Promise.all(
      ACTIVE_CLI_BRIDGES.map(async (id) => {
        const base = await this.adapters[id].detectStatus({ mode: 'full' })
        const externalMcp = inspectExternalCliMcp(
          id,
          launcherPath,
          this.homeDir,
        )
        return { ...base, externalMcp }
      }),
    )
      .then((statuses): CliBridgeStatus[] | Promise<CliBridgeStatus[]> => {
        if (this.fullDetectInFlight !== run) {
          return (
            this.fullDetectInFlight ??
            this.fullStatusCache?.statuses ??
            statuses
          )
        }
        this.fullStatusCache = { fetchedAt: Date.now(), statuses }
        return statuses
      })
      .finally(() => {
        if (this.fullDetectInFlight === run) this.fullDetectInFlight = null
      })
    this.fullDetectInFlight = run
    return structuredClone(await run)
  }

  async detectStatus(
    id: CliBridgeId,
    opts: { mode?: 'fast' | 'full' } = {},
  ): Promise<CliBridgeStatus> {
    const launcherPath = this.mcpHost.launcher
    const base = await this.adapters[id].detectStatus({
      mode: opts.mode ?? 'full',
    })
    const status: CliBridgeStatus = {
      ...base,
      externalMcp: inspectExternalCliMcp(id, launcherPath, this.homeDir),
    }
    if (opts.mode !== 'fast' && this.fullStatusCache) {
      this.fullStatusCache = {
        fetchedAt: Date.now(),
        statuses: this.fullStatusCache.statuses.map((item) =>
          item.id === id ? status : item,
        ),
      }
    }
    return status
  }

  invalidateStatusCache(): void {
    this.fullStatusCache = null
  }

  async startCliSignIn(id: CliBridgeId): Promise<{
    launched: boolean
    command: string
    status: CliBridgeStatus
  }> {
    const status = await this.detectStatus(id)
    const args =
      id === 'antigravity_cli'
        ? ['acp', '--login']
        : id === 'codex_cli' || id === 'grok_cli'
          ? ['login']
          : ['auth', 'login']
    const command = status.executablePath
      ? `${status.executablePath} ${args.join(' ')}`
      : `${status.executable} ${args.join(' ')}`
    const launched = status.executablePath
      ? launchCliSignInTerminal(status.executablePath, args)
      : false
    return { launched, command, status }
  }

  async setExternalMcp(
    id: CliBridgeId,
    enabled: boolean,
  ): Promise<CliBridgeStatus> {
    const { launcherPath } = enabled
      ? await this.mcpHost.ensureStarted()
      : { launcherPath: this.mcpHost.ensureLauncherFiles() }
    setExternalCliMcpRegistration(id, enabled, launcherPath, this.homeDir)
    this.invalidateStatusCache()
    return this.detectStatus(id)
  }

  bindActiveSession(sessionId: string | null): void {
    this.lastBoundSessionId = sessionId
    this.mcpHost.bindSession(sessionId)
  }

  isRunning(sessionId: string): boolean {
    return this.activeAborts.has(sessionId)
  }

  stop(sessionId: string): boolean {
    const controller = this.activeAborts.get(sessionId)
    if (!controller) return false
    controller.abort()
    for (const adapter of Object.values(this.adapters)) {
      adapter.disposeSession(sessionId)
    }
    return true
  }

  /** Dispose warm CLI sessions when switching away to a local model or closing a project. */
  disposeSession(sessionId: string): void {
    this.stop(sessionId)
    for (const adapter of Object.values(this.adapters)) {
      adapter.disposeSession(sessionId)
    }
    for (const key of [...this.conversationIds.keys()]) {
      if (key.startsWith(`${sessionId}:`)) this.conversationIds.delete(key)
    }
    this.sessionAllowedTools.delete(sessionId)
  }

  async close(): Promise<void> {
    for (const controller of this.activeAborts.values()) controller.abort()
    this.activeAborts.clear()
    for (const adapter of Object.values(this.adapters)) adapter.disposeAll()
    this.codexHost.close()
    await this.mcpHost.close()
  }

  async waitUntilIdle(sessionId: string, signal: AbortSignal): Promise<void> {
    const pending = this.turnFinished.get(sessionId)
    if (pending) await pending
    signal.throwIfAborted()
  }

  async submitTurn(
    input: SubmitInput,
    entry: ModelEntry,
  ): Promise<SubmitResult> {
    const sessionId = input.sessionId
    if (this.activeAborts.has(sessionId)) {
      throw new EmperorError(
        '当前官方 Agent 会话仍在执行上一轮回复，请等待完成或先点击停止。',
        'cli_bridge_busy',
      )
    }
    if (
      input.source !== 'video-precision-edit' &&
      this.options.hasActiveEditRun &&
      (await this.options.hasActiveEditRun(sessionId))
    ) {
      throw new EmperorError(
        '当前工程正在运行本地精剪任务（EditRun），为避免与精剪草稿冲突，请先完成或暂停当前精剪后再使用官方 Agent 桥接模式。',
        'cli_bridge_edit_run_conflict',
      )
    }

    const cliId = resolveBridgeId(entry)
    const adapter = this.adapters[cliId]
    await this.mcpHost.ensureStarted()
    const project = await this.options.host.bridgeProjectVersion(sessionId)
    if (this.activeAborts.has(sessionId))
      throw new EmperorError('该会话正在执行另一轮。', 'cli_bridge_busy')
    if (!this.lastBoundSessionId) this.bindActiveSession(sessionId)

    const agent = this.options.host.openSessionForBridge(sessionId)
    const session = agent.session
    const turnNumber = nextTurnNumber(session.events)
    const turnId = `${sessionId}:${turnNumber}`
    const convKey = `${sessionId}:${cliId}:${entry.modelId}`
    const existingConvId = this.conversationIds.get(convKey) ?? null

    const workspaceDir = join(
      this.options.stateRoot,
      'cli-workspaces',
      sessionId,
    )
    mkdirSync(workspaceDir, { recursive: true, mode: 0o700 })

    const contextPrefix = handoffBrief(session.events, project)
    const prompt = [
      cutroomCliTurnPrompt(),
      contextPrefix ? `\n${contextPrefix}` : '',
      `User request:\n${input.content}`,
    ]
      .filter(Boolean)
      .join('\n')

    session.append('turn/start', { turn: turnNumber, source: cliId })
    const userMessage = this.options.host.createSubmittedUserMessage(
      agent,
      input,
    )
    const actualMessageId = userMessage.id
    session.append('user/message', userMessage, { surfaceOp: 'append' })
    session.append('step/start', { turn: turnNumber, step: 1 })

    const abort = new AbortController()
    const onExternalAbort = () => abort.abort()
    input.signal?.addEventListener('abort', onExternalAbort, { once: true })
    if (input.signal?.aborted) abort.abort()
    this.activeAborts.set(sessionId, abort)
    let release!: () => void
    this.turnFinished.set(
      sessionId,
      new Promise<void>((resolve) => {
        release = resolve
      }),
    )
    const binding = this.mcpHost.openTurn(
      {
        sessionId,
        turn: turnNumber,
        turnId,
        source: cliId,
        model: entry.cliBridge?.slug || entry.modelId || 'default',
      },
      abort.signal,
    )
    const providerCalls = new Map<string, { seq: number; complete: boolean }>()
    const finishProviderCall = (
      id: string,
      summary: string,
      failed: boolean,
    ) => {
      const call = providerCalls.get(id)
      if (!call || call.complete) return
      call.complete = true
      finishBridgeTool(session, call.seq, cliId, {
        content: [{ type: 'text', text: summary }],
        isError: failed,
        meta: { source: cliId },
      })
    }

    let toolCounter = 0
    try {
      const outcome = await adapter
        .runTurn({
          sessionId,
          workspaceDir,
          mcpLauncherPath: binding.launcherPath,
          ...(this.options.skillsSourceDir
            ? { skillsSourceDir: this.options.skillsSourceDir }
            : {}),
          modelSlug:
            entry.cliBridge?.slug ??
            (entry.modelId === 'default' ? '' : (entry.modelId ?? '')),
          reasoningEffort: entry.reasoningEffort ?? null,
          prompt,
          conversationId: existingConvId,
          signal: abort.signal,
          onPermissionRequest: async (
            req,
          ): Promise<CliBridgePermissionDecision> => {
            const allowedSet = this.sessionAllowedTools.get(sessionId)
            if (allowedSet?.has(req.toolName)) return 'allow_session'
            const decision = await this.options.host.approval.request({
              agent,
              toolName: req.toolName,
              callId: req.requestId,
              reason: req.summary,
              risk: 'escalation',
              signal: abort.signal,
            })
            return decision === 'allowed-once' ? 'allow' : 'deny'
          },
          onEvent: (event) => {
            if (event.type === 'conversation_id') {
              this.conversationIds.set(convKey, event.id)
            } else if (event.type === 'text_delta' && event.text) {
              session.append('assistant/chunk', {
                turn: turnNumber,
                step: 1,
                chunk: { type: 'text-delta', index: 0, text: event.text },
              })
            } else if (event.type === 'thinking_delta' && event.text) {
              session.append('assistant/chunk', {
                turn: turnNumber,
                step: 1,
                chunk: { type: 'reasoning-delta', index: 0, text: event.text },
              })
            } else if (event.type === 'tool_start') {
              const name = event.name.replace(
                /^(?:mcp__cutroom__|mcp[./:]cutroom[./:]|cutroom[./:])/,
                '',
              )
              if (CUTROOM_CLI_TURN_TOOLS.has(name)) return
              const id =
                event.callId ?? `cli-call-${turnNumber}-${++toolCounter}`
              if (providerCalls.has(id)) return
              const seq = session.append('tool/call', {
                source: cliId,
                turn: turnNumber,
                step: 1,
                callId: id,
                name,
                arguments: event.detail ?? '{}',
              }).seq
              providerCalls.set(id, { seq, complete: false })
            } else if (event.type === 'tool_end' && event.callId) {
              finishProviderCall(
                event.callId,
                event.summary ?? '',
                Boolean(event.isError),
              )
            }
          },
        })
        .catch((error: unknown) => ({
          reply: '',
          conversationId: existingConvId,
          aborted: abort.signal.aborted,
          error: error instanceof Error ? error.message : String(error),
          modelSelection: undefined,
        }))

      abort.abort()
      await binding.close()
      for (const [id, call] of providerCalls)
        if (!call.complete)
          finishProviderCall(id, '提供方未返回操作结果。', true)
      if (outcome.conversationId) {
        this.conversationIds.set(convKey, outcome.conversationId)
      }

      const finalText =
        outcome.reply ||
        (outcome.error ? `官方 Agent 执行失败：${outcome.error}` : '')
      if (finalText) {
        session.append(
          'assistant/message',
          {
            turn: turnNumber,
            step: 1,
            message: createAssistantMessage({
              content: [{ type: 'text', text: finalText }],
              source: {
                provider: entry.entryId ?? entry.provider,
                model:
                  cliId === 'grok_cli'
                    ? (entry.modelId ?? entry.id)
                    : (outcome.modelSelection?.confirmed ?? ''),
                ...(outcome.modelSelection
                  ? { cliModel: outcome.modelSelection }
                  : {}),
              },
            }),
            ...(outcome.aborted ? { interrupted: true } : {}),
          },
          { surfaceOp: 'append' },
        )
      }
      session.append('step/end', { turn: turnNumber, step: 1 })

      if (outcome.aborted) {
        session.append('turn/end', {
          turn: turnNumber,
          reason: { kind: 'aborted', reason: { kind: 'user' } },
        })
        return {
          sessionId,
          messageId: actualMessageId,
          turnId,
          content: finalText,
          delivery: 'completed',
          result: {
            kind: 'aborted',
            by: 'user',
            turnId,
          },
        }
      }

      if (outcome.error) {
        const failure = {
          code: 'CLI_BRIDGE_ERROR',
          message: outcome.error,
          retryable: false,
        }
        session.append('turn/end', {
          turn: turnNumber,
          reason: { kind: 'error', error: failure },
        })
        return {
          sessionId,
          messageId: actualMessageId,
          turnId,
          content: finalText,
          delivery: 'completed',
          result: {
            kind: 'error',
            code: 'CLI_BRIDGE_ERROR',
            message: outcome.error,
            turnId,
          },
        }
      }

      session.append('turn/end', {
        turn: turnNumber,
        reason: { kind: 'completed' },
      })
      return {
        sessionId,
        messageId: actualMessageId,
        turnId,
        content: finalText,
        delivery: 'completed',
        result: {
          kind: 'completed',
          content: finalText,
          turnId,
        },
      }
    } finally {
      abort.abort()
      await binding.close()
      input.signal?.removeEventListener('abort', onExternalAbort)
      this.activeAborts.delete(sessionId)
      this.turnFinished.delete(sessionId)
      release()
    }
  }
}
