import { createHash } from 'node:crypto'
import { motionSceneSchema } from '@emperor/core/api'
import {
  motionSourceEnd,
  sampledMotionFrame,
  type MotionScene,
} from '@emperor/core/editing'

export class MotionRenderInputError extends Error {
  constructor(
    readonly code: 'motion_scene_invalid' | 'motion_frame_invalid',
    message: string,
  ) {
    super(message)
    this.name = 'MotionRenderInputError'
  }

  toSafe() {
    return { code: this.code, message: this.message }
  }
}

export function checkedScene(input: unknown): MotionScene {
  const result = motionSceneSchema.safeParse(input)
  if (!result.success)
    throw new MotionRenderInputError('motion_scene_invalid', '无效的动效场景。')
  return result.data
}

export function checkSourceFrame(scene: MotionScene, frame: number): void {
  const first = sampledMotionFrame(scene, scene.startFrame)
  if (scene.sampling === 'project') {
    const end = motionSourceEnd(scene)
    if (!Number.isFinite(frame) || frame < first || frame >= end)
      throw new MotionRenderInputError(
        'motion_frame_invalid',
        '动效采样时间超出了片段范围。',
      )
    return
  }
  const last = sampledMotionFrame(
    scene,
    scene.startFrame + scene.durationFrames - 1,
  )
  if (!Number.isSafeInteger(frame) || frame < first || frame > last)
    throw new MotionRenderInputError(
      'motion_frame_invalid',
      `动效源帧必须是 ${first} 至 ${last} 之间的整数。`,
    )
}

// The preview IPC owns and freezes its resolved asset map. For mutable maps
// supplied by other callers, each invocation must still observe replacements.
const immutableAssetHashes = new WeakMap<Record<string, string>, string>()
export function motionAssetHash(assets?: Record<string, string>): string {
  if (!assets) return ''
  const prior = immutableAssetHashes.get(assets)
  if (prior !== undefined) return prior
  const hash = createHash('sha1').update(JSON.stringify(assets)).digest('hex')
  if (Object.isFrozen(assets)) immutableAssetHashes.set(assets, hash)
  return hash
}
