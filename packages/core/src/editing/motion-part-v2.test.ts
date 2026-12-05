import { it, expect } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import { createPartSampler } from './motion-part-animation'
import { motionSceneSchema, type MotionScene } from './motion-schema'
import { videoProjectSchema, type VideoProject } from './types'

const part = (id: string) => ({
  id,
  name: id,
  selector: '#' + id,
  rotationDegrees: 0,
  durationFrames: 12,
  originX: 0,
  originY: 0,
})
const scene: MotionScene = {
  id: 'machine',
  name: '部件联动',
  startFrame: 30,
  sourceInFrame: 5,
  durationFrames: 75,
  version: 1,
  mode: 'stage',
  story: '',
  objects: ['lever', 'dial', 'lamp'].map((id) => ({
    id,
    name: id,
    html: '<svg><g id="' + id + '"/></svg>',
    draw: '',
    markers: [],
    bounds: { x: 0, y: 0, width: 120, height: 120 },
    parts: [part(id)],
  })),
}
const project: VideoProject = {
  schemaVersion: 2,
  projectId: 'p',
  name: 'demo',
  revision: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  assets: [
    {
      id: 'tone',
      kind: 'audio',
      path: 'assets/t.wav',
      displayName: 't',
      duration: 1,
      width: null,
      height: null,
    },
  ],
  tracks: [
    { id: 'main', kind: 'video', name: '主画面', index: 0 },
    { id: 'sfx', kind: 'audio', name: '音效', index: 1 },
  ],
  clips: [
    {
      id: 'tick',
      trackId: 'sfx',
      assetId: 'tone',
      sourceIn: 0,
      sourceOut: 0.25,
      speed: 1,
      timelineStart: 0,
      volume: 1,
      muted: false,
      transform: { x: 0, y: 0, scale: 1 },
      audioUsage: { role: 'soundEffect' },
    },
  ],
  subtitles: [],
  motionScenes: [scene],
  canvas: { fit: 'contain', background: '#000000' },
}
function patch(p: VideoProject, id: string, values: object) {
  return applyVideoProjectCommand(p, {
    type: 'setMotionPart',
    sceneId: 'machine',
    objectId: id,
    partId: id,
    ...values,
  }).project
}
it('seeks all visual channels, moves dependent sound once, preserves unrelated nodes and survives serialization', () => {
  const lever = patch(project, 'lever', { startFrame: 8, rotationDegrees: 90 })
  const dial = patch(lever, 'dial', {
    dependsOn: {
      objectId: 'lever',
      partId: 'lever',
      event: 'end',
      offsetFrames: 3,
    },
    translation: { x: 30, y: 40 },
    scale: { x: 2, y: 1 },
    opacity: { from: 0.1, to: 0.9 },
    soundClipId: 'tick',
  })
  const delayed = patch(dial, 'lever', { startFrame: 23 })
  const sample = createPartSampler(delayed.motionScenes![0]!.objects)!
  const at = sample(44)[JSON.stringify(['dial', 'dial'])]!
  expect(at).toMatchObject({
    startFrame: 38,
    visible: true,
    x: 15,
    y: 20,
    scaleX: 1.5,
    scaleY: 1,
    opacity: 0.5,
  })
  expect(sample(37)[JSON.stringify(['dial', 'dial'])]!.visible).toBe(false)
  expect(
    delayed.clips[0]!.timelineStart - dial.clips[0]!.timelineStart,
  ).toBeCloseTo(0.5)
  expect(delayed.clips[0]!.timelineStart).toBeCloseTo((30 + 38 - 5) / 30)
  expect(delayed.motionScenes![0]!.objects[2]).toEqual(scene.objects[2])
  expect(videoProjectSchema.parse(JSON.parse(JSON.stringify(delayed)))).toEqual(
    delayed,
  )
  expect(() =>
    patch(delayed, 'lever', {
      startFrame: null,
      dependsOn: { objectId: 'dial', partId: 'dial', offsetFrames: 0 },
    }),
  ).toThrow()
  expect(() =>
    patch(delayed, 'lamp', { soundClipId: 'tick', startFrame: 9 }),
  ).toThrow()
  expect(() => patch(delayed, 'lever', { startFrame: 90 })).toThrow()
  expect(() =>
    patch(delayed, 'lamp', {
      dependsOn: { objectId: 'missing', partId: 'x', offsetFrames: 0 },
    }),
  ).toThrow()
  expect(patch(delayed, 'dial', { soundClipId: null }).clips).toEqual(
    delayed.clips,
  )
})
it('retains the old rotation-only scene and rejects a cyclic graph loaded from disk', () => {
  expect(createPartSampler(scene.objects)).toBeUndefined()
  expect(motionSceneSchema.parse(scene)).toEqual(scene)
  const invalid = structuredClone(scene)
  invalid.objects[0]!.parts![0]!.dependsOn = {
    partId: 'lever',
    offsetFrames: 0,
  }
  expect(motionSceneSchema.safeParse(invalid).success).toBe(false)
})
