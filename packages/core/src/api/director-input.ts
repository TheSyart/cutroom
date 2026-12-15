import { z } from 'zod'
import { adoptAction, recoverAction } from '../editing/production/schema'
import { transferAction } from '../editing/production/transfer'
import { sessionLogIdSchema } from './operations/ids'

// Manual calls never accept a project path, draft target, replacement clip,
// assessment, transfer of task ownership, or an Agent's authorization.
const sessionId = sessionLogIdSchema
const write = { sessionId, expectedRevision: z.number().int().nonnegative() }
const [pack, verify, copy, migrate] = transferAction.options
export const directorInput = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('status'), sessionId }),
  adoptAction.extend(write),
  recoverAction.extend(write),
  z.strictObject({
    ...write,
    kind: z.literal('review'),
    pilotIds: z
      .array(adoptAction.shape.pilotId)
      .max(512)
      .refine((ids) => new Set(ids).size === ids.length)
      .optional(),
  }),
  z.strictObject({
    ...write,
    kind: z.literal('confirmViewing'),
    versionId: z.uuid(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  pack.extend(write),
  verify.extend(write),
  copy.extend(write),
  migrate.extend(write),
])
export type DirectorInput = z.infer<typeof directorInput>
