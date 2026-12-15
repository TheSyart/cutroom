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
    expect(audit.samples[2]?.frames).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 25),
    )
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

it('recovers a short subject action between the coarse samples and keeps genuinely frozen seconds', async () => {
  const pulse = {
    ...scene,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 60,
    designBrief: undefined,
  }
  const audit = await inspectMotionContinuity([pulse], 2, async (_, probes) =>
    probes.map((p) => ({
      ...p,
      status: p.frames.includes(8) ? 'changed' : 'review',
    })),
  )
  expect(audit.failedSeconds).toEqual([1])
  expect(audit.samples[0]?.frames).toContain(8)
})

it('checks the sole foreground before a cued subject appears, then checks the authored subject', async () => {
  const staged: MotionScene = {
    ...scene,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 90,
    cues: [{ key: 'repo', label: '地址入场', localTime: 1.5 }],
    objects: [
      scene.objects[0]!,
      {
        ...scene.objects[0]!,
        id: 'address',
        enter: { kind: 'wipe-right', at: 'repo', duration: 0.2 },
      },
    ],
    designBrief: { look: '纸本', palette: ['#ffffff'], subject: 'address' },
  }
  const seen = await inspectMotionContinuity([staged], 3, async (_, probes) =>
    probes.map((p) => ({
      ...p,
      status: p.subject === 'line' ? 'changed' : 'review',
    })),
  )
  expect(
    seen.samples.map((s) => [s.startFrame, s.endFrame, s.subject, s.status]),
  ).toEqual([
    [0, 30, 'line', 'subject_changed'],
    [30, 45, 'line', 'subject_changed'],
    [45, 60, 'address', 'no_subject_change'],
    [60, 90, 'address', 'no_subject_change'],
  ])
  expect(seen.failedSeconds).toEqual([2])
})

it('requires stability and visibility for every reachable frame of a declared reading hold', async () => {
  const held: MotionScene = {
    ...scene,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 60,
    designBrief: {
      ...scene.designBrief!,
      holds: [{ startFrame: 0, endFrame: 60, reason: '地址栏供阅读' }],
    },
  }
  const audit = await inspectMotionContinuity([held], 2, async (_, probes) =>
    probes.map((p) => ({
      ...p,
      status: p.frames.includes(9) ? 'review' : 'hold',
    })),
  )
  expect(audit.failedSeconds).toEqual([0])
  expect(audit.exemptSeconds).toEqual([1])
})

it('leaves an ambiguous foreground or missing refinement unverified', async () => {
  const staged: MotionScene = {
    ...scene,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 30,
    objects: [
      scene.objects[0]!,
      { ...scene.objects[0]!, id: 'other' },
      { ...scene.objects[0]!, id: 'later', enter: { kind: 'fade-up', at: 2 } },
    ],
    designBrief: { look: '纸本', palette: ['#ffffff'], subject: 'later' },
  }
  const noTarget = await inspectMotionContinuity([staged], 1, async () => {
    throw Error('unexpected target')
  })
  expect(noTarget.samples[0]?.status).toBe('unverified')
  const missing = await inspectMotionContinuity(
    [
      {
        ...scene,
        startFrame: 0,
        sourceInFrame: 0,
        durationFrames: 30,
        designBrief: undefined,
      },
    ],
    1,
    async (_, probes) =>
      probes[0]!.frames.length > 3
        ? undefined
        : probes.map((p) => ({ ...p, status: 'review' })),
  )
  expect(missing.failedSeconds).toEqual([0])
  expect(missing.samples[0]?.status).toBe('unverified')
})

it('checks distinct information beats on the same subject even inside one second', async () => {
  const shot = {
    ...scene,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 30,
    designBrief: {
      ...scene.designBrief!,
      holds: [],
      beats: [
        { frame: 0, cue: '下单', action: '订单出现' },
        { frame: 15, cue: '分发', action: '连线展开' },
      ],
    },
  }
  const report = await inspectMotionContinuity([shot], 1, async (_, probes) =>
    probes.map((p) => ({
      ...p,
      status: p.projectFrame === 0 ? 'changed' : 'review',
    })),
  )
  expect(report.samples.map((s) => s.startFrame)).toEqual([0, 15])
  expect(report.failedSeconds).toEqual([0])
  expect(report.samples[1]).toMatchObject({
    cue: '分发',
    action: '连线展开',
    status: 'no_subject_change',
  })
})
