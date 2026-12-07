import { randomUUID } from 'node:crypto'
import { link, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import {
  imageDimensions,
  referenceImageMediaType,
  type ImageSize,
} from '../../attachments/image-dimensions'
import { EmperorError } from '../../errors'
import { findExecutable } from '../../editing/analysis/paths'
import { runMedia } from '../../editing/analysis/media-process'
import {
  CANVAS_ASPECT_RATIOS,
  resolveCanvasSize,
} from '../../editing/canvas-size'
import type { VideoProjectService } from '../../editing/project-store'
import type {
  GeneratedImageMetadata,
  VideoProject,
  VideoProjectResult,
} from '../../editing/types'
import {
  ACP_IMAGE_PROVIDERS,
  CLOUD_IMAGE_PROVIDERS,
  type ImageGenerationBackend,
  type ImageGenerationPreference,
  type ImageGenerationQuality,
  type SubscriptionImageProvider,
  type ImageProviderStatus,
} from './types'

export const imageGenerationInputSchema = z
  .object({
    prompt: z.string().trim().min(1).max(16000),
    provider: z
      .enum([
        'auto',
        'gpt_subscription',
        'gemini_subscription',
        'grok_subscription',
        'aliyun_image',
        'volcengine_image',
        'minimax_image',
      ])
      .optional(),
    quality: z.enum(['standard', 'high']).optional(),
    transparentBackground: z.boolean().optional(),
    aspectRatio: z.enum(CANVAS_ASPECT_RATIOS).optional(),
    referenceImages: z
      .array(
        z
          .object({
            assetId: z.string().trim().min(1).max(128),
            time: z.number().finite().min(0).max(86400).optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
  })
  .strict()
export type GenerateImageInput = z.infer<typeof imageGenerationInputSchema> & {
  sessionId?: string
}
export interface ImageGenerationContext {
  /** Capture the generator bytes before any canvas fitting for a reusable resource candidate. */
  candidateOriginal?: (bytes: Buffer, metadata: GeneratedImageMetadata) => void
  register?: (
    write: (revision?: number) => Promise<VideoProjectResult>,
  ) => Promise<VideoProjectResult>
  signal?: AbortSignal
  mutationSource?: 'agent-edit' | 'user-ui'
  chatCall?: GeneratedImageMetadata['chatCall']
  cover?: NonNullable<GeneratedImageMetadata['cover']>
  currentProvider?: SubscriptionImageProvider
  expectedProject?: { projectId: string; projectPath: string }
  authorizeProvider?: (provider: SubscriptionImageProvider) => Promise<void>
}
interface Options {
  projects: VideoProjectService
  config: () => Promise<{
    enabled: boolean
    preferredProvider: ImageGenerationPreference
    defaultQuality: ImageGenerationQuality
    providers: Partial<Record<SubscriptionImageProvider, ImageProviderStatus>>
  }>
  backends: Partial<Record<SubscriptionImageProvider, ImageGenerationBackend>>
  activeCloudImageProvider?: () => SubscriptionImageProvider | undefined
  onProjectChanged?: (sessionId: string, project: VideoProject) => void
}
const defaultModelByProvider: Record<SubscriptionImageProvider, string> = {
  gpt_subscription: 'gpt-image-1',
  gemini_subscription: 'gemini-3-pro-image',
  grok_subscription: 'grok-2-image',
  aliyun_image: 'wan2.7-image-pro',
  volcengine_image: 'doubao-seedream-4-0-250828',
  minimax_image: 'MiniMax-H3-Image',
}
function fail(message: string, code: string): never {
  throw new EmperorError(message, code)
}
function dimensionsFor(ratio: string) {
  const [w, h] = ratio.split(':').map(Number) as [number, number]
  const longest = w === h ? 1024 : 1536
  const align = (n: number) => Math.round(n / 16) * 16
  return {
    width: align((longest * w) / Math.max(w, h)),
    height: align((longest * h) / Math.max(w, h)),
  }
}
function checkBinding(
  snapshot: VideoProjectResult,
  expected: ImageGenerationContext['expectedProject'],
) {
  if (
    expected &&
    (snapshot.project.projectId !== expected.projectId ||
      snapshot.projectPath !== expected.projectPath)
  )
    fail('生图工程已切换，请重新确认。', 'revision_conflict')
}
const maxImageBytes = 32 * 1024 * 1024
export function fitGeneratedCanvas(
  original: ImageSize,
  ratio: string,
  transparent: boolean,
) {
  const [horizontal, vertical] = ratio.split(':').map(Number) as [
    number,
    number,
  ]
  const unit = Math.ceil(
    Math.max(original.width / horizontal, original.height / vertical),
  )
  const maxUnit = Math.floor(Math.sqrt(24_000_000 / (horizontal * vertical)))
  const width = horizontal * Math.min(unit, maxUnit),
    height = vertical * Math.min(unit, maxUnit)
  const scale = Math.min(1, width / original.width, height / original.height)
  const contentWidth = Math.max(1, Math.round(original.width * scale)),
    contentHeight = Math.max(1, Math.round(original.height * scale))
  const left = Math.floor((width - contentWidth) / 2),
    top = Math.floor((height - contentHeight) / 2)
  const right = width - contentWidth - left,
    bottom = height - contentHeight - top
  const filters = ['format=rgba']
  if (scale < 1)
    filters.push(`scale=${contentWidth}:${contentHeight}:flags=lanczos`)
  const padding = left + right + top + bottom > 0
  if (padding) {
    filters.push(`pad=${width}:${height}:${left}:${top}:color=black@0`)
    if (!transparent)
      filters.push(`fillborders=${left}:${right}:${top}:${bottom}:mode=smear`)
  }
  return {
    width,
    height,
    filters,
    canvasAdjustment: !padding
      ? ('none' as const)
      : transparent
        ? ('transparent-padding' as const)
        : ('edge-padding' as const),
  }
}
const imageDemuxer = {
  'image/png': 'png_pipe',
  'image/jpeg': 'jpeg_pipe',
  'image/webp': 'webp_pipe',
} as const
async function normalizeImage(
  ffmpeg: string,
  bytes: Buffer,
  dir: string,
  ratio: string,
  transparent: boolean,
  preserveComposition: boolean,
  signal?: AbortSignal,
) {
  const originalSize = imageDimensions(bytes),
    type = referenceImageMediaType(bytes)
  if (
    !type ||
    !originalSize ||
    bytes.length > maxImageBytes ||
    Math.max(originalSize.width, originalSize.height) > 32_768 ||
    originalSize.width * originalSize.height > 24_000_000
  )
    fail('订阅返回的图片无效或超过处理尺寸。', 'invalid_generated_image')
  const source = join(dir, 'source'),
    png = join(dir, 'image.png')
  await writeFile(source, bytes, { flag: 'wx', mode: 0o600, signal })
  const args = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-xerror',
    '-nostdin',
    '-protocol_whitelist',
    'file,pipe',
    '-noautorotate',
    '-f',
    imageDemuxer[type],
    '-i',
    source,
    '-frames:v',
    '1',
  ]
  // Test the provider's alpha before adding any padding of our own.
  if (transparent) {
    let hasInk = false,
      hasAlpha = false
    await runMedia(
      ffmpeg,
      [
        ...args,
        '-vf',
        'format=rgba,alphaextract',
        '-pix_fmt',
        'gray',
        '-f',
        'rawvideo',
        'pipe:1',
      ],
      {
        timeoutMs: 30000,
        signal,
        onChunk: (data, stream) => {
          if (stream === 'stdout') {
            hasInk ||= data.some((a) => a > 0)
            hasAlpha ||= data.some((a) => a < 255)
          }
        },
      },
    )
    if (!hasAlpha || !hasInk)
      fail(
        '订阅返回的图片缺少可用的透明背景。',
        'image_transparency_unavailable',
      )
  }
  const fitted = preserveComposition
    ? {
        ...originalSize,
        filters: ['format=rgba'],
        canvasAdjustment: 'none' as const,
      }
    : fitGeneratedCanvas(originalSize, ratio, transparent)
  // A cover keeps the actual provider pixels. The thumbnail decode below also
  // verifies every PNG that we preserve byte-for-byte.
  if (preserveComposition && type === 'image/png') await link(source, png)
  else
    await runMedia(
      ffmpeg,
      [
        ...args,
        '-vf',
        fitted.filters.join(','),
        '-pix_fmt',
        'rgba',
        '-compression_level',
        '6',
        png,
      ],
      { timeoutMs: 60000, signal },
    )
  if ((await stat(png)).size > maxImageBytes)
    fail('生成图片过大。', 'invalid_generated_image')
  const thumbnailScale = Math.min(
    1,
    640 / Math.max(fitted.width, fitted.height),
  )
  const width = Math.max(1, Math.round(fitted.width * thumbnailScale)),
    height = Math.max(1, Math.round(fitted.height * thumbnailScale))
  const thumb = await runMedia(
    ffmpeg,
    [
      '-v',
      'error',
      '-xerror',
      '-nostdin',
      '-i',
      png,
      '-frames:v',
      '1',
      '-vf',
      `scale=${width}:${height}:flags=lanczos`,
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ],
    { timeoutMs: 30000, signal },
  )
  return {
    png,
    width: fitted.width,
    height: fitted.height,
    originalSize,
    canvasAdjustment: fitted.canvasAdjustment,
    thumbnail: { mime: 'image/png' as const, bytes: thumb, width, height },
  }
}
export class ImageGenerationService {
  constructor(private readonly options: Options) {}
  generate(input: GenerateImageInput, context: ImageGenerationContext = {}) {
    return this.run(input, context)
  }
  async redraw(
    input: { sessionId: string; assetId: string; expectedRevision: number },
    context: ImageGenerationContext = {},
  ) {
    const snapshot = await this.options.projects.inspect(input.sessionId)
    checkBinding(snapshot, context.expectedProject)
    if (snapshot.project.revision !== input.expectedRevision)
      fail('工程已更新，请重新选择素材后重绘。', 'revision_conflict')
    const meta = snapshot.project.assets.find(
      (asset) => asset.id === input.assetId,
    )?.generation
    if (!meta)
      fail('该素材缺少原始生图记录。', 'image_generation_metadata_missing')
    return this.run(
      {
        sessionId: input.sessionId,
        prompt: meta.prompt,
        provider: meta.provider,
        quality: meta.quality,
        aspectRatio: meta.aspectRatio,
        transparentBackground: meta.transparentBackground,
        referenceImages: meta.referenceImages,
      },
      {
        ...context,
        mutationSource: 'user-ui',
        expectedProject: {
          projectId: snapshot.project.projectId,
          projectPath: snapshot.projectPath,
        },
      },
      input.assetId,
    )
  }
  private async run(
    input: GenerateImageInput,
    context: ImageGenerationContext,
    redrawnFromAssetId?: string,
  ) {
    const { sessionId, ...raw } = input
    const args = imageGenerationInputSchema.parse(raw)
    const { signal } = context
    signal?.throwIfAborted()
    const config = await this.options.config()
    if (!config.enabled)
      fail('请先在设置中启用订阅生图。', 'image_generation_disabled')
    const snapshot = sessionId
      ? await this.options.projects.inspect(sessionId)
      : undefined
    if (snapshot) checkBinding(snapshot, context.expectedProject)
    if (!snapshot && args.referenceImages?.length)
      fail('使用参考图需要已打开的工程。', 'invalid_image_reference')
    const requested = args.provider ?? 'auto'
    const ratio =
      args.aspectRatio ??
      resolveCanvasSize(snapshot?.project.canvas).aspectRatio
    const { width, height } = dimensionsFor(ratio)
    const quality = args.quality ?? config.defaultQuality,
      transparent = args.transparentBackground ?? false
    const preferGemini =
      (args.referenceImages?.length ?? 0) > 1 ||
      /中文(?:排版|文字|标题|海报)|(?:海报|封面).*中文/.test(args.prompt)
    const activeCloud = this.options.activeCloudImageProvider?.()
    const ready =
      requested === 'auto'
        ? [
            ...new Set([
              transparent ? ('gpt_subscription' as const) : undefined,
              config.preferredProvider === 'auto'
                ? undefined
                : config.preferredProvider,
              context.currentProvider,
              preferGemini ? ('gemini_subscription' as const) : undefined,
              ...ACP_IMAGE_PROVIDERS,
              activeCloud,
              ...CLOUD_IMAGE_PROVIDERS,
            ]),
          ].filter(
            (p): p is SubscriptionImageProvider =>
              !!p &&
              Boolean(config.providers[p]?.ready) &&
              Boolean(this.options.backends[p]),
          )
        : config.providers[requested]?.ready && this.options.backends[requested]
          ? [requested]
          : []
    if (!ready.length)
      fail('请求的生图订阅尚未就绪。', 'image_generation_unavailable')
    const ffmpeg =
      (await this.options.projects.analysisStatus().catch(() => null))
        ?.ffmpegPath ?? findExecutable('ffmpeg')
    if (!ffmpeg) fail('生成图片校验和缩略图需要 FFmpeg。', 'ffmpeg_missing')
    const expected = snapshot && {
      projectPath: snapshot.projectPath,
      projectId: snapshot.project.projectId,
    }
    const job =
      snapshot && expected
        ? await this.options.projects.imageGenerationStaging(
            snapshot.sessionId,
            expected,
          )
        : await mkdtemp(join(tmpdir(), 'cutroom-image-test-'))
    try {
      for (const [index, provider] of ready.entries()) {
        signal?.throwIfAborted()
        // Approval errors and project-media errors never initiate a second outbound disclosure.
        await context.authorizeProvider?.(provider)
        signal?.throwIfAborted()
        if (snapshot && expected)
          checkBinding(
            await this.options.projects.inspect(snapshot.sessionId),
            expected,
          )
        const references = []
        for (const ref of args.referenceImages ?? [])
          references.push(
            await this.options.projects.imageReference(snapshot!, ref, signal),
          )
        const dir = join(job, provider),
          stagingDir = join(dir, 'provider')
        await mkdir(dir, { mode: 0o700 })
        await mkdir(stagingDir, { mode: 0o700 })
        let result: Awaited<ReturnType<ImageGenerationBackend['generate']>>
        let image: Awaited<ReturnType<typeof normalizeImage>>
        try {
          result = await this.options.backends[provider]!.generate({
            prompt: args.prompt,
            size: width + 'x' + height,
            quality,
            transparentBackground: transparent,
            referenceImages: references,
            stagingDir,
            signal,
          })
          signal?.throwIfAborted()
          image = await normalizeImage(
            ffmpeg,
            result.bytes,
            dir,
            ratio,
            transparent,
            !!context.cover,
            signal,
          )
        } catch (cause) {
          signal?.throwIfAborted()
          if (
            (cause instanceof Error && cause.name === 'AbortError') ||
            index === ready.length - 1
          )
            throw cause
          continue
        }
        const resolvedModel =
          result.model?.trim() ||
          config.providers[provider]?.model?.trim() ||
          defaultModelByProvider[provider]
        const metadata: GeneratedImageMetadata = {
          provider,
          model: resolvedModel,
          source: result.source,
          ...(context.chatCall ? { chatCall: context.chatCall } : {}),
          ...(context.cover ? { cover: context.cover } : {}),
          prompt: args.prompt,
          ...(result.revisedPrompt
            ? { revisedPrompt: result.revisedPrompt.slice(0, 64000) }
            : {}),
          originalSize: image.originalSize,
          outputSize: { width: image.width, height: image.height },
          canvasAdjustment: image.canvasAdjustment,
          quality,
          aspectRatio: ratio,
          requestedSize: width + 'x' + height,
          transparentBackground: transparent,
          referenceImages: args.referenceImages ?? [],
          createdAt: new Date().toISOString(),
          ...(redrawnFromAssetId ? { redrawnFromAssetId } : {}),
        }
        const output = {
          provider,
          model: resolvedModel,
          width: image.width,
          height: image.height,
          metadata,
          revisedPrompt: metadata.revisedPrompt,
          thumbnail: image.thumbnail,
        }
        if (context.candidateOriginal)
          context.candidateOriginal(result.bytes, metadata)
        if (!snapshot || !expected || context.candidateOriginal)
          return {
            ...output,
            assetId: undefined,
            path: undefined,
            revision: undefined,
          }
        const id = randomUUID()
        const register = (expectedRevision?: number) =>
          this.options.projects.importAssets({
            sessionId: snapshot.sessionId,
            expectedRevision,
            sourcePaths: [image.png],
            source: context.mutationSource ?? 'agent-edit',
            generated: { ...expected, id, metadata, signal },
          })
        // Appending a fresh ID cannot modify existing edits. Retry only that append,
        // preserving the generated bytes and provider authorization across conflicts.
        for (let attempt = 0; ; attempt++) {
          signal?.throwIfAborted()
          let saved: VideoProjectResult
          try {
            saved = await (context.register
              ? context.register(register)
              : register())
          } catch (cause) {
            if (
              !(
                cause instanceof EmperorError &&
                cause.code === 'revision_conflict'
              ) ||
              context.register ||
              attempt >= 7
            )
              throw cause
            checkBinding(
              await this.options.projects.inspect(snapshot.sessionId),
              expected,
            )
            continue
          }
          const asset = saved.project.assets.find((a) => a.id === id)!
          this.options.onProjectChanged?.(snapshot.sessionId, saved.project)
          return {
            ...output,
            assetId: id,
            path: asset.path,
            revision: saved.project.revision,
          }
        }
      }
      return fail('订阅未生成图片。', 'image_generation_failed')
    } finally {
      await rm(job, { recursive: true, force: true })
    }
  }
}
