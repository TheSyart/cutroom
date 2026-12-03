/**
 * Official Codex CLI (`codex`) unified adapter over `CodexAppServerHost`.
 *
 * Strictly zero credential touching: detects status via `codex login status`
 * and `codex debug models`, syncs Cutroom domain skills into `.agents/skills/`,
 * and runs all turns inside the shared resident `codex app-server` process.
 */
import { CodexAppServerHost } from './codex-app-server-host'
import { resolveCliExecutable, runCliCommand } from './cli-executable'
import { syncWorkspaceSkills } from './workspace-skills-sync'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgeStatus,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
} from './types'

export function parseCodexModelsJson(output: string): CliBridgeModel[] {
  const start = output.indexOf('{')
  if (start === -1) return []
  try {
    const parsed = JSON.parse(output.slice(start)) as {
      models?: Array<Record<string, unknown>>
    }
    if (!Array.isArray(parsed.models)) return []
    const seen = new Set<string>()
    return parsed.models
      .filter((entry) => entry && entry.visibility === 'list')
      .sort(
        (a, b) =>
          (typeof a.priority === 'number' ? a.priority : 999) -
          (typeof b.priority === 'number' ? b.priority : 999),
      )
      .flatMap((entry): CliBridgeModel[] => {
        const slug = typeof entry.slug === 'string' ? entry.slug.trim() : ''
        if (!slug || seen.has(slug)) return []
        seen.add(slug)
        const name =
          typeof entry.display_name === 'string' && entry.display_name.trim()
            ? entry.display_name.trim()
            : slug
        const description =
          typeof entry.description === 'string' && entry.description.trim()
            ? entry.description.trim()
            : 'Codex CLI 官方账号模型'
        const efforts = Array.isArray(entry.supported_reasoning_levels)
          ? (entry.supported_reasoning_levels as Array<Record<string, unknown>>)
              .map((lvl) => (typeof lvl?.effort === 'string' ? lvl.effort : ''))
              .filter(Boolean)
          : ['low', 'medium', 'high', 'xhigh']
        const defaultEffort =
          typeof entry.default_reasoning_level === 'string' &&
          entry.default_reasoning_level
            ? entry.default_reasoning_level
            : efforts.includes('high')
              ? 'high'
              : (efforts[0] ?? null)
        return [{ slug, name, description, efforts, defaultEffort }]
      })
  } catch {
    return []
  }
}

export class CodexCliAdapter implements CliBridgeAdapter {
  readonly id = 'codex_cli' as const
  readonly title = 'Codex (codex)'
  readonly executable = 'codex'
  readonly protocol = 'app-server' as const

  private cachedModels: CliBridgeModel[] | null = null
  private cachedVersion: string | null = null
  private readonly sessionThreads = new Map<string, string>()
  private statsDate = new Date().toISOString().slice(0, 10)
  private turnsToday = 0
  private imagesToday = 0

  private bumpDateCounters(): void {
    const today = new Date().toISOString().slice(0, 10)
    if (today !== this.statsDate) {
      this.statsDate = today
      this.turnsToday = 0
      this.imagesToday = 0
    }
  }

  recordImageOutcome(ok: boolean): void {
    this.bumpDateCounters()
    if (ok) this.imagesToday += 1
  }

  private buildQuota(
    signedIn: boolean,
  ): NonNullable<CliBridgeStatus['quota']> | null {
    if (!signedIn) return null
    this.bumpDateCounters()
    const snap = this.host.getCachedAccountQuota()
    const hasAnyWindow =
      snap !== null &&
      (snap.weeklyUsedPercent !== null || snap.fiveHourUsedPercent !== null)
    return {
      mode: 'exact',
      planLabel: snap?.planLabel ?? null,
      windowLabel: snap?.windowLabel ?? '7 天窗口',
      usedPercent: snap?.usedPercent ?? null,
      resetsAt: snap?.resetsAt ?? null,
      limited: snap?.limited ?? false,
      creditsBalance: snap?.creditsBalance ?? null,
      sourceTag: 'account/rateLimits/read',
      usageUrl: 'https://chatgpt.com/codex/settings/usage',
      pools: hasAnyWindow
        ? [
            {
              id: 'codex',
              label: 'Codex',
              shortLabel: 'Codex',
              weeklyUsedPercent: snap.weeklyUsedPercent,
              weeklyResetsAt: snap.weeklyResetsAt,
              fiveHourUsedPercent: snap.fiveHourUsedPercent,
              fiveHourResetsAt: snap.fiveHourResetsAt,
              limited: snap.limited,
            },
          ]
        : null,
      localStats: {
        turnsToday: this.turnsToday,
        imagesToday: this.imagesToday,
      },
      updatedAt: snap?.updatedAt ?? null,
    }
  }

  constructor(
    private readonly host: CodexAppServerHost,
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      runCommand?: typeof runCliCommand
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

    const defaultModel: CliBridgeModel = {
      slug: '',
      name: 'CLI 默认模型',
      description: '跟随本机 Codex 账号默认设置',
      efforts: ['low', 'medium', 'high', 'xhigh'],
      defaultEffort: 'high',
    }

    const runner = this.deps.runCommand ?? runCliCommand
    if (options.mode === 'fast') {
      const loginRes = await runner(executablePath, ['login', 'status'], {
        timeoutMs: 3_000,
      })
      const out = `${loginRes.stdout} ${loginRes.stderr}`.trim()
      const signedIn = loginRes.status === 0 && /logged\s*in/i.test(out)
      const signedOut = /not\s*logged\s*in|logged\s*out/i.test(out)
      const snap = this.host.getCachedAccountQuota()
      const accountLabel = signedIn
        ? (snap?.email ??
          (out.replace(/^logged\s*in\s*(?:using\s*)?/i, '').trim() ||
            'ChatGPT'))
        : null
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath,
        protocol: this.protocol,
        version: this.cachedVersion,
        installed: true,
        accountState: signedIn
          ? 'signed_in'
          : signedOut
            ? 'signed_out'
            : 'unknown',
        accountLabel,
        supportsNativeImageGen: true,
        models: this.cachedModels
          ? [defaultModel, ...this.cachedModels]
          : [defaultModel],
        quota: this.buildQuota(signedIn),
        error: signedOut ? '请在终端运行 codex login 完成登录。' : null,
      }
    }

    const [versionRes, loginRes, modelsRes] = await Promise.all([
      runner(executablePath, ['--version'], { timeoutMs: 4_000 }),
      runner(executablePath, ['login', 'status'], { timeoutMs: 5_000 }),
      runner(executablePath, ['debug', 'models'], { timeoutMs: 10_000 }),
    ])
    const versionMatch = /([0-9]+\.[0-9]+\.[0-9]+)/.exec(versionRes.stdout)
    if (versionMatch?.[1]) this.cachedVersion = versionMatch[1]

    const loginText = `${loginRes.stdout} ${loginRes.stderr}`.trim()
    const signedIn = loginRes.status === 0 && /logged\s*in/i.test(loginText)
    const signedOut = /not\s*logged\s*in|logged\s*out/i.test(loginText)

    const parsedModels = parseCodexModelsJson(modelsRes.stdout)
    if (parsedModels.length > 0) this.cachedModels = parsedModels

    const effectiveSignedIn =
      signedIn || (!signedOut && parsedModels.length > 0)
    const quotaSnap = effectiveSignedIn
      ? await this.host.readAccountQuota({ maxAgeMs: 15_000 }).catch(() => null)
      : null
    const accountLabel = effectiveSignedIn
      ? (quotaSnap?.email ??
        (loginText.replace(/^logged\s*in\s*(?:using\s*)?/i, '').trim() ||
          'ChatGPT'))
      : null

    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      protocol: this.protocol,
      version: this.cachedVersion,
      installed: true,
      accountState: signedIn
        ? 'signed_in'
        : signedOut
          ? 'signed_out'
          : parsedModels.length > 0
            ? 'signed_in'
            : 'unknown',
      accountLabel,
      supportsNativeImageGen: true,
      models: this.cachedModels
        ? [defaultModel, ...this.cachedModels]
        : [defaultModel],
      quota: this.buildQuota(effectiveSignedIn),
      error: signedOut ? '请在终端运行 codex login 完成登录。' : null,
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Codex CLI（codex），请先安装后再使用。',
      }
    }

    this.bumpDateCounters()
    this.turnsToday += 1
    this.host.setMcpLauncherPath(input.mcpLauncherPath)
    syncWorkspaceSkills(input.workspaceDir, this.id, input.skillsSourceDir)

    const existingThreadId =
      input.conversationId ?? this.sessionThreads.get(input.sessionId) ?? null
    try {
      const outcome = await this.host.runChatTurn({
        threadId: existingThreadId,
        cwd: input.workspaceDir,
        ...(input.modelSlug ? { model: input.modelSlug } : {}),
        ...(input.reasoningEffort ? { effort: input.reasoningEffort } : {}),
        prompt: input.prompt,
        developerInstructions:
          'You are operating inside Cutroom via the `cutroom` MCP server. Use `cutroom` tools directly for video inspection, editing, precision draft editing, motion authoring, and image/cover generation. Never modify Cutroom internal JSON files directly with shell commands.',
        signal: input.signal,
        onEvent: input.onEvent,
        onPermissionRequest: input.onPermissionRequest,
      })
      if (outcome.threadId) {
        this.sessionThreads.set(input.sessionId, outcome.threadId)
      }
      return {
        reply: outcome.reply,
        conversationId: outcome.threadId || existingThreadId,
        aborted: outcome.aborted,
        ...(outcome.error ? { error: outcome.error } : {}),
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      input.onEvent({ type: 'error', message })
      return {
        reply: '',
        conversationId: existingThreadId,
        aborted: input.signal.aborted,
        error: message,
      }
    }
  }

  disposeSession(sessionId: string): void {
    this.sessionThreads.delete(sessionId)
  }

  disposeAll(): void {
    this.sessionThreads.clear()
    this.host.close()
  }
}
