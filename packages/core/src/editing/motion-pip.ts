import type {
  MotionMode,
  MotionPipCrop,
  MotionPipFocus,
  MotionPipSpec,
  MotionScene,
  NormalizedMotionMode,
} from './motion-schema'

export function normalizeMotionMode(mode: MotionMode): NormalizedMotionMode {
  return mode === 'fullscreen' ? 'stage' : mode
}

export interface PixelRect {
  x: number
  y: number
  width: number
  height: number
}

export interface MotionCanvasSize {
  width: number
  height: number
}

export interface ResolvedPipRect extends PixelRect {
  radius: number
  isCircle: boolean
  borderWidth: number
  borderColor: string
  shadow: boolean
}

export interface ResolvedPipFrame {
  visible: boolean
  opacity: number
  /** Progress of morph transition (0 = full talking-head start, 1 = settled PiP). */
  morph: number
  rect: ResolvedPipRect
  /** Settled target rect used for mask generation and safe-zone reservation. */
  targetRect: ResolvedPipRect
  sourceCrop: Required<MotionPipCrop>
  focus: Required<MotionPipFocus>
}

export interface MotionSafeZones {
  canvas: MotionCanvasSize
  subtitleZone: PixelRect | null
  pipZone: PixelRect | null
  contentZone: PixelRect
}

export function defaultMotionPip(
  preset: MotionPipSpec['preset'] = 'right-portrait',
): MotionPipSpec {
  return {
    preset,
    placement: preset === 'right-portrait' ? 'right' : 'bottom-right',
    sourceCrop: { top: 0, bottom: 0, left: 0, right: 0 },
    focus: { x: 0.5, y: 0.35, zoom: 1 },
    borderWidth: 2,
    borderColor: '#ffffff24',
    shadow: true,
    transition: { kind: 'morph', inFrames: 12, outFrames: 12 },
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function expoOut(t: number): number {
  const x = clamp(t, 0, 1)
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x)
}

function cubicInOut(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function even(value: number, min = 2): number {
  return Math.max(min, Math.round(value / 2) * 2)
}

/**
 * Resolve settled PiP rectangle in canvas design pixels.
 * Battle-tested defaults derived from the reference studio projects:
 * - `right-portrait` on 1920x1080 -> x:1378, y:108, w:486, h:864, r:28 (9:16 right card)
 * - `corner-card` -> compact 3:4 / 5:7 rounded card above bottom subtitle safe band
 * - `circle` -> compact circular speaker window with generous stage area
 */
export function resolveMotionPipRect(
  pip: MotionPipSpec,
  canvas: MotionCanvasSize = { width: 1920, height: 1080 },
): ResolvedPipRect {
  const { width: W, height: H } = canvas
  const landscape = W >= H
  const placement =
    pip.placement ??
    (pip.preset === 'right-portrait' ? 'right' : 'bottom-right')
  const borderWidth = pip.borderWidth ?? 2
  const borderColor = pip.borderColor ?? '#ffffff24'
  const shadow = pip.shadow ?? true
  const subBand = Math.round(H * (landscape ? 0.145 : 0.115))
  const padX = Math.round(W * 0.03)
  const padY = Math.round(H * 0.05)

  let x = 0
  let y = 0
  let width = 0
  let height = 0
  let radius = 0
  let isCircle = false

  if (
    pip.preset === 'custom' &&
    pip.x !== undefined &&
    pip.y !== undefined &&
    pip.width !== undefined &&
    pip.height !== undefined
  ) {
    width = even(W * pip.width)
    height = even(H * pip.height)
    x = Math.round(clamp(W * pip.x, 0, Math.max(0, W - width)))
    y = Math.round(clamp(H * pip.y, 0, Math.max(0, H - height)))
    radius = Math.round(pip.borderRadius ?? Math.min(width, height) * 0.06)
  } else if (pip.preset === 'circle') {
    isCircle = true
    const diameter = even(Math.min(W, H) * (landscape ? 0.275 : 0.29))
    width = diameter
    height = diameter
    radius = Math.round(diameter / 2)
    if (placement === 'top-left' || placement === 'left') {
      x = padX
      y = padY
    } else if (placement === 'top-right') {
      x = W - padX - width
      y = padY
    } else if (placement === 'bottom-left') {
      x = padX
      y = H - subBand - height
    } else {
      x = W - padX - width
      y = H - subBand - height
    }
  } else if (pip.preset === 'corner-card') {
    if (landscape) {
      width = even(W * 0.2)
      height = even(width * (4 / 3))
    } else {
      width = even(W * 0.32)
      height = even(width * (4 / 3))
    }
    radius = Math.round(pip.borderRadius ?? Math.min(width, height) * 0.075)
    if (placement === 'top-left' || placement === 'left') {
      x = padX
      y = padY
    } else if (placement === 'top-right') {
      x = W - padX - width
      y = padY
    } else if (placement === 'bottom-left') {
      x = padX
      y = H - subBand - height
    } else {
      x = W - padX - width
      y = H - subBand - height
    }
  } else {
    // 'right-portrait' (proven studio layout from Vibe Coding / 与小C书 / OpenAI v4)
    if (landscape) {
      // Exact studio proportion: 486x864 on 1920x1080 (9:16 portrait card on right/left)
      height = even(H * 0.8)
      width = even(Math.min(height * (9 / 16), W * 0.28))
      y = Math.round((H - height) / 2)
      const sidePad = Math.round(W * 0.029)
      x =
        placement === 'left' ||
        placement === 'bottom-left' ||
        placement === 'top-left'
          ? sidePad
          : W - sidePad - width
      radius = Math.round(pip.borderRadius ?? Math.round(width * 0.058))
    } else {
      // On portrait 9:16 canvases, place speaker card cleanly in top-right or bottom-right above captions
      width = even(W * 0.34)
      height = even(width * (4 / 3))
      x =
        placement === 'left' ||
        placement === 'bottom-left' ||
        placement === 'top-left'
          ? padX
          : W - padX - width
      y =
        placement === 'bottom-left' || placement === 'bottom-right'
          ? H - subBand - height
          : padY
      radius = Math.round(pip.borderRadius ?? Math.round(width * 0.07))
    }
  }

  return {
    x: clamp(x, 0, Math.max(0, W - width)),
    y: clamp(y, 0, Math.max(0, H - height)),
    width,
    height,
    radius: isCircle
      ? Math.round(width / 2)
      : clamp(radius, 0, Math.floor(Math.min(width, height) / 2)),
    isCircle,
    borderWidth,
    borderColor,
    shadow,
  }
}

/** Resolve active sourceCrop & focus at a given local scene frame (supports multi-segment framing). */
export function resolveMotionPipFraming(
  pip: MotionPipSpec,
  localFrame: number,
): { sourceCrop: Required<MotionPipCrop>; focus: Required<MotionPipFocus> } {
  let activeFocus = pip.focus
  let activeCrop = pip.sourceCrop
  if (pip.framingSegments?.length) {
    const sorted = [...pip.framingSegments].sort(
      (a, b) => a.startFrame - b.startFrame,
    )
    for (const seg of sorted) {
      if (localFrame >= seg.startFrame) {
        activeFocus = seg.focus
        if (seg.sourceCrop) activeCrop = seg.sourceCrop
      } else {
        break
      }
    }
  }
  return {
    sourceCrop: {
      top: activeCrop?.top ?? 0,
      bottom: activeCrop?.bottom ?? 0,
      left: activeCrop?.left ?? 0,
      right: activeCrop?.right ?? 0,
    },
    focus: {
      x: activeFocus?.x ?? 0.5,
      y: activeFocus?.y ?? 0.35,
      zoom: activeFocus?.zoom ?? 1,
    },
  }
}

/**
 * Compute pixel-identical PiP frame geometry for both live EditorPreview and FFmpeg export.
 */
export function resolveMotionPipFrame(
  scene: MotionScene,
  localFrame: number,
  canvas: MotionCanvasSize = { width: 1920, height: 1080 },
): ResolvedPipFrame | null {
  if (normalizeMotionMode(scene.mode) !== 'stage_pip' || !scene.pip) return null
  const pip = scene.pip
  const targetRect = resolveMotionPipRect(pip, canvas)
  const { sourceCrop, focus } = resolveMotionPipFraming(pip, localFrame)
  const transition = pip.transition ?? {
    kind: 'morph' as const,
    inFrames: 12,
    outFrames: 12,
  }
  const offset = Math.max(0, localFrame - scene.sourceInFrame)
  const total = Math.max(1, scene.durationFrames)
  const remaining = Math.max(0, total - 1 - offset)

  let progress = 1
  if (transition.kind !== 'cut') {
    if (transition.inFrames > 0 && offset < transition.inFrames) {
      progress = Math.min(progress, offset / transition.inFrames)
    }
    if (transition.outFrames > 0 && remaining < transition.outFrames) {
      progress = Math.min(progress, remaining / transition.outFrames)
    }
  }
  const eased =
    transition.kind === 'morph' ? cubicInOut(progress) : expoOut(progress)

  // Starting rectangle for 'morph': centered portrait/video block on the canvas
  const startWidth = even(Math.min(canvas.width, canvas.height * (9 / 16)))
  const startHeight = canvas.height
  const startX = Math.round((canvas.width - startWidth) / 2)
  const startY = 0

  let rect = { ...targetRect }
  let opacity = 1

  if (transition.kind === 'morph' && eased < 1) {
    rect = {
      ...targetRect,
      x: Math.round(startX + (targetRect.x - startX) * eased),
      y: Math.round(startY + (targetRect.y - startY) * eased),
      width: even(startWidth + (targetRect.width - startWidth) * eased),
      height: even(startHeight + (targetRect.height - startHeight) * eased),
      radius: Math.round(targetRect.radius * eased),
    }
  } else if (transition.kind === 'scale-fade' && eased < 1) {
    const scale = 0.88 + 0.12 * eased
    const w = even(targetRect.width * scale)
    const h = even(targetRect.height * scale)
    rect = {
      ...targetRect,
      x: Math.round(targetRect.x + (targetRect.width - w) / 2),
      y: Math.round(targetRect.y + (targetRect.height - h) / 2),
      width: w,
      height: h,
    }
    opacity = eased
  } else if (transition.kind === 'slide' && eased < 1) {
    const fromRight = targetRect.x >= canvas.width / 2
    const shift = Math.round((fromRight ? 1 : -1) * (1 - eased) * 140)
    rect = {
      ...targetRect,
      x: targetRect.x + shift,
    }
    opacity = eased
  }

  return {
    visible: opacity > 0.01,
    opacity,
    morph: eased,
    rect,
    targetRect,
    sourceCrop,
    focus,
  }
}

/**
 * Compute source video pixel crop box matching cover + sourceCrop + focus.
 * Guarantees faces remain centered inside the PiP window without mirroring or stretching.
 */
export function resolvePipSourceCropBox(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  sourceCrop: Required<MotionPipCrop>,
  focus: Required<MotionPipFocus>,
): PixelRect {
  const usableX = Math.round(sourceWidth * sourceCrop.left)
  const usableY = Math.round(sourceHeight * sourceCrop.top)
  const usableW = Math.max(
    2,
    Math.round(sourceWidth * (1 - sourceCrop.left - sourceCrop.right)),
  )
  const usableH = Math.max(
    2,
    Math.round(sourceHeight * (1 - sourceCrop.top - sourceCrop.bottom)),
  )
  const targetAspect = targetWidth / Math.max(1, targetHeight)
  const usableAspect = usableW / Math.max(1, usableH)
  const zoom = clamp(focus.zoom, 1, 2.5)

  let cropW = usableW
  let cropH = usableH
  if (usableAspect > targetAspect) {
    cropH = usableH / zoom
    cropW = cropH * targetAspect
  } else {
    cropW = usableW / zoom
    cropH = cropW / targetAspect
  }
  cropW = Math.min(usableW, even(cropW))
  cropH = Math.min(usableH, even(cropH))

  const centerX = usableX + usableW * clamp(focus.x, 0, 1)
  const centerY = usableY + usableH * clamp(focus.y, 0, 1)
  const x = Math.round(
    clamp(centerX - cropW / 2, usableX, usableX + usableW - cropW),
  )
  const y = Math.round(
    clamp(centerY - cropH / 2, usableY, usableY + usableH - cropH),
  )
  return { x, y, width: cropW, height: cropH }
}

/**
 * Return exact safe zones (contentZone, pipZone, subtitleZone) for sandbox injection & DOM audit.
 */
export function resolveMotionZones(
  scene: MotionScene,
  canvas: MotionCanvasSize = { width: 1920, height: 1080 },
): MotionSafeZones {
  const { width: W, height: H } = canvas
  const landscape = W >= H
  const padX = Math.round(W * 0.033)
  const padY = Math.round(H * 0.05)
  const subH = Math.round(H * (landscape ? 0.145 : 0.115))
  const subtitleZone: PixelRect | null = scene.hideProjectCaptions
    ? null
    : {
        x: Math.round(W * 0.04),
        y: H - subH,
        width: Math.round(W * 0.92),
        height: subH,
      }
  const normalized = normalizeMotionMode(scene.mode)
  const pipRect =
    normalized === 'stage_pip' && scene.pip
      ? resolveMotionPipRect(scene.pip, canvas)
      : null
  const pipZone: PixelRect | null = pipRect
    ? {
        x: pipRect.x,
        y: pipRect.y,
        width: pipRect.width,
        height: pipRect.height,
      }
    : null

  let contentX = padX
  let contentW = W - padX * 2
  const contentY = padY
  const contentH = H - padY - (subtitleZone ? subH : padY)

  if (pipZone && landscape && scene.pip?.preset === 'right-portrait') {
    const gap = Math.round(W * 0.025)
    if (pipZone.x > W / 2) {
      contentW = Math.max(200, pipZone.x - gap - contentX)
    } else {
      contentX = pipZone.x + pipZone.width + gap
      contentW = Math.max(200, W - padX - contentX)
    }
  }

  return {
    canvas,
    subtitleZone,
    pipZone,
    contentZone: {
      x: contentX,
      y: contentY,
      width: contentW,
      height: contentH,
    },
  }
}

export function rectsOverlapArea(a: PixelRect, b: PixelRect): number {
  const x = Math.max(
    0,
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
  )
  const y = Math.max(
    0,
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  )
  return x * y
}
