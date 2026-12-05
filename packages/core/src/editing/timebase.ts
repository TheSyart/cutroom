export const MOTION_AUTHOR_FPS = 30
export const DEFAULT_PROJECT_FPS = 30
export const SUPPORTED_EXPORT_FPS = [24, 25, 30, 50, 60] as const

export type ExportFps = (typeof SUPPORTED_EXPORT_FPS)[number]

/** First sampled frame in a half-open timeline range, stable at computed frame boundaries. */
export function firstOutputFrame(seconds: number, fps: number): number {
  return Math.ceil(seconds * fps - 1e-8)
}

export function coversOutputFrame(duration: number, fps: number): boolean {
  return duration * fps >= 1 - 1e-8
}

export function framesToSeconds(
  frames: number,
  fps: number = MOTION_AUTHOR_FPS,
): number {
  return frames / fps
}

export function secondsToFrames(
  seconds: number,
  fps: number = MOTION_AUTHOR_FPS,
): number {
  return Math.round(seconds * fps)
}

export function parseFrameRate(raw: string | undefined): number {
  if (!raw) return NaN
  const [num, den] = raw.split('/').map(Number)
  if (num === undefined || !Number.isFinite(num)) return NaN
  if (den === undefined) return num
  return den > 0 ? num / den : NaN
}
