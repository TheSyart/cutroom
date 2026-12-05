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
import { spawn, type ChildProcess } from 'node:child_process'
import { createInterface } from 'node:readline'
import { CUTROOM_CLI_TURN_TOOLS } from './cutroom-mcp-host'
import {
  cliSearchPath,
  resolveCodexExecutable,
  terminateChildProcess,
} from './cli-executable'
import type { CliModelSelection } from '../llm/types'
import { cliModelSelection } from './types'
import type {
  CliBridgeModel,
  CliBridgePermissionDecision,
  CliBridgePermissionRequest,
  CliBridgeStreamEvent,
} from './types'

export interface CodexAppServerTurnInput {
  threadId?: string | null
  cwd: string
  model?: string
  modelSelection?: CliModelSelection
  effort?: string | null
  prompt: string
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
  private startPromise: Promise<void> | null = null
  private nextRpcId = 1
  private readonly pendingRpcs = new Map<number, PendingRpc>()
  private readonly activeTurns = new Map<string, ActiveThreadSink>()
  private configuredMcpLauncher: string | null = null
  private userAgent: string | null = null
  private cachedQuota: CodexAccountQuotaSnapshot | null = null
  private quotaUpdatedAtMs = 0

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
  ): Promise<Record<string, unknown>> {
    const id = this.nextId()
    let timer: ReturnType<typeof setTimeout> | undefined
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      if (timeoutMs)
        timer = setTimeout(() => {
          this.pendingRpcs.delete(id)
          reject(new Error(`Codex ${method} 请求超时`))
        }, timeoutMs)
      this.pendingRpcs.set(id, { resolve, reject })
      try {
        this.sendRaw({ id, method, params })
      } catch (error) {
        this.pendingRpcs.delete(id)
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    }).finally(() => clearTimeout(timer))
  }

  private notify(method: string, params: Record<string, unknown>): void {
    this.sendRaw({ method, params })
  }

  async ensureStarted(): Promise<void> {
    if (this.startPromise) return this.startPromise
    if (this.child && this.child.exitCode === null && !this.child.killed) return

    this.startPromise = (async () => {
      const executable = await this.executablePath()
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
        const exitErr = new Error(
          `Codex app-server 已退出 (code ${code ?? -1})`,
        )
        for (const [id, pending] of this.pendingRpcs) {
          this.pendingRpcs.delete(id)
          pending.reject(exitErr)
        }
        for (const [threadId, sink] of this.activeTurns) {
          this.activeTurns.delete(threadId)
          sink.onEvent({ type: 'error', message: exitErr.message })
          sink.resolveTurn({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: false,
            error: exitErr.message,
            imageGenerations: sink.imageGenerations,
          })
        }
      })

      const initResult = await this.request(
        'initialize',
        {
          clientInfo: {
            name: 'cutroom',
            title: 'Cutroom',
            version: '0.2.1',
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
          new Error(
            typeof err.message === 'string'
              ? err.message
              : 'Codex app-server RPC error',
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
    const sink = this.activeTurns.get(threadId)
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
      if (typeof turn?.id === 'string') sink.turnId = turn.id
      return
    }

    if (method === 'item/agentMessage/delta') {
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
      const delta = typeof params.delta === 'string' ? params.delta : ''
      if (delta) sink.onEvent({ type: 'thinking_delta', text: delta })
      return
    }

    if (method === 'item/started') {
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
      this.activeTurns.delete(threadId)

      if (status === 'interrupted') {
        sink.resolveTurn({
          threadId,
          turnId,
          reply: sink.reply.trim(),
          aborted: true,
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
        sink.onEvent({ type: 'error', message })
        sink.resolveTurn({
          threadId,
          turnId,
          reply: sink.reply.trim(),
          aborted: false,
          error: message,
          imageGenerations: sink.imageGenerations,
        })
        return
      }

      const reply = sink.reply.trim()
      sink.onEvent({ type: 'done', reply })
      sink.resolveTurn({
        threadId,
        turnId,
        reply,
        aborted: false,
        imageGenerations: sink.imageGenerations,
      })
    }
  }

  async runChatTurn(
    input: CodexAppServerTurnInput,
  ): Promise<CodexAppServerTurnOutcome> {
    if (input.threadId && input.mcpLauncherPath) {
      // Codex resumes a loaded thread with its original MCP subprocess even after
      // thread/unsubscribe. Reload that native thread on a fresh connection so
      // this turn's capability reaches Cutroom and the expired one stays closed.
      const connection = new CodexAppServerHost(this.deps)
      try {
        return await connection.runChatTurnOnConnection(input)
      } finally {
        connection.close()
      }
    }
    return this.runChatTurnOnConnection(input)
  }

  private async runChatTurnOnConnection(
    input: CodexAppServerTurnInput,
  ): Promise<CodexAppServerTurnOutcome> {
    await this.ensureStarted()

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
    if (threadId) {
      try {
        selection.sent = input.model || null
        const resumed = await this.request('thread/resume', {
          ...mcpConfig,
          threadId,
          ...(input.model ? { model: input.model } : {}),
        })
        if (typeof resumed.model === 'string') {
          selection.confirmed = resumed.model
          selection.source = 'thread/resume'
        }
      } catch {
        threadId = null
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
      input.onEvent({ type: 'conversation_id', id: threadId })
    }

    const outcome = await this.executeTurnOnThread(threadId, {
      ...input,
      modelSelection: selection,
    })
    return { ...outcome, modelSelection: selection }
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
  ): Promise<CodexAppServerTurnOutcome> {
    const items: Array<Record<string, unknown>> = [
      { type: 'text', text: input.prompt },
      ...(input.localImagePaths ?? []).map((path) => ({
        type: 'localImage',
        path,
      })),
    ]

    return await new Promise<CodexAppServerTurnOutcome>((resolve, reject) => {
      const sink: ActiveThreadSink = {
        boundMcp: Boolean(input.mcpLauncherPath),
        signal: input.signal,
        modelSelection: input.modelSelection,
        threadId,
        turnId: null,
        reply: '',
        toolNames: new Map(),
        imageGenerations: [],
        onEvent: input.onEvent,
        onPermissionRequest: input.onPermissionRequest,
        resolveTurn: (outcome) => {
          input.signal.removeEventListener('abort', onAbort)
          resolve(outcome)
        },
      }
      this.activeTurns.set(threadId, sink)

      const onAbort = () => {
        if (sink.turnId) {
          void this.request('turn/interrupt', {
            threadId,
            turnId: sink.turnId,
          }).catch(() => {})
        }
        if (this.activeTurns.get(threadId) === sink) {
          this.activeTurns.delete(threadId)
          sink.resolveTurn({
            threadId,
            turnId: sink.turnId ?? '',
            reply: sink.reply.trim(),
            aborted: true,
            imageGenerations: sink.imageGenerations,
          })
        }
      }
      if (input.signal.aborted) {
        onAbort()
        return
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
          if (typeof turn?.id === 'string') sink.turnId = turn.id
        })
        .catch((error) => {
          if (this.activeTurns.get(threadId) === sink) {
            this.activeTurns.delete(threadId)
            input.signal.removeEventListener('abort', onAbort)
            reject(error instanceof Error ? error : new Error(String(error)))
          }
        })
    })
  }

  close(): void {
    const child = this.child
    this.child = null
    terminateChildProcess(child)
  }
}
