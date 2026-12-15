import { z } from 'zod'
const detail = z.string().trim().min(2).max(600)
export const intentInput = z.strictObject({
  taskId: z.uuid(),
  epoch: z.number().int().nonnegative(),
  expectedRevision: z.number().int().nonnegative(),
  requestId: z.uuid(),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  cue: detail,
  effect: detail,
  reason: detail,
})
export const intentRecord = intentInput.extend({
  sequence: z.number().int().positive(),
  directionVersion: z.number().int().nonnegative(),
})
export const intentReview = z.strictObject({
  requestId: z.uuid(),
  at: z.number().nonnegative(),
  observation: detail,
  confirmed: z.boolean(),
})
export const holdSchema = z.strictObject({
  start: z.number().nonnegative(),
  end: z.number().positive(),
  message: z.string().min(1),
})
