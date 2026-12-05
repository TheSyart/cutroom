import { isGeneratedDraftAsset } from '../generation-location'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { EmperorError } from '../../errors'
import type { VideoProjectResult } from '../types'
import type { Run, Saved, EditRunStatus, EditRunOptions } from './run-record'
import { show, applyCommittedState } from './state-machine'
import type { PrecisionRunStore } from './run-store'

export class PrecisionMerge {
  constructor(
    private readonly options: Pick<
      EditRunOptions,
      'projects' | 'recordReviewedExport' | 'emit'
    >,
    private readonly store: PrecisionRunStore,
    private readonly conflict: (saved: Saved) => Promise<void>,
  ) {}
  async commit(
    saved: Saved,
    purpose: NonNullable<Run['writeIntent']>['purpose'],
    reviewedRevision?: number,
    signal?: AbortSignal,
    motionSceneId?: string,
  ): Promise<EditRunStatus> {
    const { root, run } = saved
    if (purpose === 'adopt') run.pendingCommit = saved.current.project
    else run.pendingCommit ??= run.base
    run.writeIntent = {
      id: randomUUID(),
      expectedRevision:
        reviewedRevision ?? run.commitRevision ?? run.base.revision,
      purpose,
      ...(motionSceneId ? { motionSceneId } : {}),
    }
    await this.store.save(root, run, false, signal)
    return this.completeWrite(saved, run.writeIntent)
  }

  async completeWrite(
    saved: Saved,
    intent: NonNullable<Run['writeIntent']>,
  ): Promise<EditRunStatus> {
    const { root, run } = saved
    const { purpose, expectedRevision } = intent
    const draft = purpose === 'restore' ? run.pendingCommit! : run.draft
    const originalIds = new Set(run.base.assets.map((asset) => asset.id))
    let committed: VideoProjectResult
    try {
      committed = await this.options.projects.commitEditDraft({
        sessionId: run.sessionId,
        expectedRevision,
        draft,
        commitId: intent.id,
        mutation: intent.motionSceneId
          ? {
              source: 'agent-motion',
              summary: '提交动效 ' + intent.motionSceneId,
            }
          : {
              source:
                purpose === 'restore'
                  ? 'user-undo'
                  : purpose === 'adopt'
                    ? 'user-ui'
                    : 'agent-edit',
              summary: {
                stage: '同步精剪草稿',
                deliver: '交付精剪',
                adopt: '采用精剪草稿',
                restore: '恢复采用前的时间线',
              }[purpose],
            },
        confirmUnchanged:
          purpose === 'deliver' && run.commitRevision === expectedRevision,
        ...(purpose === 'restore' && run.permission === 'managed'
          ? {
              removeGeneratedAssetIds: run.draft.assets
                .filter(
                  (asset) =>
                    isGeneratedDraftAsset(asset) && !originalIds.has(asset.id),
                )
                .map((asset) => asset.id),
            }
          : {}),
        workspaceAssetIds: draft.assets
          .filter((asset) => !originalIds.has(asset.id))
          .map((asset) => asset.id),
      })
    } catch (cause) {
      // Without a definitive CAS result keep the signed intent for idempotent replay.
      if (!(cause instanceof EmperorError)) throw cause
      if (cause.code === 'revision_conflict' && purpose !== 'restore') {
        await this.conflict(saved)
        return show(run)
      }
      delete run.writeIntent
      if (purpose === 'stage' || purpose === 'deliver') {
        delete run.delivery
        run.state = 'paused'
        run.message = cause.message
      }
      await this.store.save(root, run)
      throw cause
    }
    delete run.writeIntent
    saved.current = committed
    applyCommittedState(run, purpose, committed.project.revision)
    if (run.permission === 'managed') {
      if (purpose === 'restore')
        await this.store.saveFilmPointer(
          root,
          run.previousFilm && {
            ...run.previousFilm,
            revision: committed.project.revision,
          },
        )
      else if (run.state === 'delivered') {
        if (run.exportPath && run.review?.fingerprint) {
          await this.options.recordReviewedExport?.(
            committed,
            run.runId,
            join(root, run.exportPath),
            run.review.fingerprint.replace(/^sha256:/, ''),
            run.deliveredAt,
          )
        }
        await this.store.saveFilmPointer(root, {
          runId: run.runId,
          revision: committed.project.revision,
        })
      }
    }
    await this.store.save(root, run)
    this.options.emit(committed)
    return show(run)
  }
}
