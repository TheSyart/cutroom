import { z } from 'zod'
import { EmperorError } from '../errors'

// Editorial assessments are recorded separately from provider receipts, placements
// and independent film reviews. A pass is valid only for these exact bytes.
export const resourceReview = z.strictObject({
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  verdict: z.enum(['passed', 'rejected']),
  reusable: z.boolean(),
  views: z
    .strictObject({
      front: z.string().trim().min(3).max(500),
      side: z.string().trim().min(3).max(500),
      back: z.string().trim().min(3).max(500),
    })
    .optional(),
  evidence: z.string().trim().min(1).max(1600),
})
export type ResourceReview = z.infer<typeof resourceReview>
export function reviewStatus(review?: ResourceReview) {
  if (!review) return 'pending'
  if (review.verdict === 'rejected') return 'rejected'
  return review.reusable ? 'passed' : 'project_only'
}
export function verifyReview(review: ResourceReview, sha256: string) {
  if (resourceReview.parse(review).sha256 !== sha256)
    throw new EmperorError(
      '审核证据与当前原件摘要不符。',
      'resource_review_stale',
    )
}
export const logoInfo = z
  .strictObject({
    sourceUrl: z.url({ protocol: /^https?$/ }).refine((s) => {
      const url = new URL(s)
      return !url.username && !url.password
    }),
    variant: z.enum(['original', 'transparent', 'palette']),
    originalResourceId: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    colors: z
      .array(z.string().regex(/^#[0-9a-f]{6}$/i))
      .max(32)
      .optional(),
  })
  .refine(
    (x) =>
      (x.variant === 'original') === !x.originalResourceId &&
      (x.variant !== 'palette' || !!x.colors?.length),
  )
export type LogoInfo = z.infer<typeof logoInfo>
