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
import { DIRECTOR_PROTOCOL } from '../editing/review/director-prompt'
import { EmperorError } from '../errors'
import type {
  HarnessHost,
  SubmitInput,
  SubmitResult,
} from '../harness/host/host'
import { createAssistantMessage } from '../types/messages'
import {
  planIncrementalHandoff,
  projectHandoffDeliveries,
  recordHandoffDelivery,
  type IncrementalHandoffPlan,
} from './handoff-delivery'
import { handoffBrief } from './handoff-history'
import {
  buildAttachmentFailureNotice,
  classifyNonImageAttachment,
  recordAttachmentDelivery,
  type AttachmentDeliveryItem,
  type ResolvedCliAttachment,
} from './attachment-delivery'
import { AntigravityCliAdapter } from './antigravity-adapter'
import { ClaudeCodeAdapter } from './claude-code-adapter'
import { launchCliSignInTerminal } from './cli-executable'
import { CodexAppServerHost } from './codex-app-server-host'
import { CodexCliAdapter } from './codex-cli-adapter'
import { finishBridgeTool } from './tool-history'
import {
  normalizeWorkspaceIdentity,
  projectSessionBindings,
  recordProviderDispatch,
  recordSessionBinding,
  resolveActiveSessionBinding,
  type ProviderDispatchOutcome,
  type ProviderDispatchReason,
  type ProviderSessionBinding,
} from './session-bindings'
import { CutroomMcpHost, CUTROOM_CLI_TURN_TOOLS } from './cutroom-mcp-host'
import {
  inspectExternalCliMcp,
  setExternalCliMcpRegistration,
} from './external-cli-integrations'
import type { ExternalPluginInstallerOptions } from './external-plugin-installer'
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
    'You are working inside Cutroom via the `cutroom` MCP server. Before authoring any new motion scene (`video_motion_begin`), first search the 374-style built-in motion library and personal resources via `video_resource_search(mode:"discover", intent:{goal, kinds:["recipe","native","component"]})` and inspect top candidates with `video_resource_read(mode:"detail")` (which returns `scenes`, `tags`, `useHint`, `reference`, `source` `references/draw.md#<ID>`, and `adaptGuide`): use `video_resource_use(audition→prepare)` for direct 16:9 stage reuse, OR read the cited style/draw reference to adapt its materiality, palette, and motion grammar into your bespoke scene and record `designBrief.referenceIds`. For SFX follow audio-designer, keep original or silence on Freesound failure and never switch to paid generation. For missing visuals only, when authorized and available call video_resource_generate with a useful name and general purpose. To compare versions, request candidateOnly and use exactly one candidateId; collect every independently approved reusable alternative even when unused.',
    DIRECTOR_PROTOCOL,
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
  /** Legacy in-memory conversation map used only by CLIs without verified durable bindings. */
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
      resolveSkills: (projectPath) =>
        options.host.kept.skillLoaders.forProject(projectPath).resolvedSkills(),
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

  async externalPluginOptions(
    stateRoot: string,
    ensureStarted = false,
  ): Promise<ExternalPluginInstallerOptions> {
    const launcherPath = ensureStarted
      ? (await this.mcpHost.ensureStarted()).launcherPath
      : this.mcpHost.ensureLauncherFiles()
    return {
      homeDir: this.homeDir,
      stateRoot,
      launcherPath,
      skillsSourceDir: this.options.skillsSourceDir ?? null,
    }
  }

  async refreshAuthorizedExternalPlugins(stateRoot: string): Promise<string[]> {
    try {
      const { refreshAuthorizedExternalPlugins } =
        await import('./external-plugin-installer')
      const launcherPath = this.mcpHost.ensureLauncherFiles()
      return refreshAuthorizedExternalPlugins({
        homeDir: this.homeDir,
        stateRoot,
        launcherPath,
        skillsSourceDir: this.options.skillsSourceDir ?? null,
      })
    } catch {
      return []
    }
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

  /**
   * Dispose warm CLI processes/connections when switching away to a local model
   * or closing a project. Verified native session bindings remain durable in
   * the session log so returning later can resume them safely; legacy in-memory
   * handles for unmigrated CLIs are cleared as before.
   */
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
    // An injected host may be reused by the next coordinator.
    if (this.options.codexHost) this.codexHost.close()
    else this.codexHost.dispose()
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

    // Claim session execution ownership synchronously BEFORE any await so
    // concurrent submissions cannot race into the same chat turn and stop()
    // cancels immediately even during preflight checks.
    const abort = new AbortController()
    const onExternalAbort = () => abort.abort()
    input.signal?.addEventListener('abort', onExternalAbort, { once: true })
    if (input.signal?.aborted) abort.abort()
    this.activeAborts.set(sessionId, abort)
    let release!: () => void
    const finished = new Promise<void>((resolve) => {
      release = resolve
    })
    this.turnFinished.set(sessionId, finished)
    let turnBinding: ReturnType<CutroomMcpHost['openTurn']> | null = null

    try {
      if (abort.signal.aborted) {
        return {
          sessionId,
          messageId: '',
          turnId: null,
          content: '',
          delivery: 'completed',
          result: { kind: 'aborted', by: 'user', turnId: null },
        }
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
      if (abort.signal.aborted) {
        return {
          sessionId,
          messageId: '',
          turnId: null,
          content: '',
          delivery: 'completed',
          result: { kind: 'aborted', by: 'user', turnId: null },
        }
      }

      const cliId = resolveBridgeId(entry)
      const adapter = this.adapters[cliId]
      await this.mcpHost.ensureStarted()
      if (abort.signal.aborted) {
        return {
          sessionId,
          messageId: '',
          turnId: null,
          content: '',
          delivery: 'completed',
          result: { kind: 'aborted', by: 'user', turnId: null },
        }
      }
      const project = await this.options.host.bridgeProjectVersion(sessionId)
      if (abort.signal.aborted) {
        return {
          sessionId,
          messageId: '',
          turnId: null,
          content: '',
          delivery: 'completed',
          result: { kind: 'aborted', by: 'user', turnId: null },
        }
      }
      if (!this.lastBoundSessionId) this.bindActiveSession(sessionId)

      const agent = this.options.host.openSessionForBridge(sessionId)
      const session = agent.session
      const turnNumber = nextTurnNumber(session.events)
      const turnId = `${sessionId}:${turnNumber}`

      const workspaceDir = join(
        this.options.stateRoot,
        'cli-workspaces',
        sessionId,
      )
      mkdirSync(workspaceDir, { recursive: true, mode: 0o700 })

      const projectId = project?.projectId ?? null
      const workspaceIdentity = normalizeWorkspaceIdentity(
        project?.projectPath ?? workspaceDir,
      )
      const selectedModelId =
        entry.cliBridge?.slug ??
        (entry.modelId === 'default' ? '' : (entry.modelId ?? ''))
      const convKey = `${sessionId}:${cliId}:${entry.modelId}`
      const useDurableBinding = Boolean(
        adapter.supportsDurableBinding || adapter.resolveInstanceIdentity,
      )

      let verifiedInstanceKey: string | null = null
      let existingBinding: ProviderSessionBinding | null = null
      let activeBinding: ProviderSessionBinding | null = null
      let existingConvId: string | null = null
      let hasDurableBindingCandidate = false

      if (useDurableBinding) {
        if (adapter.supportsDurableBinding) {
          // Verify account/profile live on the exact executing connection
          // inside adapter.runTurn() via `resolveNativeSessionForInstance`.
          const projected = projectSessionBindings(session)
          hasDurableBindingCandidate = [
            ...projected.activeByScope.values(),
          ].some(
            (b) =>
              b.driver === cliId &&
              b.projectId === projectId &&
              b.workspaceIdentity === workspaceIdentity,
          )
        } else if (adapter.resolveInstanceIdentity) {
          const resolvedIdentity = await adapter
            .resolveInstanceIdentity({
              homeDir: this.homeDir,
              signal: abort.signal,
            })
            .catch(() => ({ instanceKey: null, verified: false }))
          if (abort.signal.aborted) {
            return {
              sessionId,
              messageId: '',
              turnId: null,
              content: '',
              delivery: 'completed',
              result: { kind: 'aborted', by: 'user', turnId: null },
            }
          }
          if (resolvedIdentity.verified && resolvedIdentity.instanceKey) {
            verifiedInstanceKey = resolvedIdentity.instanceKey
            existingBinding = resolveActiveSessionBinding(session, {
              projectId,
              providerInstanceKey: verifiedInstanceKey,
              workspaceIdentity,
              driver: cliId,
            })
            activeBinding = existingBinding
            existingConvId = existingBinding?.nativeSessionId ?? null
          }
        }
      } else {
        existingConvId = this.conversationIds.get(convKey) ?? null
      }

      const persistBinding = (
        instanceKey: string | null,
        nativeId: string,
      ): ProviderSessionBinding | null => {
        if (!useDurableBinding || !instanceKey || !nativeId)
          return activeBinding
        activeBinding = recordSessionBinding(session, {
          projectId,
          providerInstanceKey: instanceKey,
          workspaceIdentity,
          driver: cliId,
          nativeSessionId: nativeId,
          ...(selectedModelId ? { modelId: selectedModelId } : {}),
          reasoningEffort: entry.reasoningEffort ?? null,
          existingBinding: activeBinding,
        })
        return activeBinding
      }

      const eventsBeforeTurn = session.events.slice()
      const contextPrefix = handoffBrief(eventsBeforeTurn, project)
      session.append('turn/start', { turn: turnNumber, source: cliId })
      const userMessage = this.options.host.createSubmittedUserMessage(
        agent,
        input,
      )
      const actualMessageId = userMessage.id
      session.append('user/message', userMessage, { surfaceOp: 'append' })
      session.append('step/start', { turn: turnNumber, step: 1 })

      // Share the exact same validated input blocks between SessionLog and CLI dispatch.
      const validatedText = userMessage.content
        .flatMap((block) => (block.type === 'text' ? [block.text] : []))
        .join('\n')
      const requestedAttachmentIds = Array.from(
        new Set([
          ...(input.attachmentIds ?? []),
          ...userMessage.content.flatMap((block) =>
            block.type === 'image' && block.attachment?.attachmentId
              ? [block.attachment.attachmentId]
              : [],
          ),
        ]),
      )
      const resolvedAttachments: ResolvedCliAttachment[] =
        requestedAttachmentIds.map((id) =>
          this.options.host.resolveBridgeAttachment
            ? this.options.host.resolveBridgeAttachment(id)
            : {
                attachmentId: id,
                kind: 'file' as const,
                mime: 'application/octet-stream',
                missingReason: 'attachment_resolver_unavailable',
              },
        )
      const missingNotice = buildAttachmentFailureNotice(
        resolvedAttachments
          .filter((a) => Boolean(a.missingReason))
          .map((a) => ({
            attachmentId: a.attachmentId,
            kind: a.kind,
            mime: a.mime,
            ...(a.name ? { name: a.name } : {}),
            status: 'missing' as const,
            reason: a.missingReason,
          })),
      )

      const userTurnBody = [validatedText || input.content, missingNotice]
        .filter(Boolean)
        .join('\n\n')
      const buildPromptWithContext = (ctx: string) =>
        [
          cutroomCliTurnPrompt(),
          project?.directionContext,
          ctx ? `\n${ctx}` : '',
          `User request:\n${userTurnBody}`,
        ]
          .filter(Boolean)
          .join('\n')
      const prompt = buildPromptWithContext(contextPrefix)

      const activeHandoffPlan: { current: IncrementalHandoffPlan | null } = {
        current: null,
      }
      let handoffAcceptedPreTurn = false
      const resolveTurnPrompt = (mode: 'resumed' | 'fresh'): string => {
        const cursor =
          mode === 'resumed' && activeBinding
            ? (projectHandoffDeliveries(session).byBindingId.get(
                activeBinding.bindingId,
              ) ?? null)
            : null
        const plan = planIncrementalHandoff({
          eventsBeforeTurn,
          project,
          isNativeResumed: mode === 'resumed',
          cursor,
        })
        activeHandoffPlan.current = plan
        if (useDurableBinding) {
          recordHandoffDelivery(session, {
            id: plan.id,
            turnId,
            projectId,
            targetBindingId: activeBinding?.bindingId ?? null,
            driver: cliId,
            nativeSessionId: activeBinding?.nativeSessionId ?? null,
            fromSeqExclusive: plan.fromSeqExclusive,
            toSeqInclusive: plan.toSeqInclusive,
            projectRevision: plan.projectRevision,
            state: 'pending',
            itemRefs: plan.itemRefs,
            omittedRefs: plan.omittedRefs,
            ...(requestedAttachmentIds.length > 0
              ? { mediaRefs: requestedAttachmentIds }
              : {}),
          })
        }
        if (mode === 'resumed' && !plan.hasDelta) {
          return buildPromptWithContext('')
        }
        return buildPromptWithContext(plan.contextText)
      }

      turnBinding = this.mcpHost.openTurn(
        {
          sessionId,
          turn: turnNumber,
          turnId,
          source: cliId,
          model: entry.cliBridge?.slug || entry.modelId || 'default',
        },
        abort.signal,
      )
      const providerCalls = new Map<
        string,
        { seq: number; complete: boolean }
      >()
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
      let turnClosed = false
      const persistedDispatch: {
        current: {
          outcome: ProviderDispatchOutcome
          reason?: ProviderDispatchReason
          providerAcceptance: 'accepted' | 'rejected' | 'uncertain'
          providerTurnStatus?: 'completed' | 'interrupted' | 'failed'
          bindingId: string | null
          nativeSessionId: string | null
        } | null
      } = { current: null }
      const outcome = await adapter
        .runTurn({
          sessionId,
          workspaceDir,
          mcpLauncherPath: turnBinding.launcherPath,
          ...(this.options.skillsSourceDir
            ? { skillsSourceDir: this.options.skillsSourceDir }
            : {}),
          ...(this.homeDir ? { homeDir: this.homeDir } : {}),
          modelSlug: selectedModelId,
          reasoningEffort: entry.reasoningEffort ?? null,
          prompt,
          fallbackPrompt: prompt,
          ...(useDurableBinding ? { resolveTurnPrompt } : {}),
          userBlocks: userMessage.content,
          ...(resolvedAttachments.length > 0
            ? { attachments: resolvedAttachments }
            : {}),
          conversationId: existingConvId,
          ...(useDurableBinding && adapter.supportsDurableBinding
            ? {
                hasDurableBindingCandidate,
                resolveNativeSessionForInstance: (liveInstanceKey: string) => {
                  verifiedInstanceKey = liveInstanceKey
                  existingBinding = resolveActiveSessionBinding(session, {
                    projectId,
                    providerInstanceKey: liveInstanceKey,
                    workspaceIdentity,
                    driver: cliId,
                  })
                  activeBinding = existingBinding
                  existingConvId = existingBinding?.nativeSessionId ?? null
                  return existingConvId
                },
              }
            : {}),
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
              if (useDurableBinding) {
                persistBinding(verifiedInstanceKey, event.id)
              } else {
                this.conversationIds.set(convKey, event.id)
              }
            } else if (event.type === 'turn_accepted') {
              if (
                useDurableBinding &&
                persistedDispatch.current?.providerAcceptance !== 'accepted'
              ) {
                try {
                  const liveKey =
                    event.verifiedInstanceKey !== undefined
                      ? event.verifiedInstanceKey
                      : verifiedInstanceKey
                  if (liveKey && event.nativeSessionId) {
                    persistBinding(liveKey, event.nativeSessionId)
                  }
                  const acceptedOutcome: ProviderDispatchOutcome =
                    event.resumeOutcome?.outcome ??
                    persistedDispatch.current?.outcome ??
                    (existingConvId ? 'native_resumed' : 'new_session')
                  const acceptedReason: ProviderDispatchReason | undefined =
                    event.resumeOutcome?.reason ??
                    persistedDispatch.current?.reason ??
                    (!liveKey && acceptedOutcome === 'new_session'
                      ? 'instance_unverified'
                      : undefined)
                  const acceptedNativeId =
                    activeBinding?.nativeSessionId ??
                    (liveKey ? event.nativeSessionId : null) ??
                    null
                  const acceptedBindingId = activeBinding?.bindingId ?? null
                  recordProviderDispatch(session, {
                    turnId,
                    bindingId: acceptedBindingId,
                    driver: cliId,
                    nativeSessionId: acceptedNativeId,
                    outcome: acceptedOutcome,
                    ...(acceptedReason ? { reason: acceptedReason } : {}),
                    providerAcceptance: 'accepted',
                    ...(selectedModelId ? { modelId: selectedModelId } : {}),
                  })
                  persistedDispatch.current = {
                    outcome: acceptedOutcome,
                    ...(acceptedReason ? { reason: acceptedReason } : {}),
                    providerAcceptance: 'accepted',
                    bindingId: acceptedBindingId,
                    nativeSessionId: acceptedNativeId,
                  }
                  if (activeHandoffPlan.current && !handoffAcceptedPreTurn) {
                    const acceptedPlan = activeHandoffPlan.current
                    handoffAcceptedPreTurn = true
                    recordHandoffDelivery(session, {
                      id: acceptedPlan.id,
                      turnId,
                      projectId,
                      targetBindingId: acceptedBindingId,
                      driver: cliId,
                      nativeSessionId: acceptedNativeId,
                      fromSeqExclusive: acceptedPlan.fromSeqExclusive,
                      toSeqInclusive: acceptedPlan.toSeqInclusive,
                      projectRevision: acceptedPlan.projectRevision,
                      state: 'accepted',
                      itemRefs: acceptedPlan.itemRefs,
                      omittedRefs: acceptedPlan.omittedRefs,
                    })
                  }
                } catch {
                  // Ignore if the session log has already been closed.
                }
              }
            } else if (event.type === 'turn_terminal') {
              if (
                useDurableBinding &&
                persistedDispatch.current?.providerTurnStatus !==
                  event.providerTurnStatus
              ) {
                try {
                  const liveKey =
                    event.verifiedInstanceKey !== undefined
                      ? event.verifiedInstanceKey
                      : verifiedInstanceKey
                  if (liveKey && event.nativeSessionId) {
                    persistBinding(liveKey, event.nativeSessionId)
                  }
                  const terminalOutcome: ProviderDispatchOutcome =
                    event.resumeOutcome?.outcome ??
                    persistedDispatch.current?.outcome ??
                    (existingConvId ? 'native_resumed' : 'new_session')
                  const terminalReason: ProviderDispatchReason | undefined =
                    event.resumeOutcome?.reason ??
                    persistedDispatch.current?.reason ??
                    (!liveKey && terminalOutcome === 'new_session'
                      ? 'instance_unverified'
                      : undefined)
                  const terminalNativeId =
                    activeBinding?.nativeSessionId ??
                    (liveKey ? event.nativeSessionId : null) ??
                    null
                  const terminalBindingId = activeBinding?.bindingId ?? null
                  recordProviderDispatch(session, {
                    turnId,
                    bindingId: terminalBindingId,
                    driver: cliId,
                    nativeSessionId: terminalNativeId,
                    outcome: terminalOutcome,
                    ...(terminalReason ? { reason: terminalReason } : {}),
                    providerAcceptance: 'accepted',
                    providerTurnStatus: event.providerTurnStatus,
                    ...(selectedModelId ? { modelId: selectedModelId } : {}),
                  })
                  persistedDispatch.current = {
                    outcome: terminalOutcome,
                    ...(terminalReason ? { reason: terminalReason } : {}),
                    providerAcceptance: 'accepted',
                    providerTurnStatus: event.providerTurnStatus,
                    bindingId: terminalBindingId,
                    nativeSessionId: terminalNativeId,
                  }
                } catch {
                  // Ignore if the session log has already been closed.
                }
              }
            } else if (turnClosed) {
              // Never stream late ordinary text/reasoning/tool calls into an already-ended turn.
              return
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
            } else if (event.type === 'usage') {
              try {
                this.options.host.kept.tokenTracker.record(
                  entry.modelId || cliId,
                  {
                    prompt_tokens:
                      event.inputTokens +
                      (event.cacheReadTokens ?? 0) +
                      (event.cacheWriteTokens ?? 0),
                    completion_tokens: event.outputTokens,
                    ...(event.cacheReadTokens
                      ? { cache_read_input_tokens: event.cacheReadTokens }
                      : {}),
                    ...(event.cacheWriteTokens
                      ? { cache_creation_input_tokens: event.cacheWriteTokens }
                      : {}),
                  },
                  {
                    provider: cliId,
                    usageType: 'acp_turn',
                    modelEntryId: entry.entryId,
                  },
                )
              } catch {
                // usage accounting never breaks a turn
              }
            }
          },
        })
        .catch((error: unknown): import('./types').CliBridgeTurnOutcome => ({
          reply: '',
          conversationId: existingConvId,
          aborted: abort.signal.aborted,
          error: error instanceof Error ? error.message : String(error),
          modelSelection: undefined,
          resumeOutcome: existingConvId
            ? ({
                outcome: 'uncertain',
                reason: 'ambiguous_delivery',
              } as const)
            : ({ outcome: 'new_session' } as const),
          providerAcceptance: 'uncertain' as const,
          verifiedInstanceKey,
        }))

      abort.abort()
      turnClosed = true
      await turnBinding.close()
      turnBinding = null
      for (const [id, call] of providerCalls)
        if (!call.complete)
          finishProviderCall(id, '提供方未返回操作结果。', true)

      if (resolvedAttachments.length > 0) {
        const deliveries: AttachmentDeliveryItem[] =
          outcome.attachmentDeliveries &&
          outcome.attachmentDeliveries.length > 0
            ? outcome.attachmentDeliveries
            : resolvedAttachments.map((att) =>
                att.kind === 'image'
                  ? {
                      attachmentId: att.attachmentId,
                      kind: 'image',
                      mime: att.mime,
                      ...(att.name ? { name: att.name } : {}),
                      status: att.missingReason ? 'missing' : 'unsupported',
                      reason: att.missingReason ?? 'adapter_no_image_delivery',
                    }
                  : classifyNonImageAttachment(att),
              )
        recordAttachmentDelivery(session, {
          turnId,
          messageId: actualMessageId,
          projectId,
          driver: cliId,
          items: deliveries,
        })
      }

      if (useDurableBinding) {
        const finalInstanceKey =
          outcome.verifiedInstanceKey !== undefined
            ? outcome.verifiedInstanceKey
            : verifiedInstanceKey
        let dispatchOutcome: ProviderDispatchOutcome
        let dispatchReason: ProviderDispatchReason | undefined
        if (outcome.resumeOutcome) {
          dispatchOutcome = outcome.resumeOutcome.outcome
          dispatchReason = outcome.resumeOutcome.reason
        } else if (existingConvId) {
          if (outcome.error && outcome.conversationId === existingConvId) {
            dispatchOutcome = 'uncertain'
            dispatchReason = 'ambiguous_delivery'
          } else if (
            outcome.conversationId &&
            outcome.conversationId !== existingConvId
          ) {
            dispatchOutcome = 'handoff_fallback'
            dispatchReason = 'native_missing'
          } else if (outcome.conversationId === existingConvId) {
            dispatchOutcome = 'native_resumed'
          } else {
            dispatchOutcome = 'uncertain'
            dispatchReason = 'ambiguous_delivery'
          }
        } else {
          dispatchOutcome = 'new_session'
        }
        if (!finalInstanceKey && dispatchOutcome === 'new_session') {
          dispatchReason = dispatchReason ?? 'instance_unverified'
        }

        const rawAcceptance =
          outcome.providerAcceptance ??
          (!outcome.error && !outcome.aborted ? 'accepted' : 'uncertain')
        // Acceptance evidence is monotonic: once the provider confirmed
        // accepting the turn, user stop or teardown never downgrades it back
        // to `uncertain` or `rejected`.
        const providerAcceptance =
          persistedDispatch.current?.providerAcceptance === 'accepted'
            ? 'accepted'
            : rawAcceptance

        if (
          dispatchOutcome !== 'uncertain' &&
          outcome.conversationId &&
          finalInstanceKey
        ) {
          persistBinding(finalInstanceKey, outcome.conversationId)
        }

        const finalNativeSessionId =
          activeBinding?.nativeSessionId ??
          (finalInstanceKey ? outcome.conversationId : null) ??
          null
        const finalBindingId = activeBinding?.bindingId ?? null
        const providerTurnStatus = outcome.aborted
          ? outcome.providerTurnStatus
          : undefined
        const prior = persistedDispatch.current
        const alreadyPersistedSame =
          prior !== null &&
          prior.outcome === dispatchOutcome &&
          prior.reason === dispatchReason &&
          prior.providerAcceptance === providerAcceptance &&
          prior.providerTurnStatus === providerTurnStatus &&
          prior.bindingId === finalBindingId &&
          prior.nativeSessionId === finalNativeSessionId
        if (!alreadyPersistedSame) {
          recordProviderDispatch(session, {
            turnId,
            bindingId: finalBindingId,
            driver: cliId,
            nativeSessionId: finalNativeSessionId,
            outcome: dispatchOutcome,
            ...(dispatchReason ? { reason: dispatchReason } : {}),
            providerAcceptance,
            ...(providerTurnStatus ? { providerTurnStatus } : {}),
            ...(selectedModelId ? { modelId: selectedModelId } : {}),
          })
          persistedDispatch.current = {
            outcome: dispatchOutcome,
            ...(dispatchReason ? { reason: dispatchReason } : {}),
            providerAcceptance,
            ...(providerTurnStatus ? { providerTurnStatus } : {}),
            bindingId: finalBindingId,
            nativeSessionId: finalNativeSessionId,
          }
        }
      } else if (outcome.conversationId) {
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

      // Settle incremental handoff delivery state & advance binding cursor ONLY on confirmed acceptance.
      if (useDurableBinding) {
        const finalBindingId = activeBinding?.bindingId ?? null
        const finalNativeSessionId = activeBinding?.nativeSessionId ?? null
        const finalAcceptance =
          persistedDispatch.current?.providerAcceptance ??
          outcome.providerAcceptance ??
          (!outcome.error && !outcome.aborted ? 'accepted' : 'uncertain')
        const plan = activeHandoffPlan.current
        if (finalAcceptance === 'accepted' && finalBindingId) {
          const postProject = await Promise.resolve(
            this.options.host.bridgeProjectVersion(sessionId),
          ).catch(() => project)
          const endOfTurnSeq = session.events.at(-1)?.seq ?? -1
          recordHandoffDelivery(session, {
            id: plan?.id ?? `hoff_${turnId}`,
            turnId,
            projectId,
            targetBindingId: finalBindingId,
            driver: cliId,
            nativeSessionId: finalNativeSessionId,
            fromSeqExclusive: plan?.fromSeqExclusive ?? null,
            toSeqInclusive: Math.max(endOfTurnSeq, plan?.toSeqInclusive ?? -1),
            projectRevision: postProject?.revision ?? project?.revision ?? null,
            state: 'accepted',
            itemRefs: plan?.itemRefs ?? [],
            omittedRefs: plan?.omittedRefs ?? [],
          })
        } else if (plan && !handoffAcceptedPreTurn) {
          recordHandoffDelivery(session, {
            id: plan.id,
            turnId,
            projectId,
            targetBindingId: finalBindingId,
            driver: cliId,
            nativeSessionId: finalNativeSessionId,
            fromSeqExclusive: plan.fromSeqExclusive,
            toSeqInclusive: plan.toSeqInclusive,
            projectRevision: plan.projectRevision,
            state: finalAcceptance === 'rejected' ? 'unsent' : 'uncertain',
            itemRefs: plan.itemRefs,
            omittedRefs: plan.omittedRefs,
          })
        }
      }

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
      if (turnBinding) await turnBinding.close().catch(() => {})
      input.signal?.removeEventListener('abort', onExternalAbort)
      if (this.activeAborts.get(sessionId) === abort) {
        this.activeAborts.delete(sessionId)
      }
      if (this.turnFinished.get(sessionId) === finished) {
        this.turnFinished.delete(sessionId)
      }
      release()
    }
  }
}
