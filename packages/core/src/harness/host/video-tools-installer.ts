import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { activeEntry, resolveModelAuthMode } from '../../config/model-config'
import { routeRecipientScope } from '../../llm/route'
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
import type { Agent } from '../agent/agent'
import { currentTurnSource } from './turn-source'
import { installEditingActivity } from './editing-activity'
import { HarnessHostCore, VIDEO_EDITING_PROMPT } from './host-core'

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
      douyin?: import('../../douyin/service').DouyinCliService
      platforms?: import('../../platforms/registry').PlatformRegistry
    },
  ): void {
    if (this.videoProjectToolsInstalled) return
    this.videoProjectToolsInstalled = true
    const regularTools = createVideoProjectTools({
      ...resources,
      soundGenerator,
      narrativeQuestions: this.questions,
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
      focusDraft: async (agent) => {
        const recipient =
          projectOperation.getStore()?.sessionId === agent.id
            ? this.visionRecipientFor(agent)
            : this.precisionRecipient(agent.id)
        if (recipient && this.precisionRuns?.isRunning(agent.id))
          return this.precisionRuns.source(agent.id, recipient.scope)
      },
      covers,
      ...(images
        ? {
            imageGenerator: {
              service: images,
              currentProvider: (agent: Agent) => {
                const route = this.requestRoute(agent)
                if (route?.catalogProvider === 'gemini')
                  return 'gemini_subscription' as const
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
      const route = this.requestRoute(agent)
      return route
        ? routeRecipientScope(route)
        : this.visionRecipientFor(agent)?.scope
    }
    const motionTools = createMotionTools(service, motionScope, {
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
        this.tools.register(tool, {
          visible: (agent) =>
            this.isEditingAgent(agent) &&
            (tool.name !== 'video_generate_image' ||
              this.kept.imageGenerationConfig.isActive()),
        }),
      )
    }
    const motionSkillPath = join(
      this.kept.templatesDir,
      'agent',
      'motion',
      'SKILL.md',
    )
    const motionGuidance = existsSync(motionSkillPath)
      ? readFileSync(motionSkillPath, 'utf8')
      : ''
    this.lifecycle.addTeardown(
      this.prompt.context({
        name: 'project-motion-authoring',
        order: 122,
        text: ({ agent }) => (this.isEditingAgent(agent) ? motionGuidance : ''),
      }),
    )
    this.lifecycle.addTeardown(
      this.prompt.context({
        name: 'video-editing',
        order: 120,
        text: ({ agent }) =>
          this.isEditingAgent(agent) ? VIDEO_EDITING_PROMPT : '',
      }),
    )
  }

  installPrecisionTools(
    precision: Pick<PrecisionToolOptions, 'runs' | 'analysis' | 'start'>,
    factory: typeof createPrecisionTools,
    instructions: string,
  ): void {
    if (this.precisionRuns) return
    this.precisionRuns = precision.runs
    this.lifecycle.addTeardown(
      this.prompt.context({
        name: 'precision-editing',
        order: 121,
        text: ({ agent }) => {
          if (
            !agent ||
            !this.isEditingAgent(agent) ||
            !precision.runs.isRunning(agent.id)
          )
            return ''
          return instructions
        },
      }),
    )
    const tools = factory({
      ...precision,
      onMediaStage: (context, stage) => this.recordMediaStage(context, stage),
      narrativeQuestions: this.questions,
      reviewPlan: (agent, context, plan, narrativeReview) =>
        this.planMode.review({
          agent,
          callId: context.callId,
          plan,
          title: '精剪方案',
          narrativeReview,
          signal: context.signal,
        }),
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
        this.tools.register(tool, {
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
