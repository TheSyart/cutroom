/** Persisted motion coordinates are always expressed in these units per second. */
export const MOTION_AUTHOR_FPS = 30
export const DEFAULT_PROJECT_FPS = 30
export const SUPPORTED_EXPORT_FPS = [24, 25, 30, 48, 50, 60] as const

export type ExportFps = (typeof SUPPORTED_EXPORT_FPS)[number]

/** First sampled frame in a half-open timeline range, stable at computed frame boundaries. */
export function firstOutputFrame(seconds: number, fps: number): number {
  return Math.ceil(seconds * fps - 1e-8) + 0 // Normalize negative zero at the origin.
}

/** Project each edge independently: adjacent windows share the same boundary. */
export function outputFrameRange(start: number, end: number, fps: number) {
  return {
    startFrame: firstOutputFrame(start, fps),
    endFrame: firstOutputFrame(end, fps),
  }
}

export function outputFrameForMotion(frame: number, fps: number): number {
  return firstOutputFrame(frame / MOTION_AUTHOR_FPS, fps)
}

export const MIX_SAMPLE_RATE = 48_000

/** Round absolute positions only. Rounding clip lengths separately can duplicate a sample at a cut. */
export function mixSampleAt(seconds: number): number {
  return Math.round(seconds * MIX_SAMPLE_RATE)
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
