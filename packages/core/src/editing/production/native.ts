import {
  MOTION_FPS,
  localMotionPosition,
  type MotionVisualPart,
} from '../motion'
import { MotionEventClock } from '../motion-event-clock'
import type { VideoProject } from '../types'
import { digest, fail } from '../review/tasks'
import type { Action, Production } from './schema'

type Group = Production['groups'][number]
type Member = Group['members'][number]
type Event = Production['events'][number]
function resolve(project: VideoProject, m: Member) {
  const scene = project.motionScenes?.find((s) => s.id === m.sceneId)
  const obj = scene?.objects.find((o) => o.id === m.objectId)
  const part = obj?.parts?.find((p) => p.id === m.partId)
  if (!scene || !part || scene.anchor?.status === 'lost')
    fail('主体离线或部件不存在：' + m.id, 'production_target_lost')
  return { scene, part }
}
function index(project: VideoProject, p: Production) {
  const byId = new Map<string, ReturnType<typeof resolve>>()
  const used = new Set<MotionVisualPart>()
  for (const group of p.groups) {
    const exceptions = new Set<string>()
    const ids = new Set(group.members.map((m) => m.id))
    for (const o of group.overrides) {
      if (exceptions.has(o.memberId) || !ids.has(o.memberId))
        fail('例外成员需唯一并属于当前组。')
      exceptions.add(o.memberId)
    }
    for (const member of group.members) {
      const target = resolve(project, member)
      if (byId.has(member.id) || used.has(target.part))
        fail('同一个主体或同一个部件只能由一个组控制。')
      byId.set(member.id, target)
      used.add(target.part)
    }
  }
  return byId
}
export function eventTimes(project: VideoProject, events: Event[]) {
  if (new Set(events.map((e) => e.id)).size !== events.length)
    fail('重复事件。')
  return new MotionEventClock().resolve(
    events.map((e) => {
      const at = e.subtitleId
        ? project.subtitles.find((s) => s.id === e.subtitleId)?.start
        : e.at
      if (at === undefined && !e.after)
        fail('找不到对应的对白。', 'production_target_lost')
      return {
        id: e.id,
        startFrame: (at ?? 0) + (e.offset ?? 0),
        dependsOn: e.after
          ? { partId: e.after, offsetFrames: e.offset ?? 0 }
          : undefined,
      }
    }),
  )
}
export function syncProduction(project: VideoProject, p: Production) {
  const targets = index(project, p)
  const originals = new Map(
    [...targets].map(([id, { part }]) => [id, JSON.stringify(part)]),
  )
  for (const group of p.groups) {
    const overrides = new Map(
      group.overrides.map((o) => [o.memberId, o.motion]),
    )
    group.members.forEach((member, i) => {
      const { part } = targets.get(member.id)!
      const patch = overrides.get(member.id)
      if (
        part.dependsOn &&
        (group.staggerFrames ||
          group.motion.startFrame !== undefined ||
          patch?.startFrame !== undefined)
      )
        fail('请先解除已有的部件开始事件。')
      Object.assign(part, group.motion, patch)
      if (group.staggerFrames !== undefined && patch?.startFrame === undefined)
        part.startFrame =
          (group.motion.startFrame ?? 0) + i * group.staggerFrames
    })
  }
  const clock = eventTimes(project, p.events)
  const assigned = new Set<string>()
  // Position cameras before resolving any focus points relative to them.
  for (const pass of [false, true])
    for (const event of p.events) {
      const at = clock.get(event.id)!
      if (at < 0 || at > 86400) fail('事件超出工程时间范围。')
      for (const action of event.actions) {
        if ((action.kind === 'focus') !== pass) continue
        const key = JSON.stringify(action)
        if (assigned.has(key)) fail('每个目标只能跟随一个时钟。')
        assigned.add(key)
        if (action.kind === 'focus') {
          const camera = project.cameraClips?.find(
            (c) => c.id === action.cameraId,
          )
          const point = camera?.via?.[action.point]
          if (!camera || !point || camera.phase)
            fail('请绑定未裁切的有效镜头路径点。', 'production_target_lost')
          point.at = (at - camera.start) / (camera.end - camera.start)
        } else if (action.kind === 'reveal') {
          const overlay = project.annotations?.find(
            (x) => x.id === action.annotationId && x.kind !== 'zoom',
          )
          if (!overlay) fail('标注已删除。', 'production_target_lost')
          overlay.end = at + overlay.end - overlay.start
          overlay.start = at
        } else if (action.kind === 'camera') {
          const camera = project.cameraClips?.find(
            (c) => c.id === action.cameraId,
          )
          if (!camera) fail('未找到镜头。', 'production_target_lost')
          camera.end = at + (camera.end - camera.start)
          camera.start = at
        } else if (action.kind === 'sound') {
          const clip = project.clips.find((c) => c.id === action.clipId)
          if (
            !clip ||
            !project.tracks.some(
              (t) => t.id === clip.trackId && t.kind === 'audio',
            )
          )
            fail('未找到独立音轨上的声音。', 'production_target_lost')
          clip.timelineStart = at
        } else {
          const target = targets.get(action.memberId)
          if (!target) fail('动作成员丢失。', 'production_target_lost')
          const { part, scene } = target
          if (part.dependsOn) fail('该部件已绑定其他事件。')
          if (at * MOTION_FPS >= scene.startFrame + scene.durationFrames)
            fail('动作晚于镜头结束。')
          const local = localMotionPosition(scene, at * MOTION_FPS)
          part.startFrame = Math.max(0, Math.floor(local))
          part.phaseFrames = part.startFrame - local
        }
      }
    }
  for (const c of project.cameraClips ?? [])
    if (
      c.via?.some(
        (pt, i) =>
          pt.at <= 0 || pt.at >= 1 || (i > 0 && pt.at <= c.via![i - 1]!.at),
      )
    )
      fail('焦点时刻须按顺序位于镜头之内。')
  const versions = new Set<string>()
  for (const [id, { scene, part }] of targets)
    if (JSON.stringify(part) !== originals.get(id)) versions.add(scene.id)
  for (const scene of project.motionScenes ?? [])
    if (versions.has(scene.id)) scene.version++
  return Object.fromEntries(clock)
}
function capture(part: MotionVisualPart): Group['motion'] {
  const {
    startFrame,
    phaseFrames,
    easing,
    translation,
    scale,
    opacity,
    rotationDegrees,
    durationFrames,
  } = part
  return structuredClone({
    startFrame,
    phaseFrames,
    easing,
    translation,
    scale,
    opacity,
    rotationDegrees,
    durationFrames,
  })
}
export function nativeEdit(
  project: VideoProject,
  p: Production,
  action: Action,
) {
  if (action.kind === 'collect') {
    const scene = project.motionScenes?.find((s) => s.id === action.sceneId)
    if (
      !scene ||
      action.objectIds?.some((id) => !scene.objects.some((o) => o.id === id))
    )
      fail('指定场景或对象已丢失。', 'production_target_lost')
    const members = scene.objects
      .filter((o) => !action.objectIds || action.objectIds.includes(o.id))
      .flatMap((o) =>
        (o.parts ?? []).map((part) => ({
          id: 'member-' + digest([scene.id, o.id, part.id]),
          sceneId: scene.id,
          objectId: o.id,
          partId: part.id,
        })),
      )
    if (!members.length || members.length > 8192)
      fail('请选择含有 1 至 8192 个独立部件的对象。')
    if (p.groups.some((g) => g.id === action.groupId)) fail('组已存在。')
    p.groups.push({
      id: action.groupId,
      name: action.name,
      members,
      motion: action.motion,
      staggerFrames: action.staggerFrames,
      overrides: [],
    })
  } else if (action.kind === 'group') {
    if (p.groups.some((g) => g.id === action.group.id))
      fail('组已存在，请使用 animate 或 override。')
    const group: Group = structuredClone(action.group)
    const members = new Map(group.members.map((m) => [m.id, m]))
    for (const override of group.overrides) {
      const m = members.get(override.memberId)
      if (!m) fail('例外成员不在组内。')
      override.prior = capture(resolve(project, m).part)
    }
    p.groups.push(group)
  } else if (
    action.kind === 'animate' ||
    action.kind === 'override' ||
    action.kind === 'unbind'
  ) {
    const group = p.groups.find((g) => g.id === action.groupId)
    if (!group) fail('组不存在。', 'production_target_lost')
    if (action.kind === 'unbind') {
      p.groups = p.groups.filter((g) => g !== group)
    } else if (action.kind === 'animate') {
      Object.assign(group.motion, action.motion)
      if (action.staggerFrames !== undefined)
        group.staggerFrames = action.staggerFrames
    } else {
      const m = group.members.find((m) => m.id === action.memberId)
      if (!m) fail('该成员不属于目标组。')
      const current = group.overrides.find((o) => o.memberId === m.id)
      if (current) {
        const { part } = resolve(project, m)
        for (const key of Object.keys(
          current.motion,
        ) as (keyof Group['motion'])[]) {
          if (
            group.motion[key] !== undefined ||
            action.motion?.[key] !== undefined
          )
            continue
          if (current.prior?.[key] !== undefined) {
            Object.assign(part, { [key]: current.prior[key] })
            continue
          }
          if (key === 'rotationDegrees' || key === 'durationFrames')
            fail('请为组明确指定默认旋转或时长再清除例外。')
          delete part[key]
        }
      }
      group.overrides = group.overrides.filter((o) => o.memberId !== m.id)
      if (action.motion)
        group.overrides.push({
          memberId: m.id,
          motion: action.motion,
          prior: current?.prior ?? capture(resolve(project, m).part),
        })
    }
  } else if (action.kind === 'events') p.events = action.events
  else if (action.kind !== 'sync') fail('不支持的动作。')
  return syncProduction(project, p)
}

export function readNative(
  project: VideoProject,
  p: Production,
  offset = 0,
  groupId?: string,
) {
  return p.groups
    .filter((g) => !groupId || g.id === groupId)
    .map((group) => ({
      ...group,
      count: group.members.length,
      nextOffset: group.members.length > offset + 40 ? offset + 40 : null,
      overrides: group.overrides.filter((o) =>
        group.members
          .slice(offset, offset + 40)
          .some((m) => m.id === o.memberId),
      ),
      members: group.members.slice(offset, offset + 40).map((m) => {
        try {
          const { part, scene } = resolve(project, m)
          return { ...m, current: part, sceneVersion: scene.version }
        } catch {
          return { ...m, offline: true }
        }
      }),
    }))
}
