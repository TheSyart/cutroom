import { generateResource, libraryGenerationFields } from './resource-tools'
import { randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { VideoProjectToolDeps } from './project-tool-types'
import {
  generationLocationSchema,
  generationScopeFields,
  requestedGenerationScope,
  validateGenerationLocation,
} from './generation-location'
import { timelineLayout } from './timeline-layout'

export function createGenerateSoundTool(
  deps: VideoProjectToolDeps,
  generator: NonNullable<VideoProjectToolDeps['soundGenerator']>,
  importAssets: NonNullable<VideoProjectToolDeps['service']['importAssets']>,
) {
  return defineTool({
    name: 'video_generate_sound',
    category: 'editing',
    description:
      'Generate a non-verbal sound effect using Volcengine Seed Audio 1.5. Describe the action and desired duration in prompt and supply a user-facing displayName. The WAV is registered under AI-generated project assets. Place the returned assetId with addClip and set its soundEffect role and action via the editing tools, within its subtitle group. In a precision draft, supply runId and generation and place via video_stage_edit.',
    input: z
      .object({
        prompt: z.string().trim().min(1).max(2400),
        displayName: z.string().trim().min(1).max(160),
        location: generationLocationSchema.optional(),
        ...generationScopeFields,
        ...libraryGenerationFields,
      })
      .strict(),
    timeoutMs: 450_000,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      if (deps.resourceLibrary && deps.resourceCandidates) {
        return JSON.stringify(
          await generateResource(deps, context, {
            ...args,
            kind: 'audio',
            name: args.displayName,
          }),
        )
      }
      const agent = context.agent
      if (!agent)
        throw new ToolError('生成音效需要当前剪辑工程。', 'agent_required')
      const sessionId = agent.session.id
      const current = await deps.service.inspect(sessionId)
      const expected = requestedGenerationScope(args)
      const target = await deps.generationDraft?.(agent, expected)
      if (expected && !target)
        throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
      validateGenerationLocation(
        target?.project ?? current.project,
        args.location,
      )
      const provider = 'volcengine_seed_audio'
      const project = {
        projectPath: current.projectPath,
        projectId: current.project.projectId,
      }
      const allowed = await deps.approval.request({
        agent,
        callId: context.callId,
        toolName: 'video_generate_sound',
        risk: 'disclosure',
        signal: context.signal,
        projectMedia: { ...project, recipient: provider },
        reason:
          '将音效描述发送至火山方舟 Seed Audio 1.5，生成「' +
          args.displayName +
          '」。',
      })
      if (allowed !== 'allowed-once')
        throw new ToolError('用户取消了音效生成。', 'approval_rejected')
      context.signal.throwIfAborted()
      deps.onMediaStage?.(context, 'generating')
      const file = await generator.testSynthesize(
        { provider, text: args.prompt },
        context.signal,
      )
      if (!file.ok || !file.savedPath)
        throw new ToolError(file.message, 'sound_generation_failed')
      const path = file.savedPath
      try {
        if (!file.duration)
          throw new ToolError('音效缺少 WAV 时长。', 'invalid_generated_audio')
        const id = randomUUID()
        const sound = {
          id,
          ...project,
          displayName: args.displayName,
          duration: file.duration,
          origin: {
            kind: 'generated' as const,
            provider,
            operation: 'generateSound',
            model: file.model,
            taskId: file.generationId,
            receiptId: file.requestId,
          },
        }
        context.signal.throwIfAborted()
        deps.onMediaStage?.(context, 'registering')
        const write = (revision?: number) =>
          importAssets({
            sessionId,
            source: 'agent-edit',
            signal: context.signal,
            expectedRevision: revision ?? current.project.revision,
            sourcePaths: [path],
            generatedSound: sound,
          })
        const saved = await (deps.commitGeneratedAsset?.(
          sessionId,
          target ?? undefined,
          write,
        ) ?? write())
        const asset = saved.project.assets.find((item) => item.id === id)!
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: saved.project.revision,
          totalDuration: timelineLayout(saved.project).totalDuration,
        })
        return JSON.stringify({
          assetId: id,
          projectId: project.projectId,
          revision: saved.project.revision,
          displayName: asset.displayName,
          duration: asset.duration,
          origin: asset.origin,
          ...(args.location && { location: args.location }),
          ...(target && { runId: target.runId, generation: target.generation }),
        })
      } finally {
        await rm(path, { force: true }).catch(() => {})
      }
    },
  })
}
