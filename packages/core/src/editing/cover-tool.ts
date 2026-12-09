import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import { coverBriefSchema, coverRetrySchema } from './cover-brief'
import type {
  CoverGenerationContext,
  CoverSet,
  ProjectCoverService,
} from './cover-service'
import type { VideoProjectToolDeps } from './project-tool-types'

function coverResult(
  set: CoverSet,
  projectId: string,
  reserved: readonly string[],
) {
  const variants = set.variants.filter((item) => reserved.includes(item.id))
  return {
    content: JSON.stringify({
      viewLink: `[查看封面](#ve-cover-${set.id})`,
      ...set,
    }),
    meta: {
      projectId,
      coverSetId: set.id,
      generatedAssetIds: variants.flatMap((v) =>
        v.assetId ? [v.assetId] : [],
      ),
      failedRatios: variants
        .filter((v) => v.status === 'failed')
        .map((v) => v.ratio),
    },
  }
}

export function createCoverTool(
  deps: VideoProjectToolDeps,
  covers: ProjectCoverService,
) {
  return defineTool({
    name: 'video_cover',
    category: 'editing',
    description:
      'Manage project cover versions. Load video-cover first. generate takes brief (exact title, optional subtitle/brand, subject, style, role-tagged references and ratios). get lists versions. retry takes setId, optional ratios/instruction and baseVariantId for regenerating existing ratios. expand takes setId, ratios (new ratios to add inside the SAME set while preserving history), and optional baseVariantId/instruction. setMain or export require an explicit user request. Single export takes variantId, set export omits it.',
    timeoutMs: 32 * 60_000,
    isConcurrencySafe: () => false,
    input: z
      .object({
        action: z.enum([
          'get',
          'generate',
          'retry',
          'expand',
          'setMain',
          'export',
          'cleanupDrafts',
        ]),
        brief: coverBriefSchema.optional(),
        setId: z.string().uuid().optional(),
        variantId: z.string().uuid().optional(),
        variantIds: z.array(z.string().uuid()).min(1).max(5).optional(),
        baseVariantId: coverRetrySchema.shape.baseVariantId,
        ratios: coverRetrySchema.shape.ratios,
        instruction: coverRetrySchema.shape.instruction,
      })
      .strict(),
    execute: async (args, ctx) => {
      const agent = ctx.agent
      if (!agent)
        throw new ToolError('封面工具需要当前剪辑工程。', 'agent_required')
      const sessionId = agent.session.id
      const snapshot = await deps.service.inspect(sessionId)
      const binding = { sessionId, projectId: snapshot.project.projectId }
      if (args.action === 'get')
        return JSON.stringify(await covers.get(binding))
      if (args.action !== 'generate' && !args.setId)
        throw new ToolError('请选择工程封面组。', 'cover_set_missing')
      const selection = { ...binding, setId: args.setId! }
      if (args.action === 'setMain') {
        if (!args.variantId)
          throw new ToolError(
            '请选择用于项目缩略图的具体版本。',
            'cover_variant_missing',
          )
        return JSON.stringify(
          await covers.setMain({ ...selection, variantId: args.variantId }),
        )
      }
      if (args.action === 'export')
        return JSON.stringify(
          await covers.export({
            ...selection,
            variantId: args.variantId,
            variantIds: args.variantIds,
          }),
        )
      const approved = new Set<string>()
      let reserved: readonly string[] = []
      const context: CoverGenerationContext = {
        signal: ctx.signal,
        chatCall: { sessionId, callId: ctx.callId },
        onReserved: (ids) => {
          reserved = ids
        },
        mutationSource: 'agent-edit',
        currentProvider: deps.imageGenerator?.currentProvider(agent),
        authorizeProvider: async (provider) => {
          if (approved.has(provider)) return
          const label =
            provider === 'gpt_subscription'
              ? 'GPT 订阅'
              : provider === 'grok_subscription'
                ? 'Grok 订阅'
                : 'Gemini 订阅'
          const outcome = await deps.approval.request({
            agent,
            callId: ctx.callId,
            toolName: 'video_cover',
            risk: 'disclosure',
            signal: ctx.signal,
            projectMedia: {
              projectId: binding.projectId,
              projectPath: snapshot.projectPath,
              recipient: provider,
            },
            reason: `使用 ${label} 为指定画幅独立出图，会发送本组提示词及所选或取自工程的参考画面。`,
          })
          if (outcome !== 'allowed-once')
            throw new ToolError(
              '用户未授权使用该订阅制作工程封面。',
              'approval_rejected',
            )
          approved.add(provider)
        },
      }
      if (args.action === 'cleanupDrafts') {
        const res = await covers.cleanupDrafts({
          ...binding,
          ...(args.setId ? { setId: args.setId } : {}),
        })
        return JSON.stringify(res)
      }
      if (args.action === 'expand') {
        if (!args.ratios?.length)
          throw new ToolError(
            '请指定要扩展的目标画幅比例（ratios）。',
            'cover_retry_empty',
          )
        return coverResult(
          await covers.expand(
            {
              ...selection,
              baseVariantId: args.baseVariantId,
              ratios: args.ratios,
              instruction: args.instruction,
            },
            context,
          ),
          binding.projectId,
          reserved,
        )
      }
      if (args.action === 'retry')
        return coverResult(
          await covers.retry(
            {
              ...selection,
              baseVariantId: args.baseVariantId,
              ratios: args.ratios,
              instruction: args.instruction,
            },
            context,
          ),
          binding.projectId,
          reserved,
        )
      if (!args.brief)
        throw new ToolError(
          '请填写封面标题、创作要求和参考角色。',
          'cover_brief_required',
        )
      return coverResult(
        await covers.generate({ ...binding, ...args.brief }, context),
        binding.projectId,
        reserved,
      )
    },
  })
}
