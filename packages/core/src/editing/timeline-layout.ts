import { EmperorError } from '../errors'
import { coversOutputFrame } from './timebase'
import { MOTION_FPS } from './motion-constants'
import type {
  SubtitleCue,
  VideoAsset,
  VideoClip,
  VideoProject,
  VideoTrack,
} from './types'

export const MIN_CLIP_SECONDS = 0.1
export function minSplitTimelineOffset(speed: number): number {
  return MIN_CLIP_SECONDS / speed
}

const EPSILON = 1e-6

export function clipTimelineDuration(clip: VideoClip): number {
  return (clip.sourceOut - clip.sourceIn) / clip.speed
}

/** Legacy timelines remain readable and can be repaired one clip at a time. */
export function assertVideoFrameDurations(
  project: VideoProject,
  fps: number,
  previous?: VideoProject,
): void {
  const videos = new Set(
    project.assets
      .filter((asset) => asset.kind === 'video')
      .map((asset) => asset.id),
  )
  const originals = new Map(previous?.clips.map((clip) => [clip.id, clip]))
  for (const clip of project.clips) {
    if (
      !videos.has(clip.assetId) ||
      coversOutputFrame(clipTimelineDuration(clip), fps)
    )
      continue
    const original = originals.get(clip.id)
    if (
      original &&
      original.assetId === clip.assetId &&
      original.sourceIn === clip.sourceIn &&
      original.sourceOut === clip.sourceOut &&
      original.speed === clip.speed
    )
      continue
    throw new EmperorError(
      `片段「${clip.id}」在 ${fps} fps 下不足一帧。请延长源区间、降低速度或选择更高的输出帧率。`,
      'invalid_edit',
    )
  }
}

export function trackHasRoom(
  clips: VideoClip[],
  trackId: string,
  start: number,
  duration: number,
  ignoreClipId?: string,
): boolean {
  return !clips.some(
    (clip) =>
      clip.trackId === trackId &&
      clip.id !== ignoreClipId &&
      start < clip.timelineStart + clipTimelineDuration(clip) - EPSILON &&
      start + duration > clip.timelineStart + EPSILON,
  )
}

/** Resolves the same target for a drag preview and the atomic addClip command. */
export function planAssetPlacement(
  project: Pick<VideoProject, 'clips' | 'tracks'>,
  asset: VideoAsset,
  options: {
    timelineStart?: number
    trackId?: string
    duration?: number
    sourceIn?: number
    sourceOut?: number
  },
) {
  const { timelineStart: start, trackId } = options
  if (
    start === undefined ||
    !Number.isFinite(start) ||
    start < 0 ||
    start > 86400
  )
    throw new EmperorError('请指定有效的时间线起点。', 'invalid_edit')
  const length =
    asset.kind === 'image' ? (options.duration ?? 3) : asset.duration
  if (length === null)
    throw new EmperorError('请先读取媒体时长，再添加到时间线。', 'invalid_edit')
  const duration = (options.sourceOut ?? length) - (options.sourceIn ?? 0)
  if (duration < MIN_CLIP_SECONDS - EPSILON)
    throw new EmperorError('片段时长小于 0.1 秒。', 'invalid_edit')
  const kind = asset.kind === 'audio' ? 'audio' : 'video'
  const hit = project.tracks.find((track) => track.id === trackId)
  if (trackId && !hit)
    throw new EmperorError('找不到这条轨道。', 'invalid_edit')
  const tracks = project.tracks
    .filter((track) => track.kind === kind)
    .sort((a, b) => a.index - b.index)
  const candidates =
    kind === 'audio' && hit?.kind === 'audio'
      ? [hit, ...tracks.filter((track) => track.id !== hit.id)]
      : kind === 'video' && hit
        ? tracks.filter((track) =>
            hit.kind === 'video' ? track.index >= hit.index : track.index > 0,
          )
        : tracks
  const track = candidates.find((row) =>
    trackHasRoom(project.clips, row.id, start, duration),
  )
  if (!track && project.tracks.length >= 8)
    throw new EmperorError(
      '已达 8 条媒体轨上限，请选择其他时间位置。',
      'invalid_edit',
    )
  const name =
    track?.name ??
    (kind === 'audio' && !tracks.length
      ? '音频'
      : kind === 'audio'
        ? `音频 ${tracks.length + 1}`
        : `叠加 ${tracks.length}`)
  return { trackId: track?.id, name, kind, start, duration } as const
}

export interface TimelineClipLayout {
  clipId: string
  /** Index in the project's flat clips array. */
  index: number
  trackId: string
  start: number
  end: number
  duration: number
}

export interface TimelineTrackLayout {
  track: VideoTrack
  clips: TimelineClipLayout[]
}

export interface TimelineLayout {
  tracks: TimelineTrackLayout[]
  /** All clips, ordered bottom track first and by start time. */
  clips: TimelineClipLayout[]
  subtitles: SubtitleCue[]
  totalDuration: number
}

function sortedTracks(tracks: VideoTrack[]): VideoTrack[] {
  return [...tracks].sort((a, b) => a.index - b.index)
}

/** Duration of authored program content, independent of all camera effects. */
export function programDuration(
  project: Pick<
    VideoProject,
    'clips' | 'subtitles' | 'annotations' | 'motionScenes'
  >,
): number {
  let end = 0
  for (const clip of project.clips)
    end = Math.max(end, clip.timelineStart + clipTimelineDuration(clip))
  for (const annotation of project.annotations ?? [])
    if (annotation.kind !== 'zoom') end = Math.max(end, annotation.end)
  for (const scene of project.motionScenes ?? [])
    if (scene.anchor?.status !== 'lost')
      end = Math.max(
        end,
        (scene.startFrame + scene.durationFrames) / MOTION_FPS,
      )
  for (const cue of project.subtitles) end = Math.max(end, cue.end)
  return end
}

export function timelineLayout(
  project: Pick<
    VideoProject,
    | 'tracks'
    | 'clips'
    | 'subtitles'
    | 'annotations'
    | 'motionScenes'
    | 'cameraClips'
  >,
): TimelineLayout {
  const tracks = sortedTracks(project.tracks)
  const layouts = new Map<string, TimelineClipLayout[]>()
  for (const track of tracks) layouts.set(track.id, [])
  project.clips.forEach((clip, index) => {
    const duration = clipTimelineDuration(clip)
    const layout: TimelineClipLayout = {
      clipId: clip.id,
      index,
      trackId: clip.trackId,
      start: clip.timelineStart,
      end: clip.timelineStart + duration,
      duration,
    }
    layouts.get(clip.trackId)?.push(layout)
  })
  const trackLayouts = tracks.map((track) => ({
    track,
    clips: (layouts.get(track.id) ?? []).sort((a, b) => a.start - b.start),
  }))
  const clips = trackLayouts.flatMap((item) => item.clips)
  const subtitles = [...project.subtitles].sort((a, b) => a.start - b.start)
  let totalDuration = programDuration(project)
  // Historical zoom annotations counted toward duration. Reading an old file preserves that timeline.
  for (const a of project.annotations ?? [])
    if (a.kind === 'zoom') totalDuration = Math.max(totalDuration, a.end)
  return { tracks: trackLayouts, clips, subtitles, totalDuration }
}

/** A project frame is covered when its timestamp is strictly before the timeline end. */
export function motionDurationToProjectEnd(
  project: VideoProject,
  startFrame: number,
  durationFrames: number,
): number {
  const frames = timelineLayout(project).totalDuration * MOTION_FPS
  // Ignore floating-point noise from summing source ranges that end on a frame.
  const endExclusive = Math.ceil(frames - 1e-8)
  return Math.max(durationFrames, endExclusive - startFrame)
}

export function findClipLayout(
  project: Pick<
    VideoProject,
    | 'tracks'
    | 'clips'
    | 'subtitles'
    | 'annotations'
    | 'motionScenes'
    | 'cameraClips'
  >,
  clipId: string,
): TimelineClipLayout | null {
  return (
    timelineLayout(project).clips.find((item) => item.clipId === clipId) ?? null
  )
}

export interface TimelineClipHit {
  clip: VideoClip
  /** Index in the project's flat clips array. */
  index: number
  track: VideoTrack
  start: number
  end: number
  localTime: number
}

/** Every clip covering `time`, bottom track first (higher tracks paint later). */
export function timelineClipsAt(
  project: Pick<
    VideoProject,
    | 'tracks'
    | 'clips'
    | 'subtitles'
    | 'annotations'
    | 'motionScenes'
    | 'cameraClips'
  >,
  time: number,
): TimelineClipHit[] {
  const layout = timelineLayout(project)
  const hits: TimelineClipHit[] = []
  for (const item of layout.tracks) {
    for (const entry of item.clips) {
      if (time + EPSILON < entry.start || time >= entry.end - EPSILON) continue
      const index = project.clips.findIndex((clip) => clip.id === entry.clipId)
      if (index < 0) continue
      hits.push({
        clip: project.clips[index]!,
        index,
        track: item.track,
        start: entry.start,
        end: entry.end,
        localTime: Math.max(0, Math.min(entry.duration, time - entry.start)),
      })
    }
  }
  return hits
}

/** The top-most clip at `time`, or a specific clip when `clipId` is given. */
export function timelineClipAt(
  project: Pick<
    VideoProject,
    | 'tracks'
    | 'clips'
    | 'subtitles'
    | 'annotations'
    | 'motionScenes'
    | 'cameraClips'
  >,
  time: number,
  clipId?: string,
): TimelineClipHit | null {
  if (clipId !== undefined) {
    const layout = timelineLayout(project)
    const entry = layout.clips.find((item) => item.clipId === clipId)
    if (!entry) return null
    const index = project.clips.findIndex((clip) => clip.id === clipId)
    const track = project.tracks.find((item) => item.id === entry.trackId)
    if (index < 0 || !track) return null
    return {
      clip: project.clips[index]!,
      index,
      track,
      start: entry.start,
      end: entry.end,
      localTime: Math.max(0, Math.min(entry.duration, time - entry.start)),
    }
  }
  const hits = timelineClipsAt(project, time)
  return (
    hits.filter((hit) => hit.track.kind === 'video').at(-1) ??
    hits.at(-1) ??
    null
  )
}

export function subtitleCueAt(
  project: Pick<VideoProject, 'subtitles'>,
  time: number,
): SubtitleCue | null {
  const cue = project.subtitles.find(
    (item) => time + EPSILON >= item.start && time < item.end - EPSILON,
  )
  return cue ?? null
}
