import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import { coverBriefSchema, coverRetrySchema } from './cover-brief'
import type {
  CoverGenerationContext,
  CoverSet,
  ProjectCoverService,
} from './cover-service'
import type { VideoProjectToolDeps } from './project-tool-types'

interface BackgroundCoverJob {
  jobId: string
  projectId: string
  action: 'generate' | 'retry' | 'expand'
  setId: string | null
  status: 'running' | 'succeeded' | 'failed'
  reservedVariantIds: string[]
  error: string | null
  startedAt: number
  finishedAt: number | null
}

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
  const jobs = new Map<string, BackgroundCoverJob>()

  return defineTool({
    name: 'video_cover',
    category: 'editing',
    description:
      'Manage project cover versions. Load video-cover first. generate takes brief (exact title, optional subtitle/brand, subject, style, role-tagged references and ratios). get lists versions; status returns a compact summary with resolved file paths and background job state. retry takes setId, optional ratios/instruction and baseVariantId. expand takes setId, ratios, and optional baseVariantId/instruction (pass background: true for multi-ratio sets to avoid long HTTP waits, then poll action: "status"). setMain or export require an explicit user request.',
    timeoutMs: 32 * 60_000,
    isConcurrencySafe: () => false,
    input: z
      .object({
        action: z.enum([
          'get',
          'status',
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
        background: z.boolean().optional(),
        jobId: z.string().uuid().optional(),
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
      if (args.action === 'status') {
        const state = await covers.get(binding)
        const assetPathById = new Map<string, string>()
        for (const asset of snapshot.project.assets) {
          if (asset.id && asset.path) assetPathById.set(asset.id, asset.path)
        }
        const matchedJob = args.jobId ? (jobs.get(args.jobId) ?? null) : null
        const targetSetId = args.setId ?? matchedJob?.setId ?? null
        const filteredSets = targetSetId
          ? state.sets.filter((s) => s.id === targetSetId)
          : state.sets
        return JSON.stringify({
          projectId: binding.projectId,
          mainAssetId: state.mainAssetId ?? null,
          ...(matchedJob ? { job: matchedJob } : {}),
          sets: filteredSets.map((s) => ({
            id: s.id,
            title: s.brief?.title ?? '',
            createdAt: s.createdAt,
            variants: s.variants.map((v) => ({
              id: v.id,
              ratio: v.ratio,
              version: v.version,
              status: v.status,
              assetId: v.assetId ?? null,
              filePath: v.assetId
                ? (assetPathById.get(v.assetId) ?? null)
                : null,
              error: v.error ?? null,
            })),
          })),
        })
      }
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
      if (args.action === 'cleanupDrafts') {
        const res = await covers.cleanupDrafts({
          ...binding,
          ...(args.setId ? { setId: args.setId } : {}),
        })
        return JSON.stringify(res)
      }

      const runBackground = args.background === true
      const detachedController = runBackground ? new AbortController() : null
      const effectiveSignal = detachedController
        ? detachedController.signal
        : ctx.signal
      const approved = new Set<string>()
      let reserved: readonly string[] = []
      let resolveReserved: ((ids: readonly string[]) => void) | null = null
      const reservedPromise = runBackground
        ? new Promise<readonly string[]>((resolve) => {
            resolveReserved = resolve
          })
        : null

      const context: CoverGenerationContext = {
        signal: effectiveSignal,
        chatCall: { sessionId, callId: ctx.callId },
        onReserved: (ids) => {
          reserved = ids
          resolveReserved?.(ids)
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

      const startWork = (): Promise<CoverSet> => {
        if (args.action === 'expand') {
          if (!args.ratios?.length)
            throw new ToolError(
              '请指定要扩展的目标画幅比例（ratios）。',
              'cover_retry_empty',
            )
          return covers.expand(
            {
              ...selection,
              baseVariantId: args.baseVariantId,
              ratios: args.ratios,
              instruction: args.instruction,
            },
            context,
          )
        }
        if (args.action === 'retry') {
          return covers.retry(
            {
              ...selection,
              baseVariantId: args.baseVariantId,
              ratios: args.ratios,
              instruction: args.instruction,
            },
            context,
          )
        }
        if (!args.brief)
          throw new ToolError(
            '请填写封面标题、创作要求和参考角色。',
            'cover_brief_required',
          )
        return covers.generate({ ...binding, ...args.brief }, context)
      }

      if (!runBackground) {
        return coverResult(await startWork(), binding.projectId, reserved)
      }

      const jobId = randomUUID()
      const job: BackgroundCoverJob = {
        jobId,
        projectId: binding.projectId,
        action: args.action,
        setId: args.setId ?? null,
        status: 'running',
        reservedVariantIds: [],
        error: null,
        startedAt: Date.now(),
        finishedAt: null,
      }
      jobs.set(jobId, job)

      const workPromise = startWork()
      const settledEarly = workPromise.then(
        (set) => {
          job.setId = set.id
          job.status = 'succeeded'
          job.finishedAt = Date.now()
          if (reserved.length) job.reservedVariantIds = [...reserved]
          return { kind: 'done' as const, set }
        },
        (err) => {
          job.status = 'failed'
          job.error = err instanceof Error ? err.message : String(err)
          job.finishedAt = Date.now()
          return { kind: 'error' as const, err }
        },
      )

      const first = await Promise.race([
        reservedPromise!.then((ids) => ({ kind: 'reserved' as const, ids })),
        settledEarly,
      ])

      if (first.kind === 'error') {
        throw first.err
      }
      if (first.kind === 'reserved') {
        job.reservedVariantIds = [...first.ids]
      } else if (first.kind === 'done') {
        job.setId = first.set.id
      }

      return JSON.stringify({
        background: true,
        jobId,
        projectId: binding.projectId,
        setId: job.setId,
        status: job.status,
        reservedVariantIds: job.reservedVariantIds,
        hint: '任务已在后台运行；请调用 video_cover({ action: "status", jobId, setId }) 查询各画幅状态与本地文件路径。',
      })
    },
  })
}
