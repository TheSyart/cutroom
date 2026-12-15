import { motionVisualParts } from './motion-parts'
import { AsyncLocalStorage } from 'node:async_hooks'
import { isDeepStrictEqual } from 'node:util'
import type { VideoProject } from './types'
import type { ProjectBaseSettings } from './project-manifest'

export type ProjectOperationTarget = {
  kind: string
  id: string
  sceneId?: string
  objectId?: string
  partId?: string
}
export type ProjectOperationCommit = {
  revisionBefore: number
  revisionAfter: number
  summary: string
  /** Manifest-only commits keep the timeline revision. */
  settings?: { before: ProjectBaseSettings; after: ProjectBaseSettings }
  targets: ProjectOperationTarget[]
}
export interface DirectionLease {
  taskId: string
  epoch: number
  revision: number
  directionVersion: number
  proposalId?: string
  changeKey?: string
}

type Operation = {
  externalCurrent?: () => boolean
  externalBinding?: {
    projectId: string
    path: string
    identity: string
    sessionId: string
  }
  reviewLease?: DirectionLease
  externalScope?: string
  observedRevision: number | null
  turn: number
  source: string
  model: string
  sessionId: string
  callId: string
  retryOf?: string
  projectPath: string
  commits: ProjectOperationCommit[]
}
export const projectOperation = new AsyncLocalStorage<Operation>()

/** Compare the two snapshots used by the successful, locked timeline write. */
export function committedTargets(
  before: VideoProject,
  after: VideoProject,
): ProjectOperationTarget[] {
  const targets: ProjectOperationTarget[] = []
  function changed<T extends { id: string }>(
    oldItems: readonly T[],
    newItems: readonly T[],
    add: (id: string, old?: T, next?: T) => void,
  ) {
    const prev = new Map(oldItems.map((item) => [item.id, item]))
    const next = new Map(newItems.map((item) => [item.id, item]))
    for (const id of new Set([...prev.keys(), ...next.keys()])) {
      if (!isDeepStrictEqual(prev.get(id), next.get(id)))
        add(id, prev.get(id), next.get(id))
    }
  }
  for (const key of ['groups', 'events', 'sources', 'pilots'] as const)
    changed<{ id: string }>(
      before.production?.[key] ?? [],
      after.production?.[key] ?? [],
      (id) => targets.push({ kind: key, id }),
    )
  changed(
    before.motionScenes ?? [],
    after.motionScenes ?? [],
    (sceneId, old, next) => {
      targets.push({ kind: 'motion', id: sceneId })
      changed(
        old?.objects ?? [],
        next?.objects ?? [],
        (objectId, prevObject, nextObject) => {
          targets.push({ kind: 'object', id: objectId, sceneId })
          if (old && next && prevObject && nextObject)
            changed(
              motionVisualParts(prevObject, old),
              motionVisualParts(nextObject, next),
              (partId) => {
                targets.push({
                  kind: 'part',
                  id: partId,
                  partId,
                  objectId,
                  sceneId,
                })
              },
            )
        },
      )
    },
  )
  for (const [key, kind] of [
    ['pictureTransitions', 'boundary'],
    ['clips', 'clip'],
    ['subtitles', 'subtitle'],
    ['assets', 'asset'],
    ['cameraClips', 'camera'],
    ['annotations', 'annotation'],
    ['tracks', 'track'],
  ] as const) {
    changed<{ id: string }>(before[key] ?? [], after[key] ?? [], (id) =>
      targets.push({ kind, id }),
    )
  }
  changed(
    before.structure?.chapters ?? [],
    after.structure?.chapters ?? [],
    (id, old, next) => {
      targets.push({ kind: 'chapter', id })
      changed(old?.scenes ?? [], next?.scenes ?? [], (sceneId) =>
        targets.push({ kind: 'scene', id: sceneId }),
      )
    },
  )
  return targets.length ? targets : [{ kind: 'root', id: after.projectId }]
}
