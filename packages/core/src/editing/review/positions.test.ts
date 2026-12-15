import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { MOTION_FPS } from '../motion-constants'
import type { VideoProject } from '../types'
import { pictureKey } from '../production/service'
import type { Pilot } from '../production/schema'
import { positions } from './positions'
import { submit } from './server'
import type { Task, Edition } from './tasks'

// Run the exact unbundled mapping logic that the loopback server ships.
const timeline = join(
  __dirname,
  '../../../../../desktop/src/renderer/public/review/timeline.js',
)
const { align, clock } = await import(timeline)

const empty = (): VideoProject =>
  ({
    tracks: [{ id: 'film', kind: 'video' }],
    assets: [{ id: 'source', displayName: '同一素材' }],
    clips: [],
    motionScenes: [],
    subtitles: [],
    production: {
      schemaVersion: 1,
      groups: [],
      events: [],
      pilots: [],
      sources: [],
    },
  }) as unknown as VideoProject
const fingerprints = new Map([['source', 'same-bytes']])
function clip(id: string, timelineStart: number, speed = 1) {
  return {
    id,
    timelineStart,
    assetId: 'source',
    trackId: 'film',
    sourceIn: 1,
    sourceOut: 4,
    speed,
  } as VideoProject['clips'][number]
}
function version(project: VideoProject, range?: Edition['reviewRange']) {
  const duration = range ? (range.endFrame - range.startFrame) / range.fps : 20
  return {
    versionId: randomUUID(),
    duration,
    ...positions(project, duration, fingerprints, range),
  }
}
describe('review edition index', () => {
  it('pins unused model views to the exact edition and rejects changed bytes', () => {
    const project = empty()
    const original = version(project)
    const next = {
      ...original,
      ...positions(project, 20, new Map([['source', 'new-bytes']])),
      versionId: randomUUID(),
    }
    const task = { feedback: [], versions: [original, next] } as unknown as Task
    const subject = original.locator.subjects.find((s) => s.kind === 'asset')!
    const row = {
      versionId: original.versionId,
      at: 0,
      subjectKey: subject.key,
      text: '修模型',
    }
    expect(
      submit(task, { batchId: randomUUID(), items: [row] })[0]?.subject,
    ).toMatchObject({ id: 'source', version: 'same-bytes' })
    expect(() =>
      submit(task, {
        batchId: randomUUID(),
        items: [{ ...row, versionId: next.versionId }],
      }),
    ).toThrow()
  })
  it('maps the actual repeated occurrence and rejects a missing duplicate, even in a cropped range', () => {
    const p = empty()
    p.clips = [clip('first', 1), clip('second', 6)]
    const before = version(p)
    expect(before.locator.subjects[0]!.label).not.toEqual(
      before.locator.subjects[1]!.label,
    )
    p.clips = [clip('second', 1, 2), clip('first', 4)]
    const after = version(p)
    expect(align(before, after, 7)).toMatchObject({ at: 1.5, rate: 0.5 })
    expect(align(after, before, 1.5)).toMatchObject({ at: 7, rate: 2 })
    const range = version(p, { startFrame: 40, endFrame: 65, fps: 30 })
    expect(align(before, range, 7).at).toBeCloseTo(1.5 - 40 / 30)
    expect(align(before, range, 2)).toBeUndefined()
    p.clips = [clip('first', 4)]
    expect(align(before, version(p), 7)).toBeUndefined()
    const old = { anchors: before.anchors, duration: before.duration }
    expect(align(old, after, 7).at).toBeCloseTo(1.5)
    expect(align(old, after, 9)).toBeUndefined()
  })

  it('aligns motion-only trims, speed and named cues on a local scene clock', () => {
    const p = empty()
    p.motionScenes = [
      {
        id: 'scene',
        name: '交换',
        startFrame: MOTION_FPS,
        durationFrames: 4 * MOTION_FPS,
        sourceInFrame: 0,
        objects: [
          { id: 'card', name: '卡片', parts: [{ id: 'arm', name: '摇臂' }] },
        ],
        cues: [{ key: 'flash', label: '闪光', localTime: 2 }],
      },
    ] as unknown as VideoProject['motionScenes']
    const from = version(p)
    expect(from.anchors).toHaveLength(0)
    expect(from.chapters).toEqual([
      { at: 1, title: '交换' },
      { at: 3, title: '闪光' },
    ])
    Object.assign(p.motionScenes![0]!, {
      startFrame: 4 * MOTION_FPS,
      sourceInFrame: MOTION_FPS,
      playback: { rate: 2 },
    })
    const to = version(p)
    expect(align(from, to, 3)).toMatchObject({
      at: 4.5,
      label: '共同事件 · 闪光',
    })
    expect(align(from, to, 4)).toMatchObject({ at: 5, rate: 0.5 })
    expect(align(from, to, 1.5)).toBeUndefined()
    const range = version(p, { startFrame: 135, endFrame: 180, fps: 30 })
    expect(align(from, range, 4).at).toBeCloseTo(0.5)
    expect(clock(range, 0.5)).toBe('00:05.00')
    const task = { feedback: [], versions: [to, range] } as unknown as Task
    const part = range.locator.subjects.find((s) => s.kind === 'part')!
    const row = {
      versionId: range.versionId,
      at: 0.5,
      subjectKey: part.key,
      text: '让摇臂再慢一点。',
    }
    const batch = { batchId: randomUUID(), items: [row] }
    expect(submit(task, batch)[0]).toMatchObject({
      subject: { id: 'arm', objectId: 'card', sceneId: 'scene' },
      at: 0.5,
      projectAt: 5,
    })
    expect(submit(task, batch)).toHaveLength(1)
    expect(() =>
      submit(task, { ...batch, items: [{ ...row, subjectKey: 'frame' }] }),
    ).toThrow('同一批次')
    const wrong = { ...row, versionId: to.versionId }
    for (const input of [
      { ...wrong, at: 2 },
      { ...wrong, subjectKey: 'invented' },
      { ...row, at: 1.5 },
    ])
      expect(() =>
        submit(task, { batchId: randomUUID(), items: [row, input] }),
      ).toThrow('批注对象')
    expect(task.feedback).toHaveLength(1)
  })

  it('resolves shared production events, including dialogue dependencies, without projecting missing cues', () => {
    const p = empty()
    p.subtitles = [
      { id: 'intro', start: 2, end: 3, text: '开始' },
    ] as VideoProject['subtitles']
    p.production!.events = [
      { id: 'first', subtitleId: 'intro', actions: [] },
      { id: 'second', after: 'first', offset: 0.75, actions: [] },
    ]
    const from = version(p)
    p.subtitles[0]!.start = 1
    expect(align(from, version(p), 2.75)).toMatchObject({ at: 1.75 })
    expect(align(from, version(p), 2.5)).toBeUndefined()
    p.subtitles = []
    expect(version(p).locator.events).toHaveLength(0)
  })

  it('aligns a different take of the adopted shot to the full film and its handled review range', () => {
    const p = empty()
    const take = {
      id: 'A',
      sourceId: 'main',
      version: 'v1',
      base: pictureKey(p),
      start: 4,
      end: 7,
      duration: 3,
      sha256: 'one',
      concept: '第一版',
    } as Pilot
    const from = {
      ...positions(p, 3, new Map(), undefined, take),
      duration: 3,
      pilotId: take.id,
    }
    const chosen = {
      ...take,
      id: 'B',
      version: 'v2',
      clipId: 'picked',
      sha256: 'same-bytes',
    }
    p.production!.pilots = [chosen]
    p.clips = [{ ...clip('picked', 4), sourceIn: 0, sourceOut: 3 }]
    expect(align(from, version(p), 1.25)).toMatchObject({ at: 5.25 })
    const range = version(p, { startFrame: 150, endFrame: 180, fps: 30 })
    expect(align(range, from, 0.25)).toMatchObject({ at: 1.25 })
    expect(align(from, range, 0.7)).toBeUndefined()
    p.production!.pilots[0]!.base = 'changed'
    expect(align(from, version(p), 1.25)).toBeUndefined()
  })
})

it('indexes consecutive spoken beats on one subject after trim and retiming', () => {
  const p = empty()
  p.motionScenes = [
    {
      id: 'orders',
      name: '配送',
      startFrame: 30,
      durationFrames: 60,
      sourceInFrame: 30,
      playback: { rate: 2 },
      objects: [],
      designBrief: {
        beats: [
          { frame: 0, cue: '已剪掉', action: '退场' },
          { frame: 30, cue: '订单', action: '生成订单' },
          { frame: 60, cue: '分发', action: '显示连线' },
        ],
      },
    },
  ] as unknown as VideoProject['motionScenes']
  expect(version(p).motionReview).toEqual([
    { start: 1, end: 1.5, cue: '订单' },
    { start: 1.5, end: 3, cue: '分发' },
  ])
})
