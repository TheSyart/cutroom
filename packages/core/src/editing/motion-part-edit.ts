import { EmperorError } from '../errors'
import type { MotionScene, MotionVisualPart } from './motion-schema'
import { motionVisualParts } from './motion-parts'
import { partAddress, partEventStarts } from './motion-part-animation'
import type { VideoProject, VideoProjectCommand } from './types'
import { MOTION_FPS } from './motion-constants'
import { motionTimelineFrame } from './motion-time'

function invalid(message: string): never {
  throw new EmperorError(message, 'invalid_edit')
}
function eventProjectTime(scene: MotionScene, frame: number) {
  const time = motionTimelineFrame(scene, frame)
  return time === null ? null : time / MOTION_FPS
}
function boundSounds(scene: MotionScene) {
  const sounds = new Map<string, { id: string; time: number | null }>()
  const bound = scene.objects.flatMap((o) =>
    (o.parts ?? [])
      .filter((p) => p.soundClipId)
      .map((p) => ({ id: partAddress(o.id, p.id), clip: p.soundClipId! })),
  )
  if (!bound.length) return sounds
  const starts = partEventStarts(scene.objects)
  for (const { id, clip } of bound) {
    if (sounds.has(clip)) invalid('同一音效片段只能跟随一个部件事件。')
    sounds.set(clip, { id, time: eventProjectTime(scene, starts.get(id)!) })
  }
  return sounds
}
export function setVisualPart(
  project: VideoProject,
  scene: MotionScene,
  command: Extract<VideoProjectCommand, { type: 'setMotionPart' }>,
) {
  const object = scene.objects.find((o) => o.id === command.objectId)
  if (!object) invalid('找不到这个动效对象。')
  const parts = motionVisualParts(object, scene)
  const part = parts.find((p) => p.id === command.partId)
  if (!part) invalid('找不到这个动效部件。')
  const {
    type: _,
    sceneId: _sceneId,
    objectId: _objectId,
    partId: _partId,
    ...patch
  } = command
  const updated = { ...part } as MotionVisualPart
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) Reflect.deleteProperty(updated, key)
    else if (value !== undefined) Reflect.set(updated, key, value)
  }
  if (JSON.stringify(part) === JSON.stringify(updated)) return
  const previous = boundSounds(scene)
  object.parts = parts.map((p) => (p.id === part.id ? updated : p))
  if (updated.dependsOn) {
    const parent = scene.objects.find(
      (o) => o.id === (updated.dependsOn!.objectId ?? object.id),
    )
    if (parent && !parent.parts) parent.parts = motionVisualParts(parent, scene)
  }
  try {
    partEventStarts(scene.objects)
  } catch (e) {
    invalid(String(e))
  }
  for (const [clipId, binding] of boundSounds(scene)) {
    if (
      previous.get(clipId)?.time === binding.time &&
      previous.get(clipId)?.id === binding.id
    )
      continue
    const clip = project.clips.find((c) => c.id === clipId)
    if (
      !clip ||
      clip.audioUsage?.role !== 'soundEffect' ||
      project.assets.find((a) => a.id === clip.assetId)?.kind !== 'audio'
    )
      invalid('请绑定真实、已标注为音效的音频片段。')
    if (
      project.motionScenes?.some(
        (s) =>
          s.id !== scene.id &&
          s.objects.some((o) => o.parts?.some((p) => p.soundClipId === clipId)),
      )
    )
      invalid('音效片段已绑定到其他场景。')
    if (
      binding.time === null ||
      binding.time < scene.startFrame / MOTION_FPS ||
      binding.time >= (scene.startFrame + scene.durationFrames) / MOTION_FPS
    )
      invalid('音效触发点超出这幕的有效范围。')
    clip.timelineStart = binding.time
  }
  scene.version++
}
