import { EmperorError } from '../errors'
import type { NarrationBinding } from './narration-binding-schema'
import type { VideoProject, VideoAsset } from './types'

function invalid(message: string): never {
  throw new EmperorError(message, 'invalid_edit')
}

function references(project: VideoProject) {
  return {
    clips: new Map(project.clips.map((clip) => [clip.id, clip])),
    assets: new Map(project.assets.map((asset) => [asset.id, asset])),
    scenes: new Set(project.motionScenes?.map((scene) => scene.id)),
    captions: new Set(project.subtitles.map((cue) => cue.id)),
  }
}

function isSynthesis(
  binding: NarrationBinding,
  refs: ReturnType<typeof references>,
) {
  const asset = refs.assets.get(binding.assetId)
  return (
    asset?.kind === 'audio' &&
    asset.origin?.kind === 'generated' &&
    asset.origin.operation === 'synthesizeSpeech' &&
    asset.origin.provider === binding.voiceParams.provider &&
    refs.clips.get(binding.clipId)?.assetId === binding.assetId
  )
}

function isSilentPicture(clipId: string, refs: ReturnType<typeof references>) {
  const clip = refs.clips.get(clipId)
  if (!clip) return false
  const asset = refs.assets.get(clip.assetId)
  return (
    asset?.kind === 'image' ||
    (asset?.kind === 'video' && (asset.hasAudio === false || clip.muted))
  )
}

function bindingSubtitleIds(binding: NarrationBinding): string[] {
  const seen = new Set<string>([binding.subtitleId])
  const out = [binding.subtitleId]
  for (const extra of binding.subtitleIds ?? []) {
    if (!seen.has(extra)) {
      seen.add(extra)
      out.push(extra)
    }
  }
  return out
}

export function setNarrationBinding(
  project: VideoProject,
  binding: NarrationBinding,
) {
  const refs = references(project)
  if (!isSynthesis(binding, refs)) invalid('只能绑定有合成旁白回执的声音片段。')
  const cueIds = bindingSubtitleIds(binding)
  if (cueIds.some((cueId) => !refs.captions.has(cueId)))
    invalid('找不到旁白绑定的字幕。')
  if (binding.pictureClipIds?.some((clipId) => !isSilentPicture(clipId, refs)))
    invalid('联动切点只接受图片或无声画面。')
  if (binding.motionSceneIds?.some((sceneId) => !refs.scenes.has(sceneId)))
    invalid('找不到旁白绑定的动效。')
  const retained = (project.narrationBindings ?? []).filter(
    (row) => row.segmentId !== binding.segmentId,
  )
  const incomingCueSet = new Set(cueIds)
  if (
    retained.some(
      (row) =>
        row.clipId === binding.clipId ||
        bindingSubtitleIds(row).some((cid) => incomingCueSet.has(cid)),
    )
  )
    invalid('这段旁白或字幕已绑定到另一个分句。')
  project.narrationBindings = [...retained, binding]
}

export function reconcileNarrationBindings(
  project: VideoProject,
  previous: VideoProject,
) {
  if (!project.narrationBindings?.length) return
  const refs = references(project)
  const oldClips = new Map(previous.clips.map((clip) => [clip.id, clip]))
  const changedSource = (id: string) => {
    const before = oldClips.get(id)
    const after = refs.clips.get(id)
    return (
      !!before &&
      !!after &&
      (before.assetId !== after.assetId ||
        before.sourceIn !== after.sourceIn ||
        before.sourceOut !== after.sourceOut ||
        before.speed !== after.speed)
    )
  }
  project.narrationBindings = project.narrationBindings.flatMap((row) => {
    if (!isSynthesis(row, refs) || changedSource(row.clipId)) return []
    const survivingSubtitles = bindingSubtitleIds(row).filter((cid) =>
      refs.captions.has(cid),
    )
    if (!survivingSubtitles.length) return []
    row.subtitleId = survivingSubtitles[0]!
    if (row.subtitleIds) {
      row.subtitleIds = survivingSubtitles
    }
    if (row.motionSceneIds)
      row.motionSceneIds = row.motionSceneIds.filter((key) =>
        refs.scenes.has(key),
      )
    if (row.pictureClipIds)
      row.pictureClipIds = row.pictureClipIds.filter(
        (key) => isSilentPicture(key, refs) && !changedSource(key),
      )
    return [row]
  })
}

export function retimeNarrationSegment(
  project: VideoProject,
  segmentId: string,
  offset: number,
  fps: number,
) {
  const refs = references(project)
  const bindings = project.narrationBindings ?? []
  const first = bindings.find((row) => row.segmentId === segmentId)
  if (!first || !isSynthesis(first, refs))
    invalid('找不到可顺延的合成旁白分句。')
  const start = refs.clips.get(first.clipId)!.timelineStart
  const selections = bindings.filter(
    (row) => (refs.clips.get(row.clipId)?.timelineStart ?? -1) >= start,
  )
  const clips = new Set<string>()
  const subtitles = new Set<string>()
  const scenes = new Set<string>()
  for (const row of selections) {
    if (!isSynthesis(row, refs)) invalid('合成旁白的绑定需要重新确认。')
    clips.add(row.clipId)
    for (const cid of bindingSubtitleIds(row)) subtitles.add(cid)
    for (const key of row.pictureClipIds ?? []) {
      if (!isSilentPicture(key, refs)) invalid('顺延会影响原声。请先调整绑定。')
      clips.add(key)
    }
    for (const key of row.motionSceneIds ?? []) scenes.add(key)
  }
  for (const scene of project.motionScenes ?? []) {
    if (!scenes.has(scene.id)) continue
    if (scene.anchor && !scene.anchor.status) {
      if (!clips.has(scene.anchor.clipId))
        invalid('动效锚定了本次不会移动的片段。')
    } else scene.startFrame += Math.round(offset * fps)
  }
  for (const clip of project.clips)
    if (clips.has(clip.id)) clip.timelineStart += offset
  for (const cue of project.subtitles) {
    if (!subtitles.has(cue.id)) continue
    cue.start += offset
    cue.end += offset
  }
  project.subtitles.sort((left, right) => left.start - right.start)
}

// Keep the timeline origin, other takes and unrelated picture unchanged. A performance
// change needs explicit cue times. A pause-only edit has an exact old-to-new sample map.
export function replaceNarrationTake(
  project: VideoProject,
  command: Extract<
    import('./types').VideoProjectCommand,
    { type: 'replaceNarrationTake' }
  >,
) {
  const refs = references(project)
  const row = project.narrationBindings?.find(
    (x) => x.segmentId === command.segmentId,
  )
  if (!row || !isSynthesis(row, refs)) invalid('未找到完整的合成旁白分句。')
  const clip = refs.clips.get(row.clipId)!
  const prior = refs.assets.get(row.assetId)!
  const next = refs.assets.get(command.assetId)
  if (
    !next?.duration ||
    next.kind !== 'audio' ||
    next.origin?.kind !== 'generated' ||
    next.origin.operation !== 'synthesizeSpeech' ||
    prior.origin?.kind !== 'generated' ||
    next.id === prior.id
  )
    invalid('请选择另一条已经入库的配音。')
  const take = next.narrationTake
  if (
    !take ||
    take.text !== row.scriptText ||
    (prior.narrationTake && prior.narrationTake.text !== row.scriptText)
  )
    invalid('替换必须保留该分句的原词。')
  const edit = take.edit
  const derived = Boolean(narrationSourceSpans(prior, next))
  const voice = prior.narrationTake
    ? prior.narrationTake.effectiveVoice
    : row.voiceParams.voice
  if (
    next.origin.provider !== prior.origin.provider ||
    (!derived &&
      (!voice ||
        voice !== take.effectiveVoice ||
        ((prior.narrationTake?.voiceResourceId || take.voiceResourceId) &&
          prior.narrationTake?.voiceResourceId !== take.voiceResourceId)))
  )
    invalid('新旧配音的实际音色不一致或无法确认。')
  if (
    !prior.duration ||
    Math.abs(clip.sourceOut - prior.duration) > 0.001 ||
    clip.sourceIn !== 0 ||
    clip.speed !== 1 ||
    clip.gainKeyframes?.length
  )
    invalid(
      '此命令适用于完整原速分句。已裁切、变速或有增益关键帧的片段需单独校准。',
    )
  if ((clip.fadeIn ?? 0) + (clip.fadeOut ?? 0) > next.duration)
    invalid('原淡入淡出超过了新录音长度。')
  const start = clip.timelineStart,
    oldEnd = start + clip.sourceOut,
    end = start + next.duration
  if (
    project.clips.some(
      (c) =>
        c.id !== clip.id &&
        (c.trackId === clip.trackId || c.audioUsage?.role === 'narration') &&
        c.timelineStart >= oldEnd - 0.0001 &&
        c.timelineStart < end - 0.0001,
    )
  )
    invalid('新录音会覆盖相邻旁白，请先调整目标句时长。')
  const ids = bindingSubtitleIds(row)
  const explicit = new Map(command.cueTimes?.map((c) => [c.subtitleId, c]))
  if (
    command.cueTimes
      ? explicit.size !== command.cueTimes.length ||
        explicit.size !== ids.length ||
        ids.some((id) => !explicit.has(id))
      : !derived
  )
    invalid('重配时逐条提供本分句全部绑定字幕相对新录音的时间。')
  const mapTime = (t: number) =>
    t -
    (edit?.removals.reduce(
      (d, r) => d + Math.max(0, Math.min(t, r.endSec) - r.startSec),
      0,
    ) ?? 0)
  const cues = project.subtitles.filter((c) => ids.includes(c.id))
  if (cues.length !== ids.length) invalid('分句字幕不完整。')
  let last = -1
  for (const cue of cues) {
    const times = explicit.get(cue.id)
    const local = cue.start - start
    const a = times?.startSec ?? mapTime(local),
      b = times?.endSec ?? mapTime(cue.end - start)
    if (
      a < -0.0001 ||
      a < last - 0.0001 ||
      b - a < 0.05 ||
      b > next.duration + 0.001
    )
      invalid('新字幕时间越界、顺序错误或重叠。')
    if (times) {
      if (cue.highlight && !times.highlight)
        invalid('重配时需重新校准已有的逐词高亮。')
      if (times.highlight) cue.highlight = times.highlight
    } else if (cue.highlight) {
      for (const w of cue.highlight.words) {
        w.start = mapTime(local + w.start) - a
        w.end = mapTime(local + w.end) - a
      }
    }
    const newStart = start + Math.max(0, a),
      newEnd = start + Math.min(b, next.duration)
    if (
      project.subtitles.some(
        (c) =>
          !ids.includes(c.id) &&
          c.start < newEnd - 0.0001 &&
          c.end > newStart + 0.0001 &&
          (c.end <= cue.start + 0.0001 || c.start >= cue.end - 0.0001),
      )
    )
      invalid('新字幕会覆盖相邻字幕。')
    cue.start = newStart
    cue.end = newEnd
    last = b
  }
  project.subtitles.sort((a, b) => a.start - b.start)
  clip.assetId = next.id
  clip.sourceOut = next.duration
  row.assetId = next.id
  row.voiceParams = {
    provider: next.origin.provider,
    ...(take.effectiveVoice && { voice: take.effectiveVoice }),
    ...(take.speechRateMultiplier && { rate: take.speechRateMultiplier }),
  }
}

// Only map an intact, source-linked pause revision back to the original recording.
// A re-recording, a trim or an unverified source remains a distinct asset for review.
export function narrationSourceSpans(
  previous: VideoAsset | undefined,
  next: VideoAsset | undefined,
) {
  const origin = previous?.origin,
    generated = next?.origin
  const old = previous?.narrationTake,
    take = next?.narrationTake,
    edit = take?.edit
  if (
    !previous?.duration ||
    !next?.duration ||
    previous.kind !== 'audio' ||
    next.kind !== 'audio' ||
    !edit ||
    !old?.wordTimestamps?.length ||
    !take?.wordTimestamps?.length ||
    origin?.kind !== 'generated' ||
    generated?.kind !== 'generated' ||
    origin.operation !== 'synthesizeSpeech' ||
    generated.operation !== 'synthesizeSpeech' ||
    generated.provider !== origin.provider ||
    generated.model !== origin.model ||
    !generated.sha256 ||
    edit.sourceSha256 !== origin.sha256 ||
    edit.sourceAssetId !== previous.id ||
    take.text !== old.text ||
    take.effectiveVoice !== old.effectiveVoice ||
    take.voiceResourceId !== old.voiceResourceId ||
    take.wordTimestamps.length !== old.wordTimestamps.length
  )
    return
  const { removals, sampleRate, removedFrames } = edit
  const spans = []
  let cursor = 0,
    removed = 0
  for (const { startSec, endSec } of removals) {
    if (
      startSec <= cursor ||
      endSec <= startSec ||
      endSec >= previous.duration ||
      old.wordTimestamps.some((w) => w.endSec > startSec && w.startSec < endSec)
    )
      return
    spans.push({ start: cursor, end: startSec })
    cursor = endSec
    removed += endSec - startSec
  }
  if (
    Math.round(removed * sampleRate) !== removedFrames ||
    Math.abs(previous.duration - next.duration - removed) > 0.001
  )
    return
  for (const [index, w] of old.wordTimestamps.entries()) {
    const updated = take.wordTimestamps[index]!
    const skip = removals.reduce(
      (d, r) => d + (w.startSec >= r.endSec ? r.endSec - r.startSec : 0),
      0,
    )
    if (
      updated.text !== w.text ||
      Math.abs(w.startSec - skip - updated.startSec) > 1 / sampleRate ||
      Math.abs(w.endSec - skip - updated.endSec) > 1 / sampleRate
    )
      return
  }
  return [...spans, { start: cursor, end: previous.duration }]
}
