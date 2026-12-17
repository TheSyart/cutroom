import { expect, it, vi } from 'vitest'
import { ToolRegistry } from './registry'

/** Minimal shared/exclusive lease pool for testing ToolRegistry lease semantics. */
class TestLeasePool {
  private sharedCount = 0
  private exclusiveHeld = false
  private waiters: Array<{
    mode: 'shared' | 'exclusive'
    resolve: (lease: { release(): void }) => void
  }> = []

  hasActive(): boolean {
    return this.sharedCount > 0 || this.exclusiveHeld
  }

  acquire(mode: 'shared' | 'exclusive'): Promise<{ release(): void }> {
    if (mode === 'shared' && !this.exclusiveHeld && this.waiters.length === 0) {
      this.sharedCount += 1
      return Promise.resolve(this.makeLease('shared'))
    }
    if (mode === 'exclusive' && !this.exclusiveHeld && this.sharedCount === 0) {
      this.exclusiveHeld = true
      return Promise.resolve(this.makeLease('exclusive'))
    }
    return new Promise((resolve) => {
      this.waiters.push({ mode, resolve })
    })
  }

  private makeLease(mode: 'shared' | 'exclusive'): { release(): void } {
    let released = false
    return {
      release: () => {
        if (released) return
        released = true
        if (mode === 'shared') this.sharedCount -= 1
        else this.exclusiveHeld = false
        this.drain()
      },
    }
  }

  private drain(): void {
    while (this.waiters.length > 0) {
      const next = this.waiters[0]!
      if (next.mode === 'shared' && !this.exclusiveHeld) {
        this.waiters.shift()
        this.sharedCount += 1
        next.resolve(this.makeLease('shared'))
      } else if (
        next.mode === 'exclusive' &&
        !this.exclusiveHeld &&
        this.sharedCount === 0
      ) {
        this.waiters.shift()
        this.exclusiveHeld = true
        next.resolve(this.makeLease('exclusive'))
        return
      } else {
        return
      }
    }
  }
}

function registry() {
  const resources = new TestLeasePool()
  const tools = new ToolRegistry()
  tools.setWorkspaceAccessLeaseProvider({
    acquire: () => resources.acquire('shared'),
  })
  return { tools, resources }
}
it('keeps actual tool body under its lease and releases after failure', async () => {
  const { tools, resources } = registry()
  let finish!: () => void
  const gate = new Promise<void>((r) => {
    finish = r
  })
  tools.register({
    name: 'write',
    description: 'fixture',
    parameters: {},
    parse: (r) => r,
    execute: async () => {
      await gate
      throw new Error('failed')
    },
  })
  const run = tools.execute({
    callId: 'write',
    name: 'write',
    arguments: {},
    signal: new AbortController().signal,
  })
  await vi.waitFor(() => expect(resources.hasActive()).toBe(true))
  const acquired = vi.fn()
  const exclusive = resources.acquire('exclusive').then((l) => {
    acquired()
    return l
  })
  await new Promise((r) => setImmediate(r))
  expect(acquired).not.toHaveBeenCalled()
  finish()
  expect((await run).isError).toBe(true)
  ;(await exclusive).release()
  expect(resources.hasActive()).toBe(false)
})
it('retained lease stays held after the tool returns until released', async () => {
  const { tools, resources } = registry()
  let retainedLease: { release(): void } | undefined
  tools.register({
    name: 'bash',
    description: 'fixture',
    parameters: {},
    parse: (r) => r,
    execute: async (_args, ctx) => {
      retainedLease = ctx.retainWorkspaceLease?.()
      return 'started'
    },
  })
  await tools.execute({
    callId: 'bg',
    name: 'bash',
    arguments: {},
    signal: new AbortController().signal,
  })
  expect(resources.hasActive()).toBe(true)
  const acquired = vi.fn()
  const pending = resources.acquire('exclusive').then((l) => {
    acquired()
    return l
  })
  await new Promise((r) => setImmediate(r))
  expect(acquired).not.toHaveBeenCalled()
  retainedLease?.release()
  ;(await pending).release()
  expect(resources.hasActive()).toBe(false)
})
it('a timeout does not release ownership while an uncooperative body still writes', async () => {
  const { tools, resources } = registry()
  let finish!: () => void
  const gate = new Promise<void>((r) => {
    finish = r
  })
  tools.register({
    name: 'bash',
    description: 'fixture',
    parameters: {},
    timeoutMs: 10,
    parse: (r) => r,
    execute: async () => {
      await gate
      return 'done'
    },
  })
  expect(
    (
      await tools.execute({
        callId: 'slow',
        name: 'bash',
        arguments: {},
        signal: new AbortController().signal,
      })
    ).isError,
  ).toBe(true)
  expect(resources.hasActive()).toBe(true)
  finish()
  await vi.waitFor(() => expect(resources.hasActive()).toBe(false))
})
it('a stop answers a body that ignores its signal and has no timeout, keeping the lease until it settles', async () => {
  const { tools, resources } = registry()
  let finish!: () => void
  const gate = new Promise<void>((r) => {
    finish = r
  })
  tools.register({
    name: 'stubborn',
    description: 'fixture',
    parameters: {},
    parse: (r) => r,
    execute: async () => {
      await gate
      return 'late'
    },
  })
  const controller = new AbortController()
  const run = tools.execute({
    callId: 'stubborn',
    name: 'stubborn',
    arguments: {},
    signal: controller.signal,
  })
  await vi.waitFor(() => expect(resources.hasActive()).toBe(true))
  controller.abort({ kind: 'user' })
  const result = await Promise.race([
    run,
    new Promise<'hung'>((resolve) => setTimeout(() => resolve('hung'), 500)),
  ])
  expect(result).not.toBe('hung')
  expect(result !== 'hung' && result.error?.info?.code).toBe('ABORTED')
  // The body may still be writing: ownership stays until it really ends.
  expect(resources.hasActive()).toBe(true)
  finish()
  await vi.waitFor(() => expect(resources.hasActive()).toBe(false))
})
