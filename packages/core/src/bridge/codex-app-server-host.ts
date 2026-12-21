/**
 * Single-instance resident `codex app-server --stdio` JSON-RPC 2.0 host
 * (aligned with T3 Code's local server architecture).
 *
 * Design guarantees:
 * 1. Never reads, stores, or refreshes `~/.codex/auth.json` tokens directly.
 *    Codex manages its own ChatGPT session and refresh rotation inside its
 *    official unmodified binary.
 * 2. Multiplexes multiple isolated Threads over one resident process (e.g.
 *    Cutroom editing chat threads + isolated `image_generation` threads),
 *    preventing auth lock contention and eliminating cold-start latency.
 * 3. Routes approval server requests (`item/commandExecution/requestApproval`,
 *    `item/fileChange/requestApproval`, `item/permissions/requestApproval`)
 *    back to Cutroom's host UI approval flow.
 */
import { CUTROOM_VERSION } from './release-version.js'
import { spawn, type ChildProcess } from 'node:child_process'
import { createInterface } from 'node:readline'
import { CUTROOM_CLI_TURN_TOOLS } from './cutroom-mcp-host'
import {
  cliSearchPath,
  resolveCodexExecutable,
  terminateChildProcess,
} from './cli-executable'
import type { CliModelSelection } from '../types/messages'
import { cliModelSelection } from './types'
import type {
  CliBridgeModel,
  CliBridgePermissionDecision,
  CliBridgePermissionRequest,
  CliBridgeProviderAcceptance,
  CliBridgeProviderTurnStatus,
  CliBridgeResumeOutcome,
  CliBridgeStreamEvent,
} from './types'

export class CodexRpcError extends Error {
  constructor(
    message: string,
    readonly rpcCode?: number,
    readonly rpcData?: unknown,
  ) {
    super(message)
    this.name = 'CodexRpcError'
  }
}

export interface CodexAccountIdentity {
  email: string | null
  accountId: string | null
  authType: string | null
  /**
   * True ONLY when the executing connection returns a unique account identifier
   * (`email` or `accountId`). Auth method alone (e.g. `apiKey` or `chatgpt`) is
   * never sufficient to prove account ownership across restarts.
   */
  verified: boolean
}

export function formatCodexAccountIdentity(
  identity: CodexAccountIdentity,
): string | null {
  // Preserve opaque provider account IDs verbatim (case-sensitive); only
  // normalize email addresses to lowercase.
  if (identity.accountId) return `id:${identity.accountId.trim()}`
  if (identity.email) return `email:${identity.email.trim().toLowerCase()}`
  return null
}

export function parseCodexAccountIdentity(
  accountRes: Record<string, unknown>,
): CodexAccountIdentity {
  const accountObj =
    accountRes.account && typeof accountRes.account === 'object'
      ? (accountRes.account as Record<string, unknown>)
      : null
  const nonEmpty = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value.trim() : null
  const email = nonEmpty(accountObj?.email)
  const accountId =
    nonEmpty(accountObj?.accountId) ??
    nonEmpty(accountObj?.account_id) ??
    nonEmpty(accountObj?.userId) ??
    nonEmpty(accountObj?.user_id) ??
    nonEmpty(accountObj?.id) ??
    nonEmpty(accountObj?.subject) ??
    nonEmpty(accountObj?.sub)
  const authType = nonEmpty(accountObj?.type)
  return {
    email,
    accountId,
    authType,
    verified: Boolean(email || accountId),
  }
}

export function classifyCodexResumeError(error: unknown):
  | { fallback: true; reason: 'native_missing' | 'native_unsupported' }
  | {
      fallback: false
      reason:
        'timeout' | 'disconnected' | 'unauthenticated' | 'ambiguous_delivery'
    } {
  const rpcCode = error instanceof CodexRpcError ? error.rpcCode : undefined
  const message = error instanceof Error ? error.message : String(error)
  // Classify transient / auth / disconnect / busy errors FIRST so ambiguous
  // messages (e.g. "Cannot resume: Unauthorized" or "storage busy") NEVER
  // silently fall back to thread/start and resend the user request.
  if (/超时|timed?\s*out|deadline\s+exceeded/i.test(message)) {
    return { fallback: false, reason: 'timeout' }
  }
  if (
    /unauthenticated|unauthorized|not\s+logged\s+in|login\s+required|auth(?:entication)?\s+(?:required|failed|expired)|\b401\b|\b403\b/i.test(
      message,
    )
  ) {
    return { fallback: false, reason: 'unauthenticated' }
  }
  if (
    /已退出|提前退出|stdin\s*is\s*unavailable|stdin\s*不可用|connection\s+closed|epipe|broken\s+pipe|disconnected|econnreset|socket\s+hang\s+up/i.test(
      message,
    )
  ) {
    return { fallback: false, reason: 'disconnected' }
  }
  if (
    /\bbusy\b|\blocked\b|in\s+use|temporar(?:y|ily)|try\s+again|rate\s+limit|\b429\b|\b5\d\d\b|internal\s+error|storage\s+(?:busy|error|unavailable)|database\s+is\s+locked/i.test(
      message,
    )
  ) {
    return { fallback: false, reason: 'ambiguous_delivery' }
  }
  // Only definitive protocol-unsupported or target-thread-missing errors allow fallback.
  if (
    rpcCode === -32601 ||
    /\bmethod\s+not\s+found\b|\bunknown\s+method\b.*thread\/resume|thread\/resume.*(?:not\s+supported|unsupported)|unsupported\s+method.*thread\/resume/i.test(
      message,
    )
  ) {
    return { fallback: true, reason: 'native_unsupported' }
  }
  if (
    /\bno\s+rollout\s+found\b|\brollout\s+(?:not\s+found|missing)\b|\bthread\s+(?:id\s+)?(?:['"`]?[\w.-]+['"`]?\s+)?(?:not\s+found|does\s+not\s+exist)\b|\bconversation\s+(?:id\s+)?(?:['"`]?[\w.-]+['"`]?\s+)?(?:not\s+found|does\s+not\s+exist)\b|\bunknown\s+thread\b|\barchived\s+thread\b/i.test(
      message,
    )
  ) {
    return { fallback: true, reason: 'native_missing' }
  }
  return { fallback: false, reason: 'ambiguous_delivery' }
}

export interface CodexAppServerTurnInput {
  threadId?: string | null
  /**
   * When set, `runChatTurn` spawns an isolated connection for bound MCP turns
   * even if `threadId` is resolved dynamically via `resolveThreadForAccount`.
   */
  hasDurableBindingCandidate?: boolean
  /**
   * Invoked on the actual executing app-server connection right after live
   * `account/read` and BEFORE any `thread/resume`. Receives the exact
   * `executablePath` running on that executing connection alongside the live
   * account identity. Returns the verified `instanceKey` (or null if
   * unverified) and the matching `threadId` (or null).
   */
  resolveThreadForAccount?: (
    identity: CodexAccountIdentity,
    context: { executablePath: string | null },
  ) => {
    instanceKey: string | null
    threadId: string | null
  }
  cwd: string
  model?: string
  modelSelection?: CliModelSelection
  effort?: string | null
  prompt: string
  /** Optional full handoff prompt used if `thread/resume` definitively falls back to `thread/start`. */
  fallbackPrompt?: string
  /** Optional coordinator prompt builder invoked once resume vs fresh mode is settled (also persists `handoff-delivery: pending`). */
  resolveTurnPrompt?: (mode: 'resumed' | 'fresh') => string
  mcpLauncherPath?: string
  developerInstructions?: string
  localImagePaths?: readonly string[]
  signal: AbortSignal
  onEvent: (event: CliBridgeStreamEvent) => void
  onPermissionRequest?: (
    req: CliBridgePermissionRequest,
  ) => Promise<CliBridgePermissionDecision>
}

export interface CodexAppServerTurnOutcome {
  modelSelection?: CliModelSelection
  threadId: string
  turnId: string
  reply: string
  aborted: boolean
  error?: string
  resumeOutcome?: CliBridgeResumeOutcome
  providerAcceptance?: CliBridgeProviderAcceptance
  providerTurnStatus?: CliBridgeProviderTurnStatus
  verifiedInstanceKey?: string | null
  executablePath?: string | null
  reportedVersion?: string | null
  imageGenerations: Array<{
    status: string
    savedPath?: string | null
    revisedPrompt?: string | null
    failure?: {
      type?: string
      limitId?: string
      resetsAt?: number | null
    } | null
  }>
}

export interface CodexImageGenerationInput {
  stagingDir: string
  prompt: string
  referenceImagePaths: readonly string[]
  size: string
  quality: 'standard' | 'high'
  transparentBackground: boolean
  signal?: AbortSignal
}

export interface CodexImageGenerationOutcome {
  savedPath: string | null
  revisedPrompt?: string
  failureType?: string
  error?: string
}

export interface CodexAccountQuotaSnapshot {
  email: string | null
  planLabel: string | null
  windowLabel: string | null
  usedPercent: number | null
  resetsAt: number | null
  weeklyUsedPercent: number | null
  weeklyResetsAt: number | null
  fiveHourUsedPercent: number | null
  fiveHourResetsAt: number | null
  limited: boolean
  creditsBalance: string | null
  updatedAt: string
}

function formatPlanLabel(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null
  const lower = raw.trim().toLowerCase()
  if (lower === 'prolite' || lower === 'pro_lite') return 'Pro Lite'
  if (lower === 'plus') return 'Plus'
  if (lower === 'pro') return 'Pro'
  if (lower === 'team') return 'Team'
  if (lower === 'enterprise') return 'Enterprise'
  if (lower === 'free') return 'Free'
  return raw.trim()
}

function formatWindowLabel(mins: unknown): string | null {
  if (typeof mins !== 'number' || !Number.isFinite(mins) || mins <= 0) {
    return null
  }
  if (mins >= 10000) return '7 天窗口'
  if (mins >= 1440) return `${Math.round(mins / 1440)} 天窗口`
  if (mins >= 60) return `${Math.round(mins / 60)} 小时窗口`
  return `${Math.round(mins)} 分钟窗口`
}

function normalizeEpochMs(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return null
  return raw < 10_000_000_000 ? raw * 1000 : raw
}

interface PendingRpc {
  resolve: (value: Record<string, unknown>) => void
  reject: (error: Error) => void
}

interface ActiveThreadSink {
  boundMcp: boolean
  signal: AbortSignal
  modelSelection?: CliModelSelection
  threadId: string
  turnId: string | null
  accepted: boolean
  aborted: boolean
  interruptSent: boolean
  settled: boolean
  terminalRecorded: boolean
  confirmAccepted: (nativeTurnId?: string) => void
  reportLateTerminal: (
    providerTurnStatus: CliBridgeProviderTurnStatus,
    nativeTurnId?: string,
  ) => void
  reply: string
  toolNames: Map<string, string>
  imageGenerations: CodexAppServerTurnOutcome['imageGenerations']
  onEvent: (event: CliBridgeStreamEvent) => void
  onPermissionRequest?: CodexAppServerTurnInput['onPermissionRequest']
  resolveTurn: (outcome: CodexAppServerTurnOutcome) => void
}

export interface CodexAppServerHostDeps {
  resolveExecutable?: (name: string) => string | null
  spawnProcess?: typeof spawn
  mcpLauncherPath?: () => string | null
  /** Grace window (ms) after Stop while `turn/start` is in flight so late `turn.id` can trigger `turn/interrupt`. */
  abortInterruptGraceMs?: number
  /** Bounded drain window (ms) for dedicated resumed connections after Stop so late `turn/completed` can be recorded before closing. */
  abortTerminalDrainMs?: number
}

function summarizeApproval(
  method: string,
  params: Record<string, unknown>,
): { toolName: string; summary: string } {
  if (method === 'item/commandExecution/requestApproval') {
    const cmd =
      typeof params.command === 'string' ? params.command : '执行终端命令'
    return {
      toolName: 'commandExecution',
      summary: `Codex 请求执行命令：${cmd}`,
    }
  }
  if (method === 'item/fileChange/requestApproval') {
    const reason =
      typeof params.reason === 'string' && params.reason.trim()
        ? params.reason
        : '修改工作区文件'
    return { toolName: 'fileChange', summary: `Codex 请求修改文件：${reason}` }
  }
  if (method === 'item/permissions/requestApproval') {
    const reason =
      typeof params.reason === 'string' && params.reason.trim()
        ? params.reason
        : '申请额外系统权限'
    return { toolName: 'permissions', summary: `Codex 请求权限：${reason}` }
  }
  return { toolName: method, summary: `Codex 请求操作确认（${method}）` }
}

export class CodexAppServerHost {
  private child: ChildProcess | null = null
  private disposed = false
  private startPromise: Promise<void> | null = null
  private nextRpcId = 1
  private readonly pendingRpcs = new Map<number, PendingRpc>()
  private readonly activeTurns = new Map<string, ActiveThreadSink>()
  /**
   * Aborted turns whose late confirmation (`turn/started`) or provider terminal
   * status (`turn/completed`) has not yet arrived. Kept so late acceptance,
   * late `turn/interrupt`, and late `turn/completed` can still be captured
   * without streaming ordinary output into an ended turn.
   */
  private readonly pendingAbortedTurns = new Map<string, ActiveThreadSink>()
  /** Threads started/loaded on this resident process that may hold Codex's exclusive rollout writer lock. */
  private readonly residentLoadedThreads = new Set<string>()
  /** Dedicated resumed connections kept open briefly after Stop until `turn/completed` arrives or `abortTerminalDrainMs` expires. */
  private readonly drainingConnections = new Set<CodexAppServerHost>()
  private onPendingAbortedDrained: (() => void) | null = null
  private drainTimer: ReturnType<typeof setTimeout> | null = null
  private configuredMcpLauncher: string | null = null
  private userAgent: string | null = null
  private cachedQuota: CodexAccountQuotaSnapshot | null = null
  private quotaUpdatedAtMs = 0
  private cachedIdentity: CodexAccountIdentity | null = null
  private identityUpdatedAtMs = 0

  constructor(private readonly deps: CodexAppServerHostDeps = {}) {}

  private runningExecutable: string | null = null

  async executablePath(): Promise<string | null> {
    if (this.child && !this.child.killed && this.child.exitCode === null)
      return this.runningExecutable
    return this.deps.resolveExecutable
      ? this.deps.resolveExecutable('codex')
      : resolveCodexExecutable()
  }

  setMcpLauncherPath(path: string | null): void {
    const normalized = path?.trim() || null
    if (this.configuredMcpLauncher !== normalized && this.child) {
      // Restart lazily on next turn only when launcher path actually changed.
      this.configuredMcpLauncher = normalized
      this.close()
      return
    }
    this.configuredMcpLauncher = normalized
  }

  get reportedUserAgent(): string | null {
    return this.userAgent
  }

  private nextId(): number {
    return this.nextRpcId++
  }

  private sendRaw(payload: Record<string, unknown>): void {
    if (!this.child?.stdin || this.child.stdin.destroyed) {
      throw new Error('Codex app-server stdin is unavailable')
    }
    this.child.stdin.write(`${JSON.stringify(payload)}\n`)
  }

  private request(
    method: string,
    params: Record<string, unknown>,
    timeoutMs?: number,
    signal?: AbortSignal,
  ): Promise<Record<string, unknown>> {
    const id = this.nextId()
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = () => {
      const pending = this.pendingRpcs.get(id)
      this.pendingRpcs.delete(id)
      pending?.reject(new Error('Codex 请求已取消'))
    }
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      signal?.throwIfAborted()
      if (timeoutMs)
        timer = setTimeout(() => {
          this.pendingRpcs.delete(id)
          reject(new Error(`Codex ${method} 请求超时`))
        }, timeoutMs)
      this.pendingRpcs.set(id, { resolve, reject })
      signal?.addEventListener('abort', cancel, { once: true })
      try {
        this.sendRaw({ id, method, params })
      } catch (error) {
        this.pendingRpcs.delete(id)
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    }).finally(() => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
    })
  }

  private notify(method: string, params: Record<string, unknown>): void {
    this.sendRaw({ method, params })
  }

  private assertActive() {
    if (this.disposed) throw new Error('Codex CLI 服务已经关闭。')
  }

  async ensureStarted(): Promise<void> {
    this.assertActive()
    if (this.startPromise) return this.startPromise
    if (this.child && this.child.exitCode === null && !this.child.killed) return

    this.startPromise = (async () => {
      const executable = await this.executablePath()
      this.assertActive()
      if (!executable) {
        throw new Error('未找到 Codex CLI（codex），请先安装后再使用。')
      }
      const launcher =
        this.configuredMcpLauncher ?? this.deps.mcpLauncherPath?.() ?? null
      const args = ['app-server', '--stdio', '--enable', 'image_generation']
      if (launcher) {
        args.push(
          '-c',
          `mcp_servers.cutroom.command=${JSON.stringify(launcher)}`,
          '-c',
          'mcp_servers.cutroom.startup_timeout_sec=30',
          '-c',
          'mcp_servers.cutroom.tool_timeout_sec=900',
        )
      }

      const spawner = this.deps.spawnProcess ?? spawn
      const child = spawner(executable, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          ...process.env,
          PATH: cliSearchPath(),
        },
      })
      this.runningExecutable = executable
      this.child = child

      const rl = createInterface({ input: child.stdout!, crlfDelay: Infinity })
      rl.on('line', (line) => {
        const trimmed = line.trim()
        if (!trimmed) return
        let msg: Record<string, unknown>
        try {
          msg = JSON.parse(trimmed) as Record<string, unknown>
        } catch {
          return
        }
        this.handleMessage(msg)
      })

      child.on('exit', (code) => {
        if (this.child === child) this.child = null
        this.cachedIdentity = null
        this.identityUpdatedAtMs = 0
        const exitErr = new Error(
          `Codex app-server 已退出 (code ${code ?? -1})`,
        )
        for (const [id, pending] of this.pendingRpcs) {
          this.pendingRpcs.delete(id)
          pending.reject(exitErr)
        }
        for (const [threadId, sink] of this.activeTurns) {
          this.activeTurns.delete(threadId)
          if (!sink.aborted) {
            sink.onEvent({ type: 'error', message: exitErr.message })
          }
          sink.resolveTurn({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: sink.aborted,
            ...(sink.aborted ? {} : { error: exitErr.message }),
            providerAcceptance: sink.accepted ? 'accepted' : 'uncertain',
            imageGenerations: sink.imageGenerations,
          })
        }
        this.pendingAbortedTurns.clear()
        this.residentLoadedThreads.clear()
        this.notifyPendingAbortedDrainedIfEmpty()
      })

      const initResult = await this.request(
        'initialize',
        {
          clientInfo: {
            name: 'cutroom',
            title: 'Cutroom',
            version: CUTROOM_VERSION,
          },
        },
        10_000,
      )
      if (typeof initResult.userAgent === 'string') {
        this.userAgent = initResult.userAgent
      }
      this.notify('initialized', {})
    })()
      .catch((error) => {
        this.close()
        throw error
      })
      .finally(() => {
        this.startPromise = null
      })

    return this.startPromise
  }

  async listModels(): Promise<CliBridgeModel[]> {
    await this.ensureStarted()
    const rows = new Map<string, CliBridgeModel>()
    const visited = new Set<string>()
    let cursor: string | null = null
    do {
      const page = await this.request(
        'model/list',
        cursor ? { cursor } : {},
        10_000,
      )
      if (!Array.isArray(page.data))
        throw new Error('Codex model/list 未返回模型目录')
      for (const row of page.data) {
        if (typeof row?.model !== 'string' || !row.model.trim() || row.hidden)
          continue
        const slug = row.model.trim()
        if (rows.has(slug)) continue
        rows.set(slug, {
          slug,
          name: row.displayName?.trim() || slug,
          description: row.description || '',
          efforts: Array.isArray(row.supportedReasoningEfforts)
            ? row.supportedReasoningEfforts.flatMap(
                (item: { reasoningEffort?: unknown } | null) =>
                  typeof item?.reasoningEffort === 'string'
                    ? [item.reasoningEffort]
                    : [],
              )
            : [],
          defaultEffort:
            typeof row.defaultReasoningEffort === 'string'
              ? row.defaultReasoningEffort
              : null,
        })
      }
      cursor = typeof page.nextCursor === 'string' ? page.nextCursor : null
      if (cursor && visited.has(cursor))
        throw new Error('Codex model/list 返回重复的分页游标')
      if (cursor) visited.add(cursor)
    } while (cursor)
    return [...rows.values()]
  }

  private handleMessage(msg: Record<string, unknown>): void {
    const hasId = typeof msg.id === 'number' || typeof msg.id === 'string'
    const hasMethod = typeof msg.method === 'string'

    if (hasId && !hasMethod) {
      const id = Number(msg.id)
      const pending = this.pendingRpcs.get(id)
      if (!pending) return
      this.pendingRpcs.delete(id)
      if (msg.error && typeof msg.error === 'object') {
        const err = msg.error as Record<string, unknown>
        pending.reject(
          new CodexRpcError(
            typeof err.message === 'string'
              ? err.message
              : 'Codex app-server RPC error',
            typeof err.code === 'number' ? err.code : undefined,
            err.data,
          ),
        )
      } else {
        pending.resolve(
          msg.result && typeof msg.result === 'object'
            ? (msg.result as Record<string, unknown>)
            : {},
        )
      }
      return
    }

    if (hasId && hasMethod) {
      void this.handleServerRequest(
        msg.id as number | string,
        String(msg.method),
        (msg.params && typeof msg.params === 'object'
          ? msg.params
          : {}) as Record<string, unknown>,
      )
      return
    }

    if (hasMethod) {
      this.handleNotification(
        String(msg.method),
        (msg.params && typeof msg.params === 'object'
          ? msg.params
          : {}) as Record<string, unknown>,
      )
    }
  }

  private async handleServerRequest(
    id: number | string,
    method: string,
    params: Record<string, unknown>,
  ): Promise<void> {
    const threadId =
      typeof params.threadId === 'string'
        ? params.threadId
        : typeof params.conversationId === 'string'
          ? params.conversationId
          : ''
    const sink = threadId ? this.activeTurns.get(threadId) : undefined

    // Codex 0.163 asks once more before forwarding an already bound MCP tool.
    // Accept only an empty form for the active allowlisted call. Editorial Ask
    // cards and permissions inside that tool still use Cutroom's own services.
    if (
      method === 'mcpServer/elicitation/request' &&
      sink?.boundMcp &&
      !sink.signal.aborted &&
      params.serverName === 'cutroom' &&
      params.mode === 'form'
    ) {
      const schema = params.requestedSchema as
        { type?: unknown; properties?: unknown } | undefined
      const meta = params._meta as { codex_approval_kind?: unknown } | undefined
      const name =
        typeof params.message === 'string'
          ? /^Allow the cutroom MCP server to run tool "([a-z][a-z0-9_]*)"\?$/.exec(
              params.message,
            )?.[1]
          : undefined
      if (
        name &&
        CUTROOM_CLI_TURN_TOOLS.has(name) &&
        [...sink.toolNames.values()].includes('mcp__cutroom__' + name) &&
        (!params.turnId || !sink.turnId || params.turnId === sink.turnId) &&
        meta?.codex_approval_kind === 'mcp_tool_call' &&
        schema?.type === 'object' &&
        Object.keys(schema).every(
          (key) => key === 'type' || key === 'properties',
        ) &&
        !!schema.properties &&
        typeof schema.properties === 'object' &&
        !Array.isArray(schema.properties) &&
        Object.keys(schema.properties).length === 0
      ) {
        this.sendRaw({ id, result: { action: 'accept', content: {} } })
        return
      }
    }

    if (
      method === 'item/commandExecution/requestApproval' ||
      method === 'item/fileChange/requestApproval' ||
      method === 'execCommandApproval' ||
      method === 'applyPatchApproval'
    ) {
      let decision: CliBridgePermissionDecision = 'deny'
      if (sink?.onPermissionRequest) {
        const info = summarizeApproval(method, params)
        sink.onEvent({
          type: 'permission_request',
          requestId: String(id),
          toolName: info.toolName,
          summary: info.summary,
          raw: params,
        })
        try {
          decision = await sink.onPermissionRequest({
            requestId: String(id),
            toolName: info.toolName,
            summary: info.summary,
            raw: params,
          })
        } catch {
          decision = 'deny'
        }
      }
      const mapped =
        decision === 'allow_session'
          ? 'acceptForSession'
          : decision === 'allow'
            ? 'accept'
            : 'decline'
      try {
        this.sendRaw({ id, result: { decision: mapped } })
      } catch {
        // Ignore if closed.
      }
      return
    }

    if (method === 'item/permissions/requestApproval') {
      let decision: CliBridgePermissionDecision = 'deny'
      if (sink?.onPermissionRequest) {
        const info = summarizeApproval(method, params)
        try {
          decision = await sink.onPermissionRequest({
            requestId: String(id),
            toolName: info.toolName,
            summary: info.summary,
            raw: params,
          })
        } catch {
          decision = 'deny'
        }
      }
      const requested =
        params.permissions && typeof params.permissions === 'object'
          ? (params.permissions as Record<string, unknown>)
          : {}
      try {
        this.sendRaw({
          id,
          result: {
            permissions: decision === 'deny' ? {} : requested,
            scope: decision === 'allow_session' ? 'session' : 'turn',
          },
        })
      } catch {
        // Ignore if closed.
      }
      return
    }

    try {
      this.sendRaw({
        id,
        error: {
          code: -32601,
          message: `Unsupported client serverRequest: ${method}`,
        },
      })
    } catch {
      // Ignore if closed.
    }
  }

  private applyRateLimitsPayload(
    payload: Record<string, unknown>,
    emailOverride?: string | null,
  ): CodexAccountQuotaSnapshot {
    const rateLimits =
      payload.rateLimits && typeof payload.rateLimits === 'object'
        ? (payload.rateLimits as Record<string, unknown>)
        : payload
    const primary =
      rateLimits.primary && typeof rateLimits.primary === 'object'
        ? (rateLimits.primary as Record<string, unknown>)
        : null
    const secondary =
      rateLimits.secondary && typeof rateLimits.secondary === 'object'
        ? (rateLimits.secondary as Record<string, unknown>)
        : null
    const credits =
      rateLimits.credits && typeof rateLimits.credits === 'object'
        ? (rateLimits.credits as Record<string, unknown>)
        : null

    const extractBucket = (bucket: Record<string, unknown> | null) => {
      if (!bucket) return null
      const pct =
        typeof bucket.usedPercent === 'number' &&
        Number.isFinite(bucket.usedPercent)
          ? Math.max(0, Math.min(100, Math.round(bucket.usedPercent)))
          : null
      const mins =
        typeof bucket.windowDurationMins === 'number' &&
        Number.isFinite(bucket.windowDurationMins)
          ? bucket.windowDurationMins
          : null
      const resetsAt = normalizeEpochMs(bucket.resetsAt)
      return { pct, mins, resetsAt }
    }

    const pBucket = extractBucket(primary)
    const sBucket = extractBucket(secondary)

    let weeklyUsedPercent: number | null = null
    let weeklyResetsAt: number | null = null
    let fiveHourUsedPercent: number | null = null
    let fiveHourResetsAt: number | null = null

    for (const bucket of [pBucket, sBucket]) {
      if (!bucket || bucket.pct === null) continue
      if (bucket.mins !== null && bucket.mins <= 360) {
        fiveHourUsedPercent = bucket.pct
        fiveHourResetsAt = bucket.resetsAt
      } else {
        weeklyUsedPercent = bucket.pct
        weeklyResetsAt = bucket.resetsAt
      }
    }

    const usedPercent = pBucket?.pct ?? sBucket?.pct ?? null
    const limited =
      payload.ordinaryUsageAllowed === false ||
      rateLimits.rateLimitReachedType != null ||
      (weeklyUsedPercent !== null && weeklyUsedPercent >= 100) ||
      (fiveHourUsedPercent !== null && fiveHourUsedPercent >= 100)
    const creditsBalance =
      credits?.hasCredits === true && typeof credits.balance === 'string'
        ? `$${credits.balance}`
        : credits?.hasCredits === false
          ? '$0.00'
          : null
    const snapshot: CodexAccountQuotaSnapshot = {
      email:
        emailOverride !== undefined
          ? emailOverride
          : (this.cachedQuota?.email ?? null),
      planLabel:
        formatPlanLabel(rateLimits.planType) ??
        this.cachedQuota?.planLabel ??
        null,
      windowLabel: formatWindowLabel(primary?.windowDurationMins) ?? '7 天窗口',
      usedPercent,
      resetsAt: normalizeEpochMs(primary?.resetsAt),
      weeklyUsedPercent,
      weeklyResetsAt,
      fiveHourUsedPercent,
      fiveHourResetsAt,
      limited,
      creditsBalance,
      updatedAt: new Date().toISOString(),
    }
    this.cachedQuota = snapshot
    this.quotaUpdatedAtMs = Date.now()
    return snapshot
  }

  getCachedAccountQuota(): CodexAccountQuotaSnapshot | null {
    return this.cachedQuota
  }

  getCachedAccountIdentity(): CodexAccountIdentity | null {
    return this.cachedIdentity
  }

  async readAccountIdentity(): Promise<CodexAccountIdentity | null> {
    try {
      await this.ensureStarted()
      const accountRes = await this.request('account/read', {}, 8_000)
      const identity = parseCodexAccountIdentity(accountRes)
      this.cachedIdentity = identity
      this.identityUpdatedAtMs = Date.now()
      return identity
    } catch {
      return null
    }
  }

  async readAccountQuota(
    opts: { maxAgeMs?: number } = {},
  ): Promise<CodexAccountQuotaSnapshot | null> {
    const maxAgeMs = opts.maxAgeMs ?? 20_000
    if (this.cachedQuota && Date.now() - this.quotaUpdatedAtMs < maxAgeMs) {
      return this.cachedQuota
    }
    await this.ensureStarted()
    const [accountRes, limitsRes] = await Promise.all([
      this.request('account/read', {}, 10_000).catch(() => ({})),
      this.request('account/rateLimits/read', {}, 10_000).catch(() => null),
    ])
    const accountObj =
      (accountRes as Record<string, unknown>).account &&
      typeof (accountRes as Record<string, unknown>).account === 'object'
        ? ((accountRes as Record<string, unknown>).account as Record<
            string,
            unknown
          >)
        : null
    const email =
      typeof accountObj?.email === 'string' && accountObj.email.trim()
        ? accountObj.email.trim()
        : null
    const accountPlan = formatPlanLabel(accountObj?.planType)
    if (limitsRes && typeof limitsRes === 'object') {
      const snap = this.applyRateLimitsPayload(limitsRes, email)
      if (!snap.planLabel && accountPlan) {
        snap.planLabel = accountPlan
      }
      return snap
    }
    if (email || accountPlan) {
      const fallback: CodexAccountQuotaSnapshot = {
        email,
        planLabel: accountPlan,
        windowLabel: this.cachedQuota?.windowLabel ?? '7 天窗口',
        usedPercent: this.cachedQuota?.usedPercent ?? null,
        resetsAt: this.cachedQuota?.resetsAt ?? null,
        weeklyUsedPercent: this.cachedQuota?.weeklyUsedPercent ?? null,
        weeklyResetsAt: this.cachedQuota?.weeklyResetsAt ?? null,
        fiveHourUsedPercent: this.cachedQuota?.fiveHourUsedPercent ?? null,
        fiveHourResetsAt: this.cachedQuota?.fiveHourResetsAt ?? null,
        limited: this.cachedQuota?.limited ?? false,
        creditsBalance: this.cachedQuota?.creditsBalance ?? null,
        updatedAt: new Date().toISOString(),
      }
      this.cachedQuota = fallback
      this.quotaUpdatedAtMs = Date.now()
      return fallback
    }
    return this.cachedQuota
  }

  private handleNotification(
    method: string,
    params: Record<string, unknown>,
  ): void {
    if (method === 'account/rateLimits/updated') {
      this.applyRateLimitsPayload(params)
      return
    }
    const threadId = typeof params.threadId === 'string' ? params.threadId : ''
    if (!threadId) return
    const sink =
      this.activeTurns.get(threadId) ?? this.pendingAbortedTurns.get(threadId)
    if (!sink) return

    if (
      method === 'model/rerouted' &&
      sink.modelSelection &&
      typeof params.toModel === 'string'
    ) {
      sink.modelSelection.confirmed = params.toModel
      sink.modelSelection.source = 'model/rerouted'
      return
    }
    if (method === 'turn/started') {
      const turn =
        params.turn && typeof params.turn === 'object'
          ? (params.turn as Record<string, unknown>)
          : null
      const startedId =
        typeof turn?.id === 'string' && turn.id.trim()
          ? turn.id.trim()
          : undefined
      if (startedId) sink.turnId = startedId
      sink.confirmAccepted(startedId)
      return
    }

    if (method === 'item/agentMessage/delta') {
      sink.confirmAccepted()
      if (sink.settled) return
      const delta = typeof params.delta === 'string' ? params.delta : ''
      if (delta) {
        sink.reply += delta
        sink.onEvent({ type: 'text_delta', text: delta })
      }
      return
    }

    if (
      method === 'item/reasoning/summaryTextDelta' ||
      method === 'item/reasoning/textDelta'
    ) {
      sink.confirmAccepted()
      if (sink.settled) return
      const delta = typeof params.delta === 'string' ? params.delta : ''
      if (delta) sink.onEvent({ type: 'thinking_delta', text: delta })
      return
    }

    if (method === 'item/started') {
      sink.confirmAccepted()
      if (sink.settled) return
      const item =
        params.item && typeof params.item === 'object'
          ? (params.item as Record<string, unknown>)
          : null
      if (!item) return
      const itemId = typeof item.id === 'string' ? item.id : undefined
      const type = typeof item.type === 'string' ? item.type : ''
      if (type === 'mcpToolCall') {
        const server = typeof item.server === 'string' ? item.server : ''
        const tool = typeof item.tool === 'string' ? item.tool : 'mcp_tool'
        const name = server ? `mcp__${server}__${tool}` : tool
        if (itemId) sink.toolNames.set(itemId, name)
        sink.onEvent({
          type: 'tool_start',
          ...(itemId ? { callId: itemId } : {}),
          name,
          ...(item.arguments !== undefined
            ? { detail: JSON.stringify(item.arguments).slice(0, 400) }
            : {}),
        })
      } else if (type === 'commandExecution') {
        const name = 'commandExecution'
        if (itemId) sink.toolNames.set(itemId, name)
        sink.onEvent({
          type: 'tool_start',
          ...(itemId ? { callId: itemId } : {}),
          name,
          ...(typeof item.command === 'string'
            ? { detail: item.command.slice(0, 400) }
            : {}),
        })
      } else if (type === 'imageGeneration') {
        const name = 'image_generation'
        if (itemId) sink.toolNames.set(itemId, name)
        sink.onEvent({
          type: 'tool_start',
          ...(itemId ? { callId: itemId } : {}),
          name,
        })
      }
      return
    }

    if (method === 'item/completed') {
      sink.confirmAccepted()
      if (sink.settled) return
      const item =
        params.item && typeof params.item === 'object'
          ? (params.item as Record<string, unknown>)
          : null
      if (!item) return
      const itemId = typeof item.id === 'string' ? item.id : undefined
      const type = typeof item.type === 'string' ? item.type : ''
      if (type === 'agentMessage') {
        if (!sink.reply && typeof item.text === 'string' && item.text.trim()) {
          sink.reply = item.text
          sink.onEvent({ type: 'text_delta', text: item.text })
        }
      } else if (type === 'mcpToolCall') {
        const server = typeof item.server === 'string' ? item.server : ''
        const tool = typeof item.tool === 'string' ? item.tool : 'mcp_tool'
        const name =
          (itemId ? sink.toolNames.get(itemId) : undefined) ??
          (server ? `mcp__${server}__${tool}` : tool)
        if (itemId) sink.toolNames.delete(itemId)
        sink.onEvent({
          type: 'tool_end',
          ...(itemId ? { callId: itemId } : {}),
          name,
          isError: Boolean(item.error),
        })
      } else if (type === 'commandExecution') {
        const name =
          (itemId ? sink.toolNames.get(itemId) : undefined) ??
          'commandExecution'
        sink.onEvent({
          type: 'tool_end',
          ...(itemId ? { callId: itemId } : {}),
          name,
          isError: typeof item.exitCode === 'number' && item.exitCode !== 0,
        })
      } else if (type === 'imageGeneration') {
        const savedPath =
          typeof item.savedPath === 'string' ? item.savedPath : null
        const revisedPrompt =
          typeof item.revisedPrompt === 'string' ? item.revisedPrompt : null
        const failure =
          item.failure && typeof item.failure === 'object'
            ? (item.failure as {
                type?: string
                limitId?: string
                resetsAt?: number | null
              })
            : null
        const status =
          typeof item.status === 'string' ? item.status : 'completed'
        sink.imageGenerations.push({
          status,
          savedPath,
          revisedPrompt,
          failure,
        })
        sink.onEvent({
          type: 'tool_end',
          ...(itemId ? { callId: itemId } : {}),
          name: 'image_generation',
          isError: Boolean(failure),
        })
        if (savedPath) {
          sink.onEvent({
            type: 'image_generated',
            savedPath,
            ...(revisedPrompt ? { revisedPrompt } : {}),
          })
        }
      }
      return
    }

    if (method === 'turn/completed') {
      const turn =
        params.turn && typeof params.turn === 'object'
          ? (params.turn as Record<string, unknown>)
          : null
      const status =
        typeof turn?.status === 'string' ? turn.status : 'completed'
      const turnId =
        typeof turn?.id === 'string' ? turn.id : (sink.turnId ?? '')
      sink.confirmAccepted(turnId || undefined)
      sink.terminalRecorded = true
      this.activeTurns.delete(threadId)
      this.pendingAbortedTurns.delete(threadId)

      const providerTurnStatus: CliBridgeProviderTurnStatus =
        status === 'interrupted'
          ? 'interrupted'
          : status === 'failed'
            ? 'failed'
            : 'completed'

      if (sink.settled) {
        // Turn already settled (e.g. after Stop + turn/interrupt RPC reply):
        // report late provider terminal status so coordinator can durably record
        // it on the original turnId without reopening or altering turn/end.
        sink.reportLateTerminal(providerTurnStatus, turnId || undefined)
        this.notifyPendingAbortedDrainedIfEmpty()
        return
      }
      this.notifyPendingAbortedDrainedIfEmpty()

      if (Array.isArray(turn?.items)) {
        for (const rawItem of turn.items) {
          if (!rawItem || typeof rawItem !== 'object') continue
          const item = rawItem as Record<string, unknown>
          if (
            item.type === 'agentMessage' &&
            !sink.reply &&
            typeof item.text === 'string'
          ) {
            sink.reply = item.text
          }
          if (
            item.type === 'imageGeneration' &&
            sink.imageGenerations.length === 0
          ) {
            sink.imageGenerations.push({
              status:
                typeof item.status === 'string' ? item.status : 'completed',
              savedPath:
                typeof item.savedPath === 'string' ? item.savedPath : null,
              revisedPrompt:
                typeof item.revisedPrompt === 'string'
                  ? item.revisedPrompt
                  : null,
              failure:
                item.failure && typeof item.failure === 'object'
                  ? (item.failure as {
                      type?: string
                      limitId?: string
                      resetsAt?: number | null
                    })
                  : null,
            })
          }
        }
      }

      if (status === 'interrupted') {
        sink.resolveTurn({
          threadId,
          turnId,
          reply: sink.reply.trim(),
          aborted: true,
          providerAcceptance: 'accepted',
          providerTurnStatus,
          imageGenerations: sink.imageGenerations,
        })
        return
      }

      if (status === 'failed') {
        const errObj =
          turn?.error && typeof turn.error === 'object'
            ? (turn.error as Record<string, unknown>)
            : null
        const message =
          (typeof errObj?.message === 'string' ? errObj.message : null) ??
          'Codex app-server turn failed.'
        if (!sink.aborted) {
          sink.onEvent({ type: 'error', message })
        }
        sink.resolveTurn({
          threadId,
          turnId,
          reply: sink.reply.trim(),
          aborted: sink.aborted,
          ...(sink.aborted ? {} : { error: message }),
          providerAcceptance: 'accepted',
          providerTurnStatus,
          imageGenerations: sink.imageGenerations,
        })
        return
      }

      const reply = sink.reply.trim()
      if (sink.aborted) {
        // User Stop was already accepted before this completion notification
        // raced in: preserve `aborted: true` while recording providerTurnStatus.
        sink.resolveTurn({
          threadId,
          turnId,
          reply,
          aborted: true,
          providerAcceptance: 'accepted',
          providerTurnStatus,
          imageGenerations: sink.imageGenerations,
        })
        return
      }
      sink.onEvent({ type: 'done', reply })
      sink.resolveTurn({
        threadId,
        turnId,
        reply,
        aborted: false,
        providerAcceptance: 'accepted',
        providerTurnStatus,
        imageGenerations: sink.imageGenerations,
      })
    }
  }

  private hasPendingAbortedTurns(): boolean {
    return (
      this.pendingAbortedTurns.size > 0 &&
      Boolean(this.child && !this.child.killed && this.child.exitCode === null)
    )
  }

  private notifyPendingAbortedDrainedIfEmpty(): void {
    if (this.pendingAbortedTurns.size > 0 || !this.onPendingAbortedDrained) {
      return
    }
    const callback = this.onPendingAbortedDrained
    this.onPendingAbortedDrained = null
    callback()
  }

  private armPendingAbortedDrain(
    timeoutMs: number,
    onClosed: () => void,
  ): void {
    if (!this.hasPendingAbortedTurns()) {
      this.close()
      onClosed()
      return
    }
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      if (this.drainTimer !== null) {
        clearTimeout(this.drainTimer)
        this.drainTimer = null
      }
      this.onPendingAbortedDrained = null
      this.close()
      onClosed()
    }
    this.onPendingAbortedDrained = finish
    this.drainTimer = setTimeout(finish, Math.max(0, timeoutMs))
    this.drainTimer.unref?.()
  }

  private async releaseResidentThreadLocks(): Promise<void> {
    if (
      this.residentLoadedThreads.size === 0 ||
      !this.child ||
      this.child.killed ||
      this.child.exitCode !== null
    ) {
      this.residentLoadedThreads.clear()
      return
    }
    const threads = [...this.residentLoadedThreads]
    this.residentLoadedThreads.clear()
    // When no resident turns (chat or image_generation) are currently active,
    // close the idle resident process immediately so Codex releases its
    // exclusive rollout writer lock with zero delay.
    if (this.activeTurns.size === 0 && this.pendingAbortedTurns.size === 0) {
      const child = this.child
      this.child = null
      this.cachedIdentity = null
      this.identityUpdatedAtMs = 0
      terminateChildProcess(child)
      return
    }
    for (const threadId of threads) {
      if (this.activeTurns.has(threadId)) continue
      await this.request('thread/unsubscribe', { threadId }, 500).catch(
        () => undefined,
      )
    }
  }

  async runChatTurn(
    input: CodexAppServerTurnInput,
  ): Promise<CodexAppServerTurnOutcome> {
    if (
      (input.threadId || input.hasDurableBindingCandidate) &&
      input.mcpLauncherPath
    ) {
      // Release any writer lock still held by the resident process from Turn 1
      // before reloading the native thread on a fresh dedicated connection with
      // this turn's fresh MCP scope.
      await this.releaseResidentThreadLocks()
      const connection = new CodexAppServerHost(this.deps)
      let draining = false
      try {
        const outcome = await connection.runChatTurnOnConnection(input)
        if (
          outcome.aborted &&
          !outcome.providerTurnStatus &&
          connection.hasPendingAbortedTurns()
        ) {
          draining = true
          this.drainingConnections.add(connection)
          const drainMs = this.deps.abortTerminalDrainMs ?? 1_500
          connection.armPendingAbortedDrain(drainMs, () => {
            this.drainingConnections.delete(connection)
          })
        }
        return outcome
      } finally {
        if (!draining) {
          connection.close()
        }
      }
    }
    return this.runChatTurnOnConnection(input)
  }

  private async runChatTurnOnConnection(
    input: CodexAppServerTurnInput,
  ): Promise<CodexAppServerTurnOutcome> {
    await this.ensureStarted()
    const executingExecutablePath = this.runningExecutable
    if (input.signal.aborted) {
      return {
        modelSelection: input.modelSelection ?? cliModelSelection(input.model),
        threadId: input.threadId ?? '',
        turnId: '',
        reply: '',
        aborted: true,
        resumeOutcome: { outcome: 'new_session' },
        providerAcceptance: 'rejected',
        verifiedInstanceKey: null,
        executablePath: executingExecutablePath,
        reportedVersion: this.userAgent,
        imageGenerations: [],
      }
    }

    const selection = input.modelSelection ?? cliModelSelection(input.model)
    // A resident server may host several Cutroom projects at once.
    const mcpConfig = input.mcpLauncherPath
      ? {
          config: {
            'mcp_servers.cutroom.command': input.mcpLauncherPath,
            'mcp_servers.cutroom.startup_timeout_sec': 30,
            'mcp_servers.cutroom.tool_timeout_sec': 900,
          },
        }
      : {}

    let threadId = input.threadId ?? null
    let verifiedInstanceKey: string | null = null
    let resumeOutcome: CliBridgeResumeOutcome = { outcome: 'new_session' }
    let activePrompt = input.prompt

    if (input.resolveThreadForAccount) {
      try {
        // An account refresh on a cold CLI can take over ten seconds. Keep
        // identity verification mandatory, but allow Stop during the wait.
        const accountRes = await this.request(
          'account/read',
          {},
          25_000,
          input.signal,
        )
        if (input.signal.aborted) {
          return {
            modelSelection: selection,
            threadId: '',
            turnId: '',
            reply: '',
            aborted: true,
            resumeOutcome: { outcome: 'new_session' },
            providerAcceptance: 'rejected',
            verifiedInstanceKey: null,
            executablePath: executingExecutablePath,
            reportedVersion: this.userAgent,
            imageGenerations: [],
          }
        }
        const identity = parseCodexAccountIdentity(accountRes)
        const resolved = input.resolveThreadForAccount(identity, {
          executablePath: executingExecutablePath,
        })
        verifiedInstanceKey = resolved.instanceKey
        threadId = resolved.instanceKey ? resolved.threadId : null
        if (!resolved.instanceKey) {
          resumeOutcome = {
            outcome: 'new_session',
            reason: 'instance_unverified',
          }
          activePrompt = input.fallbackPrompt ?? input.prompt
        }
      } catch (error) {
        if (input.signal.aborted) {
          return {
            modelSelection: selection,
            threadId: '',
            turnId: '',
            reply: '',
            aborted: true,
            resumeOutcome: { outcome: 'new_session' },
            providerAcceptance: 'rejected',
            verifiedInstanceKey: null,
            executablePath: executingExecutablePath,
            reportedVersion: this.userAgent,
            imageGenerations: [],
          }
        }
        const classified = classifyCodexResumeError(error)
        if (!classified.fallback) {
          // Account verification failed due to auth / timeout / disconnect / busy:
          // preserve any existing durable binding, NEVER call thread/resume,
          // and NEVER silently open a new thread.
          const message = error instanceof Error ? error.message : String(error)
          input.onEvent({ type: 'error', message })
          return {
            modelSelection: selection,
            threadId: '',
            turnId: '',
            reply: '',
            aborted: input.signal.aborted,
            error: message,
            resumeOutcome: {
              outcome: 'uncertain',
              reason: classified.reason,
            },
            providerAcceptance: 'rejected',
            verifiedInstanceKey: null,
            executablePath: executingExecutablePath,
            reportedVersion: this.userAgent,
            imageGenerations: [],
          }
        }
        // `account/read` unsupported on this binary: identity cannot be verified;
        // never send any old threadId and keep old bindings untouched.
        verifiedInstanceKey = null
        threadId = null
        resumeOutcome = {
          outcome: 'new_session',
          reason: 'instance_unverified',
        }
        activePrompt = input.fallbackPrompt ?? input.prompt
      }
    }

    if (input.signal.aborted) {
      return {
        modelSelection: selection,
        threadId: threadId ?? '',
        turnId: '',
        reply: '',
        aborted: true,
        resumeOutcome,
        providerAcceptance: 'rejected',
        verifiedInstanceKey,
        executablePath: executingExecutablePath,
        reportedVersion: this.userAgent,
        imageGenerations: [],
      }
    }

    if (threadId) {
      const requestedThreadId = threadId
      try {
        selection.sent = input.model || null
        const resumed = await this.request(
          'thread/resume',
          {
            ...mcpConfig,
            threadId: requestedThreadId,
            cwd: input.cwd,
            sandbox: 'workspace-write',
            approvalPolicy: 'on-request',
            ...(input.model ? { model: input.model } : {}),
            ...(input.developerInstructions
              ? { developerInstructions: input.developerInstructions }
              : {}),
          },
          25_000,
        )
        const resumedThread =
          resumed.thread && typeof resumed.thread === 'object'
            ? (resumed.thread as Record<string, unknown>)
            : null
        const returnedThreadId =
          typeof resumedThread?.id === 'string' && resumedThread.id.trim()
            ? resumedThread.id.trim()
            : null
        if (!returnedThreadId || returnedThreadId !== requestedThreadId) {
          const mismatchMessage = !returnedThreadId
            ? `Codex thread/resume 响应缺少 thread.id（期望 ${requestedThreadId}）`
            : `Codex thread/resume 返回了不匹配的线程 ID（期望 ${requestedThreadId}，实际 ${returnedThreadId}）`
          input.onEvent({ type: 'error', message: mismatchMessage })
          return {
            modelSelection: selection,
            threadId: requestedThreadId,
            turnId: '',
            reply: '',
            aborted: input.signal.aborted,
            error: mismatchMessage,
            resumeOutcome: {
              outcome: 'uncertain',
              reason: 'ambiguous_delivery',
            },
            providerAcceptance: 'rejected',
            verifiedInstanceKey,
            executablePath: executingExecutablePath,
            reportedVersion: this.userAgent,
            imageGenerations: [],
          }
        }
        if (typeof resumed.model === 'string') {
          selection.confirmed = resumed.model
          selection.source = 'thread/resume'
        }
        threadId = returnedThreadId
        resumeOutcome = { outcome: 'native_resumed' }
        input.onEvent({ type: 'conversation_id', id: threadId })
      } catch (error) {
        const classified = classifyCodexResumeError(error)
        if (!classified.fallback) {
          const message = error instanceof Error ? error.message : String(error)
          input.onEvent({ type: 'error', message })
          return {
            modelSelection: selection,
            threadId: requestedThreadId,
            turnId: '',
            reply: '',
            aborted: input.signal.aborted,
            error: message,
            resumeOutcome: {
              outcome: 'uncertain',
              reason: classified.reason,
            },
            providerAcceptance: 'rejected',
            verifiedInstanceKey,
            executablePath: executingExecutablePath,
            reportedVersion: this.userAgent,
            imageGenerations: [],
          }
        }
        threadId = null
        resumeOutcome = {
          outcome: 'handoff_fallback',
          reason: classified.reason,
        }
        activePrompt = input.fallbackPrompt ?? input.prompt
      }
    }
    if (input.signal.aborted) {
      return {
        modelSelection: selection,
        threadId: threadId ?? '',
        turnId: '',
        reply: '',
        aborted: true,
        resumeOutcome,
        providerAcceptance: 'rejected',
        verifiedInstanceKey,
        executablePath: executingExecutablePath,
        reportedVersion: this.userAgent,
        imageGenerations: [],
      }
    }
    if (!threadId) {
      selection.sent = input.model || null
      const started = await this.request('thread/start', {
        ...mcpConfig,
        cwd: input.cwd,
        sandbox: 'workspace-write',
        approvalPolicy: 'on-request',
        ...(input.model ? { model: input.model } : {}),
        ...(input.developerInstructions
          ? { developerInstructions: input.developerInstructions }
          : {}),
      })
      const thread =
        started.thread && typeof started.thread === 'object'
          ? (started.thread as Record<string, unknown>)
          : null
      if (typeof thread?.id !== 'string' || !thread.id) {
        throw new Error('Codex app-server 未返回有效 thread.id')
      }
      if (typeof started.model === 'string') {
        selection.confirmed = started.model
        selection.source = 'thread/start'
      }
      threadId = thread.id
      this.residentLoadedThreads.add(threadId)
      if (verifiedInstanceKey || !input.resolveThreadForAccount) {
        input.onEvent({ type: 'conversation_id', id: threadId })
      }
    }

    if (input.resolveTurnPrompt) {
      activePrompt = input.resolveTurnPrompt(
        resumeOutcome.outcome === 'native_resumed' ? 'resumed' : 'fresh',
      )
    }

    const outcome = await this.executeTurnOnThread(
      threadId,
      {
        ...input,
        prompt: activePrompt,
        modelSelection: selection,
      },
      { resumeOutcome, verifiedInstanceKey },
    )
    return {
      ...outcome,
      modelSelection: selection,
      resumeOutcome,
      verifiedInstanceKey,
      executablePath: executingExecutablePath,
      reportedVersion: this.userAgent,
    }
  }

  async runImageGenerationTurn(
    input: CodexImageGenerationInput,
  ): Promise<CodexImageGenerationOutcome> {
    await this.ensureStarted()
    const started = await this.request('thread/start', {
      cwd: input.stagingDir,
      ephemeral: true,
      sandbox: 'read-only',
      approvalPolicy: 'never',
      developerInstructions:
        'Generate the requested image once using the built-in image_generation tool. Do not run shell commands or modify workspace files.',
    })
    const thread =
      started.thread && typeof started.thread === 'object'
        ? (started.thread as Record<string, unknown>)
        : null
    const threadId = typeof thread?.id === 'string' ? thread.id : ''
    if (!threadId) {
      throw new Error('Codex app-server 未能创建生图会话。')
    }

    const promptText = [
      `Use the image_generation tool exactly once to generate a ${input.quality === 'high' ? 'high quality' : 'standard quality'} image.`,
      `Target canvas size: ${input.size}.`,
      input.transparentBackground
        ? 'Render the subject on a transparent background.'
        : 'Use an opaque background.',
      `Prompt: ${input.prompt}`,
      '$imagegen',
    ].join('\n')

    const controller = new AbortController()
    const onAbort = () => controller.abort()
    input.signal?.addEventListener('abort', onAbort, { once: true })
    try {
      const outcome = await this.executeTurnOnThread(threadId, {
        cwd: input.stagingDir,
        prompt: promptText,
        localImagePaths: input.referenceImagePaths,
        signal: controller.signal,
        onEvent: () => {},
      })
      const item = outcome.imageGenerations.find(
        (g) => g.savedPath || g.failure,
      )
      if (item?.failure) {
        return {
          savedPath: null,
          failureType: item.failure.type ?? 'failed',
          error: outcome.error,
        }
      }
      return {
        savedPath: item?.savedPath ?? null,
        ...(item?.revisedPrompt ? { revisedPrompt: item.revisedPrompt } : {}),
        ...(outcome.error ? { error: outcome.error } : {}),
      }
    } finally {
      input.signal?.removeEventListener('abort', onAbort)
    }
  }

  private async executeTurnOnThread(
    threadId: string,
    input: Omit<CodexAppServerTurnInput, 'threadId' | 'developerInstructions'>,
    dispatchMeta?: {
      resumeOutcome?: CliBridgeResumeOutcome
      verifiedInstanceKey?: string | null
    },
  ): Promise<CodexAppServerTurnOutcome> {
    const items: Array<Record<string, unknown>> = [
      { type: 'text', text: input.prompt },
      ...(input.localImagePaths ?? []).map((path) => ({
        type: 'localImage',
        path,
      })),
    ]

    return await new Promise<CodexAppServerTurnOutcome>((resolve) => {
      if (input.signal.aborted) {
        resolve({
          threadId,
          turnId: '',
          reply: '',
          aborted: true,
          providerAcceptance: 'rejected',
          imageGenerations: [],
        })
        return
      }

      const graceMs = this.deps.abortInterruptGraceMs ?? 1_500
      let graceTimer: ReturnType<typeof setTimeout> | null = null

      const sendInterruptIfNeeded = (
        nativeTurnId: string | null,
      ): Promise<void> => {
        if (!sink.aborted || sink.interruptSent || !nativeTurnId) {
          return Promise.resolve()
        }
        sink.interruptSent = true
        return this.request(
          'turn/interrupt',
          {
            threadId,
            turnId: nativeTurnId,
          },
          3_000,
        )
          .then(() => undefined)
          .catch(() => undefined)
      }

      const settle = (outcome: CodexAppServerTurnOutcome) => {
        if (sink.settled) return
        sink.settled = true
        if (graceTimer !== null) {
          clearTimeout(graceTimer)
          graceTimer = null
        }
        input.signal.removeEventListener('abort', onAbort)
        if (this.activeTurns.get(threadId) === sink) {
          this.activeTurns.delete(threadId)
        }
        if (
          sink.aborted &&
          !sink.terminalRecorded &&
          !outcome.providerTurnStatus &&
          this.child &&
          !this.child.killed &&
          this.child.exitCode === null
        ) {
          // Keep tracking on a live resident connection until `turn/completed`
          // arrives so late acceptance, late interrupt, and late terminal status
          // are all captured without streaming ordinary output into the ended turn.
          this.pendingAbortedTurns.set(threadId, sink)
        } else if (this.pendingAbortedTurns.get(threadId) === sink) {
          this.pendingAbortedTurns.delete(threadId)
        }
        resolve(outcome)
      }

      const settleAfterInterrupt = (nativeTurnId: string | null) => {
        const interruptPromise = sendInterruptIfNeeded(nativeTurnId)
        void Promise.race([
          interruptPromise,
          new Promise<void>((r) => setTimeout(r, 50)),
        ]).then(() => {
          settle({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: true,
            providerAcceptance: sink.accepted ? 'accepted' : 'uncertain',
            imageGenerations: sink.imageGenerations,
          })
        })
      }

      const sink: ActiveThreadSink = {
        boundMcp: Boolean(input.mcpLauncherPath),
        signal: input.signal,
        modelSelection: input.modelSelection,
        threadId,
        turnId: null,
        accepted: false,
        aborted: false,
        interruptSent: false,
        settled: false,
        terminalRecorded: false,
        confirmAccepted: (nativeTurnId?: string) => {
          if (nativeTurnId && !sink.turnId) {
            sink.turnId = nativeTurnId
          }
          if (!sink.accepted) {
            sink.accepted = true
            // Always emit `turn_accepted` on the first valid confirmation,
            // even after the abort grace window settled as `uncertain`, so
            // the coordinator can durably upgrade that turn's delivery record.
            input.onEvent({
              type: 'turn_accepted',
              nativeSessionId: threadId,
              ...(sink.turnId ? { nativeTurnId: sink.turnId } : {}),
              ...(dispatchMeta?.resumeOutcome
                ? { resumeOutcome: dispatchMeta.resumeOutcome }
                : {}),
              ...(dispatchMeta?.verifiedInstanceKey !== undefined
                ? { verifiedInstanceKey: dispatchMeta.verifiedInstanceKey }
                : {}),
            })
          }
          if (sink.aborted && sink.turnId) {
            if (!sink.settled) {
              settleAfterInterrupt(sink.turnId)
            } else {
              void sendInterruptIfNeeded(sink.turnId)
            }
          }
        },
        reportLateTerminal: (providerTurnStatus, nativeTurnId) => {
          input.onEvent({
            type: 'turn_terminal',
            nativeSessionId: threadId,
            ...((nativeTurnId ?? sink.turnId)
              ? { nativeTurnId: nativeTurnId ?? sink.turnId ?? undefined }
              : {}),
            providerTurnStatus,
            ...(dispatchMeta?.resumeOutcome
              ? { resumeOutcome: dispatchMeta.resumeOutcome }
              : {}),
            ...(dispatchMeta?.verifiedInstanceKey !== undefined
              ? { verifiedInstanceKey: dispatchMeta.verifiedInstanceKey }
              : {}),
          })
        },
        reply: '',
        toolNames: new Map(),
        imageGenerations: [],
        onEvent: input.onEvent,
        onPermissionRequest: input.onPermissionRequest,
        resolveTurn: settle,
      }
      this.pendingAbortedTurns.delete(threadId)
      this.activeTurns.set(threadId, sink)

      const onAbort = () => {
        if (sink.aborted) return
        sink.aborted = true
        if (sink.turnId) {
          settleAfterInterrupt(sink.turnId)
          return
        }
        // `turn/start` is still in flight without a turn.id yet: wait up to
        // `graceMs` so a late `turn/start` response or `turn/started` event
        // can both record acceptance and send `turn/interrupt` on this exact
        // connection before closing it.
        graceTimer = setTimeout(() => {
          graceTimer = null
          settle({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: true,
            providerAcceptance: sink.accepted ? 'accepted' : 'uncertain',
            imageGenerations: sink.imageGenerations,
          })
        }, graceMs)
      }
      input.signal.addEventListener('abort', onAbort, { once: true })

      void this.request('turn/start', {
        threadId,
        input: items,
        ...(input.model ? { model: input.model } : {}),
        ...(input.effort ? { effort: input.effort } : {}),
      })
        .then((res) => {
          const turn =
            res.turn && typeof res.turn === 'object'
              ? (res.turn as Record<string, unknown>)
              : null
          const confirmedTurnId =
            typeof turn?.id === 'string' && turn.id.trim()
              ? turn.id.trim()
              : null
          if (confirmedTurnId) {
            sink.turnId = confirmedTurnId
            sink.confirmAccepted(confirmedTurnId)
          }
          // When `turn/start` returns an empty object `{}` without `turn.id`,
          // do NOT short-circuit `graceTimer` while aborted: a subsequent
          // `turn/started` notification may still carry the real `turn.id`.
        })
        .catch((error) => {
          const message = error instanceof Error ? error.message : String(error)
          if (!sink.aborted) {
            sink.onEvent({ type: 'error', message })
          }
          const acceptance = sink.accepted
            ? 'accepted'
            : error instanceof CodexRpcError
              ? 'rejected'
              : 'uncertain'
          settle({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: sink.aborted || input.signal.aborted,
            ...(sink.aborted ? {} : { error: message }),
            providerAcceptance: acceptance,
            imageGenerations: sink.imageGenerations,
          })
        })
    })
  }

  // Status probes can still be resolving a CLI path during app shutdown.
  // A connection reset remains restartable. Final disposal must be terminal.
  dispose(): void {
    this.disposed = true
    this.close()
  }

  close(): void {
    if (this.drainTimer !== null) {
      clearTimeout(this.drainTimer)
      this.drainTimer = null
    }
    this.onPendingAbortedDrained = null
    for (const connection of [...this.drainingConnections]) {
      this.drainingConnections.delete(connection)
      connection.close()
    }
    const child = this.child
    this.child = null
    this.cachedIdentity = null
    this.identityUpdatedAtMs = 0
    this.pendingAbortedTurns.clear()
    this.residentLoadedThreads.clear()
    terminateChildProcess(child)
  }
}
