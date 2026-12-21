import { z } from 'zod'

const seconds = z.number().finite().min(0).max(86400)
const interval = z.strictObject({ startSec: seconds, endSec: seconds })
const word = interval.extend({ text: z.string().max(2500) })
const id = z.string().trim().min(1).max(128)
export const shortenPausesSchema = z.strictObject({
  assetId: id,
  removals: z.array(interval).min(1).max(32),
})
export type PauseRequest = z.infer<typeof shortenPausesSchema>

// A take belongs to one project. Keep timing separate from the approved caption text.
// No credentials, vendor payloads, file paths or audition claims are persisted here.
export const narrationTakeSchema = z.strictObject({
  text: z.string().min(1).max(2500),
  effectiveVoice: id.nullable(),
  voiceResourceId: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  speechRateMultiplier: z.number().positive().max(500).optional(),
  pitchMultiplier: z.number().positive().max(500).optional(),
  instruct: z.string().max(1000).optional(),
  ignoredParams: z.array(z.string().max(128)).max(64).optional(),
  timestampStatus: z.enum([
    'word_timestamps',
    'srt_subtitles',
    'disabled',
    'unavailable',
  ]),
  wordTimestamps: z.array(word).max(4000).optional(),
  edit: z
    .strictObject({
      sourceAssetId: id,
      sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
      sampleRate: z.number().int().positive(),
      fadeFrames: z.number().int().positive(),
      removedFrames: z.number().int().positive(),
      removals: z.array(interval).min(1).max(32),
    })
    .optional(),
})
export type NarrationTake = z.infer<typeof narrationTakeSchema>
