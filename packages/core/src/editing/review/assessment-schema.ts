import { explanationReview } from './visual-explanation'
import { intentReview } from './intent-schema'
import { z } from 'zod'
export const dimensions = [
  'concept',
  'staging',
  'motion',
  'camera',
  'rhythm',
  'sound',
] as const
const detailText = z.string().trim().min(1).max(600)
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const count = z.number().int().safe().positive()
export const findingsSchema = z
  .array(
    z.strictObject({
      dimension: z.enum(dimensions),
      result: z.enum(['meets', 'below', 'uncertain']),
      at: z.number().nonnegative(),
      detail: detailText,
    }),
  )
  .length(dimensions.length)
  .refine(
    (a) => new Set(a.map((x) => x.dimension)).size === dimensions.length,
    '六项须分别填写',
  )

// The operator's media adapter supplies this outside the generated critique.
// Portions describe disjoint input coverage, excluding decoder pre-roll.
export const viewingReceipt = z.strictObject({
  sessionId: z.uuid(),
  model: detailText,
  calibration: digest,
  viewer: z.uuid(),
  streams: z
    .array(
      z.strictObject({
        sha256: digest,
        kind: z.enum(['audio', 'video']),
        reference: z.number().int().nonnegative().optional(),
        units: count,
        portions: z
          .array(
            z.strictObject({
              start: z.number().nonnegative(),
              end: z.number().positive(),
              first: z.number().int().safe().nonnegative(),
              count,
              context: digest,
            }),
          )
          .min(1)
          .max(2048),
      }),
    )
    .min(2)
    .max(26),
})
export type ViewingReceipt = z.infer<typeof viewingReceipt>
export const panelEvidence = z.strictObject({
  seat: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  receipt: viewingReceipt,
  findings: findingsSchema.optional(),
})
const text = z.string().trim().min(1).max(1600)
const issue = z
  .object({
    at: z.number().finite().nonnegative(),
    severity: z.enum(['required', 'suggestion']),
    observation: text,
    change: text.optional(),
  })
  .strict()

// Reports describe the evidence available to a particular viewer, not a synthetic score.
export const assessmentInput = z
  .object({
    versionId: z.uuid(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    role: z.enum(['independent', 'director']),
    visual: z.enum(['none', 'frames', 'full']),
    audio: z.enum(['none', 'technical', 'listened']),
    summary: text,
    issues: z.array(issue).max(100),
    explanations: z.array(explanationReview).max(100).optional(),
    fallbackReason: text.optional(),
    hostReview: z
      .strictObject({
        intentReviews: z.array(intentReview).max(1024).optional(),
        freshContext: z.literal(true),
        subagent: z.literal(true),
        playback: z
          .array(
            z.strictObject({
              start: z.number().nonnegative(),
              end: z.number().positive(),
              rate: z.literal(1),
              sync: detailText,
            }),
          )
          .min(1)
          .max(4096)
          .optional(),
        changes: z
          .array(
            z.strictObject({
              at: z.number().nonnegative(),
              before: detailText,
              after: detailText,
            }),
          )
          .max(4096)
          .optional(),
        observations: z
          .array(
            z.strictObject({
              at: z.number().finite().nonnegative(),
              kind: z.enum(['video', 'audio', 'frames']),
              detail: detailText,
            }),
          )
          .min(1)
          .max(2048),
      })
      .optional(),
  })
  .strict()

export const comprehension = z.strictObject({
  result: z.enum(['understood', 'missed', 'uncertain']),
  at: z.number().nonnegative(),
  detail: text,
})
export const referenceComparison = z.strictObject({
  index: z.number().int().min(0).max(11),
  at: z.number().nonnegative(),
  detail: text,
  result: z.enum(['meets', 'below', 'uncertain']),
})
export const assessmentRecord = assessmentInput.extend({
  receiptEpoch: z.number().int().nonnegative().optional(),
  hostPrincipal: digest.optional(),
  evidence: z
    .strictObject({
      protocol: z.literal(2).optional(),
      hostSession: digest.optional(),
      panel: panelEvidence.optional(),
      phase: z.enum(['blind', 'informed']).optional(),
      scopeKey: z.string().optional(),
      standardId: z.string().optional(),
      firstLook: z.string().optional(),
      projectStart: z.number().nonnegative().optional(),
      conflicts: z.array(text).optional(),
      understanding: comprehension.optional(),
      comparisons: z.array(referenceComparison).max(12).optional(),
      judgment: z.enum(['meets', 'revise', 'uncertain']).optional(),
      recipientHash: z.string().min(1),
      source: z.enum(['host', 'configured', 'local']),
      start: z.number().nonnegative(),
      end: z.number().positive(),
      media: z.array(
        z.strictObject({
          reference: z.number().int().nonnegative().optional(),
          mime: z.string(),
          sha256: z.string().regex(/^[a-f0-9]{64}$/),
          bytes: z.number().int().positive(),
          units: z.number().int().positive().optional(),
          picturePtsUs: z
            .array(z.number().int().safe().nonnegative())
            .optional(),
          times: z.array(z.number().nonnegative()).optional(),
        }),
      ),
      observations: z.array(
        z.strictObject({
          at: z.number().nonnegative(),
          detail: text,
          kind: z.enum(['audio', 'video', 'frames']),
        }),
      ),
    })
    .optional(),
  reviewer: z.string().min(1),
  submittedAt: z.number().int().nonnegative(),
})
export type Assessment = z.infer<typeof assessmentRecord>
