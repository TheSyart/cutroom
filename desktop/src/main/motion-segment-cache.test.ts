import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { MotionSegmentCache } from './motion-segment-cache'

it('reopens completed frames and evicts whole cold segments to the byte budget', async () => {
  const root = await mkdtemp(join(tmpdir(), 'motion-frames-'))
  try {
    const first = new MotionSegmentCache(root, 9)
    const a = 'a'.repeat(64),
      b = 'b'.repeat(64)
    await first.put(a, 0, Buffer.from([1, 2]))
    await first.put(a, 1, Buffer.from([3, 4]))
    const reopened = new MotionSegmentCache(root, 9)
    expect(await reopened.get(a, 1)).toEqual(Buffer.from([3, 4]))
    await reopened.put(b, 30, Buffer.from([0, 1, 2, 3, 4, 5]))
    expect(await reopened.get(a, 0)).toBeNull()
    expect(await reopened.get(a, 1)).toBeNull()
    expect(await reopened.get(b, 30)).toEqual(Buffer.from([0, 1, 2, 3, 4, 5]))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

it('stores fractional samples without colliding with legacy frames', async () => {
  const root = await mkdtemp(join(tmpdir(), 'motion-subframes-'))
  try {
    const cache = new MotionSegmentCache(root)
    const scope = 'c'.repeat(64)
    for (const frame of [0, 0.5, 0.625, 1])
      await cache.put(scope, frame, Buffer.from(String(frame)))
    const reopened = new MotionSegmentCache(root)
    for (const frame of [0, 0.5, 0.625, 1])
      expect((await reopened.get(scope, frame))?.toString()).toBe(String(frame))
    await expect(reopened.get(scope, NaN)).rejects.toThrow()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
