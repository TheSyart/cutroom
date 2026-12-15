import { z } from 'zod'
import { motionPartSchema } from '../motion-schema'
import { hash } from './recipe'
// Store only declarative motion. No selectors, user content, code, URLs or asset IDs survive extraction.
const part = motionPartSchema
  .omit({
    id: true,
    name: true,
    selector: true,
    soundClipId: true,
    dependsOn: true,
    previewBounds: true,
  })
  .strict()
const schema = z.strictObject({
  schema: z.literal(1),
  engine: z.literal('cutroom-native'),
  runtime: z.literal('parts-2'),
  durationFrames: z.number().int().min(3).max(1080),
  parts: z.array(part).min(1).max(8),
})
export type Package = z.infer<typeof schema>
export function validatePackage(data: unknown) {
  const p = schema.parse(data)
  if (
    !p.parts.every(
      (a) => (a.startFrame ?? 0) + a.durationFrames <= p.durationFrames,
    ) ||
    !p.parts.some(
      (a) =>
        a.rotationDegrees ||
        a.translation?.x ||
        a.translation?.y ||
        (a.scale && (a.scale.x !== 1 || a.scale.y !== 1)) ||
        (a.opacity && a.opacity.from !== a.opacity.to),
    )
  )
    throw Error('no_portable_motion')
  return { p, version: hash(JSON.stringify(p)) }
}
