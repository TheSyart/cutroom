import { z } from 'zod'
import { MAX_MOTION_FRAME } from './motion-constants'
import { motionEventStarts } from './motion-event-clock'

const id = z.string().trim().min(1).max(128)
const scalar = z.number().finite().min(-100000).max(100000)
const size = z.number().positive().max(100000)
const unit = z.number().min(0).max(1)
const color = z.string().regex(/^#[a-f0-9]{6}$/i)
const frame = z.number().int().min(0).max(MAX_MOTION_FRAME)
const pair = z.tuple([scalar, scalar])
const vector = z.tuple([scalar, scalar, scalar])
const easing = z.enum(['linear', 'smooth', 'hold'])
const keys = <T extends z.ZodType<{ frame: number }>>(entry: T) =>
  z
    .array(entry)
    .min(1)
    .max(512)
    .refine(
      (list) =>
        list.every((key, i) => i === 0 || key.frame > list[i - 1]!.frame),
      '关键帧必须严格递增。',
    )

const primitive = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('box'),
      size: z.tuple([size, size, size]),
    }),
    z.strictObject({
      kind: z.literal('cylinder'),
      top: size,
      bottom: size,
      height: size,
      open: z.boolean().optional(),
    }),
    z.strictObject({ kind: z.literal('sphere'), radius: size }),
    z.strictObject({
      kind: z.literal('lathe'),
      profile: z
        .array(z.tuple([z.number().nonnegative().max(100000), scalar]))
        .min(2)
        .max(64),
    }),
    z.strictObject({
      kind: z.literal('extrude'),
      outline: z.array(pair).min(3).max(128),
      depth: size,
    }),
    z.strictObject({
      kind: z.literal('lowpoly-mesh'),
      vertices: z.array(vector).min(3).max(4096),
      indices: z.array(z.number().int().nonnegative()).min(3).max(12288),
      uv: z.array(pair).max(4096).optional(),
    }),
    // Screen-space drawing attached to a world-space part origin.
    z.strictObject({ kind: z.literal('arrow2d'), size: size }),
  ])
  .superRefine((g, ctx) => {
    if (
      g.kind === 'lowpoly-mesh' &&
      (g.indices.length % 3 ||
        g.indices.some((i) => i >= g.vertices.length) ||
        (g.uv && g.uv.length !== g.vertices.length))
    )
      ctx.addIssue({
        code: 'custom',
        message: '网格的三角形索引或 UV 数量无效。',
      })
  })

const transforms = {
  position: vector.optional(),
  rotation: vector.optional(),
  scale: z.tuple([size, size, size]).optional(),
  visible: z.boolean().optional(),
}
export const scene3dPartSchema = z.strictObject({
  id,
  name: z.string().trim().min(1).max(256),
  parentId: id.optional(),
  geometry: primitive.optional(),
  material: z
    .strictObject({
      color,
      metalness: unit.optional(),
      roughness: unit.optional(),
      opacity: unit.optional(),
      textureAssetKey: id.optional(),
    })
    .optional(),
  ...transforms,
  startFrame: frame.optional(),
  dependsOn: z.strictObject({ partId: id, offsetFrames: frame }).optional(),
  keyframes: keys(
    z.strictObject({ frame, easing: easing.optional(), ...transforms }),
  ).optional(),
})
export const scene3dCameraSchema = z
  .strictObject({
    kind: z.enum(['perspective', 'orthographic']),
    keyframes: keys(
      z.strictObject({
        frame,
        position: vector,
        lookAt: vector,
        fov: z.number().min(1).max(175),
        easing: easing.optional(),
      }),
    ),
  })
  .refine(
    (c) =>
      c.keyframes.every((k) => k.position.some((n, i) => n !== k.lookAt[i])),
    '相机不能位于注视点。',
  )
export const scene3dSchema = z
  .strictObject({
    parts: z.array(scene3dPartSchema).min(1).max(128),
    camera: scene3dCameraSchema,
    lights: z
      .array(
        z.discriminatedUnion('kind', [
          z.strictObject({
            kind: z.literal('ambient'),
            color,
            intensity: z.number().min(0).max(32),
          }),
          z.strictObject({
            kind: z.literal('hemisphere'),
            color,
            groundColor: color,
            intensity: z.number().min(0).max(32),
          }),
          z.strictObject({
            kind: z.literal('directional'),
            color,
            intensity: z.number().min(0).max(32),
            position: vector,
          }),
        ]),
      )
      .min(1)
      .max(8),
  })
  .superRefine((scene, ctx) => {
    const ids = new Set(scene.parts.map((p) => p.id))
    if (ids.size !== scene.parts.length)
      ctx.addIssue({
        code: 'custom',
        path: ['parts'],
        message: '零件 ID 必须唯一。',
      })
    if (scene.parts.some((p) => p.startFrame !== undefined && p.dependsOn))
      ctx.addIssue({
        code: 'custom',
        message: '零件的起点和依赖锚点只能指定一个。',
      })
    try {
      motionEventStarts(scene.parts)
      motionEventStarts(
        scene.parts.map((p) => ({
          id: p.id,
          dependsOn: p.parentId
            ? { partId: p.parentId, offsetFrames: 0 }
            : undefined,
        })),
      )
    } catch (error) {
      ctx.addIssue({ code: 'custom', path: ['parts'], message: String(error) })
    }
  })

export type MotionScene3d = z.infer<typeof scene3dSchema>
export type Scene3dPart = z.infer<typeof scene3dPartSchema>
