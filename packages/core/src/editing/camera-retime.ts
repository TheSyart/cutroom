import { programDuration } from './timeline-layout'
import { cameraPhase, type CameraClip, type CameraTarget } from './camera'
import type { MotionLineage, MotionScene } from './motion'
import { MOTION_AUTHOR_FPS as fps } from './timebase'
import type { VideoClip, VideoProject, VideoProjectCommand } from './types'

interface Span {
  start: number
  end: number
  /** Timeline start of this retained source interval after the operation. */
  nextStart: number
  scale: number
  target?: CameraTarget
}

export type CameraSceneLineage = Map<string, Span[]>

const eps = 1e-8
const clipLength = (clip: VideoClip) =>
  (clip.sourceOut - clip.sourceIn) / clip.speed

function projectOntoSpans(
  camera: CameraClip,
  spans: readonly Span[],
  createId: () => string,
): CameraClip[] {
  const result: CameraClip[] = []
  for (const span of spans) {
    const left = Math.max(span.start, camera.start)
    const right = Math.min(span.end, camera.end)
    if (right <= left + eps) continue
    const start = Math.max(0, span.nextStart + (left - span.start) * span.scale)
    const end = start + (right - left) * span.scale
    const next = {
      ...camera,
      target: span.target ?? camera.target,
      start,
      end,
      id: result.length ? createId() : camera.id,
      enter: camera.enter * span.scale,
      exit: camera.exit * span.scale,
    }
    if (left > camera.start + eps || right < camera.end - eps) {
      const phase = cameraPhase(camera)
      const rate = (phase.end - phase.start) / (camera.end - camera.start)
      const p = Math.max(
        phase.start,
        phase.start + (left - camera.start) * rate,
      )
      const q = Math.min(phase.end, phase.start + (right - camera.start) * rate)
      next.phase = { ...phase, start: p, end: q }
      const scale = (end - start) / (q - p)
      next.enter = Math.max(0, Math.min(q, phase.enter) - p) * scale
      next.exit = Math.max(0, q - Math.max(p, 1 - phase.exit)) * scale
    }
    result.push(next)
  }
  return result
}

export function trimMainCamerasToProgram(
  project: VideoProject,
  cameraId?: string,
) {
  if (!project.cameraClips?.some((c) => c.target.kind === 'main')) return
  const end = programDuration(project)
  project.cameraClips = project.cameraClips.flatMap((c) =>
    (cameraId !== undefined && cameraId !== c.id) ||
    c.target.kind !== 'main' ||
    c.end <= end
      ? [c]
      : projectOntoSpans(
          c,
          [{ start: 0, end, nextStart: 0, scale: 1 }],
          () => c.id,
        ),
  )
}

function clipSpans(
  old: VideoClip,
  parts: NonNullable<ReturnType<MotionLineage['get']>>,
): Span[] {
  return parts.map(({ clip, oldSourceIn }) => {
    const start = old.timelineStart + (oldSourceIn - old.sourceIn) / old.speed
    return {
      start,
      end: start + (clip.sourceOut - clip.sourceIn) / old.speed,
      nextStart: clip.timelineStart,
      scale: old.speed / clip.speed,
      target: { kind: 'clip', clipId: clip.id },
    }
  })
}

export function retainedSceneSpan(
  before: MotionScene,
  after: MotionScene,
): Span {
  const oldRate = before.playback?.rate ?? 1
  const newRate = after.playback?.rate ?? 1
  const start =
    (before.startFrame +
      (after.sourceInFrame +
        (after.playback?.phase ?? 0) -
        before.sourceInFrame -
        (before.playback?.phase ?? 0)) /
        oldRate) /
    fps
  return {
    start,
    end: start + (after.durationFrames * newRate) / oldRate / fps,
    nextStart: after.startFrame / fps,
    scale: oldRate / newRate,
    target: { kind: 'presenter', sceneId: after.id },
  }
}

/** Camera curves have their own timeline. A source-bound curve follows only descendants of its target. */
export function retimeCameraClips(
  before: VideoProject,
  after: VideoProject,
  command: VideoProjectCommand,
  clips: MotionLineage,
  scenes: CameraSceneLineage,
  createId: () => string,
  splitSceneId?: string | null,
) {
  if (!before.cameraClips?.length || command.type === 'cutSourceRanges') return
  if (!(
    'clipId' in command ||
    'sceneId' in command ||
    command.type === 'retimeNarrationSegment' ||
    command.type === 'rippleDeleteRange' ||
    command.type === 'upsertMotionScene'
  ))
    return
  const oldClips = new Map(before.clips.map((c) => [c.id, c]))
  const newClips = new Map(after.clips.map((c) => [c.id, c]))
  const oldScenes = new Map(before.motionScenes?.map((s) => [s.id, s]))
  const newScenes = new Map(after.motionScenes?.map((s) => [s.id, s]))
  let timeline: Span[] | undefined
  if (command.type === 'rippleDeleteRange') {
    timeline = [
      { start: 0, end: command.start, nextStart: 0, scale: 1 },
      { start: command.end, end: Infinity, nextStart: command.start, scale: 1 },
    ]
  }
  if (command.type === 'replaceClipRanges') {
    const old = oldClips.get(command.clipId)!
    if (before.tracks.some((t) => t.index === 0 && t.id === old.trackId)) {
      const kept = clipSpans(old, clips.get(old.id)!).map(
        ({ target: _target, ...span }) => span,
      )
      const last = kept.at(-1)!
      timeline = [
        { start: 0, end: old.timelineStart, nextStart: 0, scale: 1 },
        ...kept,
        {
          start: old.timelineStart + clipLength(old),
          end: Infinity,
          nextStart: last.nextStart + last.end - last.start,
          scale: 1,
        },
      ]
      // Adjacent contiguous ranges in a single command do not interrupt a main-camera move.
      timeline = timeline.reduce<Span[]>((result, span) => {
        const prev = result.at(-1)
        if (prev && Math.abs(prev.end - span.start) < eps) prev.end = span.end
        else result.push(span)
        return result
      }, [])
    }
  }
  if (command.type === 'splitMotionScene' && splitSceneId) {
    const old = oldScenes.get(command.sceneId)!
    scenes.set(old.id, [
      retainedSceneSpan(old, newScenes.get(old.id)!),
      retainedSceneSpan(old, newScenes.get(splitSceneId)!),
    ])
  }

  after.cameraClips = before.cameraClips.flatMap((camera) => {
    const target = camera.target
    if (target.kind === 'clip') {
      const old = oldClips.get(target.clipId)
      const clip = newClips.get(target.clipId)
      const descendants = clips.get(target.clipId)
      if (old && descendants)
        return projectOntoSpans(camera, clipSpans(old, descendants), createId)
      if (old && clip) {
        if (
          old.timelineStart === clip.timelineStart &&
          old.speed === clip.speed &&
          old.sourceIn === clip.sourceIn &&
          old.sourceOut === clip.sourceOut
        )
          return [camera]
        return projectOntoSpans(
          camera,
          clipSpans(old, [{ clip, oldSourceIn: clip.sourceIn }]),
          createId,
        )
      }
    }
    if (target.kind === 'presenter') {
      const old = oldScenes.get(target.sceneId)
      const scene = newScenes.get(target.sceneId)
      const known = scenes.get(target.sceneId)
      if (known) return projectOntoSpans(camera, known, createId)
      if (old && scene && scene.anchor?.status !== 'lost') {
        if (
          scene.startFrame === old.startFrame &&
          scene.durationFrames === old.durationFrames &&
          scene.sourceInFrame === old.sourceInFrame &&
          scene.playback?.rate === old.playback?.rate &&
          scene.playback?.phase === old.playback?.phase
        )
          return [camera]
        return projectOntoSpans(
          camera,
          [retainedSceneSpan(old, scene)],
          createId,
        )
      }
    }
    // Main-picture and unavailable bindings retain absolute time except for explicit timeline ripples.
    return timeline ? projectOntoSpans(camera, timeline, createId) : [camera]
  })
}
