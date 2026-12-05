import { clipTimelineDuration } from './timeline-layout'
import { MOTION_FPS } from './motion-constants'
import { motionObjectTimelineRange, motionTimelineFrame } from './motion-time'
import type { VideoClip, VideoProject } from './types'

type AudioAction = NonNullable<NonNullable<VideoClip['audioUsage']>['action']>
type SceneRange = { id: string; start: number; end: number }

/** markerFrame is on the motion's source clock. Re-resolve after trims, retiming and undo. */
export function resolveAudioAction(project: VideoProject, action: AudioAction) {
  const motion = project.motionScenes?.find(
    (scene) => scene.id === action.motionSceneId,
  )
  const object = motion?.objects.find((item) => item.id === action.objectId)
  if (!motion || !object) return null
  const frame = motionTimelineFrame(motion, action.markerFrame)
  const visible = motionObjectTimelineRange(motion, object)
  if (frame === null || frame < visible.start || frame >= visible.end)
    return null
  return {
    frame,
    time: frame / MOTION_FPS,
    name:
      object.markers?.find((mark) => mark.frame === action.markerFrame)
        ?.label ?? object.name,
    motionName: motion.name,
  }
}

export function resolveActionSounds(
  project: VideoProject,
  scenes: readonly SceneRange[],
) {
  return project.clips
    .filter((clip) => clip.audioUsage?.role === 'soundEffect')
    .map((clip) => {
      const reference = clip.audioUsage?.action
      const marker = reference ? resolveAudioAction(project, reference) : null
      const time = marker?.time ?? clip.timelineStart
      const owners = scenes.filter(
        (scene) => scene.start <= time && time < scene.end,
      )
      const sceneId =
        owners.find((scene) => scene.id === reference?.motionSceneId)?.id ??
        owners[0]?.id
      const end = clip.timelineStart + clipTimelineDuration(clip)
      return {
        clipId: clip.id,
        assetId: clip.assetId,
        sceneId,
        useId: 'clip/' + encodeURIComponent(clip.id),
        start: clip.timelineStart,
        end,
        reference,
        marker,
        status: marker
          ? ('bound' as const)
          : reference
            ? ('missing' as const)
            : ('unbound' as const),
        leadSeconds: marker
          ? Number((marker.time - clip.timelineStart).toFixed(6))
          : null,
      }
    })
}
export type ActionSound = ReturnType<typeof resolveActionSounds>[number]
