import { EmperorError } from '../../errors'
import { matchesMigratedReview } from '../project-layout'
import { applyDraftCommands } from '../draft-observation'
import { NarrativeReviewGate } from '../narrative-review'
import { fail, fingerprints, mediaFingerprint, previewPath } from './run-files'
import { markConflict, runningStates } from './state-machine'
import { PrecisionMerge } from './merge'
import { PrecisionRunStore } from './run-store'
import type { VisualRange } from '../draft-observation'
import type {
  VideoProject,
  VideoProjectCommand,
  VideoProjectResult,
} from '../types'
import type {
  EditRunOptions,
  Run,
  Saved,
  TranscriptionProvider,
} from './run-record'

export type AppliedBatch = ReturnType<typeof applyDraftCommands> & {
  captionWarnings: string[]
}

export interface ReviewedDraft {
  path: string
  ffmpegPath: string
  generation: number
  duration: number
  unread: VisualRange[]
  projectPath: string
  relativePath: string
  runId: string
  fingerprint: string
  transcriptionProvider: TranscriptionProvider
}

export type ReviewReport = NonNullable<Run['review']> & {
  attempts: number
  maxAttempts: number
}

export abstract class EditRunBase {
  protected readonly locks = new Map<string, Promise<unknown>>()
  protected readonly reviews = new Map<string, Promise<ReviewReport>>()
  protected readonly workers = new Map<string, AbortController>()
  protected readonly opened = new Set<string>()
  protected readonly narrative = new NarrativeReviewGate()
  protected readonly store: PrecisionRunStore
  protected readonly merge: PrecisionMerge
  constructor(protected readonly options: EditRunOptions) {
    this.store = new PrecisionRunStore(options)
    this.merge = new PrecisionMerge(options, this.store, (saved) =>
      this.conflict(saved),
    )
  }
  isRunning(sessionId: string): boolean {
    return this.workers.has(sessionId) || this.store.isActive(sessionId)
  }

  protected async locked<T>(
    sessionId: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const pending = Promise.resolve(this.locks.get(sessionId))
      .catch(() => undefined)
      .then(fn)
    this.locks.set(sessionId, pending)
    try {
      return await pending
    } finally {
      if (this.locks.get(sessionId) === pending) this.locks.delete(sessionId)
    }
  }

  /** Historical versions may belong to another installation. Their contents never authorize work. */
  protected async optionalHistory(sessionId: string): Promise<Saved | null> {
    try {
      const saved = await this.store.load(sessionId)
      if (!saved && this.store.isActive(sessionId))
        fail('找不到当前精剪任务记录。', 'edit_run_missing')
      return saved
    } catch (cause) {
      if (
        !this.store.isActive(sessionId) &&
        !this.workers.has(sessionId) &&
        cause instanceof EmperorError &&
        [
          'edit_run_invalid',
          'draft_project_mismatch',
          'edit_run_missing',
        ].includes(cause.code)
      )
        return null
      throw cause
    }
  }

  protected async require(sessionId: string, scope?: string): Promise<Saved> {
    const saved = await this.store.load(sessionId)
    if (!saved) fail('请先启动一次自主精剪。', 'edit_run_missing')
    if (saved.run.writeIntent)
      fail(
        '上次工程写入尚待确认，请刷新精剪进度。',
        'edit_run_recovery_required',
      )
    if (
      scope !== undefined &&
      (saved.run.recipient.scope !== scope ||
        this.options.recipient(sessionId)?.scope !== scope)
    )
      fail(
        '剪辑任务所用的视觉模型已变化，请重新启动任务。',
        'edit_run_route_changed',
      )
    return saved
  }

  protected assertApproved(run: Run): void {
    if (
      !run.approved ||
      !runningStates.has(run.state) ||
      run.state === 'awaiting_approval'
    )
      fail('当前任务需要先确认剪辑思路并运行。', 'treatment_not_approved')
  }
  protected async sourceFingerprints({
    current,
    run,
    root,
  }: Saved): Promise<Record<string, string>> {
    const registered = new Set(run.base.assets.map((asset) => asset.id))
    const discovered = run.draft.assets.filter(
      (asset) => !registered.has(asset.id),
    )
    return fingerprints(
      root,
      [...discovered, ...current.project.assets],
      mediaFingerprint,
      run.fingerprint,
    )
  }
  protected async assertSources(saved: Saved): Promise<void> {
    const actual = await this.sourceFingerprints(saved)
    const referencedIds = new Set<string>(
      saved.run.draft.clips.map((clip) => clip.assetId),
    )
    for (const scene of saved.run.draft.motionScenes ?? []) {
      for (const ref of scene.assets ?? []) referencedIds.add(ref.assetId)
    }
    for (const assetId of referencedIds) {
      if (
        !actual[assetId] ||
        actual[assetId] !== saved.run.fingerprint[assetId]
      )
        fail(
          '草稿使用的素材已变化或离线，请查看并重新启动任务。',
          'draft_asset_changed',
        )
    }
  }

  protected async validPreview(root: string, run: Run): Promise<boolean> {
    const review = run.review
    if (!review?.fingerprint) return false
    const path = previewPath(run.runId, review.generation)
    if (
      (await mediaFingerprint(root, path, review.fingerprint)) ===
      review.fingerprint
    )
      return true
    return matchesMigratedReview(
      root,
      run.base.projectId,
      path,
      review.fingerprint,
      await this.store.key(),
    )
  }
  protected async readyForRun(current: VideoProjectResult, run: Run) {
    const status = await this.options.ready(current, run.brief)
    if (
      (status.transcriptionProvider ?? 'whisper') !==
      (run.transcriptionProvider ?? 'whisper')
    )
      fail(
        '转写引擎已变化，请切回原引擎或新建任务。',
        'transcription_provider_changed',
      )
    return status
  }
  protected async conflict(saved: Saved): Promise<void> {
    const { run, root } = saved
    markConflict(run)
    await this.store.save(root, run)
    this.workers.get(run.sessionId)?.abort()
  }
  protected assertGeneration(run: Run, expectedGeneration?: number) {
    if (
      expectedGeneration !== undefined &&
      expectedGeneration !== run.generation
    )
      fail(
        '草稿已更新，请重新读取时间线后再编辑。',
        'draft_generation_conflict',
      )
  }
  protected assertRunId(run: Run, expected?: string): void {
    if (expected !== undefined && run.runId !== expected)
      fail('你操作的精剪任务版本已变化。', 'edit_run_wrong_stage')
  }
  dispose(): void {
    for (const worker of this.workers.values()) worker.abort()
  }

  abstract reviewedPath(
    sessionId: string,
    scope: string,
  ): Promise<ReviewedDraft>

  protected abstract applyEditingBatch(
    saved: Saved,
    commands: readonly VideoProjectCommand[],
  ): Promise<AppliedBatch>

  protected abstract assertSourceNotes(
    root: string,
    run: Run,
    assetIds: readonly string[],
  ): Promise<void>

  protected abstract assertLocalVisualCoverage(
    run: Run,
    candidate: VideoProject,
  ): void

  protected abstract assertLocalSourceNotes(
    root: string,
    run: Run,
    candidate: VideoProject,
  ): Promise<void>

  protected abstract assertSourceScope(
    run: Run,
    commands: readonly VideoProjectCommand[],
    candidate: VideoProject,
  ): void

  protected abstract includeGeneratedMotionAsset(
    saved: Saved,
    expectedId?: string,
  ): Promise<void>

  protected abstract finishEditingBriefApproval(
    root: string,
    run: Run,
  ): Promise<void>
}
