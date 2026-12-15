import {
  type VideoProject,
  type VideoProjectResult,
  type VideoProjectRevisionInput,
} from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

import type { HistorySnapshot, HistoryEntry } from './history-types'

// An adopted take belongs to the edit, unlike a file imported into the bin.
// Only match the producer's exact internal blob so other imports survive undo.
function followsHistory(asset: VideoProject['assets'][number]) {
  if (asset.libraryResourceId) return true
  const origin = asset.origin
  const sha = origin?.kind === 'generated' ? origin.sha256 : undefined
  return (
    origin?.kind === 'generated' &&
    origin.provider === 'Cutroom' &&
    !!sha &&
    /^[a-f0-9]{64}$/.test(sha) &&
    asset.id === 'take-' + sha &&
    asset.path.replaceAll('\\', '/') === '.cutroom/production/' + sha + '.mp4'
  )
}

export class ProjectHistory {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'motion' | 'repository' | 'settings'
    >,
  ) {}
  private readonly histories = new Map<string, HistoryEntry>()

  async undo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ): Promise<VideoProjectResult> {
    return this.restoreHistory(input, 'undo')
  }

  async redo(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
  ): Promise<VideoProjectResult> {
    return this.restoreHistory(input, 'redo')
  }

  /** Compare the most recent undo snapshot against the current live Film Structure Tree. */
  async treeDiff(input: { sessionId: string }) {
    const root = await this.services.files.rootForSession(input.sessionId)
    const current = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    const history = this.history(root, current)
    let previous: VideoProject | null = null
    for (let i = history.undo.length - 1; i >= 0; i--) {
      const entry = history.undo[i]
      if (entry && !('settings' in entry)) {
        previous = entry
        break
      }
    }
    if (!previous) return null
    const { diffFilmStructureTrees, resolveFilmStructureTree } =
      await import('../structure-tree')
    return diffFilmStructureTrees(
      resolveFilmStructureTree(previous),
      resolveFilmStructureTree(current),
    )
  }

  private async restoreHistory(
    input: VideoProjectRevisionInput & {
      signal?: AbortSignal
      source?: 'agent-edit'
    },
    direction: 'undo' | 'redo',
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      const history = this.history(root, current)
      const source = history[direction]
      const target = source.at(-1)
      if (!target) error('没有可以恢复的操作。', 'history_empty')
      if ('settings' in target) {
        const { previous, manifest } =
          await this.services.settings.applySettingsPatch(
            root,
            input.sessionId,
            current,
            target.settings,
            target.expectedSettings,
          )
        source.pop()
        history[direction === 'undo' ? 'redo' : 'undo'].push({
          settings: previous,
          expectedSettings: manifest.settings,
        })
        return this.result(root, input.sessionId, current)
      }
      const targetAssetIds = new Set(
        target.assets.filter(followsHistory).map((asset) => asset.id),
      )
      const currentIds = new Set(current.assets.map((asset) => asset.id))
      const restored = {
        ...current,
        assets: [
          ...current.assets.filter(
            (asset) => !followsHistory(asset) || targetAssetIds.has(asset.id),
          ),
          ...target.assets.filter(
            (asset) => followsHistory(asset) && !currentIds.has(asset.id),
          ),
        ],
        tracks: target.tracks,
        clips: target.clips,
        subtitles: target.subtitles,
        narrationBindings: target.narrationBindings,
        referencePlan: target.referencePlan,
        masterLoudness: target.masterLoudness,
        captionStyle: target.captionStyle,
        annotations: target.annotations,
        cameraClips: target.cameraClips,
        motionScenes: target.motionScenes,
        production: target.production,
        pictureTransitions: target.pictureTransitions,
        structure: target.structure,
        canvas: target.canvas,
      }
      const saved = await this.services.repository.saveNext(
        root,
        current,
        restored,
        {
          source: input.source ?? 'user-undo',
          summary: direction === 'undo' ? '撤销' : '重做',
        },
        input.signal,
        undefined,
        undefined,
        true,
      )
      history.revision = saved.revision
      source.pop()
      history[direction === 'undo' ? 'redo' : 'undo'].push(
        structuredClone(current),
      )
      return this.result(root, input.sessionId, saved)
    })
  }

  pushUndo(
    history: HistoryEntry,
    previous: HistorySnapshot,
    nextRevision: number,
  ): void {
    history.revision = nextRevision
    history.undo.push(structuredClone(previous))
    if (history.undo.length > 100) history.undo.shift()
    history.redo = []
  }

  forget(root: string): void {
    this.histories.delete(root)
  }

  history(root: string, project: VideoProject): HistoryEntry {
    let history = this.histories.get(root)
    if (
      history?.projectId !== project.projectId ||
      history.revision !== project.revision
    ) {
      history = {
        projectId: project.projectId,
        revision: project.revision,
        undo: [],
        redo: [],
      }
    }
    this.histories.delete(root)
    this.histories.set(root, history)
    while (this.histories.size > 8) {
      const oldest = this.histories.keys().next().value
      if (oldest === undefined) break
      this.histories.delete(oldest)
    }
    return history
  }

  result(
    root: string,
    sessionId: string,
    project: VideoProject,
    selectedClipId?: string | null,
    selectedSubtitleId?: string | null,
    selectedMotionSceneId?: string | null,
    selectedCameraClipId?: string | null,
  ): VideoProjectResult {
    const history = this.history(root, project)
    return {
      motionEnabled: this.services.motion.motionEnabled(sessionId),
      missingAssetIds: this.services.repository.missingAssetIds(project) ?? [],
      project,
      sessionId,
      projectPath: root,
      ...(selectedClipId !== undefined ? { selectedClipId } : {}),
      ...(selectedSubtitleId !== undefined ? { selectedSubtitleId } : {}),
      ...(selectedCameraClipId !== undefined ? { selectedCameraClipId } : {}),
      ...(selectedMotionSceneId !== undefined ? { selectedMotionSceneId } : {}),
      canUndo: (history?.undo.length ?? 0) > 0,
      canRedo: (history?.redo.length ?? 0) > 0,
    }
  }
}
