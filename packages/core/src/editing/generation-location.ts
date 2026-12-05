import { z } from 'zod'
import { EmperorError } from '../errors'
import type { VideoAsset, VideoProject } from './types'

const identifier = z.string().trim().min(1).max(128)
export const generationLocationSchema = z
  .object({
    sceneId: identifier,
    objectId: identifier.optional(),
  })
  .strict()

export function validateGenerationLocation(
  project: VideoProject,
  location?: z.infer<typeof generationLocationSchema>,
) {
  if (!location) return
  const motion = project.motionScenes?.find(
    (scene) => scene.id === location.sceneId,
  )
  const scene = project.structure?.chapters.some((chapter) =>
    chapter.scenes.some((item) => item.id === location.sceneId),
  )
  if (
    (!scene && !motion) ||
    (location.objectId &&
      !motion?.objects.some((object) => object.id === location.objectId))
  )
    throw new EmperorError(
      '生成任务指向的幕或动效对象已不存在。',
      'generation_target_missing',
    )
}

export const generationScopeFields = {
  retryOf: z.string().trim().min(1).max(256).optional(),
  runId: identifier.optional(),
  generation: z.number().int().nonnegative().optional(),
}
export type GenerationScope = { runId: string; generation: number }
export function requestedGenerationScope(input: {
  runId?: string
  generation?: number
}) {
  if (input.runId === undefined && input.generation === undefined)
    return undefined
  if (input.runId === undefined || input.generation === undefined)
    throw new EmperorError(
      '精剪生成需要同时提供 runId 和 generation。',
      'draft_generation_required',
    )
  return { runId: input.runId, generation: input.generation }
}

export function isGeneratedDraftAsset(asset: VideoAsset | undefined) {
  return Boolean(
    asset &&
    (asset.libraryResourceId !== undefined ||
      (asset.kind === 'image' && asset.generation && !asset.generation.cover) ||
      (asset.kind === 'audio' &&
        asset.origin?.kind === 'generated' &&
        ['synthesizeSpeech', 'generateSound'].includes(
          asset.origin.operation,
        ))),
  )
}

export function libraryAssetInUse(project: VideoProject, assetId: string) {
  const uses = (item: { assetId?: string }) => item.assetId === assetId
  return (
    (project.referencePlan !== undefined &&
      project.assets.some(
        (asset) =>
          asset.id === assetId &&
          asset.path === project.referencePlan!.referencePath,
      )) ||
    project.clips.some(uses) ||
    project.motionScenes?.some(
      (scene) => scene.assets?.some(uses) || scene.cues?.some(uses),
    ) ||
    project.structure?.chapters.some((chapter) =>
      chapter.scenes.some(
        (scene) => scene.anchor.kind === 'source_range' && uses(scene.anchor),
      ),
    )
  )
}
