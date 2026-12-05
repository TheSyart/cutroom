import { defineTool, type ToolRunContext } from '../harness/tools/definition'
import { motionPartTargetSchema, type MotionContext } from './motion-authoring'
import type { VideoProjectService } from './project-store'
import {
  readScene3d,
  scene3dAddress,
  scene3dEditSchema,
} from './scene3d-operations'

export function createScene3dTools(
  service: VideoProjectService,
  context: (call: ToolRunContext) => { ctx: MotionContext },
) {
  return [
    defineTool({
      name: 'video_scene3d_read',
      category: 'editing',
      description:
        'Read a persistent 3D motion scene or one named part. Supply a local source frame (30 fps) to sample actual local transforms, visibility, dependency start frames and the independent camera. The result includes the live revision or active precision draft generation.',
      input: scene3dAddress,
      isConcurrencySafe: () => true,
      execute: async (args, call) =>
        JSON.stringify(
          readScene3d(
            await service.motionTarget(context(call).ctx, true),
            args,
          ),
        ),
    }),
    defineTool({
      name: 'video_scene3d_edit',
      category: 'editing',
      description:
        'Create an offline 3D stage after motion approval, replaceLayer to install a complete 3D graph under existing 2D layers, or update only a named part or the independent camera. One undoable project write. Supply the current live revision or draft runId and generation. Rotation uses XYZ degrees, keyframes use local frames at 30 fps, part keyframes are relative to its start or dependency. Set dependsOn:null to detach. Camera keyframes use source frames. Read the saved result with video_scene3d_read.',
      input: scene3dAddress
        .pick({ sceneId: true })
        .extend({ ...motionPartTargetSchema.shape, edit: scene3dEditSchema })
        .refine(
          (a) =>
            a.runId
              ? a.expectedGeneration !== undefined &&
                a.expectedRevision === undefined
              : a.expectedRevision !== undefined &&
                a.expectedGeneration === undefined,
          '请指定工程修订或精剪草稿版本。',
        ),
      execute: async (args, call) =>
        JSON.stringify(await service.editScene3d(context(call).ctx, args)),
    }),
  ]
}
