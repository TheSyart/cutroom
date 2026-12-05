import { z } from 'zod'

export const playbackHeightSchema = z.union([
  z.literal(540),
  z.literal(720),
  z.literal(1080),
])
export const previewQualitySchema = z.union([
  z.literal('auto'),
  playbackHeightSchema,
])
export type PlaybackHeight = z.infer<typeof playbackHeightSchema>
export type PreviewQuality = z.infer<typeof previewQualitySchema>

/** Keep the same landscape/portrait budget while respecting the source aspect ratio. */
export function proxyLongEdge(height: PlaybackHeight): number {
  return Math.round((height * 16) / 9)
}
