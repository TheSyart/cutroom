import type { SessionHandle as Agent } from '../session-handle'
import type {
  ToolRegistry,
  PreExecuteMiddleware,
  ToolResultObserver,
} from '../tools/registry'
import { projectOperation } from '../../editing/mcp-operation'
import { hasMediaWork } from '../../editing/media-process'
import { sceneMediaUses } from '../../editing/media-placements'
import { describeVideoToolActivity } from '../../editing/agent-activity'
import type { VideoProjectService } from '../../editing/project-store'
import {
  extractResultMediaAttachmentIds,
  hashToolArguments,
  recordToolOutcome,
  summarizeToolArguments,
} from '../../bridge/tool-outcomes'

export function installEditingActivity({
  tools,
  service,
  rootSessionId,
  isDraftRunning,
  emit,
}: {
  tools: ToolRegistry
  service: VideoProjectService
  rootSessionId: (agent: Agent) => string
  isDraftRunning: (sessionId: string) => boolean
  emit: (event: Record<string, unknown>) => void
}): () => void {
  const emitToolActivity = (
    call: { callId: string; name: string; arguments: unknown; agent?: Agent },
    phase: 'start' | 'done',
    isError?: boolean,
  ): void => {
    if (!call.agent || projectOperation.getStore()) return
    const desc = describeVideoToolActivity(call.name, call.arguments)
    if (!desc) return
    const sessionId = rootSessionId(call.agent)
    emit({
      event: 'video_agent_activity',
      session_id: sessionId,
      toolName: call.name,
      callId: call.callId,
      agentLabel: call.callId.startsWith('mcp-')
        ? 'MCP Agent'
        : 'Cutroom Agent',
      origin: call.callId.startsWith('mcp-') ? 'external_mcp' : 'in_app',
      actionLabel: desc.actionLabel,
      targetKind: desc.targetKind,
      visualEffect: desc.visualEffect,
      ...(desc.targetId ? { targetId: desc.targetId } : {}),
      ...(desc.time !== undefined ? { time: desc.time } : {}),
      phase,
      ...(desc.diffKind ? { diffKind: desc.diffKind } : {}),
      ...(isError !== undefined ? { isError } : {}),
      timestamp: Date.now(),
    })
  }
  const builtinInflight = new Map<
    string,
    {
      projectId: string | null
      revisionBefore: number | null
      argumentsHash: string
      argumentsSummary: string
      turnId: string
    }
  >()
  const onPreActivity: PreExecuteMiddleware = async (call) => {
    if (call.agent && hasMediaWork(call.name, call.arguments)) {
      const session = call.agent.session
      const current = await service.inspect(session.id)
      const operation = projectOperation.getStore()
      const turn =
        operation?.source === 'external_mcp'
          ? undefined
          : (operation?.turn ?? session.lastOf('turn/start')?.data.turn)
      const args = call.arguments as Record<string, unknown>
      const work =
        call.name === 'video_motion_finish'
          ? service.motion.latest(session.id)
          : undefined
      const requestedRun =
        typeof args.runId === 'string' ? args.runId : work?.runId
      const generationTool =
        call.name === 'video_generate_image' ||
        call.name === 'video_synthesize_speech' ||
        call.name === 'video_generate_sound'
      const inDraft =
        requestedRun !== undefined ||
        call.name === 'video_stage_edit' ||
        (generationTool && isDraftRunning(session.id))
      const draft = inDraft
        ? await service.editRunDraft({
            sessionId: session.id,
            runId: requestedRun,
          })
        : null
      const runId = requestedRun ?? draft?.runId
      const generation =
        typeof args.generation === 'number'
          ? args.generation
          : draft?.generation
      const motion = work?.id === args.workId && work?.scene ? [work.scene] : []
      if (Array.isArray(args.commands) || args.command) {
        for (const cmd of Array.isArray(args.commands)
          ? args.commands
          : [args.command])
          if (cmd?.type === 'upsertMotionScene' && cmd.scene)
            motion.push(cmd.scene)
      }
      const project = draft?.project ?? current.project
      const before = new Set(
        sceneMediaUses(
          project,
          (project.motionScenes ?? []).filter((s) =>
            motion.some((m) => m.id === s.id),
          ),
        ).map((u) => u.useId),
      )
      const pendingUses = sceneMediaUses(project, motion).filter(
        (u) => !before.has(u.useId),
      )
      session.append(
        'editing/media-progress',
        {
          phase: 'start',
          name: call.name,
          sessionId: session.id,
          projectId: current.project.projectId,
          callId: call.callId,
          ...(turn !== undefined && { turn }),
          target: inDraft ? 'draft' : 'live',
          revision: current.project.revision,
          ...(runId && { runId }),
          ...(generation !== undefined && { generation }),
          arguments: JSON.stringify(args),
          ...(operation?.retryOf && { retryOf: operation.retryOf }),
          ...(pendingUses.length && { pendingUses }),
        },
        { ignorable: true },
      )
    }
    if (
      call.agent &&
      !projectOperation.getStore() &&
      call.name.startsWith('video_') &&
      call.name !== 'video_handoff_read'
    ) {
      const snap = await service
        .inspect(call.agent.session.id)
        .catch(() => null)
      const turn = call.agent.session.lastOf('turn/start')?.data.turn ?? 0
      const info = {
        projectId: snap?.project.projectId ?? null,
        revisionBefore: snap?.project.revision ?? null,
        argumentsHash: hashToolArguments(call.name, call.arguments ?? {}),
        argumentsSummary: summarizeToolArguments(call.arguments ?? {}),
        turnId: `${call.agent.session.id}:${turn}`,
      }
      builtinInflight.set(call.callId, info)
      recordToolOutcome(call.agent.session, {
        operationId: call.callId,
        projectId: info.projectId,
        origin: 'builtin_agent',
        source: 'builtin_agent',
        turnId: info.turnId,
        toolName: call.name,
        argumentsHash: info.argumentsHash,
        argumentsSummary: info.argumentsSummary,
        status: 'started',
        mutated: false,
        revisionBefore: info.revisionBefore,
        revisionAfter: null,
        targets: [],
      })
    }
    emitToolActivity(call, 'start')
    return undefined
  }
  const onPostActivity: ToolResultObserver = (call, result) => {
    emitToolActivity(call, 'done', result.isError)
    const started = builtinInflight.get(call.callId)
    if (!started || !call.agent || projectOperation.getStore()) return
    builtinInflight.delete(call.callId)
    const session = call.agent.session
    void service
      .inspect(session.id)
      .catch(() => null)
      .then((snap) => {
        const revAfter = snap?.project.revision ?? started.revisionBefore
        const mutated =
          started.revisionBefore !== null &&
          revAfter !== null &&
          revAfter > started.revisionBefore
        const mediaAttachmentIds = extractResultMediaAttachmentIds(result)
        try {
          recordToolOutcome(session, {
            operationId: call.callId,
            projectId: snap?.project.projectId ?? started.projectId,
            origin: 'builtin_agent',
            source: 'builtin_agent',
            turnId: started.turnId,
            toolName: call.name,
            argumentsHash: started.argumentsHash,
            argumentsSummary: started.argumentsSummary,
            status: result.isError
              ? 'failed'
              : mutated
                ? 'applied'
                : 'succeeded',
            mutated,
            revisionBefore: started.revisionBefore,
            revisionAfter: revAfter,
            targets: [],
            ...(mediaAttachmentIds.length > 0 ? { mediaAttachmentIds } : {}),
          })
        } catch {
          // Session log may already be closed.
        }
      })
  }
  tools.preExecute.push(onPreActivity)
  tools.observers.push(onPostActivity)
  return () => {
    const preIdx = tools.preExecute.indexOf(onPreActivity)
    if (preIdx >= 0) tools.preExecute.splice(preIdx, 1)
    const obsIdx = tools.observers.indexOf(onPostActivity)
    if (obsIdx >= 0) tools.observers.splice(obsIdx, 1)
  }
}
