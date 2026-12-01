export const MOTION_AUTHOR_FPS = 30
export const DEFAULT_PROJECT_FPS = 30
export const SUPPORTED_EXPORT_FPS = [24, 25, 30, 50, 60] as const

export type ExportFps = (typeof SUPPORTED_EXPORT_FPS)[number]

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
