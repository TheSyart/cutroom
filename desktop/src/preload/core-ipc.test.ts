import { describe, expect, it } from 'vitest'
import { createCoreBridge, type CoreBridge } from './core-ipc'

describe('preload core IPC bridge (MIG-IPC-002)', () => {
  it('invokes namespaced CoreApi channels by operation key', async () => {
    const calls: Array<{ channel: string; args: unknown[] }> = []
    const bridge = createCoreBridge({
      invoke: async (channel, ...args) => {
        calls.push({ channel, args })
        return { ok: true }
      },
    })

    await expect(
      bridge.invokeCore('sessions.create', { title: 'A' }),
    ).resolves.toEqual({ ok: true })
    // Every call carries the session the window shows (KRN-01).
    expect(calls).toEqual([
      {
        channel: 'emperor:core:sessions:create',
        args: [
          { emperorCoreCall: 1, view: { sessionId: null } },
          { title: 'A' },
        ],
      },
    ])
    calls.length = 0
    bridge.setViewingSession('s1')
    await bridge.invokeCore('skills.list')
    bridge.setViewingSession(null)
    await bridge.invokeCore('skills.list')
    expect(calls.map((call) => call.args)).toEqual([
      [{ emperorCoreCall: 1, view: { sessionId: 's1' } }],
      [{ emperorCoreCall: 1, view: { sessionId: null } }],
    ])
  })
})

declare const typedBridge: CoreBridge

function _assertCoreBridgeTypes(): void {
  void typedBridge.invokeCore('sessions.rename', 's1', { title: 'Typed' })

  // @ts-expect-error operation keys are closed
  void typedBridge.invokeCore('missing.operation')

  // @ts-expect-error sessions.rename requires its patch argument
  void typedBridge.invokeCore('sessions.rename', 's1')

  // @ts-expect-error retired keys must fail even with their historical argument types
  void typedBridge.invokeCore('desktopPet.setEnabled', true)
  // @ts-expect-error retired zero-argument operations cannot be called either
  void typedBridge.invokeCore('executors.list')
}
