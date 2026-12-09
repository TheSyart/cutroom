import { z } from 'zod'

const id = z.string().trim().min(1).max(128)
const linkedIds = z
  .array(id)
  .max(100)
  .refine((keys) => new Set(keys).size === keys.length)
  .optional()
export const narrationBindingSchema = z
  .object({
    segmentId: id,
    scriptText: z.string().trim().min(1).max(2500),
    assetId: id,
    clipId: id,
    subtitleId: id,
    subtitleIds: linkedIds,
    voiceParams: z
      .object({
        provider: id,
        voice: id.optional(),
        rate: z.number().finite().positive().max(500).optional(),
      })
      .strict(),
    pictureClipIds: linkedIds,
    motionSceneIds: linkedIds,
  })
  .strict()

export type NarrationBinding = z.infer<typeof narrationBindingSchema>
