import { EmperorError } from '../errors'
import type { NarrationBinding } from './narration-binding-schema'
import type { VideoProject } from './types'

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
