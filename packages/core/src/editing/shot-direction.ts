import { z } from 'zod'
const line = z.string().trim().min(1).max(400)
const unit = z.number().min(0).max(1)
const mark = z
  .strictObject({
    subjectId: line,
    depth: z.enum(['front', 'middle', 'back']),
    x: unit,
    y: unit,
    width: unit.positive(),
    height: unit.positive(),
  })
  .refine(
    (m) => m.x + m.width <= 1.000001 && m.y + m.height <= 1.000001,
    '调度范围须在画面内',
  )
const beat = z
  .strictObject({
    at: unit,
    focus: line,
    action: line,
    marks: z.array(mark).min(1).max(40),
    occlusionReason: line.optional(),
    cameraPurpose: line.optional(),
    sound: line.optional(),
  })
  .refine(
    (b) =>
      b.marks.some((m) => m.subjectId === b.focus) &&
      new Set(b.marks.map((m) => m.subjectId)).size === b.marks.length,
    '每个主体只出现一次且须包含焦点',
  )
const idea = z
  .object({
    narrative: line,
    staging: line,
    playback: line.optional(),
    reveal: line.optional(),
    misreading: line.optional(),
  })
  .strict()

// An editorial observation is a claim with provenance. Its presence alone is
// never evidence of playback, user consent or a successful creative review.
export const shotDirectionSchema = z
  .object({
    question: line.optional(),
    visibleAnswer: line.optional(),
    evidence: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('source'), source: line }).strict(),
      z.object({ kind: z.literal('illustration'), label: line }).strict(),
      z.object({ kind: z.literal('unverified'), missing: line }).strict(),
    ]),
    emotion: line.optional(),
    subject: line,
    action: line,
    camera: line.optional(),
    blocking: z
      .strictObject({
        subjectId: line,
        beats: z
          .array(beat)
          .min(2)
          .max(64)
          .refine(
            (beats) => beats.every((b, i) => !i || b.at > beats[i - 1]!.at),
            '调度点按镜头内相对时间严格递增',
          )
          .optional(),
        focus: line,
        arrival: line,
        eventId: line.optional(),
        cameraId: line.optional(),
        soundClipId: line.optional(),
        transferTo: line.optional(),
        proofAt: z.number().nonnegative().optional(),
        revealAt: z.number().nonnegative().optional(),
      })
      .optional(),
    transition: line.optional(),
    sound: line.optional(),
    form: z.enum(['card', 'demonstration', 'hold', 'action']).optional(),
    holdReason: line.optional(),
    target: line.optional(),
    gestureTarget: line.optional(),
    alternatives: z
      .array(idea)
      .min(2)
      .max(6)
      .refine(
        (ideas) =>
          new Set(ideas.map((i) => JSON.stringify([i.narrative, i.staging])))
            .size === ideas.length,
        '候选方案须写出不同的叙事或镜头表现。',
      )
      .optional(),
    selection: line.optional(),
  })
  .strict()

export type ShotDirection = z.infer<typeof shotDirectionSchema>
