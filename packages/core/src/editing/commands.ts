import { setPictureTransition } from './picture-boundaries'
import {
  reconcileNarrationBindings,
  replaceNarrationTake,
  retimeNarrationSegment,
  setNarrationBinding,
} from './narration-bindings'
import {
  coversOutputFrame,
  DEFAULT_PROJECT_FPS,
  outputFrameRange,
} from './timebase'
import { resolveAudioAction } from './audio-action'
import {
  clipCaptionHighlight,
  remapCaptionTiming,
  validCaptionHighlight,
} from './caption-highlight'
import { resolveCaptionStyle } from './caption-layout'
import { resolveCaptionPresetStyle } from './caption-presets'
import { setVisualPart } from './motion-part-edit'
import {
  retimeCameraClips,
  retainedSceneSpan,
  trimMainCamerasToProgram,
  type CameraSceneLineage,
} from './camera-retime'
import { assertCameraTrack, editCamera } from './camera-commands'
import { applyStructureOps } from './structure-tree'
import { EmperorError } from '../errors'
import {
  MOTION_FPS,
  anchorSourceAt,
  clipContainsAnchor,
  reconcileMotionAnchor,
  retimeMotionSceneCues,
  sliceMotionScene,
  type MotionClipFragment,
  type MotionLineage,
  type MotionScene,
} from './motion'
import {
  assertVideoFrameDurations,
  clipTimelineDuration,
  MIN_CLIP_SECONDS,
  minSplitTimelineOffset,
  motionDurationToProjectEnd,
  planAssetPlacement,
  trackHasRoom,
  timelineLayout,
} from './timeline-layout'
import {
  CANVAS_ASPECT_PRESETS,
  videoProjectSchema,
  videoProjectCommandSchema,
} from './types'
import type {
  SubtitleCue,
  VideoAsset,
  VideoClip,
  VideoProject,
  VideoProjectCommand,
  VideoTrack,
} from './types'

export interface VideoProjectCommandResult {
  project: VideoProject
  selectedClipId?: string | null
  selectedSubtitleId?: string | null
  selectedMotionSceneId?: string | null
  selectedCameraClipId?: string | null
  /** Global ripples in the timeline coordinates before the command, sorted left to right. */
  removedTimelineRanges?: { start: number; end: number }[]
  /** Intersected cues are removed even when none of their duration survives. */
  removedSubtitleIds?: string[]
  /** Surviving post-edit time intervals of removed cues. */
  retimeSubtitles?: { start: number; end: number }[]
}

type IdFactory = () => string
const EPSILON = 1e-6

function invalid(message: string): never {
  throw new EmperorError(message, 'invalid_edit')
}

function assetFor(project: VideoProject, assetId: string): VideoAsset {
  const asset = project.assets.find((item) => item.id === assetId)
  if (!asset) invalid('找不到这个素材。')
  return asset
}

function clipIndex(project: VideoProject, clipId: string): number {
  const index = project.clips.findIndex((item) => item.id === clipId)
  if (index < 0) invalid('找不到这个时间线片段。')
  return index
}

function trackFor(project: VideoProject, trackId: string): VideoTrack {
  const track = project.tracks.find((item) => item.id === trackId)
  if (!track) invalid('找不到这条轨道。')
  return track
}

function mainTrack(project: VideoProject): VideoTrack {
  const track = project.tracks.find((item) => item.index === 0)
  if (!track) invalid('工程缺少主画面轨道。')
  return track
}

function clipInterval(clip: VideoClip): {
  start: number
  end: number
  duration: number
} {
  const duration = clipTimelineDuration(clip)
  return {
    start: clip.timelineStart,
    end: clip.timelineStart + duration,
    duration,
  }
}

function trackEnd(project: VideoProject, trackId: string): number {
  let end = 0
  for (const clip of project.clips) {
    if (clip.trackId !== trackId) continue
    end = Math.max(end, clipInterval(clip).end)
  }
  return end
}

function snapAdjacentTimelineStart(
  project: VideoProject,
  track: VideoTrack,
  start: number,
  duration: number,
  fps: number,
  ignoreClipId?: string,
): number {
  if (!Number.isFinite(start) || start < 0) return start
  const maxSnap = 0.005
  const end = start + duration
  const fits = (t: number) =>
    t >= 0 && trackHasRoom(project.clips, track.id, t, duration, ignoreClipId)
  let leftEnd: number | undefined
  let rightStart: number | undefined
  for (const existing of project.clips) {
    if (existing.trackId !== track.id || existing.id === ignoreClipId) continue
    const iv = clipInterval(existing)
    if (Math.abs(start - iv.end) <= maxSnap) {
      if (track.kind === 'audio' && start !== iv.end && fits(iv.end))
        return iv.end
      leftEnd = Math.max(leftEnd ?? 0, iv.end)
    }
    if (Math.abs(end - iv.start) <= maxSnap) {
      const t = iv.start - duration
      if (track.kind === 'audio' && end !== iv.start && fits(t)) return t
      rightStart = Math.min(rightStart ?? Infinity, iv.start)
    }
  }
  if (
    track.kind === 'audio' ||
    (leftEnd === undefined && rightStart === undefined)
  )
    return start
  const candidates: number[] = []
  if (leftEnd !== undefined) candidates.push(leftEnd)
  if (rightStart !== undefined)
    candidates.push(rightStart === end ? start : rightStart - duration)

  // Even a sub-microsecond snap can uncover a frame at the opposite edge.
  // Outside the snap window preserve the requested edge's frame.
  const target = outputFrameRange(leftEnd ?? start, rightStart ?? end, fps)
  const frameError = (t: number) => {
    const range = outputFrameRange(t, t + duration, fps)
    return (
      Math.abs(range.startFrame - target.startFrame) +
      Math.abs(range.endFrame - target.endFrame)
    )
  }
  const [best = start] = candidates
    .filter(fits)
    .sort(
      (a, b) =>
        frameError(a) - frameError(b) ||
        Math.abs(a - start) - Math.abs(b - start) ||
        a - b,
    )
  // Leave a continuous placement alone if snapping to either edge would break it.
  return frameError(start) < frameError(best) && fits(start) ? start : best
}

function assertPlacement(
  project: VideoProject,
  trackId: string,
  start: number,
  duration: number,
  ignoreClipId?: string,
): void {
  if (!Number.isFinite(start) || start < 0) invalid('片段开始时间无效。')
  if (!trackHasRoom(project.clips, trackId, start, duration, ignoreClipId))
    invalid('同一轨道的片段不能重叠，请换一条轨道或移动位置。')
}

function newClip(
  asset: VideoAsset,
  duration: number | undefined,
  trackId: string,
  timelineStart: number,
  id: string,
): VideoClip {
  if (asset.kind !== 'image') {
    if (asset.duration === null) invalid('请先读取媒体时长，再添加到时间线。')
    return {
      id,
      trackId,
      assetId: asset.id,
      timelineStart,
      sourceIn: 0,
      sourceOut: asset.duration,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
  }
  return {
    id,
    trackId,
    assetId: asset.id,
    timelineStart,
    sourceIn: 0,
    sourceOut: duration ?? 3,
    speed: 1,
    volume: 1,
    muted: false,
    transform: { scale: 1, x: 0, y: 0 },
  }
}

function normalizeSubtitle(
  cue: Omit<SubtitleCue, 'id' | 'style'>,
): Omit<SubtitleCue, 'id' | 'style'> {
  const text = cue.text.trim()
  if (!text) invalid('字幕文本不能为空。')
  if (text.length > 500) invalid('单条字幕不能超过 500 个字符。')
  if (!Number.isFinite(cue.start) || cue.start < 0)
    invalid('字幕开始时间无效。')
  if (!Number.isFinite(cue.end) || cue.end <= cue.start + 0.05 - EPSILON)
    invalid('字幕结束时间必须晚于开始时间至少 0.05 秒。')
  const normalized = {
    start: cue.start,
    end: cue.end,
    text,
    ...(cue.highlight ? { highlight: cue.highlight } : {}),
  }
  if (!validCaptionHighlight(normalized))
    invalid('高亮的字词或时间超出了字幕范围。')
  return normalized
}

function sortAndValidateSubtitles(subtitles: SubtitleCue[]): SubtitleCue[] {
  const sorted = [...subtitles].sort((a, b) => a.start - b.start)
  let previousEnd = 0
  for (const cue of sorted) {
    if (cue.start < previousEnd - EPSILON) invalid('字幕时间不能重叠。')
    previousEnd = cue.end
  }
  return sorted
}

function canRetainFragment(
  duration: number,
  speed: number,
  kind: VideoAsset['kind'] | undefined,
  fps: number,
): boolean {
  return (
    duration * speed >= MIN_CLIP_SECONDS - EPSILON &&
    (kind !== 'video' || coversOutputFrame(duration, fps))
  )
}

function rippleDeleteRange(
  project: VideoProject,
  command: Extract<VideoProjectCommand, { type: 'rippleDeleteRange' }>,
  createId: IdFactory,
  lineage: MotionLineage,
  fps: number,
): VideoProjectCommandResult {
  const { start, end } = command
  const { totalDuration } = timelineLayout(project)
  // Computed clip endpoints can differ from equivalent input times by a few ULPs.
  const timeTolerance = 8 * Number.EPSILON * Math.max(1, totalDuration)
  if (end > totalDuration + timeTolerance || start >= totalDuration)
    invalid('删除区间必须在时间线内。')

  const removed = end - start
  const mapTime = (time: number): number => {
    if (time <= start) return time
    return time <= end ? start : time - removed
  }

  const kinds = new Map(project.assets.map((asset) => [asset.id, asset.kind]))
  project.clips = project.clips.flatMap((clip) => {
    const interval = clipInterval(clip)
    if (interval.end <= start + timeTolerance) return [clip]
    if (interval.start >= end - timeTolerance)
      return [{ ...clip, timelineStart: mapTime(interval.start) }]

    const kind = kinds.get(clip.assetId)
    const fragments: MotionClipFragment[] = []
    const retain = (part: VideoClip, oldSourceIn: number) => {
      if (!canRetainFragment(clipTimelineDuration(part), part.speed, kind, fps))
        return
      if (fragments.length) part.id = createId()
      fragments.push({ clip: part, oldSourceIn })
    }
    if (interval.start < start - timeTolerance) {
      const sourceOut = clip.sourceIn + (start - interval.start) * clip.speed
      const left = { ...clip, sourceOut }
      delete left.fadeOut
      retain(left, clip.sourceIn)
    }
    if (interval.end > end + timeTolerance) {
      const image = kind === 'image'
      const oldSourceIn = clip.sourceIn + (end - interval.start) * clip.speed
      const right: VideoClip = {
        ...clip,
        timelineStart: start,
        sourceIn: image ? 0 : oldSourceIn,
        sourceOut: image ? interval.end - end : clip.sourceOut,
      }
      delete right.fadeIn
      retain(right, oldSourceIn)
    }
    lineage.set(clip.id, fragments)
    return fragments.map((part) => part.clip)
  })

  const removedSubtitleIds: string[] = []
  const retimeSubtitles: { start: number; end: number }[] = []
  project.subtitles = project.subtitles.flatMap((cue) => {
    if (cue.end <= start) return [cue]
    const mapped = { start: mapTime(cue.start), end: mapTime(cue.end) }
    if (cue.start >= end) return [{ ...cue, ...mapped }]
    removedSubtitleIds.push(cue.id)
    if (mapped.end > mapped.start) retimeSubtitles.push(mapped)
    return []
  })

  if (project.annotations)
    project.annotations = project.annotations
      .map((item) => ({
        ...item,
        start: mapTime(item.start),
        end: mapTime(item.end),
      }))
      .filter((item) => item.end > item.start)

  return {
    project,
    removedTimelineRanges: [{ start, end }],
    removedSubtitleIds,
    retimeSubtitles,
  }
}

function coalesceAdjacentSubtitles(subtitles: SubtitleCue[]): SubtitleCue[] {
  const sorted = [...subtitles].sort((a, b) => a.start - b.start)
  const out: SubtitleCue[] = []
  for (const cue of sorted) {
    const prev = out.at(-1)
    if (
      prev &&
      cue.start - prev.end <= 0.08 &&
      prev.text.trim() === cue.text.trim() &&
      !prev.highlight &&
      !cue.highlight &&
      JSON.stringify(prev.style ?? null) === JSON.stringify(cue.style ?? null)
    ) {
      prev.end = Math.max(prev.end, cue.end)
    } else {
      out.push(cue)
    }
  }
  return out
}

function assembleRoughCut(
  project: VideoProject,
  command: Extract<VideoProjectCommand, { type: 'assembleRoughCut' }>,
  createId: IdFactory,
): VideoProjectCommandResult {
  const targetTrack = command.trackId
    ? trackFor(project, command.trackId)
    : mainTrack(project)
  const fade = command.fadeSeconds ?? 0.02
  const allowNonLinear = command.allowNonLinear === true

  const lastOutByAsset = new Map<string, number>()
  const intervalsByAsset = new Map<
    string,
    Array<{ start: number; end: number }>
  >()
  const built: VideoClip[] = []
  let cursor = 0

  for (let i = 0; i < command.beats.length; i++) {
    const beat = command.beats[i]!
    const asset = assetFor(project, beat.assetId)
    if ((targetTrack.kind === 'audio') !== (asset.kind === 'audio'))
      invalid('轨道类型与素材类型不匹配。')
    if (asset.kind === 'image') {
      if (beat.sourceIn !== 0) invalid('图片片段的源入点必须为 0。')
    } else {
      if (asset.duration === null || beat.sourceOut > asset.duration + EPSILON)
        invalid(`片段「${beat.label ?? asset.displayName}」超出素材时长。`)
    }
    if (beat.sourceOut - beat.sourceIn < MIN_CLIP_SECONDS - EPSILON)
      invalid(`片段「${beat.label ?? asset.displayName}」时长小于 0.1 秒。`)

    if (!allowNonLinear && asset.kind !== 'image') {
      const prevOut = lastOutByAsset.get(asset.id)
      if (prevOut !== undefined && beat.sourceIn < prevOut - 1e-4)
        invalid(
          `粗剪节拍禁止倒序跳接（${asset.displayName}：${prevOut.toFixed(2)}s → ${beat.sourceIn.toFixed(2)}s）。如需倒叙，请设置 allowNonLinear: true。`,
        )
      const seen = intervalsByAsset.get(asset.id) ?? []
      if (
        seen.some(
          (r) =>
            Math.min(r.end, beat.sourceOut) - Math.max(r.start, beat.sourceIn) >
            0.05,
        )
      )
        invalid(`同一源素材区间不能在粗剪中重复使用（${asset.displayName}）。`)
      seen.push({ start: beat.sourceIn, end: beat.sourceOut })
      intervalsByAsset.set(asset.id, seen)
      lastOutByAsset.set(asset.id, beat.sourceOut)
    }

    const clip: VideoClip = {
      id: createId(),
      trackId: targetTrack.id,
      assetId: asset.id,
      timelineStart: cursor,
      sourceIn: beat.sourceIn,
      sourceOut: beat.sourceOut,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
    const dur = clipTimelineDuration(clip)
    const prevBeat = i > 0 ? command.beats[i - 1] : undefined
    const contiguousPrev =
      prevBeat !== undefined &&
      prevBeat.assetId === beat.assetId &&
      Math.abs(beat.sourceIn - prevBeat.sourceOut) <= 0.05
    if (fade > 0 && i > 0 && !contiguousPrev) {
      const maxFade = Math.min(fade, dur * 0.35)
      if (maxFade >= 0.005) {
        clip.fadeIn = maxFade
        const prevClip = built.at(-1)
        if (prevClip) {
          const prevMax = Math.min(fade, clipTimelineDuration(prevClip) * 0.35)
          if (prevMax >= 0.005)
            prevClip.fadeOut = Math.max(prevClip.fadeOut ?? 0, prevMax)
        }
      }
    }
    built.push(clip)
    cursor += dur
  }

  project.clips = [
    ...project.clips.filter((c) => c.trackId !== targetTrack.id),
    ...built,
  ]
  if (targetTrack.index === 0) {
    project.subtitles = []
  }
  return {
    project,
    selectedClipId: built[0]?.id ?? null,
  }
}

function cutSourceRanges(
  current: VideoProject,
  command: Extract<VideoProjectCommand, { type: 'cutSourceRanges' }>,
  createId: IdFactory,
  fps: number,
): VideoProjectCommandResult {
  const asset = assetFor(current, command.assetId)
  if (asset.kind === 'image') invalid('批量源时间删减只能用于视频或音频素材。')

  const guard = command.guardSeconds ?? 0.025
  const fade = command.fadeSeconds ?? 0.02

  // Apply inward breath guard and merge overlapping source deletion ranges.
  const guardedSource = command.ranges
    .map(({ start, end }) => {
      const span = end - start
      const effectiveGuard = Math.min(guard, span * 0.25)
      return {
        start: start + effectiveGuard,
        end: end - effectiveGuard,
      }
    })
    .filter((r) => r.end - r.start > 0.015)
    .sort((a, b) => a.start - b.start)

  const mergedSource: Array<{ start: number; end: number }> = []
  for (const r of guardedSource) {
    const prev = mergedSource.at(-1)
    if (prev && r.start <= prev.end + 0.02) {
      prev.end = Math.max(prev.end, r.end)
    } else {
      mergedSource.push({ start: r.start, end: r.end })
    }
  }

  // Project source deletion intervals onto timeline intervals of clips referencing `assetId`.
  const targetClips = current.clips.filter(
    (clip) => clip.assetId === command.assetId,
  )
  const timelineDeletes: Array<{ start: number; end: number }> = []

  for (const clip of targetClips) {
    const clipStartTl = clip.timelineStart
    const clipEndTl = clipStartTl + clipTimelineDuration(clip)
    const clipCuts: Array<{ start: number; end: number }> = []
    const canKeep = (duration: number) =>
      canRetainFragment(duration, clip.speed, asset.kind, fps)
    for (const src of mergedSource) {
      const sIn = Math.max(clip.sourceIn, src.start)
      const sOut = Math.min(clip.sourceOut, src.end)
      if (sOut <= sIn) continue
      let tlStart = clipStartTl + (sIn - clip.sourceIn) / clip.speed
      let tlEnd = clipStartTl + (sOut - clip.sourceIn) / clip.speed
      if (!canKeep(tlStart - clipStartTl)) tlStart = clipStartTl
      if (!canKeep(clipEndTl - tlEnd)) tlEnd = clipEndTl
      const previous = clipCuts.at(-1)
      if (previous && !canKeep(tlStart - previous.end))
        previous.end = Math.max(previous.end, tlEnd)
      else clipCuts.push({ start: tlStart, end: tlEnd })
    }
    timelineDeletes.push(...clipCuts)
  }

  if (!timelineDeletes.length) {
    return {
      project: structuredClone(current),
      removedTimelineRanges: [],
      removedSubtitleIds: [],
      retimeSubtitles: [],
    }
  }

  // Only union overlapping project intervals. A legal retained gap depends on its source speed.
  timelineDeletes.sort((a, b) => a.start - b.start)
  const mergedTl: Array<{ start: number; end: number }> = []
  for (const cut of timelineDeletes) {
    const prev = mergedTl.at(-1)
    if (prev && cut.start <= prev.end + EPSILON) {
      prev.end = Math.max(prev.end, cut.end)
    } else {
      mergedTl.push({ start: cut.start, end: cut.end })
    }
  }

  // Execute ripples from right to left so earlier timeline coordinates stay invariant.
  let working = structuredClone(current)
  const removedSubtitleIds: string[] = []
  let retimeSubtitles: Array<{ start: number; end: number }> = []
  const spliceTimelinePoints: number[] = []

  for (let i = mergedTl.length - 1; i >= 0; i--) {
    const { start, end } = mergedTl[i]!
    const { totalDuration } = timelineLayout(working)
    const clampedStart = Math.max(0, Math.min(start, totalDuration))
    const clampedEnd = Math.max(clampedStart, Math.min(end, totalDuration))
    if (clampedEnd <= clampedStart) continue
    const before = working
    const stepLineage: MotionLineage = new Map()
    const stepCmd: Extract<VideoProjectCommand, { type: 'rippleDeleteRange' }> =
      {
        type: 'rippleDeleteRange',
        start: clampedStart,
        end: clampedEnd,
      }
    const stepResult = rippleDeleteRange(
      structuredClone(before),
      stepCmd,
      createId,
      stepLineage,
      fps,
    )
    const sceneLineage: CameraSceneLineage = new Map()
    if (before.motionScenes?.length) {
      retimeMotionScenes(
        before,
        stepResult.project,
        stepCmd,
        stepLineage,
        createId,
        sceneLineage,
      )
    }
    retimeCameraClips(
      before,
      stepResult.project,
      stepCmd,
      stepLineage,
      sceneLineage,
      createId,
    )
    const removedDur = clampedEnd - clampedStart
    // Shift previously recorded right-side splice points and retime ranges leftward.
    for (let p = 0; p < spliceTimelinePoints.length; p++) {
      if (spliceTimelinePoints[p]! >= clampedEnd)
        spliceTimelinePoints[p]! -= removedDur
      else if (spliceTimelinePoints[p]! > clampedStart)
        spliceTimelinePoints[p] = clampedStart
    }
    spliceTimelinePoints.push(clampedStart)
    retimeSubtitles = retimeSubtitles
      .map((r) => ({
        start:
          r.start <= clampedStart
            ? r.start
            : r.start <= clampedEnd
              ? clampedStart
              : r.start - removedDur,
        end:
          r.end <= clampedStart
            ? r.end
            : r.end <= clampedEnd
              ? clampedStart
              : r.end - removedDur,
      }))
      .filter((r) => r.end > r.start)
    if (stepResult.removedSubtitleIds?.length)
      removedSubtitleIds.push(...stepResult.removedSubtitleIds)
    if (stepResult.retimeSubtitles?.length)
      retimeSubtitles.push(...stepResult.retimeSubtitles)
    working = stepResult.project
  }

  // Apply short audio micro-fades on newly formed splice edges to avoid clicks/pops.
  if (fade > 0 && spliceTimelinePoints.length > 0) {
    for (const clip of working.clips) {
      if (clip.assetId !== command.assetId) continue
      const dur = clipTimelineDuration(clip)
      const clipEnd = clip.timelineStart + dur
      const maxFade = Math.min(fade, dur * 0.35)
      if (maxFade < 0.005) continue
      if (
        spliceTimelinePoints.some(
          (pt) => pt > 0.01 && Math.abs(pt - clip.timelineStart) < 0.015,
        )
      ) {
        clip.fadeIn = Math.max(clip.fadeIn ?? 0, maxFade)
      }
      if (spliceTimelinePoints.some((pt) => Math.abs(pt - clipEnd) < 0.015)) {
        clip.fadeOut = Math.max(clip.fadeOut ?? 0, maxFade)
      }
    }
  }

  working.subtitles = coalesceAdjacentSubtitles(working.subtitles)
  if (working.motionScenes?.length) retimeMotionSceneCues(working)

  return {
    project: working,
    removedTimelineRanges: mergedTl,
    removedSubtitleIds: [...new Set(removedSubtitleIds)],
    retimeSubtitles,
  }
}

export function assertValidVideoProject(
  project: VideoProject,
  code = 'project_invalid',
): void {
  function fail(message: string): never {
    throw new EmperorError(message, code)
  }
  if (!videoProjectSchema.safeParse(project).success)
    fail('剪辑工程格式或数量超出允许范围。')
  const assets = new Map<string, VideoAsset>()
  for (const asset of project.assets) {
    if (assets.has(asset.id)) fail('素材 ID 重复。')
    assets.set(asset.id, asset)
    if (asset.kind === 'image' && asset.duration !== null)
      fail('图片素材没有媒体时长。')
  }
  const trackIds = new Set<string>()
  const trackIndexes = new Set<number>()
  for (const track of project.tracks) {
    if (trackIds.has(track.id)) fail('轨道 ID 重复。')
    if (trackIndexes.has(track.index)) fail('轨道层级重复。')
    trackIds.add(track.id)
    trackIndexes.add(track.index)
  }
  if (
    !project.tracks.some((track) => track.index === 0 && track.kind === 'video')
  )
    fail('工程缺少主画面轨道。')
  const clipIds = new Set<string>()
  for (const clip of project.clips) {
    if (clipIds.has(clip.id)) fail('片段 ID 重复。')
    clipIds.add(clip.id)
    if (!trackIds.has(clip.trackId)) fail('片段引用了不存在的轨道。')
    const asset = assets.get(clip.assetId)
    if (!asset) fail('片段引用了不存在的素材。')
    const track = project.tracks.find((t) => t.id === clip.trackId)!
    if ((track.kind === 'audio') !== (asset.kind === 'audio'))
      fail('音频素材需要独立音轨。')
    if (clip.sourceOut - clip.sourceIn < MIN_CLIP_SECONDS - EPSILON)
      fail('片段时长小于 0.1 秒。')
    if (asset.kind !== 'image') {
      if (asset.duration === null || clip.sourceOut > asset.duration + 1e-6)
        fail('片段超出素材时长。')
    } else if (clip.sourceIn !== 0 || clip.speed !== 1) {
      fail('图片片段的时间参数无效。')
    }
  }
  for (const track of project.tracks) {
    const clips = project.clips
      .filter((clip) => clip.trackId === track.id)
      .sort((a, b) => a.timelineStart - b.timelineStart)
    let previousEnd = 0
    for (const clip of clips) {
      if (clip.timelineStart < previousEnd - 1e-6)
        fail('同一轨道的片段不能重叠。')
      previousEnd =
        clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed
    }
  }
  const motionIds = new Set<string>()
  const clipsById = new Map(project.clips.map((clip) => [clip.id, clip]))
  for (const scene of project.motionScenes ?? []) {
    if (motionIds.has(scene.id)) fail('动效场景 ID 重复。')
    motionIds.add(scene.id)
    if (scene.anchor && !scene.anchor.status) {
      const clip = clipsById.get(scene.anchor.clipId)
      if (!clip || !clipContainsAnchor(clip, scene.anchor.sourceTime))
        fail('动效锚点必须属于对应片段的源时间范围。')
    }
    for (const ref of scene.assets ?? []) {
      if (!assets.has(ref.assetId)) fail('动效引用了不存在的素材。')
    }
  }
  const annotationIds = new Set<string>()
  for (const a of project.annotations ?? []) {
    if (
      annotationIds.has(a.id) ||
      a.end <= a.start ||
      a.x + a.width > 1 + EPSILON ||
      a.y + a.height > 1 + EPSILON
    )
      fail('标注范围无效。')
    annotationIds.add(a.id)
  }
  const zooms = (project.annotations ?? [])
    .filter((a) => a.kind === 'zoom')
    .sort((a, b) => a.start - b.start)
  for (let i = 1; i < zooms.length; i++) {
    const previous = zooms[i - 1]!,
      next = zooms[i]!
    if (next.start < previous.end)
      fail(
        `同一时刻只能有一个放大区域。镜头 ${previous.id} [${previous.start}, ${previous.end}) 秒与 ${next.id} [${next.start}, ${next.end}) 秒冲突。`,
      )
  }
  assertCameraTrack(project, fail)
  const subtitleIds = new Set<string>()
  let previousEnd = 0
  for (const cue of project.subtitles) {
    if (subtitleIds.has(cue.id)) fail('字幕 ID 重复。')
    subtitleIds.add(cue.id)
    if (cue.end <= cue.start + 0.05 - 1e-6) fail('字幕结束时间无效。')
    if (cue.start < previousEnd - 1e-6) fail('字幕时间不能重叠。')
    previousEnd = cue.end
  }
}

export function applyVideoProjectCommand(
  current: VideoProject,
  command: VideoProjectCommand,
  createId: IdFactory = () => globalThis.crypto.randomUUID(),
  fps: number = DEFAULT_PROJECT_FPS,
): VideoProjectCommandResult {
  const parsed = videoProjectCommandSchema.safeParse(command)
  if (!parsed.success) invalid('剪辑命令的参数无效。')
  if (parsed.data.type === 'setReferencePlan') {
    const project = structuredClone(current)
    if (parsed.data.plan) project.referencePlan = parsed.data.plan
    else delete project.referencePlan
    return { project }
  }
  const lineage: MotionLineage = new Map()
  const result = applyCommand(current, parsed.data, createId, lineage, fps)
  const cmd = parsed.data
  const legacyCamera =
    (cmd.type === 'addAnnotation' && cmd.annotation.kind === 'zoom') ||
    (cmd.type === 'deleteAnnotation' &&
      current.annotations?.some(
        (a) => a.id === cmd.annotationId && a.kind === 'zoom',
      ))
  if (
    cmd.type !== 'replaceNarrationTake' &&
    cmd.type !== 'setMotionPart' &&
    result.selectedCameraClipId === undefined &&
    !legacyCamera
  ) {
    const sceneLineage: CameraSceneLineage = new Map()
    if (current.motionScenes?.length && cmd.type !== 'cutSourceRanges')
      retimeMotionScenes(
        current,
        result.project,
        cmd,
        lineage,
        createId,
        sceneLineage,
      )
    retimeCameraClips(
      current,
      result.project,
      cmd,
      lineage,
      sceneLineage,
      createId,
      result.selectedMotionSceneId,
    )
    if (result.project.motionScenes?.length && cmd.type !== 'cutSourceRanges')
      retimeMotionSceneCues(result.project)
    trimMainCamerasToProgram(result.project)
  } else if (result.selectedCameraClipId) {
    // A camera edit neither moves source time nor changes another scene's authored cue precision.
    trimMainCamerasToProgram(result.project, result.selectedCameraClipId)
  }
  if (cmd.type !== 'replaceNarrationTake')
    reconcileNarrationBindings(result.project, current)
  assertValidVideoProject(result.project, 'invalid_edit')
  assertVideoFrameDurations(result.project, fps, current)
  return result
}

function applyCommand(
  current: VideoProject,
  command: Exclude<VideoProjectCommand, { type: 'setReferencePlan' }>,
  createId: IdFactory,
  lineage: MotionLineage,
  fps: number,
): VideoProjectCommandResult {
  const project = structuredClone(current)
  if (command.type === 'setNarrationBinding') {
    setNarrationBinding(project, command.binding)
    return { project }
  }
  if (command.type === 'removeNarrationBinding') {
    project.narrationBindings = (project.narrationBindings ?? []).filter(
      (row) => row.segmentId !== command.segmentId,
    )
    return { project }
  }
  if (command.type === 'replaceNarrationTake') {
    replaceNarrationTake(project, command)
    return { project }
  }
  if (command.type === 'retimeNarrationSegment') {
    retimeNarrationSegment(
      project,
      command.segmentId,
      command.offset,
      MOTION_FPS,
    )
    return { project }
  }
  if (command.type === 'setPictureTransition')
    return { project: setPictureTransition(project, command) }
  if (command.type === 'applyStructure') {
    return { project: applyStructureOps(project, command.ops) }
  }
  if (
    command.type === 'addCameraClip' ||
    command.type === 'updateCameraClip' ||
    command.type === 'deleteCameraClip' ||
    command.type === 'convertLegacyZoom'
  )
    return editCamera(project, command, createId)
  if (command.type === 'rippleDeleteRange')
    return rippleDeleteRange(project, command, createId, lineage, fps)
  if (command.type === 'cutSourceRanges')
    return cutSourceRanges(current, command, createId, fps)
  if (command.type === 'assembleRoughCut')
    return assembleRoughCut(project, command, createId)
  if (command.type === 'upsertMotionScene') {
    const scenes = (project.motionScenes ??= [])
    const index = scenes.findIndex((s) => s.id === command.scene.id)
    if (index < 0) scenes.push(command.scene)
    else scenes[index] = command.scene
    return { project, selectedMotionSceneId: command.scene.id }
  }
  if ('sceneId' in command) return editMotionScene(project, command, createId)
  if (command.type === 'setMasterLoudness') {
    if (command.settings) project.masterLoudness = { ...command.settings }
    else delete project.masterLoudness
    return { project }
  }
  if (command.type === 'setCaptionStyle') {
    if (!command.style && !command.preset)
      invalid('请提供字幕样式或选择字幕预设。')
    project.captionStyle = command.preset
      ? resolveCaptionPresetStyle(command.preset, command.style)
      : resolveCaptionStyle(project.captionStyle, command.style)
    return { project }
  }
  if (command.type === 'addAnnotation') {
    ;(project.annotations ??= []).push({
      ...command.annotation,
      id: createId(),
    })
    return { project }
  }
  if (
    command.type === 'updateAnnotation' ||
    command.type === 'deleteAnnotation'
  ) {
    const index =
      project.annotations?.findIndex((a) => a.id === command.annotationId) ?? -1
    if (index < 0) invalid('找不到这条标注。')
    if (command.type === 'deleteAnnotation')
      project.annotations!.splice(index, 1)
    else if (
      project.annotations![index]!.kind === 'zoom' &&
      command.annotation.kind === 'zoom'
    ) {
      const annotation = { ...command.annotation, id: command.annotationId }
      if (
        annotation.x + annotation.width > 1 + EPSILON ||
        annotation.y + annotation.height > 1 + EPSILON
      )
        invalid('标注范围无效。')
      project.annotations![index] = annotation
      return editCamera(
        project,
        { type: 'convertLegacyZoom', annotationId: annotation.id },
        createId,
      )
    } else
      project.annotations![index] = {
        ...command.annotation,
        id: command.annotationId,
      }
    return { project }
  }
  if (command.type === 'updateCanvas') {
    if (command.fit !== undefined) project.canvas.fit = command.fit
    if (command.background !== undefined)
      project.canvas.background = command.background
    if (command.aspectRatio !== undefined) {
      project.canvas.aspectRatio = command.aspectRatio
      const preset = CANVAS_ASPECT_PRESETS[command.aspectRatio]
      if (command.width === undefined) project.canvas.width = preset.width
      if (command.height === undefined) project.canvas.height = preset.height
    }
    if (command.width !== undefined) project.canvas.width = command.width
    if (command.height !== undefined) project.canvas.height = command.height
    if (command.backdrop !== undefined)
      project.canvas.backdrop = command.backdrop
    return { project }
  }
  if (command.type === 'addClip') {
    const asset = assetFor(project, command.assetId)
    const placement =
      command.placement && planAssetPlacement(project, asset, command)
    let track = placement
      ? project.tracks.find((item) => item.id === placement.trackId)
      : command.trackId
        ? trackFor(project, command.trackId)
        : asset.kind === 'audio'
          ? project.tracks.find((t) => t.kind === 'audio')
          : mainTrack(project)
    if (!track) {
      if (project.tracks.length >= 8) invalid('轨道数量已达上限。')
      // Older manifests may use sparse track indexes, up to the schema maximum of 7.
      if (project.tracks.some((item) => item.index === 7))
        project.tracks
          .sort((a, b) => a.index - b.index)
          .forEach((item, i) => {
            item.index = i
          })
      track = {
        id: createId(),
        kind: placement?.kind ?? 'audio',
        index: Math.max(...project.tracks.map((t) => t.index)) + 1,
        name: placement?.name ?? '音频',
      }
      project.tracks.push(track)
    }
    const clip = newClip(
      asset,
      command.duration,
      track.id,
      command.timelineStart ?? trackEnd(project, track.id),
      createId(),
    )
    if (command.sourceIn !== undefined) clip.sourceIn = command.sourceIn
    if (command.sourceOut !== undefined) {
      clip.sourceOut =
        asset.kind !== 'image' &&
        asset.duration !== null &&
        command.sourceOut > asset.duration &&
        command.sourceOut <= asset.duration + 1 / 24
          ? asset.duration
          : command.sourceOut
    }
    clip.timelineStart = snapAdjacentTimelineStart(
      project,
      track,
      clip.timelineStart,
      clipTimelineDuration(clip),
      fps,
    )
    assertPlacement(
      project,
      track.id,
      clip.timelineStart,
      clipTimelineDuration(clip),
    )
    project.clips.push(clip)
    return { project, selectedClipId: clip.id }
  }
  if (command.type === 'addTrack') {
    if (project.tracks.length >= 8) invalid('最多只能有 8 条轨道。')
    const index = Math.max(...project.tracks.map((track) => track.index)) + 1
    const track: VideoTrack = {
      id: createId(),
      kind: command.kind ?? 'video',
      name:
        command.name?.trim() ||
        (command.kind === 'audio' ? `音频 ${index}` : `叠加 ${index}`),
      index,
    }
    project.tracks.push(track)
    return { project }
  }
  if (command.type === 'removeTrack') {
    const track = trackFor(project, command.trackId)
    if (track.index === 0) invalid('主画面轨道不能删除。')
    if (project.clips.some((clip) => clip.trackId === track.id))
      invalid('请先删除这条轨道上的片段。')
    project.tracks = project.tracks
      .filter((item) => item.id !== track.id)
      .sort((a, b) => a.index - b.index)
      .map((item, index) => ({ ...item, index }))
    return { project }
  }
  if (command.type === 'addSubtitle') {
    const cue = normalizeSubtitle(command)
    const subtitle: SubtitleCue = { id: createId(), ...cue }
    project.subtitles = sortAndValidateSubtitles([
      ...project.subtitles,
      subtitle,
    ])
    return { project, selectedSubtitleId: subtitle.id }
  }
  if (command.type === 'replaceSubtitles') {
    const ids = new Set(command.replaceIds)
    const retained = command.replaceIds
      ? project.subtitles.filter((cue) => !ids.has(cue.id))
      : []
    if (
      command.replaceIds &&
      project.subtitles.length - retained.length !== ids.size
    )
      invalid('找不到要替换的字幕。')
    project.subtitles = sortAndValidateSubtitles([
      ...retained,
      ...command.cues.map((cue) => ({
        id: createId(),
        ...normalizeSubtitle(cue),
      })),
    ])
    return { project }
  }
  if (command.type === 'updateSubtitle') {
    const index = project.subtitles.findIndex(
      (cue) => cue.id === command.subtitleId,
    )
    if (index < 0) invalid('找不到这条字幕。')
    const cue = project.subtitles[index]!
    const next = normalizeSubtitle({
      start: command.start ?? cue.start,
      end: command.end ?? cue.end,
      text: command.text ?? cue.text,
    })
    const sameText = next.text === cue.text
    const sameLength =
      Math.abs(next.end - next.start - (cue.end - cue.start)) < EPSILON
    const highlight =
      command.highlight !== undefined
        ? command.highlight
        : sameText
          ? sameLength
            ? cue.highlight
            : clipCaptionHighlight(cue, next.start, next.end)
          : undefined
    if (highlight) {
      if (!validCaptionHighlight({ ...next, highlight }))
        invalid('高亮的字词或时间超出了字幕范围。')
      cue.highlight = highlight
    } else delete cue.highlight
    cue.start = next.start
    cue.end = next.end
    cue.text = next.text
    if (command.style === null) delete cue.style
    else if (command.style) cue.style = { ...cue.style, ...command.style }
    project.subtitles = sortAndValidateSubtitles(project.subtitles)
    return { project, selectedSubtitleId: cue.id }
  }
  if (command.type === 'deleteSubtitle') {
    const index = project.subtitles.findIndex(
      (cue) => cue.id === command.subtitleId,
    )
    if (index < 0) invalid('找不到这条字幕。')
    project.subtitles.splice(index, 1)
    return { project, selectedSubtitleId: null }
  }

  const index = clipIndex(project, command.clipId)
  const clip = project.clips[index]!
  const asset = assetFor(project, clip.assetId)

  switch (command.type) {
    case 'replaceClipRanges': {
      if (asset.kind === 'image') invalid('批量剪切需要有时长的素材。')
      let previous = clip.sourceIn
      let cursor = clip.timelineStart
      const kept = command.ranges.map(({ sourceIn, sourceOut }, rangeIndex) => {
        if (
          sourceIn < previous ||
          sourceOut > clip.sourceOut ||
          sourceOut - sourceIn < MIN_CLIP_SECONDS - EPSILON
        )
          invalid('保留区间必须按源时间排序、互不重叠，并在片段内。')
        previous = sourceOut
        const next = {
          ...clip,
          id: createId(),
          sourceIn,
          sourceOut,
          timelineStart: cursor,
        }
        if (rangeIndex > 0) delete next.fadeIn
        if (rangeIndex < command.ranges.length - 1) delete next.fadeOut
        cursor += clipTimelineDuration(next)
        return next
      })
      const oldEnd = clip.timelineStart + clipTimelineDuration(clip)
      const removed = oldEnd - cursor
      for (const other of project.clips)
        if (
          other.trackId === clip.trackId &&
          other.timelineStart >= oldEnd - EPSILON
        )
          other.timelineStart -= removed
      project.clips.splice(index, 1, ...kept)
      lineage.set(
        clip.id,
        kept.map((part) => ({ clip: part, oldSourceIn: part.sourceIn })),
      )
      if (trackFor(project, clip.trackId).index === 0) {
        const mapTime = (time: number) => {
          if (time <= clip.timelineStart) return time
          if (time >= oldEnd) return time - removed
          const source =
            clip.sourceIn + (time - clip.timelineStart) * clip.speed
          let low = 0
          let high = kept.length
          while (low < high) {
            const mid = Math.floor((low + high) / 2)
            if (kept[mid]!.sourceIn <= source) low = mid + 1
            else high = mid
          }
          const range = kept[low - 1]
          return range
            ? range.timelineStart +
                (Math.min(source, range.sourceOut) - range.sourceIn) /
                  clip.speed
            : clip.timelineStart
        }
        project.subtitles = project.subtitles
          .map((cue) => remapCaptionTiming(cue, mapTime))
          .filter((c) => c.end - c.start >= 0.05 - EPSILON)
        if (project.annotations)
          project.annotations = project.annotations
            .map((a) => ({
              ...a,
              start: mapTime(a.start),
              end: mapTime(a.end),
            }))
            .filter((a) => a.end > a.start)
      }
      return { project, selectedClipId: kept[0]!.id }
    }
    case 'trimClip': {
      const before = clipInterval(clip)
      const sourceIn = command.sourceIn ?? clip.sourceIn
      const rawSourceOut = command.sourceOut ?? clip.sourceOut
      const clipAsset = project.assets.find((item) => item.id === clip.assetId)
      const sourceOut =
        clipAsset &&
        clipAsset.kind !== 'image' &&
        clipAsset.duration !== null &&
        rawSourceOut > clipAsset.duration &&
        rawSourceOut <= clipAsset.duration + 1 / 24
          ? clipAsset.duration
          : rawSourceOut
      if (asset.kind === 'image' && sourceIn !== 0)
        invalid('图片片段的源入点必须为 0。')
      if (sourceOut - sourceIn < MIN_CLIP_SECONDS - EPSILON)
        invalid('片段至少需要保留 0.1 秒素材。')
      if (
        sourceIn < 0 ||
        (asset.duration !== null && sourceOut > asset.duration + 1e-6)
      )
        invalid('剪切范围不能超出素材时长。')
      const nextDuration = (sourceOut - sourceIn) / clip.speed
      const leftEdge =
        command.edge === 'left' ||
        (command.edge === undefined &&
          command.sourceIn !== undefined &&
          command.sourceOut === undefined)
      const nextStart =
        leftEdge && asset.kind !== 'image'
          ? before.end - nextDuration
          : before.start
      if (nextStart < -EPSILON) invalid('修剪后片段开始时间不能小于 0。')
      assertPlacement(
        project,
        clip.trackId,
        Math.max(0, nextStart),
        nextDuration,
        clip.id,
      )
      clip.sourceIn = sourceIn
      clip.sourceOut = sourceOut
      clip.timelineStart = Math.max(0, nextStart)
      return { project, selectedClipId: clip.id }
    }
    case 'splitClip': {
      const duration = clipTimelineDuration(clip)
      const minimum = minSplitTimelineOffset(clip.speed)
      if (
        command.timelineOffset < minimum - EPSILON ||
        duration - command.timelineOffset < minimum - EPSILON
      )
        invalid('播放头必须位于片段内部，并为两侧各保留至少 0.1 秒素材。')
      const sourceCut = clip.sourceIn + command.timelineOffset * clip.speed
      const right: VideoClip = {
        ...structuredClone(clip),
        id: createId(),
        timelineStart: clip.timelineStart + command.timelineOffset,
        sourceIn: asset.kind === 'image' ? 0 : sourceCut,
        sourceOut:
          asset.kind === 'image' ? clip.sourceOut - sourceCut : clip.sourceOut,
      }
      delete right.fadeIn
      delete clip.fadeOut
      clip.sourceOut = sourceCut
      project.clips.splice(index + 1, 0, right)
      lineage.set(clip.id, [
        { clip, oldSourceIn: clip.sourceIn },
        { clip: right, oldSourceIn: sourceCut },
      ])
      return { project, selectedClipId: right.id }
    }
    case 'deleteClip': {
      project.clips.splice(index, 1)
      const sameTrack = project.clips
        .filter((item) => item.trackId === clip.trackId)
        .sort((a, b) => a.timelineStart - b.timelineStart)
      const next =
        sameTrack.find(
          (item) => item.timelineStart >= clip.timelineStart - EPSILON,
        ) ??
        sameTrack.at(-1) ??
        null
      return { project, selectedClipId: next?.id ?? null }
    }
    case 'moveClip': {
      const track = trackFor(project, command.trackId)
      const duration = clipTimelineDuration(clip)
      const snappedStart = snapAdjacentTimelineStart(
        project,
        track,
        command.timelineStart,
        duration,
        fps,
        clip.id,
      )
      assertPlacement(project, track.id, snappedStart, duration, clip.id)
      clip.trackId = track.id
      clip.timelineStart = snappedStart
      return { project, selectedClipId: clip.id }
    }
    case 'updateClip': {
      if (
        asset.kind === 'image' &&
        command.speed !== undefined &&
        command.speed !== 1
      )
        invalid('图片片段不能调整播放速度。')
      if (command.audioUsage !== undefined) {
        const patch = command.audioUsage
        if (patch && (asset.kind === 'image' || asset.hasAudio === false))
          invalid('这段素材没有声音，无法登记音频用途。')
        const usage = { ...clip.audioUsage }
        if (patch?.role !== undefined) {
          if (patch.role) usage.role = patch.role
          else delete usage.role
        }
        if (patch?.speaker !== undefined) {
          if (patch.speaker) usage.speaker = patch.speaker
          else delete usage.speaker
        }
        if (patch?.action !== undefined) {
          if (patch.action) {
            if (!resolveAudioAction(project, patch.action))
              invalid('请选择当前动效对象可见范围内的动作帧。')
            usage.action = patch.action
          } else delete usage.action
        }
        if (patch && usage.action && usage.role !== 'soundEffect')
          invalid('与动作关联的声音须标为音效；修改用途时请先解除关联。')
        if (patch && Object.keys(usage).length) clip.audioUsage = usage
        else delete clip.audioUsage
      }
      if (command.speed !== undefined) clip.speed = command.speed
      if (command.fadeIn !== undefined) clip.fadeIn = command.fadeIn
      if (command.fadeOut !== undefined) clip.fadeOut = command.fadeOut
      if (command.gainKeyframes === null) delete clip.gainKeyframes
      else if (command.gainKeyframes) clip.gainKeyframes = command.gainKeyframes
      if (command.ducking === null) delete clip.ducking
      else if (command.ducking) clip.ducking = command.ducking
      if (command.volume !== undefined) clip.volume = command.volume
      if (command.muted !== undefined) clip.muted = command.muted
      if (command.transform !== undefined)
        Object.assign(clip.transform, command.transform)
      return { project, selectedClipId: clip.id }
    }
  }
}

function editMotionScene(
  project: VideoProject,
  command: Extract<VideoProjectCommand, { sceneId: string }>,
  createId: IdFactory,
): VideoProjectCommandResult {
  const scenes = project.motionScenes ?? []
  const index = scenes.findIndex((scene) => scene.id === command.sceneId)
  const scene = scenes[index]
  if (!scene) invalid('找不到这个动效场景。')
  if (
    'expectedVersion' in command &&
    command.expectedVersion !== undefined &&
    command.expectedVersion !== scene.version
  )
    invalid('动效版本已变化，请重新选择场景。')
  const clip =
    scene.anchor && project.clips.find((c) => c.id === scene.anchor!.clipId)
  switch (command.type) {
    case 'setMotionAnchor': {
      if (command.anchor) {
        const target = project.clips[clipIndex(project, command.anchor.clipId)]!
        if (!clipContainsAnchor(target, command.anchor.sourceTime))
          invalid('动效锚点必须位于片段源时间范围内。')
        scene.startFrame = Math.round(
          (target.timelineStart +
            (command.anchor.sourceTime - target.sourceIn) / target.speed) *
            MOTION_FPS,
        )
        scene.anchor = command.anchor
      } else delete scene.anchor
      break
    }
    case 'setMotionPart':
      setVisualPart(project, scene, command)
      break
    case 'deleteMotionObject': {
      const index = scene.objects.findIndex(
        (object) => object.id === command.objectId,
      )
      if (index < 0) invalid('找不到这个动效对象。')
      if (scene.objects.length === 1)
        invalid('这是最后一个对象，请明确选择删除整幕。')
      scene.objects.splice(index, 1)
      scene.version++
      return { project, selectedMotionSceneId: null }
    }
    case 'deleteMotionScene':
      scenes.splice(index, 1)
      return { project, selectedMotionSceneId: null }
    case 'moveMotionScene':
      scene.startFrame = command.startFrame
      if (scene.anchor && clip)
        scene.anchor.offsetSource =
          anchorSourceAt(clip, scene.startFrame) - scene.anchor.sourceTime
      break
    case 'trimMotionScene': {
      const durationFrames = command.extendToProjectEnd
        ? motionDurationToProjectEnd(
            project,
            command.startFrame,
            command.durationFrames,
          )
        : command.durationFrames
      const next = sliceMotionScene(
        scene,
        command.startFrame,
        command.startFrame + durationFrames,
        clip,
      )
      if (next.sourceInFrame !== command.sourceInFrame && next.playback) {
        delete next.playback.phase
        next.playback.endFrame =
          command.sourceInFrame + durationFrames * (next.playback.rate ?? 1)
      }
      next.sourceInFrame = command.sourceInFrame
      scenes[index] = next
      break
    }
    case 'splitMotionScene': {
      const end = scene.startFrame + scene.durationFrames
      if (command.frame <= scene.startFrame || command.frame >= end)
        invalid('播放头必须位于动效场景内部。')
      const left = sliceMotionScene(
        scene,
        scene.startFrame,
        command.frame,
        clip,
      )
      const right = {
        ...sliceMotionScene(scene, command.frame, end, clip),
        id: createId(),
      }
      scenes.splice(index, 1, left, right)
      return { project, selectedMotionSceneId: right.id }
    }
    case 'updateMotionPip': {
      if (scene.mode !== 'stage_pip')
        invalid('只有「主动画 + 人像小窗」场景支持调整人像小窗配置。')
      scene.pip = command.pip
      scene.version++
      break
    }
  }
  return { project, selectedMotionSceneId: scene.id }
}

interface KeptMotionSlice {
  /** Scene still positioned on the original timeline for clip-lineage reconciliation. */
  scene: MotionScene
  startAfterCut: number
}

/** Remove frames covered by a global ripple; a two-sided cut requires two source phases. */
function rippleMotionSlices(
  scene: MotionScene,
  start: number,
  end: number,
  createId: IdFactory,
  clip?: VideoClip,
): KeptMotionSlice[] {
  const first = scene.startFrame
  const last = first + scene.durationFrames
  if (last <= start || end <= start) return [{ scene, startAfterCut: first }]
  if (first >= end) return [{ scene, startAfterCut: first - (end - start) }]
  const kept: KeptMotionSlice[] = []
  if (first < start)
    kept.push({
      scene: sliceMotionScene(scene, first, start, clip),
      startAfterCut: first,
    })
  if (last > end) {
    const right = sliceMotionScene(scene, end, last, clip)
    if (kept.length) right.id = createId()
    kept.push({ scene: right, startAfterCut: start })
  }
  return kept
}

function retimeMotionScenes(
  current: VideoProject,
  project: VideoProject,
  command: VideoProjectCommand,
  lineage: MotionLineage,
  createId: IdFactory,
  sceneLineage: CameraSceneLineage,
): void {
  if (
    !('clipId' in command) &&
    command.type !== 'rippleDeleteRange' &&
    command.type !== 'retimeNarrationSegment'
  )
    return
  const globalCut =
    command.type === 'rippleDeleteRange'
      ? {
          start: Math.ceil(command.start * MOTION_FPS - 1e-8),
          end: Math.ceil(command.end * MOTION_FPS - 1e-8),
        }
      : null
  const before = new Map(current.clips.map((clip) => [clip.id, clip]))
  const after = new Map(project.clips.map((clip) => [clip.id, clip]))
  project.motionScenes = project.motionScenes!.flatMap((scene) => {
    const anchor = scene.anchor
    const old = anchor && before.get(anchor.clipId)
    const next = anchor && after.get(anchor.clipId)
    const pieces: MotionClipFragment[] = anchor
      ? (lineage.get(anchor.clipId) ??
        (next ? [{ clip: next, oldSourceIn: next.sourceIn }] : []))
      : []
    const changed =
      !!old &&
      (lineage.has(old.id) ||
        !next ||
        next.timelineStart !== old.timelineStart ||
        next.speed !== old.speed ||
        next.sourceIn !== old.sourceIn ||
        next.sourceOut !== old.sourceOut)
    const relink = (piece: MotionScene) =>
      old && changed ? reconcileMotionAnchor(piece, old, pieces) : piece
    if (!globalCut) return [relink(scene)]
    // Retain the authored scene for repair when the underlying source anchor itself was removed.
    const bound = relink(scene)
    if (bound.anchor?.status === 'lost') {
      bound.startFrame =
        Math.min(scene.startFrame, globalCut.start) +
        Math.max(0, scene.startFrame - globalCut.end)
      return [bound]
    }
    const piecesAfterCut = rippleMotionSlices(
      scene,
      globalCut.start,
      globalCut.end,
      createId,
      old,
    ).map(({ scene: kept, startAfterCut }) => {
      const result = relink(kept)
      result.startFrame = startAfterCut
      if (result.anchor && !result.anchor.status) {
        const target = after.get(result.anchor.clipId)!
        const offset =
          anchorSourceAt(target, startAfterCut) - result.anchor.sourceTime
        if (
          Math.abs(offset) > EPSILON ||
          result.anchor.offsetSource !== undefined
        )
          result.anchor.offsetSource = offset
      }
      return result
    })
    if (current.cameraClips?.length)
      sceneLineage.set(
        scene.id,
        piecesAfterCut.map((part) => retainedSceneSpan(scene, part)),
      )
    return piecesAfterCut
  })
}
