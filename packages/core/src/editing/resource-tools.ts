import { caseNote } from './reuse/case-note'
import { withReuse } from './reuse/router'
import { acceptProof, candidateVersion, ownerId } from './reuse/jobs'
import { childCheck, selfCheck, submitChildCheck } from './review/asset-check'
import {
  saveOriginalProof,
  readOriginalProof,
  type OriginalProof,
} from '../media/resource-proof'
import { assetHash } from './review/object-registry'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { referenceImageMediaType } from '../attachments/image-dimensions'
import { findExecutable } from './analysis/paths'
import {
  defineTool,
  ToolError,
  type ToolRunContext,
  type ToolDefinition,
} from '../harness/tools/definition'
import { imageGenerationInputSchema } from '../media/image-gen/service'
import { estimateSeedAudioCost } from '../media-gen/seed-audio-service'
import type { CandidateOutput } from '../media/resource-candidates'
import type { GeneratedResource } from '../media/resource-library'
import {
  generationLocationSchema,
  libraryAssetInUse,
  generationScopeFields,
  requestedGenerationScope,
  validateGenerationLocation,
} from './generation-location'
import type { VideoProjectToolDeps } from './project-tool-types'
import { timelineLayout } from './timeline-layout'

import {
  logoInfo,
  resourceReview,
  reviewStatus,
} from '../media/resource-review'
import { portableDigest } from './project-layout'
const execFileAsync = promisify(execFile)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const label = z.string().trim().min(1).max(512)
const mediaKind = z.enum(['audio', 'image', 'video', 'voice'])
const generatableMediaKind = z.enum(['audio', 'image', 'video'])
const expectedRevision = z.number().int().nonnegative().optional()
const placementsPerPage = 25
const labels = { name: label.optional(), purpose: label.optional() }
export const libraryGenerationFields = {
  libraryQuery: label
    .optional()
    .describe('Short library search terms that describe the needed asset.'),
  rejected: z
    .array(z.object({ resourceId: digest, reason: label }).strict())
    .max(100)
    .optional(),
  candidateOnly: z
    .boolean()
    .optional()
    .describe(
      'Keep an alternative pending the choice without adding it to the project or library.',
    ),
  candidateKey: label
    .optional()
    .describe('Stable variant identifier when comparing multiple candidates.'),
  purpose: label.optional().describe('General reusable purpose for the card.'),
  usage: label.optional().describe('How this project uses the asset.'),
}
const generateSchema = z
  .object({
    kind: generatableMediaKind,
    name: label,
    prompt: z.string().trim().min(1).max(16000),
    ...libraryGenerationFields,
    location: generationLocationSchema.optional(),
    ...generationScopeFields,
    image: imageGenerationInputSchema.omit({ prompt: true }).optional(),
    audio: z
      .object({
        estimatedDurationSec: z
          .number()
          .finite()
          .positive()
          .max(360)
          .optional(),
        sampleRate: z.union([z.literal(24000), z.literal(48000)]).optional(),
        speechRate: z.number().finite().min(-50).max(100).optional(),
        loudnessRate: z.number().finite().min(-50).max(100).optional(),
        pitchRate: z.number().finite().min(-50).max(100).optional(),
      })
      .strict()
      .optional(),
    videoProvider: z.enum(['aliyun_wan', 'volcengine_seedance']).optional(),
  })
  .strict()
const card = ({
  id,
  name,
  purpose,
  kind,
  listed,
  sources,
  voiceProfile,
  review,
}: GeneratedResource) => ({
  resourceId: id,
  reviewStatus: reviewStatus(review),
  name,
  purpose,
  kind,
  listed,
  ...(sources[0]?.provider ? { provider: sources[0].provider } : {}),
  ...(sources[0]?.model ? { model: sources[0].model } : {}),
  ...(voiceProfile ? { voiceProfile } : {}),
})
function agentOf(context: ToolRunContext) {
  if (!context.agent)
    throw new ToolError('需要当前剪辑工程。', 'agent_required')
  return context.agent
}
export async function reviewOriginalPath(
  deps: Pick<VideoProjectToolDeps, 'resourceLibrary' | 'resourceCandidates'>,
  projectId: string,
  archive: { candidateId?: string; resourceId?: string },
) {
  if (archive.candidateId && deps.resourceCandidates)
    return deps.resourceCandidates.originalPath(projectId, archive.candidateId)
  if (archive.resourceId && deps.resourceLibrary)
    return deps.resourceLibrary.originalPath(archive.resourceId)
  throw new ToolError('原件不可用。', 'resource_original_unavailable')
}
async function use(
  deps: VideoProjectToolDeps,
  context: ToolRunContext,
  input: {
    resourceId?: string
    candidateId?: string
    runId?: string
    generation?: number
    expectedRevision?: number
  },
  prepared?: {
    current: Awaited<ReturnType<VideoProjectToolDeps['service']['inspect']>>
    target: Awaited<
      ReturnType<NonNullable<VideoProjectToolDeps['generationDraft']>>
    >
  },
) {
  const agent = agentOf(context),
    sessionId = agent.session.id
  const current = prepared?.current ?? (await deps.service.inspect(sessionId))
  const expected = requestedGenerationScope(input)
  const target = prepared
    ? prepared.target
    : await deps.generationDraft?.(agent, expected)
  if (expected && !target)
    throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
  if (
    input.expectedRevision !== undefined &&
    input.expectedRevision !== current.project.revision
  )
    throw new ToolError('工程版本已变化，请重新读取。', 'revision_conflict')
  if (Boolean(input.resourceId) === Boolean(input.candidateId))
    throw new ToolError('请选择一个资源或一个候选。', 'invalid_resource')
  const add = deps.service.addLibraryAsset
  if (!add)
    throw new ToolError(
      '当前工程无法加入资源。',
      'resource_library_unavailable',
    )
  let resourceId = input.resourceId
  const write = async (revision?: number) => {
    context.signal.throwIfAborted()
    if (!resourceId) {
      if (
        (await deps.service.inspect(sessionId)).project.revision !==
        (revision ?? current.project.revision)
      )
        throw new ToolError(
          '工程版本已变化，生成候选已保留。',
          'revision_conflict',
        )
      resourceId = (
        await deps.resourceCandidates!.collect(
          current.project.projectId,
          input.candidateId!,
        )
      ).id
    }
    const entry = deps.resourceLibrary!.get(resourceId)
    const status = reviewStatus(entry.review)
    if (
      status === 'passed' &&
      !entry.sources.some((x) => x.projectId === current.project.projectId)
    ) {
      const path = await deps.resourceLibrary!.originalPath(entry.id)
      if (!(await readOriginalProof(path, entry.id).catch(() => undefined)))
        throw new ToolError(
          '原件双审凭据缺失或已变化，请重新复核。',
          'resource_review_required',
        )
    }
    if (
      status === 'rejected' ||
      (status !== 'passed' &&
        entry.kind !== 'voice' &&
        !entry.sources.some((x) => x.projectId === current.project.projectId))
    )
      throw new ToolError(
        '跨工程复用前请用 video_resource_collect 提交该原件的复核结果。',
        'resource_review_required',
      )
    return add.call(deps.service, {
      sessionId,
      resourceId,
      expectedRevision: revision ?? current.project.revision,
      ...(input.candidateId && {
        generation: await deps.resourceCandidates!.imageMetadata(
          current.project.projectId,
          input.candidateId,
        ),
      }),
      source: 'agent-edit',
    })
  }
  const saved = await (deps.commitGeneratedAsset?.(
    sessionId,
    target ?? undefined,
    write,
  ) ?? write())
  const asset = saved.project.assets.find(
    (item) => item.libraryResourceId === resourceId,
  )!
  deps.emit({
    event: 'video_project_changed',
    session_id: sessionId,
    revision: saved.project.revision,
    totalDuration: timelineLayout(saved.project).totalDuration,
  })
  return {
    resourceId,
    assetId: asset.id,
    reviewStatus: reviewStatus(deps.resourceLibrary!.get(resourceId!).review),
    displayName: asset.displayName,
    kind: asset.kind,
    duration: asset.duration,
    width: asset.width,
    height: asset.height,
    projectId: saved.project.projectId,
    revision: saved.project.revision,
    ...(target && { runId: target.runId, generation: target.generation }),
  }
}

export async function generateResource(
  deps: VideoProjectToolDeps,
  context: ToolRunContext,
  args: z.infer<typeof generateSchema>,
  imagePreview?: (thumbnail: {
    mime: 'image/png'
    bytes: Buffer
    width: number
    height: number
  }) => void,
) {
  const agent = agentOf(context),
    sessionId = agent.session.id
  const current = await deps.service.inspect(sessionId)
  const expected = requestedGenerationScope(args)
  const target = await deps.generationDraft?.(agent, expected)
  if (expected && !target)
    throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
  const project = target?.project ?? current.project
  validateGenerationLocation(project, args.location)
  const scope = target
    ? { runId: target.runId, generation: target.generation }
    : {}
  await deps.resourceScan?.ensure()
  const query = args.libraryQuery ?? args.name
  const rejected = new Set(args.rejected?.map((x) => x.resourceId))
  const matches = deps
    .resourceLibrary!.search({ kind: args.kind, query })
    .filter(
      (x) =>
        !rejected.has(x.id) &&
        reviewStatus(x.review) !== 'rejected' &&
        reviewStatus(x.review) !== 'project_only',
    )
    .slice(0, 100)
  if (matches.length) {
    const exact = matches.filter(
      (x) => x.name === args.name || x.name === query,
    )
    if (exact.length === 1 && reviewStatus(exact[0]!.review) === 'passed') {
      const resourceId = exact[0]!.id
      if (args.candidateOnly) return { status: 'existing', ...card(exact[0]!) }
      return {
        reused: true,
        ...(await use(deps, context, { ...scope, resourceId })),
      }
    }
    return {
      status: 'review_matches',
      matches: matches.slice(0, 100).map(card),
      instruction:
        '待审原件请先调用 video_resource_collect 提交复核结果，复核通过后调用 video_resource_use。均不合适时，针对每个候选填写 rejected 后继续生成。',
    }
  }
  const sceneId = args.location?.sceneId
  const scene = project.structure?.chapters
    .flatMap((chapter) => chapter.scenes)
    .find((item) => item.id === sceneId)
  async function authorize(provider: string, customReason?: string) {
    const answer = await deps.approval.request({
      agent,
      callId: context.callId,
      toolName: context.name,
      risk: 'disclosure',
      signal: context.signal,
      projectMedia: {
        projectId: project.projectId,
        projectPath: current.projectPath,
        recipient: provider,
      },
      reason:
        customReason ??
        '向 ' +
          provider +
          ' 发送「' +
          args.name +
          '」的生成描述' +
          (args.image?.referenceImages?.length ? '及所选参考图' : '') +
          '。',
    })
    if (answer !== 'allowed-once')
      throw new ToolError('未获本次生成授权。', 'approval_rejected')
    context.signal.throwIfAborted()
  }
  const prepared = await deps.resourceCandidates!.generate(
    {
      kind: args.kind,
      name: args.name,
      purpose: args.purpose ?? args.name,
      source: {
        projectId: project.projectId,
        projectName: project.name,
        assetId: 'pending',
        sceneId,
        sceneName:
          scene?.title ??
          project.motionScenes?.find((x) => x.id === sceneId)?.name,
        usage: args.usage ?? args.name,
        prompt: args.prompt,
      },
    },
    JSON.stringify([
      args.candidateKey ?? '',
      args.image ?? {},
      args.audio ?? {},
      args.videoProvider ?? '',
      args.kind === 'image'
        ? (args.image?.aspectRatio ??
          project.canvas.aspectRatio ?? [
            project.canvas.width,
            project.canvas.height,
          ])
        : null,
    ]),
    async (previous, onSubmitted) => {
      if (args.kind === 'audio') {
        if (
          deps.seedAudio &&
          (deps.seedAudio.isReady() || !deps.soundGenerator)
        ) {
          const costEstimate = estimateSeedAudioCost({
            mode: 'text_to_audio',
            durationSeconds: args.audio?.estimatedDurationSec ?? 5,
          })
          const reason = costEstimate.highCost
            ? `【Seed Audio 1.5 高价能力确认】${costEstimate.summary}。将生成「${args.name}」并归档至全局资源库。`
            : `将描述发送至火山方舟 Seed Audio 1.5（${costEstimate.summary}），生成「${args.name}」。`
          await authorize('volcengine_seed_audio', reason)
          deps.onMediaStage?.(context, 'generating')
          const outcome = await deps.seedAudio.generate(
            {
              mode: 'text_to_audio',
              prompt: args.prompt,
              estimatedDurationSec: args.audio?.estimatedDurationSec,
              sampleRate: args.audio?.sampleRate,
              speechRate: args.audio?.speechRate,
              loudnessRate: args.audio?.loudnessRate,
              pitchRate: args.audio?.pitchRate,
            },
            context.signal,
          )
          const first = outcome.tracks[0]
          if (!outcome.ok || !first?.savedPath || !first.duration)
            throw new ToolError(outcome.message, 'sound_generation_failed')
          return {
            cleanup: () => rm(first.savedPath!, { force: true }),
            bytes: await readFile(first.savedPath),
            extension: '.wav',
            provider: outcome.provider,
            model: outcome.model,
            receiptId: outcome.requestId ?? outcome.generationId,
          }
        }
        if (!deps.soundGenerator)
          throw new ToolError(
            '未配置音效生成器。',
            'sound_generation_unavailable',
          )
        await authorize('volcengine_seed_audio')
        deps.onMediaStage?.(context, 'generating')
        const result = await deps.soundGenerator.testSynthesize(
          { provider: 'volcengine_seed_audio', text: args.prompt },
          context.signal,
        )
        if (!result.ok || !result.savedPath || !result.duration)
          throw new ToolError(result.message, 'sound_generation_failed')
        return {
          cleanup: () => rm(result.savedPath!, { force: true }),
          bytes: await readFile(result.savedPath),
          extension: '.wav',
          provider: result.provider,
          model: result.model,
          receiptId: result.requestId ?? result.generationId,
        }
      }
      if (args.kind === 'image') {
        const generator = deps.imageGenerator
        if (!generator)
          throw new ToolError(
            '未配置生图订阅。',
            'image_generation_unavailable',
          )
        let raw: CandidateOutput | undefined
        const result = await generator.service.generate(
          { ...args.image, prompt: args.prompt, sessionId },
          {
            signal: context.signal,
            currentProvider: generator.currentProvider(agent),
            chatCall: { sessionId, callId: context.callId },
            expectedProject: {
              projectPath: current.projectPath,
              projectId: project.projectId,
            },
            authorizeProvider: async (provider) => {
              await authorize(provider)
              deps.onMediaStage?.(context, 'generating')
            },
            candidateOriginal: (bytes, meta) => {
              const mime = referenceImageMediaType(bytes)
              if (!mime)
                throw new ToolError(
                  '生成器返回了不支持的图片格式。',
                  'invalid_generated_image',
                )
              raw = {
                bytes,
                extension:
                  mime === 'image/jpeg'
                    ? '.jpg'
                    : mime === 'image/webp'
                      ? '.webp'
                      : '.png',
                imageGeneration: {
                  ...meta,
                  outputSize: meta.originalSize,
                  canvasAdjustment: 'none',
                },
                provider: meta.provider,
                model: meta.model,
                receiptId: context.callId,
                generatedAt: meta.createdAt,
              }
            },
          },
        )
        if (result.thumbnail) imagePreview?.(result.thumbnail)
        if (!raw)
          throw new ToolError(
            '生成器未返回可验证的图片原件。',
            'resource_original_unavailable',
          )
        return raw
      }
      const video = deps.videoGenerator
      if (!video)
        throw new ToolError(
          '未配置视频生成器。',
          'video_generation_unavailable',
        )
      const config = video.getPublicConfig()
      const activeVideo = video.resolveActiveProvider?.()
      const provider =
        previous?.provider ??
        args.videoProvider ??
        activeVideo?.provider ??
        (config.seedance.hasApiKey ? 'volcengine_seedance' : 'aliyun_wan')
      const model =
        previous?.model ??
        (provider === 'aliyun_wan'
          ? (config.aliyun?.model ?? 'wan3.0-video')
          : config.seedance.model)
      await authorize(provider)
      deps.onMediaStage?.(context, 'generating')
      let taskId = previous?.taskId
      if (!taskId) {
        const result = await video.testInvoke({
          provider,
          prompt: args.prompt,
          pollOnce: false,
        })
        if (!result.ok || !result.taskId)
          throw new ToolError(result.message, 'video_generation_failed')
        taskId = result.taskId
        await onSubmitted({ taskId, provider, model })
      }
      const result = await video.awaitResult({
        provider,
        model,
        taskId,
        prompt: args.prompt,
        signal: context.signal,
      })
      if (!result.ok || !result.savedPath)
        throw new ToolError(result.message, 'video_generation_pending')
      return {
        bytes: await readFile(result.savedPath),
        extension: '.mp4',
        provider,
        model,
        receiptId: result.receiptId,
      }
    },
    context.signal,
  )
  if (args.candidateOnly)
    return {
      ...prepared,
      status: 'candidate',
      reviewStatus: 'pending',
      projectId: project.projectId,
      ...scope,
    }
  deps.onMediaStage?.(context, 'registering')
  return {
    reused: false,
    candidateId: prepared.candidateId,
    ...(await use(
      deps,
      context,
      {
        ...scope,
        candidateId: prepared.candidateId,
      },
      { current, target },
    )),
  }
}

export function createResourceTools(
  deps: VideoProjectToolDeps,
): ToolDefinition[] {
  const library = deps.resourceLibrary,
    candidates = deps.resourceCandidates
  if (!library || !candidates || !deps.service.addLibraryAsset) return []
  return [
    defineTool({
      name: 'video_resource_search',
      category: 'editing',
      description:
        'Use kind=component to find standalone Blender/Remotion sources, then read or use with componentId. Search reusable AI sound effects, BGM, character voices (kind="voice"), images or footage by kind, keywords, provider, model, name and purpose before generating. Omit query to browse. Use resourceId to read provenance, voice bindings, or add a reference.',
      input: z
        .object({
          kind: z.union([mediaKind, z.literal('component')]).optional(),
          query: label.optional(),
          offset: z.number().int().nonnegative().optional(),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => {
        await deps.service.inspect(agentOf(ctx).session.id)
        await deps.resourceScan?.ensure()
        const { offset = 0, ...query } = args
        if (query.kind === 'component') {
          const found = (await library.components.search(query.query)).filter(
            (x) => x.verified,
          )
          return JSON.stringify({
            total: found.length,
            components: found.slice(offset, offset + 50),
            nextOffset: offset + 50 < found.length ? offset + 50 : null,
          })
        }
        const found = library
          .search({ ...query, kind: query.kind })
          .filter((x) => !x.review || reviewStatus(x.review) === 'passed')
        return JSON.stringify({
          total: found.length,
          resources: found.slice(offset, offset + 50).map(card),
          nextOffset: offset + 50 < found.length ? offset + 50 : null,
        })
      },
    }),
    defineTool({
      name: 'video_resource_read',
      category: 'editing',
      description:
        'Read generation sources and saved project placements with clip or motion-object IDs, scene ranges in timeline seconds, and unplaced project assets. Pass nextPlacementOffset as placementOffset to read another page. Set pendingScan:true for unplaced project originals awaiting review. Set candidates:true to list generation alternatives for the current project.',
      input: z
        .object({
          resourceId: digest.optional(),
          candidates: z.boolean().optional(),
          pendingScan: z.boolean().optional(),
          componentId: digest.optional(),
          placementOffset: z.number().int().nonnegative().optional(),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => {
        const snap = await deps.service.inspect(agentOf(ctx).session.id)
        if (args.componentId) {
          const { proof, ...component } = await library.components.read(
            args.componentId,
          )
          if (!proof)
            throw new ToolError(
              '组件缺少双审记录。',
              'resource_review_required',
            )
          return JSON.stringify({
            ...component,
            reviewProof: {
              checkId: proof.checkId,
              standard: proof.standard,
              dependency: proof.dependency,
            },
          })
        }
        if (args.pendingScan) {
          const report = await deps.resourceScan?.ensure()
          return JSON.stringify(
            report?.projects
              .find(
                (p) =>
                  p.projectId === snap.project.projectId &&
                  p.projectPath === snap.projectPath,
              )
              ?.assets.filter(
                (x) => x.status === 'unused' || x.status === 'unverified',
              ) ?? [],
          )
        }
        if (args.candidates)
          return JSON.stringify(await candidates.list(snap.project.projectId))
        if (!args.resourceId)
          throw new ToolError('需要资源 ID。', 'invalid_resource')
        const resource = library.get(args.resourceId)
        if (
          resource.review &&
          reviewStatus(resource.review) !== 'passed' &&
          !resource.sources.some((x) => x.projectId === snap.project.projectId)
        )
          throw new ToolError(
            '素材没有跨工程复用资格。',
            'resource_review_required',
          )
        const placements = await deps.resourceScan?.placements(resource.id)
        const offset = args.placementOffset ?? 0
        const next = offset + placementsPerPage
        return JSON.stringify({
          ...card(resource),
          sources: resource.sources,
          review: resource.review,
          uses: library.uses(resource.id),
          ...(placements && {
            placements: placements.slice(offset, next),
            placementTotal: placements.length,
            nextPlacementOffset: next < placements.length ? next : null,
          }),
          assetIds: snap.project.assets
            .filter((a) => a.libraryResourceId === resource.id)
            .map((a) => a.id),
        })
      },
    }),
    defineTool({
      name: 'video_resource_use',
      category: 'editing',
      description:
        'Pass componentId alone to check out an editable copy in production/ without changing the timeline. Reference one library resourceId in this project, or choose one candidateId to collect its AI original and reference it. Returns the actual project assetId. In an approved precision draft supply runId and generation then place via video_stage_edit.',
      input: z
        .object({
          resourceId: digest.optional(),
          candidateId: digest.optional(),
          componentId: digest.optional(),
          expectedRevision,
          ...generationScopeFields,
        })
        .strict(),
      isConcurrencySafe: () => false,
      execute: async (args, ctx) => {
        if (!args.componentId) return JSON.stringify(await use(deps, ctx, args))
        if (Object.keys(args).some((key) => key !== 'componentId'))
          throw new ToolError('请单独指定组件。', 'invalid_resource')
        const s = await deps.service.inspect(agentOf(ctx).session.id)
        if (s.readOnlyReason)
          throw new ToolError('工程只读。', 'project_read_only')
        return JSON.stringify(
          await library.components.use(
            s.projectPath,
            args.componentId,
            ctx.signal,
            true,
          ),
        )
      },
    }),
    defineTool({
      name: 'video_resource_remove',
      category: 'editing',
      description:
        'Remove an unused library reference from the open project after reading the revision. Undo is available from video_edit_history.',
      input: z
        .object({
          assetId: label,
          ...generationScopeFields,
          expectedRevision: z.number().int().nonnegative(),
        })
        .strict(),
      isConcurrencySafe: () => false,
      execute: async (args, ctx) => {
        const agent = agentOf(ctx),
          sessionId = agent.session.id
        const expected = requestedGenerationScope(args)
        const target = await deps.generationDraft?.(agent, expected)
        if (expected && !target)
          throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
        if (target && libraryAssetInUse(target.project, args.assetId))
          throw new ToolError('草稿仍在使用该素材。', 'asset_in_use')
        const write = (revision?: number) => {
          if (revision !== undefined && args.expectedRevision !== revision)
            throw new ToolError('工程已更新，请重新读取。', 'revision_conflict')
          return deps.service.removeLibraryAsset!({
            assetId: args.assetId,
            expectedRevision: args.expectedRevision,
            sessionId,
            source: 'agent-edit',
          })
        }
        const s = await (deps.commitGeneratedAsset?.(
          sessionId,
          target ?? undefined,
          write,
        ) ?? write())
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: s.project.revision,
          totalDuration: timelineLayout(s.project).totalDuration,
        })
        return JSON.stringify({
          removed: !s.project.assets.some((a) => a.id === args.assetId),
          revision: s.project.revision,
        })
      },
    }),
    defineTool({
      name: 'video_resource_collect',
      timeoutMs: 900_000,
      category: 'editing',
      description:
        'Self-check via review. For each registered object pass objectId and its viewPilotId as pilotId, providing separate review.views.front/side/back observations. On awaiting_independent use requestAssetReview:checkId alone in the embedded agent. External hosts use cutroom_project action dispatch_review with subjectId=checkId and sha256. Without a trusted child retain a preview. Child submits only independentCheck:{checkId,review}. Approved reusable items archive automatically. If archival fails, retry the original self-check. For a reusable visual case pass pilotId, review and caseStudy {title,lesson,purpose,medium,technique?} with non-private labels. Check the image for sensitive material. Both adopted and unused reviewed alternatives can be collected. Case previews contain no audio or production inputs. For a reusable Blender/Remotion component omit caseStudy. The exact reviewed MP4 must be reproducible from declared dependencies in a fresh checkout. To review any original, pass review with its exact sha256, verdict, reusable and concrete observed evidence. Passing reusable alternatives are archived even if never selected. Use resourceId for an existing library original, or assetId plus logo for an imported project logo (variant original, transparent or palette with sourceUrl and originalResourceId for derivatives). Omit review to archive pending, never to claim approval. Save one pending alternative by candidateId, one verifiable generated project asset by assetId, OR extract/save a reusable Character Voice (pass assetId + asVoice with optional start/end seconds, 2-30s clean speech) to the shared Global Resource Library. Does not place a clip.',
      input: z
        .object({
          candidateId: digest.optional(),
          assetId: label.optional(),
          ...labels,
          requestAssetReview: z.uuid().optional(),
          independentCheck: childCheck.optional(),
          objectId: label.optional(),
          caseStudy: caseNote.optional(),
          review: resourceReview.optional(),
          pilotId: label.optional(),
          resourceId: digest.optional(),
          logo: logoInfo.optional(),
          asVoice: z
            .object({
              start: z.number().finite().min(0).optional(),
              end: z.number().finite().positive().optional(),
              language: z.string().trim().min(1).max(32).optional(),
              styleTags: z
                .array(z.string().trim().min(1).max(64))
                .max(16)
                .optional(),
            })
            .strict()
            .optional(),
        })
        .strict(),
      isConcurrencySafe: () => false,
      execute: async (args, ctx) => {
        const s = await deps.service.inspect(agentOf(ctx).session.id)
        if (
          args.caseStudy &&
          (!args.pilotId ||
            !args.review ||
            args.objectId ||
            args.assetId ||
            args.resourceId ||
            args.candidateId ||
            args.asVoice ||
            args.logo)
        )
          throw new ToolError('案例只能引用已复核的试拍。', 'invalid_resource')
        const archive = async (target: typeof args, proof?: OriginalProof) => {
          const args = target
          if (args.pilotId) {
            if (
              !args.review ||
              args.resourceId ||
              args.candidateId ||
              args.assetId ||
              args.logo ||
              args.asVoice
            )
              throw new ToolError(
                '请单独指定试拍和复核记录。',
                'invalid_resource',
              )
            if (args.caseStudy) {
              if (!proof)
                throw new ToolError(
                  '案例需要独立复核。',
                  'resource_review_required',
                )
              const { collectCase } = await import('./reuse/cases')
              return JSON.stringify({
                ref: await collectCase(
                  library.reuseRoot,
                  s,
                  args.pilotId,
                  proof,
                  args.caseStudy,
                  ctx.signal,
                  (await deps.service.analysisStatus().catch(() => null))
                    ?.ffmpegPath ?? undefined,
                ),
              })
            }
            return JSON.stringify(
              await library.components.collect(
                s,
                args.pilotId,
                args.review,
                ctx.signal,
                proof,
              ),
            )
          }
          if (
            [args.candidateId, args.assetId, args.resourceId].filter(Boolean)
              .length !== 1 ||
            (args.logo && !args.assetId) ||
            (args.asVoice && (!args.assetId || args.review || args.logo))
          )
            throw new ToolError(
              '请选择一个候选或一个工程素材。',
              'invalid_resource',
            )
          if (args.resourceId) {
            if (
              !args.review ||
              (await portableDigest(
                await library.originalPath(args.resourceId),
              )) !== args.resourceId
            )
              throw new ToolError(
                '请复核完整的库内原件。',
                'resource_review_required',
              )
            return JSON.stringify(
              card(library.recordReview(args.resourceId, args.review)),
            )
          }
          if (args.candidateId && args.review) {
            const result = await candidates.review(
              s.project.projectId,
              args.candidateId,
              args.review,
              args,
            )
            return JSON.stringify('id' in result ? card(result) : result)
          }
          if (args.asVoice && args.assetId) {
            const asset = s.project.assets.find((a) => a.id === args.assetId)
            if (!asset) {
              throw new ToolError('工程中未找到指定素材。', 'asset_not_found')
            }
            const srcPath = isAbsolute(asset.path)
              ? asset.path
              : resolve(s.projectPath, asset.path)
            const ffmpeg =
              (await deps.service.analysisStatus().catch(() => null))
                ?.ffmpegPath ?? findExecutable('ffmpeg')
            if (!ffmpeg) {
              throw new ToolError('提取角色音色需要 FFmpeg。', 'ffmpeg_missing')
            }
            const start = Math.max(0, args.asVoice.start ?? 0)
            const duration =
              args.asVoice.end !== undefined
                ? Math.max(2, Math.min(30, args.asVoice.end - start))
                : 20
            const stage = await mkdtemp(join(tmpdir(), 'cutroom-voice-'))
            try {
              const wavPath = join(stage, 'voice-sample.wav')
              await execFileAsync(
                ffmpeg,
                [
                  '-y',
                  '-v',
                  'error',
                  '-ss',
                  String(start),
                  '-t',
                  String(duration),
                  '-i',
                  srcPath,
                  '-vn',
                  '-ac',
                  '1',
                  '-ar',
                  '24000',
                  '-c:a',
                  'pcm_s16le',
                  wavPath,
                ],
                { timeout: 60_000 },
              )
              const bytes = await readFile(wavPath)
              const sha = createHash('sha256').update(bytes).digest('hex')
              const voiceResource = await library.importOriginal({
                kind: 'voice',
                name: args.name ?? `${asset.displayName} 角色音色`,
                purpose:
                  args.purpose ??
                  `提取自工程「${s.project.name}」素材「${asset.displayName}」的可复用角色人声样本`,
                originalPath: wavPath,
                expectedSha256: sha,
                source: {
                  projectId: s.project.projectId,
                  assetId: asset.id,
                  projectName: s.project.name,
                  provider:
                    asset.origin?.kind === 'generated'
                      ? asset.origin.provider
                      : 'project_extract',
                  model:
                    asset.origin?.kind === 'generated' && asset.origin.model
                      ? asset.origin.model
                      : '24kHz WAV',
                  subtype: 'voice_sample',
                  duration,
                  generatedAt: new Date().toISOString(),
                },
                voiceProfile: {
                  originType:
                    asset.origin?.kind === 'generated'
                      ? 'ai_generated'
                      : 'project_extract',
                  language: args.asVoice.language ?? 'zh',
                  styleTags: args.asVoice.styleTags ?? [],
                  bindings: [],
                },
              })
              return JSON.stringify(card(voiceResource))
            } finally {
              await rm(stage, { recursive: true, force: true }).catch(() => {})
            }
          }
          const resource = args.candidateId
            ? await candidates.collect(
                s.project.projectId,
                args.candidateId,
                args,
              )
            : await deps.resourceScan?.collect({
                projectPath: s.projectPath,
                assetId: args.assetId!,
                name: args.name,
                purpose: args.purpose,
                logo: args.logo,
                review: args.review,
              })
          if (!resource)
            throw new ToolError(
              '未找到可收藏的原件。',
              'resource_original_unavailable',
            )
          return JSON.stringify(card(resource))
        }
        const publish = async (target: typeof args, proof?: OriginalProof) => {
          // A neutral pilot is review evidence, never a reusable stock video.
          if (
            proof &&
            target.candidateId &&
            candidateVersion(
              library.reuseRoot,
              ownerId(s.project),
              target.candidateId,
            )
          ) {
            return JSON.stringify(
              acceptProof(
                library.reuseRoot,
                ownerId(s.project),
                target.candidateId,
                proof.self.sha256,
                proof,
              ),
            )
          }
          const output = await archive(target, proof)
          if (proof && !target.pilotId)
            await saveOriginalProof(
              await library.originalPath(proof.self.sha256),
              proof,
            )
          return output
        }
        if (args.objectId && (!args.pilotId || !args.review))
          throw new ToolError(
            '对象复核需要独立试拍及复核记录。',
            'invalid_resource',
          )
        const lookup = (a: Parameters<typeof reviewOriginalPath>[2]) =>
          reviewOriginalPath(deps, s.project.projectId, a)
        const finish = async ({
          archive: target,
          proof,
          ...receipt
        }: Awaited<ReturnType<typeof submitChildCheck>>) => {
          if (!target) return JSON.stringify(receipt)
          // Only the immutable request accepted from the owner may be archived.
          // Never expose its contents or the library to the review-only caller.
          try {
            const outcome = JSON.parse(await publish(target, proof))
            if (
              outcome.state === 'needs_revision' ||
              outcome.state === 'verified'
            )
              return JSON.stringify({
                ...receipt,
                archived: false,
                state: outcome.state,
              })
            return JSON.stringify({ ...receipt, archived: true })
          } catch {
            return JSON.stringify({
              ...receipt,
              archived: false,
              retry: 'owner_collect',
            })
          }
        }
        if (args.independentCheck || args.requestAssetReview) {
          if (Object.keys(args).length !== 1)
            throw new ToolError('仅可提交独立复审。', 'invalid_resource')
          if (args.requestAssetReview) {
            const { requestAssetReview } =
              await import('./review/asset-dispatch')
            return JSON.stringify(
              await requestAssetReview(
                s,
                args.requestAssetReview,
                ctx.signal,
                deps.authorizeReview,
                ctx,
                lookup,
                finish,
              ),
            )
          }
          return finish(
            await submitChildCheck(s, args.independentCheck!, lookup),
          )
        }
        if (args.review?.verdict === 'passed') {
          if (
            [
              args.assetId,
              args.resourceId,
              args.candidateId,
              args.pilotId,
            ].filter(Boolean).length !== 1 ||
            args.asVoice
          )
            throw new ToolError('请选择一个复核对象。', 'invalid_resource')
          if (
            args.resourceId &&
            (args.resourceId !== args.review.sha256 ||
              (await portableDigest(
                await library.originalPath(args.resourceId),
              )) !== args.resourceId)
          )
            throw new ToolError('原件摘要不符。', 'resource_review_stale')
          if (
            args.pilotId &&
            s.project.production?.pilots.find((p) => p.id === args.pilotId)
              ?.sha256 !== args.review.sha256
          )
            throw new ToolError('试拍摘要不符。', 'resource_review_stale')
          if (args.assetId) {
            const asset = s.project.assets.find((a) => a.id === args.assetId)
            if (!asset || (await assetHash(s, asset.id)) !== args.review.sha256)
              throw new ToolError('素材摘要已变化。', 'resource_review_stale')
          }
          if (
            args.candidateId &&
            (await portableDigest(
              await candidates.originalPath(
                s.project.projectId,
                args.candidateId,
              ),
            )) !== args.review.sha256
          )
            throw new ToolError('候选摘要不符。', 'resource_review_stale')
          if (args.logo && !args.assetId)
            throw new ToolError('标志必须指向工程素材。', 'invalid_resource')
          if (args.candidateId) {
            const version = candidateVersion(
              library.reuseRoot,
              ownerId(s.project),
              args.candidateId,
            )
            if (version) {
              try {
                const data = JSON.parse(args.review.evidence)
                if (
                  data.version !== version ||
                  !Array.isArray(data.scores) ||
                  data.scores.length !== 5 ||
                  !Array.isArray(data.observations) ||
                  data.observations.length < 2
                )
                  throw Error()
              } catch {
                throw new ToolError(
                  '请按双输入样片的版本提交五项评分和两段独立观察。',
                  'resource_review_required',
                )
              }
            }
          }
          const result = await selfCheck(s, args, args.review)
          if (result.status !== 'passed' || !result.reusable)
            return JSON.stringify(result)
          return publish(args, result.proof)
        }
        return archive(args)
      },
    }),
    defineTool({
      name: 'video_resource_generate',
      category: 'editing',
      description:
        'Generate a missing sound effect, image or video after searching for suitable resources. Set libraryQuery to a short useful search string, name and a general reusable purpose. If matches do not fit describe why in rejected by resourceId. A single chosen output automatically enters the shared library and current project. For multiple alternatives set candidateOnly:true and distinct stable candidateKey values, then video_resource_use on only the best candidateId. Retry with the same inputs to resume.',
      input: generateSchema,
      isConcurrencySafe: () => false,
      timeoutMs: 20 * 60_000,
      execute: async (args, ctx) =>
        JSON.stringify(await generateResource(deps, ctx, args)),
    }),
  ].map((tool) => withReuse(tool, deps))
}
