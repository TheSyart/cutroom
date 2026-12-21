import { z } from 'zod'
const text = z.string().trim().min(1).max(512)
const key = z.string().trim().min(1).max(128)
const kind = z.enum([
  'recipe',
  'shot',
  'case',
  'native',
  'component',
  'audio',
  'image',
  'video',
  'voice',
])
const revision = z.number().int().nonnegative()
export const reference = z.strictObject({
  kind,
  scope: z.enum(['builtin', 'project', 'personal', 'online']),
  id: key,
  version: key,
})
export type Ref = z.infer<typeof reference>
const refs = z.array(reference).min(1).max(3)
const event = z.strictObject({ key, localMs: revision, action: text })
export const intent = z
  .strictObject({
    goal: text,
    query: text.optional(),
    kinds: z
      .array(kind)
      .min(1)
      .max(9)
      .default(['recipe', 'native', 'component', 'shot', 'case']),
    purpose: key.optional(),
    medium: key.optional(),
    technique: key.optional(),
    scope: reference.shape.scope.optional(),
    preferredIds: z.array(key).max(12).default([]),
    events: z.array(event).max(24).default([]),
    durationMs: revision.min(1).max(3600000).optional(),
    width: revision.min(1).max(7680).optional(),
    height: revision.min(1).max(7680).optional(),
    mode: z.enum(['stage', 'overlay', 'stage_pip']).default('stage'),
    avoid: z.array(key).max(20).default([]),
    localOnly: z.boolean().default(true),
  })
  .refine(
    (i) =>
      i.events.every(
        (e, j) =>
          e.localMs < (i.durationMs ?? Infinity) &&
          (!j || e.localMs > i.events[j - 1]!.localMs),
      ) && new Set(i.events.map((e) => e.key)).size === i.events.length,
    '事件需有序、唯一且位于片段内',
  )
export type Intent = z.infer<typeof intent>
export const search = z.strictObject({
  mode: z.literal('discover'),
  intent,
  limit: revision.min(1).max(20).default(6),
  cursor: z.uuid().optional(),
})
const queryId = z.uuid()
export const read = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('usage'), id: key.optional() }),
  z.strictObject({ mode: z.literal('detail'), queryId, refs }),
  z.strictObject({
    mode: z.literal('compare'),
    queryId,
    refs,
    evidenceIds: z.array(z.uuid()).min(1).max(3),
  }),
  z.strictObject({ mode: z.literal('archive_status'), jobId: key.optional() }),
])
const target = {
  requestId: key,
  expectedRevision: revision.optional(),
  runId: z.uuid().optional(),
  generation: revision.optional(),
}
export const bindings = z.strictObject({
  zoom: z.number().min(0.8).max(1.2).default(1),
  speed: z.number().min(0.8).max(1.2).default(1),
  durationMs: revision.min(100).max(36000).optional(),
  startMs: revision.max(86400000).default(0),
  subject: text.max(80).optional(),
  assetId: key.optional(),
})
export type Bindings = z.infer<typeof bindings>
export const use = z
  .discriminatedUnion('mode', [
    z.strictObject({
      ...target,
      mode: z.literal('audition'),
      queryId,
      refs,
      bindings: bindings.optional(),
    }),
    z.strictObject({
      ...target,
      mode: z.literal('prepare'),
      queryId,
      ref: reference,
      bindings: bindings.optional(),
      decision: z.strictObject({ reason: text, auditionId: z.uuid() }),
    }),
  ])
  .refine(
    (x) =>
      x.runId
        ? x.generation !== undefined && x.expectedRevision === undefined
        : x.expectedRevision !== undefined && x.generation === undefined,
    '指定 revision 或 runId 与 generation',
  )
export const collect = z.discriminatedUnion('mode', [
  z.strictObject({
    mode: z.literal('case_visibility'),
    expectedRevision: revision,
    requestId: key,
    ref: reference,
    listed: z.boolean(),
  }),
  z.strictObject({
    mode: z.literal('nominate'),
    requestId: key,
    expectedRevision: revision,
    sceneId: key,
  }),
  z.strictObject({
    mode: z.enum(['retry', 'withdraw', 'restore']),
    requestId: key,
    expectedRevision: revision,
    jobId: key,
  }),
])
export type Request =
  | z.infer<typeof search>
  | z.infer<typeof read>
  | z.infer<typeof use>
  | z.infer<typeof collect>
export type Access =
  'ready' | 'needs_review' | 'project_only' | 'reference_only' | 'blocked'
export type CraftTier = 'full_port' | 'full_source' | 'crafted' | 'style_guide'
export type Entry = {
  ref: Ref
  label: string
  familyId: string
  access: Access
  terms: string
  actions: string
  engine: string
  editable: boolean
  reason?: string
  durationMs?: number
  caseStudy?: {
    approval: 'creator' | 'independent'
    sourceVersion: string
    references: Ref[]
    pilotId?: string
    sourceId?: string
    currentlyPlaced?: boolean
  }
  purpose?: string
  medium?: string
  technique?: string
  category?: string
  desc?: string
  fit?: string
  tags?: string[]
  scenes?: string[]
  useHint?: string
  reference?: string
  sourceRef?: string
  hasLocalPort?: boolean
  craftTier?: CraftTier
}
