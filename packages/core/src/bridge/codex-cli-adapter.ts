/**
 * Official Codex CLI (`codex`) unified adapter over `CodexAppServerHost`.
 *
 * Strictly zero credential touching: detects status via `codex login status`
 * and app-server `model/list`, syncs Cutroom domain skills into `.agents/skills/`,
 * and runs all turns inside the shared resident `codex app-server` process.
 */
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  classifyNonImageAttachment,
  type AttachmentDeliveryItem,
} from './attachment-delivery'
import {
  CodexAppServerHost,
  formatCodexAccountIdentity,
} from './codex-app-server-host'
import { runCliCommand } from './cli-executable'
import {
  buildProviderInstanceKey,
  normalizeWorkspaceIdentity,
} from './session-bindings'
import { syncWorkspaceSkills } from './workspace-skills-sync'
import { cliModelSelection } from './types'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgeStatus,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
  CliProviderInstanceIdentity,
} from './types'

export class CodexCliAdapter implements CliBridgeAdapter {
  readonly id = 'codex_cli' as const
  readonly title = 'Codex (codex)'
  readonly executable = 'codex'
  readonly protocol = 'app-server' as const
  readonly supportsDurableBinding = true as const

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

  private async findExecutable(): Promise<string | null> {
    return this.deps.resolveExecutable
      ? this.deps.resolveExecutable(this.executable)
      : this.host.executablePath()
  }

  async detectStatus(
    options: CliDetectOptions = {},
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>> {
    const executablePath = await this.findExecutable()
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
      efforts: [],
      defaultEffort: null,
    }

    const runner = this.deps.runCommand ?? runCliCommand
    if (options.mode === 'fast') {
      const loginRes = await runner(executablePath, ['login', 'status'], {
        timeoutMs: 3_000,
      })
      const out = `${loginRes.stdout} ${loginRes.stderr}`.trim()
      const signedOut = /not\s*logged\s*in|logged\s*out/i.test(out)
      const signedIn =
        !signedOut && loginRes.status === 0 && /logged\s*in/i.test(out)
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

    const [versionRes, loginRes] = await Promise.all([
      runner(executablePath, ['--version'], { timeoutMs: 4_000 }),
      runner(executablePath, ['login', 'status'], { timeoutMs: 5_000 }),
    ])
    const versionMatch = /([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9a-z.-]+)?)/i.exec(
      versionRes.stdout,
    )
    if (versionMatch?.[1]) this.cachedVersion = versionMatch[1]

    const loginText = `${loginRes.stdout} ${loginRes.stderr}`.trim()
    const signedOut = /not\s*logged\s*in|logged\s*out/i.test(loginText)
    const signedIn =
      !signedOut && loginRes.status === 0 && /logged\s*in/i.test(loginText)

    let catalogError: string | null = null
    try {
      this.cachedModels = signedOut ? null : await this.host.listModels()
    } catch (error) {
      this.cachedModels = null
      catalogError = error instanceof Error ? error.message : String(error)
    }
    const effectiveSignedIn = signedIn && !signedOut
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
          : 'unknown',
      accountLabel,
      supportsNativeImageGen: true,
      models: this.cachedModels
        ? [defaultModel, ...this.cachedModels]
        : [defaultModel],
      quota: this.buildQuota(effectiveSignedIn),
      error: signedOut ? '请在终端运行 codex login 完成登录。' : catalogError,
    }
  }

  async resolveInstanceIdentity(
    options: { homeDir?: string; signal?: AbortSignal } = {},
  ): Promise<CliProviderInstanceIdentity> {
    const executablePath = await this.findExecutable()
    const rawProfile =
      process.env.CODEX_HOME?.trim() ||
      join(options.homeDir ?? homedir(), '.codex')
    const profileScope = normalizeWorkspaceIdentity(rawProfile)
    if (!executablePath || options.signal?.aborted) {
      return { instanceKey: null, verified: false, profileScope }
    }

    // Strict live identity check: only a unique account identifier (email or
    // accountId) from account/read counts as verified. Generic auth method
    // strings (apiKey / "Logged in using ChatGPT") never authorize native reuse.
    const identity = await this.host.readAccountIdentity()
    if (!identity?.verified) {
      return { instanceKey: null, verified: false, profileScope }
    }
    const accountIdentity = formatCodexAccountIdentity(identity)
    if (!accountIdentity) {
      return { instanceKey: null, verified: false, profileScope }
    }
    return {
      instanceKey: buildProviderInstanceKey({
        driver: this.id,
        executablePath,
        profileScope,
        accountIdentity,
      }),
      verified: true,
      accountLabel: identity.email ?? identity.accountId,
      profileScope,
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const modelSelection = cliModelSelection(input.modelSlug)
    const executablePath = await this.findExecutable()
    if (!executablePath) {
      return {
        modelSelection,
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Codex CLI（codex），请先安装后再使用。',
        resumeOutcome: { outcome: 'new_session' },
        providerAcceptance: 'rejected',
        verifiedInstanceKey: null,
      }
    }

    this.bumpDateCounters()
    this.turnsToday += 1
    syncWorkspaceSkills(input.workspaceDir, this.id, input.skillsSourceDir)

    const rawProfile =
      process.env.CODEX_HOME?.trim() ||
      join(input.homeDir ?? homedir(), '.codex')
    const profileScope = normalizeWorkspaceIdentity(rawProfile)
    const fallbackThreadId =
      input.conversationId !== undefined
        ? input.conversationId
        : (this.sessionThreads.get(input.sessionId) ?? null)

    const localImagePaths: string[] = []
    const attachmentDeliveries: AttachmentDeliveryItem[] = []
    for (const att of input.attachments ?? []) {
      if (att.kind === 'image') {
        if (att.missingReason || !att.localPath) {
          attachmentDeliveries.push({
            attachmentId: att.attachmentId,
            kind: 'image',
            mime: att.mime,
            ...(att.name ? { name: att.name } : {}),
            status: 'missing',
            reason: att.missingReason ?? 'attachment_path_missing',
          })
        } else {
          localImagePaths.push(att.localPath)
          attachmentDeliveries.push({
            attachmentId: att.attachmentId,
            kind: 'image',
            mime: att.mime,
            ...(att.name ? { name: att.name } : {}),
            status: 'sent',
            deliveryMethod: 'local_image_path',
          })
        }
      } else {
        attachmentDeliveries.push(classifyNonImageAttachment(att))
      }
    }

    try {
      const outcome = await this.host.runChatTurn({
        modelSelection,
        threadId: input.resolveNativeSessionForInstance
          ? null
          : fallbackThreadId,
        hasDurableBindingCandidate: Boolean(
          input.hasDurableBindingCandidate || fallbackThreadId,
        ),
        resolveThreadForAccount: (identity, context) => {
          if (!identity.verified || !context.executablePath) {
            return { instanceKey: null, threadId: null }
          }
          const accountIdentity = formatCodexAccountIdentity(identity)
          if (!accountIdentity) {
            return { instanceKey: null, threadId: null }
          }
          const instanceKey = buildProviderInstanceKey({
            driver: this.id,
            executablePath: context.executablePath,
            profileScope,
            accountIdentity,
          })
          const threadId = input.resolveNativeSessionForInstance
            ? input.resolveNativeSessionForInstance(instanceKey)
            : fallbackThreadId
          return { instanceKey, threadId }
        },
        cwd: input.workspaceDir,
        mcpLauncherPath: input.mcpLauncherPath,
        ...(input.modelSlug ? { model: input.modelSlug } : {}),
        ...(input.reasoningEffort ? { effort: input.reasoningEffort } : {}),
        prompt: input.prompt,
        ...(input.fallbackPrompt !== undefined
          ? { fallbackPrompt: input.fallbackPrompt }
          : {}),
        ...(input.resolveTurnPrompt
          ? { resolveTurnPrompt: input.resolveTurnPrompt }
          : {}),
        ...(localImagePaths.length > 0 ? { localImagePaths } : {}),
        developerInstructions:
          'You are operating inside Cutroom via the `cutroom` MCP server. Use `cutroom` tools directly for video inspection, editing, precision draft editing, motion authoring, and image/cover generation. Never modify Cutroom internal JSON files directly with shell commands.',
        signal: input.signal,
        onEvent: input.onEvent,
        onPermissionRequest: input.onPermissionRequest,
      })
      if (outcome.threadId && outcome.verifiedInstanceKey) {
        this.sessionThreads.set(input.sessionId, outcome.threadId)
      }
      return {
        modelSelection: outcome.modelSelection ?? modelSelection,
        reply: outcome.reply,
        conversationId: outcome.threadId || null,
        aborted: outcome.aborted,
        ...(outcome.error ? { error: outcome.error } : {}),
        ...(outcome.resumeOutcome
          ? { resumeOutcome: outcome.resumeOutcome }
          : {}),
        ...(outcome.providerAcceptance
          ? { providerAcceptance: outcome.providerAcceptance }
          : {}),
        ...(outcome.providerTurnStatus
          ? { providerTurnStatus: outcome.providerTurnStatus }
          : {}),
        verifiedInstanceKey: outcome.verifiedInstanceKey ?? null,
        executablePath: outcome.executablePath ?? executablePath,
        reportedVersion: outcome.reportedVersion ?? null,
        ...(attachmentDeliveries.length > 0 ? { attachmentDeliveries } : {}),
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      input.onEvent({ type: 'error', message })
      return {
        modelSelection,
        reply: '',
        conversationId: null,
        aborted: input.signal.aborted,
        error: message,
        resumeOutcome: { outcome: 'uncertain', reason: 'ambiguous_delivery' },
        providerAcceptance: 'uncertain',
        verifiedInstanceKey: null,
        executablePath,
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
