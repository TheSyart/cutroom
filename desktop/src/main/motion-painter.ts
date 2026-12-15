import { createHash } from 'node:crypto'
import { motionAssetHash } from './motion-paint-input'
import { join } from 'node:path'
import { app } from 'electron'
import {
  type MotionFrameValidationResult,
  type RenderMotionFrameOptions,
} from '@emperor/core/api'
import {
  normalizeMotionMode,
  type MotionCanvasSize,
  type MotionScene,
} from '@emperor/core/editing'
import { MotionSegmentCache } from './motion-segment-cache'
import { analyzePngPixels } from './motion-paint-analysis'
import {
  checkedScene,
  checkSourceFrame,
  MotionRenderInputError,
} from './motion-paint-input'
import { motionSurfaces, type PreviewScope } from './motion-paint-surface'
export { inspectMotionScene, renderPipAssets } from './motion-inspection'
export { MotionRenderInputError } from './motion-paint-input'

let playbackCache: MotionSegmentCache | undefined
export interface PreviewFrameResult {
  bytes: Buffer
  mime: 'image/png' | 'image/jpeg'
}
const previews = new Map<string, Promise<PreviewFrameResult>>()
let previewBytes = 0
const previewSizes = new Map<string, number>()
// A drawing receipt can arrive while a normal preview is painting at Retina resolution.
// Keep just the audited 640px PNGs in RAM; they are never playback or export inputs.
const validatedFrames = new Map<string, Buffer>()
let validatedBytes = 0
function validatedFrameKey(
  scene: MotionScene,
  frame: number,
  workId: string,
  canvas?: MotionCanvasSize,
  assets?: Record<string, string>,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        workId,
        scene,
        frame,
        canvas?.width ?? 1920,
        canvas?.height ?? 1080,
        'all',
        Object.entries(assets ?? {}).sort(([a], [b]) =>
          a < b ? -1 : a > b ? 1 : 0,
        ),
      ]),
    )
    .digest('hex')
}

export function closeMotionPainters() {
  for (const surface of Object.values(motionSurfaces)) surface.close()
  previews.clear()
  previewSizes.clear()
  previewBytes = 0
  validatedFrames.clear()
  validatedBytes = 0
}
interface PreviewOptions extends RenderMotionFrameOptions {
  previewScope?: PreviewScope
  cacheScope?: string
  validatedWorkId?: string
  prefetch?: boolean
  refresh?: boolean
}

export async function previewMotionFrame(
  scene: MotionScene,
  frame: number,
  width: number,
  preflight = false,
  options?: PreviewOptions,
  resolveAssets?: (
    scene: MotionScene,
  ) => Promise<Record<string, string> | undefined>,
): Promise<PreviewFrameResult> {
  if (!Number.isSafeInteger(width) || width < 96 || width > 1920)
    throw new MotionRenderInputError(
      'motion_frame_invalid',
      '无效的动效预览范围。',
    )
  const valid = checkedScene(scene)
  checkSourceFrame(valid, frame)
  if (resolveAssets && valid.assets?.length) {
    const assets = await resolveAssets(valid)
    if (assets) options = { ...options, assets }
  }
  const canvas = options?.canvas ?? { width: 1920, height: 1080 }
  const layerFilter = options?.layerFilter ?? 'all'
  if (
    !options?.previewScope &&
    options?.validatedWorkId &&
    !options.refresh &&
    !options.prefetch &&
    !preflight &&
    layerFilter === 'all'
  ) {
    const png = validatedFrames.get(
      validatedFrameKey(
        valid,
        frame,
        options.validatedWorkId,
        canvas,
        options.assets,
      ),
    )
    if (png) return Promise.resolve({ bytes: png, mime: 'image/png' })
  }
  const normalizedMode = normalizeMotionMode(valid.mode)
  const effectiveBg =
    normalizedMode === 'overlay'
      ? 'transparent'
      : (valid.background ?? valid.designBrief?.palette?.[0] ?? '#121110')
  const useJpeg =
    !options?.previewScope &&
    !preflight &&
    normalizedMode !== 'overlay' &&
    layerFilter !== 'over-pip' &&
    effectiveBg !== 'transparent'
  const assetKey = motionAssetHash(options?.assets)
  const scope = createHash('sha256')
    .update(
      JSON.stringify([
        'painter-continuous-v3',
        options?.outputFps,
        process.versions.chrome,
        options?.previewScope,
        options?.cacheScope,
        valid,
        canvas.width,
        canvas.height,
        layerFilter,
        width,
        useJpeg,
        assetKey,
      ]),
    )
    .digest('hex')
  const key = scope + ':' + frame
  const previous = previews.get(key)
  if (previous && !options?.refresh) return previous
  if (previous) {
    previewBytes -= previewSizes.get(key) ?? 0
    previewSizes.delete(key)
  }
  const surface = preflight
    ? motionSurfaces.validating
    : options?.prefetch
      ? layerFilter === 'over-pip'
        ? motionSurfaces.prefetchForeground
        : motionSurfaces.prefetch
      : width <= 320
        ? motionSurfaces.thumbnails
        : layerFilter === 'over-pip'
          ? motionSurfaces.foreground
          : motionSurfaces.interactive
  const pending = (async () => {
    const disk =
      options?.cacheScope && !options.validatedWorkId && !preflight
        ? (playbackCache ??= new MotionSegmentCache(
            join(
              process.env.CUTROOM_CACHE_DIR || app.getPath('userData'),
              'motion-preview-v1',
            ),
          ))
        : undefined
    const cached = options?.refresh ? undefined : await disk?.get(scope, frame)
    if (cached)
      return {
        bytes: cached,
        mime: useJpeg ? ('image/jpeg' as const) : ('image/png' as const),
      }
    const res = await surface.render(valid, frame, width, undefined, {
      ...options,
      format: useJpeg ? 'jpeg' : 'png',
    })
    if (disk) void disk.put(scope, frame, res.png).catch(() => {})
    return { bytes: res.png, mime: res.mime }
  })()
  previews.set(key, pending)
  void pending.then(
    ({ bytes }) => {
      if (previews.get(key) !== pending) return
      previewSizes.set(key, bytes.length)
      previewBytes += bytes.length
      while (previewBytes > 48 * 1024 * 1024 || previewSizes.size > 512) {
        const oldest = previewSizes.keys().next().value
        if (oldest === undefined) break
        previewBytes -= previewSizes.get(oldest)!
        previewSizes.delete(oldest)
        previews.delete(oldest)
      }
    },
    () => {
      if (previews.get(key) === pending) previews.delete(key)
    },
  )
  return pending
}

export async function validateMotionFrame(
  scene: MotionScene,
  frame: number,
  signal?: AbortSignal,
  options?: {
    canvas?: MotionCanvasSize
    assets?: Record<string, string>
    validatedWorkId?: string
  },
): Promise<MotionFrameValidationResult> {
  const valid = checkedScene(scene)
  checkSourceFrame(valid, frame)
  const res = await motionSurfaces.validating.render(
    valid,
    frame,
    640,
    signal,
    {
      canvas: options?.canvas,
      assets: options?.assets,
      audit: true,
    },
  )
  const { pixelHash, nonEmptyPixels } = analyzePngPixels(res.png)
  signal?.throwIfAborted()
  if (options?.validatedWorkId) {
    const key = validatedFrameKey(
      valid,
      frame,
      options.validatedWorkId,
      options.canvas,
      options.assets,
    )
    validatedBytes -= validatedFrames.get(key)?.length ?? 0
    validatedFrames.delete(key)
    validatedFrames.set(key, res.png)
    validatedBytes += res.png.length
    for (const [oldest, png] of validatedFrames) {
      if (validatedBytes <= 4 * 1024 * 1024 && validatedFrames.size <= 8) break
      validatedBytes -= png.length
      validatedFrames.delete(oldest)
    }
  }
  return {
    pixelHash,
    nonEmptyPixels,
    issues: res.audit?.issues ?? [],
  }
}

// Compare premultiplied colour and alpha at actual phone width. Ignore a
// handful of antialiasing pixels and changes imperceptible at this scale.
export async function exportMotionFrame(
  scene: MotionScene,
  frame: number,
  signal?: AbortSignal,
  options?: RenderMotionFrameOptions,
) {
  const valid = checkedScene(scene)
  checkSourceFrame(valid, frame)
  const canvas = options?.canvas ?? { width: 1920, height: 1080 }
  const res = await motionSurfaces.exporting.render(
    valid,
    frame,
    canvas.width,
    signal,
    options,
  )
  return res.png
}
