import { timelineLayout } from './timeline-layout'
import { describe, expect, it } from 'vitest'
import { agentEditCommandSchema } from './agent-edit-commands'
import {
  CAMERA_IDENTITY,
  cameraMatrix3d,
  cameraQuad,
  evaluateCameraClip,
  listCameraClips,
  zoomViewport,
} from './camera'
import { applyVideoProjectCommand } from './commands'
import { applyDraftCommands } from './draft-observation'
import { defaultMotionPip, resolveMotionPipFrame } from './motion'
import { queryTimeline } from './timeline-query'
import {
  videoProjectSchema,
  type CameraClip,
  type VideoProject,
  type VideoProjectCommand,
} from './types'

const source = {
  id: 'source',
  kind: 'video' as const,
  path: 'assets/s.mp4',
  displayName: '屏幕录制',
  duration: 10,
  width: 1920,
  height: 1080,
}
const video = {
  id: 'picture',
  trackId: 'main',
  assetId: 'source',
  timelineStart: 0,
  sourceIn: 0,
  sourceOut: 10,
  speed: 1,
  volume: 1,
  muted: false,
  transform: { scale: 1, x: 0, y: 0 },
}
function project(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p',
    name: 'test',
    revision: 1,
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    assets: [source],
    tracks: [{ id: 'main', name: '主画面', index: 0, kind: 'video' }],
    clips: [video],
    canvas: { fit: 'contain', background: '#000000' },
    subtitles: [],
  }
}
function camera(patch: Partial<CameraClip> = {}): CameraClip {
  return {
    id: 'cam',
    target: { kind: 'clip', clipId: 'picture' },
    start: 1,
    end: 9,
    enter: 3,
    exit: 3,
    from: { ...CAMERA_IDENTITY },
    to: { ...CAMERA_IDENTITY, zoom: 3, focusX: 0.7, tiltY: 16 },
    easing: 'ease-in-out',
    ...patch,
  }
}
function run(p: VideoProject, command: VideoProjectCommand) {
  return applyVideoProjectCommand(p, command).project
}
function frame(p: VideoProject, t: number) {
  return (p.cameraClips ?? [])
    .map((c) => evaluateCameraClip(c, t))
    .find(Boolean)
}
function expectSameFrame(
  original: CameraClip,
  originalTime: number,
  p: VideoProject,
  t: number,
) {
  const expected = evaluateCameraClip(original, originalTime)!
  const actual = frame(p, t)!
  expect(actual.zoom).toBeCloseTo(expected.zoom, 10)
  expect(actual.focusX).toBeCloseTo(expected.focusX, 10)
  expect(actual.tiltY).toBeCloseTo(expected.tiltY, 10)
}

describe('camera timeline', () => {
  it('samples half-open phases with independent window and source framing', () => {
    const clip = camera({
      easing: 'linear',
      target: { kind: 'presenter', sceneId: 'pip' },
      to: {
        ...CAMERA_IDENTITY,
        zoom: 3,
        window: { x: 0, y: 0, width: 1, height: 1 },
        crop: { left: 0.3, top: 0.2, right: 0, bottom: 0 },
      },
    })
    const base = { x: 0.5, y: 0.2, width: 0.4, height: 0.6 }
    expect(evaluateCameraClip(clip, 0)).toBeNull()
    expect(evaluateCameraClip(clip, clip.start, base)?.window).toEqual(base)
    expect(evaluateCameraClip(clip, 2.5, base)).toMatchObject({
      zoom: 2,
      window: { x: 0.25, y: 0.1, width: 0.7, height: 0.8 },
      crop: { left: 0.15 },
    })
    expect(evaluateCameraClip(clip, 5, base)?.zoom).toBe(3)
    expect(evaluateCameraClip(clip, 7.5, base)?.zoom).toBe(2)
    expect(evaluateCameraClip(clip, clip.end)).toBeNull()
  })

  it('produces identity, off-centre zoom and perspective corners at the CSS and FFmpeg transform boundary', () => {
    expect(cameraQuad(CAMERA_IDENTITY, 100, 60)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 60 },
      { x: 100, y: 60 },
    ])
    expect(
      cameraQuad({ ...CAMERA_IDENTITY, zoom: 2, focusX: 0 }, 100, 60)[0],
    ).toEqual({ x: 0, y: -30 })
    const state = {
      ...CAMERA_IDENTITY,
      tiltX: -30,
      tiltY: 30,
      rotation: 27,
      zoom: 1.6,
      focusX: 0.3,
      perspective: 1,
    }
    const corners = cameraQuad(state, 1920, 1080)
    const m = cameraMatrix3d(state, 1920, 1080)
    expect(m[3]).not.toBe(0)
    expect(corners[3].x).toBeCloseTo(
      (1920 * m[0]! + 1080 * m[4]! + m[12]!) /
        (1920 * m[3]! + 1080 * m[7]! + m[15]!),
      8,
    )
    expect(
      corners.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
    ).toBe(true)
  })

  it('reads a legacy zoom without mutating it, migrates on first edit, and keeps its exact viewport', () => {
    const p = project()
    const a = {
      id: 'zoom',
      kind: 'zoom' as const,
      start: 1,
      end: 4,
      x: 0,
      y: 0.7,
      width: 0.1,
      height: 0.25,
      color: '#ffaa00',
    }
    p.annotations = [a]
    expect(videoProjectSchema.parse(p).cameraClips).toBeUndefined()
    expect(
      queryTimeline(p, { cameraIds: ['zoom'] }).cameraClips[0],
    ).toMatchObject({ id: 'zoom', legacy: true })
    const result = run(p, {
      type: 'updateCameraClip',
      cameraId: 'zoom',
      patch: { easing: 'ease-out' },
    })
    expect(result.annotations).toEqual([])
    expect(result.cameraClips![0]?.id).toBe('zoom')
    expect(p.annotations).toEqual([a])
    const origin = cameraQuad(frame(result, 1.5)!, 100, 80)[0]
    const expected = zoomViewport(a)
    expect(origin.x).toBeCloseTo((-100 * expected.x) / expected.size)
    expect(origin.y).toBeCloseTo((-80 * expected.y) / expected.size)
  })

  it('uses the same validated operations for ordinary and draft agents; rejects overlap, bad source binding and invalid phases', () => {
    const p = project()
    const command = { type: 'addCameraClip' as const, clip: camera() }
    expect(agentEditCommandSchema.parse(command)).toEqual(command)
    const applied = applyDraftCommands(p, [command])
    expect(applied.change).toMatchObject({ cameraClipIds: ['cam'], time: 1 })
    expect(
      queryTimeline(applied.project, { cameraIds: ['cam'] }).cameraClips[0],
    ).toMatchObject({ targetMissing: false, to: { zoom: 3 } })
    const seen = applied.project
    expect(() =>
      run(seen, { ...command, clip: camera({ id: 'other' }) }),
    ).toThrow(/重叠/)
    expect(() => run(p, { ...command, clip: camera({ end: 11 }) })).toThrow(
      /范围/,
    )
    expect(() =>
      run(p, {
        ...command,
        clip: camera({ target: { kind: 'clip', clipId: 'absent' } }),
      }),
    ).toThrow(/找不到/)
    expect(() => run(p, { ...command, clip: camera({ exit: 7 }) })).toThrow(
      /时长/,
    )
    const removed = run(seen, { type: 'deleteClip', clipId: 'picture' })
    expect(listCameraClips(removed)[0]?.targetMissing).toBe(true)
    const replaced = run(removed, { type: 'addClip', assetId: 'source' })
    const rebound = run(replaced, {
      type: 'updateCameraClip',
      cameraId: 'cam',
      patch: { target: { kind: 'main' } },
    })
    expect(listCameraClips(rebound)[0]?.targetMissing).toBe(false)
    expect(
      run(rebound, { type: 'deleteCameraClip', cameraId: 'cam' }).cameraClips,
    ).toEqual([])
  })

  it('preserves sub-millisecond scene and object cues byte-for-byte in ordinary and draft camera operations', () => {
    const p = project()
    const cue = {
      key: 'word',
      assetId: 'source',
      sourceTime: 1.234567,
      localTime: 1.234567,
    }
    p.motionScenes = [
      {
        id: 'titles',
        name: '标题',
        startFrame: 0,
        durationFrames: 90,
        sourceInFrame: 0,
        version: 1,
        mode: 'overlay',
        story: '精确对齐文字',
        cues: [{ ...cue }],
        objects: [
          {
            id: 'title',
            name: '标题',
            html: '<div>标题</div>',
            draw: '',
            bounds: { x: 0, y: 0, width: 160, height: 60 },
            markers: [],
            cues: [{ ...cue }],
          },
        ],
      },
    ]
    p.annotations = [
      {
        id: 'old',
        kind: 'zoom',
        start: 0,
        end: 1,
        x: 0.1,
        y: 0.2,
        width: 0.4,
        height: 0.4,
        color: '#ffaa00',
      },
    ]
    const commands: VideoProjectCommand[] = [
      { type: 'addCameraClip', clip: camera() },
      {
        type: 'updateCameraClip',
        cameraId: 'cam',
        patch: { easing: 'ease-in' },
      },
      { type: 'deleteCameraClip', cameraId: 'cam' },
      { type: 'convertLegacyZoom', annotationId: 'old' },
    ]
    for (const apply of [
      run,
      (project: VideoProject, command: VideoProjectCommand) =>
        applyDraftCommands(project, [command]).project,
    ]) {
      let edited = p
      for (const command of commands) {
        edited = apply(edited, command)
        for (const key of [
          'clips',
          'tracks',
          'assets',
          'subtitles',
          'motionScenes',
          'canvas',
        ] as const)
          expect(JSON.stringify(edited[key])).toBe(JSON.stringify(p[key]))
      }
    }
  })

  it('moves an imported presenter clip window independently of its framing, with identical live and draft readback', () => {
    const p = project()
    const from = {
      ...CAMERA_IDENTITY,
      window: { x: 0.6, y: 0.1, width: 0.3, height: 0.4 },
    }
    const to = {
      ...CAMERA_IDENTITY,
      zoom: 1.75,
      window: { x: 0, y: 0, width: 1, height: 1 },
    }
    const c = camera({ from, to, easing: 'linear', enter: 2, exit: 0 })
    const command = { type: 'addCameraClip' as const, clip: c }
    const ordinary = run(p, command)
    const draft = applyDraftCommands(p, [command]).project
    expect(queryTimeline(draft, { cameraIds: [c.id] }).cameraClips).toEqual(
      queryTimeline(ordinary, { cameraIds: [c.id] }).cameraClips,
    )
    expect(frame(ordinary, 2)).toMatchObject({
      zoom: 1.375,
      window: { x: 0.3, y: 0.05, width: expect.closeTo(0.65, 12), height: 0.7 },
    })
    expect(frame(ordinary, 5)?.window).toEqual(to.window)
    expect(ordinary.clips).toEqual(p.clips)
    const positioned = {
      ...p,
      clips: [{ ...p.clips[0]!, transform: { scale: 0.5, x: 25, y: 0 } }],
    }
    const fitted = run(positioned, {
      ...command,
      clip: { ...c, from: { ...CAMERA_IDENTITY } },
    })
    const sample = queryTimeline(fitted, {
      cameraIds: [c.id],
      cameraTime: 2.009,
    }).cameraClips[0]!.frame
    expect(sample).toMatchObject({
      time: 2.009,
      state: {
        zoom: 1.378375,
        window: {
          x: expect.closeTo(0.24775, 12),
          y: expect.closeTo(0.123875, 12),
          width: 0.75225,
          height: 0.75225,
        },
      },
      windowPixels: {
        x: expect.closeTo(475.68, 8),
        y: expect.closeTo(133.785, 8),
        width: 1444.32,
        height: 812.43,
      },
    })
    expect(
      queryTimeline(fitted, { cameraIds: [c.id] }).cameraClips[0]!.frame,
    ).toMatchObject({
      time: 1,
      windowPixels: { x: 960, y: 270, width: 960, height: 540 },
    })
    expect(
      queryTimeline(fitted, { cameraIds: [c.id], cameraTime: 9 })
        .cameraClips[0]!.frame,
    ).toEqual({ time: 9, state: null })
    expect(() =>
      run(p, { ...command, clip: { ...c, target: { kind: 'main' } } }),
    ).toThrow(/主画面/)
  })

  it('bounds main cameras by program content and preserves surviving easing when the end is trimmed or deleted', () => {
    const p = project()
    const c = camera({ target: { kind: 'main' } })
    expect(() =>
      run(p, { type: 'addCameraClip', clip: { ...c, end: 11 } }),
    ).toThrow(/超出节目时长 10/)
    const original = run(p, { type: 'addCameraClip', clip: c })
    expect(() =>
      run(original, {
        type: 'updateCameraClip',
        cameraId: c.id,
        patch: { end: 20 },
      }),
    ).toThrow(/节目时长 10/)
    expect(() =>
      run(original, {
        type: 'addCameraClip',
        clip: { ...c, id: 'overlap', start: 2 },
      }),
    ).toThrow(/cam .*1, 9.*overlap .*2, 9/)
    const trimmed = run(original, {
      type: 'trimClip',
      clipId: 'picture',
      sourceOut: 3.5,
    })
    expect(timelineLayout(trimmed).totalDuration).toBe(3.5)
    expect(trimmed.cameraClips![0]!.end).toBe(3.5)
    expectSameFrame(c, 3.49, trimmed, 3.49)
    const empty = run(trimmed, { type: 'deleteClip', clipId: 'picture' })
    expect(empty.cameraClips).toEqual([])
    expect(timelineLayout(empty).totalDuration).toBe(0)
    const malformed = { ...p, cameraClips: [{ ...c, end: 100 }] }
    expect(timelineLayout(malformed).totalDuration).toBe(10)
  })

  it('reads historical zoom timing intact and limits a converted legacy zoom to actual content', () => {
    const p = project()
    const legacy = {
      kind: 'zoom' as const,
      id: 'old',
      start: 8,
      end: 12,
      x: 0.1,
      y: 0.2,
      width: 0.3,
      height: 0.4,
      color: '#ffaa00',
    }
    p.annotations = [legacy]
    expect(timelineLayout(p).totalDuration).toBe(12)
    const converted = run(p, { type: 'convertLegacyZoom', annotationId: 'old' })
    expect(timelineLayout(converted).totalDuration).toBe(10)
    expect(converted.cameraClips![0]).toMatchObject({
      id: 'old',
      start: 8,
      end: 10,
      to: { zoom: 2.5 },
    })
    expect(p.annotations[0]).toEqual(legacy)
    p.annotations = [{ ...legacy, start: 11 }]
    expect(() =>
      run(p, { type: 'convertLegacyZoom', annotationId: 'old' }),
    ).toThrow(/超出节目范围/)
    expect(
      run(p, {
        type: 'updateCameraClip',
        cameraId: 'old',
        patch: { start: 1, end: 2 },
      }).cameraClips![0],
    ).toMatchObject({ id: 'old', start: 1, end: 2 })
  })

  it('retains the original phase across a source split, trim, move, speed change and batch ripple', () => {
    const c = camera()
    const p = { ...project(), cameraClips: [c] }
    const split = run(p, {
      type: 'splitClip',
      clipId: 'picture',
      timelineOffset: 2.4,
    })
    const [left, right] = split.cameraClips!
    expect(left?.id).toBe('cam')
    expect(right?.target).toEqual({ kind: 'clip', clipId: split.clips[1]!.id })
    for (const t of [1, 1.4, 2.39, 2.4, 3.3, 6.9, 8.9])
      expectSameFrame(c, t, split, t)
    const moved = run(split, {
      type: 'moveClip',
      clipId: split.clips[1]!.id,
      trackId: 'main',
      timelineStart: 6.4,
    })
    expectSameFrame(c, 3.2, moved, 7.2)
    const fast = run(moved, {
      type: 'updateClip',
      clipId: moved.clips[1]!.id,
      speed: 2,
    })
    expectSameFrame(c, 3.2, fast, 6.8)
    const trimmed = run(p, {
      type: 'trimClip',
      clipId: 'picture',
      sourceIn: 2,
      edge: 'left',
    })
    expectSameFrame(c, 2.1, trimmed, 2.1)
    const cut = run(p, {
      type: 'cutSourceRanges',
      assetId: 'source',
      ranges: [
        { start: 2, end: 3 },
        { start: 5, end: 6 },
      ],
      guardSeconds: 0,
    })
    expectSameFrame(c, 1.5, cut, 1.5)
    expectSameFrame(c, 3.5, cut, 2.5)
    expectSameFrame(c, 6.5, cut, 4.5)
  })

  it('keeps a main-picture move across video cuts and removes just the globally rippled time', () => {
    const c = camera({ target: { kind: 'main' } })
    const p = { ...project(), cameraClips: [c] }
    const split = run(p, {
      type: 'splitClip',
      clipId: 'picture',
      timelineOffset: 2.4,
    })
    expect(split.cameraClips).toEqual([c])
    const cut = run(split, { type: 'rippleDeleteRange', start: 2, end: 4 })
    expect(cut.cameraClips?.length).toBe(2)
    expectSameFrame(c, 5.1, cut, 3.1)
    const replace = run(p, {
      type: 'replaceClipRanges',
      clipId: 'picture',
      ranges: [
        { sourceIn: 0, sourceOut: 2 },
        { sourceIn: 3, sourceOut: 8 },
      ],
    })
    expectSameFrame(c, 3.2, replace, 2.2)
  })

  it('retargets presenter cameras to scene descendants with exact source phase', () => {
    const p = project()
    p.motionScenes = [
      {
        id: 'speaker',
        name: '讲解',
        mode: 'stage_pip',
        pip: defaultMotionPip(),
        startFrame: 0,
        durationFrames: 300,
        sourceInFrame: 0,
        version: 1,
        story: '讲解',
        objects: [
          {
            id: 'a',
            name: '背景',
            html: '<div></div>',
            draw: '',
            bounds: { x: 0, y: 0, width: 100, height: 80 },
            markers: [],
          },
        ],
      },
    ]
    const c = camera({ target: { kind: 'presenter', sceneId: 'speaker' } })
    p.cameraClips = [c]
    const sample = queryTimeline(p, { cameraIds: [c.id], cameraTime: 2 })
      .cameraClips[0]!.frame
    const rect = resolveMotionPipFrame(p.motionScenes![0]!, 60, {
      width: 1920,
      height: 1080,
    })!.rect
    expect(sample).toMatchObject({
      time: 2,
      windowPixels: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      },
    })
    const split = run(p, {
      type: 'splitMotionScene',
      sceneId: 'speaker',
      frame: 72,
    })
    expect(split.cameraClips![1]!.target).toEqual({
      kind: 'presenter',
      sceneId: split.motionScenes![1]!.id,
    })
    expectSameFrame(c, 2.45, split, 2.45)
    const cut = run(p, { type: 'rippleDeleteRange', start: 2, end: 4 })
    expect(cut.cameraClips![1]!.target).toEqual({
      kind: 'presenter',
      sceneId: cut.motionScenes![1]!.id,
    })
    expectSameFrame(c, 4.5, cut, 2.5)
  })
})

it('keeps a multi-stage focus path and an intentional hold across a source trim', () => {
  const near = { ...CAMERA_IDENTITY, zoom: 3, focusX: 0.3, tiltY: 8 }
  const c = camera({
    via: [
      { at: 0.25, state: near, subject: 'lead' },
      { at: 0.5, state: near, subject: 'lead' },
    ],
    enter: 0,
    exit: 0,
  })
  const p = run(project(), { type: 'addCameraClip', clip: c })
  expect(frame(p, 3.1)).toMatchObject(near)
  expect(frame(p, 4.9)).toMatchObject(near)
  expect(frame(p, 6)!.focusX).toBeGreaterThan(0.3)
  expect(
    evaluateCameraClip(
      { ...c, start: 3, phase: { start: 0.25, end: 1, enter: 0, exit: 0 } },
      6,
    ),
  ).toEqual(frame(p, 6))
  expect(
    agentEditCommandSchema.safeParse({
      type: 'addCameraClip',
      clip: { ...c, via: [...c.via!].reverse() },
    }).success,
  ).toBe(false)
})

describe('time-aware camera path', () => {
  const path = camera({
    start: 0,
    end: 10,
    enter: 0,
    exit: 0,
    from: { ...CAMERA_IDENTITY, focusX: 0.1 },
    to: { ...CAMERA_IDENTITY, focusX: 0.9 },
    via: [
      {
        at: 0.2,
        state: { ...CAMERA_IDENTITY, focusX: 0.3 },
        passage: 'through',
      },
      {
        at: 0.75,
        state: { ...CAMERA_IDENTITY, focusX: 0.78 },
        passage: 'stop',
      },
    ],
  })
  const x = (t: number, c = path) => evaluateCameraClip(c, t)!.focusX
  it('carries velocity through unequally spaced points, and settles only at a stop', () => {
    const d = 0.0001
    const v = (t: number) => (x(t) - x(t - d)) / d
    expect(v(2)).toBeGreaterThan(0.07)
    expect(v(2)).toBeCloseTo(v(2 + d), 4)
    expect(v(7.5)).toBeCloseTo(0, 4)
    expect(x(2)).toBeCloseTo(0.3)
    const old = camera({
      ...path,
      via: path.via!.map(({ at, state }) => ({ at, state })),
    })
    expect((x(2, old) - x(2 - d, old)) / d).toBeCloseTo(0, 4)
  })
  it('preserves source phase on a trimmed path and supports held cuts', () => {
    const trimmed = camera({
      ...path,
      start: 1,
      end: 5,
      phase: { start: 0.1, end: 0.5, enter: 0, exit: 0 },
    })
    for (const t of [1, 1.8, 2, 3, 4.99])
      expect(x(t, trimmed)).toBeCloseTo(x(t), 10)
    const cut = camera({ ...path, via: [{ ...path.via![0]!, passage: 'cut' }] })
    expect(x(1.99, cut)).toBe(0.1)
    expect(x(2, cut)).toBe(0.3)
  })
  it('respects limits even when motion reverses, with sub-frame turns', () => {
    const c = camera({
      ...path,
      via: [
        ...path.via!,
        {
          at: 0.7501,
          passage: 'through',
          state: {
            ...CAMERA_IDENTITY,
            focusX: 0,
            window: { x: 0.9, y: 0, width: 0.1, height: 0.7 },
          },
        },
      ],
    })
    for (let j = 0; j < 1000; j++) {
      const s = evaluateCameraClip(c, j / 100)!
      expect(s.focusX).toBeGreaterThanOrEqual(0)
      expect(s.focusX).toBeLessThanOrEqual(0.9)
      expect(s.window!.x + s.window!.width).toBeLessThanOrEqual(1.000001)
    }
  })
})
