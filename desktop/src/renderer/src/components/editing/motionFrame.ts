import { toRaw } from 'vue'
import type { MotionCanvasSize, MotionScene } from '@emperor/core/editing'
import { desktopMotionFrame } from '../../api/backend'

export interface MotionFrameOptions {
  canvas?: MotionCanvasSize
  layerFilter?: 'all' | 'under-pip' | 'over-pip'
  previewScope?: { objectId: string; partId?: string }
  sessionId?: string
  draft?: boolean
  cacheScope?: string
  validatedWorkId?: string
  refresh?: boolean
  prefetch?: boolean
}

function toPlainValue<T>(value: T): T {
  const raw = toRaw(value)
  if (raw === null || typeof raw !== 'object') return raw
  if (Array.isArray(raw)) return raw.map((item) => toPlainValue(item)) as T
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v !== undefined) out[k] = toPlainValue(v)
  }
  return out as T
}

interface SnapshotCacheEntry {
  scope?: string
  version: number
  objectsCount: number
  durationFrames: number
  background: string | undefined
  style: string | undefined
  plain: MotionScene
}

const sceneSnapshots = new WeakMap<MotionScene, SnapshotCacheEntry>()

function plainMotionScene(scene: MotionScene, scope?: string): MotionScene {
  const raw = toRaw(scene)
  const cached = sceneSnapshots.get(raw)
  if (
    cached &&
    cached.scope === scope &&
    cached.version === raw.version &&
    cached.objectsCount === raw.objects.length &&
    cached.durationFrames === raw.durationFrames &&
    cached.background === raw.background &&
    cached.style === raw.style
  ) {
    return cached.plain
  }
  const plain = toPlainValue(raw)
  sceneSnapshots.set(raw, {
    scope,
    version: raw.version,
    objectsCount: raw.objects.length,
    durationFrames: raw.durationFrames,
    background: raw.background,
    style: raw.style,
    plain,
  })
  return plain
}

// Cache compressed display frames by immutable scene snapshot and composition context.
// A bounded recent set of decoded images makes the next DOM swap synchronous on a warm pass.
const sceneIds = new WeakMap<MotionScene, number>()
let nextId = 0
type FrameEntry = { pending: Promise<string>; url?: string }
const frames = new Map<string, FrameEntry>()
let bytes = 0
const decoded = new Map<string, HTMLImageElement>()
let decodedBytes = 0
function keyFor(
  scene: MotionScene,
  frame: number,
  width: number,
  opts: MotionFrameOptions,
) {
  const raw = toRaw(scene)
  if (!sceneIds.has(raw)) sceneIds.set(raw, ++nextId)
  return JSON.stringify([
    opts.sessionId,
    opts.cacheScope,
    sceneIds.get(raw),
    raw.version,
    frame,
    width,
    opts.canvas?.width,
    opts.canvas?.height,
    opts.layerFilter,
    opts.previewScope?.objectId,
    opts.previewScope?.partId,
  ])
}
export function readyMotionFrame(
  scene: MotionScene,
  frame: number,
  width: number,
  opts?: MotionFrameOptions,
): string | undefined {
  if (!opts?.cacheScope || scene.assets?.length) return
  const k = keyFor(scene, frame, width, opts)
  return decoded.has(k) ? frames.get(k)?.url : undefined
}
export function renderMotionFrame(
  scene: MotionScene,
  frame: number,
  width = 640,
  options?: MotionFrameOptions,
): Promise<string> {
  const plain = options?.cacheScope
    ? plainMotionScene(scene, options.cacheScope)
    : toPlainValue(scene)
  const load = () =>
    options
      ? desktopMotionFrame(plain, frame, width, options)
      : desktopMotionFrame(plain, frame, width)
  // Referenced files are fingerprinted by the host, which owns those inputs.
  if (!options?.cacheScope || scene.assets?.length) return load()
  const key = keyFor(scene, frame, width, options)
  let entry = frames.get(key)
  if (!entry) {
    const pending = load()
    const created: FrameEntry = { pending }
    entry = created
    frames.set(key, created)
    void pending.then(
      (url) => {
        if (frames.get(key) !== created) return
        created.url = url
        bytes += url.length
        for (const [old, item] of frames) {
          if (bytes <= 32 * 1024 * 1024 && frames.size <= 800) break
          if (item.url) {
            bytes -= item.url.length
            frames.delete(old)
          }
        }
      },
      () => {
        frames.delete(key)
      },
    )
  }
  const current = entry
  return current.pending.then(async (url) => {
    if (!decoded.has(key)) {
      const img = new Image()
      img.src = url
      try {
        await img.decode()
      } catch {
        if (frames.get(key) === current) {
          bytes -= current.url?.length ?? 0
          frames.delete(key)
        }
        if (options.refresh) throw new Error('动效帧解码失败，请重试。')
        return renderMotionFrame(scene, frame, width, {
          ...options,
          refresh: true,
        })
      }
      if (!decoded.has(key)) {
        decoded.set(key, img)
        decodedBytes += img.naturalWidth * img.naturalHeight * 4
        for (const [old, image] of decoded) {
          if (decodedBytes <= 48 * 1024 * 1024 && decoded.size <= 120) break
          decodedBytes -= image.naturalWidth * image.naturalHeight * 4
          decoded.delete(old)
        }
      }
    }
    return url
  })
}
