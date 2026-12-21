import { partAnimationSchema, partEventStarts } from './motion-part-animation'
import { scene3dSchema } from './motion-3d-schema'
import { reference as libraryReference } from './reuse/contracts'
import { z } from 'zod'

const legacyMotionIntensitySchema = z.enum(['none', 'low', 'medium', 'high'])

import { MAX_MOTION_FRAME } from './motion-constants'

export const motionFrameSchema = z.number().int().min(0).max(MAX_MOTION_FRAME)
const id = z.string().trim().min(1).max(128)
const name = z.string().trim().min(1).max(256)
const finite = z.number().finite()
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/)

const bounds = z
  .object({
    x: finite,
    y: finite,
    width: finite.positive(),
    height: finite.positive(),
  })
  .strict()

export const motionModeSchema = z.enum([
  'overlay',
  'stage',
  'stage_pip',
  'fullscreen',
])
export type MotionMode = z.infer<typeof motionModeSchema>
export type NormalizedMotionMode = 'overlay' | 'stage' | 'stage_pip'

export const motionObjectLayerSchema = z.enum([
  'backdrop',
  'stage',
  'foreground',
])
export type MotionObjectLayer = z.infer<typeof motionObjectLayerSchema>

export const motionCueSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .regex(/^[a-zA-Z0-9_-]+$/),
    localTime: finite.nonnegative().max(86_400),
    assetId: id.optional(),
    sourceTime: finite.nonnegative().max(86_400).optional(),
    subtitleId: id.optional(),
    label: name.optional(),
  })
  .strict()
export type MotionCue = z.infer<typeof motionCueSchema>

export const motionEnterPresetSchema = z
  .object({
    kind: z.enum([
      'fade-up',
      'fade-down',
      'slide-left',
      'slide-right',
      'wipe-right',
      'wipe-up',
      'scale-pop',
      'stamp',
    ]),
    at: z.union([
      finite.nonnegative().max(86_400),
      z.string().trim().min(1).max(64),
    ]),
    duration: finite.positive().max(10).optional(),
    distance: finite.min(0).max(600).optional(),
  })
  .strict()
export type MotionEnterPreset = z.infer<typeof motionEnterPresetSchema>

export const motionExitPresetSchema = z
  .object({
    kind: z.enum(['fade', 'fade-down', 'slide-left']),
    at: z.union([
      finite.nonnegative().max(86_400),
      z.string().trim().min(1).max(64),
    ]),
    duration: finite.positive().max(10).optional(),
  })
  .strict()
export type MotionExitPreset = z.infer<typeof motionExitPresetSchema>

// A component is bound to one stable SVG group or HTML element inside its object.
export const motionPartRotationSchema = finite.min(-36_000).max(36_000)
export const motionPartSchema = z
  .object({
    id,
    name,
    selector: z
      .string()
      .regex(
        /^(?:[.#][\p{L}_][\p{L}\p{N}_-]{0,126}|\[(?:id|data-motion-part|aria-label)="[\p{L}\p{N}_. -]{1,127}"\])$/u,
      ),
    ...partAnimationSchema.shape,
    rotationDegrees: motionPartRotationSchema,
    durationFrames: motionFrameSchema.min(1),
    originX: finite,
    originY: finite,
    previewBounds: bounds.optional(),
  })
  .strict()
export type MotionVisualPart = z.infer<typeof motionPartSchema>

export const motionObjectSchema = z
  .object({
    id,
    name,
    html: z.string().max(512_000),
    draw: z.string().max(512_000).default(''),
    bounds,
    parts: z
      .array(motionPartSchema)
      .max(128)
      .refine(
        (parts) =>
          new Set(parts.map((part) => part.id)).size === parts.length &&
          new Set(parts.map((part) => part.selector)).size === parts.length,
        '同一对象内的部件 ID 与选择器必须唯一。',
      )
      .optional(),
    layer: motionObjectLayerSchema.optional(),
    cues: z.array(motionCueSchema).max(128).optional(),
    enter: motionEnterPresetSchema.optional(),
    exit: motionExitPresetSchema.optional(),
    markers: z
      .array(z.object({ frame: motionFrameSchema, label: name }).strict())
      .max(2048),
  })
  .strict()

export const motionPipCropSchema = z
  .object({
    top: finite.min(0).max(0.6).optional(),
    bottom: finite.min(0).max(0.6).optional(),
    left: finite.min(0).max(0.6).optional(),
    right: finite.min(0).max(0.6).optional(),
  })
  .strict()
  .superRefine((crop, ctx) => {
    if ((crop.top ?? 0) + (crop.bottom ?? 0) >= 0.85)
      ctx.addIssue({
        code: 'custom',
        path: ['bottom'],
        message: '人像上下裁切总和不能超过 85%。',
      })
    if ((crop.left ?? 0) + (crop.right ?? 0) >= 0.85)
      ctx.addIssue({
        code: 'custom',
        path: ['right'],
        message: '人像左右裁切总和不能超过 85%。',
      })
  })
export type MotionPipCrop = z.infer<typeof motionPipCropSchema>

export const motionPipFocusSchema = z
  .object({
    x: finite.min(0).max(1),
    y: finite.min(0).max(1),
    zoom: finite.min(1).max(2.5).optional(),
  })
  .strict()
export type MotionPipFocus = z.infer<typeof motionPipFocusSchema>

export const motionPipPresetSchema = z.enum([
  'right-portrait',
  'corner-card',
  'circle',
  'custom',
])
export type MotionPipPreset = z.infer<typeof motionPipPresetSchema>

export const motionPipPlacementSchema = z.enum([
  'right',
  'left',
  'bottom-right',
  'bottom-left',
  'top-right',
  'top-left',
  'custom',
])
export type MotionPipPlacement = z.infer<typeof motionPipPlacementSchema>

export const motionPipTransitionSchema = z
  .object({
    kind: z.enum(['morph', 'scale-fade', 'slide', 'cut']),
    inFrames: z.number().int().min(0).max(45),
    outFrames: z.number().int().min(0).max(45),
  })
  .strict()
export type MotionPipTransition = z.infer<typeof motionPipTransitionSchema>

export const motionPipFramingSegmentSchema = z
  .object({
    startFrame: motionFrameSchema,
    focus: motionPipFocusSchema,
    sourceCrop: motionPipCropSchema.optional(),
  })
  .strict()
export type MotionPipFramingSegment = z.infer<
  typeof motionPipFramingSegmentSchema
>

export const motionPipSchema = z
  .object({
    preset: motionPipPresetSchema,
    placement: motionPipPlacementSchema.optional(),
    x: finite.min(0).max(1).optional(),
    y: finite.min(0).max(1).optional(),
    width: finite.min(0.1).max(0.55).optional(),
    height: finite.min(0.1).max(0.92).optional(),
    sourceCrop: motionPipCropSchema.optional(),
    focus: motionPipFocusSchema.optional(),
    framingSegments: z.array(motionPipFramingSegmentSchema).max(64).optional(),
    borderRadius: finite.min(0).max(540).optional(),
    borderWidth: finite.min(0).max(12).optional(),
    borderColor: hexColor.optional(),
    shadow: z.boolean().optional(),
    transition: motionPipTransitionSchema.optional(),
  })
  .strict()
export type MotionPipSpec = z.infer<typeof motionPipSchema>

export const motionAssetRefSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .regex(/^[a-zA-Z0-9_-]+$/),
    assetId: id,
    sourceTime: finite.nonnegative().max(86_400).optional(),
  })
  .strict()
export type MotionAssetRef = z.infer<typeof motionAssetRefSchema>

export const motionDesignBriefSchema = z
  .object({
    look: z.string().trim().min(1).max(240),
    palette: z.array(hexColor).min(1).max(12),
    subject: id.optional(),
    referenceIds: z.array(id).max(8).optional(),
    references: z.array(libraryReference).max(8).optional(),
    referenceNote: z.string().trim().min(1).max(300).optional(),
    holds: z
      .array(
        z
          .object({
            startFrame: motionFrameSchema,
            endFrame: motionFrameSchema,
            reason: name,
          })
          .strict()
          .refine(
            (hold) => hold.endFrame > hold.startFrame,
            '停留结束帧必须晚于开始帧。',
          ),
      )
      .max(64)
      .optional(),
    beats: z
      .array(
        z
          .object({
            frame: motionFrameSchema,
            cue: z.string().trim().min(1).max(200),
            action: z.string().trim().min(1).max(300),
            subject: id.optional(),
          })
          .strict(),
      )
      .max(64)
      .optional(),
  })
  .strict()
export type MotionDesignBrief = z.infer<typeof motionDesignBriefSchema>

const playbackSchema = z
  .object({
    /** Local animation frames per project frame after a linked clip changes speed. */
    rate: finite.positive().optional(),
    /** Fractional part of the trimmed local frame, retained across subsequent splits. */
    phase: finite.min(0).lt(1).optional(),
    /** Exact exclusive local end before projecting onto integral timeline frames. */
    endFrame: finite.positive().optional(),
  })
  .strict()

const anchorSchema = z
  .object({
    clipId: id,
    sourceTime: finite.nonnegative().max(86_400),
    status: z.literal('lost').optional(),
    /** Distance from the source anchor to the scene start, measured in source seconds. */
    offsetSource: finite.optional(),
  })
  .strict()

export const motionSceneSchema = z
  .object({
    id,
    name,
    startFrame: motionFrameSchema,
    durationFrames: motionFrameSchema.min(1),
    sourceInFrame: motionFrameSchema,
    /** First validated preview sample on the scene's local frame clock. */
    posterFrame: finite.nonnegative().optional(),
    version: z.number().int().positive(),
    mode: motionModeSchema,
    motionIntensity: legacyMotionIntensitySchema.optional(),
    objects: z.array(motionObjectSchema).max(256),
    scene3d: scene3dSchema.optional(),
    story: z.string().max(32_768),
    anchor: anchorSchema.optional(),
    playback: playbackSchema.optional(),
    /** Absent on legacy scenes, whose scripts expect integer author frames. */
    sampling: z.literal('project').optional(),
    pip: motionPipSchema.optional(),
    style: z.string().max(64_000).optional(),
    defs: z.string().max(64_000).optional(),
    background: z.string().trim().min(1).max(512).optional(),
    hideProjectCaptions: z.boolean().optional(),
    assets: z.array(motionAssetRefSchema).max(32).optional(),
    cues: z.array(motionCueSchema).max(128).optional(),
    designBrief: motionDesignBriefSchema.optional(),
  })
  .strict()
  .superRefine((scene, ctx) => {
    if (
      scene.sampling !== 'project' &&
      scene.posterFrame !== undefined &&
      !Number.isInteger(scene.posterFrame)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['posterFrame'],
        message: '旧版场景的封面必须使用整数帧。',
      })
    if (scene.objects.some((o) => o.parts?.some((p) => p.dependsOn))) {
      try {
        partEventStarts(scene.objects)
      } catch (e) {
        ctx.addIssue({ code: 'custom', path: ['objects'], message: String(e) })
      }
    }

    if (!scene.objects.length && !scene.scene3d)
      ctx.addIssue({
        code: 'custom',
        path: ['objects'],
        message: '场景需要至少一个画面对象或 3D 图层。',
      })
    const assetKeys = new Set(scene.assets?.map((a) => a.key))
    for (const part of scene.scene3d?.parts ?? []) {
      const key = part.material?.textureAssetKey
      if (key && !assetKeys.has(key))
        ctx.addIssue({
          code: 'custom',
          path: ['scene3d', 'parts'],
          message: '贴图尚未绑定到场景素材 ' + key,
        })
    }

    if (scene.startFrame + scene.durationFrames > MAX_MOTION_FRAME)
      ctx.addIssue({
        code: 'custom',
        path: ['durationFrames'],
        message: '动效超出时间线范围。',
      })
    if (
      new Set(scene.objects.map((object) => object.id)).size !==
      scene.objects.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['objects'],
        message: '动效场景内的对象 ID 必须唯一。',
      })
    if (scene.mode === 'stage_pip' && !scene.pip)
      ctx.addIssue({
        code: 'custom',
        path: ['pip'],
        message: '主动画加人像小窗模式（stage_pip）需要提供 pip 参数。',
      })
    if (
      scene.assets &&
      new Set(scene.assets.map((asset) => asset.key)).size !==
        scene.assets.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['assets'],
        message: '动效素材引用 key 必须唯一。',
      })
  })
  .transform(({ motionIntensity: _legacyMotionIntensity, ...scene }) => scene)

export type MotionScene = z.infer<typeof motionSceneSchema>
export type MotionObject = z.infer<typeof motionObjectSchema>
export type MotionAnchor = z.infer<typeof anchorSchema>
