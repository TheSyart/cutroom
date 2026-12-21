import { resolveAudioAction } from '../audio-action'
import { EmperorError } from '../../errors'
import { clipTimelineDuration } from '../timeline-layout'
import { MOTION_FPS } from '../motion-constants'
import { retimeMotionSceneCues } from '../motion-cues'
import { setNarrationBinding } from '../narration-bindings'
import { resolvePictureBoundaries } from '../picture-boundaries'
import type { VideoClip, VideoProject } from '../types'
import { syncProduction } from './native'
import type { Pilot } from './schema'
import type { RetimePlan } from './retime-schema'

const EPS = 1e-6
const seconds = (t: number) => Math.round(t * 1e9) / 1e9
const frame = (t: number) => Math.round(t * MOTION_FPS)
function conflict(message: string): never {
  throw new EmperorError(message, 'retime_conflict')
}
function protectedState(project: VideoProject) {
  return [
    ...project.clips,
    ...project.subtitles,
    ...(project.motionScenes ?? []),
    ...(project.cameraClips ?? []),
    ...(project.annotations ?? []),
    ...(project.pictureTransitions ?? []),
    ...(project.production?.events ?? []),
    ...(project.structure?.chapters.flatMap((c) => c.scenes) ?? []),
  ]
}
function watch(project: VideoProject, ids: string[]) {
  const keys = new Set(ids)
  const items = protectedState(project).filter((o) => keys.has(o.id))
  if (
    items.length !== keys.size ||
    new Set(items.map((o) => o.id)).size !== keys.size
  )
    conflict('保护对象不存在或 ID 不唯一。')
  return new Map(items.map((o) => [o.id, JSON.stringify(o)]))
}

function swapNarration(
  project: VideoProject,
  request: NonNullable<RetimePlan['narration']>,
  start: number,
  end: number,
  oldEnd: number,
) {
  const row = project.narrationBindings?.find(
    (b) => b.segmentId === request.segmentId,
  )
  const clip = project.clips.find((c) => c.id === row?.clipId)
  const next = project.assets.find((a) => a.id === request.assetId)
  const prior = project.assets.find((a) => a.id === row?.assetId)
  const voice = prior?.narrationTake?.effectiveVoice ?? row?.voiceParams.voice
  if (
    !row ||
    !clip ||
    !prior ||
    !next?.duration ||
    !next.narrationTake ||
    !voice ||
    clip.assetId !== prior.id ||
    next.kind !== 'audio' ||
    prior.origin?.kind !== 'generated' ||
    prior.origin.operation !== 'synthesizeSpeech' ||
    next.origin?.kind !== 'generated' ||
    next.origin.operation !== 'synthesizeSpeech' ||
    next.origin.provider !== prior.origin.provider ||
    next.narrationTake.effectiveVoice !== voice ||
    next.narrationTake.voiceResourceId !==
      prior.narrationTake?.voiceResourceId ||
    clip.timelineStart < start - EPS ||
    clip.timelineStart + clipTimelineDuration(clip) > oldEnd + EPS ||
    start + request.at + next.duration > end + EPS ||
    clip.gainKeyframes?.length
  )
    conflict('配音来源、音色、时长、增益或绑定不匹配。请检查目标句和相邻原声。')
  Object.assign(clip, {
    assetId: next.id,
    sourceIn: 0,
    sourceOut: next.duration,
    timelineStart: seconds(start + request.at),
    speed: 1,
  })
  setNarrationBinding(project, {
    ...row,
    assetId: next.id,
    scriptText: next.narrationTake.text,
    subtitleId: request.subtitleIds[0]!,
    subtitleIds: request.subtitleIds.slice(1),
    voiceParams: {
      ...row.voiceParams,
      rate: next.narrationTake.speechRateMultiplier,
    },
  })
}

// Only mutates the isolated production draft. The caller validates the entire
// result and commits once with the same revision/generation as the preview.
export function retimeTake(
  project: VideoProject,
  clip: VideoClip,
  pilot: Pilot,
  assetId: string,
  plan: RetimePlan,
) {
  const start = clip.timelineStart,
    oldDuration = clipTimelineDuration(clip),
    duration = pilot.duration
  const oldEnd = seconds(start + oldDuration),
    end = seconds(start + duration),
    delta = seconds(end - oldEnd)
  const protectedIds = plan.protectedIds ?? []
  const before = watch(project, protectedIds)
  const originalAssetId = clip.assetId
  const offsets = new Map<string, number>()
  for (const sound of project.clips) {
    if (!sound.audioUsage?.action) continue
    const marker = resolveAudioAction(project, sound.audioUsage.action)
    if (marker)
      offsets.set(sound.id, seconds(sound.timelineStart - marker.time))
  }
  const originalScenes = new Map(
    (project.motionScenes ?? []).map((s) => [
      s.id,
      {
        version: s.version,
        startFrame: s.startFrame,
        cues: JSON.stringify([s.cues, s.anchor, s.objects.map((o) => o.cues)]),
      },
    ]),
  )
  const previousCuts = resolvePictureBoundaries(project).filter(
    (b) => b.transition.kind === 'dissolve',
  )
  const changed = new Set<string>([clip.id])
  if (
    Math.abs(start - pilot.start) > EPS ||
    clip.speed !== 1 ||
    clip.sourceIn !== 0
  )
    conflict('目标镜头经过裁切、变速或移动。请按当前起点和时钟重做试拍。')
  if (
    clip.gainKeyframes?.some((p) => p.sourceTime > duration + EPS) ||
    (clip.fadeIn ?? 0) + (clip.fadeOut ?? 0) > duration + EPS
  )
    conflict('新时长无法保留声音包络。')
  const hold = project.clips.find((c) => c.id === plan.elasticHoldId)
  const fixed = plan.mode === 'fixed'
  const tail = hold ? seconds(oldEnd + clipTimelineDuration(hold)) : oldEnd
  if (plan.elasticHoldId || (fixed && Math.abs(delta) > EPS)) {
    if (
      !hold ||
      hold.trackId !== clip.trackId ||
      Math.abs(hold.timelineStart - oldEnd) > EPS ||
      project.assets.find((a) => a.id === hold.assetId)?.kind !== 'image' ||
      tail - end < 0.1 - EPS
    )
      conflict(
        '固定时长需要镜头后紧邻的可伸缩静帧。余量不足时请在原时长内重做。',
      )
  }
  function map(t: number) {
    if (t <= start || Math.abs(delta) < EPS) return t
    if (t < oldEnd - EPS)
      return seconds(start + ((t - start) * duration) / oldDuration)
    if (!fixed) return seconds(t + delta)
    if (t >= tail - EPS) return t
    return seconds(end + ((t - oldEnd) * (tail - end)) / (tail - oldEnd))
  }
  function span(s: { id: string; start: number; end: number }) {
    const a = map(s.start),
      b = map(s.end)
    if (a !== s.start || b !== s.end) {
      changed.add(s.id)
      s.start = a
      s.end = b
    }
  }
  const onsets = new Map(plan.onsets?.map((o) => [o.id, o.at]))
  if (onsets.size !== (plan.onsets?.length ?? 0))
    conflict('重复指定了动作起点。')
  const place = (id: string, t: number, length: number) => {
    const at = onsets.get(id)
    const inside = t >= start - EPS && t < oldEnd - EPS
    if (at !== undefined && !inside) conflict('动作不属于本次替换范围。')
    if (at !== undefined) onsets.delete(id)
    const next = at !== undefined ? seconds(start + at) : map(t)
    if (inside && next + length > end + EPS)
      conflict('动作或原声会越过新切点，请指定段内起点或重新制作。')
    if (next !== t) changed.add(id)
    return next
  }

  // Real media remains at its original rate. Do not stretch a recording
  // across a new cut or silently discard the end of a sound effect.
  const bound =
    plan.narration &&
    project.narrationBindings?.find(
      (r) => r.segmentId === plan.narration?.segmentId,
    )
  for (const c of project.clips) {
    if (c === clip || c.id === bound?.clipId) continue
    if (c === hold) {
      c.timelineStart = end
      c.sourceOut = seconds(tail - end)
      changed.add(c.id)
      continue
    }
    const d = clipTimelineDuration(c)
    if (c.timelineStart < start - EPS && c.timelineStart + d > start + EPS) {
      if (
        !fixed &&
        Math.abs(delta) > EPS &&
        c.timelineStart + d > oldEnd + EPS &&
        !protectedIds.includes(c.id)
      )
        conflict('跨越切点的长音轨或画面需要保留锚点或段内调整。')
      continue
    }
    if (protectedIds.includes(c.id) && fixed) continue
    if (offsets.has(c.id) && !onsets.has(c.id)) continue
    if (onsets.has(c.id)) offsets.delete(c.id)
    c.timelineStart = place(c.id, c.timelineStart, d)
  }
  Object.assign(clip, { assetId, sourceIn: 0, sourceOut: duration, speed: 1 })
  const replace = new Set(plan.captions?.replaceIds)
  const nextCues = plan.captions?.cues ?? []
  const newIds = new Set(nextCues.map((s) => s.id))
  if (
    newIds.size !== nextCues.length ||
    nextCues.some(
      (s, i) =>
        s.end > duration + EPS ||
        (i > 0 && s.start < nextCues[i - 1]!.end - EPS),
    )
  )
    conflict('新字幕重叠、重复或超出替换段。')
  const previous = project.subtitles.filter((s) => replace.has(s.id))
  if (
    previous.length !== replace.size ||
    previous.some((s) => s.start < start - EPS || s.end > oldEnd + EPS)
  )
    conflict('待替换字幕不属于原来的镜头。')
  const redirects = new Map(plan.captions?.rebind?.map((r) => [r.from, r.to]))
  if (
    redirects.size !== (plan.captions?.rebind?.length ?? 0) ||
    [...redirects].some(([a, b]) => !replace.has(a) || !newIds.has(b))
  )
    conflict('字幕重绑目标无效。')
  const redirect = (id: string) => {
    if (!replace.has(id)) return id
    const key = redirects.get(id) ?? id
    if (!newIds.has(key)) conflict('删除了仍有依赖的字幕，请明确指定重绑目标。')
    return key
  }
  project.subtitles = project.subtitles.filter((s) => !replace.has(s.id))
  for (const s of project.subtitles) {
    if (newIds.has(s.id)) conflict('新字幕 ID 与段外内容冲突。')
    if (protectedIds.includes(s.id) && fixed) continue
    const duration = s.end - s.start
    span(s)
    if (changed.has(s.id) && s.highlight) {
      const scale = (s.end - s.start) / duration
      for (const w of s.highlight.words) {
        w.start = seconds(w.start * scale)
        w.end = seconds(w.end * scale)
      }
    }
  }
  for (const s of previous) changed.add(s.id)
  for (const cue of nextCues) {
    const style =
      previous.find((c) => c.id === cue.id)?.style ?? previous[0]?.style
    project.subtitles.push({
      ...cue,
      start: seconds(start + cue.start),
      end: seconds(start + cue.end),
      ...(style ? { style } : {}),
    })
    changed.add(cue.id)
  }
  project.subtitles.sort((a, b) => a.start - b.start)
  for (const row of project.narrationBindings ?? []) {
    if (row === bound) continue
    if (
      [row.subtitleId, ...(row.subtitleIds ?? [])].some((id) => replace.has(id))
    )
      conflict('字幕绑定了另一段配音。请一起更新配音与字幕。')
  }
  if (plan.narration) {
    if (pilot.hasAudio && !clip.muted)
      conflict('试拍已有声音。请先分离或静音，避免双重旁白。')
    if (plan.narration.subtitleIds.some((id) => !newIds.has(id)))
      conflict('新配音需绑定本段新字幕。')
    swapNarration(project, plan.narration, start, end, oldEnd)
    if (bound) changed.add(bound.clipId)
  }
  for (const c of project.cameraClips ?? []) {
    if (protectedIds.includes(c.id) && fixed) continue
    const d = c.end - c.start
    span(c)
    if (changed.has(c.id)) {
      const scale = (c.end - c.start) / d
      c.enter = seconds(c.enter * scale)
      c.exit = seconds(c.exit * scale)
    }
  }
  for (const a of project.annotations ?? [])
    if (!fixed || !protectedIds.includes(a.id)) span(a)
  for (const s of project.motionScenes ?? []) {
    const anchor = s.anchor
    if (!fixed || !protectedIds.includes(s.id)) {
      const t = s.startFrame / MOTION_FPS
      const moved = place(s.id, t, s.durationFrames / MOTION_FPS)
      s.startFrame = frame(moved)
      if (anchor && !anchor.status) {
        if (anchor.clipId === clip.id) {
          anchor.sourceTime = seconds(
            (anchor.sourceTime * duration) / oldDuration,
          )
          anchor.offsetSource = seconds(
            s.startFrame / MOTION_FPS - start - anchor.sourceTime,
          )
        } else if (changed.has(s.id) && !changed.has(anchor.clipId))
          conflict('动效锚点属于不会移动的片段。')
      }
    }
    for (const cue of [
      ...(s.cues ?? []),
      ...s.objects.flatMap((o) => o.cues ?? []),
    ]) {
      if (cue.subtitleId) cue.subtitleId = redirect(cue.subtitleId)
      if (
        cue.assetId === originalAssetId &&
        cue.sourceTime !== undefined &&
        cue.sourceTime <= oldDuration + EPS
      ) {
        if (
          project.clips.some(
            (c) =>
              c.assetId === originalAssetId &&
              c.sourceIn <= cue.sourceTime! &&
              c.sourceOut >= cue.sourceTime!,
          )
        )
          conflict('原素材多处复用，需明确动作引用。')
        cue.assetId = assetId
        cue.sourceTime = seconds((cue.sourceTime * duration) / oldDuration)
      }
    }
  }
  if (onsets.size) conflict('找不到要重新定位的声音或动效。')
  retimeMotionSceneCues(project)
  for (const c of project.clips) {
    const lead = offsets.get(c.id)
    if (lead === undefined || !c.audioUsage?.action) continue
    const marker = resolveAudioAction(project, c.audioUsage.action)
    if (!marker) conflict('动作音效引用已失效。')
    const t = seconds(marker.time + lead)
    if (t < 0) conflict('音效提前量超出片头。')
    if (t !== c.timelineStart) {
      changed.add(c.id)
      c.timelineStart = t
    }
  }
  for (const e of project.production?.events ?? []) {
    if (e.at !== undefined) e.at = map(e.at)
    if (e.subtitleId) e.subtitleId = redirect(e.subtitleId)
  }
  if (project.production?.events.length)
    syncProduction(project, project.production)
  for (const s of project.motionScenes ?? []) {
    const prev = originalScenes.get(s.id)!
    if (
      s.startFrame !== prev.startFrame ||
      prev.cues !==
        JSON.stringify([s.cues, s.anchor, s.objects.map((o) => o.cues)])
    ) {
      if (s.version === prev.version) s.version++
      changed.add(s.id)
    }
  }
  for (const t of project.pictureTransitions ?? []) {
    const move = frame(map(t.cutFrame / MOTION_FPS)) - t.cutFrame
    if (move) {
      t.startFrame += move
      t.cutFrame += move
      t.endFrame += move
      changed.add(t.id)
    }
  }
  const active = new Set(
    resolvePictureBoundaries(project)
      .filter((b) => b.transition.kind === 'dissolve')
      .map((b) => b.id),
  )
  if (previousCuts.some((b) => !active.has(b.id)))
    conflict('重排后没有足够的转场余量。')
  for (const s of project.structure?.chapters.flatMap((c) => c.scenes) ?? []) {
    if (s.anchor.kind === 'timeline_range') {
      s.anchor.start = map(s.anchor.start)
      s.anchor.end = map(s.anchor.end)
    }
    if (s.thumbnailTime !== undefined) s.thumbnailTime = map(s.thumbnailTime)
  }
  for (const [id, after] of watch(project, protectedIds))
    if (before.get(id) !== after) conflict('重排会修改受保护对象 ' + id + '。')
  return {
    mode: plan.mode,
    start,
    oldEnd,
    end,
    delta,
    downstreamShift: fixed ? 0 : delta,
    changedIds: [...changed],
    removedCaptionIds: [...replace],
    captionIds: [...newIds],
    protectedIds,
  }
}
