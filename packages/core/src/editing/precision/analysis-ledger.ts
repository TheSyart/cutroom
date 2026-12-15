import { randomUUID } from 'node:crypto'
import { lstat } from 'node:fs/promises'
import { probeMedia } from '../analysis/media-process'
import {
  applyDraftCommands,
  mergeRanges,
  unreadSourceEdits,
  visualCoverage,
  visualProgress,
  type VisualRange,
} from '../draft-observation'
import type { TranscriptSegment } from '../analysis/captions'
import type { DraftReview } from '../draft-review'
import { MOTION_FPS, motionTimelineFrame } from '../motion'
import { remapNarrativeCaptions } from '../narrative-captions'
import { readProjectOutputFps } from '../project-manifest'
import { requireReferenceVideo } from '../reference-plan-files'
import { timelineLayout } from '../timeline'
import {
  captionTermChecks,
  currentObservedSourceIds,
  readSourceNotes as querySourceNotes,
  saveSourceNotes as persistSourceNotes,
  sourceFileFingerprint,
  type SourceNoteInput,
  type SourceNoteQuery,
} from '../source-notes'
import {
  discoverProductionArtifacts,
  inferArtifactFormat,
  type DiscoveredProductionArtifact,
} from '../production-artifacts'
import {
  editingReferences,
  safeWorkspaceFile,
  workspaceInputs,
} from '../workspace-inputs'
import {
  fail,
  fingerprints,
  mediaFingerprint,
  readRegular,
  taskMediaPath,
} from './run-files'
import { isSupersededPausedRun, runningStates } from './state-machine'
import type { SavedEditingBrief } from '../editing-brief'
import type {
  VideoAsset,
  VideoProject,
  VideoProjectCommand,
  VideoProjectResult,
} from '../types'
import { EditRunBase } from './run-base'
import type {
  EditTreatment,
  Run,
  Saved,
  SourceEvidence,
  TranscriptionProvider,
} from './run-record'

const LARGE_PROJECT_MAX_ASSETS = 10
const LARGE_PROJECT_MAX_VIDEO_SECONDS = 180
const DURATION_ROUNDING_TOLERANCE_SECONDS = 0.5
type VisualTargetSource =
  { from: 'source'; assetId: string } | { from: 'draft' }

export function unreadVideoRanges(
  duration: number,
  ledger?: { ranges: VisualRange[]; gaps?: VisualRange[] },
) {
  return visualProgress({
    duration,
    scope: [{ start: 0, end: duration }],
    ranges: ledger?.ranges ?? [],
    gaps: ledger?.gaps,
  }).unread
}

type VisualTarget = {
  runId: string
  generation: number
  assetId?: string
  sourceAsset?: VideoAsset
  mediaPath: string
  projectPath: string
  relativePath: string
  ffmpegPath: string
  fingerprint: string
  duration: number
  unread: VisualRange[]
  localScope: boolean
  transcriptionProvider: TranscriptionProvider
}

export interface SourceNotesSummary {
  totalRequired: number
  observedCount: number
  missingCount: number
  missingAssets: Array<{
    assetId: string
    displayName: string
    kind: VideoAsset['kind']
  }>
  largeProject: boolean
}

export function isLargePrecisionProject(run: Run): boolean {
  const sourceCount = (
    run.requiredSourceIds ?? run.draft.assets.map((asset) => asset.id)
  ).length
  if (sourceCount > LARGE_PROJECT_MAX_ASSETS) return true
  const visualDurations = run.visual
    ? Object.values(run.visual.source).map((item) => item.duration)
    : run.draft.assets
        .filter((asset) => asset.kind === 'video')
        .map((asset) => asset.duration ?? 0)
  const totalVideoSeconds = visualDurations.reduce(
    (sum, value) => sum + value,
    0,
  )
  return totalVideoSeconds > LARGE_PROJECT_MAX_VIDEO_SECONDS
}

export function checkCandidates(run: Run, review: DraftReview): number[] {
  const duration = review.duration
  const starts = timelineLayout(run.draft)
    .clips.map((clip) => clip.start)
    .filter((start) => start > 0 && start < duration - 0.08)
  const cut = starts.length
    ? starts[Math.floor(starts.length / 2)]!
    : duration / 2
  const issueTimes = review.issues
    .slice(0, 5)
    .map(({ start, end }) => (start + end) / 2)
  const scenes = (run.draft.motionScenes ?? []).filter(
    (s) => s.anchor?.status !== 'lost',
  )
  // Bound the review batch on long projects; continuous draft review also covers all scenes.
  const motionTimes = scenes.slice(0, 8).flatMap((scene) => {
    const marker = scene.objects
      .flatMap((o) => o.markers)
      .map((m) => motionTimelineFrame(scene, m.frame))
      .find((frame) => frame !== null)
    return [
      scene.startFrame,
      marker ?? scene.startFrame + Math.floor(scene.durationFrames / 2),
      scene.startFrame + scene.durationFrames - 1,
    ].map((frame) => frame / MOTION_FPS)
  })
  return [
    ...new Set(
      [
        duration * 0.08,
        cut + 0.04,
        duration * 0.85,
        ...issueTimes,
        ...motionTimes,
      ].map(
        (time) =>
          Math.round(Math.max(0, Math.min(time, duration - 0.04)) * 1000) /
          1000,
      ),
    ),
  ]
}

export abstract class AnalysisLedgerMixin extends EditRunBase {
  /** Authenticated scope used for reading task media before the creative treatment is approved. */
  async source(
    sessionId: string,
    scope: string,
  ): Promise<
    VideoProjectResult & {
      transcriptionProvider: TranscriptionProvider
      generation: number
      runId: string
      treatmentApproved: boolean
      editingBrief?: SavedEditingBrief
      inventory?: Run['inventory']
      sourceAssetIds?: string[]
      coverage?: ReturnType<typeof visualCoverage>
      notesSummary?: SourceNotesSummary
      proposedReferencePlan?: EditTreatment['referencePlan']
    }
  > {
    const saved = await this.require(sessionId, scope)
    const { current, run, root } = saved
    if (!runningStates.has(run.state) && run.state !== 'paused')
      fail('当前精剪任务已结束。', 'edit_run_inactive')
    const signatures = await this.sourceFingerprints(saved)
    const required = new Set([
      ...(run.requiredSourceIds ?? run.draft.assets.map((asset) => asset.id)),
      ...run.draft.clips.map((clip) => clip.assetId),
    ])
    if ([...required].some((id) => run.fingerprint[id] !== signatures[id]))
      fail(
        '工作区素材在任务期间发生变化，请重新启动精剪。',
        'draft_asset_changed',
      )
    const noteTargets =
      run.requiredSourceIds ?? run.draft.assets.map((asset) => asset.id)
    const noteMarks = await fingerprints(
      root,
      run.draft.assets,
      sourceFileFingerprint,
    )
    const observedIds = await currentObservedSourceIds(
      run.base.projectId,
      root,
      noteMarks,
    )
    const missingNoteIds = noteTargets.filter((id) => !observedIds.has(id))
    return {
      ...current,
      project: run.draft,
      generation: run.generation,
      runId: run.runId,
      treatmentApproved: run.approved,
      editingBrief: run.editingBrief,
      proposedReferencePlan: !run.approved
        ? run.treatment?.referencePlan
        : undefined,
      inventory: run.inventory,
      sourceAssetIds: run.requiredSourceIds,
      coverage:
        run.visual &&
        visualCoverage(run.visual, run.draft, run.generation, run.review),
      notesSummary: {
        totalRequired: noteTargets.length,
        observedCount: noteTargets.length - missingNoteIds.length,
        missingCount: missingNoteIds.length,
        missingAssets: missingNoteIds.slice(0, 30).map((assetId) => {
          const asset = run.draft.assets.find((item) => item.id === assetId)
          return {
            assetId,
            displayName: asset?.displayName ?? assetId,
            kind: asset?.kind ?? 'video',
          }
        }),
        largeProject: isLargePrecisionProject(run),
      },
      transcriptionProvider: run.transcriptionProvider ?? 'whisper',
      missingAssetIds: run.draft.assets
        .map((asset) => asset.id)
        .filter((id) => !signatures[id]),
    }
  }
  async visualTarget(
    sessionId: string,
    scope: string,
    input: VisualTargetSource,
  ): Promise<VisualTarget> {
    if (input.from === 'draft') {
      const rendered = await this.reviewedPath(sessionId, scope)
      return {
        runId: rendered.runId,
        generation: rendered.generation,
        mediaPath: rendered.path,
        projectPath: rendered.projectPath,
        relativePath: rendered.relativePath,
        ffmpegPath: rendered.ffmpegPath,
        duration: rendered.duration,
        unread: rendered.unread,
        fingerprint: rendered.fingerprint,
        localScope: false,
        transcriptionProvider: rendered.transcriptionProvider,
      }
    }
    const { root, run, current } = await this.require(sessionId, scope)
    if (!runningStates.has(run.state))
      fail('当前精剪任务已暂停或结束。', 'edit_run_inactive')
    const asset = run.draft.assets.find(
      (item) => item.id === input.assetId && item.kind === 'video',
    )
    if (!asset) fail('请选择任务中的视频素材。', 'asset_not_found')
    const path = await taskMediaPath(root, asset)
    const fingerprint = await mediaFingerprint(
      root,
      asset,
      run.fingerprint[asset.id],
    )
    if (!path || !fingerprint || fingerprint !== run.fingerprint[asset.id])
      fail(
        '工作区素材在任务期间发生变化，请重新启动精剪。',
        'draft_asset_changed',
      )
    const { ffmpegPath } = await this.readyForRun(current, run)
    const duration =
      run.visual?.source[asset.id]?.duration ??
      asset.duration ??
      (await probeMedia(ffmpegPath, path)).duration
    if (!duration) fail('无法读取视频时长。', 'analysis_duration_missing')
    return {
      runId: run.runId,
      generation: run.generation,
      assetId: asset.id,
      sourceAsset: asset,
      mediaPath: path,
      projectPath: root,
      relativePath: asset.path,
      ffmpegPath,
      duration,
      unread: unreadVideoRanges(duration, run.visual?.source[asset.id]),
      fingerprint,
      localScope: run.visual?.local ?? false,
      transcriptionProvider: run.transcriptionProvider ?? 'whisper',
    }
  }
  async recordVisualCoverage(
    sessionId: string,
    scope: string,
    target: VisualTarget,
    start: number,
    end: number,
    requestedStart: number,
    requestedEnd: number,
    options?: {
      signal?: AbortSignal
      noFrames?: boolean
      heardSpeech?: boolean
    },
  ) {
    return this.locked(sessionId, async () => {
      const { signal, noFrames, heardSpeech } = options ?? {}
      signal?.throwIfAborted()
      const { run, root } = await this.require(sessionId, scope)
      this.assertRunId(run, target.runId)
      if (!runningStates.has(run.state))
        fail('当前精剪任务已暂停或结束。', 'edit_run_inactive')
      if (!run.visual) return undefined
      if (target.assetId) {
        const asset = run.draft.assets.find(
          (item) => item.id === target.assetId,
        )
        if (
          !asset ||
          (await mediaFingerprint(root, asset, run.fingerprint[asset.id])) !==
            target.fingerprint
        )
          fail(
            '工作区素材在任务期间发生变化，请重新启动精剪。',
            'draft_asset_changed',
          )
        const ledger = (run.visual.source[target.assetId] ??= {
          duration: target.duration,
          ranges: [],
          scope: run.visual.local ? [] : [{ start: 0, end: target.duration }],
        })
        if (run.visual.local)
          ledger.scope = mergeRanges([
            ...ledger.scope,
            { start: requestedStart, end: requestedEnd },
          ])
        if (noFrames)
          ledger.gaps = mergeRanges([...(ledger.gaps ?? []), { start, end }])
        else ledger.ranges = mergeRanges([...ledger.ranges, { start, end }])
        if (heardSpeech) run.sourceSpeechSeen = true
      } else {
        this.assertGeneration(run, target.generation)
        if (
          run.review?.fingerprint !== target.fingerprint ||
          !(await this.validPreview(root, run))
        )
          fail('草稿已重新渲染，请重新查看。', 'draft_not_reviewed')
        const ledger =
          run.visual.draft?.fingerprint === target.fingerprint
            ? run.visual.draft
            : {
                generation: target.generation,
                fingerprint: target.fingerprint,
                duration: target.duration,
                ranges: [],
                scope: [{ start: 0, end: target.duration }],
              }
        if (noFrames)
          ledger.gaps = mergeRanges([...(ledger.gaps ?? []), { start, end }])
        else ledger.ranges = mergeRanges([...ledger.ranges, { start, end }])
        run.visual.draft = ledger
      }
      signal?.throwIfAborted()
      await this.store.save(root, run)
      const coverage = visualCoverage(
        run.visual,
        run.draft,
        run.generation,
        run.review,
      )
      return target.assetId
        ? coverage.source.find((asset) => asset.assetId === target.assetId)
        : coverage.draft
    })
  }
  async draftSnapshot(sessionId: string, expectedRunId?: string) {
    const saved = await this.store.load(sessionId)
    if (!saved || (expectedRunId && saved.run.runId !== expectedRunId))
      return null
    const { run, current } = saved
    if (
      run.state === 'cancelled' ||
      isSupersededPausedRun(run, current.project)
    )
      return null
    return {
      runId: run.runId,
      generation: run.generation,
      state: run.state,
      revision: run.commitRevision,
      project: run.draft,
      currentProject: run.state === 'conflict' ? current.project : undefined,
      missingAssetIds: run.draft.assets
        .filter(
          (asset) =>
            !run.fingerprint[asset.id] ||
            current.missingAssetIds?.includes(asset.id),
        )
        .map((asset) => asset.id),
      change: run.change,
      coverage:
        run.visual &&
        visualCoverage(run.visual, run.draft, run.generation, run.review),
    }
  }
  /** Signed progress for the current conversation route. No media, paths or transcript text. */
  async compactionState(sessionId: string, scope: string) {
    const saved = await this.optionalHistory(sessionId)
    if (!saved) return undefined
    const { run, current } = saved
    if (
      !runningStates.has(run.state) ||
      run.recipient.scope !== scope ||
      this.options.recipient(sessionId)?.scope !== scope
    )
      return undefined
    const review =
      run.review?.generation === run.generation ? run.review : undefined
    const ranges = (values: readonly { start: number; end: number }[]) =>
      mergeRanges(values).map(({ start, end }) => [start, end])
    return {
      runId: run.runId,
      generation: run.generation,
      revision: current.project.revision,
      baseRevision: run.base.revision,
      state: run.state,
      sourceCoverage: Object.entries(run.visual?.source ?? {})
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([assetId, entry]) => {
          const { noPicture } = visualProgress(entry)
          return {
            assetId,
            read: ranges(entry.ranges),
            ...(noPicture?.length ? { noPicture: ranges(noPicture) } : {}),
          }
        }),
      draftRead:
        review &&
        run.visual?.draft?.fingerprint === review.fingerprint &&
        run.visual?.draft?.generation === run.generation
          ? ranges(run.visual.draft.ranges)
          : [],
      checkedFrames: [...(review?.checkedFrames ?? [])].sort((a, b) => a - b),
      targets: review?.targets ?? [],
      captionTargets: review?.captions?.targets ?? [],
    }
  }
  async productionArtifacts(
    sessionId: string,
    scope: string,
  ): Promise<DiscoveredProductionArtifact[]> {
    const { root, run } = await this.require(sessionId, scope)
    return discoverProductionArtifacts(root, run.base.projectId)
  }

  async references(sessionId: string, scope: string): Promise<string[]> {
    const { root, run } = await this.require(sessionId, scope)
    const [files, artifacts] = await Promise.all([
      workspaceInputs(root),
      discoverProductionArtifacts(root, run.base.projectId),
    ])
    return editingReferences(
      files,
      artifacts.map((entry) => entry.path),
    )
  }

  async reference(sessionId: string, scope: string, name: string) {
    const [available, artifacts] = await Promise.all([
      this.references(sessionId, scope),
      this.productionArtifacts(sessionId, scope),
    ])
    if (!available.includes(name))
      fail(
        available.length
          ? `找不到参考资料「${name}」。当前可用 referenceFiles：${available.join('、')}。`
          : `找不到参考资料「${name}」。当前工程没有可读取的参考资料，请传 {} 获取素材清单。`,
        'edit_reference_missing',
      )
    const { root } = await this.require(sessionId, scope)
    const path = await safeWorkspaceFile(root, name)
    if (!path) fail('参考资料不在当前工作区。', 'edit_reference_invalid')
    const info = await lstat(path)
    if (!info.isFile() || info.size > 1024 * 1024)
      fail('参考文件不可读或超过大小限制。', 'edit_reference_invalid')
    const text = await readRegular(path)
    const artifact = artifacts.find((entry) => entry.path === name)
    const format = artifact?.format ?? inferArtifactFormat(name) ?? 'text'
    return {
      reference: name,
      format,
      ...(artifact
        ? {
            role: artifact.role,
            status: artifact.status,
            ...(artifact.revision !== undefined
              ? { revision: artifact.revision }
              : {}),
            source: artifact.source,
          }
        : {}),
      text: text?.slice(0, 12_000) ?? '',
      truncated: (text?.length ?? 0) > 12_000,
    }
  }
  protected async applyEditingBatch(
    saved: Saved,
    commands: readonly VideoProjectCommand[],
  ) {
    const project = saved.run.draft
    if (commands.some((command) => command.type === 'setReferencePlan'))
      fail(
        '请通过 video_propose_treatment 提交或调整参考计划。',
        'edit_reference_scope',
      )
    if (saved.run.treatment?.referencePlan)
      await requireReferenceVideo(
        saved.root,
        project,
        saved.run.treatment.referencePlan,
      )
    const fps = await readProjectOutputFps(saved.root, project.projectId)
    if (
      !project.subtitles.length ||
      !commands.some((c) => c.type === 'assembleRoughCut')
    )
      return {
        ...applyDraftCommands(project, commands, undefined, fps),
        captionWarnings: [] as string[],
      }
    const ids = [...new Set(project.clips.map((c) => c.assetId))]
    const evidence =
      (await this.options.projects.transcripts?.(
        { ...saved.current, project },
        ids,
      )) ?? new Map()
    const warnings: string[] = []
    const result = applyDraftCommands(
      project,
      commands,
      (before, after) =>
        remapNarrativeCaptions(before, after, evidence, warnings),
      fps,
    )
    return {
      ...result,
      captionWarnings: commands.some((c) => c.type === 'replaceSubtitles')
        ? []
        : warnings,
    }
  }
  async noteSourceSpeech(sessionId: string, scope: string): Promise<void> {
    await this.locked(sessionId, async () => {
      const { run, root } = await this.require(sessionId, scope)
      if (run.sourceSpeechSeen || !runningStates.has(run.state)) return
      run.sourceSpeechSeen = true
      await this.store.save(root, run)
    })
  }
  async recordSourceEvidence(
    sessionId: string,
    scope: string,
    runId: string,
    assetId: string,
    ranges: readonly Omit<SourceEvidence, 'id' | 'assetId'>[],
    signal?: AbortSignal,
  ): Promise<SourceEvidence[]> {
    if (!ranges.length) return []
    return this.locked(sessionId, async () => {
      const { root, run } = await this.require(sessionId, scope)
      this.assertRunId(run, runId)
      signal?.throwIfAborted()
      if (!runningStates.has(run.state))
        fail('当前精剪任务已暂停或结束。', 'edit_run_inactive')
      const asset = run.draft.assets.find((item) => item.id === assetId)
      if (
        !asset ||
        !run.fingerprint[assetId] ||
        (await mediaFingerprint(root, asset, run.fingerprint[asset.id])) !==
          run.fingerprint[assetId]
      )
        fail('素材已经变化，请重新读取。', 'draft_asset_changed')
      const recorded = (run.sourceEvidence ??= [])
      const total = recorded.length
      const confirmed = ranges.map(({ kind, start, end }) => {
        const prior = recorded.find(
          (entry) =>
            entry.assetId === assetId &&
            entry.kind === kind &&
            entry.start === start &&
            entry.end === end,
        )
        if (prior) return prior
        const receipt = { id: randomUUID(), assetId, kind, start, end }
        recorded.push(receipt)
        return receipt
      })
      signal?.throwIfAborted()
      if (recorded.length !== total) {
        run.sourceEvidence = recorded.slice(-12_000)
        await this.store.save(root, run, false)
      }
      return confirmed
    })
  }
  async captionTerms(
    sessionId: string,
    scope: string,
    assetIds: Set<string>,
    cues: readonly TranscriptSegment[],
  ) {
    const { run, root } = await this.require(sessionId, scope)
    const marks = await fingerprints(
      root,
      run.draft.assets,
      sourceFileFingerprint,
    )
    const clips = run.draft.clips.filter(
      (clip) => assetIds.has(clip.assetId) && !clip.muted && clip.volume > 0,
    )
    return captionTermChecks(run.base.projectId, root, marks, clips, cues)
  }

  async readSourceNotes(
    sessionId: string,
    scope: string,
    query: SourceNoteQuery,
  ) {
    const { run, root } = await this.require(sessionId, scope)
    const marks = await fingerprints(
      root,
      run.draft.assets,
      sourceFileFingerprint,
    )
    return querySourceNotes(run.base.projectId, root, marks, query)
  }
  async saveSourceNotes(
    sessionId: string,
    scope: string,
    drafts: readonly SourceNoteInput[],
    signal?: AbortSignal,
  ) {
    return this.locked(sessionId, async () => {
      const { run, root, current } = await this.require(sessionId, scope)
      if (!runningStates.has(run.state))
        fail('当前精剪任务已暂停或结束。', 'edit_run_inactive')
      const assets = new Map(run.draft.assets.map((asset) => [asset.id, asset]))
      const receipts = new Map(
        (run.sourceEvidence ?? []).map((entry) => [entry.id, entry]),
      )
      const marks = await fingerprints(
        root,
        run.draft.assets,
        sourceFileFingerprint,
      )
      const normalizeRange = <
        T extends { assetId: string; start: number; end: number },
      >(
        range: T,
        label: string,
      ): T => {
        const asset = assets.get(range.assetId)
        if (!asset || !marks[range.assetId] || !run.fingerprint[range.assetId])
          fail(
            `${label}：素材 ID「${range.assetId}」不可用或未在当前工程中。请先调用 video_analyze_workspace({}) 核对真实素材 ID。`,
            'source_note_asset_unavailable',
          )
        const duration =
          run.visual?.source[asset.id]?.duration ?? asset.duration
        if (asset.kind === 'image') {
          if (range.start !== 0 || range.end !== 0)
            fail(
              `${label}（${asset.displayName}）：静态图片的源素材时间范围必须为 0–0 秒。`,
              'source_note_range_invalid',
            )
          return range
        }
        let end = range.end
        if (
          duration !== null &&
          range.start < duration &&
          end > duration &&
          end <= duration + DURATION_ROUNDING_TOLERANCE_SECONDS
        ) {
          end = duration
        }
        if (end <= range.start || (duration !== null && end > duration + 0.02))
          fail(
            `${label}（${asset.displayName}, ${asset.id}）：时间区间 ${range.start}–${range.end}s 超出素材实际时长${duration !== null ? ` ${duration.toFixed(3)}s` : ''}。`,
            'source_note_range_invalid',
          )
        return end === range.end ? range : { ...range, end }
      }
      const overlaps = (
        receipt: SourceEvidence,
        range: { assetId: string; start: number; end: number },
      ) =>
        receipt.assetId === range.assetId &&
        receipt.start <= range.end &&
        receipt.end >= range.start
      const notes = drafts.map((rawNote, index) => {
        const noteLabel = `notes[${index}]`
        const normalizedNote = normalizeRange(rawNote, noteLabel)
        const normalizedRetakes = normalizedNote.retakes?.map(
          (retake, retakeIndex) =>
            normalizeRange(retake, `${noteLabel}.retakes[${retakeIndex}]`),
        )
        const note =
          normalizedRetakes !== undefined
            ? { ...normalizedNote, retakes: normalizedRetakes }
            : normalizedNote
        const assetName = assets.get(note.assetId)?.displayName ?? note.assetId
        const ranges = [note, ...(note.retakes ?? [])]
        const evidence = (note.evidence ?? []).map(({ id, kind }) => {
          const receipt = receipts.get(id)
          if (!receipt)
            fail(
              `${noteLabel}（${assetName}）：找不到本轮证据回执 ID「${id}」。请直接引用本轮 video_analyze_workspace / video_read_video / video_read_evidence 返回的 sourceEvidence.id，切勿沿用旧轮次或自行拼接 ID。`,
              'source_note_evidence_required',
            )
          if (receipt.kind !== kind)
            fail(
              `${noteLabel}（${assetName}）：证据「${id}」类型为 ${receipt.kind}，与传入的 ${kind} 不符。`,
              'source_note_evidence_required',
            )
          if (!ranges.some((range) => overlaps(receipt, range)))
            fail(
              `${noteLabel}（${assetName}）：证据「${id}」时间区间（${receipt.start.toFixed(2)}–${receipt.end.toFixed(2)}s）与笔记区间（${note.start}–${note.end}s）无交集。`,
              'source_note_evidence_required',
            )
          return receipt
        })
        if (note.provenance === 'user-provided') {
          if (!note.userQuote || !run.brief.includes(note.userQuote))
            fail(
              `${noteLabel}（${assetName}）：用户补充须引用本轮用户原话（userQuote）。`,
              'source_note_user_quote_required',
            )
        } else if (
          note.provenance === 'observed' &&
          !ranges.every((range) =>
            evidence.some((receipt) => overlaps(receipt, range)),
          )
        ) {
          fail(
            `${noteLabel}（${assetName}）：observed 记录的每个观察区间和重录对照区间都须提供与该区间有交集的本轮证据回执。`,
            'source_note_evidence_required',
          )
        }
        return {
          ...note,
          evidence,
          fingerprint: marks[note.assetId]!,
          relatedFingerprints: Object.fromEntries(
            (note.retakes ?? []).map(({ assetId }) => [
              assetId,
              marks[assetId]!,
            ]),
          ),
        }
      })
      await this.assertSources({ run, root, current })
      for (const assetId of new Set(
        drafts.flatMap((note) => [
          note.assetId,
          ...(note.retakes ?? []).map((retake) => retake.assetId),
        ]),
      )) {
        if (
          (await mediaFingerprint(
            root,
            assets.get(assetId)!,
            run.fingerprint[assetId],
          )) !== run.fingerprint[assetId]
        )
          fail('素材已经变化，请复核后记录。', 'draft_asset_changed')
      }
      signal?.throwIfAborted()
      const saved = await persistSourceNotes(run.base.projectId, root, notes)
      run.sourceNoteCount = (run.sourceNoteCount ?? 0) + saved.length
      await this.store.save(root, run, false)
      return saved
    })
  }
  protected async assertSourceNotes(
    root: string,
    run: Run,
    assetIds: readonly string[],
  ): Promise<void> {
    if (!assetIds.length) return
    const marks = await fingerprints(
      root,
      run.draft.assets,
      sourceFileFingerprint,
    )
    const observed = await currentObservedSourceIds(
      run.base.projectId,
      root,
      marks,
    )
    const unread = assetIds.filter((assetId) => !observed.has(assetId))
    if (unread.length) {
      const listed = unread
        .slice(0, 12)
        .map((id) => {
          const name =
            run.draft.assets.find((asset) => asset.id === id)?.displayName ?? id
          return `${name} (${id})`
        })
        .join('、')
      const suffix =
        unread.length > 12
          ? ` 等共 ${unread.length} 项`
          : `（共 ${unread.length} 项）`
      fail(
        `请先读取素材并用 video_record_source_notes 保存观察：${listed}${suffix}。`,
        'source_notes_required',
      )
    }
  }
  protected assertLocalVisualCoverage(run: Run, candidate: VideoProject) {
    if (!run.visual) return
    const checkEdits = run.visual.local || isLargePrecisionProject(run)
    if (!checkEdits) return
    const unseen = unreadSourceEdits(run.draft, candidate, run.visual)[0]
    if (unseen)
      fail(
        `请先用 video_read_video 查看「${unseen.name}」(${unseen.assetId}) 源画面 ${unseen.start.toFixed(3)}–${unseen.end.toFixed(3)} 秒，再写入时间线。`,
        'source_visual_coverage_required',
      )
    if (
      run.visual.local &&
      Object.values(run.visual.source).some(
        (asset) => visualProgress(asset).unread.length,
      )
    )
      fail('请继续查看设定的返修区间。', 'source_visual_coverage_required')
  }
  protected async assertLocalSourceNotes(
    root: string,
    run: Run,
    candidate: VideoProject,
  ) {
    if ((!run.visual?.local && !isLargePrecisionProject(run)) || !run.inventory)
      return
    const before = new Map(run.draft.clips.map((clip) => [clip.id, clip]))
    const after = new Map(candidate.clips.map((clip) => [clip.id, clip]))
    const touched = new Set<string>()
    for (const clips of [before, after]) {
      const other = clips === before ? after : before
      for (const [id, clip] of clips) {
        const previous = other.get(id)
        if (
          !previous ||
          previous.assetId !== clip.assetId ||
          previous.sourceIn !== clip.sourceIn ||
          previous.sourceOut !== clip.sourceOut ||
          previous.speed !== clip.speed
        )
          touched.add(clip.assetId)
      }
    }
    await this.assertSourceNotes(root, run, [...touched])
  }
  protected assertSourceScope(
    run: Run,
    commands: readonly VideoProjectCommand[],
    candidate: VideoProject,
  ) {
    const excluded = new Set(run.treatment?.excludedAssetIds ?? [])
    if (!run.requiredSourceIds && !excluded.size) return
    const allowed = new Set(
      (
        run.requiredSourceIds ?? run.draft.assets.map((asset) => asset.id)
      ).filter((id) => !excluded.has(id)),
    )
    // A library original chosen for this approved draft is a newly supplied edit ingredient.
    // Existing out-of-scope sources and explicitly excluded assets retain their original scope.
    const baseIds = new Set(run.base.assets.map((asset) => asset.id))
    for (const asset of run.draft.assets) {
      if (
        asset.libraryResourceId &&
        !baseIds.has(asset.id) &&
        !excluded.has(asset.id) &&
        run.fingerprint[asset.id] === 'sha256:' + asset.libraryResourceId
      )
        allowed.add(asset.id)
    }
    for (const asset of candidate.assets) {
      const sha =
        asset.origin?.kind === 'generated' &&
        asset.origin.provider === 'Cutroom'
          ? asset.origin.sha256
          : undefined
      if (
        sha &&
        !baseIds.has(asset.id) &&
        !excluded.has(asset.id) &&
        run.fingerprint[asset.id] === 'sha256:' + sha &&
        candidate.production?.pilots.some((p) => p.sha256 === sha && p.clipId)
      )
        allowed.add(asset.id)
    }
    const previousClips = new Map(
      run.draft.clips.map((clip) => [clip.id, clip]),
    )
    const blocked = (assetId?: string) =>
      fail(
        assetId && excluded.has(assetId)
          ? '该素材已在已确认方案中被排除，如需使用请先调整剪辑方案。'
          : '该素材不在本轮确认的剪辑范围内。',
        'source_outside_edit_scope',
      )
    for (const command of commands) {
      if (command.type === 'addClip' && !allowed.has(command.assetId))
        blocked(command.assetId)
      if (command.type === 'replaceClipRanges') {
        const target = previousClips.get(command.clipId)
        if (target && !allowed.has(target.assetId)) blocked(target.assetId)
      }
    }
    for (const clip of candidate.clips) {
      if (allowed.has(clip.assetId)) continue
      const contains = (previous: typeof clip) =>
        previous.assetId === clip.assetId &&
        clip.sourceIn >= previous.sourceIn - 1e-6 &&
        clip.sourceOut <= previous.sourceOut + 1e-6
      const previous = previousClips.get(clip.id)
      if (!(previous ? contains(previous) : run.draft.clips.some(contains)))
        blocked(clip.assetId)
    }
  }
}
