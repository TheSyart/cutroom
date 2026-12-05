import { execFileSync, spawnSync } from 'node:child_process'
import { it, expect } from 'vitest'
import { appendPictureDissolves } from './picture-transition-render'
import {
  resolvePictureBoundaries,
  setPictureTransition,
} from './picture-boundaries'
import { videoProjectSchema, type VideoProject } from './types'

function project(): VideoProject {
  const clip = {
    trackId: 'main',
    speed: 1,
    volume: 1,
    muted: false,
    transform: { scale: 1, x: 0, y: 0 },
    sourceIn: 0,
    sourceOut: 1,
  }
  return videoProjectSchema.parse({
    schemaVersion: 2,
    projectId: 'test',
    name: '两镜头',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    revision: 1,
    canvas: { fit: 'contain', background: '#000000' },
    subtitles: [],
    tracks: [{ id: 'main', kind: 'video', index: 0, name: '主画面' }],
    assets: ['r', 'b'].map((id) => ({
      id,
      displayName: id,
      path: 'assets/' + id + '.mp4',
      kind: 'video',
      width: 640,
      height: 360,
      duration: 1,
    })),
    clips: [
      { ...clip, id: 'before', assetId: 'r', timelineStart: 0 },
      { ...clip, id: 'after', assetId: 'b', timelineStart: 1 },
    ],
  })
}
it('uses both current adjacent pictures and their exact frame, invalidating a gap, deleted shot or stale binding', () => {
  const p = project()
  const [cut] = resolvePictureBoundaries(p)
  const command = {
    type: 'setPictureTransition',
    boundaryId: cut!.id,
    cutFrame: 30,
    kind: 'dissolve',
    durationFrames: 18,
  } as const
  setPictureTransition(p, command)
  expect(resolvePictureBoundaries(p)[0]!.transition).toEqual({
    kind: 'dissolve',
    startFrame: 21,
    endFrame: 39,
    durationFrames: 18,
  })
  expect(() => setPictureTransition(p, { ...command, cutFrame: 31 })).toThrow()
  expect(() =>
    setPictureTransition(p, { ...command, durationFrames: 121 }),
  ).toThrow()
  const broken = structuredClone(p)
  broken.pictureTransitions![0]!.after.id = 'removed'
  expect(resolvePictureBoundaries(broken)[0]!.transition.kind).toBe('cut')
  const gap = structuredClone(p)
  gap.clips[1]!.timelineStart = 1.25
  expect(resolvePictureBoundaries(gap)).toEqual([])
  expect(() => setPictureTransition(gap, command)).toThrow()
  p.clips = []
  expect(resolvePictureBoundaries(p)).toEqual([])
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'keeps the requested frame count and mixes both ordinary pictures at the requested project times',
  () => {
    const p = project()
    const [cut] = resolvePictureBoundaries(p)
    setPictureTransition(p, {
      type: 'setPictureTransition',
      boundaryId: cut!.id,
      cutFrame: 30,
      kind: 'dissolve',
      durationFrames: 18,
    })
    for (const fps of [24, 25, 30, 50, 60]) {
      const graph = [`[0:v][1:v]concat=n=2:v=1:a=0[base]`]
      const output = appendPictureDissolves(
        graph,
        '[base]',
        resolvePictureBoundaries(p),
        fps,
      )
      const raw = execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        `color=red:s=16x16:r=${fps}:d=1`,
        '-f',
        'lavfi',
        '-i',
        `color=blue:s=16x16:r=${fps}:d=1`,
        '-filter_complex',
        graph.join(';'),
        '-map',
        output,
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      ])
      const color = (frame: number) => [
        ...raw.subarray(frame * 16 * 16 * 3, frame * 16 * 16 * 3 + 3),
      ]
      expect(raw.length).toBe(fps * 2 * 16 * 16 * 3)
      expect(color(0)[0]).toBeGreaterThan(245)
      expect(color(fps * 2 - 1)[2]).toBeGreaterThan(245)
      for (const channel of [0, 2]) {
        expect(color(fps)[channel]).toBeGreaterThan(95)
        expect(color(fps)[channel]).toBeLessThan(160)
      }
    }
  },
)
