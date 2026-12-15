import { z } from 'zod'
const name = z.string().trim().min(1).max(128)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const at = z.number().finite().nonnegative()
const declaration = z.strictObject({
  id: name,
  sceneId: name,
  role: z.enum(['subject', 'decoration']),
  reference: name,
  parts: z.array(name).max(8192).optional(),
  viewPilotId: name,
  views: z.strictObject({ front: at, side: at, back: at }),
})
export const registerObjectsSchema = z.strictObject({
  expectedRevision: z.number().int().nonnegative(),
  preview: z.boolean().optional(),
  objects: z.array(declaration).min(1).max(2048),
})
export const objectRecordSchema = declaration.extend({
  standard: name,
  dependency: hash,
  sha256: hash,
  sourceDigest: hash,
  viewDigest: hash,
})
