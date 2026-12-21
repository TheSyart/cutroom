import { retimePlan } from './retime-schema'
import { reference } from '../reuse/contracts'
import { z } from 'zod'
import { partAnimationSchema } from '../motion-part-animation'
import { motionPartRotationSchema, motionFrameSchema } from '../motion-schema'

const id = z.string().trim().min(1).max(128)
const message = z.string().trim().min(1).max(1600)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const file = z
  .string()
  .min(1)
  .max(768)
  .refine(
    (p) =>
      !/[\\:\p{Cc}]/u.test(p) &&
      p
        .split('/')
        .every(
          (s) =>
            s &&
            !s.startsWith('.') &&
            !['node_modules', '__pycache__'].includes(s),
        ),
    '请使用制作目录下的相对路径',
  )
const time = z.number().min(0).max(86400)
const engine = z.enum([
  'web',
  'three',
  'remotion',
  'blender',
  'swift-metal',
  'custom',
])
const subject = z.strictObject({ id, sceneId: id, objectId: id, partId: id })
const motion = partAnimationSchema
  .omit({ dependsOn: true, soundClipId: true })
  .extend({
    rotationDegrees: motionPartRotationSchema.optional(),
    durationFrames: motionFrameSchema.min(1).optional(),
  })
  .strict()
const group = z.strictObject({
  id,
  name: id,
  members: z.array(subject).min(1).max(8192),
  motion,
  staggerFrames: z.number().int().min(0).max(3600).optional(),
  overrides: z
    .array(z.strictObject({ memberId: id, motion, prior: motion.optional() }))
    .max(8192),
})
const cue = z
  .strictObject({
    id,
    at: time.optional(),
    after: id.optional(),
    subtitleId: id.optional(),
    offset: z.number().min(-86400).max(86400).optional(),
    actions: z
      .array(
        z.discriminatedUnion('kind', [
          z.strictObject({ kind: z.literal('motion'), memberId: id }),
          z.strictObject({ kind: z.literal('camera'), cameraId: id }),
          z.strictObject({ kind: z.literal('sound'), clipId: id }),
          z.strictObject({ kind: z.literal('reveal'), annotationId: id }),
          z.strictObject({
            kind: z.literal('focus'),
            cameraId: id,
            point: z.number().int().min(0).max(127),
          }),
        ]),
      )
      .max(256),
  })
  .refine(
    (v) =>
      [v.at, v.after, v.subtitleId].filter((x) => x !== undefined).length === 1,
    '每个事件必须有且仅有一个时钟来源',
  )
const binding = z.strictObject({
  id,
  path: file,
  kind: z.enum([
    'object',
    'material',
    'camera',
    'instance',
    'keyframe',
    'text',
    'shader',
    'sound',
    'parameter',
  ]),
  needle: z.string().min(1).max(8192),
})
const entry = z.strictObject({
  path: file,
  sha256: hash,
  bytes: z.number().int().nonnegative(),
})
const version = z.strictObject({
  id: hash,
  parent: hash.optional(),
  files: z.array(entry).min(1).max(8192),
  bindings: z.array(binding).max(2048),
  note: message,
})
const source = z.strictObject({
  id,
  engine,
  entry: file,
  fps: z.number().positive().max(240),
  versions: z.array(version).min(1).max(200),
  head: hash,
})
const pilot = z.strictObject({
  references: z.array(reference).max(8).optional(),
  flow: z
    .strictObject({
      name: message,
      digest: hash,
      steps: z
        .array(
          z.strictObject({
            label: message,
            tool: id,
            elapsedMs: z.number().nonnegative(),
          }),
        )
        .max(32),
    })
    .optional(),
  revisionRequestId: z.uuid().optional(),
  id,
  concept: message,
  sourceId: id,
  version: hash,
  base: hash,
  start: time,
  end: time,
  sha256: hash,
  bytes: z.number().positive(),
  duration: time,
  width: z.number().positive(),
  height: z.number().positive(),
  hasAudio: z.boolean(),
  cost: z.number().nonnegative().optional(),
  reasons: message.optional(),
  clipId: id.optional(),
  // The original render base stays immutable when swapping sibling takes.
  switchBase: hash.optional(),
})
export const productionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  groups: z.array(group).max(512),
  events: z.array(cue).max(2048),
  sources: z.array(source).max(128),
  pilots: z.array(pilot).max(512),
})
export type Production = z.infer<typeof productionSchema>
export type Source = Production['sources'][number]
export type SourceVersion = Source['versions'][number]
export type Pilot = Production['pilots'][number]
const rev = {
  runId: z.uuid().optional(),
  generation: z.number().int().nonnegative().optional(),
  expectedRevision: z.number().int().nonnegative(),
  preview: z.boolean().optional(),
}
export const adoptAction = z.strictObject({
  kind: z.literal('adopt'),
  pilotId: id,
  reason: message,
})
export const recoverAction = z.strictObject({
  kind: z.literal('recover'),
  sourceId: id,
  version: hash,
})
export const productionAction = z.discriminatedUnion('kind', [
  z.strictObject({
    ...rev,
    kind: z.literal('group'),
    group: group.extend({
      overrides: z.array(z.strictObject({ memberId: id, motion })).max(8192),
    }),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('collect'),
    groupId: id,
    name: id,
    sceneId: id,
    objectIds: z.array(id).min(1).max(256).optional(),
    motion,
    staggerFrames: group.shape.staggerFrames,
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('animate'),
    groupId: id,
    motion,
    staggerFrames: z.number().int().min(0).max(3600).optional(),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('override'),
    groupId: id,
    memberId: id,
    motion: motion.nullable(),
  }),
  z.strictObject({ ...rev, kind: z.literal('unbind'), groupId: id }),
  z.strictObject({
    ...rev,
    kind: z.literal('events'),
    events: productionSchema.shape.events,
  }),
  z.strictObject({ ...rev, kind: z.literal('sync') }),
  z.strictObject({
    ...rev,
    kind: z.literal('register'),
    sourceId: id,
    engine,
    entry: file,
    fps: source.shape.fps,
    files: z.array(file).min(1).max(8192),
    bindings: version.shape.bindings,
    note: message,
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('variant'),
    sourceId: id,
    from: hash,
    changes: z
      .array(
        z.strictObject({
          id,
          before: binding.shape.needle,
          after: binding.shape.needle,
        }),
      )
      .min(1)
      .max(128),
    note: message,
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('cueVariant'),
    sourceId: id,
    from: hash,
    note: message,
    cues: z
      .array(
        z.strictObject({
          id,
          eventId: id,
          before: binding.shape.needle,
          template: binding.shape.needle,
          unit: z.enum(['seconds', 'frames']),
          origin: time.optional(),
        }),
      )
      .min(1)
      .max(128),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('cancelRender'),
    jobId: z.uuid(),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('render'),
    background: z.boolean().optional(),
    jobId: z.uuid().optional(),
    sourceId: id,
    version: hash,
    base: hash,
    id,
    concept: message,
    references: pilot.shape.references,
    width: z.number().int().min(16).max(8192).multipleOf(2),
    height: z.number().int().min(16).max(8192).multipleOf(2),
    start: time,
    end: time,
    composition: id.optional(),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('inspect'),
    sourceId: id,
    version: hash,
    offset: z.number().int().nonnegative().optional(),
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('checkout'),
    sourceId: id,
    version: hash,
  }),
  z.strictObject({
    ...rev,
    kind: z.literal('pilot'),
    sourceId: id,
    version: hash,
    base: hash,
    id,
    concept: message,
    references: pilot.shape.references,
    start: time,
    end: time,
    output: file,
    cost: pilot.shape.cost,
  }),
  recoverAction.extend(rev),
  adoptAction.extend({
    ...rev,
    replaceClipId: id.optional(),
    narrativeReviewId: hash.optional(),
    retime: retimePlan.optional(),
  }),
])
export type Action = z.infer<typeof productionAction>
export function emptyProduction(): Production {
  return { schemaVersion: 1, groups: [], events: [], sources: [], pilots: [] }
}
