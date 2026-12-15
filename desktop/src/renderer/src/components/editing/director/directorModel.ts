import type { CoreOperationResult, CoreOperationArgs } from '@emperor/core/api'
import type {
  VideoProject,
  ResolvedStructureScene,
} from '@emperor/core/editing'
import { MOTION_FPS, withPilotReference } from '@emperor/core/editing'
import { formatTimecode } from '../editingViewModel'

export type DirectorState = CoreOperationResult<'videoProject.director'>
export type Take = DirectorState['pilots'][number]
export type Source = DirectorState['sources'][number]
type Action<T> = T extends unknown
  ? Omit<T, 'expectedRevision' | 'sessionId'>
  : never
export type DirectorAction = Action<
  CoreOperationArgs<'videoProject.director'>[0]
>
export interface Shot {
  key: string
  title: string
  start: number
  end: number
  sourceId: string
  takes: Take[]
  scene?: ResolvedStructureScene
}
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

export function groupTakes(
  data: DirectorState,
  scenes: readonly ResolvedStructureScene[],
): Shot[] {
  const shots = new Map<string, Shot>()
  for (const take of data.pilots) {
    // Equal title or media alone is insufficient. This clock belongs to the pinned source.
    const { start, end, sourceId } = take
    const key = JSON.stringify([sourceId, start, end])
    const group = shots.get(key)
    if (group) {
      group.takes.push(take)
      continue
    }
    const scene = scenes.find((s) => s.start <= start && s.end > start)
    const source = data.sources.find((s) => s.id === sourceId)
    const title =
      scene?.title ||
      source?.versions.find((v) => v.id === take.version)?.note ||
      source?.entry ||
      take.concept
    shots.set(key, { key, start, end, sourceId, title, scene, takes: [take] })
  }
  return [...shots.values()].sort((a, b) => a.start - b.start)
}

export function takeLabel(i: number) {
  return '试拍 ' + (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))
}
export function engineLabel(engine: string) {
  return (
    (
      {
        'swift-metal': 'Swift / Metal',
        web: 'Web',
        three: 'Three.js',
        remotion: 'Remotion',
        blender: 'Blender',
      } as Record<string, string>
    )[engine] ?? '自定义'
  )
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
  shot?: Shot,
  source?: Source,
  active?: Take,
): Subject[] {
  const rows: Subject[] = []
  const version = source?.versions.find(
    (v) => v.id === (active?.version ?? source.head),
  )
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
  for (const o of version?.objects ?? []) {
    rows.push({
      key: 'o:' + o.id,
      title: o.id,
      info: kinds[o.kind] ?? '制作源',
      description: o.path,
      ref: { bindingId: o.id },
      kind: o.kind === 'sound' ? 'sound' : 'object',
    })
  }
  for (const scene of scenes) {
    rows.push({
      key: 'm:' + scene.id,
      title: scene.name,
      info: '原生动效 · ' + formatTimecode(scene.startFrame / MOTION_FPS),
      description: scene.objects.length + ' 个动效对象',
      ref: { sceneId: scene.id },
      kind: 'motion',
    })
  }
  if (active?.hasAudio)
    rows.push({
      key: 'mix',
      title: '原配乐与声音',
      info: '试拍混音',
      description: '使用当前试拍的声音作为参照。',
      ref: { track: 'mix' },
      kind: 'sound',
    })
  return rows
}
export function contextFor(
  sessionId: string,
  revision: number,
  take: Take | undefined,
  subject: Subject | undefined,
  time: number,
  label: string,
  peer?: Take,
): DirectorContext | undefined {
  if (!take && !subject) return
  return {
    sessionId,
    label: subject?.title ?? label,
    target: {
      revision,
      ...(take
        ? {
            sourceId: take.sourceId,
            version: take.version,
            pilotId: take.id,
            start: take.start,
            end: take.end,
            at: Math.round((take.start + time) * 1000) / 1000,
          }
        : {}),
      ...(peer ? { comparePilotId: peer.id } : {}),
      ...(subject ? { subject: subject.ref } : {}),
    },
  }
}
