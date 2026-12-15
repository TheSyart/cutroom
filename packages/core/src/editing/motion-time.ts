import { MOTION_FPS } from './motion-constants'
import type { MotionObject, MotionScene } from './motion-schema'
import type { VideoClip } from './types'

const EPS = 1e-8
export function localMotionPosition(
  scene: MotionScene,
  projectFrame: number,
): number {
  return (
    scene.sourceInFrame +
    (scene.playback?.phase ?? 0) +
    (projectFrame - scene.startFrame) * (scene.playback?.rate ?? 1)
  )
}

/** Local source frame sampled by the painter, including trimmed and retimed scenes. */
export function sampledMotionFrame(
  scene: MotionScene,
  projectFrame: number,
): number {
  return Math.floor(localMotionPosition(scene, projectFrame) + EPS)
}

/** Half-open project interval. Playback, scrubbing and export sample the same local frame. */
export function motionFrameAt(
  scene: MotionScene,
  projectTimeSeconds: number,
): number | null {
  if (
    !Number.isFinite(projectTimeSeconds) ||
    projectTimeSeconds < 0 ||
    scene.anchor?.status === 'lost'
  )
    return null
  const position = projectTimeSeconds * MOTION_FPS
  const integerFrame = Math.floor(position + EPS)
  const frame =
    scene.sampling === 'project' && Math.abs(position - integerFrame) > EPS
      ? position
      : integerFrame
  if (
    frame < scene.startFrame ||
    frame >= scene.startFrame + scene.durationFrames
  )
    return null
  if (scene.sampling !== 'project') return sampledMotionFrame(scene, frame)
  // Preserve the continuous clock through trims and retimes. A final partial
  // author frame holds the endpoint instead of running beyond the source.
  return Math.min(localMotionPosition(scene, frame), localEnd(scene) - EPS)
}

/** Project frame at which the playhead first reaches a marker, including skipped frames at high speeds. */
export function motionTimelineFrame(
  scene: MotionScene,
  localFrame: number,
): number | null {
  const start = scene.sourceInFrame + (scene.playback?.phase ?? 0)
  if (
    !Number.isFinite(localFrame) ||
    scene.anchor?.status === 'lost' ||
    localFrame < Math.floor(start + EPS)
  )
    return null
  const offset = Math.max(
    0,
    Math.ceil((localFrame - start) / (scene.playback?.rate ?? 1) - EPS),
  )
  return offset < scene.durationFrames ? scene.startFrame + offset : null
}

/** The object's range on the project clock, using the painter's declared transitions. */
export function motionObjectTimelineRange(
  scene: MotionScene,
  object: MotionObject,
) {
  const first = scene.startFrame
  const last = first + scene.durationFrames
  const localStart = localMotionPosition(scene, first)
  const rate = scene.playback?.rate ?? 1
  function projectFrame(seconds: number) {
    // The painter samples whole local frames, including when the scene is sped up.
    const localFrame = Math.ceil(seconds * MOTION_FPS - EPS)
    const offset = Math.ceil((localFrame - localStart) / rate - EPS)
    return first + Math.min(scene.durationFrames, Math.max(0, offset))
  }
  function cueTime(at: number | string) {
    if (typeof at === 'number') return at
    return (
      object.cues?.find((cue) => cue.key === at)?.localTime ??
      scene.cues?.find((cue) => cue.key === at)?.localTime ??
      0
    )
  }
  const entry = object.enter ? cueTime(object.enter.at) : null
  const start = entry === null ? first : projectFrame(entry)
  const end = object.exit
    ? projectFrame(cueTime(object.exit.at) + (object.exit.duration ?? 0.28))
    : last
  return {
    start,
    end,
    enterEnd:
      entry === null
        ? start
        : Math.min(end, projectFrame(entry + (object.enter?.duration ?? 0.42))),
  }
}

export function anchorSourceAt(clip: VideoClip, frame: number): number {
  return clip.sourceIn + (frame / MOTION_FPS - clip.timelineStart) * clip.speed
}

export function clipContainsAnchor(clip: VideoClip, source: number): boolean {
  return source >= clip.sourceIn - EPS && source < clip.sourceOut - EPS
}

/** A kept piece may reset its source clock to zero (image holds). */
export interface MotionClipFragment {
  clip: VideoClip
  oldSourceIn: number
}
export type MotionLineage = Map<string, MotionClipFragment[]>

/** An author may resize a scene while reusing its playback clock. Keep the subframe tail only for its matching interval. */
export function localEnd(scene: MotionScene): number {
  const start = localMotionPosition(scene, scene.startFrame)
  const rate = scene.playback?.rate ?? 1
  const saved = scene.playback?.endFrame
  if (
    saved !== undefined &&
    Math.ceil((saved - start) / rate - EPS) === scene.durationFrames
  )
    return saved
  return start + scene.durationFrames * rate
}

/** Keep the anchor on the same clip instance, or on a known descendant of that instance. */
export function reconcileMotionAnchor(
  scene: MotionScene,
  oldClip: VideoClip,
  pieces: MotionClipFragment[],
): MotionScene {
  const anchor = scene.anchor!
  if (anchor.status === 'lost') return scene
  const fragment = pieces.find(
    ({ clip, oldSourceIn }) =>
      anchor.sourceTime >= oldSourceIn - EPS &&
      anchor.sourceTime < oldSourceIn + clip.sourceOut - clip.sourceIn - EPS,
  )
  if (!fragment) return { ...scene, anchor: { ...anchor, status: 'lost' } }
  const next = fragment.clip
  const sourceTime = Math.max(
    next.sourceIn,
    next.sourceIn + (anchor.sourceTime - fragment.oldSourceIn),
  )
  const offset =
    anchor.offsetSource ??
    anchorSourceAt(oldClip, scene.startFrame) - anchor.sourceTime
  const previousRate = scene.playback?.rate ?? 1
  const rate = (previousRate * next.speed) / oldClip.speed
  const localStart = scene.sourceInFrame + (scene.playback?.phase ?? 0)
  const endFrame = localEnd(scene)
  const startFrame = Math.max(
    0,
    Math.round(
      (next.timelineStart +
        (sourceTime + offset - next.sourceIn) / next.speed) *
        MOTION_FPS,
    ),
  )
  const durationFrames = Math.max(
    1,
    Math.ceil((endFrame - localStart) / rate - EPS),
  )
  return {
    ...scene,
    startFrame,
    durationFrames,
    ...(rate !== previousRate
      ? { playback: { ...scene.playback, rate, endFrame } }
      : {}),
    anchor: {
      ...anchor,
      clipId: next.id,
      sourceTime,
      ...(Math.abs(offset) > EPS ? { offsetSource: offset } : {}),
    },
  }
}

/** Set the in-point of a retained interval, preserving its exact source phase. */
export function sliceMotionScene(
  scene: MotionScene,
  start: number,
  end: number,
  clip?: VideoClip,
): MotionScene {
  const position = localMotionPosition(scene, start)
  const sourceInFrame = Math.floor(position + EPS)
  const next = {
    ...scene,
    startFrame: start,
    durationFrames: end - start,
    sourceInFrame,
  }
  if (scene.playback) {
    next.playback = {
      ...scene.playback,
      phase: Math.max(0, position - sourceInFrame),
      endFrame:
        end === scene.startFrame + scene.durationFrames
          ? localEnd(scene)
          : localMotionPosition(scene, end),
    }
  }
  if (
    scene.anchor &&
    clip &&
    start !== scene.startFrame &&
    !scene.anchor.status
  ) {
    next.anchor = { ...scene.anchor }
    const source = anchorSourceAt(clip, start)
    if (clipContainsAnchor(clip, source)) {
      next.anchor.sourceTime = Math.max(clip.sourceIn, source)
      delete next.anchor.offsetSource
    } else next.anchor.offsetSource = source - next.anchor.sourceTime
  }
  return next
}
