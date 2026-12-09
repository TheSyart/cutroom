import { referenceReadback } from './reference-plan'
import { evaluateCameraClip, listCameraClips } from './camera'
import {
  cameraTime as frameTime,
  clipWindowFrame,
  fittedPictureRect,
  presenterCameraFrame,
} from './camera-render'
import { resolveCanvasSize } from './canvas-size'
import { resolveCaptionStyle } from './caption-layout'
import { z } from 'zod'
import { duckingRanges } from './audio-gain'
import { ToolError } from '../harness/tools/definition'
import { MOTION_FPS } from './motion'
import { timelineClipsAt, timelineLayout } from './timeline'
import type { VideoProject } from './types'

const id = z.string().trim().min(1).max(128)
const timelineSecond = z.number().finite().nonnegative()
const offset = z.number().int().min(0).max(5000)
const DEFAULT_LIMIT = 100

export const timelineQueryFields = {
  timelineStart: timelineSecond.optional(),
  timelineEnd: timelineSecond.optional(),
  trackIds: z.array(id).min(1).max(8).optional(),
  sourceAssetIds: z.array(id).min(1).max(2000).optional(),
  clipIds: z.array(id).min(1).max(5000).optional(),
  clipOffset: offset.optional(),
  clipLimit: z.number().int().min(1).max(200).optional(),
  subtitleOffset: offset.optional(),
  annotationOffset: offset.optional(),
  motionOffset: offset.optional(),
  cameraOffset: offset.optional(),
  cameraTime: timelineSecond
    .optional()
    .describe(
      'Project seconds at which to sample the active camera state and resolved window in canvas pixels.',
    ),
  cameraIds: z.array(id).min(1).max(5000).optional(),
  detail: z
    .enum(['full', 'compact'])
    .optional()
    .describe(
      'Set "compact" on large projects to return lightweight motion scene summaries without designBrief/style metadata.',
    ),
}

type TimelineQuery = z.infer<z.ZodObject<typeof timelineQueryFields>>

function page<T>(items: readonly T[], offset: number, limit: number) {
  const entries = items.slice(offset, offset + limit)
  const nextOffset = offset + entries.length
  return { entries, nextOffset: nextOffset < items.length ? nextOffset : null }
}

function sampleCamera(
  project: VideoProject,
  camera: ReturnType<typeof listCameraClips>[number],
  seconds: number,
) {
  const time = frameTime(seconds)
  const state = camera.targetMissing ? null : evaluateCameraClip(camera, time)
  if (!state) return { time, state: null }
  const canvas = resolveCanvasSize(project.canvas)
  const target = camera.target
  const pictureOf = (clip: VideoProject['clips'][number]) =>
    fittedPictureRect(
      canvas,
      project.assets.find((a) => a.id === clip.assetId) ?? {},
      project.canvas.fit,
      clip.transform,
    )
  if (target.kind === 'clip' && (camera.from.window || camera.to.window)) {
    const clip = project.clips.find((c) => c.id === target.clipId)!
    const frame = clipWindowFrame(camera, time, canvas, pictureOf(clip))
    return {
      time,
      state: frame.state,
      windowPixels: frame.rect,
      pictureCropPixels: frame.crop,
    }
  }
  if (target.kind === 'presenter') {
    const scene = project.motionScenes!.find((s) => s.id === target.sceneId)!
    const topPicture = timelineClipsAt(project, time)
      .filter((hit) => hit.track.kind === 'video')
      .at(-1)
    const picture = topPicture
      ? pictureOf(topPicture.clip)
      : { x: 0, y: 0, width: canvas.width, height: canvas.height }
    const frame = presenterCameraFrame(scene, [camera], time, canvas, picture)
    return frame
      ? {
          time,
          state: frame.state,
          windowPixels: frame.rect,
          pictureCropPixels: frame.crop,
        }
      : { time, state: null }
  }
  return { time, state }
}

/** Clip pages follow the editor's track order, then start time within each track. */
export function queryTimeline(
  project: VideoProject,
  query: TimelineQuery & { assetOffset?: number } = {},
) {
  const start = query.timelineStart ?? 0
  const end = query.timelineEnd ?? Infinity
  if (end <= start)
    throw new ToolError(
      '时间线结束时间必须大于开始时间。',
      'invalid_timeline_range',
    )

  const layout = timelineLayout(project)
  const overlaps = (range: { start: number; end: number }) =>
    range.start < end && range.end > start
  const trackIds = query.trackIds && new Set(query.trackIds)
  const sourceAssetIds = query.sourceAssetIds && new Set(query.sourceAssetIds)
  const clipIds = query.clipIds && new Set(query.clipIds)
  const matches = layout.clips
    .map((entry, index) => ({
      entry,
      index,
      clip: project.clips[entry.index]!,
    }))
    .filter(
      ({ entry, clip }) =>
        overlaps(entry) &&
        (!trackIds || trackIds.has(entry.trackId)) &&
        (!sourceAssetIds || sourceAssetIds.has(clip.assetId)) &&
        (!clipIds || clipIds.has(clip.id)),
    )

  const clipOffset = query.clipOffset ?? 0
  const clipLimit = query.clipLimit ?? DEFAULT_LIMIT
  const clipPage = page(matches, clipOffset, clipLimit)
  const trackNames = new Map(
    layout.tracks.map(({ track }) => [track.id, track.name]),
  )
  const assetNames = new Map(
    project.assets.map((asset) => [asset.id, asset.displayName]),
  )
  const audioCandidates = new Set(
    project.assets
      .filter((asset) => asset.kind !== 'image')
      .map((asset) => asset.id),
  )
  const clips = clipPage.entries.map(({ entry, index, clip }) => ({
    ...clip,
    index,
    trackName: trackNames.get(entry.trackId) ?? '轨道',
    assetName: assetNames.get(clip.assetId) ?? '素材',
    duration: entry.duration,
    timelineEnd: entry.end,
    timelineRange: { start: entry.start, end: entry.end },
    sourceRange: { start: clip.sourceIn, end: clip.sourceOut },
    ...(clip.ducking
      ? {
          duckingTriggerRanges: duckingRanges(project, clip, (assetId) =>
            audioCandidates.has(assetId),
          ),
        }
      : {}),
  }))

  const subtitleMatches = layout.subtitles.filter(overlaps)
  const subtitleOffset = query.subtitleOffset ?? 0
  const subtitlePage = page(subtitleMatches, subtitleOffset, DEFAULT_LIMIT)
  const annotations = project.annotations ?? []
  const annotationMatches = annotations
    .filter(overlaps)
    .sort((a, b) => a.start - b.start)
  const annotationOffset = query.annotationOffset ?? 0
  const annotationPage = page(
    annotationMatches,
    annotationOffset,
    DEFAULT_LIMIT,
  )

  const cameras = listCameraClips(project)
  const cameraIds = query.cameraIds && new Set(query.cameraIds)
  const cameraMatches = cameras.filter(
    (c) => overlaps(c) && (!cameraIds || cameraIds.has(c.id)),
  )
  const cameraPage = page(cameraMatches, query.cameraOffset ?? 0, DEFAULT_LIMIT)

  const motion = (project.motionScenes ?? []).filter((scene) =>
    overlaps({
      start: scene.startFrame / MOTION_FPS,
      end: (scene.startFrame + scene.durationFrames) / MOTION_FPS,
    }),
  )
  const motionPage = page(motion, query.motionOffset ?? 0, DEFAULT_LIMIT)

  return {
    ...referenceReadback(project, query.assetOffset),
    tracks: layout.tracks.map(({ track, clips }) => ({
      ...track,
      clipCount: clips.length,
    })),
    ...(project.narrationBindings?.length
      ? {
          narrationBindings: project.narrationBindings.filter((binding) =>
            clips.some((clip) => clip.id === binding.clipId),
          ),
        }
      : {}),
    totalDuration: layout.totalDuration,
    clips,
    clipOffset,
    clipLimit,
    totalClips: layout.clips.length,
    matchedClips: matches.length,
    truncated: clipPage.nextOffset !== null,
    nextClipOffset: clipPage.nextOffset,
    subtitles: subtitlePage.entries.map((cue) => ({
      ...cue,
      effectiveStyle: resolveCaptionStyle(project.captionStyle, cue.style),
    })),
    totalSubtitles: layout.subtitles.length,
    matchedSubtitles: subtitleMatches.length,
    subtitleOffset,
    subtitlesTruncated: subtitlePage.nextOffset !== null,
    nextSubtitleOffset: subtitlePage.nextOffset,
    cameraClips: cameraPage.entries.map((clip) => ({
      ...clip,
      hold: Math.max(0, clip.end - clip.start - clip.enter - clip.exit),
      ...(query.cameraTime !== undefined || cameraIds
        ? {
            frame: sampleCamera(
              project,
              clip,
              query.cameraTime ??
                Math.ceil(clip.start * MOTION_FPS - 1e-8) / MOTION_FPS,
            ),
          }
        : {}),
    })),
    totalCameraClips: cameras.length,
    matchedCameraClips: cameraMatches.length,
    nextCameraOffset: cameraPage.nextOffset,
    motionScenes: motionPage.entries.map(({ objects, ...scene }) =>
      query.detail === 'compact'
        ? {
            id: scene.id,
            name: scene.name,
            mode: scene.mode,
            startFrame: scene.startFrame,
            durationFrames: scene.durationFrames,
            version: scene.version,
            objectCount: objects.length,
            objectIds: objects.map((object) => object.id),
          }
        : {
            ...scene,
            objectCount: objects.length,
            objectIds: objects.map((object) => object.id),
          },
    ),
    totalMotionScenes: project.motionScenes?.length ?? 0,
    nextMotionOffset: motionPage.nextOffset,
    annotations: annotationPage.entries,
    totalAnnotations: annotations.length,
    matchedAnnotations: annotationMatches.length,
    annotationOffset,
    annotationsTruncated: annotationPage.nextOffset !== null,
    nextAnnotationOffset: annotationPage.nextOffset,
  }
}
