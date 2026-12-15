import { z } from 'zod'
import { MAX_MOTION_FRAME } from './motion-constants'
import { MotionEventClock } from './motion-event-clock'

const id = z.string().trim().min(1).max(128)
const frame = z.number().int().min(0).max(MAX_MOTION_FRAME)
const coord = z.number().finite().min(-100_000).max(100_000)
const scale = z.number().finite().min(0.001).max(1000)
const alpha = z.number().min(0).max(1)
export const partAnimationSchema = z.strictObject({
  startFrame: frame.optional(),
  // Signed local offset preserves progress when a movement crosses a cut.
  phaseFrames: z
    .number()
    .min(-MAX_MOTION_FRAME)
    .max(MAX_MOTION_FRAME)
    .optional(),
  easing: z.enum(['linear', 'smooth', 'quintic', 'out-cubic']).optional(),
  dependsOn: z
    .strictObject({
      objectId: id.optional(),
      partId: id,
      event: z.enum(['start', 'end']).optional(),
      offsetFrames: frame,
    })
    .optional(),
  translation: z.strictObject({ x: coord, y: coord }).optional(),
  scale: z.strictObject({ x: scale, y: scale }).optional(),
  opacity: z.strictObject({ from: alpha, to: alpha }).optional(),
  soundClipId: id.optional(),
})
type AnimatablePart = z.infer<typeof partAnimationSchema> & {
  id: string
  rotationDegrees: number
  durationFrames: number
}
type PartObjects = readonly { id: string; parts?: readonly AnimatablePart[] }[]

export const partAnimationPatch = partAnimationSchema.partial().extend({
  dependsOn: partAnimationSchema.shape.dependsOn.unwrap().nullable().optional(),
  startFrame: frame.nullable().optional(),
  soundClipId: id.nullable().optional(),
})
export const partAddress = (objectId: string, partId: string) =>
  JSON.stringify([objectId, partId])
export function hasPartAnimation(part: AnimatablePart) {
  return Object.keys(partAnimationSchema.shape).some(
    (key) => part[key as keyof AnimatablePart] !== undefined,
  )
}
export function partEventStarts(
  objects: PartObjects,
  clock = new MotionEventClock(),
) {
  const byId = new Map<string, AnimatablePart>()
  const all = objects.flatMap((o) =>
    (o.parts ?? []).map((p) => {
      const id = partAddress(o.id, p.id)
      byId.set(id, p)
      return { id, p, objectId: o.id }
    }),
  )
  return clock.resolve(
    all.map(({ id, p, objectId }) => {
      if (p.startFrame !== undefined && p.dependsOn)
        throw Error('部件不能同时使用固定起点和依赖事件。')
      const source =
        p.dependsOn &&
        partAddress(p.dependsOn.objectId ?? objectId, p.dependsOn.partId)
      return {
        id,
        startFrame: p.startFrame,
        dependsOn:
          source && p.dependsOn
            ? {
                partId: source,
                offsetFrames:
                  p.dependsOn.offsetFrames +
                  (p.dependsOn.event === 'end'
                    ? (byId.get(source)?.durationFrames ?? 0)
                    : 0),
              }
            : undefined,
      }
    }),
  )
}
export function samplePartAnimation(
  part: AnimatablePart,
  start: number,
  frame: number,
) {
  const elapsed = frame - start + (part.phaseFrames ?? 0)
  const t = Math.max(0, Math.min(1, elapsed / part.durationFrames))
  const progress =
    part.easing === 'smooth'
      ? t * t * (3 - 2 * t)
      : part.easing === 'quintic'
        ? t * t * t * (t * (t * 6 - 15) + 10)
        : part.easing === 'out-cubic'
          ? 1 - (1 - t) ** 3
          : t
  return {
    startFrame: start,
    visible: elapsed >= 0,
    rotationDegrees: part.rotationDegrees * progress,
    x: (part.translation?.x ?? 0) * progress,
    y: (part.translation?.y ?? 0) * progress,
    scaleX: 1 + ((part.scale?.x ?? 1) - 1) * progress,
    scaleY: 1 + ((part.scale?.y ?? 1) - 1) * progress,
    opacity:
      (part.opacity?.from ?? 1) +
      ((part.opacity?.to ?? 1) - (part.opacity?.from ?? 1)) * progress,
  }
}
export function createPartSampler(
  objects: PartObjects,
  clock = new MotionEventClock(),
) {
  const animated = objects.flatMap((o) =>
    (o.parts ?? [])
      .filter(hasPartAnimation)
      .map((p) => ({ id: partAddress(o.id, p.id), p })),
  )
  if (!animated.length) return undefined
  const starts = partEventStarts(objects, clock)
  return (frame: number) =>
    Object.fromEntries(
      animated.map(({ id, p }) => [
        id,
        samplePartAnimation(p, starts.get(id)!, frame),
      ]),
    )
}
