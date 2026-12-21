import { z } from 'zod'
import {
  captionHighlightSchema,
  validCaptionHighlight,
} from '../caption-highlight'

const id = z.string().trim().min(1).max(128)
const time = z.number().min(0).max(86400)
const ids = z
  .array(id)
  .max(256)
  .refine((list) => new Set(list).size === list.length)
const caption = z
  .strictObject({
    id,
    start: time,
    end: time,
    text: z.string().trim().min(1).max(500),
    highlight: captionHighlightSchema.optional(),
  })
  .refine((x) => x.end > x.start && validCaptionHighlight(x))

// Absolute project time stays outside the plan. Captions and action starts
// are measured from the first sample of the replacement, in seconds.
export const retimePlan = z
  .strictObject({
    mode: z.enum(['ripple', 'fixed']),
    elasticHoldId: id.optional(),
    protectedIds: ids.optional(),
    captions: z
      .strictObject({
        replaceIds: ids,
        cues: z.array(caption).max(256),
        rebind: z
          .array(z.strictObject({ from: id, to: id }))
          .max(256)
          .optional(),
      })
      .optional(),
    onsets: z
      .array(z.strictObject({ id, at: time }))
      .max(256)
      .optional(),
    narration: z
      .strictObject({
        segmentId: id,
        assetId: id,
        at: time,
        subtitleIds: ids.refine((list) => list.length > 0),
      })
      .optional(),
  })
  .refine((plan) => !plan.elasticHoldId || plan.mode === 'fixed')
export type RetimePlan = z.infer<typeof retimePlan>
