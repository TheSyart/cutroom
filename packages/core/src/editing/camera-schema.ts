import { z } from 'zod'

const id = z.string().trim().min(1).max(128)
const number = z.number().finite()
const unit = number.min(0).max(1)
const time = number.min(0).max(86_400)
export const cameraTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('main') }).strict(),
  z.object({ kind: z.literal('clip'), clipId: id }).strict(),
  z.object({ kind: z.literal('presenter'), sceneId: id }).strict(),
])
export const cameraWindowSchema = z
  .object({
    x: unit,
    y: unit,
    width: unit.positive(),
    height: unit.positive(),
  })
  .strict()
  .refine(
    (r) => r.x + r.width <= 1.000001 && r.y + r.height <= 1.000001,
    '小窗必须位于画布内。',
  )
const edge = number.min(0).max(0.6)
export const cameraCropSchema = z
  .object({
    left: edge,
    right: edge,
    top: edge,
    bottom: edge,
  })
  .strict()
  .refine(
    (r) => r.left + r.right <= 0.85 && r.top + r.bottom <= 0.85,
    '每个方向至少保留 15% 的源画面。',
  )
export const cameraStateSchema = z
  .object({
    zoom: number.min(1).max(20),
    focusX: unit,
    focusY: unit,
    tiltX: number.min(-30).max(30),
    tiltY: number.min(-30).max(30),
    rotation: number.min(-180).max(180),
    /** Camera distance measured in multiples of the layer's longest edge. */
    perspective: number.min(1).max(8).optional(),
    window: cameraWindowSchema
      .optional()
      .describe(
        'Normalized canvas placement for a clip or stage_pip presenter; x/y are the top-left corner. Omit an endpoint to use its current fitted window.',
      ),
    crop: cameraCropSchema.optional(),
  })
  .strict()
const cameraEase = z.enum(['linear', 'ease-in', 'ease-out', 'ease-in-out'])
// Interior points use normalized source phase so splitting an edit preserves the path.
const cameraPath = z
  .array(
    z.strictObject({
      at: unit.gt(0).lt(1),
      state: cameraStateSchema,
      easing: cameraEase.optional(),
      subject: id.optional(),
      passage: z
        .enum(['through', 'stop', 'cut'])
        .optional()
        .describe(
          'Opt into a continuous path. Through carries velocity, stop settles, cut holds the prior view until this point. Repeat a stopped state to dwell. Omit on all points for legacy segment easing.',
        ),
    }),
  )
  .max(128)
  .refine(
    (points) => points.every((p, i) => !i || p.at > points[i - 1]!.at),
    '镜头路径时点须严格递增。',
  )
const cameraFields = {
  via: cameraPath.optional(),
  target: cameraTargetSchema,
  start: time,
  end: time.positive(),
  from: cameraStateSchema,
  to: cameraStateSchema,
  enter: time,
  exit: time,
  easing: cameraEase,
}
export const cameraClipSchema = z
  .object({
    id,
    ...cameraFields,
    /** Portion of the original easing envelope surviving a source trim or ripple cut. */
    phase: z
      .object({ start: unit, end: unit, enter: unit, exit: unit })
      .strict()
      .refine((p) => p.end > p.start && p.enter + p.exit <= 1.000001)
      .optional(),
  })
  .strict()
export const cameraCommandSchemas = [
  z
    .object({
      type: z.literal('addCameraClip'),
      clip: z.object({ ...cameraFields, id: id.optional() }).strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('updateCameraClip'),
      cameraId: id,
      patch: z
        .object(cameraFields)
        .partial()
        .strict()
        .refine((p) => Object.keys(p).length > 0, '请提供要修改的镜头参数。'),
    })
    .strict(),
  z.object({ type: z.literal('deleteCameraClip'), cameraId: id }).strict(),
  z.object({ type: z.literal('convertLegacyZoom'), annotationId: id }).strict(),
] as const
export type CameraTarget = z.infer<typeof cameraTargetSchema>
export type CameraState = z.infer<typeof cameraStateSchema>
export type CameraWindow = z.infer<typeof cameraWindowSchema>
export type CameraClip = z.infer<typeof cameraClipSchema>
