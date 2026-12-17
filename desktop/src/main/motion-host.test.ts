import { describe, it, expect, vi } from 'vitest'
import { motionHostId, motionResponse } from './motion-host'
vi.mock('../../../packages/core/src/editing/reuse/ports', () => ({
  portFor: (id: string) => (id === 'V3' ? { digest: 'ok' } : undefined),
  portRoot: '',
  checkPortFile: vi.fn(),
}))
describe('local motion origin', () => {
  it('only accepts a pinned id under its isolated host', () => {
    expect(
      motionHostId(new URL('app://v3.motion.local/index.html?paused')),
    ).toBe('V3')
    for (const url of [
      'https://v3.motion.local',
      'app://v3.motion.local.example',
      'app://missing.motion.local',
      'app://bundle',
      'app://v3.motion.local:99',
      'app://x@v3.motion.local',
    ]) {
      expect(motionHostId(new URL(url))).toBeUndefined()
    }
  })
  it('never serves the downloadable source tree as an executable resource', async () => {
    expect(
      (
        await motionResponse(
          'V3',
          new URL('app://v3.motion.local/source%2Fmain.js'),
          null,
        )
      ).status,
    ).toBe(403)
  })
})
