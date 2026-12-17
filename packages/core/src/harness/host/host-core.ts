/**
 * Cutroom Session + Tool + ACP/MCP Host Core.
 *
 * Owns durable SessionLogStore, ToolRegistry, ApprovalService,
 * UserQuestionService, PermissionPresetService, AttachmentStore,
 * SessionProjector, and the bridge/MCP execution surface — with zero built-in
 * LLM agent loop or LLM API key runtime.
 */

import { createHash, randomUUID } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { imageDimensions } from '../../attachments/image-dimensions'
import { AttachmentStore, type AttachmentRef } from '../../attachments/store'
import {
  activeEntry,
  loadModelConfig,
  resolveModelAuthMode,
  type ModelConfig,
} from '../../config/model-config'
import {
  createUserMessage,
  messageText,
  type ContentBlock,
  type ToolSchema,
  type UserMessage,
} from '../../types/messages'
import {
  historyPage,
  type HistoryPageOptions,
  type SessionHistoryPage,
} from '../../session-log/history'
import type { Session } from '../../session-log/session'
import {
  LOG_FILE,
  SessionLogStore,
  type SessionLogState,
} from '../../session-log/store'
import type { SessionEvent } from '../../session-log/types'
import { type SessionEntry } from '../../sessions/store'
import { fallbackSessionTitle } from '../../sessions/title'
import type { FileSkillsLoader } from '../../skills/file-loader'
import { logger } from '../../util/log'
import {
  VIDEO_PROJECT_MANIFEST_FILES,
  type VideoProjectService,
} from '../../editing/project-store'
import type { PrecisionToolOptions } from '../../editing/precision-tools'
import type { EditRecipient } from '../../editing/edit-run'
import { describeVideoToolActivity } from '../../editing/agent-activity'
import { directionSnapshot } from '../../editing/review/tasks'
import {
  formatDirectorNotesSummary,
  readDirectorNotes,
} from '../../editing/director-notes'
import {
  projectOperation,
  type ProjectOperationCommit,
} from '../../editing/mcp-operation'
import type { McpExecution } from '../../bridge/cutroom-mcp-contract'
import {
  beginExternalCall,
  finishBridgeTool,
} from '../../bridge/tool-history'
import {
  extractResultMediaAttachmentIds,
  hashToolArguments,
  recordToolOutcome,
  summarizeToolArguments,
} from '../../bridge/tool-outcomes'
import type { ResolvedCliAttachment } from '../../bridge/attachment-delivery'
import { createSessionHandle, type SessionHandle as Agent } from '../session-handle'
import { PermissionPresetService } from '../approval/presets'
import { ProjectMediaGrants } from '../approval/project-media'
import { ApprovalService, type ApprovalPolicy } from '../approval/service'
import { SessionProjector, type UiEvent } from '../projection/projector'
import { UserQuestionService } from '../questions/service'
import {
  canonicalPath,
  SandboxPolicyService,
  type SandboxMode,
} from '../sandbox/policy'
import { ToolRegistry } from '../tools/registry'
import { spillSessionDir } from '../tools/spill'
import { PendingInteractions, type UiAnswers } from './interactions'
import { HostLifecycle } from './host-lifecycle'
import {
  referencesFit,
  type SubmittedReference,
} from './message-references'
import { REPAIR_CONTRIBUTORS } from './repair-contributors'
import {
  InvalidSessionError,
  scopeOfEntry,
  SessionRequiredError,
  type HoldReason,
  type SessionScope,
  type TurnResult,
} from './scope'
import { type KeptServices, type KeptServicesOptions } from './services'

export type HostEventSink = (
  event: Record<string, unknown>,
) => Promise<void> | void
export type RawSessionTap = (sessionId: string, event: SessionEvent) => void

export type WorkingDirectoryChangeReason =
  | 'worktree-enter'
  | 'worktree-exit'
  | 'worktree-resync'

export interface HarnessHostOptions extends KeptServicesOptions {
  eventSink?: HostEventSink | null
  /** Permission preset new sessions start with (default `workspace-write`). */
  defaultPreset?: string
  /** Watch Skill folders and emit `skill_catalog_changed` (default true). */
  watchSkills?: boolean
}

export interface SubmitInput {
  sessionId: string
  content: string
  continueTask?: boolean
  displayContent?: string | null
  references?: SubmittedReference[] | null
  referencesDropped?: boolean | null
  clientMessageId?: string | null
  attachmentIds?: string[] | null
  source?: string | null
  scheduler?: Record<string, unknown> | null
  uiHidden?: boolean | null
  delivery?: 'queue' | 'interject' | null
  signal?: AbortSignal | null
  unconsumed?: 'keep' | 'withdraw' | null
}

export type { TurnResult } from './scope'

export interface SubmitResult {
  sessionId: string
  messageId: string
  turnId: string | null
  content: string
  delivery: 'completed' | 'interjected' | 'queued' | 'discarded'
  result: TurnResult | null
}

export interface QueuedPrompt {
  prompt_id: string
  content: string
  state: 'queued' | 'failed-previous'
  reason?: HoldReason
  target: 'next-turn' | 'next-step'
}

export type QueueActionRefusal = 'prompt_not_queued' | 'prompt_already_started'

export interface SessionLineage {
  readonly sessionId: string
  readonly chain: ReadonlyArray<{ readonly sessionId: string }>
}

const DEFAULT_PRESET = 'workspace-write'

export function turnOfMessage(
  events: readonly SessionEvent[],
  messageId: string,
): number | undefined {
  let turn: number | undefined
  for (const event of events) {
    if (event.type === 'turn/start') turn = event.data.turn
    else if (event.type === 'user/message' && event.data.id === messageId)
      return turn
  }
  return undefined
}

export abstract class HarnessHostCore {
  readonly kept: KeptServices
  readonly sessions: SessionLogStore
  readonly tools = new ToolRegistry()
  readonly sandbox: SandboxPolicyService
  readonly approval: ApprovalService
  readonly presets: PermissionPresetService
  readonly questions = new UserQuestionService()
  readonly pending = new PendingInteractions()
  readonly attachments: AttachmentStore
  protected defaultPresetId: string
  protected readonly agents = new Map<string, Agent>()
  protected readonly lifecycle: HostLifecycle
  protected readonly projectors = new Map<string, SessionProjector>()
  protected readonly externalEditingCalls = new Map<string, Set<string>>()
  protected motionService?: VideoProjectService
  protected videoProjectToolsInstalled = false
  protected videoToolCatalog: ToolSchema[] = []
  protected readonly allowedVideoTools = new Set([
    'ask_user_question',
    'todo_write',
  ])
  protected precisionRuns?: PrecisionToolOptions['runs']
  protected readonly editingSessions = new Set<string>()
  protected readonly unsubscribes = new Map<string, () => void>()
  protected eventSink: HostEventSink | null
  protected readonly taps = new Set<HostEventSink>()
  protected readonly rawTaps = new Set<RawSessionTap>()

  protected constructor(kept: KeptServices, options: HarnessHostOptions) {
    this.kept = kept
    this.lifecycle = new HostLifecycle(kept)
    this.eventSink = options.eventSink ?? null
    this.defaultPresetId =
      options.defaultPreset ??
      kept.localConfig?.sessions?.defaultPermission ??
      DEFAULT_PRESET
    this.attachments = new AttachmentStore(kept.paths.stateRoot)
    this.sessions = new SessionLogStore({
      root: kept.paths.sessionsRoot,
      repairContributors: [...REPAIR_CONTRIBUTORS],
      onLogState: (state: SessionLogState) => {
        this.emitHost(sessionLogStateEvent(state))
      },
    })
    this.sandbox = new SandboxPolicyService({
      defaultMode: 'workspace-write',
      workspaceRoot: this.chatWorkspace(),
    })
    const mediaGrants = new ProjectMediaGrants(kept.paths.stateRoot)
    this.approval = new ApprovalService('ask', mediaGrants)
    this.presets = new PermissionPresetService(this.sandbox, this.approval)
    if (!this.presets.options().some((o) => o.value === this.defaultPresetId)) {
      this.defaultPresetId = DEFAULT_PRESET
    }
    this.compose()
  }

  activeExternalEditingCalls(sessionId: string): ReadonlySet<string> {
    return this.externalEditingCalls.get(sessionId) ?? new Set()
  }

  toolCategory(name: string): string | undefined {
    return this.tools.get(name)?.category
  }

  // ── model configuration (ACP-only) ──────────────────────────────────

  applyModelConfig(config: ModelConfig): void {
    this.kept.modelConfig = config
  }

  async refreshModelConfig(): Promise<void> {
    const config = await loadModelConfig(this.kept.paths.stateRoot, {
      create: true,
      sealer: this.kept.secretSealer,
    })
    this.kept.modelConfig = config
    for (const agent of this.agents.values()) {
      this.motionService?.motion.checkRoute(
        agent.id,
        this.visionRecipientFor(agent)?.scope,
      )
    }
  }

  // ── sessions and handles ────────────────────────────────────────────

  chatWorkspace(): string {
    const dir = join(this.kept.paths.stateRoot, 'workspace')
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    if (process.platform !== 'win32') chmodSync(dir, 0o700)
    return dir
  }

  workspaceRootFor(entry: SessionEntry | null | undefined): string {
    if (entry?.mode === 'build' && entry.project_path)
      return resolve(entry.project_path)
    return this.chatWorkspace()
  }

  moveWorkingDirectory(
    sessionId: string,
    reason: WorkingDirectoryChangeReason,
  ): void {
    const agent = this.agents.get(sessionId)
    if (agent === undefined) return
    this.syncWorkingDirectory(agent, reason)
  }

  protected syncWorkingDirectory(
    agent: Agent,
    reason: WorkingDirectoryChangeReason,
  ): void {
    const entry = this.kept.sessionStore.get(agent.session.id)
    if (entry?.mode !== 'build' || !entry.project_path) return
    const current = agent.session.cwd
    const target = canonicalPath(this.workspaceRootFor(entry))
    if (current !== undefined && canonicalPath(current) === target) return
    agent.session.append('working-directory/change', {
      from: current === undefined ? target : canonicalPath(current),
      to: target,
      reason,
    })
  }

  protected resyncWorkingDirectory(agent: Agent): void {
    const entry = this.kept.sessionStore.get(agent.session.id)
    if (entry?.mode !== 'build' || !entry.project_path) return
    const bound =
      canonicalPath(this.workspaceRootFor(entry)) !==
      canonicalPath(resolve(entry.project_path))
    if (
      bound ||
      agent.session.events.some(
        (event) => event.type === 'working-directory/change',
      )
    ) {
      this.syncWorkingDirectory(agent, 'worktree-resync')
    }
  }

  sessionWorkspaceRoot(sessionId: string): string {
    return this.workspaceRootFor(this.kept.sessionStore.get(sessionId))
  }

  scopeFor(
    sessionId: string | null | undefined,
    operation = 'scope',
  ): SessionScope {
    const id = String(sessionId ?? '').trim()
    if (!id) throw new SessionRequiredError(operation)
    const entry = this.kept.sessionStore.get(id)
    if (entry === null)
      throw new InvalidSessionError(`unknown session ${id}`, id)
    return {
      ...scopeOfEntry(entry, this.chatWorkspace()),
      workspaceRoot: this.workspaceRootFor(entry),
    }
  }

  projectRootOfAgent(agent: Agent | undefined): string | null {
    return agent === undefined
      ? null
      : this.projectRootFor(this.entryFor(agent))
  }

  toolSchemasFor(scope: SessionScope | null): ToolSchema[] {
    return this.tools.schemas(
      scope ? this.agentFor(scope.sessionId) : undefined,
    )
  }

  openSessionForBridge(sessionId: string): Agent {
    return this.agentFor(sessionId)
  }

  listVideoToolCatalog(allowed: ReadonlySet<string>): ToolSchema[] {
    return this.videoToolCatalog.filter((tool) => allowed.has(tool.name))
  }

  listBridgeToolSchemas(
    sessionId: string,
    allowlist: ReadonlySet<string>,
  ): ToolSchema[] {
    const agent = this.agentFor(sessionId)
    return this.tools
      .schemas(agent)
      .filter((schema) => allowlist.has(schema.name))
  }

  async bridgeProjectVersion(sessionId: string) {
    if (!this.isEditingAgent(this.agentFor(sessionId))) return undefined
    const snapshot = await this.motionService?.inspect(sessionId)
    if (!snapshot) return undefined
    const { projectId, revision, lastMutation } = snapshot.project
    const directorNotes = await readDirectorNotes(snapshot.projectPath).catch(
      () => undefined,
    )
    const directorNotesSummary = directorNotes
      ? formatDirectorNotesSummary(directorNotes)
      : undefined
    return {
      projectId,
      projectPath: snapshot.projectPath,
      revision,
      lastMutation: lastMutation?.summary,
      ...(directorNotesSummary ? { directorNotesSummary } : {}),
      directionContext: await directionSnapshot(snapshot).catch(
        () =>
          'Task unavailable. Read video_handoff_read(view=task) before any edit.',
      ),
    }
  }

  readBridgeImageAttachment(
    attachmentId: string,
  ): { bytes: Buffer; mime: string } | null {
    const ref = this.attachments.get(attachmentId)
    if (!ref || !ref.has_image) return null
    try {
      return { bytes: this.attachments.readBytes(ref), mime: ref.mime }
    } catch {
      return null
    }
  }

  resolveBridgeAttachment(attachmentId: string): ResolvedCliAttachment {
    const ref = this.attachments.get(attachmentId)
    if (!ref) {
      return {
        attachmentId,
        kind: 'file',
        mime: 'application/octet-stream',
        missingReason: 'attachment_not_found',
      }
    }
    const localPath = this.attachments.resolveFilePath(ref)
    if (!existsSync(localPath)) {
      return {
        attachmentId: ref.id,
        kind:
          ref.kind === 'image' ? 'image' : ref.has_text ? 'document' : 'file',
        mime: ref.mime,
        name: ref.name,
        missingReason: 'attachment_file_missing',
      }
    }
    if (ref.kind === 'image') {
      try {
        return {
          attachmentId: ref.id,
          kind: 'image',
          mime: ref.mime,
          name: ref.name,
          localPath,
          bytes: this.attachments.readBytes(ref),
        }
      } catch {
        return {
          attachmentId: ref.id,
          kind: 'image',
          mime: ref.mime,
          name: ref.name,
          missingReason: 'attachment_unreadable',
        }
      }
    }
    if (ref.has_text) {
      return {
        attachmentId: ref.id,
        kind: 'document',
        mime: ref.mime,
        name: ref.name,
        localPath,
        extractedText: this.attachments.readText(ref),
      }
    }
    return {
      attachmentId: ref.id,
      kind: 'file',
      mime: ref.mime,
      name: ref.name,
      localPath,
    }
  }

  async executeBridgeTool(
    sessionId: string,
    name: string,
    args: unknown,
    signal: AbortSignal,
    execution?: McpExecution,
  ): Promise<import('../tools/definition').ToolExecutionResult> {
    const agent = this.agentFor(sessionId)
    const callId = execution?.callId ?? 'mcp-' + randomUUID()
    const run = () =>
      this.tools.execute({ callId, name, arguments: args, agent, signal })
    if (!execution) return run()
    const { turn, turnId, source } = execution
    const snapshot = await this.motionService
      ?.inspect(sessionId)
      .catch(() => undefined)
    if (
      execution.externalBinding &&
      (execution.externalBinding.sessionId !== sessionId ||
        execution.externalBinding.projectId !== snapshot?.project.projectId ||
        execution.externalBinding.path !== snapshot?.projectPath)
    )
      throw new Error('外部 MCP 工程绑定已失效。')
    const commits: ProjectOperationCommit[] = []
    const external = source === 'external_mcp'
    const base = {
      sessionId,
      turn: external ? null : turn,
      turnId,
      source,
      callId,
      toolName: name,
      projectId: snapshot?.project.projectId ?? null,
    }
    const desc = describeVideoToolActivity(name, args)
    const work = this.motionService?.motion.latest(sessionId)
    const workArgs =
      args && typeof args === 'object' && 'workId' in args ? args : undefined
    const sceneId =
      desc?.sceneId ??
      (work && work.id === workArgs?.workId ? work.sceneId : undefined)
    const requested = desc
      ? {
          kind: desc.targetKind,
          ...(desc.objectId ? { objectId: desc.objectId } : {}),
          ...(desc.partId ? { partId: desc.partId } : {}),
          id: desc.targetId ?? sceneId ?? base.projectId,
          ...(sceneId ? { sceneId } : {}),
        }
      : null
    const activity = (
      phase: 'start' | 'done',
      data: Record<string, unknown>,
    ) => {
      if (desc)
        this.emitHost({
          event: 'video_agent_activity',
          session_id: sessionId,
          ...base,
          agentLabel: external
            ? execution.clientInfo
              ? execution.clientInfo.name + ' ' + execution.clientInfo.version
              : 'MCP Agent'
            : source,
          origin: external ? 'external_mcp' : 'in_app',
          ...(external && execution.clientInfo
            ? { clientInfo: execution.clientInfo }
            : {}),
          actionLabel: desc.actionLabel,
          targetKind: desc.targetKind,
          visualEffect: desc.visualEffect,
          ...(desc.objectId ? { objectId: desc.objectId } : {}),
          ...(desc.partId ? { partId: desc.partId } : {}),
          ...(requested?.id ? { targetId: requested.id } : {}),
          ...(sceneId ? { sceneId } : {}),
          ...(desc.time !== undefined ? { time: desc.time } : {}),
          phase,
          ...data,
          timestamp: Date.now(),
        })
    }
    const rawArgs = JSON.stringify(args ?? {})
    const argumentsHash = hashToolArguments(name, args ?? {})
    const argumentsSummary = summarizeToolArguments(args ?? {})
    const subordinateIds = {
      ...(execution.connectionId
        ? { connectionId: execution.connectionId }
        : {}),
      ...(execution.clientOperationId
        ? { clientOperationId: execution.clientOperationId }
        : {}),
      ...(execution.principalHash
        ? { principalHash: execution.principalHash }
        : {}),
    }
    const hasSubordinateIds = Object.keys(subordinateIds).length > 0
    const mediaAuthorized = external
      ? Boolean(execution.externalBinding && execution.externalScope)
      : Boolean(execution.model.trim())
    const activeExternalCalls = this.externalEditingCalls.get(sessionId)
    if (external) {
      const prior = beginExternalCall(
        agent.session,
        callId,
        turnId,
        name,
        rawArgs,
        base.projectId,
        {
          parsedArgs: args ?? {},
          liveProject: snapshot?.project ?? null,
          isInFlight: Boolean(activeExternalCalls?.has(callId)),
          mediaAuthorized,
          ...(hasSubordinateIds ? { subordinateIds } : {}),
          source,
        },
      )
      if (prior) return prior
    }
    const revision = snapshot?.project.revision ?? null
    const callSeq = external
      ? null
      : agent.session.append('tool/call', {
          turn,
          step: 1,
          callId,
          name,
          source,
          ...(base.projectId ? { projectId: base.projectId } : {}),
          arguments: rawArgs,
        }).seq
    if (!external) {
      recordToolOutcome(agent.session, {
        operationId: callId,
        projectId: base.projectId,
        origin: 'managed_cli_mcp',
        source,
        turnId,
        toolName: name,
        argumentsHash,
        argumentsSummary,
        status: 'started',
        mutated: false,
        revisionBefore: revision,
        revisionAfter: null,
        targets: [],
        ...(hasSubordinateIds ? { subordinateIds } : {}),
      })
    }
    activity('start', { revisionBefore: revision })
    const tracking = {
      ...execution,
      projectPath: snapshot?.projectPath ?? '',
      commits,
      observedRevision: revision,
    }
    const calls = this.externalEditingCalls.get(sessionId) ?? new Set<string>()
    if (external) {
      calls.add(callId)
      this.externalEditingCalls.set(sessionId, calls)
    }
    let result: import('../tools/definition').ToolExecutionResult
    try {
      result = await projectOperation.run(tracking, run)
    } catch (cause) {
      result = {
        isError: true,
        content: [
          {
            type: 'text',
            text: cause instanceof Error ? cause.message : String(cause),
          },
        ],
      }
    } finally {
      if (external) {
        calls.delete(callId)
        if (!calls.size) this.externalEditingCalls.delete(sessionId)
      }
    }
    const status =
      result.isError &&
      (signal.aborted || result.error?.info?.code === 'ASK_ABORTED')
        ? 'cancelled'
        : result.isError
          ? 'failed'
          : 'succeeded'
    const first = commits[0],
      last = commits.at(-1)
    const targets = commits.flatMap((commit) => commit.targets)
    const target =
      targets.find((item) => item.kind === 'part') ??
      targets.find((item) => item.kind === 'object') ??
      targets.at(-1)
    const operation = {
      ...base,
      status,
      mutated: commits.length > 0,
      revisionBefore: first?.revisionBefore ?? tracking.observedRevision,
      revisionAfter: last?.revisionAfter ?? tracking.observedRevision,
      requested,
      commits,
    }
    const meta = {
      ...(result.meta &&
      typeof result.meta === 'object' &&
      !Array.isArray(result.meta)
        ? result.meta
        : {}),
      operation,
    }
    const mediaAttachmentIds = extractResultMediaAttachmentIds(result)
    const outcomeStatus =
      status === 'succeeded' && commits.length > 0
        ? ('applied' as const)
        : status
    recordToolOutcome(agent.session, {
      operationId: callId,
      projectId: base.projectId,
      origin: external ? 'external_mcp' : 'managed_cli_mcp',
      source,
      turnId,
      toolName: name,
      argumentsHash,
      argumentsSummary,
      status: outcomeStatus,
      mutated: commits.length > 0,
      revisionBefore: operation.revisionBefore,
      revisionAfter: operation.revisionAfter,
      targets,
      ...(hasSubordinateIds ? { subordinateIds } : {}),
      ...(mediaAttachmentIds.length > 0 ? { mediaAttachmentIds } : {}),
    })
    if (callSeq === null)
      agent.session.append('mcp/receipt', {
        callId,
        result: { content: result.content, isError: result.isError, meta },
      })
    else finishBridgeTool(agent.session, callSeq, source, { ...result, meta })
    activity('done', {
      ...operation,
      isError: result.isError,
      ...(target
        ? {
            targetKind: target.kind,
            ...(target.objectId ? { objectId: target.objectId } : {}),
            ...(target.partId ? { partId: target.partId } : {}),
            targetId: target.id,
            ...(target.sceneId ? { sceneId: target.sceneId } : {}),
            diffKind: desc?.diffKind ?? 'updated',
          }
        : {}),
    })
    return { ...result, meta }
  }

  rootOf(agent: Agent): Agent {
    return agent
  }

  entryFor(agent: Agent): SessionEntry | null {
    return this.kept.sessionStore.get(agent.id)
  }

  projectRootFor(
    entry: Pick<SessionEntry, 'mode' | 'project_path'> | null | undefined,
  ): string | null {
    return entry?.mode === 'build' && entry.project_path
      ? resolve(entry.project_path)
      : null
  }

  skillsLoaderFor(agent: Agent | undefined): FileSkillsLoader {
    return this.kept.skillLoaders.forProject(
      agent === undefined ? null : this.projectRootFor(this.entryFor(agent)),
    )
  }

  skillsForSession(sessionId: string | null | undefined): FileSkillsLoader {
    return this.kept.skillLoaders.forProject(
      this.projectRootForSession(sessionId),
    )
  }

  projectRootForSession(sessionId: string | null | undefined): string | null {
    const id = String(sessionId ?? '').trim()
    return id ? this.projectRootFor(this.kept.sessionStore.get(id)) : null
  }

  currentMotionTurn(sessionId: string): number | undefined {
    const active = projectOperation.getStore()
    return active?.sessionId === sessionId
      ? active.turn
      : this.agents.get(sessionId)?.position.turn
  }

  protected recordMediaStage(
    context: import('../tools/definition').ToolRunContext,
    stage: 'generating' | 'registering' | 'placing',
  ): void {
    const session = context.agent?.session
    if (!session || context.signal.aborted) return
    const operation = projectOperation.getStore()
    const turn =
      operation?.source === 'external_mcp'
        ? undefined
        : (operation?.turn ?? session.lastOf('turn/start')?.data.turn)
    const events = session.events
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i]!
      if (
        event.type !== 'editing/media-progress' ||
        event.data.phase !== 'start' ||
        event.data.callId !== context.callId ||
        event.data.turn !== turn
      )
        continue
      session.append(
        'editing/media-progress',
        {
          phase: 'progress',
          stage,
          projectId: event.data.projectId,
          sessionId: session.id,
          callId: context.callId,
          ...(turn !== undefined && { turn }),
        },
        { ignorable: true },
      )
      return
    }
  }

  protected visionRecipientFor(agent: Agent): EditRecipient | null {
    const active = projectOperation.getStore()
    if (active?.sessionId === agent.id) {
      if (active.source === 'external_mcp') {
        if (!active.externalBinding || !active.externalScope) return null
        return {
          label: '外部 MCP 客户端',
          scope: active.externalScope,
        }
      }
      if (!active.model.trim()) return null
      return {
        label: active.source,
        scope: createHash('sha256')
          .update(JSON.stringify(['external_cli', active.source, active.model]))
          .digest('hex'),
      }
    }
    const entry = activeEntry(this.kept.modelConfig)
    if (!entry || resolveModelAuthMode(entry) !== 'external_cli') return null
    const cli = entry.cliBridge?.cli ?? entry.provider
    const model = entry.modelId || 'default'
    return {
      label: `${entry.displayName || entry.provider}（${model} · 官方 CLI）`,
      scope: createHash('sha256')
        .update(JSON.stringify(['external_cli', cli, model]))
        .digest('hex'),
    }
  }

  precisionRecipient(_sessionId: string): EditRecipient | null {
    const entry = activeEntry(this.kept.modelConfig)
    if (!entry || resolveModelAuthMode(entry) !== 'external_cli') return null
    const cli = entry.cliBridge?.cli ?? entry.provider
    const model = entry.cliBridge?.slug || entry.modelId || 'default'
    return {
      label: `${entry.displayName || cli}（${model} · 官方 CLI）`,
      scope: createHash('sha256')
        .update(JSON.stringify(['external_cli', cli, model]))
        .digest('hex'),
    }
  }

  protected isEditingAgent(agent: Agent | undefined): boolean {
    return (
      agent !== undefined &&
      agent.owner === undefined &&
      this.isEditingSession(agent)
    )
  }

  protected isEditingSession(agent: Agent): boolean {
    const rootId = this.rootOf(agent).id
    if (this.editingSessions.has(rootId)) return true
    const entry = this.entryFor(agent)
    const root = this.projectRootFor(entry)
    if (
      root === null ||
      !VIDEO_PROJECT_MANIFEST_FILES.some((name) => existsSync(join(root, name)))
    )
      return false
    this.editingSessions.add(rootId)
    return true
  }

  agentFor(sessionId: string): Agent {
    const existing = this.agents.get(sessionId)
    if (existing !== undefined) return existing
    const entry = this.kept.sessionStore.get(sessionId)
    if (entry === null)
      throw new InvalidSessionError(`unknown session ${sessionId}`, sessionId)
    const cwd = this.workspaceRootFor(entry)
    let session =
      this.sessions.get(sessionId) ?? this.sessions.tryOpen(sessionId)
    const fresh = session === undefined
    if (session === undefined)
      session = this.sessions.create({ id: sessionId, cwd })
    const agent = this.attachAgent(createSessionHandle(session))
    if (!fresh) this.resyncWorkingDirectory(agent)
    if (fresh) this.presets.pin(session, this.defaultPreset)
    return agent
  }

  protected attachAgent(agent: Agent): Agent {
    const sessionId = agent.id
    this.agents.set(sessionId, agent)
    const projector = new SessionProjector({
      sessionId,
      controlPayload: () => this.controlPayload(sessionId),
    })
    for (const event of agent.session.events) projector.apply(event)
    this.projectors.set(sessionId, projector)
    const unsubscribe = agent.session.subscribe((_session, event) => {
      const uiEvents = projector.apply(event)
      for (const uiEvent of uiEvents) void this.sink(uiEvent)
      if (event.type === 'turn/end') {
        try {
          const last = agent.session.lastOf('assistant/message')
          this.kept.sessionStore.touch(
            sessionId,
            last === undefined
              ? ''
              : messageText(last.data.message).slice(0, 120),
            { incrementMessages: true },
          )
        } catch {
          // index touch is best-effort
        }
      }
      this.publishRaw(sessionId, event)
    })
    this.unsubscribes.set(sessionId, unsubscribe)
    return agent
  }

  protected imageSize(ref: AttachmentRef): { width?: number; height?: number } {
    try {
      return imageDimensions(this.attachments.readBytes(ref)) ?? {}
    } catch {
      return {}
    }
  }

  protected userContent(input: SubmitInput): ContentBlock[] {
    const blocks: ContentBlock[] = []
    const extra: string[] = []
    for (const id of input.attachmentIds ?? []) {
      const ref: AttachmentRef | null = this.attachments.get(id)
      if (ref === null) continue
      if (ref.kind === 'image') {
        blocks.push({
          type: 'image',
          attachment: {
            attachmentId: ref.id,
            mediaType: ref.mime,
            bytes: ref.size,
            ...this.imageSize(ref),
          },
        })
      } else if (ref.has_text) {
        const text = this.attachments.readText(ref)
        extra.push(
          text
            ? `\n\n[附件 ${ref.name} 提取文本]\n${text}\n[/附件 ${ref.name}]`
            : `\n[附件 ${ref.name} 已落盘但抽取文本为空]`,
        )
      } else {
        extra.push(
          `\n[附件 ${ref.name} 已落盘: ${join(this.kept.paths.stateRoot, ref.rel_path)}]`,
        )
      }
    }
    const text = `${input.content}${extra.join('')}`
    return [
      ...(text.length > 0 ? [{ type: 'text' as const, text }] : []),
      ...blocks,
    ]
  }

  createSubmittedUserMessage(agent: Agent, input: SubmitInput): UserMessage {
    const message = createUserMessage({
      content: this.userContent(input),
      source: { kind: 'user' },
    })
    const displayContent = input.displayContent ?? input.content
    const rawRefs = input.references ?? undefined
    const validRefs =
      rawRefs && rawRefs.length > 0 && referencesFit(displayContent, rawRefs)
        ? rawRefs
        : undefined
    const attachments = (input.attachmentIds ?? [])
      .map((id) => this.attachments.get(id))
      .filter((ref): ref is AttachmentRef => ref !== null)
      .map((ref) => ({
        id: ref.id,
        name: ref.name,
        kind: ref.kind,
        mime: ref.mime,
        size: ref.size,
        has_image: ref.has_image,
        has_text: ref.has_text,
      }))
    agent.session.append('host/user-meta', {
      messageId: message.id,
      ...(input.clientMessageId
        ? { clientMessageId: input.clientMessageId }
        : {}),
      ...(input.displayContent ? { displayContent: input.displayContent } : {}),
      ...(validRefs ? { references: validRefs } : {}),
      ...(input.referencesDropped === true || (rawRefs?.length && !validRefs)
        ? { referencesDropped: true as const }
        : {}),
      ...(attachments.length > 0 ? { attachments } : {}),
      ...(input.source ? { source: input.source } : {}),
      ...(input.uiHidden === true ? { uiHidden: true } : {}),
    })
    return message
  }

  async generateTitle(
    sessionId: string,
    firstMessage: string,
  ): Promise<SessionEntry | null> {
    const title = fallbackSessionTitle(firstMessage)
    return this.kept.sessionStore.setGeneratedTitle(sessionId, title)
  }

  stop(sessionId: string): boolean {
    this.motionService?.motion.end(sessionId, '用户已停止动效制作。')
    this.pending.cancelSession(sessionId)
    return false
  }

  isBusy(_sessionId: string | null): boolean {
    return false
  }

  busySessions(): string[] {
    return []
  }

  queuedPrompts(_sessionId: string): QueuedPrompt[] {
    return []
  }

  manageQueuedPrompt(
    _sessionId: string,
    _promptId: string,
    _action: 'cancel' | 'interject' | 'send',
  ): { ok: true } | { ok: false; reason: QueueActionRefusal } {
    return { ok: false, reason: 'prompt_not_queued' }
  }

  // ── control ─────────────────────────────────────────────────────────

  get defaultPreset(): string {
    return this.defaultPresetId
  }

  setDefaultPreset(preset: string): void {
    this.presets.spec(preset)
    this.defaultPresetId = preset
  }

  controlPayload(sessionId: string | null): Record<string, unknown> {
    if (sessionId === null || !this.kept.sessionStore.get(sessionId)) {
      return {
        version: 3,
        mode: this.defaultPreset,
        preset: this.defaultPreset,
        plan: false,
        approval: this.presets.spec(this.defaultPreset).approval,
        sandbox: this.presets.spec(this.defaultPreset).sandbox,
        presets: this.presets.options(),
        pending: null,
      }
    }
    const session = this.sessionLog(sessionId)
    if (session === undefined) {
      return {
        version: 3,
        mode: this.defaultPreset,
        preset: this.defaultPreset,
        plan: false,
        approval: this.presets.spec(this.defaultPreset).approval,
        sandbox: this.presets.spec(this.defaultPreset).sandbox,
        presets: this.presets.options(),
        pending: null,
      }
    }
    const preset = this.presets.current(session.events)
    return {
      version: 3,
      mode: preset,
      preset,
      plan: false,
      approval: this.approval.effectivePolicy(session),
      sandbox: this.sandbox.resolve({ session }).mode,
      presets: this.presets.options(),
      pending:
        this.projectors
          .get(sessionId)
          ?.pendingInteraction(
            (id) => this.pending.sessionOf(id) === sessionId,
          ) ?? null,
    }
  }

  sessionLog(sessionId: string): Session | undefined {
    const live =
      this.agents.get(sessionId)?.session ?? this.sessions.get(sessionId)
    if (live || !this.sessions.has(sessionId)) return live
    try {
      return this.sessions.readSnapshot(sessionId)
    } catch {
      return undefined
    }
  }

  setPermissionPreset(
    sessionId: string,
    preset: string,
  ): Record<string, unknown> {
    const agent = this.agentFor(sessionId)
    this.presets.set(agent, preset)
    return this.controlPayload(sessionId)
  }

  pinPermissionPreset(sessionId: string, preset: string): void {
    this.presets.pin(this.agentFor(sessionId).session, preset)
  }

  setSandboxMode(sessionId: string, mode: SandboxMode): void {
    this.sandbox.set(this.agentFor(sessionId).session, mode)
  }

  setApprovalPolicy(sessionId: string, policy: ApprovalPolicy): void {
    this.approval.setPolicy(this.agentFor(sessionId), policy)
  }

  configureEditingSession(sessionId: string): void {
    const agent = this.agentFor(sessionId)
    this.presets.set(agent, 'danger-full-access')
  }

  answerInteraction(interactionId: string, answers: UiAnswers): void {
    this.pending.answer(interactionId, answers)
  }

  approvePlan(interactionId: string): void {
    this.pending.approvePlan(interactionId)
  }

  commentPlan(interactionId: string, comment: string): void {
    this.pending.commentPlan(interactionId, comment)
  }

  cancelInteraction(interactionId: string): void {
    this.pending.cancel(interactionId)
  }

  // ── raw session log views ───────────────────────────────────────────

  history(
    sessionId: string,
    options: HistoryPageOptions = {},
  ): SessionHistoryPage | undefined {
    const session = this.sessionLog(sessionId)
    if (session === undefined) return undefined
    return historyPage(session.header, session.events, options)
  }

  event(sessionId: string, seq: number): SessionEvent | undefined {
    const session = this.sessionLog(sessionId)
    if (session === undefined) return undefined
    const events = session.events
    const direct = events[seq]
    if (direct?.seq === seq) return direct
    return events.find((event) => event.seq === seq)
  }

  lineage(sessionId: string): SessionLineage | undefined {
    if (!this.sessionLog(sessionId)) return undefined
    return { sessionId, chain: [{ sessionId }] }
  }

  rawTap(listener: RawSessionTap): () => void {
    this.rawTaps.add(listener)
    return () => {
      this.rawTaps.delete(listener)
    }
  }

  protected publishRaw(sessionId: string, event: SessionEvent): void {
    if (this.lifecycle.closed) return
    for (const listener of this.rawTaps) {
      try {
        listener(sessionId, event)
      } catch (error: unknown) {
        logger.warn('raw session tap failed', { error: String(error) })
      }
    }
  }

  // ── replay and events ───────────────────────────────────────────────

  replay(
    sessionId: string,
    afterSeq = 0,
  ): { events: UiEvent[]; latestSeq: number } {
    const session = this.sessionLog(sessionId)
    if (session === undefined) return { events: [], latestSeq: 0 }
    const events = SessionProjector.projectAll(session.events, {
      sessionId,
      controlPayload: () => this.controlPayload(sessionId),
    })
    const latestSeq = events.at(-1)?.seq ?? 0
    return {
      events:
        afterSeq > 0 ? events.filter((event) => event.seq > afterSeq) : events,
      latestSeq,
    }
  }

  setEventSink(sink: HostEventSink | null): void {
    this.eventSink = sink
  }

  tap(listener: HostEventSink): () => void {
    this.taps.add(listener)
    return () => {
      this.taps.delete(listener)
    }
  }

  protected async sink(event: Record<string, unknown>): Promise<void> {
    if (this.lifecycle.closed) return
    for (const listener of [
      ...(this.eventSink === null ? [] : [this.eventSink]),
      ...this.taps,
    ]) {
      try {
        await listener(event)
      } catch (error: unknown) {
        logger.warn('event sink failed', { error: String(error) })
      }
    }
  }

  emitHost(event: Record<string, unknown>): void {
    void this.sink({ ...event, seq: 0, ts: Date.now() })
  }

  unloadSession(sessionId: string): void {
    this.motionService?.motion.forget(sessionId)
    this.stop(sessionId)
    this.agents.delete(sessionId)
    this.unsubscribes.get(sessionId)?.()
    this.unsubscribes.delete(sessionId)
    this.projectors.delete(sessionId)
    this.sessions.close(sessionId)
  }

  attachedForTest(): {
    agents: string[]
    projectors: string[]
    unsubscribes: string[]
  } {
    return {
      agents: [...this.agents.keys()],
      projectors: [...this.projectors.keys()],
      unsubscribes: [...this.unsubscribes.keys()],
    }
  }

  deleteSession(sessionId: string): void {
    this.unloadSession(sessionId)
    this.forgetSessionTree(
      sessionId,
      join(this.sessions.root, sessionId, LOG_FILE),
    )
    this.sessions.delete(sessionId)
  }

  forgetSessionTree(rootId: string, _rootLog: string): string[] {
    const spillRoot = join(this.kept.paths.stateRoot, 'spill')
    rmSync(spillSessionDir(spillRoot, rootId), { recursive: true, force: true })
    return []
  }

  async close(): Promise<void> {
    await this.lifecycle.close(
      this.agents.values(),
      this.unsubscribes.values(),
      this.sessions,
    )
  }

  protected abstract compose(): void
}

export function sessionLogStateEvent(
  state: SessionLogState,
): Record<string, unknown> {
  const base = { event: 'session_log_state', session_id: state.sessionId }
  switch (state.state) {
    case 'repaired':
      return {
        ...base,
        state: state.state,
        kind: state.kind,
        dropped_bytes: state.droppedBytes,
        ...(state.line === undefined ? {} : { line: state.line }),
        backup_path: state.backupPath,
      }
    case 'unrecoverable':
      return { ...base, state: state.state, reason: state.reason }
    case 'write_paused':
      return {
        ...base,
        state: state.state,
        error: state.error,
        pending_events: state.pendingEvents,
      }
    case 'write_resumed':
      return { ...base, state: state.state }
  }
}
