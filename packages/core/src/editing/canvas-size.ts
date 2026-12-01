export type CanvasAspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | '3:4'
export type CanvasBackdrop = 'solid' | 'blur'

export const CANVAS_ASPECT_RATIOS = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '3:4',
] as const

export const CANVAS_ASPECT_PRESETS: Record<
  CanvasAspectRatio,
  { width: number; height: number }
> = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '4:3': { width: 1440, height: 1080 },
  '3:4': { width: 1080, height: 1440 },
}

export interface ResolvedCanvasSize {
  width: number
  height: number
  aspectRatio: CanvasAspectRatio
  backdrop: CanvasBackdrop
}

export function resolveCanvasSize(
  canvas?: {
    aspectRatio?: CanvasAspectRatio
    width?: number
    height?: number
    backdrop?: CanvasBackdrop
  } | null,
): ResolvedCanvasSize {
  const aspectRatio: CanvasAspectRatio = canvas?.aspectRatio ?? '16:9'
  const preset = CANVAS_ASPECT_PRESETS[aspectRatio]
  const width =
    canvas?.width !== undefined
      ? Math.max(360, Math.round(canvas.width / 2) * 2)
      : preset.width
  const height =
    canvas?.height !== undefined
      ? Math.max(360, Math.round(canvas.height / 2) * 2)
      : preset.height
  return {
    width,
    height,
    aspectRatio,
    backdrop: canvas?.backdrop ?? 'solid',
  }
}

export interface SceneCanvasFit {
  authoredWidth: number
  authoredHeight: number
  scale: number
  offsetX: number
  offsetY: number
}

const STANDARD_CANVASES = CANVAS_ASPECT_RATIOS.map(
  (ratio) => CANVAS_ASPECT_PRESETS[ratio],
).sort((a, b) => a.width * a.height - b.width * b.height)

/**
 * Infer a motion scene's authored coordinate space when a project switches
 * aspect ratios after authoring (e.g. 9:16 1080×1920 scenes viewed in 4:3 or
 * 16:9). Scales `#stage` uniformly with contain-centering so bottom/side
 * elements are never clipped off the target viewport.
 */
export function resolveSceneAuthoredCanvas(
  objects: readonly {
    bounds: { x: number; y: number; width: number; height: number }
  }[],
  target: { width: number; height: number },
): SceneCanvasFit {
  let maxRight = 0
  let maxBottom = 0
  for (const obj of objects) {
    maxRight = Math.max(maxRight, obj.bounds.x + obj.bounds.width)
    maxBottom = Math.max(maxBottom, obj.bounds.y + obj.bounds.height)
  }
  if (maxRight <= target.width + 2 && maxBottom <= target.height + 2) {
    return {
      authoredWidth: target.width,
      authoredHeight: target.height,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    }
  }
  const matched = STANDARD_CANVASES.find(
    (preset) => maxRight <= preset.width + 2 && maxBottom <= preset.height + 2,
  )
  const authoredWidth = matched
    ? matched.width
    : Math.max(target.width, Math.ceil(maxRight))
  const authoredHeight = matched
    ? matched.height
    : Math.max(target.height, Math.ceil(maxBottom))
  const scale = Math.min(
    target.width / authoredWidth,
    target.height / authoredHeight,
  )
  const offsetX =
    Math.round(((target.width - authoredWidth * scale) / 2) * 100) / 100
  const offsetY =
    Math.round(((target.height - authoredHeight * scale) / 2) * 100) / 100
  return { authoredWidth, authoredHeight, scale, offsetX, offsetY }
}
