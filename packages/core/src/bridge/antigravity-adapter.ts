/**
 * Antigravity CLI (`agy`) official Agent Client Protocol (`agy acp`) adapter.
 *
 * Design guarantees:
 * 1. Official ACP runtime (`agy acp --stdio --sandbox --process-per-session`):
 *    never uses `--dangerously-skip-permissions` and never reads private
 *    `~/.gemini/antigravity-cli/cache/onboarding.json` or any Google credentials.
 * 2. Permission governance: auto-approves Cutroom's local `cutroom` MCP tools
 *    while routing any non-Cutroom file/command permission prompts back to the
 *    host UI (`onPermissionRequest`) or denying safely under `--sandbox`.
 * 3. Injects Cutroom's local `cutroom` MCP server and syncs Cutroom domain
 *    skills into `<workspaceDir>/.agents/skills/`.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import {
  cliSearchPath,
  resolveCliExecutable,
  runCliCommand,
  terminateChildProcess,
} from './cli-executable'
import { syncWorkspaceSkills } from './workspace-skills-sync'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgePermissionDecision,
  CliBridgeQuotaPool,
  CliBridgeStatus,
  CliBridgeStreamEvent,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
} from './types'

const ANTIGRAVITY_QUOTA_TTL_MS = 60_000

function parseJsonObjectFromOutput(
  stdout: string,
): Record<string, unknown> | null {
  const trimmed = stdout.trim()
  if (!trimmed) return null
  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    // Some CLI versions may emit diagnostic lines before/after the JSON payload.
  }
  const lines = trimmed.split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i]!.trim()
    if (!line.startsWith('{') || !line.endsWith('}')) continue
    try {
      const parsed = JSON.parse(line)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      // Ignore non-JSON lines.
    }
  }
  return null
}

function parseIsoResetMs(value: unknown): number | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const ms = Date.parse(value)
  if (!Number.isFinite(ms) || ms <= 0) return null
  return ms
}

function normalizePoolIdentity(rawName: string): {
  id: string
  label: string
  shortLabel: string
} {
  const name = rawName.trim()
  if (/gemini/i.test(name)) {
    return { id: 'gemini', label: 'Gemini 模型池', shortLabel: 'Gemini' }
  }
  if (/claude|gpt/i.test(name)) {
    return {
      id: 'third_party',
      label: 'Claude & GPT 模型池',
      shortLabel: 'Claude/GPT',
    }
  }
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'default'
  return {
    id: slug,
    label: name || '模型池',
    shortLabel: name || '默认',
  }
}

export function parseAntigravityUsageOutput(
  stdout: string,
): { pools: CliBridgeQuotaPool[]; updatedAt: string } | null {
  const root = parseJsonObjectFromOutput(stdout)
  if (!root || root.status !== 'SUCCESS') return null
  const command =
    root.command && typeof root.command === 'object'
      ? (root.command as Record<string, unknown>)
      : null
  if (!command || command.name !== 'usage') return null
  const data =
    command.data && typeof command.data === 'object'
      ? (command.data as Record<string, unknown>)
      : null
  const rawGroups = Array.isArray(data?.groups) ? data.groups : null
  if (!rawGroups || rawGroups.length === 0) return null

  const pools: CliBridgeQuotaPool[] = []
  for (const item of rawGroups) {
    if (!item || typeof item !== 'object') continue
    const group = item as Record<string, unknown>
    const rawName = typeof group.name === 'string' ? group.name : ''
    const buckets = Array.isArray(group.buckets) ? group.buckets : []
    let weeklyUsedPercent: number | null = null
    let weeklyResetsAt: number | null = null
    let fiveHourUsedPercent: number | null = null
    let fiveHourResetsAt: number | null = null

    for (const rawBucket of buckets) {
      if (!rawBucket || typeof rawBucket !== 'object') continue
      const bucket = rawBucket as Record<string, unknown>
      const frac =
        typeof bucket.remaining_fraction === 'number' &&
        Number.isFinite(bucket.remaining_fraction)
          ? Math.min(1, Math.max(0, bucket.remaining_fraction))
          : null
      if (frac === null) continue
      const usedPct = Math.round((1 - frac) * 100)
      const resetMs = parseIsoResetMs(bucket.reset_time)
      const win = String(bucket.window ?? '').toLowerCase()
      const bucketId = String(bucket.id ?? '').toLowerCase()
      if (win === 'weekly' || bucketId.includes('weekly')) {
        weeklyUsedPercent = usedPct
        weeklyResetsAt = resetMs
      } else if (win === '5h' || bucketId.includes('5h')) {
        fiveHourUsedPercent = usedPct
        fiveHourResetsAt = resetMs
      }
    }

    if (weeklyUsedPercent === null && fiveHourUsedPercent === null) continue
    const identity = normalizePoolIdentity(rawName)
    pools.push({
      ...identity,
      weeklyUsedPercent,
      weeklyResetsAt,
      fiveHourUsedPercent,
      fiveHourResetsAt,
      limited:
        (weeklyUsedPercent !== null && weeklyUsedPercent >= 100) ||
        (fiveHourUsedPercent !== null && fiveHourUsedPercent >= 100),
    })
  }

  if (pools.length === 0) return null
  return { pools, updatedAt: new Date().toISOString() }
}

export function parseAntigravityCreditsOutput(
  stdout: string,
): { remainingCredits: number; upgradeUri: string | null } | null {
  const root = parseJsonObjectFromOutput(stdout)
  if (!root || root.status !== 'SUCCESS') return null
  const command =
    root.command && typeof root.command === 'object'
      ? (root.command as Record<string, unknown>)
      : null
  if (!command || command.name !== 'credits') return null
  const data =
    command.data && typeof command.data === 'object'
      ? (command.data as Record<string, unknown>)
      : null
  if (!data) return null
  const remainingCredits =
    typeof data.remaining_credits === 'number' &&
    Number.isFinite(data.remaining_credits)
      ? data.remaining_credits
      : null
  if (remainingCredits === null) return null
  const upgradeUri =
    typeof data.upgrade_uri === 'string' && data.upgrade_uri.trim()
      ? data.upgrade_uri.trim()
      : null
  return { remainingCredits, upgradeUri }
}

export interface AntigravityStreamUpdate {
  event: string
  conversationId?: string
  toolName?: string
  toolDetail?: string
  finishedTool?: boolean
  textDelta?: string
  finalResponse?: string
  status?: string
  error?: string
}

const AGY_EFFORT_ORDER = ['low', 'medium', 'high', 'xhigh', 'max'] as const
const AGY_EFFORT_SUFFIX_RE = /-(low|medium|high|xhigh|max)$/i

export function resolveAntigravityEffortVariant(
  slug: string,
  effort: string | null | undefined,
  knownSlugs?: readonly string[],
): string {
  const trimmed = slug.trim()
  const eff = effort?.trim().toLowerCase()
  if (!trimmed || !eff) return trimmed
  const match = AGY_EFFORT_SUFFIX_RE.exec(trimmed)
  const base = match ? trimmed.slice(0, match.index) : trimmed
  const candidate = `${base}-${eff}`
  if (!knownSlugs || knownSlugs.length === 0) {
    return match ? candidate : trimmed
  }
  if (knownSlugs.includes(candidate)) return candidate
  return trimmed
}

export function parseAntigravityModelsOutput(output: string): CliBridgeModel[] {
  const seen = new Set<string>()
  const rawEntries: Array<{ slug: string; name: string }> = []
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const match = /^([A-Za-z0-9][A-Za-z0-9._/-]*)(?:\t+|\s{2,})(.+)$/.exec(line)
    if (!match) continue
    const slug = match[1]!.trim()
    const name = match[2]!.trim()
    if (!slug || !name || seen.has(slug)) continue
    seen.add(slug)
    rawEntries.push({ slug, name })
  }

  // Group effort-suffixed variants (e.g. `gemini-4-neon-{low,medium,high,xhigh}`)
  // so each model exposes its empirically observed effort levels (4 for Neon/Hydrogen,
  // 3 for Carbon/Opus/Sonnet, 0 for Orchestrator).
  const familyEfforts = new Map<string, Set<string>>()
  for (const entry of rawEntries) {
    const m = AGY_EFFORT_SUFFIX_RE.exec(entry.slug)
    if (!m) continue
    const base = entry.slug.slice(0, m.index)
    const eff = m[1]!.toLowerCase()
    const set = familyEfforts.get(base) ?? new Set<string>()
    set.add(eff)
    familyEfforts.set(base, set)
  }

  return rawEntries.map(({ slug, name }) => {
    const m = AGY_EFFORT_SUFFIX_RE.exec(slug)
    const base = m ? slug.slice(0, m.index) : slug
    const effSet = familyEfforts.get(base)
    const efforts = effSet
      ? AGY_EFFORT_ORDER.filter((e) => effSet.has(e))
      : []
    const defaultEffort = m
      ? m[1]!.toLowerCase()
      : efforts.includes('high')
        ? 'high'
        : (efforts[0] ?? null)
    return {
      slug,
      name,
      description: 'Antigravity CLI 官方账号模型',
      efforts: [...efforts],
      defaultEffort,
    }
  })
}

export function decodeAcpSessionUpdate(
  params: Record<string, unknown>,
): CliBridgeStreamEvent[] {
  const update =
    params.update && typeof params.update === 'object'
      ? (params.update as Record<string, unknown>)
      : null
  if (!update) return []
  const kind =
    typeof update.sessionUpdate === 'string' ? update.sessionUpdate : ''
  const events: CliBridgeStreamEvent[] = []

  if (kind === 'agent_message_chunk') {
    const content =
      update.content && typeof update.content === 'object'
        ? (update.content as Record<string, unknown>)
        : null
    if (
      content?.type === 'text' &&
      typeof content.text === 'string' &&
      content.text
    ) {
      events.push({ type: 'text_delta', text: content.text })
    }
  } else if (kind === 'agent_thought_chunk') {
    const content =
      update.content && typeof update.content === 'object'
        ? (update.content as Record<string, unknown>)
        : null
    if (
      content?.type === 'text' &&
      typeof content.text === 'string' &&
      content.text
    ) {
      events.push({ type: 'thinking_delta', text: content.text })
    }
  } else if (kind === 'tool_call') {
    const callId =
      typeof update.toolCallId === 'string' ? update.toolCallId : undefined
    const name =
      (typeof update.title === 'string' && update.title.trim()) ||
      (typeof update.kind === 'string' && update.kind.trim()) ||
      'tool'
    let detail: string | undefined
    if (update.rawInput !== undefined) {
      try {
        detail = JSON.stringify(update.rawInput).slice(0, 400)
      } catch {
        // Ignore non-serializable input.
      }
    }
    events.push({
      type: 'tool_start',
      ...(callId ? { callId } : {}),
      name,
      ...(detail ? { detail } : {}),
    })
  } else if (kind === 'tool_call_update') {
    const status = typeof update.status === 'string' ? update.status : ''
    if (status === 'completed' || status === 'failed') {
      const callId =
        typeof update.toolCallId === 'string' ? update.toolCallId : undefined
      const name =
        (typeof update.title === 'string' && update.title.trim()) ||
        (typeof update.kind === 'string' && update.kind.trim()) ||
        'tool'
      events.push({
        type: 'tool_end',
        ...(callId ? { callId } : {}),
        name,
        isError: status === 'failed',
      })
    }
  }

  return events
}

function writeWorkspaceAgyMcpConfig(
  workspaceDir: string,
  mcpLauncherPath: string,
): void {
  const dir = join(workspaceDir, '.agents')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const configPath = join(dir, 'mcp_config.json')
  let root: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(readFileSync(configPath, 'utf8'))
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      root = parsed as Record<string, unknown>
    }
  } catch {
    root = {}
  }
  const servers =
    root.mcpServers &&
    typeof root.mcpServers === 'object' &&
    !Array.isArray(root.mcpServers)
      ? { ...(root.mcpServers as Record<string, unknown>) }
      : {}
  servers.cutroom = {
    command: mcpLauncherPath,
    args: [],
    timeoutSeconds: 900,
  }
  root.mcpServers = servers
  writeFileSync(configPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8')
}

interface PendingRpc {
  resolve: (result: Record<string, unknown>) => void
  reject: (error: Error) => void
}

interface WarmAcpSession {
  key: string
  child: ChildProcess
  acpSessionId: string | null
  busy: boolean
  nextRpcId: number
  pendingRpcs: Map<number, PendingRpc>
  onNotification:
    ((method: string, params: Record<string, unknown>) => void) | null
  onPermission:
    ((id: number | string, params: Record<string, unknown>) => void) | null
  onExit: ((code: number | null) => void) | null
}

function isCutroomMcpToolCall(toolCall: Record<string, unknown>): boolean {
  const title = typeof toolCall.title === 'string' ? toolCall.title : ''
  const kind = typeof toolCall.kind === 'string' ? toolCall.kind : ''
  return (
    title.startsWith('mcp__cutroom__') ||
    title.includes('cutroom:') ||
    title.startsWith('video_') ||
    title === 'todo_write' ||
    title === 'ask_user_question' ||
    (kind === 'mcp' && title.toLowerCase().includes('cutroom'))
  )
}

function selectAcpOptionId(
  options: unknown,
  decision: CliBridgePermissionDecision,
): string | null {
  if (!Array.isArray(options)) return null
  const preferredKinds =
    decision === 'allow_session'
      ? ['allow_always', 'allow_once']
      : decision === 'allow'
        ? ['allow_once', 'allow_always']
        : ['reject_once', 'reject_always']
  for (const kind of preferredKinds) {
    const match = options.find(
      (opt) =>
        opt &&
        typeof opt === 'object' &&
        (opt as Record<string, unknown>).kind === kind &&
        typeof (opt as Record<string, unknown>).optionId === 'string',
    ) as Record<string, unknown> | undefined
    if (match) return String(match.optionId)
  }
  return null
}

export class AntigravityCliAdapter implements CliBridgeAdapter {
  readonly id = 'antigravity_cli' as const
  readonly title = 'Antigravity (agy)'
  readonly executable = 'agy'
  readonly protocol = 'acp' as const

  private readonly warmSessions = new Map<string, WarmAcpSession>()
  private cachedModels: CliBridgeModel[] | null = null
  private cachedAcpSupported: boolean | null = null
  private cachedVersion: string | null = null
  private cachedPools: CliBridgeQuotaPool[] | null = null
  private cachedCredits: {
    remainingCredits: number
    upgradeUri: string | null
  } | null = null
  private quotaFetchedAtMs = 0
  private quotaUpdatedAt: string | null = null
  private quotaInflight: Promise<void> | null = null
  private statsDate = new Date().toISOString().slice(0, 10)
  private turnsToday = 0
  private imagesToday = 0
  private rateLimited = false

  private bumpDateCounters(): void {
    const today = new Date().toISOString().slice(0, 10)
    if (today !== this.statsDate) {
      this.statsDate = today
      this.turnsToday = 0
      this.imagesToday = 0
    }
  }

  recordImageOutcome(ok: boolean, limited = false): void {
    this.bumpDateCounters()
    if (ok) {
      this.imagesToday += 1
      this.rateLimited = false
      this.quotaFetchedAtMs = 0
    } else if (limited) {
      this.rateLimited = true
      this.quotaFetchedAtMs = 0
    }
  }

  private async refreshOfficialQuota(
    executablePath: string,
    force = false,
  ): Promise<void> {
    if (
      !force &&
      this.cachedPools &&
      Date.now() - this.quotaFetchedAtMs < ANTIGRAVITY_QUOTA_TTL_MS
    ) {
      return
    }
    if (this.quotaInflight) return this.quotaInflight

    const runner = this.deps.runCommand ?? runCliCommand
    const task = (async () => {
      const [usageRes, creditsRes] = await Promise.all([
        runner(
          executablePath,
          ['-p', '/usage', '--output-format', 'json', '--print-timeout', '15s'],
          { timeoutMs: 18_000 },
        ).catch(() => null),
        runner(
          executablePath,
          [
            '-p',
            '/credits',
            '--output-format',
            'json',
            '--print-timeout',
            '12s',
          ],
          { timeoutMs: 14_000 },
        ).catch(() => null),
      ])
      if (usageRes && usageRes.status === 0) {
        const parsedUsage = parseAntigravityUsageOutput(usageRes.stdout)
        if (parsedUsage) {
          this.cachedPools = parsedUsage.pools
          this.quotaUpdatedAt = parsedUsage.updatedAt
          this.quotaFetchedAtMs = Date.now()
          if (parsedUsage.pools.every((p) => !p.limited)) {
            this.rateLimited = false
          }
        }
      }
      if (creditsRes && creditsRes.status === 0) {
        const parsedCredits = parseAntigravityCreditsOutput(creditsRes.stdout)
        if (parsedCredits) {
          this.cachedCredits = parsedCredits
        }
      }
    })().finally(() => {
      if (this.quotaInflight === task) this.quotaInflight = null
    })
    this.quotaInflight = task
    return task
  }

  private buildQuota(
    active: boolean,
  ): NonNullable<CliBridgeStatus['quota']> | null {
    if (!active) return null
    this.bumpDateCounters()
    const pools = this.cachedPools
    const creditsBalance =
      this.cachedCredits !== null
        ? String(this.cachedCredits.remainingCredits)
        : null
    const usageUrl =
      this.cachedCredits?.upgradeUri ?? 'https://antigravity.google/g1-upgrade'

    if (pools && pools.length > 0) {
      const primaryPool =
        pools.find((pool) => pool.id === 'gemini') ?? pools[0]!
      const usedPercent =
        primaryPool.weeklyUsedPercent ?? primaryPool.fiveHourUsedPercent
      const resetsAt =
        primaryPool.weeklyUsedPercent !== null
          ? primaryPool.weeklyResetsAt
          : primaryPool.fiveHourResetsAt
      const windowLabel =
        primaryPool.weeklyUsedPercent !== null ? '7 天窗口' : '5 小时窗口'
      const anyLimited = this.rateLimited || pools.some((pool) => pool.limited)
      return {
        mode: 'exact',
        planLabel: 'Google AI',
        windowLabel,
        usedPercent,
        resetsAt,
        limited: anyLimited,
        creditsBalance,
        sourceTag: 'agy /usage 官方 CLI',
        usageUrl,
        pools,
        localStats: {
          turnsToday: this.turnsToday,
          imagesToday: this.imagesToday,
        },
        updatedAt: this.quotaUpdatedAt ?? new Date().toISOString(),
      }
    }

    return {
      mode: 'managed',
      planLabel: 'Google AI',
      windowLabel: null,
      usedPercent: null,
      resetsAt: null,
      limited: this.rateLimited,
      creditsBalance,
      sourceTag: 'Google AI 套餐托管',
      usageUrl,
      pools: null,
      localStats: {
        turnsToday: this.turnsToday,
        imagesToday: this.imagesToday,
      },
      updatedAt: new Date().toISOString(),
    }
  }

  constructor(
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      runCommand?: typeof runCliCommand
      spawnProcess?: typeof spawn
      homeDir?: string
    } = {},
  ) {}

  findExecutable(): string | null {
    return (this.deps.resolveExecutable ?? resolveCliExecutable)(
      this.executable,
    )
  }

  private async checkAcpSupport(executablePath: string): Promise<boolean> {
    if (this.cachedAcpSupported !== null) return this.cachedAcpSupported
    const runner = this.deps.runCommand ?? runCliCommand
    const res = await runner(executablePath, ['acp', '--help'], {
      timeoutMs: 4_000,
    })
    const supported =
      res.status === 0 &&
      /Agent Client Protocol|agy acp/i.test(`${res.stdout}\n${res.stderr}`)
    this.cachedAcpSupported = supported
    return supported
  }

  async detectStatus(
    options: CliDetectOptions = {},
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath: null,
        protocol: this.protocol,
        version: null,
        installed: false,
        accountState: 'not_installed',
        accountLabel: null,
        supportsNativeImageGen: false,
        models: [],
        error: null,
      }
    }

    const defaultModel: CliBridgeModel = {
      slug: '',
      name: 'CLI 默认模型',
      description: '跟随本机 Antigravity 账号默认模型',
      efforts: ['low', 'medium', 'high'],
      defaultEffort: 'medium',
    }

    const acpSupported = await this.checkAcpSupport(executablePath)

    if (options.mode === 'fast') {
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath,
        protocol: this.protocol,
        version: this.cachedVersion,
        installed: true,
        accountState: this.cachedModels !== null ? 'signed_in' : 'unknown',
        accountLabel: null,
        supportsNativeImageGen: true,
        models: this.cachedModels
          ? [defaultModel, ...this.cachedModels]
          : [defaultModel],
        quota: this.buildQuota(this.cachedModels !== null),
        error: acpSupported
          ? null
          : '本机 Antigravity CLI 版本过旧，不支持 ACP，请运行 agy update 升级。',
      }
    }

    const runner = this.deps.runCommand ?? runCliCommand
    const [res, verRes] = await Promise.all([
      runner(executablePath, ['models'], { timeoutMs: 12_000 }),
      this.cachedVersion
        ? Promise.resolve(null)
        : runner(executablePath, ['--version'], { timeoutMs: 4_000 }).catch(
            () => null,
          ),
    ])
    if (verRes && verRes.status === 0) {
      const verMatch = /\d+\.\d+\.\d+/.exec(verRes.stdout)
      if (verMatch) this.cachedVersion = verMatch[0]
    }
    const combined = `${res.stdout}\n${res.stderr}`.trim()
    const models = parseAntigravityModelsOutput(res.stdout)
    if (res.status === 0 && models.length > 0) {
      this.cachedModels = models
      await this.refreshOfficialQuota(executablePath)
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath,
        protocol: this.protocol,
        version: this.cachedVersion,
        installed: true,
        accountState: 'signed_in',
        accountLabel: 'Google 账号',
        supportsNativeImageGen: true,
        models: [defaultModel, ...models],
        quota: this.buildQuota(true),
        error: acpSupported
          ? null
          : '本机 Antigravity CLI 版本过旧，不支持 ACP，请运行 agy update 升级。',
      }
    }
    const needsSignIn = /sign\s*in|login|auth|unauthenticated|credential/i.test(
      combined,
    )
    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      protocol: this.protocol,
      version: this.cachedVersion,
      installed: true,
      accountState: needsSignIn ? 'signed_out' : 'unknown',
      accountLabel: null,
      supportsNativeImageGen: true,
      models: [defaultModel],
      quota: this.buildQuota(!needsSignIn),
      error: !acpSupported
        ? '本机 Antigravity CLI 版本过旧，不支持 ACP，请运行 agy update 升级。'
        : needsSignIn
          ? '请点击登录或运行 agy acp --login 完成 Google 授权。'
          : combined.slice(0, 240) || null,
    }
  }

  private sendJsonRpc(
    warm: WarmAcpSession,
    payload: Record<string, unknown>,
  ): void {
    if (!warm.child.stdin || warm.child.stdin.destroyed) {
      throw new Error('Antigravity ACP stdin is unavailable')
    }
    warm.child.stdin.write(`${JSON.stringify(payload)}\n`)
  }

  private requestAcp(
    warm: WarmAcpSession,
    method: string,
    params: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const id = warm.nextRpcId++
    return new Promise((resolve, reject) => {
      warm.pendingRpcs.set(id, { resolve, reject })
      try {
        this.sendJsonRpc(warm, { jsonrpc: '2.0', id, method, params })
      } catch (error) {
        warm.pendingRpcs.delete(id)
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    })
  }

  private async openWarmAcpSession(
    sessionId: string,
    key: string,
    executablePath: string,
    input: CliBridgeTurnInput,
  ): Promise<WarmAcpSession> {
    this.disposeSession(sessionId)
    const args = [
      'acp',
      '--stdio',
      '--sandbox',
      '--process-per-session',
      '--disable_telemetry',
    ]
    const spawner = this.deps.spawnProcess ?? spawn
    const child = spawner(executablePath, args, {
      cwd: input.workspaceDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PATH: cliSearchPath(),
      },
    })

    const warm: WarmAcpSession = {
      key,
      child,
      acpSessionId: input.conversationId ?? null,
      busy: false,
      nextRpcId: 1,
      pendingRpcs: new Map(),
      onNotification: null,
      onPermission: null,
      onExit: null,
    }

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
      const hasId = typeof msg.id === 'number' || typeof msg.id === 'string'
      const hasMethod = typeof msg.method === 'string'
      if (hasId && !hasMethod) {
        const pending = warm.pendingRpcs.get(Number(msg.id))
        if (!pending) return
        warm.pendingRpcs.delete(Number(msg.id))
        if (msg.error && typeof msg.error === 'object') {
          const err = msg.error as Record<string, unknown>
          pending.reject(
            new Error(
              typeof err.message === 'string'
                ? err.message
                : 'Antigravity ACP RPC error',
            ),
          )
        } else {
          pending.resolve(
            msg.result && typeof msg.result === 'object'
              ? (msg.result as Record<string, unknown>)
              : {},
          )
        }
      } else if (hasId && hasMethod) {
        if (msg.method === 'session/request_permission') {
          warm.onPermission?.(
            msg.id as number | string,
            (msg.params && typeof msg.params === 'object'
              ? msg.params
              : {}) as Record<string, unknown>,
          )
        } else {
          try {
            this.sendJsonRpc(warm, {
              jsonrpc: '2.0',
              id: msg.id,
              error: {
                code: -32601,
                message: `Unsupported ACP client method: ${String(msg.method)}`,
              },
            })
          } catch {
            // Ignore.
          }
        }
      } else if (hasMethod) {
        warm.onNotification?.(
          String(msg.method),
          (msg.params && typeof msg.params === 'object'
            ? msg.params
            : {}) as Record<string, unknown>,
        )
      }
    })

    child.on('exit', (code) => {
      const err = new Error(`Antigravity ACP 已退出 (code ${code ?? -1})。`)
      for (const [id, pending] of warm.pendingRpcs) {
        warm.pendingRpcs.delete(id)
        pending.reject(err)
      }
      if (this.warmSessions.get(sessionId) === warm) {
        this.warmSessions.delete(sessionId)
      }
      warm.onExit?.(code)
    })

    this.warmSessions.set(sessionId, warm)

    const init = await this.requestAcp(warm, 'initialize', {
      protocolVersion: 1,
      clientCapabilities: {},
    })
    const info =
      init.agentInfo && typeof init.agentInfo === 'object'
        ? (init.agentInfo as Record<string, unknown>)
        : null
    if (typeof info?.version === 'string') {
      this.cachedVersion = info.version
    }
    this.sendJsonRpc(warm, {
      jsonrpc: '2.0',
      method: 'notifications/initialized',
      params: {},
    })

    const mcpServers = [
      {
        name: 'cutroom',
        command: input.mcpLauncherPath,
        args: [],
        env: [],
      },
    ]

    const createOrLoad = async (): Promise<string> => {
      if (input.conversationId) {
        try {
          const loaded = await this.requestAcp(warm, 'session/load', {
            sessionId: input.conversationId,
            cwd: input.workspaceDir,
            mcpServers,
          })
          const sid =
            typeof loaded.sessionId === 'string' && loaded.sessionId
              ? loaded.sessionId
              : input.conversationId
          return sid
        } catch {
          // Fall back to opening a new ACP session if old id expired.
        }
      }
      const created = await this.requestAcp(warm, 'session/new', {
        cwd: input.workspaceDir,
        mcpServers,
      })
      if (typeof created.sessionId !== 'string' || !created.sessionId) {
        throw new Error('Antigravity ACP 未返回有效 sessionId')
      }
      return created.sessionId
    }

    let acpSessionId: string
    try {
      acpSessionId = await createOrLoad()
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      if (/authentication required/i.test(msg)) {
        await this.requestAcp(warm, 'authenticate', {
          methodId: 'oauth-personal',
        })
        acpSessionId = await createOrLoad()
      } else {
        throw error
      }
    }

    warm.acpSessionId = acpSessionId
    if (input.modelSlug) {
      const targetModelId = resolveAntigravityEffortVariant(
        input.modelSlug,
        input.reasoningEffort,
        this.cachedModels?.map((m) => m.slug),
      )
      try {
        await this.requestAcp(warm, 'session/set_model', {
          sessionId: acpSessionId,
          modelId: targetModelId,
        })
      } catch {
        // Older ACP builds may ignore runtime model switching; prompt proceeds with default.
      }
    }

    return warm
  }

  private async handleAcpPermission(
    warm: WarmAcpSession,
    rpcId: number | string,
    params: Record<string, unknown>,
    input: CliBridgeTurnInput,
  ): Promise<void> {
    const toolCall =
      params.toolCall && typeof params.toolCall === 'object'
        ? (params.toolCall as Record<string, unknown>)
        : {}
    const title =
      (typeof toolCall.title === 'string' && toolCall.title.trim()) ||
      (typeof toolCall.kind === 'string' && toolCall.kind.trim()) ||
      'tool'

    let decision: CliBridgePermissionDecision = isCutroomMcpToolCall(toolCall)
      ? 'allow'
      : 'deny'

    if (decision !== 'allow' && input.onPermissionRequest) {
      const summary = `Antigravity 请求执行操作：${title}`
      input.onEvent({
        type: 'permission_request',
        requestId: String(rpcId),
        toolName: title,
        summary,
        raw: params,
      })
      try {
        decision = await input.onPermissionRequest({
          requestId: String(rpcId),
          toolName: title,
          summary,
          raw: params,
        })
      } catch {
        decision = 'deny'
      }
    }

    const optionId = selectAcpOptionId(params.options, decision)
    const outcome = optionId
      ? { outcome: 'selected', optionId }
      : { outcome: 'cancelled' }

    try {
      this.sendJsonRpc(warm, {
        jsonrpc: '2.0',
        id: rpcId,
        result: { outcome },
      })
    } catch {
      // Ignore if closed.
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Antigravity CLI（agy），请先安装后再使用。',
      }
    }
    if (!(await this.checkAcpSupport(executablePath))) {
      return {
        reply: '',
        conversationId: null,
        aborted: false,
        error: '当前 Antigravity CLI 不支持 `agy acp`，请先运行 `agy update`。',
      }
    }

    writeWorkspaceAgyMcpConfig(input.workspaceDir, input.mcpLauncherPath)
    syncWorkspaceSkills(input.workspaceDir, this.id, input.skillsSourceDir)

    const key = [
      input.workspaceDir,
      input.modelSlug,
      input.reasoningEffort ?? '',
    ].join('\u0000')
    const existing = this.warmSessions.get(input.sessionId)
    const canReuse =
      existing &&
      existing.key === key &&
      !existing.busy &&
      existing.child.exitCode === null &&
      !existing.child.killed &&
      Boolean(existing.acpSessionId)

    let warm: WarmAcpSession
    try {
      warm = canReuse
        ? existing
        : await this.openWarmAcpSession(
            input.sessionId,
            key,
            executablePath,
            input,
          )
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.disposeSession(input.sessionId)
      input.onEvent({ type: 'error', message })
      return {
        reply: '',
        conversationId: input.conversationId ?? null,
        aborted: input.signal.aborted,
        error: message,
      }
    }

    this.bumpDateCounters()
    this.turnsToday += 1
    warm.busy = true
    const acpSessionId = warm.acpSessionId!
    if (acpSessionId !== input.conversationId) {
      input.onEvent({ type: 'conversation_id', id: acpSessionId })
    }

    let streamedText = ''
    let settled = false

    return await new Promise<CliBridgeTurnOutcome>((resolve) => {
      const finish = (outcome: CliBridgeTurnOutcome) => {
        if (settled) return
        settled = true
        warm.busy = false
        warm.onNotification = null
        warm.onPermission = null
        warm.onExit = null
        input.signal.removeEventListener('abort', onAbort)
        resolve(outcome)
      }

      const onAbort = () => {
        try {
          this.sendJsonRpc(warm, {
            jsonrpc: '2.0',
            method: 'session/cancel',
            params: { sessionId: acpSessionId },
          })
        } catch {
          // Ignore.
        }
        this.disposeSession(input.sessionId)
        finish({
          reply: streamedText.trim(),
          conversationId: acpSessionId,
          aborted: true,
        })
      }

      if (input.signal.aborted) {
        onAbort()
        return
      }
      input.signal.addEventListener('abort', onAbort, { once: true })

      warm.onNotification = (method, params) => {
        if (method !== 'session/update') return
        for (const ev of decodeAcpSessionUpdate(params)) {
          if (ev.type === 'text_delta') streamedText += ev.text
          input.onEvent(ev)
        }
      }

      warm.onPermission = (rpcId, params) => {
        void this.handleAcpPermission(warm, rpcId, params, input)
      }

      warm.onExit = (code) => {
        const message = `Antigravity ACP 提前退出 (code ${code ?? -1})。`
        input.onEvent({ type: 'error', message })
        finish({
          reply: streamedText.trim(),
          conversationId: acpSessionId,
          aborted: false,
          error: message,
        })
      }

      void this.requestAcp(warm, 'session/prompt', {
        sessionId: acpSessionId,
        prompt: [{ type: 'text', text: input.prompt }],
      })
        .then((res) => {
          const stopReason =
            typeof res.stopReason === 'string' ? res.stopReason : 'end_turn'
          if (stopReason === 'cancelled') {
            finish({
              reply: streamedText.trim(),
              conversationId: acpSessionId,
              aborted: true,
            })
            return
          }
          const reply = streamedText.trim()
          this.rateLimited = false
          this.quotaFetchedAtMs = 0
          input.onEvent({ type: 'done', reply })
          finish({
            reply,
            conversationId: acpSessionId,
            aborted: false,
          })
        })
        .catch((error) => {
          const message = error instanceof Error ? error.message : String(error)
          if (/\b429\b|quota|resource.exhausted|capacity/i.test(message)) {
            this.rateLimited = true
          }
          this.quotaFetchedAtMs = 0
          this.disposeSession(input.sessionId)
          input.onEvent({ type: 'error', message })
          finish({
            reply: streamedText.trim(),
            conversationId: acpSessionId,
            aborted: false,
            error: message,
          })
        })
    })
  }

  disposeSession(sessionId: string): void {
    const warm = this.warmSessions.get(sessionId)
    if (!warm) return
    this.warmSessions.delete(sessionId)
    terminateChildProcess(warm.child)
  }

  disposeAll(): void {
    for (const sessionId of [...this.warmSessions.keys()]) {
      this.disposeSession(sessionId)
    }
  }
}
