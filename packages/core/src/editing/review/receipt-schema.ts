import { z } from 'zod'
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const index = z.number().int().nonnegative()
const track = z.strictObject({
  kind: z.enum(['video', 'audio', 'image']),
  first: index,
  count: index.positive(),
  sha256: hash,
})
const portion = z.strictObject({
  start: z.number().nonnegative(),
  end: z.number().positive(),
  tracks: z.array(track).min(1).max(2),
  confirmedAt: index.optional(),
  challengeHash: hash.optional(),
})
export const receiptSchema = z.strictObject({
  jobId: z.uuid(),
  taskId: z.uuid(),
  epoch: index,
  directionVersion: index,
  reviewer: hash,
  subjectId: z.uuid(),
  sha256: hash,
  source: z.enum(['host', 'mcp']),
  duration: z.number().positive(),
  kinds: z.array(track.shape.kind).min(1).max(2),
  windows: z.array(portion).min(1),
})
export const receiptReadSchema = z.strictObject({
  subjectId: z.uuid(),
  sha256: hash,
  action: z.enum(['claim', 'read', 'confirm', 'status']),
  window: index.optional(),
  received: z.array(hash).min(1).max(76).optional(),
})
export type Receipt = z.infer<typeof receiptSchema>
export type ReceivedWindows = Receipt['windows']
