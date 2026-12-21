import type {
  ProductionReviewOptions,
  ProductionStageResult,
} from '../production/staging'
import { randomUUID } from 'node:crypto'
import { EmperorError } from '../../errors'
import { probeMedia } from '../analysis/media-process'
import {
  projectBriefMarkdown,
  readEditingBrief,
  saveEditingBrief,
} from '../editing-brief'
import { verifyRetakeAnchor } from '../speech-audit'
import {
  compareNarrative,
  type ConfirmNarrative,
  type NarrativePageRequest,
  type ProtectedSection,
} from '../narrative-review'
import { currentDirection, checkDirection, guardDraft } from '../review/tasks'
import { mergeDirectionReview } from '../review/direction'
import { backwardSeams } from '../narrative-audit'
import { assertReferenceEdit } from '../reference-plan-edits'
import { requireReferenceVideo } from '../reference-plan-files'
import {
  isGeneratedDraftAsset,
  libraryAssetInUse,
} from '../generation-location'
import { mediaPlacements } from '../media-placements'
import { workspaceMediaInventory } from '../workspace-inputs'
import {
  currentObservedSourceIds,
  sourceFileFingerprint,
} from '../source-notes'
import {
  describeDraftChange,
  equalsTimeline,
  visualProgress,
} from '../draft-observation'
import { resolveCaptionStyle } from '../timeline'
import {
  fail,
  fingerprints,
  mediaFingerprint,
  taskMediaPath,
} from './run-files'
import { reviewLimit, runningStates, show } from './state-machine'
import { AnalysisLedgerMixin, isLargePrecisionProject } from './analysis-ledger'
import type { TranscriptSegment } from '../analysis/captions'
import type { MotionScene } from '../motion'
import type {
  VideoProject,
  VideoProjectCommand,
  VideoProjectResult,
} from '../types'
import type {
  EditDraftStage,
  EditRunMode,
  EditRunStatus,
  EditTreatment,
  Run,
  Saved,
} from './run-record'

type ProductionCandidate = { runId: string; project: VideoProject }

export abstract class DraftLifecycleMixin extends AnalysisLedgerMixin {
  async create(
    sessionId: string,
    brief: string,
    mode: EditRunMode = 'new',
    managed = false,
  ): Promise<EditRunStatus> {
    return this.locked(sessionId, async () => {
      const previous =
        mode === 'new'
          ? await this.optionalHistory(sessionId)
          : await this.store.load(sessionId)
      if (
        this.workers.has(sessionId) ||
        previous?.run.writeIntent ||
        (previous && runningStates.has(previous.run.state))
      )
        fail('这个工程已有精剪任务在运行。', 'edit_run_active')
      const current =
        previous?.current ?? (await this.options.projects.inspect(sessionId))
      const recipient = this.options.recipient(sessionId)
      if (!recipient)
        fail(
          '自主精剪需要配置支持图片和工具调用的模型。',
          'edit_run_vision_required',
        )
      const { ffmpegPath, transcriptionProvider = 'whisper' } =
        await this.options.ready(current, brief)
      let previousProposal: EditTreatment | undefined
      if (mode === 'revise_treatment') {
        const prior = previous?.run
        previousProposal = prior?.lastProposedTreatment ?? prior?.treatment
        if (
          !prior ||
          !['paused', 'blocked', 'cancelled'].includes(prior.state) ||
          prior.approved ||
          !previousProposal
        )
          fail('没有等待修改的剪辑思路。', 'edit_treatment_unavailable')
        if (prior.recipient.scope !== recipient.scope)
          fail('模型已变化，请以当前模型新建任务。', 'edit_run_route_changed')
        if (
          (prior.transcriptionProvider ?? 'whisper') !== transcriptionProvider
        )
          fail(
            '转写引擎已变化，请切回原引擎或新建任务。',
            'transcription_provider_changed',
          )
        brief =
          `${prior.brief}\n对上一次剪辑思路的最新修改要求：${brief}`.slice(
            -12000,
          )
        // Reuse evidence only while the original project base is still current.
        if (
          prior.state !== 'cancelled' &&
          current.project.revision === prior.base.revision
        ) {
          prior.brief = brief
          prior.lastProposedTreatment = previousProposal
          delete prior.treatment
          prior.state = 'analyzing'
          prior.message = '正在按反馈调整剪辑思路。'
          prior.editingBrief =
            (await readEditingBrief(current.projectPath)) ?? undefined
          delete prior.pendingEditingBrief
          await this.store.save(current.projectPath, prior)
          return show(prior)
        }
      }
      const inventory = this.options.inventory
        ? await workspaceMediaInventory(current)
        : undefined
      const requestedPaths = new Set(
        brief.split(/\r?\n/).flatMap((line) => {
          const path = /^\s*(?:使用素材|Source)\s*[:：]\s*(.+?)\s*$/iu.exec(
            line,
          )?.[1]
          return path ? [path.replace(/^[`"“]|[`"”]$/gu, '')] : []
        }),
      )
      const registeredPaths = new Set(
        (inventory?.sources ?? current.project.assets).map(
          (asset) => asset.path,
        ),
      )
      const discovered =
        (await this.options.inventory?.(current, ffmpegPath, [
          ...[...requestedPaths].filter((path) => !registeredPaths.has(path)),
        ])) ?? []
      const assets = [...current.project.assets, ...discovered]
      const signatures = await fingerprints(current.projectPath, assets)
      const draft = { ...current.project, assets }
      const scopedRevision = mode === 'revision'
      const originals = [
        ...(inventory?.sources ?? current.project.assets),
        ...discovered,
      ].filter((asset) => signatures[asset.id])
      const explicitlyScoped = originals.filter((asset) =>
        requestedPaths.has(asset.path),
      )
      if (explicitlyScoped.length !== requestedPaths.size)
        fail('指定的原素材不存在或已离线。', 'workspace_source_unavailable')
      if (
        !managed &&
        assets.length > 0 &&
        !current.project.motionScenes?.length &&
        Object.keys(signatures).length === 0 &&
        !inventory?.unresolved.length
      )
        fail(
          '工程素材已离线。请重新定位素材后再开始精剪。',
          'edit_run_no_media',
        )
      const taskSources = explicitlyScoped.length ? explicitlyScoped : originals
      const visual: Run['visual'] = this.options.requireVisualCoverage
        ? { local: scopedRevision, source: {} }
        : undefined
      if (visual && !scopedRevision) {
        for (const asset of taskSources) {
          if (asset.kind !== 'video' || !signatures[asset.id]) continue
          const path = await taskMediaPath(current.projectPath, asset)
          if (!path) continue
          const duration =
            asset.duration ?? (await probeMedia(ffmpegPath, path)).duration
          if (!duration)
            fail(
              '无法读取视频时长，请重新定位素材。',
              'analysis_duration_missing',
            )
          visual.source[asset.id] = {
            duration,
            ranges: [],
            scope: [{ start: 0, end: duration }],
          }
        }
      }
      const inherited =
        mode === 'revision' &&
        previous?.run.state === 'delivered' &&
        !previous.run.restored
          ? previous.run.treatment
          : undefined
      if (mode === 'revision' && !inherited)
        fail('先完成一次精剪，再发起局部返修。', 'edit_revision_unavailable')
      const run: Run = {
        runId: randomUUID(),
        sessionId,
        ...(managed
          ? {
              permission: 'managed' as const,
              previousFilm: await this.store.filmPointer(current.projectPath),
            }
          : {}),
        brief,
        state: inherited ? 'repairing' : 'analyzing',
        message: inherited
          ? '正在分析局部返修要求。'
          : '正在理解素材和剪辑要求。',
        approved: Boolean(inherited),
        recipient,
        treatment: inherited,
        ...(previousProposal
          ? { lastProposedTreatment: previousProposal }
          : {}),
        editingBrief:
          (await readEditingBrief(current.projectPath)) ?? undefined,
        inventory: inventory && {
          outputs: inventory.outputs,
          unresolved: inventory.unresolved.filter(
            (candidate) =>
              !discovered.some((asset) => asset.path === candidate.path),
          ),
        },
        requiredSourceIds:
          this.options.inventory &&
          taskSources.length > 0 &&
          (!scopedRevision || explicitlyScoped.length > 0)
            ? taskSources.map((asset) => asset.id)
            : undefined,
        transcriptionProvider,
        base: current.project,
        draft,
        generation: 0,
        reviewCount: 0,
        fingerprint: signatures,
        visual,
      }
      await this.store.create(current.projectPath, run)
      this.opened.add(sessionId)
      this.store.notifyDraft(run)
      return show(run)
    })
  }
  async narrativePage(
    sessionId: string,
    scope: string,
    request: NarrativePageRequest,
  ) {
    await this.require(sessionId, scope)
    return this.narrative.read(sessionId, request)
  }
  async treatmentNarrative(
    sessionId: string,
    scope: string,
    treatment: EditTreatment,
  ) {
    if (!treatment.beats?.length) return
    const saved = await this.require(sessionId, scope)
    const commands: VideoProjectCommand[] = [
      {
        type: 'assembleRoughCut',
        beats: treatment.beats.map((beat) => ({
          assetId: beat.assetId,
          sourceIn: beat.sourceIn,
          sourceOut: beat.sourceOut,
        })),
        allowNonLinear: Boolean(
          treatment.allowNonLinear || treatment.coldOpenHook,
        ),
      },
    ]
    const { project, captionWarnings } = await this.applyEditingBatch(
      saved,
      commands,
    )
    return this.narrative.preview(
      sessionId,
      await this.narrativeFor(
        saved,
        project,
        commands,
        undefined,
        treatment,
        captionWarnings,
      ),
    )
  }
  async propose(
    sessionId: string,
    scope: string,
    treatment: EditTreatment,
    expectedGeneration?: number,
  ): Promise<EditRunStatus> {
    return this.locked(sessionId, async () => {
      const { root, run, current } = await this.require(sessionId, scope)
      this.assertGeneration(run, expectedGeneration)
      const storedEnabled = Boolean(current.motionEnabled)
      treatment = {
        ...treatment,
        ...(treatment.referencePlan &&
        !treatment.referencePlan.dimensions.includes('captions')
          ? { captionPolicy: 'locked' as const }
          : {}),
      }
      if (
        run.state !== 'analyzing' &&
        !(run.state === 'repairing' && run.generation === 0)
      )
        fail('当前阶段不能重新提交剪辑思路。', 'edit_run_wrong_stage')
      const knownAssetIds = new Set(run.draft.assets.map((asset) => asset.id))
      const excluded = new Set(treatment.excludedAssetIds ?? [])
      for (const excludedId of excluded) {
        if (!knownAssetIds.has(excludedId))
          fail(
            `excludedAssetIds 包含不存在的素材 ID：${excludedId}。请先调用 video_analyze_workspace({}) 核对真实素材 ID。`,
            'invalid_excluded_asset',
          )
      }
      const largeProject = isLargePrecisionProject(run)
      if (run.requiredSourceIds) {
        if (!run.requiredSourceIds.length)
          fail(
            '先确认本轮原素材。未归类的文件可通过「使用素材：相对路径」指定。',
            'edit_run_no_media',
          )
        const activeSourceIds = run.requiredSourceIds.filter(
          (id) => !excluded.has(id),
        )
        if (!activeSourceIds.length)
          fail(
            'excludedAssetIds 排除了全部素材，没有可剪辑的源素材。',
            'edit_run_no_media',
          )
        if (!largeProject) {
          await this.assertSourceNotes(root, run, activeSourceIds)
        } else {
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
          if (!activeSourceIds.some((id) => observed.has(id))) {
            await this.assertSourceNotes(root, run, activeSourceIds)
          }
          const anchorAssetIds = [
            ...new Set(
              (treatment.speechAnchors ?? [])
                .map((anchor) => anchor.assetId)
                .filter((id) => activeSourceIds.includes(id)),
            ),
          ]
          if (anchorAssetIds.length) {
            await this.assertSourceNotes(root, run, anchorAssetIds)
          }
        }
      }
      if (run.visual && !largeProject) {
        const unreadEntries = Object.entries(run.visual.source)
          .filter(([assetId]) => !excluded.has(assetId))
          .map(([assetId, asset]) => ({
            assetId,
            name:
              run.draft.assets.find((item) => item.id === assetId)
                ?.displayName ?? assetId,
            unread: visualProgress(asset).unread,
          }))
          .filter((entry) => entry.unread.length > 0)
        if (unreadEntries.length) {
          const detail = unreadEntries
            .slice(0, 10)
            .map(
              (entry) =>
                `${entry.name} (${entry.assetId}: ${entry.unread[0]!.start.toFixed(2)}–${entry.unread[0]!.end.toFixed(2)}s)`,
            )
            .join('、')
          const suffix =
            unreadEntries.length > 10
              ? ` 等共 ${unreadEntries.length} 个视频`
              : `（共 ${unreadEntries.length} 个视频）`
          fail(
            `请用 video_read_video 补读任务范围内的源视频：${detail}${suffix}。`,
            'source_visual_coverage_required',
          )
        }
      }
      if (
        run.transcriptionProvider === 'fun-asr' &&
        run.sourceSpeechSeen &&
        !treatment.speechAnchors?.length
      )
        fail(
          '请根据原始转写标注必须保留的原声区间（speechAnchors）。',
          'speech_anchors_required',
        )
      for (const anchor of treatment.speechAnchors ?? []) {
        const asset = run.draft.assets.find(
          (item) => item.id === anchor.assetId,
        )
        if (
          !asset ||
          excluded.has(asset.id) ||
          asset.kind === 'image' ||
          (asset.duration !== null && anchor.end > asset.duration + 0.02)
        )
          fail(
            '保留的原声区间必须来自可用且未排除的素材。',
            'invalid_speech_anchor',
          )
      }
      if (treatment.referencePlan)
        await requireReferenceVideo(root, run.draft, treatment.referencePlan)
      run.approved = false
      run.treatment = treatment
      run.motionEnabledAtProposal = storedEnabled
      run.lastProposedTreatment = treatment
      delete run.pendingEditingBrief
      const proposed =
        treatment.projectBrief ??
        (!run.editingBrief
          ? {
              goal: treatment.summary,
              mustKeep: treatment.mustKeep,
              cutRules: '保持原片表达顺序，按已确认范围处理重录、口误和停顿。',
              pacing: treatment.pacing,
              picture: treatment.picture,
              audio: '保留表达完整的原声，按成片回放检查剪口。',
              captions:
                treatment.captionPolicy === 'locked'
                  ? '保留现有字幕样式。'
                  : '依成片检查字幕可读性与画面遮挡。',
            }
          : undefined)
      if (proposed) {
        const markdown = projectBriefMarkdown(proposed)
        if (markdown !== run.editingBrief?.markdown)
          run.pendingEditingBrief = {
            revision: (run.editingBrief?.revision ?? 0) + 1,
            markdown,
          }
      }
      run.state = 'awaiting_approval'
      run.message = '等待确认剪辑思路。'
      await this.store.save(root, run)
      return show(run)
    })
  }
  async adjustSpeechAnchor(
    sessionId: string,
    scope: string,
    input: {
      runId: string
      generation: number
      assetId: string
      start: number
      end: number
      cleanStart: number
    },
    words: readonly TranscriptSegment[],
    signal?: AbortSignal,
  ) {
    return this.locked(sessionId, async () => {
      const saved = await this.require(sessionId, scope)
      const { run, root } = saved
      this.assertRunId(run, input.runId)
      this.assertApproved(run)
      this.assertGeneration(run, input.generation)
      const anchors = run.treatment?.speechAnchors
      const index =
        anchors?.findIndex(
          (a) =>
            a.assetId === input.assetId &&
            a.start === input.start &&
            a.end === input.end,
        ) ?? -1
      if (!anchors || index < 0)
        fail(
          '未找到与素材和起止时间完全匹配的已批原声锚点。',
          'speech_anchor_missing',
        )
      const actual = await this.sourceFingerprints(saved)
      if (
        !actual[input.assetId] ||
        actual[input.assetId] !== run.fingerprint[input.assetId]
      )
        fail('源素材已更改，请重新核对转写。', 'draft_asset_changed')
      const verified = verifyRetakeAnchor(
        anchors[index]!,
        input.cleanStart,
        words,
      )
      signal?.throwIfAborted()
      const audit = {
        ...verified,
        at: new Date().toISOString(),
        generation: run.generation,
      }
      run.anchorAdjustments = [...(run.anchorAdjustments ?? []), audit]
      anchors[index] = verified.after
      // An anchor changes the review contract even though the timeline pixels stay identical.
      // Replace a rendered report for this generation without consuming an extra repair pass.
      if (run.review?.generation === run.generation)
        run.reviewCount = Math.max(0, run.reviewCount - 1)
      run.generation++
      delete run.review
      if (run.visual) delete run.visual.draft
      await this.store.save(root, run)
      return { generation: run.generation, adjustment: audit }
    })
  }
  async reviseProposal(
    sessionId: string,
    runId: string,
    feedback: string,
  ): Promise<void> {
    await this.locked(sessionId, async () => {
      const { root, run } = await this.require(sessionId)
      if (run.runId !== runId || run.state !== 'awaiting_approval')
        fail('这次剪辑思路已经失效。', 'edit_run_wrong_stage')
      run.brief += `
对上一次剪辑思路的修改要求：${feedback}`
      run.state = 'analyzing'
      run.lastProposedTreatment = run.treatment ?? run.lastProposedTreatment
      delete run.treatment
      run.message = '正在按反馈调整剪辑思路。'
      delete run.pendingEditingBrief
      await this.store.save(root, run)
    })
  }

  async decide(
    sessionId: string,
    runId: string,
    outcome: string,
    reviewedStructure?: string,
  ): Promise<EditRunStatus> {
    return this.locked(sessionId, async () => {
      const { root, run } = await this.require(sessionId)
      if (run.runId !== runId || run.state !== 'awaiting_approval')
        fail('这次剪辑思路已经失效。', 'edit_run_wrong_stage')
      if (reviewedStructure && outcome === 'allowed-once') {
        const actual =
          run.treatment &&
          (await this.treatmentNarrative(
            sessionId,
            run.recipient.scope,
            run.treatment,
          ))
        if (actual?.proposalId !== reviewedStructure) {
          run.state = 'analyzing'
          run.lastProposedTreatment = run.treatment
          delete run.treatment
          delete run.pendingEditingBrief
          run.message = '确认期间草稿或素材证据已变化，请重新预演方案。'
          await this.store.save(root, run)
          fail(run.message, 'narrative_preview_required')
        }
        run.signedStructure = reviewedStructure
      }
      if (outcome === 'allowed-once' && run.treatment?.referencePlan)
        await requireReferenceVideo(
          root,
          run.draft,
          run.treatment.referencePlan,
        )
      if (outcome === 'allowed-once' && run.pendingEditingBrief) {
        run.editingBriefApproved = true
        await this.store.save(root, run, false)
        await this.finishEditingBriefApproval(root, run)
        return show(run)
      }
      delete run.pendingEditingBrief
      run.approved = outcome === 'allowed-once'
      if (run.approved) this.activateReference(run)
      if (!run.approved) {
        run.lastProposedTreatment = run.treatment ?? run.lastProposedTreatment
        delete run.treatment
      }
      run.state = run.approved ? 'rough_cut' : 'paused'
      run.message = run.approved
        ? '剪辑思路已确认，开始粗剪。'
        : '剪辑思路未确认。告诉 Agent 要改哪一处，再确认新的思路。'
      await this.store.save(root, run)
      return show(run)
    })
  }

  private activateReference(run: Run) {
    const plan = run.treatment?.referencePlan
    if (
      !plan ||
      JSON.stringify(run.draft.referencePlan) === JSON.stringify(plan)
    )
      return
    run.draft.referencePlan = structuredClone(plan)
    if (run.review?.generation === run.generation)
      run.reviewCount = Math.max(0, run.reviewCount - 1)
    run.generation++
    delete run.review
    delete run.delivery
    if (run.visual) delete run.visual.draft
  }

  protected async finishEditingBriefApproval(root: string, run: Run) {
    if (!run.pendingEditingBrief || !run.editingBriefApproved) return
    try {
      await saveEditingBrief(root, run.editingBrief, run.pendingEditingBrief)
      run.editingBrief = run.pendingEditingBrief
      this.activateReference(run)
      run.approved = true
      run.state = 'rough_cut'
      run.message = '剪辑思路已确认，开始粗剪。'
    } catch (cause) {
      if (
        !(cause instanceof EmperorError) ||
        cause.code !== 'editing_brief_conflict'
      )
        throw cause
      run.approved = false
      run.state = 'paused'
      run.message = cause.message
    }
    delete run.editingBriefApproved
    delete run.pendingEditingBrief
    await this.store.save(root, run)
  }
  // Generated images and library-only voiceovers are registered before the tool returns.
  // Adopt exactly that one append. A user edit before or after it retains its
  // normal revision conflict, including when recovering after a process exit.
  protected async includeGeneratedMotionAsset(
    saved: Saved,
    expectedId?: string,
  ) {
    const { run, current, root } = saved
    const live = current.project
    if (
      !run.approved ||
      !runningStates.has(run.state) ||
      run.writeIntent ||
      live.revision !== (run.commitRevision ?? run.base.revision) + 1 ||
      live.lastMutation?.source !== 'agent-edit' ||
      (!live.lastMutation.generatedAssetId &&
        !live.lastMutation.removedLibraryAssetId) ||
      !equalsTimeline(run.permission === 'managed' ? run.base : run.draft, live)
    )
      return
    const removed = live.lastMutation.removedLibraryAssetId
    if (removed) {
      if (
        !run.draft.assets.find((asset) => asset.id === removed)
          ?.libraryResourceId ||
        live.assets.some((asset) => asset.id === removed) ||
        libraryAssetInUse(run.draft, removed)
      )
        return
      run.draft.assets = run.draft.assets.filter(
        (asset) => asset.id !== removed,
      )
      if (run.requiredSourceIds)
        run.requiredSourceIds = run.requiredSourceIds.filter(
          (id) => id !== removed,
        )
      run.commitRevision = live.revision
      await this.store.save(root, run)
      return
    }
    const asset = live.assets.at(-1)
    if (
      !asset ||
      !isGeneratedDraftAsset(asset) ||
      live.lastMutation?.generatedAssetId !== asset.id ||
      (expectedId !== undefined && asset.id !== expectedId) ||
      run.draft.assets.some((entry) => entry.id === asset.id)
    )
      return
    const mark = await mediaFingerprint(root, asset)
    if (!mark) fail('生成的动效素材已离线。', 'draft_asset_changed')
    run.draft.assets.push(asset)
    run.fingerprint[asset.id] = mark
    run.commitRevision = live.revision
    await this.store.save(root, run)
  }
  async generationTarget(
    sessionId: string,
    scope: string | undefined,
    precisionTurn: boolean,
    expected?: { runId: string; generation: number },
  ) {
    return this.locked(sessionId, async () => {
      const saved = await this.optionalHistory(sessionId)
      if (!saved || !runningStates.has(saved.run.state)) {
        if (precisionTurn || expected)
          fail(
            '精剪任务已暂停或结束。重新打开并读取草稿后再生成。',
            'edit_run_inactive',
          )
        return null
      }
      if (
        !scope ||
        saved.run.recipient.scope !== scope ||
        this.options.recipient(sessionId)?.scope !== scope
      )
        fail('精剪模型已切换，请重新读取草稿。', 'edit_run_route_changed')
      this.assertApproved(saved.run)
      if (
        expected &&
        (expected.runId !== saved.run.runId ||
          expected.generation !== saved.run.generation)
      )
        fail('精剪草稿已变化，请重新读取草稿。', 'draft_generation_conflict')
      return {
        project: saved.run.draft,
        runId: saved.run.runId,
        generation: saved.run.generation,
      }
    })
  }

  /** Provider work finishes outside this lock. Bind only the atomic library append to its original draft. */
  async commitGeneratedAsset<T extends VideoProjectResult>(
    sessionId: string,
    target: { runId: string; generation: number } | undefined,
    write: (expectedRevision?: number) => Promise<T>,
  ) {
    return this.locked(sessionId, async () => {
      const saved = await this.optionalHistory(sessionId)
      if (!target) {
        if (saved && runningStates.has(saved.run.state))
          fail(
            '生成期间已开始精剪，请重新读取当前草稿。',
            'draft_generation_conflict',
          )
        return write()
      }
      if (
        !saved ||
        !runningStates.has(saved.run.state) ||
        saved.run.runId !== target.runId ||
        saved.run.generation !== target.generation
      )
        fail(
          '生成期间精剪草稿已变化，产物未登记。',
          'draft_generation_conflict',
        )
      this.assertApproved(saved.run)
      if (
        saved.run.recipient.scope !== this.options.recipient(sessionId)?.scope
      )
        fail('精剪模型已切换，请重新读取草稿。', 'edit_run_route_changed')
      const revision = saved.run.commitRevision ?? saved.run.base.revision
      if (saved.current.project.revision !== revision || saved.run.writeIntent)
        fail('生成期间正式工程已变化，请重新读取草稿。', 'revision_conflict')
      const result = await write(revision)
      await this.includeGeneratedMotionAsset({ ...saved, current: result })
      return result
    })
  }

  async registerGeneratedMotionAsset(sessionId: string, assetId: string) {
    await this.locked(sessionId, async () => {
      const saved = await this.optionalHistory(sessionId)
      if (saved) await this.includeGeneratedMotionAsset(saved, assetId)
    })
  }

  async motionTarget(
    sessionId: string,
    scope: string,
    precisionTurn = false,
    readOnly = false,
  ) {
    return this.locked(sessionId, async () => {
      const saved = precisionTurn
        ? await this.require(sessionId, scope)
        : await this.optionalHistory(sessionId)
      if (!saved || !runningStates.has(saved.run.state)) return null
      if (
        saved.run.recipient.scope !== scope ||
        this.options.recipient(sessionId)?.scope !== scope
      )
        fail('精剪任务所用模型已变化。', 'edit_run_route_changed')
      if (!readOnly) this.assertApproved(saved.run)
      if (saved.run.approved) await this.includeGeneratedMotionAsset(saved)
      return {
        treatmentApproved:
          saved.run.approved && saved.run.state !== 'awaiting_approval',
        project: saved.run.draft,
        motionEnabled:
          Boolean(saved.run.treatment?.motionPlan?.length) ||
          Boolean(saved.run.motionEnabledAtProposal) ||
          (saved.run.motionSettingAtProposal !== undefined &&
            saved.run.motionSettingAtProposal !== 'none'),
        motionEnabledAtProposal:
          saved.run.motionEnabledAtProposal ??
          (saved.run.motionSettingAtProposal !== undefined
            ? saved.run.motionSettingAtProposal !== 'none'
            : undefined),
        runId: saved.run.runId,
        generation: saved.run.generation,
      }
    })
  }

  async withLiveMotionTarget<T>(sessionId: string, write: () => Promise<T>) {
    return this.locked(sessionId, async () => {
      const saved = await this.optionalHistory(sessionId)
      if (saved && runningStates.has(saved.run.state))
        fail('精剪任务已开始，请读取最新草稿。', 'motion_target_changed')
      return write()
    })
  }
  async stageSound(
    sessionId: string,
    runId: string,
    generation: number,
    command: import('../types').SoundClipCommand,
    confirmedReviewId?: string,
  ) {
    const recipient = this.options.recipient(sessionId)
    if (!recipient) fail('当前精剪会话已失效。', 'edit_run_route_changed')
    const apply = () =>
      this.stageCommands(
        sessionId,
        recipient.scope,
        'fine_cut',
        [command],
        undefined,
        generation,
        runId,
        confirmedReviewId ? { id: confirmedReviewId } : undefined,
      )
    if (!confirmedReviewId) {
      try {
        return { generation: (await apply()).generation }
      } catch (error) {
        if (
          !(error instanceof EmperorError) ||
          error.code !== 'narrative_preview_required'
        )
          throw error
      }
    }
    // Manual sound controls may mute a protected speech passage. Present the
    // same review the stage tool uses and bind confirmation to this exact edit.
    const preview = await this.preview(
      sessionId,
      recipient.scope,
      [command],
      generation,
    )
    const review = preview.narrativeReview
    if (!review || review.proposalId !== confirmedReviewId) {
      if (!review)
        fail('声音草稿已变化，请重新操作。', 'draft_generation_conflict')
      return {
        generation,
        review: {
          id: review.proposalId,
          reasons: review.reasons,
          passages: review.removed
            .slice(0, 8)
            .map((p) => p.text || p.assetName),
        },
      }
    }
    await this.narrative.confirm(
      sessionId,
      review,
      confirmedReviewId,
      async () => {},
    )
    return { generation: (await apply()).generation }
  }

  stageMotionPart(
    sessionId: string,
    scope: string,
    runId: string,
    generation: number,
    command: Extract<VideoProjectCommand, { type: 'setMotionPart' }>,
    signal: AbortSignal,
  ) {
    return this.stageCommands(
      sessionId,
      scope,
      'fine_cut',
      [command],
      signal,
      generation,
      runId,
    )
  }

  stageMotion(
    sessionId: string,
    scope: string,
    runId: string,
    generation: number,
    scene: MotionScene,
    signal: AbortSignal,
  ) {
    return this.stageCommands(
      sessionId,
      scope,
      'fine_cut',
      [{ type: 'upsertMotionScene', scene }],
      signal,
      generation,
      runId,
    )
  }

  async stage(
    sessionId: string,
    scope: string,
    phase: EditDraftStage,
    commands: readonly VideoProjectCommand[],
    signal?: AbortSignal,
    expectedGeneration?: number,
    narrative?: {
      id?: string
      protectedSections?: ProtectedSection[]
      confirm?: ConfirmNarrative
    },
    production?: ProductionCandidate,
  ) {
    // Wait for the human outside the session lock so cancelling or editing the project remains possible.
    if (narrative?.id) {
      const saved = await this.require(sessionId, scope)
      this.assertGeneration(saved.run, expectedGeneration)
      const { project, captionWarnings } = await this.stageCandidate(
        saved,
        commands,
        production,
      )
      const review = await this.narrativeFor(
        saved,
        project,
        commands,
        narrative.protectedSections,
        undefined,
        captionWarnings,
      )
      if (
        review?.proposalId !== narrative.id ||
        saved.run.signedStructure !== narrative.id
      )
        await this.narrative.confirm(
          sessionId,
          review,
          narrative.id,
          (await currentDirection(saved.current))
            ? async () => {}
            : narrative.confirm,
        )
    }
    return this.stageCommands(
      sessionId,
      scope,
      phase,
      commands,
      signal,
      expectedGeneration,
      production?.runId,
      narrative,
      production,
    )
  }
  private async narrativeFor(
    saved: Saved,
    after: VideoProject,
    commands: readonly VideoProjectCommand[],
    sections?: ProtectedSection[],
    treatment = saved.run.treatment,
    captionWarnings?: string[],
  ) {
    const { run, current } = saved
    const protectedSections = [
      ...(treatment?.speechAnchors ?? []).map((anchor) => ({
        ...anchor,
        label: anchor.text,
      })),
      ...(treatment?.beats ?? []).map((beat) => ({
        assetId: beat.assetId,
        start: beat.sourceIn,
        end: beat.sourceOut,
        label: beat.summary,
      })),
      ...this.narrative.sections(
        run.sessionId,
        JSON.stringify([
          saved.root,
          run.runId,
          run.generation,
          current.project.revision,
        ]),
        sections,
      ),
    ]
    const review = await compareNarrative({
      scope: [
        run.sessionId,
        saved.root,
        run.draft.projectId,
        current.project.revision,
        run.recipient.scope,
        run.runId,
        run.generation,
      ],
      before: run.draft,
      after,
      protectedSections,
      captionWarnings,
      mustKeep: treatment?.mustKeep,
      brief: async () =>
        treatment?.projectBrief
          ? projectBriefMarkdown(treatment.projectBrief)
          : run.editingBrief?.markdown,
      assemble: commands.some((command) => command.type === 'assembleRoughCut'),
      transcripts: async (ids) =>
        (await this.options.projects.transcripts?.(
          { ...current, project: run.draft },
          ids,
        )) ?? new Map(),
    })
    const task = await currentDirection(current)
    return task
      ? mergeDirectionReview(review, task.policy, run.draft, after, [
          current.project.projectId,
          current.project.revision,
          run.runId,
          run.generation,
          commands,
        ])
      : review
  }
  private async stageCandidate(
    saved: Saved,
    commands: readonly VideoProjectCommand[],
    production?: ProductionCandidate,
  ) {
    if (!production) return this.applyEditingBatch(saved, commands)
    const before = saved.run.draft
    this.assertRunId(saved.run, production.runId)
    if (
      commands.length ||
      production.project.projectId !== before.projectId ||
      production.project.revision !== before.revision ||
      !production.project.production
    )
      fail('精剪制作基版已改变。', 'draft_generation_conflict')
    return {
      ...describeDraftChange(before, production.project),
      captionWarnings: [] as string[],
    }
  }
  async stageProduction(
    sessionId: string,
    scope: string,
    runId: string,
    generation: number,
    project: VideoProject,
    signal: AbortSignal,
    review?: ProductionReviewOptions,
  ): Promise<ProductionStageResult> {
    const target = { runId, project }
    if (review?.preview) {
      signal.throwIfAborted()
      const { narrativeReview } = await this.preview(
        sessionId,
        scope,
        [],
        generation,
        undefined,
        target,
      )
      return { generation, runId, narrativeReview }
    }
    const result = await this.stage(
      sessionId,
      scope,
      'fine_cut',
      [],
      signal,
      generation,
      review,
      target,
    )
    return { generation: result.generation, runId: result.runId }
  }
  private async stageCommands(
    sessionId: string,
    scope: string,
    phase: EditDraftStage,
    commands: readonly VideoProjectCommand[],
    signal?: AbortSignal,
    expectedGeneration?: number,
    expectedRunId?: string,
    narrative?: { id?: string; protectedSections?: ProtectedSection[] },
    production?: ProductionCandidate,
  ) {
    return this.locked(sessionId, async () => {
      signal?.throwIfAborted()
      const saved = await this.require(sessionId, scope)
      const { run, root } = saved
      this.assertRunId(run, expectedRunId)
      if (
        !expectedRunId &&
        commands.some((cmd) => cmd.type === 'upsertMotionScene')
      )
        fail('请使用逐对象动效工具写入场景。', 'motion_authoring_required')
      this.assertApproved(run)
      this.assertGeneration(run, expectedGeneration)
      if (run.reviewCount >= reviewLimit(run))
        fail('已达到自动返修上限，请查看现有草稿。', 'edit_review_limit')
      if (expectedRunId) await this.assertSources(saved)
      await this.assertPlacementAssets(root, run, commands)
      const before = run.draft
      const applied = await this.stageCandidate(saved, commands, production)
      if (production) {
        for (const asset of production.project.assets) {
          if (before.assets.some((a) => a.id === asset.id)) continue
          const sha =
            asset.origin?.kind === 'generated' &&
            asset.origin.provider === 'Cutroom'
              ? asset.origin.sha256
              : undefined
          if (
            !sha ||
            asset.path !== '.cutroom/production/' + sha + '.mp4' ||
            !production.project.production?.pilots.some(
              (p) => p.sha256 === sha && p.clipId,
            ) ||
            (await mediaFingerprint(root, asset)) !== 'sha256:' + sha
          )
            fail('精剪试拍文件已改变。', 'draft_asset_changed')
          run.fingerprint[asset.id] = 'sha256:' + sha
        }
      }
      const {
        project: draft,
        selected,
        change,
        retimeSubtitles,
        duration,
      } = applied
      if (run.treatment?.referencePlan)
        assertReferenceEdit(run.treatment.referencePlan, run.draft, draft)
      this.assertSourceScope(run, commands, draft)
      this.assertCaptionStyle(run, draft)
      this.assertLocalVisualCoverage(run, draft)
      await this.assertLocalSourceNotes(root, run, draft)
      const review = await this.narrativeFor(
        saved,
        draft,
        commands,
        narrative?.protectedSections,
        undefined,
        applied.captionWarnings,
      )
      const directed = await currentDirection(saved.current)
      if (directed) {
        const waiting = await checkDirection(saved.current, review, draft)
        if (waiting) fail(JSON.stringify(waiting), 'direction_required')
      }
      const alreadySigned =
        review &&
        review.proposalId === run.signedStructure &&
        (!narrative?.id || narrative.id === run.signedStructure)
      // Motion tools submit their entire candidate directly. A shared
      // approval above binds the exact change even without a separate ID field.
      // Take adoption has its own preview and must match that reviewed edit.
      if (!alreadySigned && !(directed && expectedRunId && !production))
        await this.narrative.confirm(sessionId, review, narrative?.id)
      signal?.throwIfAborted()
      if (!equalsTimeline(run.draft, draft)) {
        if (review) {
          run.approvedSeams = backwardSeams(draft)
          const waived = new Set(run.waivedAnchors ?? [])
          for (const anchor of run.treatment?.speechAnchors ?? []) {
            const overlapping = (s: (typeof review.removed)[number]) =>
              s.assetId === anchor.assetId &&
              s.sourceEnd > anchor.start + 0.001 &&
              s.sourceStart < anchor.end - 0.001
            if (
              review.removed.some(overlapping) &&
              !review.candidate.some(overlapping)
            )
              waived.add(
                JSON.stringify([anchor.assetId, anchor.start, anchor.end]),
              )
          }
          run.waivedAnchors = [...waived]
        }
        this.narrative.clear(sessionId)
        delete run.signedStructure
        run.draft = draft
        delete run.delivery
        run.generation++
        run.change = change
        if (run.visual) delete run.visual.draft
        run.state = phase
        run.message =
          phase === 'rough_cut'
            ? '正在选取片段并实时写入时间线。'
            : phase === 'fine_cut'
              ? '正在细调剪口、画面、字幕和声音。'
              : '正在根据回看证据返修并同步时间线。'
        if (run.permission === 'managed') {
          // The adopted film remains intact until the model reviews the rendered draft.
          await guardDraft(
            saved.current,
            run.draft,
            () => this.store.save(root, run, true, signal),
            before,
          )
        } else {
          const status = await this.merge.commit(
            saved,
            'stage',
            undefined,
            signal,
            expectedRunId && commands[0]?.type === 'upsertMotionScene'
              ? commands[0].scene.id
              : commands[0]?.type === 'setMotionPart'
                ? commands[0].sceneId
                : undefined,
          )
          if (status.state === 'conflict')
            fail(status.message, 'revision_conflict')
        }
      }
      return {
        generation: run.generation,
        runId: run.runId,
        ...(commands.some(
          (c) => c.type === 'addClip' || c.type === 'upsertMotionScene',
        ) && { placements: mediaPlacements(before, draft, commands) }),
        ...(expectedRunId && commands[0]?.type === 'setMotionPart'
          ? { motionPartProject: run.draft }
          : {}),
        selected,
        tracks: run.draft.tracks,
        clips: run.draft.clips.slice(0, 120),
        clipCount: run.draft.clips.length,
        motionSceneCount: run.draft.motionScenes?.length ?? 0,
        cameraClipCount: run.draft.cameraClips?.length ?? 0,
        cameraClips: (run.draft.cameraClips ?? []).filter((clip) =>
          change.cameraClipIds?.includes(clip.id),
        ),
        subtitleCount: run.draft.subtitles.length,
        captionStyle: resolveCaptionStyle(run.draft.captionStyle),
        duration,
        change,
        retimeSubtitles,
      }
    })
  }
  private assertCaptionStyle(run: Run, candidate: VideoProject) {
    const requested = run.treatment?.fixedCaptionStyle
    const locked = run.treatment?.captionPolicy === 'locked'
    if (!locked && !requested) return
    const previousCues = new Map(
      run.draft.subtitles.map((cue) => [cue.id, cue]),
    )
    const check = (
      previous: ReturnType<typeof resolveCaptionStyle>,
      next: ReturnType<typeof resolveCaptionStyle>,
    ) => {
      if (
        locked &&
        Object.keys(previous).some((key) => {
          const field = key as keyof typeof next
          return next[field] !== previous[field]
        })
      )
        fail('字幕样式已锁定，可修改字幕内容和时间。', 'caption_style_locked')
      if (
        Object.entries(requested ?? {}).some(([key, value]) => {
          const field = key as keyof typeof next
          return next[field] !== previous[field] && next[field] !== value
        })
      )
        fail('操作修改了剪辑思路中指定的字幕属性。', 'caption_style_locked')
    }
    check(
      resolveCaptionStyle(run.draft.captionStyle),
      resolveCaptionStyle(candidate.captionStyle),
    )
    for (const cue of candidate.subtitles) {
      const old = previousCues.get(cue.id)
      if (cue.style || old?.style) {
        check(
          resolveCaptionStyle(run.draft.captionStyle, old?.style),
          resolveCaptionStyle(candidate.captionStyle, cue.style),
        )
      }
    }
  }
  private async assertPlacementAssets(
    root: string,
    run: Run,
    commands: readonly VideoProjectCommand[],
  ) {
    const ids = new Set(
      commands.flatMap((command) =>
        command.type === 'addClip' && command.placement
          ? [command.assetId]
          : [],
      ),
    )
    for (const asset of run.draft.assets.filter((asset) => ids.has(asset.id))) {
      const expected = run.fingerprint[asset.id]
      if (
        !expected ||
        (await mediaFingerprint(root, asset, expected)) !== expected
      )
        fail('放置的素材已变化或离线。', 'draft_asset_changed')
    }
  }
  async preview(
    sessionId: string,
    scope: string,
    commands: readonly VideoProjectCommand[],
    expectedGeneration?: number,
    protectedSections?: ProtectedSection[],
    production?: ProductionCandidate,
  ) {
    return this.locked(sessionId, async () => {
      const saved = await this.require(sessionId, scope)
      const { run, root } = saved
      this.assertApproved(run)
      this.assertGeneration(run, expectedGeneration)
      await this.assertPlacementAssets(root, run, commands)
      const {
        project,
        change,
        retimeSubtitles,
        duration,
        previousDuration,
        captionWarnings,
      } = await this.stageCandidate(saved, commands, production)
      if (run.treatment?.referencePlan)
        assertReferenceEdit(run.treatment.referencePlan, run.draft, project)
      this.assertSourceScope(run, commands, project)
      this.assertCaptionStyle(run, project)
      this.assertLocalVisualCoverage(run, project)
      await this.assertLocalSourceNotes(root, run, project)
      const narrativeReview = this.narrative.preview(
        sessionId,
        await this.narrativeFor(
          saved,
          project,
          commands,
          protectedSections,
          undefined,
          captionWarnings,
        ),
      )
      return {
        narrativeReview,
        generation: run.generation,
        previousDuration,
        duration,
        change,
        retimeSubtitles,
        masterLoudness: project.masterLoudness ?? null,
        captionStyle: resolveCaptionStyle(project.captionStyle),
        tracks: project.tracks.filter((track) =>
          change.trackIds.includes(track.id),
        ),
        clips: project.clips.filter((clip) => change.clipIds.includes(clip.id)),
        cameraClips: (project.cameraClips ?? []).filter((clip) =>
          change.cameraClipIds?.includes(clip.id),
        ),
        subtitles: project.subtitles.filter((cue) =>
          change.subtitleIds.includes(cue.id),
        ),
      }
    })
  }
}
