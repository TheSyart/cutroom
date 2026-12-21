import { z } from 'zod'

const second = z.number().finite().nonnegative().max(86_400)
const interval = { start: second, end: second }
const ordered = (r: { start: number; end: number }) => r.end > r.start
const unique = (s: string[]) => new Set(s).size === s.length
export const referencePlanSchema = z
  .object({
    // Persist the registered asset's portable project path, never its external source.
    referencePath: z
      .string()
      .trim()
      .min(1)
      .max(4096)
      .refine(
        (path) =>
          !/[\\:]/.test(path) &&
          Array.from(path).every((c) => c.charCodeAt(0) >= 32) &&
          path.split('/').every((part) => part && !part.startsWith('.')),
      ),
    timeRange: z.object(interval).strict().refine(ordered),
    dimensions: z
      .array(z.enum(['camera', 'captions', 'pacing', 'motion']))
      .min(1)
      .max(4)
      .refine(unique),
    targetScope: z
      .object({
        ...interval,
        clipIds: z
          .array(z.string().trim().min(1).max(128))
          .min(1)
          .max(100)
          .refine(unique)
          .optional(),
      })
      .strict()
      .refine(ordered),
    preservedElements: z
      .array(
        z.enum(['captions', 'palette', 'audio', 'camera', 'motion', 'pacing']),
      )
      .max(6)
      .refine(unique),
  })
  .strict()
  .refine(
    (p) => !p.dimensions.some((d) => p.preservedElements.includes(d)),
    '同一项不能同时指定为借鉴和保持。',
  )
export type ReferencePlan = z.infer<typeof referencePlanSchema>
export const setReferencePlanSchema = z
  .object({
    type: z.literal('setReferencePlan'),
    plan: referencePlanSchema.nullable(),
  })
  .strict()
  .describe(
    'Submit the reference plan and edit commands in one batch. Send plan=null alone to end the plan and restore the full edit scope.',
  )

interface ReferenceWorkspace {
  readonly assets: readonly {
    id: string
    kind: string
    path: string
    duration: number | null
  }[]
  readonly referencePlan?: ReferencePlan
}

export function referenceReadback(
  project: ReferenceWorkspace,
  assetOffset = 0,
) {
  const referenceVideos = project.assets
    .slice(assetOffset, assetOffset + 80)
    .filter((a) => a.kind === 'video')
    .map((a) => ({
      assetId: a.id,
      referencePath: a.path,
      duration: a.duration,
    }))
  const plan = project.referencePlan
  const source =
    plan &&
    project.assets.find(
      (a) => a.kind === 'video' && a.path === plan.referencePath,
    )
  return {
    referenceVideos,
    referencePlan: plan ?? null,
    referenceComparison:
      plan && source
        ? {
            reference: {
              assetId: source.id,
              start: plan.timeRange.start,
              end: plan.timeRange.end,
            },
            target: plan.targetScope,
          }
        : null,
  }
}
