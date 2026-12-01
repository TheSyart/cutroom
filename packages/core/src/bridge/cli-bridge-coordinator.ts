/**
 * Zero-conflict coordinator for official CLI (`agy` / `gemini`) integrated
 * turns inside Cutroom.
 *
 * Isolation guarantees:
 * 1. Concurrency guard: refuses to run an external CLI turn if an `EditRun`
 *    precision-edit state machine is active in the same session, preventing
 *    concurrent writes against draft vs main timeline.
 * 2. Unified SessionLog projection: appends standard `turn/start`,
 *    `user/message`, `step/start`, `assistant/chunk`, `assistant/message`,
 *    `step/end`, and `turn/end` events to Cutroom's session log so the UI
 *    chat stream, stop button, `todo_write`, `ask_user_question`, and
 *    cross-model switching remain 100% seamless.
 * 3. Clean lifecycle: cancels running CLI turns on `stop(sessionId)` and
 *    disposes warm child processes when switching back to a native local
 *    model, closing a project, or quitting Cutroom.
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { ModelEntry } from '../config/model-config'
import { EmperorError } from '../errors'
import type { HarnessHost, SubmitInput, SubmitResult } from '../harness/host/host'
import {
  createAssistantMessage,
  messageText,
} from '../llm/message'
import { AntigravityCliAdapter } from './antigravity-adapter'
import { launchCliSignInTerminal } from './cli-executable'
import { CutroomMcpHost } from './cutroom-mcp-host'
import {
  inspectExternalCliMcp,
  setExternalCliMcpRegistration,
} from './external-cli-integrations'
import { GeminiCliAdapter } from './gemini-cli-adapter'
import type { CliBridgeAdapter, CliBridgeId, CliBridgeStatus } from './types'

export interface CliBridgeCoordinatorOptions {
  stateRoot: string
  host: HarnessHost
  hasActiveEditRun: (sessionId: string) => Promise<boolean>
  adapters?: Partial<Record<CliBridgeId, CliBridgeAdapter>>
  homeDir?: string
}

function nextTurnNumber(events: readonly { type: string; data: unknown }[]): number {
  let max = 0
  for (const event of events) {
    if (event.type === 'turn/start') {
      const n = (event.data as { turn?: number }).turn ?? 0
      if (n > max) max = n
    }
  }
  return max + 1
}

function recentConversationBrief(
  events: readonly { type: string; data: unknown }[],
  maxMessages = 10,
): string {
  const lines: string[] = []
  for (const event of events) {
    if (event.type === 'user/message') {
      const text = messageText(event.data as Parameters<typeof messageText>[0]).trim()
      if (text) lines.push(`User: ${text.slice(0, 600)}`)
    } else if (event.type === 'assistant/message') {
      const msg = (event.data as { message?: Parameters<typeof messageText>[0] })
        .message
      const text = msg ? messageText(msg).trim() : ''
      if (text) lines.push(`Assistant: ${text.slice(0, 600)}`)
    }
  }
  const tail = lines.slice(-maxMessages)
  return tail.length
    ? `Recent Cutroom conversation context:\n${tail.join('\n')}\n\n`
    : ''
}

const CLI_STATUS_CACHE_TTL_MS = 45_000

export class CliBridgeCoordinator {
  readonly mcpHost: CutroomMcpHost
  private readonly adapters: Record<CliBridgeId, CliBridgeAdapter>
  private readonly activeAborts = new Map<string, AbortController>()
  private readonly conversationIds = new Map<string, string>()
  private readonly homeDir?: string
  private lastBoundSessionId: string | null = null
  private fullStatusCache: {
    fetchedAt: number
    statuses: CliBridgeStatus[]
  } | null = null
  private fullDetectInFlight: Promise<CliBridgeStatus[]> | null = null

  constructor(private readonly options: CliBridgeCoordinatorOptions) {
    this.homeDir = options.homeDir
    this.adapters = {
      antigravity_cli:
        options.adapters?.antigravity_cli ??
        new AntigravityCliAdapter({ homeDir: options.homeDir }),
      gemini_cli: options.adapters?.gemini_cli ?? new GeminiCliAdapter(),
    }
    this.mcpHost = new CutroomMcpHost(options.stateRoot, {
      resolveSessionId: () => this.lastBoundSessionId,
      listToolSchemas: (sessionId, allowlist) =>
        options.host.listBridgeToolSchemas(sessionId, allowlist),
      executeTool: (sessionId, name, args, signal) =>
        options.host.executeBridgeTool(sessionId, name, args, signal),
    })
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
        (['antigravity_cli', 'gemini_cli'] as const).map(async (id) => {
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
    const run = Promise.all(
      (['antigravity_cli', 'gemini_cli'] as const).map(async (id) => {
        const base = await this.adapters[id].detectStatus({ mode: 'full' })
        const externalMcp = inspectExternalCliMcp(
          id,
          launcherPath,
          this.homeDir,
        )
        return { ...base, externalMcp }
      }),
    )
      .then((statuses) => {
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
    const args = id === 'antigravity_cli' ? [] : []
    const command = status.executablePath
      ? `${status.executablePath}${args.length ? ` ${args.join(' ')}` : ''}`
      : status.executable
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
  }

  async close(): Promise<void> {
    for (const controller of this.activeAborts.values()) controller.abort()
    this.activeAborts.clear()
    for (const adapter of Object.values(this.adapters)) adapter.disposeAll()
    await this.mcpHost.close()
  }

  async submitTurn(
    input: SubmitInput,
    entry: ModelEntry,
  ): Promise<SubmitResult> {
    const sessionId = input.sessionId
    if (this.activeAborts.has(sessionId)) {
      throw new EmperorError(
        '当前 CLI 桥接会话仍在执行上一轮回复，请等待完成或先点击停止。',
        'cli_bridge_busy',
      )
    }
    if (await this.options.hasActiveEditRun(sessionId)) {
      throw new EmperorError(
        '当前工程正在运行本地精剪任务（EditRun），为避免与精剪草稿冲突，请先完成或暂停当前精剪后再使用官方 CLI 桥接模式。',
        'cli_bridge_edit_run_conflict',
      )
    }

    const cliId: CliBridgeId =
      entry.cliBridge?.cli ??
      (entry.provider === 'gemini_cli' ? 'gemini_cli' : 'antigravity_cli')
    const adapter = this.adapters[cliId]
    const { launcherPath } = await this.mcpHost.ensureStarted()
    this.bindActiveSession(sessionId)

    const agent = this.options.host.openSessionForBridge(sessionId)
    const session = agent.session
    const turnNumber = nextTurnNumber(session.events)
    const turnId = `cli-turn-${turnNumber}-${randomUUID().slice(0, 8)}`
    const convKey = `${sessionId}:${cliId}:${entry.modelId}`
    const existingConvId = this.conversationIds.get(convKey) ?? null

    const workspaceDir = join(
      this.options.stateRoot,
      'cli-workspaces',
      sessionId,
    )
    mkdirSync(workspaceDir, { recursive: true, mode: 0o700 })

    const contextPrefix = existingConvId
      ? ''
      : recentConversationBrief(session.events)
    const prompt = [
      'You are working inside Cutroom via the `cutroom` MCP server. Use the `cutroom` tools (`video_project_read`, `video_transcribe`, `video_speech_audit`, `video_edit_apply`, `video_motion_*`, `todo_write`, `ask_user_question`) to inspect and edit the currently open project directly. Reply concisely in the user’s language without exposing internal tool JSON variable names.',
      contextPrefix ? `\n${contextPrefix}` : '',
      `User request:\n${input.content}`,
    ]
      .filter(Boolean)
      .join('\n')

    session.append('turn/start', { turn: turnNumber })
    const userMessage = this.options.host.createSubmittedUserMessage(agent, input)
    const actualMessageId = userMessage.id
    session.append('user/message', userMessage, { surfaceOp: 'append' })
    session.append('step/start', { turn: turnNumber, step: 1 })

    const abort = new AbortController()
    const onExternalAbort = () => abort.abort()
    input.signal?.addEventListener('abort', onExternalAbort, { once: true })
    this.activeAborts.set(sessionId, abort)

    let toolCounter = 0
    try {
      const outcome = await adapter.runTurn({
        sessionId,
        workspaceDir,
        mcpLauncherPath: launcherPath,
        modelSlug:
          entry.cliBridge?.slug ??
          (entry.modelId === 'default' ? '' : (entry.modelId ?? '')),
        reasoningEffort: entry.reasoningEffort ?? null,
        prompt,
        conversationId: existingConvId,
        signal: abort.signal,
        onEvent: (event) => {
          if (event.type === 'conversation_id') {
            this.conversationIds.set(convKey, event.id)
          } else if (event.type === 'text_delta' && event.text) {
            session.append('assistant/chunk', {
              turn: turnNumber,
              step: 1,
              chunk: { type: 'text-delta', index: 0, text: event.text },
            })
          } else if (event.type === 'tool_start') {
            toolCounter += 1
            session.append('tool/call', {
              turn: turnNumber,
              step: 1,
              callId: `cli-call-${turnNumber}-${toolCounter}`,
              name: event.name.replace(/^mcp__cutroom__/, ''),
              arguments: event.detail ?? '{}',
            })
          }
        },
      })

      if (outcome.conversationId) {
        this.conversationIds.set(convKey, outcome.conversationId)
      }

      const finalText =
        outcome.reply ||
        (outcome.error ? `CLI 桥接执行失败：${outcome.error}` : '')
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
                model: entry.modelId ?? entry.id,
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
      input.signal?.removeEventListener('abort', onExternalAbort)
      this.activeAborts.delete(sessionId)
    }
  }
}
