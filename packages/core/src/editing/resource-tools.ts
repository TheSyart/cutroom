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
}: GeneratedResource) => ({
  resourceId: id,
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
    .slice(0, 100)
    .filter((x) => !rejected.has(x.id))
  if (matches.length) {
    const exact = matches.filter(
      (x) => x.name === args.name || x.name === query,
    )
    if (exact.length === 1) {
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
        '选择合适的资源调用 video_resource_use。均不合适时，针对每个候选填写 rejected 后继续生成。',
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
          try {
            return {
              bytes: await readFile(first.savedPath),
              extension: '.wav',
              provider: outcome.provider,
              model: outcome.model,
              receiptId: outcome.requestId ?? outcome.generationId,
            }
          } finally {
            await rm(first.savedPath, { force: true }).catch(() => undefined)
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
        try {
          return {
            bytes: await readFile(result.savedPath),
            extension: '.wav',
            provider: result.provider,
            model: result.model,
            receiptId: result.requestId ?? result.generationId,
          }
        } finally {
          await rm(result.savedPath, { force: true }).catch(() => undefined)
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
        'Search reusable AI sound effects, BGM, character voices (kind="voice"), images or footage by kind, keywords, provider, model, name and purpose before generating. Omit query to browse. Use resourceId to read provenance, voice bindings, or add a reference.',
      input: z
        .object({
          kind: mediaKind.optional(),
          query: label.optional(),
          offset: z.number().int().nonnegative().optional(),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => {
        await deps.service.inspect(agentOf(ctx).session.id)
        await deps.resourceScan?.ensure()
        const { offset = 0, ...query } = args
        const found = library.search(query)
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
        'Read generation sources and saved project placements with clip or motion-object IDs, scene ranges in timeline seconds, and unplaced project assets. Pass nextPlacementOffset as placementOffset to read another page. Set candidates:true to list generation alternatives for the current project.',
      input: z
        .object({
          resourceId: digest.optional(),
          candidates: z.boolean().optional(),
          placementOffset: z.number().int().nonnegative().optional(),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, ctx) => {
        const snap = await deps.service.inspect(agentOf(ctx).session.id)
        if (args.candidates)
          return JSON.stringify(await candidates.list(snap.project.projectId))
        if (!args.resourceId)
          throw new ToolError('需要资源 ID。', 'invalid_resource')
        const resource = library.get(args.resourceId)
        const placements = await deps.resourceScan?.placements(resource.id)
        const offset = args.placementOffset ?? 0
        const next = offset + placementsPerPage
        return JSON.stringify({
          ...card(resource),
          sources: resource.sources,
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
        'Reference one library resourceId in this project, or choose one candidateId to collect its AI original and reference it. Returns the actual project assetId. In an approved precision draft supply runId and generation then place via video_stage_edit.',
      input: z
        .object({
          resourceId: digest.optional(),
          candidateId: digest.optional(),
          expectedRevision,
          ...generationScopeFields,
        })
        .strict(),
      isConcurrencySafe: () => false,
      execute: async (args, ctx) => JSON.stringify(await use(deps, ctx, args)),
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
      category: 'editing',
      description:
        'Save one pending alternative by candidateId, one verifiable generated project asset by assetId, OR extract/save a reusable Character Voice (pass assetId + asVoice with optional start/end seconds, 2-30s clean speech) to the shared Global Resource Library. Does not place a clip.',
      input: z
        .object({
          candidateId: digest.optional(),
          assetId: label.optional(),
          ...labels,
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
        if (Boolean(args.candidateId) === Boolean(args.assetId))
          throw new ToolError(
            '请选择一个候选或一个工程素材。',
            'invalid_resource',
          )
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
            })
        if (!resource)
          throw new ToolError(
            '未找到可收藏的原件。',
            'resource_original_unavailable',
          )
        return JSON.stringify(card(resource))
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
  ]
}
