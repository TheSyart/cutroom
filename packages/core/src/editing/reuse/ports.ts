import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { MOTION_FPS } from '../motion-constants'
import pins from './port-lock.json'

export type LocalPort = {
  digest: string
  frames: number
  markers?: { frame: number; label: string }[]
  audio: string | null
  track: string | null
  poster: string
}

export const portRoot = join(homedir(), '.cutroom', 'motion-ports')

export function checkPortFile(data: Buffer, digest: string) {
  if (createHash('sha256').update(data).digest('hex') !== digest)
    throw Error('动效文件校验失败')
  return data
}

// Ship only trusted hashes. Resolve the local, non-distributable content once
// per host process. The renderer gets the same active IDs via the bridge.
function installedPorts() {
  const installed = new Map<string, LocalPort>()
  if (!existsSync(portRoot)) return installed
  for (const [id, pin] of Object.entries(pins)) {
    const dir = join(portRoot, pin.digest)
    try {
      const read = (name: string, digest: string) =>
        JSON.parse(
          checkPortFile(readFileSync(join(dir, name)), digest).toString(),
        )
      const m = read('manifest.json', pin.digest)
      if (m.item.id !== id || m.publish !== false) throw Error('动效清单不匹配')
      const scene = m.files['scene.json']
        ? read('scene.json', m.files['scene.json'])
        : undefined
      const audio =
        typeof m.audio === 'string' ? m.audio : (m.audio?.file ?? null)
      installed.set(id, {
        ...pin,
        frames: m.duration
          ? Math.round(m.duration * MOTION_FPS)
          : scene.durationFrames,
        markers: scene?.objects[0].markers,
        audio,
        track: audio ? m.files[audio] : null,
      })
    } catch (error) {
      console.warn(
        'Cutroom 本机动效包不可用，使用内置样片',
        id,
        error instanceof Error ? error.message : '',
      )
    }
  }
  return installed
}

const installed = installedPorts()
export function portFor(id: string) {
  return installed.get(id)
}
export function listMotionPorts() {
  return Object.fromEntries(
    Array.from(installed, ([id, { frames, audio }]) => [id, { frames, audio }]),
  )
}
