import { resolveStructureFacts } from './structure-facts'
import type { VideoProject, VideoProjectCommand, MotionScene } from './types'

export function sceneMediaUses(project: VideoProject, scenes: MotionScene[]) {
  if (!scenes.length) return []
  const facts = resolveStructureFacts(
    { ...project, motionScenes: scenes, clips: [], pictureTransitions: [] },
    [],
    0,
  )
  return facts.uses.flatMap((use) =>
    use.kind === 'motionObject'
      ? [
          {
            assetId: use.assetId,
            useId: use.id,
            sceneId: use.motionSceneId,
            objectId: use.objectId,
          },
        ]
      : [],
  )
}

/** Extract identities from the two revisions of the very same write, including batch edits. */
export function mediaPlacements(
  before: VideoProject,
  after: VideoProject,
  commands: readonly VideoProjectCommand[],
) {
  const placements = []
  if (commands.some((c) => c.type === 'addClip')) {
    const old = new Set(before.clips.map((c) => c.id))
    const addedAssets = new Set(
      commands.flatMap((c) => (c.type === 'addClip' ? [c.assetId] : [])),
    )
    for (const clip of after.clips)
      if (!old.has(clip.id) && addedAssets.has(clip.assetId))
        placements.push({
          assetId: clip.assetId,
          clipId: clip.id,
          trackId: clip.trackId,
          timelineStart: clip.timelineStart,
        })
  }
  const scenes = new Set(
    commands.flatMap((c) =>
      c.type === 'upsertMotionScene' ? [c.scene.id] : [],
    ),
  )
  if (scenes.size) {
    const old = new Set(
      sceneMediaUses(
        before,
        (before.motionScenes ?? []).filter((s) => scenes.has(s.id)),
      ).map((u) => u.useId),
    )
    placements.push(
      ...sceneMediaUses(
        after,
        (after.motionScenes ?? []).filter((s) => scenes.has(s.id)),
      ).filter((u) => !old.has(u.useId)),
    )
  }
  return placements
}
