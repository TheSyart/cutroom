import { randomUUID } from 'node:crypto'
import {
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
  readdir,
} from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import {
  active,
  digest,
  loadTasks,
  previewTask,
  update,
  type Context,
  type Edition,
} from './tasks'
import { declareIntent, freezeIntents } from './intent'
import { coversMotionEvidence } from './coverage'
import type { Assessment } from './assessment'
import { timelineSpeech } from './speech-cues'

async function isolated(run: (ctx: Context) => Promise<void>) {
  const projectPath = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-intent-')),
  )
  try {
    await run({
      projectPath,
      sessionId: randomUUID(),
      project: {
        projectId: randomUUID(),
        revision: 1,
        clips: [],
        subtitles: [],
        assets: [],
        motionScenes: [],
      },
    } as unknown as Context)
  } finally {
    await rm(projectPath, { recursive: true, force: true })
  }
}
it('B07 accepts an independently confirmed pre-authored reading hold only on its cue and interval', () =>
  isolated(async (ctx) => {
    const taskId = await previewTask(ctx)
    const epoch = active(await loadTasks(ctx))!.epoch
    const input = {
      taskId,
      epoch,
      expectedRevision: 1,
      requestId: randomUUID(),
      start: 0,
      end: 4,
      cue: '安全须知',
      reason: '需要读完文字',
      effect: '文字保持可见',
    }
    const saved = await declareIntent(ctx, input)
    expect(await declareIntent(ctx, input)).toEqual(saved)
    ctx.project.motionScenes = [{ startFrame: 0, durationFrames: 240 } as never]
    ctx.project.revision++
    await expect(
      declareIntent(ctx, {
        ...input,
        requestId: randomUUID(),
        expectedRevision: 2,
      }),
    ).rejects.toMatchObject({ code: 'intent_too_late' })
    const edition = {
      revision: 2,
      duration: 8,
      motionReview: [
        { start: 0, end: 4, cue: input.cue },
        { start: 4, end: 8, cue: '下水示范' },
      ],
      holds: [{ start: 0, end: 4, message: '原始停滞' }],
    } as Edition
    freezeIntents(active(await loadTasks(ctx))!, edition)
    const check = (at: number, confirmed: boolean) =>
      coversMotionEvidence(
        {
          issues: [],
          hostReview: {
            changes: [
              { at: 1, before: '须知', after: '须知' },
              { at: 5, before: '岸上', after: '入水' },
            ],
            intentReviews: [
              {
                at,
                requestId: input.requestId,
                confirmed,
                observation: '须知始终清晰可读',
              },
            ],
          },
          evidence: {
            observations: [
              { at: 1, kind: 'video' },
              { at: 5, kind: 'video' },
            ],
          },
        } as unknown as Assessment,
        edition,
      )
    expect(check(1, true)).toBe(true)
    expect(check(1, false)).toBe(false)
    expect(check(4, true)).toBe(false)
    edition.holds![0]!.end = 4.01
    expect(check(1, true)).toBe(false)
    edition.holds = [{ start: 4, end: 8, message: '另一句停滞' }]
    expect(check(1, true)).toBe(false)
    expect(check(5, true)).toBe(false)
  }))
it('B06 maps spoken segments after cuts and speed changes, excluding muted copies', () =>
  isolated(async (ctx) => {
    const clip = {
      assetId: 'voice',
      timelineStart: 2,
      sourceIn: 4,
      sourceOut: 10,
      speed: 2,
      volume: 1,
      muted: false,
    }
    ctx.project.clips = [clip, { ...clip, muted: true }] as never
    expect(
      timelineSpeech(
        ctx.project,
        new Map([
          [
            'voice',
            {
              segments: [
                { start: 2, end: 6, text: '平台分发' },
                { start: 6, end: 12, text: '骑手接单' },
              ],
            },
          ],
        ]),
      ),
    ).toEqual([
      { start: 2, end: 3, text: '平台分发' },
      { start: 3, end: 5, text: '骑手接单' },
    ])
  }))
it('D04 reads legacy status passively and snapshots its exact bytes before first write', () =>
  isolated(async (ctx) => {
    await previewTask(ctx)
    const dir = join(ctx.projectPath, '.cutroom'),
      path = join(dir, 'review-tasks.json')
    const legacy = JSON.stringify({
      ...(await loadTasks(ctx)),
      schemaVersion: 1,
    })
    await writeFile(path, legacy)
    expect((await loadTasks(ctx)).schemaVersion).toBe(1)
    await update(ctx, (db) => {
      active(db)!.epoch++
    })
    expect((await loadTasks(ctx)).schemaVersion).toBe(2)
    const backup = (await readdir(dir)).find((n) => n.endsWith('.bak'))!
    expect(await readFile(join(dir, backup), 'utf8')).toBe(legacy)
    await writeFile(
      path,
      JSON.stringify({ ...JSON.parse(legacy), schemaVersion: 42 }),
    )
    await expect(update(ctx, () => true)).rejects.toMatchObject({
      code: 'task_identity_mismatch',
    })
  }))

it('D04 preserves an interrupted v1 checkpoint and makes a complete backup before migration', () =>
  isolated(async (ctx) => {
    await previewTask(ctx)
    const dir = join(ctx.projectPath, '.cutroom'),
      path = join(dir, 'review-tasks.json')
    const legacy =
      JSON.stringify({ ...(await loadTasks(ctx)), schemaVersion: 1 }, null, 2) +
      '\n'
    const interrupted = path + '.v1-' + digest(legacy) + '.bak'
    await writeFile(path, legacy)
    await writeFile(interrupted, legacy.slice(0, 12))
    await update(ctx, (db) => {
      active(db)!.epoch++
    })
    expect((await loadTasks(ctx)).schemaVersion).toBe(2)
    const copies = await Promise.all(
      (await readdir(dir))
        .filter((n) => n.endsWith('.bak'))
        .map((n) => readFile(join(dir, n), 'utf8')),
    )
    expect(copies).toHaveLength(2)
    expect(copies).toContain(legacy)
    expect(await readFile(interrupted, 'utf8')).toBe(legacy.slice(0, 12))
  }))
