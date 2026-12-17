import { existsSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

export interface ResourceLease {
  release(): void
}

export interface WorkspaceMutationHost {
  runExclusive<T>(
    workspaceRoot: string,
    owner: 'agent' | 'renderer_git',
    action: () => Promise<T>,
    signal?: AbortSignal | null,
  ): Promise<T>
}

export const WORKSPACE_WAIT_NOTICE_MS = 10_000

/** Agent tools and trusted Renderer Git actions share one Core-owned queue. */
export class WorkspaceMutationCoordinator implements WorkspaceMutationHost {
  private readonly tails = new Map<string, Promise<void>>()
  private readonly active = new Map<string, Set<string>>()

  hasActiveWriter(root: string, exceptOwner?: string): boolean {
    const owners = this.active.get(workspaceMutationDomain(root))
    if (!owners || owners.size === 0) return false
    if (exceptOwner === undefined) return true
    for (const owner of owners) {
      if (owner !== exceptOwner) return true
    }
    return false
  }

  async acquireWriter(
    root: string,
    owner: string,
    signal?: AbortSignal | null,
  ): Promise<ResourceLease> {
    throwIfAborted(signal)
    const key = workspaceMutationDomain(root)
    let owners = this.active.get(key)
    if (!owners) {
      owners = new Set()
      this.active.set(key, owners)
    }
    owners.add(owner)
    let released = false
    return {
      release: () => {
        if (released) return
        released = true
        const current = this.active.get(key)
        current?.delete(owner)
        if (current && current.size === 0) this.active.delete(key)
      },
    }
  }

  async acquireWriterWithNotice(
    root: string,
    owner: string,
    options: {
      signal?: AbortSignal | null
      keys?: string[]
      noticeMs?: number
      onWait?: (blockers: string[]) => (() => void) | void
    } = {},
  ): Promise<ResourceLease> {
    return this.acquireWriter(root, owner, options.signal)
  }

  async runExclusive<T>(
    workspaceRoot: string,
    owner: 'agent' | 'renderer_git',
    action: () => Promise<T>,
    signal?: AbortSignal | null,
  ): Promise<T> {
    const key = workspaceMutationDomain(workspaceRoot)
    const lease = await this.acquireWriter(workspaceRoot, owner, signal)
    const previous = this.tails.get(key) ?? Promise.resolve()
    let release!: () => void
    const gate = new Promise<void>((done) => {
      release = done
    })
    const tail = previous.catch(() => undefined).then(() => gate)
    this.tails.set(key, tail)
    try {
      await waitForPredecessor(previous, signal)
      throwIfAborted(signal)
      return await action()
    } finally {
      release()
      lease.release()
      void tail.then(() => {
        if (this.tails.get(key) === tail) this.tails.delete(key)
      })
    }
  }
}

/** Sibling projects inside one Git worktree must share the same mutation lease. */
export function workspaceMutationDomain(workspaceRoot: string): string {
  const absolute = resolve(workspaceRoot)
  const canonical = existsSync(absolute) ? realpathSync(absolute) : absolute
  let current = canonical
  while (true) {
    if (existsSync(join(current, '.git'))) return current
    const parent = dirname(current)
    if (parent === current) return canonical
    current = parent
  }
}

async function waitForPredecessor(
  predecessor: Promise<void>,
  signal?: AbortSignal | null,
): Promise<void> {
  if (!signal) {
    await predecessor.catch(() => undefined)
    return
  }
  throwIfAborted(signal)
  let removeAbortListener: () => void = () => undefined
  try {
    await Promise.race([
      predecessor.catch(() => undefined),
      new Promise<never>((_resolve, reject) => {
        const onAbort = () => reject(abortReason(signal))
        signal.addEventListener('abort', onAbort, { once: true })
        removeAbortListener = () => signal.removeEventListener('abort', onAbort)
      }),
    ])
  } finally {
    removeAbortListener()
  }
}

function throwIfAborted(signal?: AbortSignal | null): void {
  if (signal?.aborted) throw abortReason(signal)
}

function abortReason(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException('The operation was aborted', 'AbortError')
}
