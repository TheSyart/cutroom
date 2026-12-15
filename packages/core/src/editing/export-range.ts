import { z } from 'zod'
import { EmperorError } from '../errors'
import { mixSampleAt, outputFrameRange, type ExportFps } from './timebase'

export const reviewRangeSchema = z
  .strictObject({
    start: z.number().finite().nonnegative(),
    end: z.number().finite().positive(),
    handles: z.number().finite().nonnegative().optional(),
    maxDimension: z.number().int().min(96).max(8192).optional(),
  })
  .refine(({ start, end }) => start < end, '审片终点必须晚于起点。')

export type ReviewRange = z.infer<typeof reviewRangeSchema>
export interface ReviewFrameRange {
  startFrame: number
  endFrame: number
  fps: ExportFps
}

/** Handles and the core selection share the full film's presentation clock. */
export function resolveReviewRange(
  input: ReviewRange,
  duration: number,
  fps: ExportFps,
): ReviewFrameRange {
  const { start, end, handles = 0 } = reviewRangeSchema.parse(input)
  const core = outputFrameRange(start, Math.min(duration, end), fps)
  if (core.startFrame >= core.endFrame)
    throw new EmperorError('所选审片区间没有可见画面。', 'invalid_export_range')
  return {
    ...outputFrameRange(
      Math.max(0, start - handles),
      Math.min(duration, end + handles),
      fps,
    ),
    fps,
  }
}

/** Trim the finished mix, keeping ducking, fades and master gain on the full-film clock. */
export function trimReviewAudio(
  input: string,
  { startFrame, endFrame, fps }: ReviewFrameRange,
) {
  const start = mixSampleAt(startFrame / fps)
  const end = mixSampleAt(endFrame / fps)
  return `${input}atrim=start_sample=${start}:end_sample=${end},asetpts=PTS-STARTPTS[reviewaudio]`
}
