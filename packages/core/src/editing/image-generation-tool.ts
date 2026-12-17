import { z } from 'zod'
import { generateResource, libraryGenerationFields } from './resource-tools'
import {
  generationLocationSchema,
  generationScopeFields,
  requestedGenerationScope,
  validateGenerationLocation,
} from './generation-location'
import { imageGenerationInputSchema } from '../media/image-gen/service'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { ContentBlock } from '../types/messages'
import type {
  VideoProjectToolDeps,
  EditingImageGenerator,
} from './project-tool-types'

export function createGenerateImageTool(
  deps: VideoProjectToolDeps,
  generator: EditingImageGenerator,
) {
  return defineTool({
    name: 'video_generate_image',
    category: 'editing',
    description:
      'For project covers use video_cover. Generate an illustration, sticker or B-roll still from a prompt and optional project reference assets. Video reference times are in source seconds. The image follows the project canvas by default and is imported into the project. Use its returned assetId on the timeline or as a motion scene asset. For an approved precision draft provide its runId and generation. location may name a scene or a motion scene and object.',
    input: imageGenerationInputSchema.extend({
      name: z.string().trim().min(1).max(512).optional(),
      ...libraryGenerationFields,
      location: generationLocationSchema.optional(),
      ...generationScopeFields,
    }),
    timeoutMs: 360000,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const agent = context.agent
      if (!agent)
        throw new ToolError('生图工具需要当前剪辑工程。', 'agent_required')
      if (deps.resourceLibrary && deps.resourceCandidates) {
        const {
          name,
          prompt,
          purpose,
          usage,
          libraryQuery,
          rejected,
          candidateKey,
          candidateOnly,
          runId,
          generation,
          location,
          retryOf,
          ...image
        } = args
        const content: ContentBlock[] = []
        const recipient = deps.visionRecipient(agent)
        const result = await generateResource(
          deps,
          context,
          {
            kind: 'image',
            name: name ?? prompt.slice(0, 80),
            prompt,
            purpose,
            usage,
            libraryQuery,
            rejected,
            candidateKey,
            candidateOnly,
            runId,
            generation,
            location,
            retryOf,
            image,
          },
          (thumb) => {
            if (!recipient) return
            const stored = deps.attachments.save({
              raw: thumb.bytes,
              name: 'generated-thumbnail.png',
              mime: thumb.mime,
            })
            content.push({
              type: 'image',
              recipientScope: recipient.scope,
              attachment: {
                attachmentId: stored.id,
                mediaType: stored.mime,
                bytes: stored.size,
                width: thumb.width,
                height: thumb.height,
              },
            })
          },
        )
        content.unshift({ type: 'text', text: JSON.stringify(result) })
        return {
          content,
          meta: {
            ...('projectId' in result && { projectId: result.projectId }),
            generatedAssetIds:
              'assetId' in result && result.assetId ? [result.assetId] : [],
          },
        }
      }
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
      const {
        location,
        name: _name,
        purpose: _purpose,
        usage: _usage,
        libraryQuery: _query,
        rejected: _rejected,
        candidateOnly: _only,
        candidateKey: _key,
        runId: _run,
        generation: _generation,
        retryOf: _retry,
        ...imageArgs
      } = args
      const expectedProject = {
        projectId: current.project.projectId,
        projectPath: current.projectPath,
      }
      const recipient = deps.visionRecipient(agent)
      const result = await generator.service.generate(
        { ...imageArgs, sessionId },
        {
          signal: context.signal,
          register: (write) => {
            deps.onMediaStage?.(context, 'registering')
            return (
              deps.commitGeneratedAsset?.(
                sessionId,
                target ?? undefined,
                write,
              ) ?? write()
            )
          },
          expectedProject,
          chatCall: { sessionId, callId: context.callId },
          currentProvider: generator.currentProvider(agent),
          authorizeProvider: async (provider) => {
            const label =
              provider === 'gpt_subscription'
                ? 'GPT 订阅'
                : provider === 'grok_subscription'
                  ? 'Grok 订阅'
                  : 'Gemini 订阅'
            const outcome = await deps.approval.request({
              agent,
              callId: context.callId,
              toolName: 'video_generate_image',
              risk: 'disclosure',
              signal: context.signal,
              projectMedia: {
                ...expectedProject,
                recipient: JSON.stringify([provider, recipient?.scope ?? null]),
              },
              reason: `将提示词和 ${args.referenceImages?.length ?? 0} 张工程参考图发送至 ${label}，把图片加入工程${recipient ? '，并将缩略图交给 ' + recipient.label + ' 预览' : ''}。`,
            })
            if (outcome !== 'allowed-once')
              throw new ToolError(
                '用户未授权使用该订阅生图。',
                'approval_rejected',
              )
            context.signal.throwIfAborted()
            deps.onMediaStage?.(context, 'generating')
          },
        },
      )
      const content: ContentBlock[] = [
        {
          type: 'text',
          text: JSON.stringify({
            assetId: result.assetId,
            projectId: current.project.projectId,
            revision: result.revision,
            ...(location && { location }),
            ...(target && {
              runId: target.runId,
              generation: target.generation,
            }),
            provider: result.provider,
            width: result.width,
            height: result.height,
            revisedPrompt: result.revisedPrompt,
          }),
        },
      ]
      if (recipient) {
        const thumb = result.thumbnail
        const stored = deps.attachments.save({
          raw: Buffer.from(thumb.bytes),
          name: 'generated-thumbnail.png',
          mime: thumb.mime,
        })
        content.push({
          type: 'image',
          recipientScope: recipient.scope,
          attachment: {
            attachmentId: stored.id,
            mediaType: stored.mime,
            bytes: stored.size,
            width: thumb.width,
            height: thumb.height,
          },
        })
      }
      return {
        content,
        meta: {
          projectId: expectedProject.projectId,
          generatedAssetIds: result.assetId ? [result.assetId] : [],
        },
      }
    },
  })
}
