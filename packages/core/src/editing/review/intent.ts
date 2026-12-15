import { isDeepStrictEqual } from 'node:util'
import type { z } from 'zod'
import type { intentInput } from './intent-schema'
import {
  fail,
  own,
  update,
  type Context,
  type Task,
  type Edition,
} from './tasks'
import { MOTION_FPS } from '../motion-constants'
export async function declareIntent(
  ctx: Context,
  input: z.infer<typeof intentInput>,
) {
  return update(ctx, (db) => {
    const t = own(ctx, db, input.taskId, input.epoch)
    const declarations = (t.intents ??= [])
    const prior = declarations.find((i) => i.requestId === input.requestId)
    if (prior) {
      const { sequence: _, directionVersion: __, ...record } = prior
      if (!isDeepStrictEqual(record, input)) fail('同一创作意图编号不能改写。')
      return prior
    }
    if (
      input.end <= input.start ||
      input.expectedRevision !== ctx.project.revision
    )
      fail('请核对声明时间和当前工程修订。')
    const overlap = (a: number, b: number) => input.start < b && input.end > a
    if (
      (ctx.project.motionScenes ?? []).some((s) =>
        overlap(
          s.startFrame / MOTION_FPS,
          (s.startFrame + s.durationFrames) / MOTION_FPS,
        ),
      ) ||
      t.versions.some((v) =>
        v.locator?.motion.some((m) =>
          overlap(m.start + v.locator!.start, m.end + v.locator!.start),
        ),
      )
    )
      fail('该区间已制作，不能事后追加停留理由。', 'intent_too_late')
    const record = {
      ...input,
      sequence: db.sequence + 1,
      directionVersion: t.directionVersion,
    }
    declarations.push(record)
    return record
  })
}
// Only a prior declaration on the project clock can be frozen into a new edition.
export function freezeIntents(t: Task, v: Edition) {
  if (v.reviewRange || v.pilotId) return
  v.intents = (t.intents ?? []).filter(
    (i) =>
      i.directionVersion === t.directionVersion &&
      i.epoch === t.epoch &&
      i.expectedRevision < v.revision &&
      i.end <= v.duration + 0.001 &&
      v.motionReview?.some(
        (c) =>
          c.cue.split(' / ').includes(i.cue) &&
          c.start <= i.start &&
          c.end >= i.end,
      ),
  )
}
