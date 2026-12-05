import { describe, expect, it } from 'vitest'
import { motionSceneSchema } from './motion-schema'
import { scene3dSchema, type MotionScene3d } from './motion-3d-schema'
import { sampleScene3d } from './motion-3d-sample'
import { applyScene3dEdit } from './scene3d-operations'

const model: MotionScene3d = {
  parts: [
    {
      id: 'flap',
      name: '阀片',
      startFrame: 30,
      keyframes: [
        { frame: 0, rotation: [0, 0, 0] },
        { frame: 10, rotation: [0, 0, 50] },
      ],
    },
    {
      id: 'flow',
      name: '气流',
      visible: false,
      dependsOn: { partId: 'flap', offsetFrames: 2 },
      keyframes: [{ frame: 0, visible: true }],
    },
  ],
  camera: {
    kind: 'perspective',
    keyframes: [
      { frame: 0, position: [0, 0, 5], lookAt: [0, 0, 0], fov: 32 },
      { frame: 60, position: [5, 0, 0], lookAt: [0, 0, 0], fov: 32 },
    ],
  },
  lights: [{ kind: 'ambient', color: '#ffffff', intensity: 1 }],
}
describe('persistent, seekable local 3D scenes', () => {
  const stage = applyScene3dEdit('pump', undefined, {
    type: 'create',
    name: '打气筒',
    startFrame: 0,
    durationFrames: 120,
    scene3d: model,
  })
  it('delays only the dependent event and samples camera independently after arbitrary backwards seeks', () => {
    const delayed = applyScene3dEdit('pump', stage, {
      type: 'updatePart',
      partId: 'flap',
      patch: { startFrame: 45 },
    })
    expect(delayed.version).toBe(2)
    const reopened = motionSceneSchema.parse(
      JSON.parse(JSON.stringify(delayed)),
    )
    expect(reopened).toEqual(delayed)
    for (const frame of [120, 31, 75, 32, 46, 47, 0]) {
      const old = sampleScene3d(model, frame)
      const current = sampleScene3d(reopened.scene3d!, frame)
      expect(current.camera).toEqual(old.camera)
      expect(current.parts[1]!.visible).toBe(frame >= 47)
    }
    expect(sampleScene3d(model, 35).parts[0]!.rotation).toEqual([0, 0, 25])
    const side = applyScene3dEdit('pump', delayed, {
      type: 'updateCamera',
      camera: {
        kind: 'orthographic',
        keyframes: [
          { frame: 0, position: [6, 1, 0], lookAt: [0, 0, 0], fov: 30 },
        ],
      },
    })
    expect(sampleScene3d(side.scene3d!, 48).parts).toEqual(
      sampleScene3d(delayed.scene3d!, 48).parts,
    )
    expect(model.parts[0]?.startFrame).toBe(30)
  })
  it('rejects missing references, cycles, invalid mesh indices and unbound texture keys before a project write', () => {
    for (const patch of [
      {
        dependsOn: { partId: 'missing', offsetFrames: 0 },
        startFrame: undefined,
      },
      { dependsOn: { partId: 'flow', offsetFrames: 0 }, startFrame: undefined },
      { parentId: 'flap' },
      {
        geometry: {
          kind: 'lowpoly-mesh',
          vertices: [
            [0, 0, 0],
            [0, 1, 0],
            [1, 0, 0],
          ],
          indices: [0, 1, 7],
        },
      },
    ])
      expect(
        scene3dSchema.safeParse({
          ...model,
          parts: [{ ...model.parts[0], ...patch }, model.parts[1]],
        }).success,
      ).toBe(false)
    expect(() =>
      applyScene3dEdit('pump', stage, {
        type: 'updatePart',
        partId: 'flap',
        patch: { material: { textureAssetKey: 'missing' } },
      }),
    ).toThrow()
    expect(() =>
      applyScene3dEdit('pump', stage, {
        type: 'updatePart',
        partId: 'absent',
        patch: { visible: false },
      }),
    ).toThrow('找不到指定 3D 零件')
    expect(
      motionSceneSchema.safeParse({ ...stage, scene3d: undefined }).success,
    ).toBe(false)
  })
})
