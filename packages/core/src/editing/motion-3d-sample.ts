import type { MotionScene3d, Scene3dPart } from './motion-3d-schema'
import { MotionEventClock } from './motion-event-clock'

type Vector = [number, number, number]
type Value = number | Vector | boolean
type Key = { frame: number; easing?: 'linear' | 'smooth' | 'hold' }

function sample<K extends Key, T extends Value>(
  keys: readonly K[],
  property: (k: K) => T | undefined,
  frame: number,
  base: T,
): T {
  let previous: Key = { frame: 0 }
  let value = base
  for (const key of keys) {
    const next = property(key)
    if (next === undefined) continue
    if (frame >= key.frame) {
      previous = key
      value = next
      continue
    }
    if (
      frame < previous.frame ||
      typeof value === 'boolean' ||
      previous.easing === 'hold'
    )
      return value
    let t = (frame - previous.frame) / (key.frame - previous.frame)
    if (previous.easing === 'smooth') t = t * t * (3 - 2 * t)
    return (
      Array.isArray(value) && Array.isArray(next)
        ? value.map((n, i) => n + (next[i]! - n) * t)
        : Number(value) + (Number(next) - Number(value)) * t
    ) as T
  }
  return value
}
export function createScene3dSampler(
  scene: MotionScene3d,
  clock = new MotionEventClock(),
) {
  const starts = clock.resolve(scene.parts)
  return (frame: number) => {
    const key = scene.camera.keyframes[0]!
    const camera = {
      position: sample(
        scene.camera.keyframes,
        (k) => k.position,
        frame,
        key.position,
      ),
      lookAt: sample(
        scene.camera.keyframes,
        (k) => k.lookAt,
        frame,
        key.lookAt,
      ),
      fov: sample(scene.camera.keyframes, (k) => k.fov, frame, key.fov),
    }
    const parts = scene.parts.map((part: Scene3dPart) => {
      const startFrame = starts.get(part.id)!
      const t = frame - startFrame
      const keys = part.keyframes ?? []
      return {
        id: part.id,
        startFrame,
        position: sample(
          keys,
          (k) => k.position,
          t,
          part.position ?? ([0, 0, 0] as Vector),
        ),
        rotation: sample(
          keys,
          (k) => k.rotation,
          t,
          part.rotation ?? ([0, 0, 0] as Vector),
        ),
        scale: sample(
          keys,
          (k) => k.scale,
          t,
          part.scale ?? ([1, 1, 1] as Vector),
        ),
        visible: sample(keys, (k) => k.visible, t, part.visible ?? true),
      }
    })
    return { frame, camera, parts }
  }
}

export function sampleScene3d(scene: MotionScene3d, frame: number) {
  return createScene3dSampler(scene)(frame)
}
