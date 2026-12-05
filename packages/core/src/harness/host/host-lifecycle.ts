import { existsSync, mkdirSync } from 'node:fs'
import { logger } from '../../util/log'
import type { Agent } from '../agent/agent'
import type { SessionLogStore } from '../../session-log/store'
import type { KeptServices } from './services'

export class HostLifecycle {
  private stopped = false
  private readonly extensionTeardown: Array<() => void> = []
  private unwatchSkillRoots: (() => void) | undefined
  constructor(
    private readonly kept: Pick<
      KeptServices,
      'skillLoaders' | 'skillChangeDetector'
    >,
  ) {}
  get closed(): boolean {
    return this.stopped
  }
  addTeardown(teardown: () => void): void {
    this.extensionTeardown.push(teardown)
  }

  async start(watchSkills: boolean | undefined): Promise<void> {
    if (watchSkills !== false) await this.startSkillWatcher()
  }

  /** Watch user and known project Skill folders for catalog changes. */
  private async startSkillWatcher(): Promise<void> {
    const loaders = this.kept.skillLoaders
    try {
      mkdirSync(loaders.userDir, { recursive: true })
      this.unwatchSkillRoots = loaders.onRootsChanged(() => {
        void this.syncSkillWatchRoots()
      })
      await this.syncSkillWatchRoots()
      await this.kept.skillChangeDetector.start()
    } catch (error: unknown) {
      logger.warn('skill watcher failed to start', { error: String(error) })
    }
  }

  private async syncSkillWatchRoots(): Promise<void> {
    if (this.closed) return
    try {
      await this.kept.skillChangeDetector.setRoots(
        this.kept.skillLoaders.watchRoots().filter((root) => existsSync(root)),
      )
    } catch (error: unknown) {
      logger.warn('skill watcher roots update failed', {
        error: String(error),
      })
    }
  }

  async close(
    agents: Iterable<Agent>,
    subscriptions: Iterable<() => void>,
    sessions: Pick<SessionLogStore, 'closeAll'>,
  ): Promise<void> {
    if (this.closed) return
    this.stopped = true
    for (const teardown of this.extensionTeardown.splice(0)) teardown()
    const stopping = [...agents]
    for (const agent of stopping) agent.dispose()
    for (const unsubscribe of subscriptions) unsubscribe()
    await Promise.all(stopping.map((agent) => agent.whenIdle()))
    sessions.closeAll()
    this.unwatchSkillRoots?.()
    await this.kept.skillChangeDetector.close().catch(() => {})
  }
}
