import { continuousCamera } from './camera-path'
import type { Annotation, VideoProject } from './types'
import type {
  CameraClip,
  CameraState,
  CameraTarget,
  CameraWindow,
} from './camera-schema'
export type {
  CameraClip,
  CameraState,
  CameraTarget,
  CameraWindow,
} from './camera-schema'

export const CAMERA_IDENTITY: CameraState = {
  zoom: 1,
  focusX: 0.5,
  focusY: 0.5,
  tiltX: 0,
  tiltY: 0,
  rotation: 0,
}
const FULL_WINDOW: CameraWindow = { x: 0, y: 0, width: 1, height: 1 }
const UNCROPPED = { left: 0, right: 0, top: 0, bottom: 0 }

/** A target remains centered unless that would expose space outside the canvas. */
export function zoomViewport(target: {
  x: number
  y: number
  width: number
  height: number
}) {
  const size = Math.max(target.width, target.height)
  return {
    size,
    x: Math.min(1 - size, Math.max(0, target.x + (target.width - size) / 2)),
    y: Math.min(1 - size, Math.max(0, target.y + (target.height - size) / 2)),
  }
}

export function cameraFromLegacyZoom(annotation: Annotation): CameraClip {
  const v = zoomViewport(annotation)
  const state = {
    ...CAMERA_IDENTITY,
    zoom: 1 / v.size,
    focusX: v.x + v.size / 2,
    focusY: v.y + v.size / 2,
  }
  return {
    id: annotation.id,
    target: { kind: 'main' },
    start: annotation.start,
    end: annotation.end,
    from: state,
    to: { ...state },
    enter: 0,
    exit: 0,
    easing: 'linear',
  }
}

type TargetProject = Pick<VideoProject, 'clips' | 'tracks' | 'motionScenes'>

export function cameraTargetMissing(
  project: TargetProject,
  target: CameraTarget,
): boolean {
  if (target.kind === 'main') return false
  if (target.kind === 'presenter')
    return !project.motionScenes?.some(
      (s) =>
        s.id === target.sceneId &&
        s.mode === 'stage_pip' &&
        s.pip &&
        s.anchor?.status !== 'lost',
    )
  const clip = project.clips.find((c) => c.id === target.clipId)
  return (
    !clip ||
    !project.tracks.some(
      (track) => track.id === clip.trackId && track.kind === 'video',
    )
  )
}

export function sameCameraTarget(a: CameraTarget, b: CameraTarget): boolean {
  if (a.kind === 'main') return b.kind === 'main'
  if (a.kind === 'clip') return b.kind === 'clip' && a.clipId === b.clipId
  return b.kind === 'presenter' && a.sceneId === b.sceneId
}

export function listCameraClips(
  project: TargetProject & Pick<VideoProject, 'cameraClips' | 'annotations'>,
) {
  return [
    ...(project.cameraClips ?? []).map((c) => ({
      ...c,
      legacy: false,
      targetMissing: cameraTargetMissing(project, c.target),
    })),
    ...(project.annotations ?? [])
      .filter((a) => a.kind === 'zoom')
      .map((a) => ({
        ...cameraFromLegacyZoom(a),
        legacy: true,
        targetMissing: false,
      })),
  ].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  )
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k
const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))

export function cameraPhase(
  clip: CameraClip,
): NonNullable<CameraClip['phase']> {
  const duration = clip.end - clip.start
  return (
    clip.phase ?? {
      start: 0,
      end: 1,
      enter: clip.enter / duration,
      exit: clip.exit / duration,
    }
  )
}

/** Absolute project seconds; enter travels from → to, hold stays at to, exit returns to from. */
export function evaluateCameraClip(
  clip: CameraClip,
  time: number,
  baseWindow?: CameraWindow,
): CameraState | null {
  if (!(time >= clip.start && time < clip.end)) return null
  const phase = cameraPhase(clip)
  const p = mix(
    phase.start,
    phase.end,
    (time - clip.start) / (clip.end - clip.start),
  )
  if (clip.via?.some((point) => point.passage))
    return continuousCamera(clip, p, baseWindow ?? FULL_WINDOW)
  let from = clip.from,
    to = clip.to,
    easing = clip.easing
  let t = clamp(
    Math.min(
      phase.enter > 0 ? p / phase.enter : 1,
      phase.exit > 0 ? (1 - p) / phase.exit : 1,
    ),
    0,
    1,
  )
  if (clip.via?.length) {
    let left = 0,
      right = 1
    for (const point of clip.via) {
      if (p < point.at) {
        right = point.at
        to = point.state
        easing = point.easing ?? clip.easing
        break
      }
      left = point.at
      from = point.state
    }
    t = clamp((p - left) / (right - left), 0, 1)
  }
  const k =
    easing === 'ease-in'
      ? t ** 3
      : easing === 'ease-out'
        ? 1 - (1 - t) ** 3
        : easing === 'ease-in-out'
          ? t * t * (3 - 2 * t)
          : t
  const state: CameraState = {
    zoom: mix(from.zoom, to.zoom, k),
    focusX: mix(from.focusX, to.focusX, k),
    focusY: mix(from.focusY, to.focusY, k),
    tiltX: mix(from.tiltX, to.tiltX, k),
    tiltY: mix(from.tiltY, to.tiltY, k),
    rotation: mix(from.rotation, to.rotation, k),
    perspective: mix(from.perspective ?? 2, to.perspective ?? 2, k),
  }
  if (from.window || to.window) {
    const a = from.window ?? baseWindow ?? FULL_WINDOW
    const b = to.window ?? baseWindow ?? FULL_WINDOW
    state.window = {
      x: mix(a.x, b.x, k),
      y: mix(a.y, b.y, k),
      width: mix(a.width, b.width, k),
      height: mix(a.height, b.height, k),
    }
  }
  if (from.crop || to.crop) {
    const a = from.crop ?? UNCROPPED
    const b = to.crop ?? UNCROPPED
    state.crop = {
      left: mix(a.left, b.left, k),
      right: mix(a.right, b.right, k),
      top: mix(a.top, b.top, k),
      bottom: mix(a.bottom, b.bottom, k),
    }
  }
  return state
}

/** Pixel-space planar homography in CSS matrix3d column order. Rotate around the framed focus. */
export function cameraMatrix3d(
  state: CameraState,
  width: number,
  height: number,
): number[] {
  const { left, right, top, bottom } = state.crop ?? UNCROPPED
  const usableWidth = 1 - left - right
  const usableHeight = 1 - top - bottom
  const scale = state.zoom / Math.min(usableWidth, usableHeight)
  const half = 0.5 / scale
  const fx =
    width *
    clamp(left + state.focusX * usableWidth, left + half, 1 - right - half)
  const fy =
    height *
    clamp(top + state.focusY * usableHeight, top + half, 1 - bottom - half)
  const rad = Math.PI / 180
  const cx = Math.cos(state.tiltX * rad),
    sx = Math.sin(state.tiltX * rad)
  const cy = Math.cos(state.tiltY * rad),
    sy = Math.sin(state.tiltY * rad)
  const cz = Math.cos(state.rotation * rad),
    sz = Math.sin(state.rotation * rad)
  const distance = (state.perspective ?? 2) * Math.max(width, height)
  // Rotate around local X, then Y, then Z. Projection w = 1 - z/d is positive throughout
  // the original source plane for the legal tilt, distance and focus limits.
  const wx = sy / distance,
    wy = (-cy * sx) / distance,
    w0 = 1 - wx * fx - wy * fy
  const xx = cz * cy,
    xy = cz * sy * sx - sz * cx
  const yx = sz * cy,
    yy = sz * sy * sx + cz * cx
  return [
    xx * scale + (width / 2) * wx,
    yx * scale + (height / 2) * wx,
    0,
    wx,
    xy * scale + (width / 2) * wy,
    yy * scale + (height / 2) * wy,
    0,
    wy,
    0,
    0,
    1,
    0,
    (width / 2) * w0 - scale * (xx * fx + xy * fy),
    (height / 2) * w0 - scale * (yx * fx + yy * fy),
    0,
    w0,
  ]
}

/** Destination in local layer pixels of the four source corners, in FFmpeg TL, TR, BL, BR order. */
export function cameraQuad(state: CameraState, width: number, height: number) {
  const m = cameraMatrix3d(state, width, height)
  const point = (x: number, y: number) => {
    const w = x * m[3]! + y * m[7]! + m[15]!
    return {
      x: (x * m[0]! + y * m[4]! + m[12]!) / w,
      y: (x * m[1]! + y * m[5]! + m[13]!) / w,
    }
  }
  return [
    point(0, 0),
    point(width, 0),
    point(0, height),
    point(width, height),
  ] as const
}
