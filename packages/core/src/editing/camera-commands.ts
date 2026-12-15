import { programDuration } from './timeline-layout'
import { EmperorError } from '../errors'
import {
  cameraFromLegacyZoom,
  cameraTargetMissing,
  type CameraClip,
  type CameraTarget,
} from './camera'
import { MOTION_AUTHOR_FPS } from './timebase'
import type { VideoProject, VideoProjectCommand } from './types'

const epsilon = 1e-6
type CameraCommand = Extract<
  VideoProjectCommand,
  {
    type:
      | 'addCameraClip'
      | 'updateCameraClip'
      | 'deleteCameraClip'
      | 'convertLegacyZoom'
  }
>

function invalid(message: string): never {
  throw new EmperorError(message, 'invalid_edit')
}

function targetKey(target: CameraTarget): string {
  if (target.kind === 'clip') return 'clip:' + target.clipId
  if (target.kind === 'presenter') return 'presenter:' + target.sceneId
  return 'main'
}

export function assertCameraTrack(
  project: VideoProject,
  fail: (message: string) => never,
) {
  if (!project.cameraClips?.length) return
  const ids = new Set((project.annotations ?? []).map((a) => a.id))
  const ranges = new Map<
    string,
    Array<{ id: string; start: number; end: number }>
  >()
  ranges.set(
    'main',
    (project.annotations ?? []).filter((a) => a.kind === 'zoom'),
  )
  for (const c of project.cameraClips) {
    if (ids.has(c.id)) fail('镜头或标注 ID 重复。')
    ids.add(c.id)
    if (c.end <= c.start || c.enter + c.exit > c.end - c.start + epsilon)
      fail('镜头结束时间必须晚于开始时间，进场和退场时长之和不能超过镜头时长。')
    if (c.via?.length && (c.enter || c.exit))
      fail('多段路径用重复取景表达停留，进退场时长请设为零。')
    if (
      c.target.kind === 'main' &&
      (c.from.window || c.to.window || c.via?.some((p) => p.state.window))
    )
      fail('主画面镜头不能移动窗口，请绑定独立画面片段或人像小窗。')
    if (c.via?.some((p) => p.state.window) && !c.from.window && !c.to.window)
      fail('路径包含小窗位移时，请在起点或终点明确窗口。')
    const key = targetKey(c.target)
    const entries = ranges.get(key) ?? []
    entries.push(c)
    ranges.set(key, entries)
  }
  for (const entries of ranges.values()) {
    entries.sort((a, b) => a.start - b.start)
    for (let i = 1; i < entries.length; i++) {
      const left = entries[i - 1]!,
        right = entries[i]!
      if (right.start < left.end - epsilon)
        fail(
          `同一目标上的镜头时间不能重叠。镜头 ${left.id} [${left.start}, ${left.end}) 秒与 ${right.id} [${right.start}, ${right.end}) 秒冲突。`,
        )
    }
  }
}

function assertBoundRange(project: VideoProject, c: CameraClip) {
  const target = c.target
  if (target.kind === 'main') {
    const end = programDuration(project)
    if (c.end > end + epsilon || c.start >= end)
      invalid(
        `主画面镜头 ${c.id} 的时间范围 [${c.start}, ${c.end}) 超出节目时长 ${end} 秒。`,
      )
    return
  }
  if (cameraTargetMissing(project, target))
    invalid('找不到镜头目标，请选择画面片段或人像小窗。')
  let start: number, end: number
  if (target.kind === 'clip') {
    const clip = project.clips.find((clip) => clip.id === target.clipId)!
    start = clip.timelineStart
    end = start + (clip.sourceOut - clip.sourceIn) / clip.speed
  } else {
    const scene = project.motionScenes!.find(
      (scene) => scene.id === target.sceneId,
    )!
    start = scene.startFrame / MOTION_AUTHOR_FPS
    end = (scene.startFrame + scene.durationFrames) / MOTION_AUTHOR_FPS
  }
  if (c.start < start - epsilon || c.end > end + epsilon)
    invalid('绑定镜头的时间范围必须位于目标片段内。')
}

export function editCamera(
  project: VideoProject,
  command: CameraCommand,
  createId: () => string,
) {
  const cameras = (project.cameraClips ??= [])
  if (command.type === 'addCameraClip') {
    const clip = { ...command.clip, id: command.clip.id ?? createId() }
    assertBoundRange(project, clip)
    cameras.push(clip)
    return { project, selectedCameraClipId: clip.id }
  }
  const id =
    command.type === 'convertLegacyZoom'
      ? command.annotationId
      : command.cameraId
  const index = cameras.findIndex((c) => c.id === id)
  const legacy = project.annotations?.find(
    (a) => a.id === id && a.kind === 'zoom',
  )
  const previous = cameras[index] ?? (legacy && cameraFromLegacyZoom(legacy))
  if (!previous || (command.type === 'convertLegacyZoom' && !legacy))
    invalid('找不到这个镜头。')
  if (legacy)
    project.annotations = project.annotations!.filter((a) => a.id !== legacy.id)
  if (command.type === 'deleteCameraClip') {
    if (index >= 0) cameras.splice(index, 1)
    return { project, selectedCameraClipId: null }
  }
  const next = { ...previous }
  if (command.type === 'updateCameraClip') {
    Object.assign(next, command.patch)
    if (
      command.patch.via !== undefined ||
      command.patch.enter !== undefined ||
      command.patch.exit !== undefined ||
      Math.abs(next.end - next.start - (previous.end - previous.start)) >
        epsilon
    )
      delete next.phase
    if (
      command.patch.target ||
      command.patch.start !== undefined ||
      command.patch.end !== undefined
    )
      assertBoundRange(project, next)
  }
  if (
    legacy &&
    next.target.kind === 'main' &&
    !(
      command.type === 'updateCameraClip' &&
      (command.patch.start !== undefined || command.patch.end !== undefined)
    )
  ) {
    if (next.start >= programDuration(project))
      invalid('旧放大区域已完全超出节目范围，请同时指定有效的开始和结束时间。')
  }
  if (index < 0) cameras.push(next)
  else cameras[index] = next
  return { project, selectedCameraClipId: next.id }
}
