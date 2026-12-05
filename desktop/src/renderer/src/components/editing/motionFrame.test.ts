// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import type { MotionScene } from '@emperor/core/editing'
import { readyMotionFrame, renderMotionFrame } from './motionFrame'
const painter = vi.hoisted(() => vi.fn())
vi.mock('../../api/backend', () => ({ desktopMotionFrame: painter }))
const scene: MotionScene = {
  id: 'test-scene',
  name: 'stage',
  story: '',
  mode: 'stage',
  version: 1,
  startFrame: 15,
  sourceInFrame: 3,
  durationFrames: 30,
  objects: [],
}
afterEach(() => {
  vi.unstubAllGlobals()
  painter.mockReset()
})
it('keeps the project, scene version, canvas and compositing layer in the decoded receipt', async () => {
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = 1
      naturalHeight = 1
      async decode() {}
    },
  )
  painter.mockImplementation(async () => String(painter.mock.calls.length))
  const base = {
    sessionId: 'one',
    cacheScope: 'r1',
    canvas: { width: 640, height: 480 },
    layerFilter: 'all' as const,
  }
  const frame = await renderMotionFrame(scene, 6, 256, base)
  expect(readyMotionFrame(scene, 6, 256, base)).toBe(frame)
  expect(readyMotionFrame(scene, 7, 256, base)).toBeUndefined()
  const object = { ...base, previewScope: { objectId: 'disk' } }
  const arm = { ...base, previewScope: { objectId: 'disk', partId: 'arm' } }
  expect(readyMotionFrame(scene, 6, 256, object)).toBeUndefined()
  const armFrame = await renderMotionFrame(scene, 6, 256, arm)
  expect(armFrame).not.toBe(frame)
  expect(readyMotionFrame(scene, 6, 256, arm)).toBe(armFrame)
  expect(
    readyMotionFrame(scene, 6, 256, { ...arm, cacheScope: 'r2' }),
  ).toBeUndefined()
  expect(
    readyMotionFrame(scene, 6, 256, { ...base, sessionId: 'two' }),
  ).toBeUndefined()
  expect(
    readyMotionFrame(scene, 6, 256, { ...base, layerFilter: 'over-pip' }),
  ).toBeUndefined()
  expect(
    readyMotionFrame({ ...scene, version: 2 }, 6, 256, base),
  ).toBeUndefined()
  expect(
    readyMotionFrame(scene, 6, 256, {
      ...base,
      canvas: { width: 480, height: 640 },
    }),
  ).toBeUndefined()
})
it('regenerates a corrupted cached bitmap and confirms a decode before publishing it', async () => {
  const decoded: string[] = []
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = 1
      naturalHeight = 1
      async decode() {
        if (this.src === 'bad') throw new Error('corrupt')
        decoded.push(this.src)
      }
    },
  )
  painter.mockResolvedValueOnce('bad').mockResolvedValueOnce('good')
  const opts = { sessionId: 'corrupt', cacheScope: 'r3' }
  await expect(renderMotionFrame(scene, 10, 256, opts)).resolves.toBe('good')
  expect(decoded).toEqual(['good'])
  expect(painter.mock.calls.at(-1)?.[3].refresh).toBe(true)
  expect(readyMotionFrame(scene, 10, 256, opts)).toBe('good')
})
