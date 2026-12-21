import { productionSchema } from './production/schema'
import { partAnimationPatch } from './motion-part-animation'
import { referencePlanSchema, setReferencePlanSchema } from './reference-plan'
import { z } from 'zod'
import { cameraClipSchema, cameraCommandSchemas } from './camera-schema'
import { clipDuckingSchema, clipGainKeyframesSchema } from './audio-gain-schema'
import { shotDirectionSchema } from './shot-direction'
import { narrationTakeSchema } from './narration-take'
import { narrationBindingSchema } from './narration-binding-schema'
import {
  captionHighlightSchema,
  validCaptionHighlight,
} from './caption-highlight'
export type {
  CameraClip,
  CameraState,
  CameraTarget,
  CameraWindow,
} from './camera-schema'
import {
  CANVAS_ASPECT_PRESETS,
  CANVAS_ASPECT_RATIOS,
  resolveCanvasSize,
  type CanvasAspectRatio,
  type CanvasBackdrop,
  type ResolvedCanvasSize,
} from './canvas-size'
import {
  motionFrameSchema,
  motionPartRotationSchema,
  motionPipSchema,
  motionSceneSchema,
} from './motion-schema'
export {
  CANVAS_ASPECT_PRESETS,
  CANVAS_ASPECT_RATIOS,
  resolveCanvasSize,
  type CanvasAspectRatio,
  type CanvasBackdrop,
  type ResolvedCanvasSize,
}
export type {
  MotionScene,
  MotionObject,
  MotionAnchor,
  MotionMode,
  NormalizedMotionMode,
  MotionObjectLayer,
  MotionPipSpec,
  MotionPipCrop,
  MotionPipFocus,
  MotionPipPreset,
  MotionPipPlacement,
  MotionPipTransition,
  MotionPipFramingSegment,
  MotionAssetRef,
  MotionDesignBrief,
  MotionCue,
  MotionEnterPreset,
  MotionExitPreset,
} from './motion-schema'

const id = z.string().trim().min(1).max(128)
const sessionId = z.string().trim().min(1).max(256)
const revision = z.number().int().nonnegative()
const finite = z.number().finite()
const dimensions = z.number().int().min(1).max(32_768).nullable()

const transformSchema = z
  .object({
    scale: finite.min(0.1).max(2.4),
    x: finite.min(-100).max(100),
    y: finite.min(-100).max(100),
  })
  .strict()

export const canvasAspectRatioSchema = z.enum(CANVAS_ASPECT_RATIOS)

export const canvasBackdropSchema = z.enum(['solid', 'blur'])

const canvasSchema = z
  .object({
    fit: z.enum(['contain', 'cover']),
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    aspectRatio: canvasAspectRatioSchema.optional(),
    width: z.number().int().min(360).max(3840).optional(),
    height: z.number().int().min(360).max(3840).optional(),
    backdrop: canvasBackdropSchema.optional(),
  })
  .strict()

export const coverReferenceSchema = z
  .object({
    assetId: id,
    time: z.number().finite().min(0).max(86400).optional(),
    role: z.enum(['style', 'identity', 'brand', 'edit-target', 'subject']),
    note: z.string().max(240).optional(),
  })
  .strict()

export const generatedImageMetadataSchema = z
  .object({
    provider: z.enum([
      'gpt_subscription',
      'gemini_subscription',
      'grok_subscription',
      'aliyun_image',
      'volcengine_image',
      'minimax_image',
    ]),
    model: z.string().trim().min(1).max(256).optional(),
    source: z.enum([
      'cutroom_oauth',
      'codex_cli',
      'antigravity_cli',
      'grok_cli',
      'gemini_cli',
      'aliyun_dashscope',
      'volcengine_ark',
      'minimax_api',
      'none',
    ]),
    prompt: z.string().min(1).max(16_000),
    revisedPrompt: z.string().max(64_000).optional(),
    quality: z.enum(['standard', 'high']),
    aspectRatio: canvasAspectRatioSchema,
    requestedSize: z
      .string()
      .regex(/^\d+x\d+$/)
      .optional(),
    originalSize: z
      .object({ width: dimensions.unwrap(), height: dimensions.unwrap() })
      .optional(),
    outputSize: z
      .object({ width: dimensions.unwrap(), height: dimensions.unwrap() })
      .optional(),
    canvasAdjustment: z
      .enum(['none', 'transparent-padding', 'edge-padding'])
      .optional(),
    transparentBackground: z.boolean(),
    referenceImages: z
      .array(
        z
          .object({ assetId: id, time: finite.min(0).max(86400).optional() })
          .strict(),
      )
      .max(8),
    createdAt: z.string().datetime(),
    /** Links an imported original to the tool call that produced it, including while that call is running. */
    chatCall: z
      .object({ sessionId: z.string(), callId: z.string() })
      .strict()
      .optional(),
    redrawnFromAssetId: id.optional(),
    cover: z
      .object({
        setId: z.string().uuid(),
        variantId: z.string().uuid(),
        baseVariantId: z.string().uuid().optional(),
        version: z.number().int().positive().optional(),
        references: z.array(coverReferenceSchema).max(8).optional(),
        pngSha256: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
export type GeneratedImageMetadata = z.infer<
  typeof generatedImageMetadataSchema
>

export const videoAssetSchema = z
  .object({
    id,
    kind: z.enum(['video', 'image', 'audio']),
    path: z.string().min(1).max(4096),
    displayName: z.string().min(1).max(512),
    /** The immutable original in Cutroom's local cross-project media library. */
    libraryResourceId: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    generation: generatedImageMetadataSchema.optional(),
    narrationTake: narrationTakeSchema.optional(),
    origin: z
      .discriminatedUnion('kind', [
        z.object({ kind: z.literal('imported') }).strict(),
        z
          .object({
            kind: z.literal('generated'),
            provider: id,
            operation: id,
            receiptId: id.optional(),
            taskId: id.optional(),
            sha256: z
              .string()
              .regex(/^[a-f0-9]{64}$/)
              .optional(),
            model: id.optional(),
          })
          .strict(),
      ])
      .optional(),
    /** Absence on historical video means the audio stream has not been measured. */
    hasAudio: z.boolean().optional(),
    linkedSource: z
      .object({
        path: z.string().min(1).max(4096),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        identity: z.string().max(256).optional(),
      })
      .strict()
      .optional(),
    duration: finite.positive().max(86_400).nullable(),
    width: dimensions,
    height: dimensions,
  })
  .strict()

export const videoTrackSchema = z
  .object({
    id,
    kind: z.enum(['video', 'audio']),
    name: z.string().trim().min(1).max(64),
    /** 0 is the main track at the bottom; higher indexes cover lower ones. */
    index: z.number().int().min(0).max(7),
  })
  .strict()

const audioRoleSchema = z.enum([
  'narration',
  'dialogue',
  'music',
  'soundEffect',
  'ambience',
])
const audioActionSchema = z
  .object({
    motionSceneId: id,
    objectId: id,
    markerFrame: motionFrameSchema,
  })
  .strict()
const audioUsageSchema = z
  .object({
    role: audioRoleSchema.optional(),
    speaker: id.optional(),
    action: audioActionSchema.optional(),
  })
  .strict()

export const videoClipSchema = z
  .object({
    id,
    trackId: id,
    assetId: id,
    timelineStart: finite.nonnegative().max(86_400),
    sourceIn: finite.nonnegative().max(86_400),
    sourceOut: finite.positive().max(86_400),
    speed: finite.min(0.25).max(4),
    volume: finite.min(0).max(1),
    fadeIn: finite.nonnegative().max(86400).optional(),
    fadeOut: finite.nonnegative().max(86400).optional(),
    gainKeyframes: clipGainKeyframesSchema.optional(),
    ducking: clipDuckingSchema.optional(),
    audioUsage: audioUsageSchema.optional(),
    muted: z.boolean(),
    transform: transformSchema,
  })
  .strict()

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/)
export const captionStyleSchema = z
  .object({
    fontFamily: z
      .enum(['Hiragino Sans GB', 'PingFang SC', 'Songti SC'])
      .optional(),
    bold: z.boolean().optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    fontSize: finite.int().min(12).max(120),
    color,
    position: z.enum(['top', 'bottom']),
    backgroundColor: color.optional(),
    backgroundOpacity: finite.min(0).max(1).optional(),
    outlineColor: color.optional(),
    outlineWidth: finite.min(0).max(12).optional(),
  })
  .strict()
export const subtitleCueSchema = z
  .object({
    id,
    style: captionStyleSchema.partial().optional(),
    highlight: captionHighlightSchema.optional(),
    start: finite.nonnegative().max(86_400),
    end: finite.positive().max(86_400),
    text: z.string().trim().min(1).max(500),
  })
  .strict()
  .refine(validCaptionHighlight, { message: '字幕高亮超出字幕文字或时长。' })

const fraction = finite.min(0).max(1)
const annotation = z
  .object({
    kind: z.enum(['box', 'zoom']),
    start: finite.nonnegative().max(86400),
    end: finite.positive().max(86400),
    x: fraction,
    y: fraction,
    width: fraction.min(0.05),
    height: fraction.min(0.05),
    color,
  })
  .strict()
export type Annotation = z.infer<typeof annotation> & { id: string }
export const masterLoudnessSchema = z
  .object({
    targetLufs: finite.min(-36).max(-5),
    truePeakDbtp: finite.min(-9).max(0),
  })
  .strict()
export { DEFAULT_MASTER_LOUDNESS } from './loudness-reference'

export const projectSceneAnchorSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('timeline_range'),
      start: finite.nonnegative().max(86_400),
      end: finite.positive().max(86_400),
    })
    .strict()
    .refine((value) => value.end > value.start, {
      message: 'timeline_range anchor requires end > start',
    }),
  z
    .object({
      kind: z.literal('source_range'),
      assetId: id,
      sourceIn: finite.nonnegative().max(86_400),
      sourceOut: finite.positive().max(86_400),
    })
    .strict()
    .refine((value) => value.sourceOut > value.sourceIn, {
      message: 'source_range anchor requires sourceOut > sourceIn',
    }),
  z
    .object({
      kind: z.literal('clips'),
      clipIds: z.array(id).min(1).max(64),
    })
    .strict(),
])

export const projectStructureOutlineSchema = z
  .object({
    contentSummary: z.string().trim().max(600).optional(),
    direction: z.string().trim().max(400).optional(),
    status: z.enum(['draft', 'confirmed']).optional(),
    notes: z.array(z.string().trim().min(1).max(200)).max(16).optional(),
  })
  .strict()

export const projectStructureSceneSchema = z
  .object({
    id,
    code: z.string().trim().min(1).max(16),
    title: z.string().trim().min(1).max(120),
    anchor: projectSceneAnchorSchema,
    summary: z.string().trim().max(300).optional(),
    plan: z.string().trim().max(400).optional(),
    planStatus: z.enum(['thinking', 'planned', 'executed']).optional(),
    rationale: z.string().trim().max(300).optional(),
    rationaleRevision: revision.optional(),
    shot: shotDirectionSchema.optional(),
    thumbnailTime: finite.nonnegative().max(86_400).optional(),
  })
  .strict()

export const projectStructureChapterSchema = z
  .object({
    id,
    code: z.string().trim().min(1).max(16),
    title: z.string().trim().min(1).max(120),
    summary: z.string().trim().max(300).optional(),
    plan: z.string().trim().max(600).optional(),
    scenes: z.array(projectStructureSceneSchema).max(64),
  })
  .strict()

export const projectStructureSchema = z
  .object({
    thesis: z.string().trim().max(500).optional(),
    outline: projectStructureOutlineSchema.optional(),
    chapters: z.array(projectStructureChapterSchema).max(32),
  })
  .strict()

export const projectStructureOpSchema = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('set_thesis'),
      thesis: z.string().trim().max(500).nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal('set_outline'),
      outline: projectStructureOutlineSchema.nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal('set_structure'),
      structure: projectStructureSchema.nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal('upsert_chapter'),
      chapter: z
        .object({
          id,
          code: z.string().trim().min(1).max(16),
          title: z.string().trim().min(1).max(120),
          summary: z.string().trim().max(300).optional(),
          plan: z.string().trim().max(600).optional(),
          scenes: z.array(projectStructureSceneSchema).max(64).optional(),
        })
        .strict(),
      index: z.number().int().min(0).max(32).optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal('remove_chapter'),
      chapterId: id,
    })
    .strict(),
  z
    .object({
      op: z.literal('upsert_scene'),
      chapterId: id,
      scene: projectStructureSceneSchema,
      index: z.number().int().min(0).max(64).optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal('remove_scene'),
      sceneId: id,
    })
    .strict(),
])

const pictureTarget = z
  .object({ kind: z.enum(['clip', 'motionScene']), id })
  .strict()
const pictureBoundaryId = z.string().min(1).max(3200)
const frameNumber = z.number().int().min(0).max(2_592_000)
const pictureTransition = z
  .object({
    id: pictureBoundaryId,
    kind: z.literal('dissolve'),
    before: pictureTarget,
    after: pictureTarget,
    cutFrame: frameNumber,
    startFrame: frameNumber,
    endFrame: frameNumber,
  })
  .strict()

export const videoProjectSchema = z
  .object({
    schemaVersion: z.literal(2),
    projectId: id,
    precisionCommitId: z.string().uuid().optional(),
    lastMutation: z
      .object({
        revision,
        source: z.enum(['agent-motion', 'agent-edit', 'user-ui', 'user-undo']),
        generatedAssetId: id.optional(),
        removedLibraryAssetId: id.optional(),
        operationId: id.optional(),
        summary: z.string(),
        at: z.string().datetime(),
      })
      .optional(),
    name: z.string().trim().min(1).max(256),
    revision,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    assets: z.array(videoAssetSchema).max(2000),
    tracks: z.array(videoTrackSchema).min(1).max(8),
    clips: z.array(videoClipSchema).max(5000),
    referencePlan: referencePlanSchema.optional(),
    cameraClips: z.array(cameraClipSchema).max(5000).optional(),
    production: productionSchema.optional(),
    motionScenes: z.array(motionSceneSchema).max(5000).optional(),
    pictureTransitions: z.array(pictureTransition).max(5000).optional(),
    masterLoudness: masterLoudnessSchema.optional(),
    captionStyle: captionStyleSchema.optional(),
    annotations: z.array(annotation.extend({ id })).max(5000).optional(),
    subtitles: z.array(subtitleCueSchema).max(5000),
    narrationBindings: z.array(narrationBindingSchema).max(5000).optional(),
    structure: projectStructureSchema.optional(),
    canvas: canvasSchema,
  })
  .strict()

/** The v1 project shape, kept only to migrate existing projects. */
export const videoClipSchemaV1 = z
  .object({
    id,
    assetId: id,
    sourceIn: finite.nonnegative().max(86_400),
    sourceOut: finite.positive().max(86_400),
    speed: finite.min(0.25).max(4),
    volume: finite.min(0).max(1),
    muted: z.boolean(),
    transform: transformSchema,
  })
  .strict()

export const videoProjectSchemaV1 = z
  .object({
    schemaVersion: z.literal(1),
    projectId: id,
    name: z.string().trim().min(1).max(256),
    revision,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    assets: z.array(videoAssetSchema).max(2000),
    clips: z.array(videoClipSchemaV1).max(5000),
    canvas: canvasSchema,
  })
  .strict()

export type VideoAsset = z.infer<typeof videoAssetSchema>
export type VideoTrack = z.infer<typeof videoTrackSchema>
export type VideoClip = z.infer<typeof videoClipSchema>
export type SubtitleCue = z.infer<typeof subtitleCueSchema>
export type CaptionStyle = z.infer<typeof captionStyleSchema>
export type ProjectSceneAnchor = z.infer<typeof projectSceneAnchorSchema>
export type ProjectStructureOutline = z.infer<
  typeof projectStructureOutlineSchema
>
export type ProjectStructureScene = z.infer<typeof projectStructureSceneSchema>
export type ProjectStructureChapter = z.infer<
  typeof projectStructureChapterSchema
>
export type ProjectStructure = z.infer<typeof projectStructureSchema>
export type ProjectStructureOp = z.infer<typeof projectStructureOpSchema>
export type VideoProject = z.infer<typeof videoProjectSchema>
export interface VideoProjectCommitDraftInput {
  removeGeneratedAssetIds?: string[]
  sessionId: string
  expectedRevision: number
  draft: VideoProject
  workspaceAssetIds?: readonly string[]
  mutation?: Pick<
    NonNullable<VideoProject['lastMutation']>,
    'source' | 'summary'
  >
  commitId?: string
  confirmUnchanged?: boolean
  signal?: AbortSignal
}
export type VideoClipV1 = z.infer<typeof videoClipSchemaV1>
export type VideoProjectV1 = z.infer<typeof videoProjectSchemaV1>

const target = { clipId: id } as const
const addClipSchema = z
  .object({
    type: z.literal('addClip'),
    placement: z
      .literal('available')
      .optional()
      .describe(
        'At timelineStart, use an available compatible track or create one. Visuals stack above the requested track.',
      ),
    sourceIn: finite.nonnegative().max(86400).optional(),
    sourceOut: finite.positive().max(86400).optional(),
    assetId: id,
    duration: finite.min(0.1).max(3600).optional(),
    trackId: id.optional(),
    timelineStart: finite.nonnegative().max(86_400).optional(),
  })
  .strict()
const trimClipSchema = z
  .object({
    type: z.literal('trimClip'),
    ...target,
    sourceIn: finite.nonnegative().max(86_400).optional(),
    sourceOut: finite.positive().max(86_400).optional(),
    /** Which edge the user dragged; omitted for Agent edits. */
    edge: z.enum(['left', 'right']).optional(),
  })
  .strict()
  .refine(
    (value) => value.sourceIn !== undefined || value.sourceOut !== undefined,
    {
      message: 'trimClip requires sourceIn or sourceOut',
    },
  )
const updateClipSchema = z
  .object({
    type: z.literal('updateClip'),
    ...target,
    speed: finite.min(0.25).max(4).optional(),
    volume: finite.min(0).max(1).optional(),
    fadeIn: finite.nonnegative().max(86400).optional(),
    fadeOut: finite.nonnegative().max(86400).optional(),
    gainKeyframes: clipGainKeyframesSchema.nullable().optional(),
    ducking: clipDuckingSchema.nullable().optional(),
    audioUsage: z
      .object({
        role: audioRoleSchema.nullable().optional(),
        speaker: id.nullable().optional(),
        action: audioActionSchema.nullable().optional(),
      })
      .strict()
      .nullable()
      .optional()
      .describe(
        'Patch the audio use of this clip. Omit fields to preserve them, null clears a field or the whole use. Bind action to a visible local frame of the named motion object.',
      ),
    muted: z.boolean().optional(),
    transform: transformSchema.partial().optional(),
  })
  .strict()

export const soundClipCommandSchema = updateClipSchema.omit({ transform: true })
export type SoundClipCommand = z.infer<typeof soundClipCommandSchema>

const subtitleInputSchema = z
  .object({
    start: finite.nonnegative().max(86_400),
    end: finite.positive().max(86_400),
    text: z.string().trim().min(1).max(500),
    highlight: captionHighlightSchema.optional(),
  })
  .strict()
  .refine((value) => value.end - value.start >= 0.05, {
    message: 'subtitle must be at least 0.05s',
  })

const updateSubtitleSchema = z
  .object({
    type: z.literal('updateSubtitle'),
    style: captionStyleSchema.partial().nullable().optional(),
    highlight: captionHighlightSchema.nullable().optional(),
    subtitleId: id,
    start: finite.nonnegative().max(86_400).optional(),
    end: finite.positive().max(86_400).optional(),
    text: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.start !== undefined ||
      value.end !== undefined ||
      value.text !== undefined ||
      value.style !== undefined ||
      value.highlight !== undefined,
    { message: 'updateSubtitle requires a change' },
  )

export const motionPartAddressSchema = z
  .object({ sceneId: id, objectId: id, partId: id })
  .strict()
export const setMotionPartSchema = motionPartAddressSchema
  .extend({
    ...partAnimationPatch.shape,
    type: z.literal('setMotionPart'),
    rotationDegrees: motionPartRotationSchema.optional(),
    durationFrames: motionFrameSchema.min(1).optional(),
  })
  .refine(
    (value) =>
      value.rotationDegrees !== undefined ||
      value.durationFrames !== undefined ||
      Object.keys(partAnimationPatch.shape).some(
        (key) => value[key as keyof typeof value] !== undefined,
      ),
    '请指定转动角度或持续帧数。',
  )

export const captionPresetIdSchema = z.enum([
  'minimal_white',
  'dark_card',
  'word_highlight',
  'cinema_bilingual',
])
export type CaptionPresetId = z.infer<typeof captionPresetIdSchema>

export const videoProjectCommandSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('setNarrationBinding'),
      binding: narrationBindingSchema,
    })
    .strict(),
  z
    .object({ type: z.literal('removeNarrationBinding'), segmentId: id })
    .strict(),
  z
    .object({
      type: z.literal('retimeNarrationSegment'),
      segmentId: id,
      offset: finite.min(-600).max(600),
    })
    .strict(),
  z.strictObject({
    type: z.literal('replaceNarrationTake'),
    segmentId: id,
    assetId: id,
    cueTimes: z
      .array(
        z.strictObject({
          subtitleId: id,
          startSec: finite.min(0).max(86400),
          endSec: finite.positive().max(86400),
          highlight: captionHighlightSchema.optional(),
        }),
      )
      .min(1)
      .max(101)
      .optional(),
  }),
  setReferencePlanSchema,
  ...cameraCommandSchemas,
  z
    .object({
      type: z.literal('setPictureTransition'),
      boundaryId: pictureBoundaryId,
      cutFrame: frameNumber,
      kind: z.enum(['cut', 'dissolve']),
      durationFrames: z.number().int().min(0).max(300).optional(),
    })
    .strict(),
  setMotionPartSchema,
  z
    .object({
      type: z.literal('applyStructure'),
      ops: z.array(projectStructureOpSchema).min(1).max(128),
    })
    .strict(),
  z
    .object({
      type: z.literal('setMasterLoudness'),
      settings: masterLoudnessSchema.nullable(),
    })
    .strict(),
  z
    .object({ type: z.literal('upsertMotionScene'), scene: motionSceneSchema })
    .strict(),
  z
    .object({
      type: z.literal('deleteMotionScene'),
      sceneId: id,
      expectedVersion: z.number().int().positive().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('deleteMotionObject'),
      sceneId: id,
      objectId: id,
      expectedVersion: z.number().int().positive(),
    })
    .strict(),
  z
    .object({
      type: z.literal('setMotionAnchor'),
      sceneId: id,
      expectedVersion: z.number().int().positive().optional(),
      anchor: z
        .object({ clipId: id, sourceTime: finite.min(0).max(86_400) })
        .strict()
        .nullable(),
    })
    .strict(),
  z
    .object({
      type: z.literal('moveMotionScene'),
      sceneId: id,
      startFrame: motionFrameSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('trimMotionScene'),
      sceneId: id,
      startFrame: motionFrameSchema,
      sourceInFrame: motionFrameSchema,
      durationFrames: motionFrameSchema.min(1),
      extendToProjectEnd: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('splitMotionScene'),
      sceneId: id,
      frame: motionFrameSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('updateMotionPip'),
      sceneId: id,
      expectedVersion: z.number().int().positive().optional(),
      pip: motionPipSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('replaceClipRanges'),
      ...target,
      ranges: z
        .array(
          z
            .object({
              sourceIn: finite.nonnegative(),
              sourceOut: finite.positive(),
            })
            .strict(),
        )
        .min(1)
        .max(5000),
    })
    .strict(),
  z
    .object({
      type: z.literal('setCaptionStyle'),
      style: captionStyleSchema.partial().optional(),
      preset: captionPresetIdSchema.optional(),
    })
    .strict(),
  z.object({ type: z.literal('addAnnotation'), annotation }).strict(),
  z
    .object({
      type: z.literal('updateAnnotation'),
      annotationId: id,
      annotation,
    })
    .strict(),
  z.object({ type: z.literal('deleteAnnotation'), annotationId: id }).strict(),
  addClipSchema,
  trimClipSchema,
  z
    .object({
      type: z.literal('splitClip'),
      ...target,
      timelineOffset: finite.positive().max(86_400),
    })
    .strict(),
  z.object({ type: z.literal('deleteClip'), ...target }).strict(),
  z
    .object({
      type: z.literal('rippleDeleteRange'),
      start: finite.nonnegative(),
      end: finite.positive(),
    })
    .strict()
    .refine(({ start, end }) => end > start, {
      message: 'rippleDeleteRange requires end > start',
    }),
  z
    .object({
      type: z.literal('cutSourceRanges'),
      assetId: id,
      ranges: z
        .array(
          z
            .object({
              start: finite.nonnegative().max(86_400),
              end: finite.positive().max(86_400),
            })
            .strict()
            .refine(({ start, end }) => end > start, {
              message: 'cutSourceRanges requires end > start',
            }),
        )
        .min(1)
        .max(2000),
      guardSeconds: finite.min(0).max(0.15).optional(),
      fadeSeconds: finite.min(0).max(0.25).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('assembleRoughCut'),
      trackId: id.optional(),
      beats: z
        .array(
          z
            .object({
              assetId: id,
              sourceIn: finite.nonnegative().max(86_400),
              sourceOut: finite.positive().max(86_400),
              label: z.string().trim().min(1).max(200).optional(),
            })
            .strict()
            .refine(({ sourceIn, sourceOut }) => sourceOut > sourceIn, {
              message: 'assembleRoughCut requires sourceOut > sourceIn',
            }),
        )
        .min(1)
        .max(300),
      allowNonLinear: z.boolean().optional(),
      fadeSeconds: finite.min(0).max(0.25).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('moveClip'),
      ...target,
      trackId: id,
      timelineStart: finite.nonnegative().max(86_400),
    })
    .strict(),
  updateClipSchema,
  z
    .object({
      type: z.literal('addTrack'),
      kind: z.enum(['video', 'audio']).optional(),
      name: z.string().trim().min(1).max(64).optional(),
    })
    .strict(),
  z.object({ type: z.literal('removeTrack'), trackId: id }).strict(),
  z
    .object({ type: z.literal('addSubtitle'), ...subtitleInputSchema.shape })
    .strict(),
  updateSubtitleSchema,
  z.object({ type: z.literal('deleteSubtitle'), subtitleId: id }).strict(),
  z
    .object({
      type: z.literal('replaceSubtitles'),
      replaceIds: z.array(id).max(5000).optional(),
      cues: z.array(subtitleInputSchema).max(5000),
    })
    .strict(),
  z
    .object({
      type: z.literal('updateCanvas'),
      fit: z.enum(['contain', 'cover']).optional(),
      background: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
      aspectRatio: canvasAspectRatioSchema.optional(),
      width: z.number().int().min(360).max(3840).optional(),
      height: z.number().int().min(360).max(3840).optional(),
      backdrop: canvasBackdropSchema.optional(),
    })
    .strict(),
])

export type VideoProjectCommand = z.infer<typeof videoProjectCommandSchema>

export const videoProjectOpenInputSchema = z.union([
  z
    .object({
      projectPath: z.string().trim().min(1).max(4096),
      initialize: z.boolean().optional(),
    })
    .strict(),
  z.object({ sessionId, initialize: z.boolean().optional() }).strict(),
])
export const videoProjectImportInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision.optional(),
    sourcePaths: z.array(z.string().trim().min(1).max(4096)).min(1).max(64),
  })
  .strict()
export const videoProjectReconnectInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision,
    assetIds: z.array(id).min(1).max(2000),
    selection: z
      .object({
        kind: z.enum(['file', 'folder']),
        path: z.string().trim().min(1).max(4096),
      })
      .strict(),
  })
  .strict()
export type VideoProjectReconnectInput = z.infer<
  typeof videoProjectReconnectInputSchema
>
export const videoProjectRemoveMissingAssetInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision,
    assetId: id,
  })
  .strict()
export const videoProjectRelinkInputSchema =
  videoProjectRemoveMissingAssetInputSchema.extend({
    sourcePath: z.string().trim().min(1).max(4096),
  })
export type VideoProjectRemoveMissingAssetInput = z.infer<
  typeof videoProjectRemoveMissingAssetInputSchema
>
export type VideoProjectRelinkInput = z.infer<
  typeof videoProjectRelinkInputSchema
>

export const videoProjectMetadataInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision,
    assetId: id,
    duration: finite.positive().max(86_400).nullable(),
    width: dimensions,
    height: dimensions,
  })
  .strict()
export const videoProjectMutateInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision,
    command: videoProjectCommandSchema,
  })
  .strict()
export const videoProjectRevisionInputSchema = z
  .object({
    sessionId,
    expectedRevision: revision,
  })
  .strict()

export const videoProjectTranscribeInputSchema = z
  .object({
    sessionId,
    assetId: id,
    language: z.enum(['auto', 'zh', 'en']).optional(),
    force: z.boolean().optional(),
  })
  .strict()

export const videoProjectTranscriptInputSchema = z
  .object({ sessionId, assetId: id })
  .strict()

export const videoProjectFramesInputSchema = z
  .object({
    sessionId,
    assetId: id,
    times: z.array(finite.nonnegative().max(86_400)).min(1).max(6),
  })
  .strict()

export interface VideoProjectSession {
  id: string
  mode?: string | null
  project_path?: string | null
  title?: string | null
  archived_at?: string | null
}

export interface VideoProjectResult {
  motionEnabled?: boolean
  readOnlyReason?: string
  editRunRecovery?: string
  project: VideoProject
  sessionId: string
  projectPath: string
  selectedClipId?: string | null
  selectedSubtitleId?: string | null
  selectedMotionSceneId?: string | null
  selectedCameraClipId?: string | null
  missingAssetIds?: string[]
  canUndo: boolean
  canRedo: boolean
}

export interface DraftReviewIssue {
  code: string
  start: number
  end: number
  severity: 'warning' | 'error'
  message: string
}

export type VideoProjectOpenInput = z.infer<typeof videoProjectOpenInputSchema>
export type VideoProjectImportInput = z.infer<
  typeof videoProjectImportInputSchema
>
export type VideoProjectMetadataInput = z.infer<
  typeof videoProjectMetadataInputSchema
>
export type VideoProjectMutateInput = z.infer<
  typeof videoProjectMutateInputSchema
>
export type VideoProjectRevisionInput = z.infer<
  typeof videoProjectRevisionInputSchema
>
export type VideoProjectTranscribeInput = z.infer<
  typeof videoProjectTranscribeInputSchema
>
export type VideoProjectTranscriptInput = z.infer<
  typeof videoProjectTranscriptInputSchema
>
export type VideoProjectFramesInput = z.infer<
  typeof videoProjectFramesInputSchema
>
