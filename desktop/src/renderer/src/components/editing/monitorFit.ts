import type { CanvasAspectRatio } from '@emperor/core/editing'
import { formatTimecode } from './editingViewModel'

export interface FittedCanvasBox {
  width: number
  height: number
}

export interface AspectRatioOption {
  value: CanvasAspectRatio
  label: string
  dimensions: string
  glyphWidth: number
  glyphHeight: number
}

export const ASPECT_RATIO_OPTIONS: readonly AspectRatioOption[] = [
  {
    value: '16:9',
    label: '横屏',
    dimensions: '1920 × 1080',
    glyphWidth: 16,
    glyphHeight: 9,
  },
  {
    value: '9:16',
    label: '竖屏',
    dimensions: '1080 × 1920',
    glyphWidth: 9,
    glyphHeight: 16,
  },
  {
    value: '1:1',
    label: '方形',
    dimensions: '1080 × 1080',
    glyphWidth: 13,
    glyphHeight: 13,
  },
  {
    value: '4:3',
    label: '传统',
    dimensions: '1440 × 1080',
    glyphWidth: 15,
    glyphHeight: 11,
  },
  {
    value: '3:4',
    label: '竖版',
    dimensions: '1080 × 1440',
    glyphWidth: 11,
    glyphHeight: 15,
  },
]

export function aspectRatioOption(ratio: CanvasAspectRatio): AspectRatioOption {
  return (
    ASPECT_RATIO_OPTIONS.find((item) => item.value === ratio) ??
    ASPECT_RATIO_OPTIONS[0]!
  )
}

/**
 * Compute the largest integer-pixel box inside `stageWidth × stageHeight`
 * that preserves the exact `canvasWidth : canvasHeight` ratio.
 */
export function fitCanvasBox(
  stageWidth: number,
  stageHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): FittedCanvasBox {
  if (
    stageWidth <= 0 ||
    stageHeight <= 0 ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  )
    return { width: 0, height: 0 }
  const scale = Math.min(stageWidth / canvasWidth, stageHeight / canvasHeight)
  return {
    width: Math.max(1, Math.floor(canvasWidth * scale)),
    height: Math.max(1, Math.floor(canvasHeight * scale)),
  }
}

export function splitTimecodeParts(seconds: number): {
  main: string
  sub: string
} {
  const formatted = formatTimecode(seconds)
  const dot = formatted.lastIndexOf('.')
  if (dot < 0) return { main: formatted, sub: '' }
  return {
    main: formatted.slice(0, dot),
    sub: formatted.slice(dot),
  }
}

export function pipOutlineCss(
  borderWidth: number,
  canvasWidth: number,
  borderColor: string,
): string {
  if (borderWidth <= 0 || canvasWidth <= 0) return 'none'
  const cqw = ((borderWidth / canvasWidth) * 100).toFixed(4)
  return `max(1px, ${cqw}cqw) solid ${borderColor}`
}

// The paint IPC accepts integer pixel widths only. Keep CSS sizing independent.
export function motionRenderWidth(
  height: number,
  ratio: number,
  visibleWidth: number,
) {
  const tierWidth = Math.round(height * ratio)
  if (!Number.isFinite(tierWidth) || !Number.isFinite(visibleWidth))
    throw new RangeError('Invalid motion preview dimensions')
  return Math.max(
    128,
    Math.min(1920, tierWidth, Math.ceil((visibleWidth || 640) / 64) * 64),
  )
}
