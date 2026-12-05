import { toRaw } from 'vue'
import {
  canReplayTimelineCommand,
  type VideoProject,
  type VideoProjectCommand,
  type VideoProjectResult,
} from '@emperor/core/editing'
import type {
  EditingWorkspaceDependencies,
  ProjectOrigin,
} from './editingStateTypes'
import type { EditingState } from './projectState'

export type Replay = (
  base: VideoProject,
  latest: VideoProject,
) => boolean | Promise<boolean>

export function createProjectWrites(
  state: Pick<EditingState, 'project' | 'sessionId' | 'loading' | 'saving'>,
  dependencies: Pick<EditingWorkspaceDependencies, 'core'>,
  currentGeneration: () => number,
  applyResult: (result: VideoProjectResult) => void,
) {
  let mutationQueue: Promise<unknown> = Promise.resolve()

  let savingCount = 0

  const originProjects = new WeakMap<ProjectOrigin, VideoProject>()

  function captureProject(): ProjectOrigin {
    const origin = {
      sessionId: state.sessionId,
      projectId: state.project?.projectId ?? '',
      revision: state.project?.revision ?? -1,
      generation: currentGeneration(),
    }
    if (state.project) originProjects.set(origin, toRaw(state.project))
    return origin
  }

  function isCurrent(origin: ProjectOrigin): boolean {
    return Boolean(
      origin.projectId &&
      origin.sessionId &&
      origin.generation === currentGeneration() &&
      origin.sessionId === state.sessionId &&
      origin.projectId === state.project?.projectId &&
      !state.loading,
    )
  }

  function accepts(origin: ProjectOrigin, result: VideoProjectResult): boolean {
    return (
      isCurrent(origin) &&
      result.sessionId === origin.sessionId &&
      result.project.projectId === origin.projectId &&
      result.project.revision >= (state.project?.revision ?? -1)
    )
  }

  function enqueue<T>(action: () => Promise<T>): Promise<T> {
    const run = mutationQueue.catch(() => undefined).then(action)
    mutationQueue = run.then(
      () => undefined,
      () => undefined,
    )
    savingCount += 1
    state.saving = true
    void run
      .finally(() => {
        savingCount -= 1
        state.saving = savingCount > 0
      })
      .catch(() => undefined)
    return run
  }

  async function writeRevision<T>(
    origin: ProjectOrigin,
    action: (revision: number) => Promise<T>,
    replay?: Replay,
  ): Promise<T> {
    const base = originProjects.get(toRaw(origin))
    const check = async () => {
      const latest = state.project && toRaw(state.project)
      if (
        !latest ||
        !isCurrent(origin) ||
        (latest.revision !== origin.revision &&
          (!base || !replay || !(await replay(base, latest))))
      )
        throw new Error('项目已切换或时间线已更改，请重新执行此操作。')
      if (!isCurrent(origin)) throw new Error('项目已切换。')
      return latest.revision
    }
    const refresh = async () => {
      if (!isCurrent(origin)) return
      const result = await dependencies.core('videoProject.open', {
        sessionId: origin.sessionId,
      })
      if (accepts(origin, result)) applyResult(result)
    }
    const conflict = (cause: unknown) =>
      (cause as { code?: string } | null)?.code === 'revision_conflict'
    const initial = await check()
    try {
      return await action(initial)
    } catch (cause) {
      if (!conflict(cause)) throw cause
      await refresh()
      if (!replay || !isCurrent(origin)) throw cause
    }
    // Bounded retry. Every attempt is compare-and-swap, including after refreshing the model.
    const updated = await check()
    try {
      return await action(updated)
    } catch (cause) {
      if (conflict(cause)) await refresh()
      throw cause
    }
  }

  const replayCommand =
    (command: VideoProjectCommand): Replay =>
    async (base, latest) => {
      const changesDuration =
        command.type === 'rippleDeleteRange' ||
        command.type === 'cutSourceRanges' ||
        command.type === 'splitClip' ||
        command.type === 'trimClip' ||
        command.type === 'replaceClipRanges' ||
        (command.type === 'updateClip' && command.speed !== undefined)
      const manifest = changesDuration
        ? await dependencies.core('videoProject.getManifest', {
            sessionId: state.sessionId,
          })
        : undefined
      return canReplayTimelineCommand(
        base,
        latest,
        toRaw(command),
        manifest?.settings.fps,
      )
    }

  return {
    captureProject,
    isCurrent,
    accepts,
    enqueue,
    writeRevision,
    replayCommand,
  }
}
