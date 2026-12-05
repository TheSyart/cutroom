import type { SessionAccess } from './session-access'
import type { SessionContextBreakdown } from '../harness/compaction/context-breakdown'
import { editingProcessTree } from '../editing/process-tree'
import type { SubmittedReference } from '../harness/host/message-references'
import type { HarnessHost } from '../harness/host/host'
import {
  SessionRequiredError,
  type BackgroundTurnOptions,
  type BackgroundTurnOutcome,
  type ViewScope,
} from '../harness/host/scope'
import type { UiAnswers } from '../harness/host/interactions'
import type { SessionEvent } from '../session-log/types'
import {
  sanitizeForWire,
  type SessionHistoryPage,
} from '../session-log/history'
import type {
  SessionLineage,
  SubagentChildView,
} from '../harness/host/session-views'
import { CoreMutationGuardError } from './mutation-guard'
import {
  type ChatService,
  InvalidSessionError,
  type DraftSessionInput,
} from './chat-service'
import type {
  CoreSessionDefaultsService,
  SessionDefaults,
} from './services/session-defaults-service'
import type { SessionPermission } from '../config/local-config'
import type { CoreMemoryService } from './services/memory-service'
import type { CliBridgeCoordinator } from '../bridge/cli-bridge-coordinator'
import type { CoreSkillService } from './services/skill-service'
import type { CoreSessionApplicationService } from './services/session-application-service'
import { searchSessionLogs, type SessionSearchHit } from '../sessions/search'
import type { VideoProjectService } from '../editing/project-store'
import type { CommandPlatform, CommandOwner } from '../commands/platform'
import type {
  CommandCompletion,
  CommandInvocationResult,
  CommandInvocationSource,
} from '../commands/types'
import type {
  CoreRuntimeEventPayload,
  CoreRuntimeReplayPayload,
} from './core-api-types'
type Dict = Record<string, unknown>

interface SessionHandlersOptions {
  host: HarnessHost
  cliBridge: CliBridgeCoordinator
  chatService: ChatService
  sessionApplicationService: CoreSessionApplicationService
  sessionDefaultsService: CoreSessionDefaultsService
  videoProject: VideoProjectService
  commandPlatform: CommandPlatform
  memoryService: CoreMemoryService
  skillService: CoreSkillService
  access: SessionAccess
}
export class SessionHandlers {
  constructor(private readonly deps: SessionHandlersOptions) {}

  readonly chat = {
    submit: async (opts: {
      content: string
      displayContent?: string | null
      clientMessageId?: string | null
      sessionId?: string | null
      uiHidden?: boolean | null
      delivery?: 'queue' | 'interject' | null
      clientDraftId?: string | null
      draftSession?: DraftSessionInput | null
      attachments?: string[] | null
      requestedSkills?: Array<{ name: string; source?: string }> | null
      references?: SubmittedReference[] | null
      /** In-process adapters only; IPC validation never accepts AbortSignal objects. */
      signal?: AbortSignal | null
      /** Trusted in-process adapter provenance. Browser IPC remains `chat`. */
      source?: string | null
      /** In-process adapters only: this session's UI events during the submit. */
      emit?: ((event: Record<string, unknown>) => void | Promise<void>) | null
      /** In-process adapters only: discard the prompt if no turn takes it. */
      unconsumed?: 'keep' | 'withdraw' | null
      /** Accepted for adapter compatibility; turn ids are assigned by the kernel. */
      turnId?: string | null
    }) =>
      await this.deps.chatService.submit({
        content: String(opts.content ?? ''),
        displayContent: opts.displayContent ?? null,
        clientMessageId: opts.clientMessageId ?? null,
        sessionId: opts.sessionId ?? null,
        uiHidden: opts.uiHidden ?? false,
        delivery: opts.delivery ?? 'queue',
        clientDraftId: opts.clientDraftId ?? null,
        draftSession: opts.draftSession ?? null,
        attachmentIds: opts.attachments ?? null,
        requestedSkills: opts.requestedSkills ?? null,
        references: opts.references ?? null,
        signal: opts.signal ?? null,
        source: opts.source ?? 'chat',
        emit: opts.emit ?? null,
        unconsumed: opts.unconsumed ?? null,
      }),
    listQueuedPrompts: (opts: { sessionId: string }) =>
      this.deps.chatService.listQueuedPrompts(opts),
    manageQueuedPrompt: (opts: {
      sessionId: string
      promptId: string
      action: 'cancel' | 'interject' | 'send'
    }) => this.deps.chatService.manageQueuedPrompt(opts),
    /** Stop a task, or the turn of the named session (KRN-01: never a default). */
    stopRuntime: async (
      opts: {
        taskId?: string | null
        kind?: string | null
        sessionId?: string | null
      } = {},
    ) => {
      const sessionId = String(opts.sessionId ?? '').trim()
      if (!sessionId) throw new SessionRequiredError('chat.stopRuntime')
      const stoppedHost = this.deps.host.stop(sessionId) ? 1 : 0
      const stoppedCli = this.deps.cliBridge.stop(sessionId) ? 1 : 0
      const cancelled = stoppedHost + stoppedCli
      return { cancelled, active: this.activeTaskInfos() }
    },
    /**
     * In-process adapters (ACP): one background turn in the named session,
     * which keeps its own scope and never moves the session in view.
     */
    runBackground: async (
      input: { sessionId: string; content: string } & BackgroundTurnOptions,
    ): Promise<BackgroundTurnOutcome> => {
      const session = this.deps.access.requireReadableSession(
        String(input.sessionId ?? '').trim(),
        `${input.source}.runBackground`,
      ) as { id: string; transitioned_to_session_id?: string | null }
      if (session.transitioned_to_session_id)
        throw new InvalidSessionError(
          `${input.source}.runBackground cannot append to transitioned session ${session.id}`,
          session.id,
        )
      return await this.deps.host.runBackgroundTurn(
        this.deps.host.scopeFor(session.id),
        String(input.content ?? ''),
        input,
      )
    },
  }

  readonly commands = {
    list: (
      input: CommandOwner & {
        includeUnavailable?: boolean
        invocationSource?: CommandInvocationSource
      },
    ) => this.deps.commandPlatform.list(input),
    complete: (
      input: CommandOwner & {
        commandId: string
        rawArgs: string
        cursor: number
        invocationSource: CommandInvocationSource
      },
    ): Promise<CommandCompletion[]> =>
      this.deps.commandPlatform.complete(input),
    invoke: (input: {
      sessionId: string
      commandId: string
      rawInput: string
      invocationId: string
      invocationSource: CommandInvocationSource
      attachments?: string[]
      references?: SubmittedReference[]
    }): Promise<CommandInvocationResult> =>
      this.deps.commandPlatform.invoke(input),
  }

  readonly runtime = {
    replay: (
      opts: {
        sessionId?: string | null
        afterSeq?: number | string | null
        after_seq?: number | string | null
        limit?: number | string | null
        /** Accepted for compatibility; the session log has no archive or compaction split. */
        includeArchive?: boolean | string | null
        compact?: boolean | string | null
        format?: 'projection' | null
      } = {},
    ): CoreRuntimeReplayPayload => {
      if (!String(opts.sessionId ?? '').trim())
        throw new SessionRequiredError('runtime.replay')
      const sessionId = this.deps.access.requireReadableSessionId(
        opts.sessionId,
        'runtime.replay',
      )
      const afterSeq = normalizedNonNegativeNumber(
        opts.afterSeq ?? opts.after_seq ?? 0,
      )
      const limit = normalizedPositiveNumber(opts.limit ?? null)
      const replay = this.deps.host.replay(sessionId, afterSeq)
      const events =
        limit === null ? replay.events : replay.events.slice(-limit)
      return {
        sessionId,
        afterSeq,
        latestSeq: replay.latestSeq,
        format: 'projection',
        events: events as CoreRuntimeEventPayload[],
      }
    },
  }

  readonly sessions = {
    list: (opts: { includeArchived?: boolean } = {}) =>
      this.deps.sessionApplicationService.list(opts),
    /**
     * `plan` / `preset`: a draft's own settings when a typed command creates
     * its session (FIX-13), set before anything runs in it.
     */
    create: (
      opts: {
        title?: string
        mode?: string
        project?: Dict | null
        project_path?: string | null
        plan?: boolean
        preset?: string
      } = {},
    ) => {
      const { plan, preset, ...rest } = opts
      this.deps.chatService.checkDraftSettings({ preset })
      const session = this.deps.sessionApplicationService.create(rest)
      this.deps.chatService.applyDraftSettings(session.id, { plan, preset })
      return session
    },
    rename: async (
      sessionId: string,
      patch: string | { title?: string | null; archived?: boolean | null },
    ) => this.deps.sessionApplicationService.rename(sessionId, patch),
    /** Soft delete: the session goes to 最近删除 and can be restored. */
    delete: (sessionId: string): Promise<Dict> =>
      this.deps.sessionApplicationService.delete(sessionId),
    listDeleted: () => this.deps.sessionApplicationService.listDeleted(),
    /** 设置 › 常规 › 会话: the permission preset a new session starts in. */
    defaults: (): SessionDefaults => this.deps.sessionDefaultsService.get(),
    setDefaults: (
      change: { permission: SessionPermission },
      view: ViewScope,
    ): Promise<SessionDefaults> =>
      this.deps.sessionDefaultsService.update(change, view),
    restoreDeleted: (sessionId: string) =>
      this.deps.sessionApplicationService.restoreDeleted(sessionId),
    purgeDeleted: (sessionId: string) =>
      this.deps.sessionApplicationService.purgeDeleted(sessionId),
    purgeExpiredDeleted: (now?: number) =>
      this.deps.sessionApplicationService.purgeExpiredDeleted(now),
    activate: (sessionId: string) =>
      this.deps.sessionApplicationService.activate(sessionId),
    /** Live calibrated per-category context breakdown for composer tooltip & compact CTA. */
    contextBreakdown: (input: {
      sessionId: string
    }): SessionContextBreakdown => {
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'sessions.contextBreakdown',
      )
      return this.deps.host.measureContextBreakdown(sessionId, {
        isBusyExtra: this.deps.cliBridge.isRunning(sessionId),
      })
    },
    editingProcess: async (input: {
      sessionId: string
      projectId: string
      target?: 'draft' | 'live'
      runId?: string
    }) => {
      const id = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'videoProject.processTree',
      )
      const target = input.target ?? 'live'
      const current =
        target === 'draft'
          ? await this.deps.videoProject.editRunDraft({
              sessionId: id,
              runId: input.runId,
            })
          : await this.deps.videoProject.inspect(id)
      if (!current || current.project.projectId !== input.projectId)
        return { boards: [], nodes: [] }
      const work = this.deps.videoProject.motion.latest(id)
      return editingProcessTree(
        this.deps.host.sessionLog(id),
        input.projectId,
        {
          activeMotionSceneId:
            work?.status === 'drawing' || work?.status === 'preparing'
              ? work.sceneId
              : undefined,
          target,
          project: current.project,
          missingAssetIds: current.missingAssetIds,
          ...('runId' in current && {
            runId: current.runId,
            generation: current.generation,
          }),
          activeExternalCalls: this.deps.host.activeExternalEditingCalls(id),
          nativeTurnActive:
            this.deps.host.isBusy(id) || this.deps.cliBridge.isRunning(id),
        },
      )
    },
    /** One message-boundary page of a session's raw log, sanitized for the wire. */
    history: (input: {
      sessionId: string
      beforeSeq?: number
      maxMessages?: number
    }): SessionHistoryPage => {
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'sessions.history',
      )
      const page = this.deps.host.history(sessionId, {
        ...(input.beforeSeq === undefined
          ? {}
          : { beforeSeq: input.beforeSeq }),
        ...(input.maxMessages === undefined
          ? {}
          : { maxMessages: input.maxMessages }),
      })
      if (page === undefined)
        throw new InvalidSessionError(
          `sessions.history received unknown session ${sessionId}`,
          sessionId,
        )
      return { ...page, events: page.events.map(sanitizeForWire) }
    },
    /**
     * One raw log event by seq, NOT sanitized: the inspector loads the full
     * payload of an event the history page truncated (`wire` marker).
     */
    event: (input: { sessionId: string; seq: number }): SessionEvent => {
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'sessions.event',
      )
      const event = this.deps.host.event(sessionId, input.seq)
      if (event === undefined)
        throw new InvalidSessionError(
          `sessions.event found no event ${input.seq} in session ${sessionId}`,
          sessionId,
        )
      return event
    },
    /**
     * 命令面板 (UI-S02): sessions whose own messages or replies contain the
     * query, newest first, one snippet each. Archived sessions are included.
     */
    search: async (input: {
      query: string
      limit?: number
    }): Promise<{ hits: SessionSearchHit[] }> => {
      this.deps.host.sessions.flush(undefined, { sync: true })
      const hits = await searchSessionLogs({
        root: this.deps.host.sessions.root,
        sessions: this.deps.sessionApplicationService.list({
          includeArchived: true,
        }),
        query: input.query,
        ...(input.limit === undefined ? {} : { limit: input.limit }),
      })
      return { hits }
    },
    /** Ancestor chain of a (child) session, root first. */
    lineage: (input: { sessionId: string }): SessionLineage => {
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'sessions.lineage',
      )
      return this.deps.host.lineage(sessionId) ?? { chain: [{ sessionId }] }
    },
    /** Delegated children of a session with their live status. */
    children: (input: { sessionId: string }): SubagentChildView[] => {
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'sessions.children',
      )
      return this.deps.host.children(sessionId)
    },
    /**
     * Replace the set of sessions whose raw log events the desktop bridge
     * streams to the renderer. Unreadable ids are dropped.
     */
    watch: (input: { sessionIds: string[] }): { watching: string[] } => {
      const next = new Set<string>()
      for (const raw of input.sessionIds) {
        try {
          next.add(
            this.deps.access.requireReadableLogSession(raw, 'sessions.watch'),
          )
        } catch {
          // A deleted or unknown session is simply not watched.
        }
      }
      this.watchedSessions = next
      return { watching: [...next] }
    },
  }

  readonly control = {
    /** The control state of a session (null: none, e.g. a draft: the defaults). */
    get: (sessionId: string | null) =>
      this.deps.host.controlPayload(this.controlSessionId(sessionId)),
    /** Switch the permission preset (`read-only` | `workspace-write` | `danger-full-access`). */
    setPermissionMode: (preset: string, sessionId: string) =>
      this.deps.host.setPermissionPreset(
        this.requireControlSession(sessionId, 'control.setPermissionMode'),
        preset,
      ),
    /** `plan` enters plan mode, anything else leaves it. */
    setMode: (mode: string, sessionId: string) => {
      const id = this.requireControlSession(sessionId, 'control.setMode')
      const outcome = this.deps.host.setPlanMode(id, mode === 'plan')
      return { outcome, control: this.deps.host.controlPayload(id) }
    },
    answerInteraction: async (
      id: string,
      answers: UiAnswers,
      opts: Dict = {},
      view?: ViewScope,
    ): Promise<Dict> =>
      this.settleInteraction(id, opts, view, () =>
        this.deps.host.answerInteraction(id, answers),
      ),
    commentPlan: async (
      id: string,
      comment: string,
      opts: Dict = {},
      view?: ViewScope,
    ): Promise<Dict> =>
      this.settleInteraction(id, opts, view, () =>
        this.deps.host.commentPlan(id, comment),
      ),
    approvePlan: async (
      id: string,
      opts: Dict = {},
      view?: ViewScope,
    ): Promise<Dict> =>
      this.settleInteraction(id, opts, view, () =>
        this.deps.host.approvePlan(id),
      ),
    cancelInteraction: async (
      id: string,
      opts: Dict = {},
      view?: ViewScope,
    ): Promise<Dict> =>
      this.settleInteraction(id, opts, view, () =>
        this.deps.host.cancelInteraction(id),
      ),
  }

  readonly projects = {
    list: () => this.deps.host.kept.projectStore.list(),
    resolve: (path: string) => this.deps.host.kept.projectStore.resolve(path),
  }

  readonly skills = {
    /** The tools the session in view sees (its project's MCP tools included). */
    tools: (view: ViewScope) =>
      this.deps.skillService.tools(
        this.deps.access.viewedSession(view)?.id ?? null,
      ),
    list: (opts: { sessionId: string | null }) =>
      this.deps.skillService.list(opts),
    get: (name: string, opts: { sessionId: string | null }) =>
      this.deps.skillService.get(name, opts),
    create: (
      input: Parameters<CoreSkillService['create']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.skillService.create(input)
    },
    validate: (input: Parameters<CoreSkillService['validate']>[0]) =>
      this.deps.skillService.validate(input),
    save: (
      name: string,
      content: string,
      opts: { sessionId: string | null },
      _view: ViewScope,
    ) => {
      return this.deps.skillService.save(name, content, opts)
    },
    delete: (
      name: string,
      opts: {
        sessionId: string | null
        scope?: 'user' | 'project' | null
      },
      _view: ViewScope,
    ) => {
      return this.deps.skillService.delete(name, opts)
    },
    import: async (
      input: Parameters<CoreSkillService['import']>[0],
      _view: ViewScope,
    ) => {
      return await this.deps.skillService.import(input)
    },
    copyToUser: (
      input: Parameters<CoreSkillService['copyToUser']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.skillService.copyToUser(input)
    },
    /** Electron main-only capability: the Skills folder of a scope (created when missing). */
    folderPath: (input: Parameters<CoreSkillService['folderPath']>[0]) =>
      this.deps.skillService.folderPath(input),
  }

  readonly memory = {
    /** Memory and the context gauge of the session in view. */
    get: (view: ViewScope) =>
      this.deps.memoryService.getMemory(
        this.deps.access.viewedSession(view)?.id ?? null,
      ),
    save: (content: string) => this.deps.memoryService.saveMemory(content),
    getEpisode: (date?: string | null) =>
      this.deps.memoryService.getEpisode(String(date ?? '')),
    saveEpisode: (content: string, date?: string | null) =>
      this.deps.memoryService.saveEpisode(content, String(date ?? '')),
    listVersions: (opts: { limit?: number; target?: string | null } = {}) =>
      this.deps.memoryService.listVersions(opts),
    getVersion: (versionId: string) =>
      this.deps.memoryService.getVersion(versionId),
    restoreVersion: (versionId: string, view: ViewScope) =>
      this.deps.memoryService.restoreVersion(
        versionId,
        this.deps.access.viewedSession(view)?.id ?? null,
      ),
    tokens: (view: ViewScope) =>
      this.deps.memoryService.tokens(
        this.deps.access.viewedSession(view)?.id ?? null,
      ),
    compact: (opts: { force?: boolean; sessionId: string | null }) =>
      this.deps.memoryService.compact(opts),
    explainContext: (opts: {
      sessionId: string | null
      turnId?: string | null
    }) => this.deps.memoryService.explainContext(opts),
  }

  private watchedSessions = new Set<string>()

  isSessionWatched(sessionId: string): boolean {
    return this.watchedSessions.has(sessionId)
  }

  activeTaskInfos(): Dict[] {
    return this.deps.host.busySessions().map((sessionId) => ({
      id: `turn:${sessionId}`,
      kind: 'turn',
      session_id: sessionId,
      status: 'running',
    }))
  }

  private controlSessionId(
    sessionId: string | null | undefined,
  ): string | null {
    const id = String(sessionId ?? '').trim()
    return id || null
  }

  private requireControlSession(
    sessionId: string | null | undefined,
    operation: string,
  ): string {
    return this.deps.access.requireReadableSession(
      this.requireSessionId(sessionId, operation),
      operation,
    ).id
  }

  private requireSessionId(
    sessionId: string | null | undefined,
    operation: string,
  ): string {
    const id = String(sessionId ?? '').trim()
    if (!id) throw new SessionRequiredError(operation)
    return id
  }

  private settleInteraction(
    id: string,
    opts: Dict,
    view: ViewScope | undefined,
    action: () => void,
  ): Dict {
    const sessionId = this.deps.host.pending.sessionOf(id) ?? null
    if (sessionId === null)
      throw new CoreMutationGuardError(
        409,
        `interaction ${id} is not pending`,
        'interaction_not_pending',
      )
    if (
      (view && view.sessionId !== sessionId) ||
      (opts.sessionId !== undefined && opts.sessionId !== sessionId)
    ) {
      throw new CoreMutationGuardError(
        409,
        '这张卡片属于另一个会话，请返回原工程后再作答。',
        'mutation_conflict',
      )
    }
    action()
    const result: Dict = {
      interactionId: id,
      sessionId,
      control: this.deps.host.controlPayload(sessionId),
    }
    return result
  }
}
function normalizedNonNegativeNumber(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0
}

function normalizedPositiveNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null
}
