import { activeEntry, resolveModelAuthMode } from '../../config/model-config'
import { ProjectMediaGrants } from '../approval/project-media'
import {
  createReviewer,
  type IndependentMediaRoute,
} from '../../editing/production/reviewer'
import { PLAN_APPROVE_LABEL, PLAN_KEEP_LABEL } from '../projection/interactions'
import { askNarrative } from '../../editing/narrative-review'
import { withDirectionScope } from '../../editing/review/agent'
import { projectOperation } from '../../editing/mcp-operation'
import { createMotionTools } from '../../editing/motion-tools'
import {
  createExportJobTool,
  type AgentExportDeps,
} from '../../editing/export-job-tool'
import { createVideoProjectTools } from '../../editing/tools'
import { createDouyinTools } from '../../douyin/tools'
import { createPlatformTools } from '../../platforms/tools'
import type { VideoProjectService } from '../../editing/project-store'
import type {
  createPrecisionTools,
  PrecisionToolOptions,
} from '../../editing/precision-tools'
import type { ToolGuard } from '../tools/registry'
import type { SessionHandle as Agent } from '../session-handle'
import { currentTurnSource } from './turn-source'
import { installEditingActivity } from './editing-activity'
import { HarnessHostCore } from './host-core'

export abstract class VideoToolsInstallerHost extends HarnessHostCore {
  installVideoProjectTools(
    service: VideoProjectService,
    images?: import('../../media/image-gen/service').ImageGenerationService,
    covers?: import('../../editing/cover-service').ProjectCoverService,
    soundGenerator?: import('../../media-gen/audio-gen-service').AudioGenService,
    resources?: Pick<
      import('../../editing/project-tool-types').VideoProjectToolDeps,
      | 'resourceLibrary'
      | 'resourceCandidates'
      | 'resourceScan'
      | 'videoGenerator'
      | 'mediaSuite'
      | 'seedAudio'
      | 'voiceSuite'
    > & {
      agentExport?: AgentExportDeps
      reviewRoutes?: () => readonly IndependentMediaRoute[]
      douyin?: import('../../douyin/service').DouyinCliService
      platforms?: import('../../platforms/registry').PlatformRegistry
    },
  ): void {
    if (this.videoProjectToolsInstalled) return
    this.videoProjectToolsInstalled = true
    const focusDraft = async (agent: Agent) => {
      const recipient =
        projectOperation.getStore()?.sessionId === agent.id
          ? this.visionRecipientFor(agent)
          : this.precisionRecipient(agent.id)
      if (recipient && this.precisionRuns?.isRunning(agent.id))
        return this.precisionRuns.source(agent.id, recipient.scope)
    }
    const regularTools = createVideoProjectTools({
      ...resources,
      soundGenerator,
      narrativeQuestions: this.questions,
      authorizeReview: async (ctx, tool, kind) => {
        const codex =
          kind === 'asset' && !!process.env.CUTROOM_HOST_CODEX_MODEL?.trim()
        const configured = () =>
          (codex
            ? process.env.CUTROOM_HOST_CODEX_MODEL
            : process.env.CUTROOM_HOST_ACP_MODEL
          )?.trim()
        const model = configured()
        if (
          !model ||
          !tool.agent ||
          resources?.reviewRoutes ||
          projectOperation.getStore()?.source === 'external_mcp'
        )
          return
        const grants = new ProjectMediaGrants(this.kept.paths.stateRoot)
        const scope = {
          projectId: ctx.project.projectId,
          projectPath: ctx.projectPath,
          recipient: (codex ? 'codex-cli:' : 'antigravity-acp:') + model,
        }
        const persistent: string[] = []
        for (const kind of ['video', 'audio']) {
          const toolName = 'video_handoff_note:review-' + kind
          if (!(await grants.has(scope, toolName))) {
            if (!tool.agent.session.hasOpenTurn()) return
            const approved = await this.approval.request({
              agent: tool.agent,
              callId: tool.callId,
              toolName,
              risk: 'disclosure',
              signal: tool.signal,
              projectMedia: scope,
              reason:
                '是否向本机 ' +
                (codex ? 'Codex' : 'Antigravity') +
                ' 独立子会话（' +
                model +
                '）发送工程「' +
                ctx.project.name +
                '」审片所需的' +
                (kind === 'audio' ? '声音' : '画面') +
                '？',
            })
            if (approved !== 'allowed-once') return
          }
          if (await grants.has(scope, toolName)) persistent.push(toolName)
        }
        return {
          model,
          codex,
          current: async () =>
            !tool.signal.aborted &&
            configured() === model &&
            (
              await Promise.all(
                persistent.map((name) => grants.has(scope, name)),
              )
            ).every(Boolean),
        }
      },
      requestAssessment: createReviewer({
        grants: new ProjectMediaGrants(this.kept.paths.stateRoot),
        ffmpegPath: async () => (await service.analysisStatus()).ffmpegPath,
        mediaRoutes: resources?.reviewRoutes,
      }),
      onMediaStage: (context, stage) => this.recordMediaStage(context, stage),
      activeExternalMediaCalls: (sessionId) =>
        this.activeExternalEditingCalls(sessionId),
      service,
      protectedStateRoot: this.kept.paths.stateRoot,
      withLiveProjectImport: (sessionId, write) =>
        this.precisionRuns?.withLiveMotionTarget(sessionId, write) ?? write(),
      generationDraft: (agent, expected) => {
        const worker =
          currentTurnSource(agent.session.events) === 'video-precision-edit'
        return (
          this.precisionRuns?.generationTarget(
            agent.id,
            this.precisionRecipient(agent.id)?.scope,
            worker,
            expected,
          ) ?? Promise.resolve(null)
        )
      },
      commitGeneratedAsset: (sessionId, target, write) =>
        this.precisionRuns?.commitGeneratedAsset(sessionId, target, write) ??
        write(),
      stageProduction: async (
        agent,
        runId,
        generation,
        project,
        signal,
        review,
      ) => {
        const recipient =
          projectOperation.getStore()?.sessionId === agent.id
            ? this.visionRecipientFor(agent)
            : this.precisionRecipient(agent.id)
        if (!this.precisionRuns || !recipient) throw Error('精剪任务已经失效。')
        return this.precisionRuns.stageProduction(
          agent.id,
          recipient.scope,
          runId,
          generation,
          project,
          signal,
          review,
        )
      },
      focusDraft,
      covers,
      ...(images
        ? {
            imageGenerator: {
              service: images,
              currentProvider: () => {
                const entry = activeEntry(this.kept.modelConfig)
                if (entry && resolveModelAuthMode(entry) === 'external_cli') {
                  if (entry.provider === 'codex_cli')
                    return 'gpt_subscription' as const
                  if (entry.provider === 'antigravity_cli')
                    return 'gemini_subscription' as const
                  if (entry.provider === 'grok_cli')
                    return 'grok_subscription' as const
                }
                return undefined
              },
            },
          }
        : {}),
      approval: this.approval,
      attachments: this.attachments,
      visionRecipient: (agent) => this.visionRecipientFor(agent),
      emit: (event) => this.emitHost(event),
    })
    if (resources?.agentExport) {
      regularTools.push(
        createExportJobTool(
          service,
          resources.agentExport,
          (sessionId) => this.precisionRuns?.isRunning(sessionId) ?? false,
          focusDraft,
        ),
      )
    }
    if (resources?.douyin)
      regularTools.push(...createDouyinTools(resources.douyin))
    if (resources?.platforms)
      regularTools.push(...createPlatformTools(resources.platforms))
    const motionScope = (agent: Agent) => {
      const operation = projectOperation.getStore()
      if (operation?.sessionId === agent.id)
        return operation.externalScope ?? this.visionRecipientFor(agent)?.scope
      return this.visionRecipientFor(agent)?.scope
    }
    const motionTools = createMotionTools(service, motionScope, {
      agentExport: resources?.agentExport,
      onMediaStage: (context, stage) => this.recordMediaStage(context, stage),
      questions: this.questions,
      attachments: this.attachments,
      visionRecipient: (agent) => this.visionRecipientFor(agent),
      emit: (event) => this.emitHost(event),
    })
    this.lifecycle.addTeardown(
      this.rawTap((sessionId, event) => {
        if (event.type === 'turn/end') {
          const failed = event.data.reason.kind === 'error'
          service.motion.end(
            sessionId,
            failed
              ? '模型出错，动效制作已停止。'
              : '回合已结束，未提交的动效已取消。',
            failed ? 'failed' : 'cancelled',
          )
        }
        if (event.type === 'request/header') {
          const agent = this.agents.get(sessionId)
          if (agent) service.motion.checkRoute(sessionId, motionScope(agent))
        }
      }),
    )
    this.motionService = service
    const directChanges = new Set([
      'video_edit_apply',
      'video_structure_apply',
      'video_edit_history',
      'video_import_assets',
      'video_reconnect_assets',
      'video_inspect_frames',
      'video_transcribe',
    ])
    this.lifecycle.addTeardown(
      installEditingActivity({
        tools: this.tools,
        service,
        rootSessionId: (agent) => this.rootOf(agent).session.id,
        isDraftRunning: (sessionId) =>
          this.precisionRuns?.isRunning(sessionId) ?? false,
        emit: (event) => this.emitHost(event),
      }),
    )
    this.lifecycle.addTeardown(
      this.tools.addVisibilityPolicy(
        (name, agent) =>
          !this.isEditingSession(agent) ||
          (agent.owner === undefined &&
            this.allowedVideoTools.has(name) &&
            !(
              this.precisionRuns?.isRunning(agent.id) && directChanges.has(name)
            )),
      ),
    )
    const videoTools = [...regularTools, ...motionTools]
    this.videoToolCatalog = videoTools.map(
      ({ name, description, parameters }) => ({
        name,
        description,
        parameters,
      }),
    )
    for (const tool of videoTools) {
      this.allowedVideoTools.add(tool.name)
      this.lifecycle.addTeardown(
        this.tools.register(withDirectionScope(tool), {
          visible: (agent) =>
            this.isEditingAgent(agent) &&
            (tool.name !== 'video_generate_image' ||
              this.kept.imageGenerationConfig.isActive()),
        }),
      )
    }
  }

  installPrecisionTools(
    precision: Pick<PrecisionToolOptions, 'runs' | 'analysis' | 'start'>,
    factory: typeof createPrecisionTools,
  ): void {
    if (this.precisionRuns) return
    this.precisionRuns = precision.runs
    const tools = factory({
      ...precision,
      onMediaStage: (context, stage) => this.recordMediaStage(context, stage),
      narrativeQuestions: this.questions,
      reviewPlan: async (agent, context, plan, narrativeReview) => {
        if (narrativeReview) {
          return askNarrative(
            this.questions,
            { agent, callId: context.callId, signal: context.signal },
            narrativeReview,
            plan,
          )
        }
        const outcome = await this.questions.ask({
          agent,
          callId: context.callId,
          signal: context.signal,
          intent: { kind: 'plan-review', approve: PLAN_APPROVE_LABEL },
          questions: [
            {
              id: 'plan-review',
              header: 'Plan review',
              question: 'Approve "精剪方案"?',
              detail: plan,
              options: [
                {
                  label: PLAN_APPROVE_LABEL,
                  description: 'Carry out the proposed treatment.',
                },
                {
                  label: PLAN_KEEP_LABEL,
                  description:
                    'Return feedback and revise the proposed treatment.',
                },
              ],
            },
          ],
        })
        if (outcome.outcome !== 'answered') return { kind: outcome.outcome }
        const review = outcome.answers['plan-review']
        if (
          review?.selected.length === 1 &&
          review.selected[0] === PLAN_APPROVE_LABEL &&
          review.custom === undefined
        ) {
          return { kind: 'approved' }
        }
        return {
          kind: 'keep-planning',
          ...(review?.custom === undefined ? {} : { feedback: review.custom }),
        }
      },
      attachments: this.attachments,
      recipient: (agent) =>
        projectOperation.getStore()?.sessionId === agent.id
          ? this.visionRecipientFor(agent)
          : this.precisionRecipient(agent.id),
    })
    // The first worker request is assembled before its user/message is appended.
    // Check turn provenance at tool dispatch, after the message has entered the log.
    const draftNames = new Set(
      tools
        .map((tool) => tool.name)
        .filter((name) => name !== 'video_start_precision_edit'),
    )
    const workerGuard: ToolGuard = ({ name, agent }) =>
      agent &&
      draftNames.has(name) &&
      currentTurnSource(agent.session.events) !== 'video-precision-edit' &&
      !(
        projectOperation.getStore()?.sessionId === agent.id &&
        projectOperation.getStore()?.source !== 'external_mcp' &&
        precision.runs.isRunning(agent.id)
      )
        ? '此工具仅供当前精剪任务使用。'
        : undefined
    this.tools.guards.push(workerGuard)
    this.lifecycle.addTeardown(() => {
      const index = this.tools.guards.indexOf(workerGuard)
      if (index >= 0) this.tools.guards.splice(index, 1)
    })
    for (const tool of tools) {
      this.allowedVideoTools.add(tool.name)
      this.lifecycle.addTeardown(
        this.tools.register(withDirectionScope(tool), {
          visible: (agent) =>
            this.isEditingAgent(agent) &&
            (tool.name === 'video_start_precision_edit'
              ? !precision.runs.isRunning(agent!.id)
              : precision.runs.isRunning(agent!.id)),
        }),
      )
    }
  }
}
