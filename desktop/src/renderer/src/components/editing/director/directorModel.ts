import type { CoreOperationResult, CoreOperationArgs } from '@emperor/core/api'
import type { VideoProject } from '@emperor/core/editing'
import { MOTION_FPS, withPilotReference } from '@emperor/core/editing'
import { formatTimecode } from '../editingViewModel'

export type DirectorState = CoreOperationResult<'videoProject.director'>
type Action<T> = T extends unknown
  ? Omit<T, 'expectedRevision' | 'sessionId'>
  : never
export type DirectorAction = Extract<
  Action<CoreOperationArgs<'videoProject.director'>[0]>,
  { kind: 'status' | 'pack' | 'verify' | 'copy' | 'migrate' }
>
export interface Subject {
  key: string
  title: string
  info: string
  description: string
  ref: Record<string, string>
  kind: 'group' | 'exception' | 'sound' | 'object' | 'motion'
}
export interface DirectorContext {
  label: string
  sessionId: string
  target: Record<string, string | number | Record<string, string>>
}
export function referenceMessage(ctx: DirectorContext, text: string) {
  return withPilotReference(ctx.target, text)
}

const kinds: Record<string, string> = {
  object: '对象',
  material: '材质',
  camera: '镜头',
  instance: '实例',
  keyframe: '关键帧',
  text: '文字',
  shader: '着色器',
  sound: '声音',
  parameter: '参数',
}
export function subjects(
  project: VideoProject,
  shot: { start: number; end: number },
): Subject[] {
  const rows: Subject[] = []
  const scenes = (project.motionScenes ?? []).filter(
    (scene) =>
      !shot ||
      (scene.startFrame / MOTION_FPS < shot.end &&
        (scene.startFrame + scene.durationFrames) / MOTION_FPS > shot.start),
  )
  const visible = new Map(scenes.map((s) => [s.id, s]))
  for (const group of project.production?.groups ?? []) {
    const members = group.members.filter((m) => visible.has(m.sceneId))
    if (!members.length) continue
    const byId = new Map(members.map((m) => [m.id, m]))
    for (const override of group.overrides) {
      const m = byId.get(override.memberId)
      if (m)
        rows.push({
          key: JSON.stringify([group.id, m.id]),
          title: m.partId,
          info: '例外 · 单独控制',
          description: '当前对象的运动独立于“' + group.name + '”。',
          ref: {
            groupId: group.id,
            memberId: m.id,
            sceneId: m.sceneId,
            objectId: m.objectId,
            partId: m.partId,
          },
          kind: 'exception',
        })
    }
    rows.push({
      key: 'g:' + group.id,
      title: group.name,
      info: '群组 · ' + group.members.length.toLocaleString('zh-CN') + ' 个',
      description:
        '共 ' + group.overrides.length + ' 个例外。群体动作调整时保留例外。',
      ref: { groupId: group.id },
      kind: 'group',
    })
  }
  for (const source of project.production?.sources ?? []) {
    const adopted = project.production?.pilots.filter(
      (p) => p.sourceId === source.id && p.clipId,
    )
    const ids = new Set(
      adopted
        ?.filter((p) => p.start < shot.end && p.end > shot.start)
        .map((p) => p.version),
    )
    if (!adopted?.length) ids.add(source.head)
    for (const version of source.versions.filter((v) => ids.has(v.id)))
      for (const o of version.bindings) {
        rows.push({
          key: JSON.stringify([source.id, version.id, o.id]),
          title: o.id,
          info: kinds[o.kind] ?? '制作源',
          description: o.path,
          ref: { sourceId: source.id, version: version.id, bindingId: o.id },
          kind: o.kind === 'sound' ? 'sound' : 'object',
        })
      }
  }
  for (const scene of scenes) {
    for (const item of scene.objects)
      rows.push({
        key: JSON.stringify([scene.id, item.id]),
        title: item.name || item.id,
        info: scene.name,
        description: item.id,
        ref: { sceneId: scene.id, objectId: item.id },
        kind: 'object',
      })

    rows.push({
      key: 'm:' + scene.id,
      title: scene.name,
      info: '原生动效 · ' + formatTimecode(scene.startFrame / MOTION_FPS),
      description: scene.objects.length + ' 个动效对象',
      ref: { sceneId: scene.id },
      kind: 'motion',
    })
  }
  return rows
}
export function contextFor(
  sessionId: string,
  revision: number,
  subject: Subject,
  window: { start: number; end: number },
): DirectorContext {
  return {
    sessionId,
    label: subject.title,
    target: { revision, ...window, subject: subject.ref },
  }
}
