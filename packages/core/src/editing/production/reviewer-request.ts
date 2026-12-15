import { z } from 'zod'

// Only a recorded edition can be reviewed. The caller cannot choose a file,
// endpoint, credentials, instructions, or an identity for the other viewer.
export const reviewerRequestSchema = z
  .object({
    versionId: z.uuid(),
    autoDirector: z.boolean().optional(),
    includeReferences: z.boolean().optional(),
    phase: z.enum(['blind', 'informed']).optional(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    start: z.number().nonnegative().optional(),
    end: z.number().positive().optional(),
    maxCalls: z.number().int().min(0).max(4).optional(),
    maxCostUsd: z.number().nonnegative().optional(),
  })
  .strict()
export type ReviewerRequest = z.infer<typeof reviewerRequestSchema>
