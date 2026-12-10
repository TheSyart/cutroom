/**
 * Official Claude Code (`claude`) streaming adapter.
 *
 * Design guarantees:
 * 1. Zero credential touching: uses the user's already-authenticated local
 *    `claude` session (e.g. `~/.claude`), inspects login status strictly via
 *    `claude auth status`, and passes `DISABLE_AUTOUPDATER=1`.
 * 2. Strict MCP & tool scoping: launches `claude --print --input-format stream-json
 *    --output-format stream-json --verbose --include-partial-messages` with
 *    `--strict-mcp-config`, `--permission-prompts host`, `--allowedTools mcp__cutroom__*`,
 *    and disallows destructive shell/file tools (`Bash,Edit,Write,NotebookEdit`).
 * 3. Syncs Cutroom domain skills into `<workspaceDir>/.claude/skills/`.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import {
  cliSearchPath,
  resolveCliExecutable,
  runCliCommand,
  terminateChildProcess,
} from './cli-executable'
import {
  classifyNonImageAttachment,
  type AttachmentDeliveryItem,
} from './attachment-delivery'
import { buildProviderInstanceKey } from './session-bindings'
import { cliModelSelection } from './types'
import { syncWorkspaceSkills } from './workspace-skills-sync'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgePermissionDecision,
  CliBridgeProviderTurnStatus,
  CliBridgeResumeOutcome,
  CliBridgeStatus,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
  CliProviderInstanceIdentity,
} from './types'

const defaultModel: CliBridgeModel = {
  slug: '',
  name: 'CLI 默认模型',
  description: '跟随本机 Claude Code 账号默认模型',
  efforts: [],
  defaultEffort: null,
}

function claudeModels(rows: unknown): CliBridgeModel[] {
  if (!Array.isArray(rows)) throw new Error('Claude initialize 未返回模型目录')
  const seen = new Set<string>()
  return rows.flatMap((row) => {
    if (typeof row?.value !== 'string' || !row.value.trim()) return []
    const slug = row.value === 'default' ? '' : row.value.trim()
    if (seen.has(slug)) return []
    seen.add(slug)
    return [
      {
        slug,
        name: row.displayName?.trim() || row.value,
        description: row.description || '',
        ...(typeof row.resolvedModel === 'string'
          ? { resolvedModel: row.resolvedModel }
          : {}),
        efforts: Array.isArray(row.supportedEffortLevels)
          ? row.supportedEffortLevels.filter(
              (level: unknown) => typeof level === 'string',
            )
          : [],
        defaultEffort: null,
      },
    ]
  })
}

function discoverClaudeModels(
  executable: string,
  spawner: typeof spawn,
): Promise<CliBridgeModel[]> {
  return new Promise((resolve, reject) => {
    const requestId = randomUUID()
    const child = spawner(
      executable,
      [
        '--print',
        '--input-format',
        'stream-json',
        '--output-format',
        'stream-json',
        '--verbose',
        '--strict-mcp-config',
        '--no-session-persistence',
      ],
      {
        cwd: tmpdir(),
        stdio: ['pipe', 'pipe', 'ignore'],
        env: {
          ...process.env,
          PATH: cliSearchPath(),
          DISABLE_AUTOUPDATER: '1',
        },
      },
    )
    const reader = createInterface({
      input: child.stdout!,
      crlfDelay: Infinity,
    })
    const finish = (models?: CliBridgeModel[], error?: Error) => {
      clearTimeout(timer)
      reader.close()
      terminateChildProcess(child)
      if (models) resolve(models)
      else reject(error)
    }
    const timer = setTimeout(
      () => finish(undefined, new Error('Claude initialize 模型探测超时')),
      10_000,
    )
    child.on('error', (error) => finish(undefined, error))
    child.stdin?.on('error', (error) => finish(undefined, error))
    child.once('close', (code) =>
      finish(undefined, new Error(`Claude initialize 提前退出 (${code})`)),
    )
    reader.on('line', (line) => {
      let msg
      try {
        msg = JSON.parse(line)
      } catch {
        return
      }
      if (
        msg.type !== 'control_response' ||
        msg.response?.request_id !== requestId
      )
        return
      try {
        if (msg.response.subtype !== 'success')
          throw new Error(
            String(msg.response.error || 'Claude initialize 失败'),
          )
        finish(claudeModels(msg.response.response?.models))
      } catch (error) {
        finish(
          undefined,
          error instanceof Error ? error : new Error(String(error)),
        )
      }
    })
    child.stdin?.write(
      JSON.stringify({
        type: 'control_request',
        request_id: requestId,
        request: { subtype: 'initialize' },
      }) + '\n',
    )
  })
}

interface WarmClaudeSession {
  key: string
  child: ChildProcess
  conversationId: string | null
  busy: boolean
  stderrBuffer: string
  onMessage: ((msg: Record<string, unknown>) => void) | null
  onExit: ((code: number | null) => void) | null
}

function writeWorkspaceClaudeMcpConfig(
  workspaceDir: string,
  mcpLauncherPath: string,
): string {
  const dir = join(workspaceDir, '.claude')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const configPath = join(dir, 'cutroom-mcp.json')
  writeFileSync(
    configPath,
    `${JSON.stringify(
      {
        mcpServers: {
          cutroom: {
            command: mcpLauncherPath,
            args: [],
          },
        },
      },
      null,
      2,
    )}\n`,
    'utf8',
  )
  return configPath
}

export interface ParsedClaudeAuthStatus {
  loggedIn: boolean
  accountLabel: string | null
  /** Verifiable unique account identity (`id:<opaque>` or `email:<lower>`), or null when only authMethod/token source is reported. */
  verifiedAccountIdentity: string | null
  configDirectory: string | null
  authMethod: string | null
}

function firstNonEmptyString(
  obj: Record<string, unknown>,
  keys: readonly string[],
): string | null {
  for (const key of keys) {
    const val = obj[key]
    if (typeof val === 'string' && val.trim()) return val.trim()
  }
  return null
}

export function parseClaudeAuthStatus(output: string): ParsedClaudeAuthStatus {
  const start = output.indexOf('{')
  if (start === -1) {
    return {
      loggedIn: false,
      accountLabel: null,
      verifiedAccountIdentity: null,
      configDirectory: null,
      authMethod: null,
    }
  }
  try {
    const parsed = JSON.parse(output.slice(start)) as Record<string, unknown>
    const loggedIn = parsed.loggedIn === true
    const email = firstNonEmptyString(parsed, ['email', 'accountEmail'])
    const accountId = firstNonEmptyString(parsed, [
      'accountId',
      'userId',
      'uuid',
      'sub',
      'organizationUuid',
      'orgId',
    ])
    const method = firstNonEmptyString(parsed, ['authMethod'])
    const configDirectory = firstNonEmptyString(parsed, ['configDirectory'])
    const accountLabel = loggedIn ? (email ?? method ?? 'Claude 账号') : null
    // Prioritize opaque accountId (case-preserved) over email; never treat
    // authMethod alone (e.g. `oauth_token` / `api_key`) as a verified unique account.
    const verifiedAccountIdentity = loggedIn
      ? accountId
        ? `id:${accountId}`
        : email
          ? `email:${email.toLowerCase()}`
          : null
      : null
    return {
      loggedIn,
      accountLabel,
      verifiedAccountIdentity,
      configDirectory,
      authMethod: method,
    }
  } catch {
    return {
      loggedIn: false,
      accountLabel: null,
      verifiedAccountIdentity: null,
      configDirectory: null,
      authMethod: null,
    }
  }
}

export function classifyClaudeResumeFailure(
  errorMessage: string,
): { fallback: boolean; outcome: CliBridgeResumeOutcome } {
  const msg = errorMessage.trim()
  // Check transient / auth / rate-limit / disconnect failures FIRST so they
  // NEVER silently fall back to starting a new session and re-sending the prompt.
  if (
    /\b401\b|\b403\b|unauthoriz|unauthenticat|not\s+logged\s+in|authentication|invalid\s+api\s+key|expired\s+token/i.test(
      msg,
    )
  ) {
    return {
      fallback: false,
      outcome: { outcome: 'uncertain', reason: 'unauthenticated' },
    }
  }
  if (/timeout|timed\s*out|超时|etimedout/i.test(msg)) {
    return {
      fallback: false,
      outcome: { outcome: 'uncertain', reason: 'timeout' },
    }
  }
  if (
    /\b429\b|\b502\b|\b503\b|\b504\b|rate\s*limit|econnreset|econnrefused|epipe|socket\s+hang\s+up|disconnect|busy|locked/i.test(
      msg,
    )
  ) {
    return {
      fallback: false,
      outcome: { outcome: 'uncertain', reason: 'disconnected' },
    }
  }
  if (
    /unknown\s+option\s+['"`]?--resume['"`]?|unrecognized\s+option\s+['"`]?--resume['"`]?|--resume.*not\s+supported/i.test(
      msg,
    )
  ) {
    return {
      fallback: true,
      outcome: { outcome: 'handoff_fallback', reason: 'native_unsupported' },
    }
  }
  if (
    /no\s+conversation\s+found|session\s+not\s+found|conversation\s+not\s+found|could\s+not\s+find\s+(?:session|conversation)|cannot\s+find\s+(?:session|conversation)|invalid\s+session\s+id|does\s+not\s+exist/i.test(
      msg,
    )
  ) {
    return {
      fallback: true,
      outcome: { outcome: 'handoff_fallback', reason: 'native_missing' },
    }
  }
  if (/提前退出/i.test(msg)) {
    return {
      fallback: false,
      outcome: { outcome: 'uncertain', reason: 'disconnected' },
    }
  }
  return {
    fallback: false,
    outcome: { outcome: 'uncertain', reason: 'ambiguous_delivery' },
  }
}

export class ClaudeCodeAdapter implements CliBridgeAdapter {
  readonly id = 'claude_code' as const
  readonly title = 'Claude Code (claude)'
  readonly executable = 'claude'
  readonly protocol = 'stream-json' as const
  readonly supportsDurableBinding = true

  private readonly warmSessions = new Map<string, WarmClaudeSession>()
  private cachedVersion: string | null = null
  private cachedModels: CliBridgeModel[] | null = null
  private statsDate = new Date().toISOString().slice(0, 10)
  private turnsToday = 0
  private sessionTokens = 0
  private passiveQuota: {
    usedPercent: number | null
    windowLabel: string | null
    resetsAt: number | null
    weeklyUsedPercent: number | null
    weeklyResetsAt: number | null
    fiveHourUsedPercent: number | null
    fiveHourResetsAt: number | null
    limited: boolean
    updatedAt: string | null
  } = {
    usedPercent: null,
    windowLabel: '5 小时窗口',
    resetsAt: null,
    weeklyUsedPercent: null,
    weeklyResetsAt: null,
    fiveHourUsedPercent: null,
    fiveHourResetsAt: null,
    limited: false,
    updatedAt: null,
  }

  private bumpDateCounters(): void {
    const today = new Date().toISOString().slice(0, 10)
    if (today !== this.statsDate) {
      this.statsDate = today
      this.turnsToday = 0
      this.sessionTokens = 0
    }
  }

  constructor(
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      runCommand?: typeof runCliCommand
      spawnProcess?: typeof spawn
    } = {},
  ) {}

  private findExecutable(): string | null {
    return (this.deps.resolveExecutable ?? resolveCliExecutable)(
      this.executable,
    )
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

    const runner = this.deps.runCommand ?? runCliCommand
    const [authRes, versionRes] = await Promise.all([
      runner(executablePath, ['auth', 'status'], {
        timeoutMs: options.mode === 'fast' ? 3_500 : 6_000,
      }),
      options.mode === 'fast' && this.cachedVersion
        ? Promise.resolve({
            status: 0,
            stdout: this.cachedVersion,
            stderr: '',
          })
        : runner(executablePath, ['--version'], { timeoutMs: 4_000 }),
    ])

    const versionMatch = /([0-9]+\.[0-9]+\.[0-9]+)/.exec(versionRes.stdout)
    if (versionMatch?.[1]) this.cachedVersion = versionMatch[1]

    const { loggedIn, accountLabel } = parseClaudeAuthStatus(authRes.stdout)
    const explicitlyOut =
      /"loggedIn"\s*:\s*false/.test(authRes.stdout) ||
      /not\s*logged\s*in|unauthenticated/i.test(
        `${authRes.stdout} ${authRes.stderr}`,
      )

    let catalogError: string | null = null
    if (options.mode !== 'fast' && !explicitlyOut) {
      try {
        this.cachedModels = await discoverClaudeModels(
          executablePath,
          this.deps.spawnProcess ?? spawn,
        )
      } catch (error) {
        this.cachedModels = null
        catalogError = error instanceof Error ? error.message : String(error)
      }
    }
    if (explicitlyOut) this.cachedModels = null
    this.bumpDateCounters()
    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      protocol: this.protocol,
      version: this.cachedVersion,
      installed: true,
      accountState: loggedIn
        ? 'signed_in'
        : explicitlyOut
          ? 'signed_out'
          : 'unknown',
      accountLabel,
      supportsNativeImageGen: false,
      models: this.cachedModels ?? [defaultModel],
      quota: loggedIn
        ? {
            mode: 'passive',
            planLabel: accountLabel,
            windowLabel: this.passiveQuota.windowLabel ?? '5 小时窗口',
            usedPercent: this.passiveQuota.usedPercent,
            resetsAt: this.passiveQuota.resetsAt,
            limited: this.passiveQuota.limited,
            creditsBalance: null,
            sourceTag: 'rate_limit_event 被动同步',
            usageUrl: 'https://claude.ai/settings/usage',
            pools:
              this.passiveQuota.weeklyUsedPercent !== null ||
              this.passiveQuota.fiveHourUsedPercent !== null
                ? [
                    {
                      id: 'claude',
                      label: 'Claude Code',
                      shortLabel: 'Claude',
                      weeklyUsedPercent: this.passiveQuota.weeklyUsedPercent,
                      weeklyResetsAt: this.passiveQuota.weeklyResetsAt,
                      fiveHourUsedPercent:
                        this.passiveQuota.fiveHourUsedPercent,
                      fiveHourResetsAt: this.passiveQuota.fiveHourResetsAt,
                      limited: this.passiveQuota.limited,
                    },
                  ]
                : null,
            localStats: {
              turnsToday: this.turnsToday,
              imagesToday: 0,
              sessionTokens: this.sessionTokens,
            },
            updatedAt: this.passiveQuota.updatedAt,
          }
        : null,
      error: explicitlyOut
        ? '请在终端运行 claude auth login 完成登录。'
        : catalogError,
    }
  }

  async resolveInstanceIdentity(options?: {
    homeDir?: string
    signal?: AbortSignal
    executablePath?: string | null
  }): Promise<CliProviderInstanceIdentity> {
    const executablePath = options?.executablePath ?? this.findExecutable()
    if (!executablePath) {
      return {
        instanceKey: null,
        verified: false,
        reason: 'executable_missing',
      }
    }
    const runner = this.deps.runCommand ?? runCliCommand
    let authRes: { status: number | null; stdout: string; stderr: string }
    try {
      authRes = await runner(executablePath, ['auth', 'status'], {
        timeoutMs: 4_000,
      })
    } catch {
      return {
        instanceKey: null,
        verified: false,
        executablePath,
        reason: 'auth_query_failed',
      }
    }
    if (options?.signal?.aborted) {
      return {
        instanceKey: null,
        verified: false,
        executablePath,
        reason: 'aborted',
      }
    }
    const parsed = parseClaudeAuthStatus(authRes.stdout)
    const home = options?.homeDir ?? homedir()
    const profileScope =
      parsed.configDirectory ??
      process.env.CLAUDE_CONFIG_DIR?.trim() ??
      join(home, '.claude')
    if (!parsed.loggedIn) {
      return {
        instanceKey: null,
        verified: false,
        executablePath,
        profileScope,
        reason: 'unauthenticated',
      }
    }
    if (!parsed.verifiedAccountIdentity) {
      // Login method / managed token without verifiable accountId or email:
      // preserve old bindings and refuse to silently cross-resume.
      return {
        instanceKey: null,
        verified: false,
        executablePath,
        profileScope,
        reason: 'instance_unverified',
      }
    }
    return {
      instanceKey: buildProviderInstanceKey({
        driver: this.id,
        executablePath,
        profileScope,
        accountIdentity: parsed.verifiedAccountIdentity,
      }),
      verified: true,
      executablePath,
      profileScope,
    }
  }

  private openWarmSession(
    sessionId: string,
    key: string,
    executablePath: string,
    mcpConfigPath: string,
    input: CliBridgeTurnInput,
    resumeSessionId: string | null,
  ): WarmClaudeSession {
    this.disposeSession(sessionId)
    const args = [
      '--print',
      '--input-format',
      'stream-json',
      '--output-format',
      'stream-json',
      '--verbose',
      '--include-partial-messages',
      '--mcp-config',
      mcpConfigPath,
      '--strict-mcp-config',
      '--permission-prompts',
      'host',
      '--allowedTools',
      'mcp__cutroom__*',
      '--disallowedTools',
      'Bash,Edit,Write,NotebookEdit',
    ]
    if (input.modelSlug) args.push('--model', input.modelSlug)
    if (input.reasoningEffort) args.push('--effort', input.reasoningEffort)
    if (resumeSessionId) args.push('--resume', resumeSessionId)

    const spawner = this.deps.spawnProcess ?? spawn
    const child = spawner(executablePath, args, {
      cwd: input.workspaceDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PATH: cliSearchPath(),
        DISABLE_AUTOUPDATER: '1',
      },
    })

    const warm: WarmClaudeSession = {
      key,
      child,
      conversationId: resumeSessionId,
      busy: false,
      stderrBuffer: '',
      onMessage: null,
      onExit: null,
    }

    child.stderr?.on('data', (chunk: Buffer) => {
      if (warm.stderrBuffer.length < 4096) {
        warm.stderrBuffer += chunk.toString('utf8')
      }
    })

    const rl = createInterface({ input: child.stdout!, crlfDelay: Infinity })
    rl.on('line', (line) => {
      const trimmed = line.trim()
      if (!trimmed) return
      let parsed: Record<string, unknown>
      try {
        parsed = JSON.parse(trimmed) as Record<string, unknown>
      } catch {
        return
      }
      warm.onMessage?.(parsed)
    })

    child.on('exit', (code) => {
      if (this.warmSessions.get(sessionId) === warm) {
        this.warmSessions.delete(sessionId)
      }
      warm.onExit?.(code)
    })

    // Send initialize control_request so Claude exposes control channel / model info cleanly.
    try {
      child.stdin?.write(
        `${JSON.stringify({
          type: 'control_request',
          request_id: `init-${randomUUID()}`,
          request: { subtype: 'initialize' },
        })}\n`,
      )
    } catch {
      // Handled on turn write.
    }

    this.warmSessions.set(sessionId, warm)
    return warm
  }

  private async respondPermission(
    warm: WarmClaudeSession,
    msg: Record<string, unknown>,
    input: CliBridgeTurnInput,
  ): Promise<void> {
    const requestId =
      typeof msg.request_id === 'string' ? msg.request_id : randomUUID()
    const req =
      msg.request && typeof msg.request === 'object'
        ? (msg.request as Record<string, unknown>)
        : {}
    const toolName =
      typeof req.tool_name === 'string' ? req.tool_name : 'unknown_tool'
    const toolInput =
      req.input && typeof req.input === 'object'
        ? (req.input as Record<string, unknown>)
        : {}

    let decision: CliBridgePermissionDecision = toolName.startsWith(
      'mcp__cutroom__',
    )
      ? 'allow'
      : 'deny'

    if (decision !== 'allow' && input.onPermissionRequest) {
      const summary = `Claude Code 请求执行工具：${toolName}`
      input.onEvent({
        type: 'permission_request',
        requestId,
        toolName,
        summary,
        raw: req,
      })
      try {
        decision = await input.onPermissionRequest({
          requestId,
          toolName,
          summary,
          raw: req,
        })
      } catch {
        decision = 'deny'
      }
    }

    const responsePayload =
      decision === 'deny'
        ? {
            behavior: 'deny',
            message: 'User denied tool execution in Cutroom.',
          }
        : {
            behavior: 'allow',
            updatedInput: toolInput,
          }

    try {
      warm.child.stdin?.write(
        `${JSON.stringify({
          type: 'control_response',
          response: {
            subtype: 'success',
            request_id: requestId,
            response: responsePayload,
          },
        })}\n`,
      )
    } catch {
      // Ignore if exited.
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const modelSelection = cliModelSelection(input.modelSlug)
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        modelSelection,
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Claude Code（claude），请先安装后再使用。',
        providerAcceptance: 'rejected',
      }
    }

    let verifiedInstanceKey: string | null = null
    let requestedResumeId: string | null = input.conversationId ?? null
    let initialResumeOutcome: CliBridgeResumeOutcome = requestedResumeId
      ? { outcome: 'native_resumed' }
      : { outcome: 'new_session' }

    if (input.resolveNativeSessionForInstance) {
      const identity = await this.resolveInstanceIdentity({
        homeDir: input.homeDir,
        signal: input.signal,
        executablePath,
      })
      if (input.signal.aborted) {
        return {
          modelSelection,
          reply: '',
          conversationId: null,
          aborted: true,
          resumeOutcome: { outcome: 'new_session' },
          providerAcceptance: 'rejected',
          verifiedInstanceKey: null,
          executablePath,
          reportedVersion: this.cachedVersion,
        }
      }
      verifiedInstanceKey = identity.verified ? identity.instanceKey : null
      if (verifiedInstanceKey) {
        requestedResumeId =
          input.resolveNativeSessionForInstance(verifiedInstanceKey) ?? null
        initialResumeOutcome = requestedResumeId
          ? { outcome: 'native_resumed' }
          : { outcome: 'new_session' }
      } else {
        requestedResumeId = null
        initialResumeOutcome = {
          outcome: 'new_session',
          reason:
            identity.reason === 'unauthenticated'
              ? 'unauthenticated'
              : 'instance_unverified',
        }
      }
    }

    const mcpConfigPath = writeWorkspaceClaudeMcpConfig(
      input.workspaceDir,
      input.mcpLauncherPath,
    )
    syncWorkspaceSkills(input.workspaceDir, this.id, input.skillsSourceDir)

    const effectiveInitialPrompt = input.resolveTurnPrompt
      ? input.resolveTurnPrompt(
          initialResumeOutcome.outcome === 'native_resumed'
            ? 'resumed'
            : 'fresh',
        )
      : input.prompt

    const firstAttempt = await this.executeClaudeAttempt({
      input,
      modelSelection,
      executablePath,
      mcpConfigPath,
      resumeSessionId: requestedResumeId,
      promptText: effectiveInitialPrompt,
      resumeOutcome: initialResumeOutcome,
      verifiedInstanceKey,
    })

    // Only retry as a fresh session with handoff fallback if `--resume` failed
    // BEFORE provider acceptance with a strictly definitive missing/unsupported error.
    if (
      requestedResumeId &&
      !firstAttempt.aborted &&
      firstAttempt.error &&
      firstAttempt.providerAcceptance !== 'accepted' &&
      !input.signal.aborted
    ) {
      const classified = classifyClaudeResumeFailure(
        `${firstAttempt.error}\n${firstAttempt.stderrSnapshot ?? ''}`,
      )
      if (classified.fallback) {
        const fallbackPromptText = input.resolveTurnPrompt
          ? input.resolveTurnPrompt('fresh')
          : (input.fallbackPrompt ?? input.prompt)
        return this.executeClaudeAttempt({
          input,
          modelSelection,
          executablePath,
          mcpConfigPath,
          resumeSessionId: null,
          promptText: fallbackPromptText,
          resumeOutcome: classified.outcome,
          verifiedInstanceKey,
        })
      }
      // Ambiguous / transient / auth failure: keep old binding untouched and do NOT resend.
      const { stderrSnapshot: _stderr, ...clean } = firstAttempt
      return {
        ...clean,
        conversationId: requestedResumeId,
        resumeOutcome: classified.outcome,
        providerAcceptance:
          classified.outcome.reason === 'unauthenticated'
            ? 'rejected'
            : 'uncertain',
      }
    }

    const { stderrSnapshot: _stderr, ...clean } = firstAttempt
    return clean
  }

  private async executeClaudeAttempt(params: {
    input: CliBridgeTurnInput
    modelSelection: ReturnType<typeof cliModelSelection>
    executablePath: string
    mcpConfigPath: string
    resumeSessionId: string | null
    promptText: string
    resumeOutcome: CliBridgeResumeOutcome
    verifiedInstanceKey: string | null
  }): Promise<CliBridgeTurnOutcome & { stderrSnapshot?: string }> {
    const {
      input,
      modelSelection,
      executablePath,
      mcpConfigPath,
      resumeSessionId,
      promptText,
      resumeOutcome,
      verifiedInstanceKey,
    } = params

    const key = [
      input.mcpLauncherPath,
      input.workspaceDir,
      input.modelSlug,
      input.reasoningEffort ?? '',
      resumeSessionId ?? '',
    ].join('\u0000')
    const existing = this.warmSessions.get(input.sessionId)
    const canReuse =
      existing &&
      existing.key === key &&
      !existing.busy &&
      existing.child.exitCode === null &&
      !existing.child.killed
    const warm = canReuse
      ? existing
      : this.openWarmSession(
          input.sessionId,
          key,
          executablePath,
          mcpConfigPath,
          input,
          resumeSessionId,
        )

    modelSelection.sent = input.modelSlug || null
    this.bumpDateCounters()
    this.turnsToday += 1
    warm.busy = true
    let streamedText = ''
    let finalResponse = ''
    let conversationId = warm.conversationId
    let settled = false
    let accepted = false
    let effectiveResumeOutcome: CliBridgeResumeOutcome = resumeOutcome
    let sentUserPrompt = false
    const activeToolNames = new Map<string, string>()

    const emitAcceptedIfNeeded = (confirmedSessionId: string | null) => {
      if (accepted) return
      accepted = true
      input.onEvent({
        type: 'turn_accepted',
        nativeSessionId: confirmedSessionId ?? conversationId ?? '',
        resumeOutcome: effectiveResumeOutcome,
        verifiedInstanceKey,
      })
    }

    const imageBlocks: Array<Record<string, unknown>> = []
    const attachmentDeliveries: AttachmentDeliveryItem[] = []
    for (const att of input.attachments ?? []) {
      if (att.kind === 'image') {
        if (att.missingReason || !att.bytes) {
          attachmentDeliveries.push({
            attachmentId: att.attachmentId,
            kind: 'image',
            mime: att.mime,
            ...(att.name ? { name: att.name } : {}),
            status: 'missing',
            reason: att.missingReason ?? 'attachment_bytes_missing',
          })
        } else {
          imageBlocks.push({
            type: 'image',
            source: {
              type: 'base64',
              media_type: att.mime,
              data: att.bytes.toString('base64'),
            },
          })
          attachmentDeliveries.push({
            attachmentId: att.attachmentId,
            kind: 'image',
            mime: att.mime,
            ...(att.name ? { name: att.name } : {}),
            status: 'sent',
            deliveryMethod: 'stream_json_image_block',
          })
        }
      } else {
        attachmentDeliveries.push(classifyNonImageAttachment(att))
      }
    }

    return await new Promise<CliBridgeTurnOutcome & { stderrSnapshot?: string }>(
      (resolve) => {
        const finish = (
          outcome: CliBridgeTurnOutcome & { stderrSnapshot?: string },
        ) => {
          if (settled) return
          settled = true
          warm.busy = false
          warm.onMessage = null
          warm.onExit = null
          input.signal.removeEventListener('abort', onAbort)
          resolve({
            ...outcome,
            modelSelection,
            verifiedInstanceKey,
            executablePath,
            reportedVersion: this.cachedVersion,
            ...(attachmentDeliveries.length > 0
              ? { attachmentDeliveries }
              : {}),
          })
        }

        const onAbort = () => {
          if (sentUserPrompt) {
            try {
              warm.child.stdin?.write(
                `${JSON.stringify({
                  type: 'control_request',
                  request_id: `interrupt-${randomUUID()}`,
                  request: { subtype: 'interrupt' },
                })}\n`,
              )
            } catch {
              // Ignore if stdin closed.
            }
          }
          finish({
            reply: streamedText.trim(),
            conversationId,
            aborted: true,
            resumeOutcome: effectiveResumeOutcome,
            providerAcceptance: accepted
              ? 'accepted'
              : sentUserPrompt
                ? 'uncertain'
                : 'rejected',
            stderrSnapshot: warm.stderrBuffer,
          })
          this.disposeSession(input.sessionId)
        }
        if (input.signal.aborted) {
          onAbort()
          return
        }
        input.signal.addEventListener('abort', onAbort, { once: true })

        warm.onMessage = (msg) => {
          const msgType = typeof msg.type === 'string' ? msg.type : ''

          if (typeof msg.session_id === 'string' && msg.session_id) {
            if (resumeSessionId && msg.session_id !== resumeSessionId) {
              // Guard against silent session mismatch when --resume was requested.
              const mismatchMsg = `Claude Code --resume 返回了不匹配的会话 ID (${msg.session_id} !== ${resumeSessionId})。`
              input.onEvent({ type: 'error', message: mismatchMsg })
              finish({
                reply: streamedText.trim(),
                conversationId: resumeSessionId,
                aborted: false,
                error: mismatchMsg,
                resumeOutcome: {
                  outcome: 'uncertain',
                  reason: 'ambiguous_delivery',
                },
                providerAcceptance: 'uncertain',
                stderrSnapshot: warm.stderrBuffer,
              })
              this.disposeSession(input.sessionId)
              return
            }
            if (conversationId !== msg.session_id) {
              conversationId = msg.session_id
              warm.conversationId = msg.session_id
              input.onEvent({ type: 'conversation_id', id: msg.session_id })
            }
          }

          if (msgType === 'rate_limit_event') {
            const info =
              msg.rate_limit_info && typeof msg.rate_limit_info === 'object'
                ? (msg.rate_limit_info as Record<string, unknown>)
                : null
            if (info) {
              const rawUtil =
                typeof info.utilization === 'number' &&
                Number.isFinite(info.utilization)
                  ? info.utilization
                  : null
              const usedPercent =
                rawUtil === null
                  ? this.passiveQuota.usedPercent
                  : rawUtil <= 1
                    ? Math.round(rawUtil * 100)
                    : Math.round(rawUtil)
              const rawReset =
                typeof info.resetsAt === 'number' &&
                Number.isFinite(info.resetsAt)
                  ? info.resetsAt < 10_000_000_000
                    ? info.resetsAt * 1000
                    : info.resetsAt
                  : this.passiveQuota.resetsAt
              const typeStr =
                typeof info.rateLimitType === 'string' ? info.rateLimitType : ''
              const isWeekly = /seven_day|weekly|7d/i.test(typeStr)
              const isFiveHour = /five_hour|5h/i.test(typeStr)
              const windowLabel = isWeekly
                ? '7 天窗口'
                : isFiveHour
                  ? '5 小时窗口'
                  : this.passiveQuota.windowLabel
              const statusStr =
                typeof info.status === 'string' ? info.status : ''
              const clampedPct =
                usedPercent !== null
                  ? Math.max(0, Math.min(100, usedPercent))
                  : null
              let weeklyUsedPercent = this.passiveQuota.weeklyUsedPercent
              let weeklyResetsAt = this.passiveQuota.weeklyResetsAt
              let fiveHourUsedPercent = this.passiveQuota.fiveHourUsedPercent
              let fiveHourResetsAt = this.passiveQuota.fiveHourResetsAt
              if (clampedPct !== null) {
                if (isWeekly) {
                  weeklyUsedPercent = clampedPct
                  weeklyResetsAt = rawReset
                } else {
                  fiveHourUsedPercent = clampedPct
                  fiveHourResetsAt = rawReset
                }
              }
              const unified =
                info.unifiedWindows && typeof info.unifiedWindows === 'object'
                  ? (info.unifiedWindows as Record<string, unknown>)
                  : null
              if (unified) {
                for (const [k, rawWin] of Object.entries(unified)) {
                  if (!rawWin || typeof rawWin !== 'object') continue
                  const wObj = rawWin as Record<string, unknown>
                  const u =
                    typeof wObj.utilization === 'number' &&
                    Number.isFinite(wObj.utilization)
                      ? Math.max(
                          0,
                          Math.min(
                            100,
                            Math.round(
                              wObj.utilization <= 1
                                ? wObj.utilization * 100
                                : wObj.utilization,
                            ),
                          ),
                        )
                      : null
                  const r =
                    typeof wObj.resetsAt === 'number' &&
                    Number.isFinite(wObj.resetsAt)
                      ? wObj.resetsAt < 10_000_000_000
                        ? wObj.resetsAt * 1000
                        : wObj.resetsAt
                      : null
                  if (u === null) continue
                  if (/seven_day|7d|week/i.test(k)) {
                    weeklyUsedPercent = u
                    if (r !== null) weeklyResetsAt = r
                  } else if (/five_hour|5h/i.test(k)) {
                    fiveHourUsedPercent = u
                    if (r !== null) fiveHourResetsAt = r
                  }
                }
              }
              this.passiveQuota = {
                usedPercent: clampedPct,
                windowLabel,
                resetsAt: rawReset,
                weeklyUsedPercent,
                weeklyResetsAt,
                fiveHourUsedPercent,
                fiveHourResetsAt,
                limited:
                  statusStr === 'rejected' ||
                  (clampedPct !== null && clampedPct >= 100),
                updatedAt: new Date().toISOString(),
              }
            }
            return
          }

          if (msgType === 'control_request') {
            const req =
              msg.request && typeof msg.request === 'object'
                ? (msg.request as Record<string, unknown>)
                : {}
            if (req.subtype === 'can_use_tool') {
              emitAcceptedIfNeeded(conversationId)
              void this.respondPermission(warm, msg, input)
            }
            return
          }

          if (msgType === 'stream_event') {
            emitAcceptedIfNeeded(conversationId)
            const ev =
              msg.event && typeof msg.event === 'object'
                ? (msg.event as Record<string, unknown>)
                : null
            if (!ev) return
            if (ev.type === 'content_block_delta') {
              const delta =
                ev.delta && typeof ev.delta === 'object'
                  ? (ev.delta as Record<string, unknown>)
                  : null
              if (
                delta?.type === 'text_delta' &&
                typeof delta.text === 'string'
              ) {
                streamedText += delta.text
                input.onEvent({ type: 'text_delta', text: delta.text })
              } else if (
                delta?.type === 'thinking_delta' &&
                typeof delta.thinking === 'string'
              ) {
                input.onEvent({ type: 'thinking_delta', text: delta.thinking })
              }
            } else if (ev.type === 'content_block_start') {
              const block =
                ev.content_block && typeof ev.content_block === 'object'
                  ? (ev.content_block as Record<string, unknown>)
                  : null
              if (
                block?.type === 'tool_use' &&
                typeof block.name === 'string'
              ) {
                const callId =
                  typeof block.id === 'string' ? block.id : undefined
                if (callId) activeToolNames.set(callId, block.name)
                input.onEvent({
                  type: 'tool_start',
                  ...(callId ? { callId } : {}),
                  name: block.name,
                })
              }
            }
            return
          }

          if (msgType === 'assistant') {
            emitAcceptedIfNeeded(conversationId)
            const message =
              msg.message && typeof msg.message === 'object'
                ? (msg.message as Record<string, unknown>)
                : null
            if (
              typeof message?.model === 'string' &&
              message.model &&
              message.model !== '<synthetic>' &&
              !msg.error
            ) {
              modelSelection.confirmed = message.model
              modelSelection.source = 'assistant.message.model'
            }
            const content = Array.isArray(message?.content)
              ? message.content
              : []
            for (const rawBlock of content) {
              if (!rawBlock || typeof rawBlock !== 'object') continue
              const block = rawBlock as Record<string, unknown>
              if (block.type === 'tool_use' && typeof block.name === 'string') {
                const callId =
                  typeof block.id === 'string' ? block.id : undefined
                if (!callId || !activeToolNames.has(callId)) {
                  if (callId) activeToolNames.set(callId, block.name)
                  input.onEvent({
                    type: 'tool_start',
                    ...(callId ? { callId } : {}),
                    name: block.name,
                    ...(block.input !== undefined
                      ? { detail: JSON.stringify(block.input).slice(0, 400) }
                      : {}),
                  })
                }
              } else if (
                block.type === 'text' &&
                typeof block.text === 'string' &&
                !streamedText
              ) {
                finalResponse += block.text
              }
            }
            return
          }

          if (msgType === 'user') {
            const message =
              msg.message && typeof msg.message === 'object'
                ? (msg.message as Record<string, unknown>)
                : null
            const content = Array.isArray(message?.content)
              ? message.content
              : []
            for (const rawBlock of content) {
              if (!rawBlock || typeof rawBlock !== 'object') continue
              const block = rawBlock as Record<string, unknown>
              if (block.type === 'tool_result') {
                const callId =
                  typeof block.tool_use_id === 'string'
                    ? block.tool_use_id
                    : undefined
                const name =
                  (callId ? activeToolNames.get(callId) : undefined) ?? 'tool'
                input.onEvent({
                  type: 'tool_end',
                  ...(callId ? { callId } : {}),
                  name,
                  isError: block.is_error === true,
                })
              }
            }
            return
          }

          if (msgType === 'result') {
            const usage =
              msg.usage && typeof msg.usage === 'object'
                ? (msg.usage as Record<string, unknown>)
                : null
            if (usage) {
              const inTok =
                typeof usage.input_tokens === 'number' ? usage.input_tokens : 0
              const outTok =
                typeof usage.output_tokens === 'number'
                  ? usage.output_tokens
                  : 0
              if (inTok + outTok > 0) {
                this.bumpDateCounters()
                this.sessionTokens += inTok + outTok
              }
            }
            const isError = msg.is_error === true || msg.subtype === 'error'
            const resultText =
              typeof msg.result === 'string' ? msg.result.trim() : ''
            if (isError) {
              const errorMsg =
                resultText ||
                (Array.isArray(msg.errors) && typeof msg.errors[0] === 'string'
                  ? msg.errors[0]
                  : 'Claude Code 执行失败。')
              if (accepted) {
                input.onEvent({ type: 'error', message: errorMsg })
              } else if (!resumeSessionId) {
                input.onEvent({ type: 'error', message: errorMsg })
              }
              const providerTurnStatus: CliBridgeProviderTurnStatus | undefined =
                accepted ? 'failed' : undefined
              finish({
                reply: streamedText.trim(),
                conversationId,
                aborted: false,
                error: errorMsg,
                resumeOutcome: effectiveResumeOutcome,
                providerAcceptance: accepted ? 'accepted' : 'rejected',
                ...(providerTurnStatus ? { providerTurnStatus } : {}),
                stderrSnapshot: warm.stderrBuffer,
              })
              this.disposeSession(input.sessionId)
              return
            }
            emitAcceptedIfNeeded(conversationId)
            const reply = (resultText || streamedText || finalResponse).trim()
            if (reply && !streamedText) {
              input.onEvent({ type: 'text_delta', text: reply })
            }
            input.onEvent({ type: 'done', reply })
            finish({
              reply,
              conversationId,
              aborted: false,
              resumeOutcome: effectiveResumeOutcome,
              providerAcceptance: 'accepted',
              providerTurnStatus: 'completed',
              stderrSnapshot: warm.stderrBuffer,
            })
          }
        }

        warm.onExit = (code) => {
          const stderrSummary = warm.stderrBuffer.trim()
          const message = stderrSummary
            ? `Claude Code 提前退出 (code ${code ?? -1})：${stderrSummary.slice(0, 300)}`
            : `Claude Code 提前退出 (code ${code ?? -1})。`
          if (!resumeSessionId || accepted) {
            input.onEvent({ type: 'error', message })
          }
          finish({
            reply: streamedText.trim(),
            conversationId,
            aborted: false,
            error: message,
            resumeOutcome: effectiveResumeOutcome,
            providerAcceptance: accepted ? 'accepted' : 'uncertain',
            stderrSnapshot: warm.stderrBuffer,
          })
        }

        try {
          sentUserPrompt = true
          const messageContent =
            imageBlocks.length > 0
              ? [{ type: 'text', text: promptText }, ...imageBlocks]
              : promptText
          warm.child.stdin?.write(
            `${JSON.stringify({
              type: 'user',
              message: { role: 'user', content: messageContent },
            })}\n`,
          )
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          input.onEvent({ type: 'error', message })
          finish({
            reply: '',
            conversationId,
            aborted: false,
            error: message,
            resumeOutcome: effectiveResumeOutcome,
            providerAcceptance: 'rejected',
            stderrSnapshot: warm.stderrBuffer,
          })
          this.disposeSession(input.sessionId)
        }
      },
    )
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
