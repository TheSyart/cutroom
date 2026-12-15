import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { MOTION_FPS } from '@emperor/core/editing'

/** One authored second, including its fractional samples, forms an eviction unit. Names are derived by the trusted painter. */
export class MotionSegmentCache {
  private loaded?: Promise<void>
  private pending: Promise<unknown> = Promise.resolve()
  private readonly segments = new Map<
    string,
    { bytes: number; lastUsed: number }
  >()
  private bytes = 0
  constructor(
    private readonly root: string,
    private readonly budget = 192 * 1024 * 1024,
  ) {}
  private init() {
    return (this.loaded ??= (async () => {
      await mkdir(this.root, { recursive: true, mode: 0o700 })
      for (const entry of await readdir(this.root, { withFileTypes: true })) {
        if (!entry.isDirectory() || !/^[a-f\d]{64}-\d+$/.test(entry.name))
          continue
        const path = join(this.root, entry.name)
        const files = await readdir(path, { withFileTypes: true })
        const sizes = await Promise.all(
          files
            .filter((f) => f.isFile())
            .map(async (f) => (await stat(join(path, f.name))).size),
        )
        const bytes = sizes.reduce((a, b) => a + b, 0)
        this.segments.set(entry.name, {
          bytes,
          lastUsed: (await stat(path)).mtimeMs,
        })
        this.bytes += bytes
      }
      await this.evict()
    })())
  }
  private async evict() {
    for (const [key, entry] of [...this.segments].sort(
      (a, b) => a[1].lastUsed - b[1].lastUsed,
    )) {
      if (this.bytes <= this.budget) break
      await rm(join(this.root, key), { recursive: true, force: true })
      this.bytes -= entry.bytes
      this.segments.delete(key)
    }
  }
  private key(scope: string, frame: number) {
    if (
      !/^[a-f\d]{64}$/.test(scope) ||
      !Number.isFinite(frame) ||
      frame > Number.MAX_SAFE_INTEGER ||
      frame < 0
    )
      throw new Error('无效的动效缓存坐标。')
    return scope + '-' + Math.floor(frame / MOTION_FPS)
  }
  async get(scope: string, frame: number): Promise<Buffer | null> {
    const key = this.key(scope, frame)
    try {
      await this.init()
      const segment = this.segments.get(key)
      if (!segment) return null
      const bytes = await readFile(join(this.root, key, String(frame)))
      segment.lastUsed = Date.now()
      return bytes
    } catch {
      return null
    }
  }
  put(scope: string, frame: number, data: Buffer): Promise<void> {
    const key = this.key(scope, frame)
    const next = this.pending.then(async () => {
      await this.init()
      const dir = join(this.root, key),
        path = join(dir, String(frame))
      await mkdir(dir, { recursive: true, mode: 0o700 })
      const previous = (await stat(path).catch(() => null))?.size ?? 0
      const tmp = join(dir, randomUUID())
      try {
        await writeFile(tmp, data, { mode: 0o600 })
        await rename(tmp, path)
      } finally {
        await rm(tmp, { force: true }).catch(() => {})
      }
      const delta = data.length - previous
      this.segments.set(key, {
        bytes: (this.segments.get(key)?.bytes ?? 0) + delta,
        lastUsed: Date.now(),
      })
      this.bytes += delta
      if (this.bytes > this.budget) await this.evict()
    })
    this.pending = next.catch(() => {})
    return next
  }
}
