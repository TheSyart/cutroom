import { z } from 'zod'
import { MOTION_FPS } from './motion-constants'
import { EmperorError } from '../errors'
import {
  motionAssetRefSchema,
  motionFrameSchema,
  motionSceneSchema,
  type MotionScene,
} from './motion-schema'
import {
  scene3dSchema,
  scene3dPartSchema,
  scene3dCameraSchema,
} from './motion-3d-schema'
import { sampleScene3d } from './motion-3d-sample'
import type { MotionTarget } from './motion-authoring'

const id = scene3dPartSchema.shape.id
const patchPart = scene3dPartSchema
  .omit({ id: true, material: true })
  .partial()
  .extend({
    parentId: id.nullable().optional(),
    dependsOn: scene3dPartSchema.shape.dependsOn.unwrap().nullable().optional(),
    material: scene3dPartSchema.shape.material.unwrap().partial().optional(),
  })
  .refine((p) => Object.keys(p).length > 0, '请提供至少一个零件参数。')
export const scene3dEditSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('create'),
    name: scene3dPartSchema.shape.name,
    startFrame: motionFrameSchema,
    durationFrames: motionFrameSchema.min(1),
    scene3d: scene3dSchema,
    background: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    assets: z.array(motionAssetRefSchema).max(32).optional(),
  }),
  z.strictObject({ type: z.literal('replaceLayer'), scene3d: scene3dSchema }),
  z.strictObject({
    type: z.literal('updatePart'),
    partId: id,
    patch: patchPart,
  }),
  z.strictObject({
    type: z.literal('updateCamera'),
    camera: scene3dCameraSchema,
  }),
])
export type Scene3dEdit = z.infer<typeof scene3dEditSchema>
export const scene3dAddress = z.strictObject({
  sceneId: id,
  frame: motionFrameSchema.optional(),
  partId: id.optional(),
})

export function applyScene3dEdit(
  sceneId: string,
  prior: MotionScene | undefined,
  edit: Scene3dEdit,
): MotionScene {
  if (edit.type === 'create') {
    if (prior) throw new EmperorError('场景 ID 已存在。', 'scene3d_exists')
    const { type: _, ...data } = edit
    return motionSceneSchema.parse({
      id: sceneId,
      version: 1,
      sourceInFrame: 0,
      sampling: 'project',
      mode: 'stage',
      objects: [],
      story: '',
      ...data,
    })
  }
  if (prior && edit.type === 'replaceLayer')
    return motionSceneSchema.parse({
      ...prior,
      version: prior.version + 1,
      scene3d: edit.scene3d,
    })
  if (edit.type === 'replaceLayer' || !prior?.scene3d)
    throw new EmperorError('找不到指定 3D 场景。', 'scene3d_missing')
  const model = { ...prior.scene3d }
  if (edit.type === 'updateCamera') model.camera = edit.camera
  else {
    if (!model.parts.some((p) => p.id === edit.partId))
      throw new EmperorError('找不到指定 3D 零件。', 'scene3d_part_missing')
    model.parts = model.parts.map((p) => {
      if (p.id !== edit.partId) return p
      const { material, parentId, dependsOn, ...patch } = edit.patch
      return {
        ...p,
        ...patch,
        ...(parentId !== undefined ? { parentId: parentId ?? undefined } : {}),
        ...(dependsOn !== undefined
          ? { dependsOn: dependsOn ?? undefined }
          : {}),
        ...(material
          ? { material: { color: '#ffffff', ...p.material, ...material } }
          : {}),
      }
    })
  }
  return motionSceneSchema.parse({
    ...prior,
    version: prior.version + 1,
    scene3d: model,
  })
}

export function readScene3d(
  target: MotionTarget,
  args: z.infer<typeof scene3dAddress>,
) {
  const scene = target.project.motionScenes?.find((s) => s.id === args.sceneId)
  if (!scene?.scene3d)
    throw new EmperorError('找不到指定 3D 场景。', 'scene3d_missing')
  const part = scene.scene3d.parts.find((p) => p.id === args.partId)
  if (args.partId && !part)
    throw new EmperorError('找不到指定 3D 零件。', 'scene3d_part_missing')
  const sample =
    args.frame !== undefined
      ? sampleScene3d(scene.scene3d, args.frame)
      : undefined
  return {
    sceneId: scene.id,
    sceneVersion: scene.version,
    revision: target.project.revision,
    runId: target.runId,
    generation: target.generation,
    startFrame: scene.startFrame,
    durationFrames: scene.durationFrames,
    fps: MOTION_FPS,
    sampling: scene.sampling ?? 'integer',
    ...(part ? { part } : { scene3d: scene.scene3d }),
    sample:
      part && sample
        ? {
            frame: sample.frame,
            camera: sample.camera,
            part: sample.parts.find((p) => p.id === part.id),
          }
        : sample,
  }
}
