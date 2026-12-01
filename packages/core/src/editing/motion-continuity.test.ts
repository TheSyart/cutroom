import { describe, expect, it } from 'vitest'
import { inspectMotionContinuity } from './motion-continuity'
import type { MotionScene } from './motion-schema'

const scene: MotionScene = {
  id: 'route',
  name: '路由',
  story: '',
  mode: 'overlay',
  version: 1,
  startFrame: 15,
  durationFrames: 90,
  sourceInFrame: 10,
  objects: [
    {
      id: 'line',
      name: '路径',
      html: '<i/>',
      draw: '',
      markers: [],
      bounds: { x: 0, y: 0, width: 20, height: 10 },
    },
  ],
  designBrief: {
    look: '纸本',
    palette: ['#ffffff'],
    subject: 'line',
    holds: [{ startFrame: 55, endFrame: 85, reason: '阅读结果' }],
  },
}

describe('whole-film foreground inspection', () => {
  it('covers leading, trailing and fractional gaps, static subject and reading seconds', async () => {
    const audit = await inspectMotionContinuity(
      [scene],
      4.2,
      async (_, probes) =>
        probes.map((probe) => ({
          ...probe,
          status: probe.hold
            ? 'hold'
            : probe.projectFrame === 30
              ? 'review'
              : 'changed',
        })),
    )
    expect(
      audit.samples.map((s) => [s.startFrame, s.endFrame, s.status]),
    ).toEqual([
      [0, 15, 'uncovered'],
      [15, 30, 'subject_changed'],
      [30, 60, 'no_subject_change'],
      [60, 90, 'reading_hold'],
      [90, 105, 'subject_changed'],
      [105, 120, 'uncovered'],
      [120, 126, 'uncovered'],
    ])
    expect(audit.failedSeconds).toEqual([0, 1, 3, 4])
    expect(audit.exemptSeconds).toEqual([2])
    expect(audit.samples[2]?.frames).toEqual([25, 39, 54])
    expect(audit).toMatchObject({
      passed: false,
      wholeFilm: true,
      checkedSeconds: 5,
      nextSecond: null,
    })
  })

  it('returns complete, monotonic paged coverage and never counts missing renders or lost anchors as movement', async () => {
    const s = {
      ...scene,
      startFrame: 0,
      durationFrames: 100,
      designBrief: undefined,
      playback: { rate: 2 },
    }
    const first = await inspectMotionContinuity([s], 100 / 30, undefined, {
      maxSeconds: 2,
    })
    expect(first).toMatchObject({
      nextSecond: 2,
      passed: false,
      wholeFilm: false,
      frameCounts: { unverified: 60 },
    })
    const last = await inspectMotionContinuity(
      [s],
      100 / 30,
      async (_, probes) => probes.map((p) => ({ ...p, status: 'changed' })),
      { startSecond: first.nextSecond! },
    )
    expect(last.samples.map((x) => x.frames)).toEqual([
      [130, 158, 188],
      [190, 198, 208],
    ])
    expect(last).toMatchObject({
      nextSecond: null,
      passed: true,
      wholeFilm: false,
      startFrame: first.endFrame,
    })
    const lost = {
      ...s,
      anchor: { status: 'lost' as const, clipId: 'old', sourceTime: 2 },
    }
    expect(
      (await inspectMotionContinuity([lost], 1)).frameCounts.uncovered,
    ).toBe(30)
  })

  it('withholds a pass for overlapping scenes, a backdrop-only scene', async () => {
    const second = { ...scene, id: 'other' }
    expect(
      (await inspectMotionContinuity([scene, second], 3.5)).frameCounts
        .unverified,
    ).toBe(90)
    const backdrop = {
      ...scene,
      objects: [{ ...scene.objects[0]!, layer: 'backdrop' as const }],
    }
    const unsupported = await inspectMotionContinuity(
      [backdrop],
      3.5,
      async () => {
        throw Error('no foreground')
      },
    )
    expect(unsupported.frameCounts.unverified).toBe(90)
  })
})
