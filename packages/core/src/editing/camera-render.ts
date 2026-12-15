import { CAMERA_IDENTITY, evaluateCameraClip, type CameraClip } from './camera'
import { motionFrameAt } from './motion-time'
import { resolveMotionPipFrame, resolvePipSourceCropBox } from './motion-pip'
import type {
  MotionScene,
  MotionPipCrop,
  MotionPipFocus,
} from './motion-schema'
import type { PixelRect } from './motion-pip'

export interface PictureSize {
  width: number
  height: number
}

export function cameraTime(seconds: number): number {
  // The caller already supplies the presentation timestamp. Cameras have
  // second-based keys and must never inherit the legacy animation cadence.
  return seconds
}

/** Visible fitted picture in project coordinates, before a clip or main camera. */
export function fittedPictureRect(
  canvas: PictureSize,
  asset: { width?: number | null; height?: number | null },
  fit: 'contain' | 'cover',
  transform: { scale: number; x: number; y: number },
): PixelRect {
  const { width: W, height: H } = canvas
  let width = Math.round((W * transform.scale) / 2) * 2
  let height = Math.round((H * transform.scale) / 2) * 2
  if (fit === 'contain' && asset.width && asset.height) {
    const aspect = asset.width / asset.height
    if (aspect > width / height)
      height = Math.max(2, Math.round(width / aspect / 2) * 2)
    else width = Math.max(2, Math.round((height * aspect) / 2) * 2)
  }
  const left = Math.round((W - width) / 2 + (W * transform.x) / 100)
  const top = Math.round((H - height) / 2 + (H * transform.y) / 100)
  const x = Math.max(0, Math.min(W - 2, left))
  const y = Math.max(0, Math.min(H - 2, top))
  return {
    x,
    y,
    width: Math.max(2, Math.min(W, left + width) - x),
    height: Math.max(2, Math.min(H, top + height) - y),
  }
}

function windowFrame(
  camera: CameraClip | undefined,
  time: number,
  canvas: PictureSize,
  picture: PixelRect,
  base: PixelRect,
  sourceCrop: Required<MotionPipCrop>,
  focus: Required<MotionPipFocus>,
) {
  const baseWindow = {
    x: base.x / canvas.width,
    y: base.y / canvas.height,
    width: base.width / canvas.width,
    height: base.height / canvas.height,
  }
  const state = camera && evaluateCameraClip(camera, time, baseWindow)
  const window = state?.window ?? baseWindow
  const rect = {
    x: window.x * canvas.width,
    y: window.y * canvas.height,
    width: Math.max(1, window.width * canvas.width),
    height: Math.max(1, window.height * canvas.height),
  }
  const crop = resolvePipSourceCropBox(
    picture.width,
    picture.height,
    rect.width,
    rect.height,
    sourceCrop,
    focus,
  )
  return {
    state: state ?? CAMERA_IDENTITY,
    rect,
    crop: { ...crop, x: picture.x + crop.x, y: picture.y + crop.y },
  }
}

export function clipWindowFrame(
  camera: CameraClip,
  seconds: number,
  canvas: PictureSize,
  picture: PixelRect,
) {
  return windowFrame(
    camera,
    cameraTime(seconds),
    canvas,
    picture,
    picture,
    { left: 0, right: 0, top: 0, bottom: 0 },
    { x: 0.5, y: 0.5, zoom: 1 },
  )
}

export function presenterCameraFrame(
  scene: MotionScene,
  cameras: readonly CameraClip[],
  seconds: number,
  canvas: PictureSize,
  picture: PixelRect,
) {
  const time = cameraTime(seconds)
  const local = motionFrameAt(scene, time)
  const pip =
    local === null ? null : resolveMotionPipFrame(scene, local, canvas)
  if (!pip) return null
  const camera = cameras.find(
    (c) =>
      c.target.kind === 'presenter' &&
      c.target.sceneId === scene.id &&
      time >= c.start &&
      time < c.end,
  )
  return {
    pip,
    ...windowFrame(
      camera,
      time,
      canvas,
      picture,
      pip.rect,
      pip.sourceCrop,
      pip.focus,
    ),
  }
}
