import { requireReferenceVideo } from '../reference-plan-files'
import { assertReferenceEdit, referenceForBatch } from '../reference-plan-edits'
import { isGeneratedDraftAsset } from '../generation-location'
import { applyVideoProjectCommand } from '../commands'
import { assertVideoFrameDurations } from '../timeline'
import { readProjectOutputFps } from '../project-manifest'
import { equalsTimeline } from '../draft-observation'
import {
  type VideoProjectCommand,
  type VideoProjectCommitDraftInput,
  type VideoProjectMutateInput,
  type VideoProjectResult,
} from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectMutations {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'history' | 'motion' | 'repository'
    >,
  ) {}
  async mutate(
    input: VideoProjectMutateInput & {
      signal?: AbortSignal
      mutation?: VideoProjectCommitDraftInput['mutation']
      requireMotionEnabled?: boolean
    },
  ): Promise<VideoProjectResult> {
    return this.applyMutation(input, false)
  }

  async mutateBatch(input: {
    sessionId: string
    expectedRevision: number
    commands: VideoProjectCommand[]
    signal?: AbortSignal
    mutation?: VideoProjectCommitDraftInput['mutation']
    /** A local external MCP client: its 0600 credential authorizes motion. */
    allowMotion?: boolean
  }): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      const plan = referenceForBatch(current, input.commands)
      if (plan) await requireReferenceVideo(root, current, plan)
      let working = current
      let selectedClipId: string | null | undefined
      let selectedSubtitleId: string | null | undefined
      let selectedCameraClipId: string | null | undefined
      let selectedMotionSceneId: string | null | undefined
      const fps = await readProjectOutputFps(root, current.projectId)
      for (const command of input.commands) {
        if (command.type === 'upsertMotionScene')
          error('请使用逐对象动效工具写入场景。', 'motion_authoring_required')
        if (
          'sceneId' in command &&
          this.services.motion.motion.isEditingLiveScene(
            input.sessionId,
            command.sceneId,
          )
        )
          error('这幕动效正在制作中。', 'motion_work_active')
        if (
          'sceneId' in command &&
          !input.allowMotion &&
          !this.services.motion.hasMotionConsent(input.sessionId) &&
          !working.motionScenes?.some((s) => s.id === command.sceneId)
        )
          error('请先通过动效提案确认或开启动效授权。', 'motion_disabled')
        if (
          command.type === 'addClip' &&
          command.placement &&
          this.services.repository
            .missingAssetIds(working)
            ?.includes(command.assetId)
        )
          error('素材文件缺失，请先重新链接。', 'asset_missing')
        const applied = applyVideoProjectCommand(
          working,
          command,
          undefined,
          fps,
        )
        working = applied.project
        if (applied.selectedClipId !== undefined)
          selectedClipId = applied.selectedClipId
        if (applied.selectedSubtitleId !== undefined)
          selectedSubtitleId = applied.selectedSubtitleId
        if (applied.selectedCameraClipId !== undefined)
          selectedCameraClipId = applied.selectedCameraClipId
        if (applied.selectedMotionSceneId !== undefined)
          selectedMotionSceneId = applied.selectedMotionSceneId
      }
      if (plan) assertReferenceEdit(plan, current, working)
      if (JSON.stringify(working) === JSON.stringify(current))
        return this.services.history.result(
          root,
          input.sessionId,
          current,
          selectedClipId,
          selectedSubtitleId,
          selectedMotionSceneId,
          selectedCameraClipId,
        )
      const history = this.services.history.history(root, current)
      const saved = await this.services.repository.saveNext(
        root,
        current,
        working,
        input.mutation ?? {
          source: 'agent-edit',
          summary: `批量编辑（${input.commands.length} 步）`,
        },
        input.signal,
      )
      this.services.history.pushUndo(history, current, saved.revision)
      return this.services.history.result(
        root,
        input.sessionId,
        saved,
        selectedClipId,
        selectedSubtitleId,
        selectedMotionSceneId,
        selectedCameraClipId,
      )
    })
  }

  async applyMutation(
    input: VideoProjectMutateInput & {
      signal?: AbortSignal
      mutation?: VideoProjectCommitDraftInput['mutation']
      requireMotionEnabled?: boolean
      /** A local external MCP client: its 0600 credential authorizes motion. */
      allowMotion?: boolean
    },
    authoredMotion: boolean,
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      if (
        (authoredMotion || input.requireMotionEnabled) &&
        !input.allowMotion &&
        !this.services.motion.hasMotionConsent(input.sessionId)
      )
        error('请先通过动效提案确认或开启动效授权。', 'motion_disabled')
      if (
        'sceneId' in input.command &&
        this.services.motion.motion.isEditingLiveScene(
          input.sessionId,
          input.command.sceneId,
        )
      )
        error('这幕动效正在制作中。', 'motion_work_active')
      if (input.command.type === 'upsertMotionScene' && !authoredMotion)
        error('请使用逐对象动效工具写入场景。', 'motion_authoring_required')
      if (
        input.command.type === 'addClip' &&
        input.command.placement &&
        this.services.repository
          .missingAssetIds(current)
          ?.includes(input.command.assetId)
      )
        error('素材文件缺失，请先重新链接。', 'asset_missing')
      const fps = await readProjectOutputFps(root, current.projectId)
      const applied = applyVideoProjectCommand(
        current,
        input.command,
        undefined,
        fps,
      )
      if (
        input.command.type === 'setReferencePlan' ||
        input.mutation?.source === 'agent-edit' ||
        input.mutation?.source === 'agent-motion'
      ) {
        const plan = referenceForBatch(current, [input.command])
        if (plan) {
          await requireReferenceVideo(root, current, plan)
          assertReferenceEdit(plan, current, applied.project)
        }
      }
      if (JSON.stringify(applied.project) === JSON.stringify(current))
        return this.services.history.result(
          root,
          input.sessionId,
          current,
          applied.selectedClipId,
          applied.selectedSubtitleId,
          applied.selectedMotionSceneId,
          applied.selectedCameraClipId,
        )
      const history = this.services.history.history(root, current)
      const saved = await this.services.repository.saveNext(
        root,
        current,
        applied.project,
        input.mutation ?? {
          source: authoredMotion ? 'agent-motion' : 'user-ui',
          summary: input.command.type,
        },
        input.signal,
      )
      this.services.history.pushUndo(history, current, saved.revision)
      return this.services.history.result(
        root,
        input.sessionId,
        saved,
        applied.selectedClipId,
        applied.selectedSubtitleId,
        applied.selectedMotionSceneId,
        applied.selectedCameraClipId,
      )
    })
  }

  /** Commit a completed draft as a single compare-and-swap and undo step. */
  async commitEditDraft(
    input: VideoProjectCommitDraftInput,
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      // A crash can leave a durable timeline write ahead of the signed run record.
      if (
        input.commitId &&
        current.precisionCommitId === input.commitId &&
        current.revision === input.expectedRevision + 1 &&
        equalsTimeline(current, input.draft)
      )
        return this.services.history.result(root, input.sessionId, current)
      this.services.repository.assertRevision(current, input.expectedRevision)
      if (current.projectId !== input.draft.projectId)
        error('草稿属于另一个工程。', 'draft_project_mismatch')
      const sourceById = new Map(
        input.draft.assets.map((asset) => [asset.id, asset]),
      )
      const currentById = new Map(
        current.assets.map((asset) => [asset.id, asset]),
      )
      for (const id of input.removeGeneratedAssetIds ?? []) {
        if (isGeneratedDraftAsset(currentById.get(id)) && !sourceById.has(id))
          currentById.delete(id)
      }
      const workspaceIds = new Set(input.workspaceAssetIds)
      const referencedIds = new Set<string>(
        input.draft.clips.map((clip) => clip.assetId),
      )
      for (const scene of input.draft.motionScenes ?? []) {
        for (const ref of scene.assets ?? []) referencedIds.add(ref.assetId)
      }
      for (const assetId of referencedIds) {
        const source = sourceById.get(assetId)
        if (
          source &&
          !currentById.has(assetId) &&
          workspaceIds.has(assetId) &&
          (await this.services.files.assertAssetContained(root, source.path))
        )
          currentById.set(assetId, source)
        if (!source || currentById.get(assetId)?.path !== source.path)
          error('草稿使用的素材已经变化。', 'draft_asset_changed')
      }
      const next = {
        ...input.draft,
        name: current.name,
        createdAt: current.createdAt,
        assets: [...currentById.values()],
      }
      if (input.confirmUnchanged && equalsTimeline(current, next))
        return this.services.history.result(root, input.sessionId, current)
      assertVideoFrameDurations(
        next,
        await readProjectOutputFps(root, current.projectId),
        current,
      )
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        input.mutation ?? { source: 'agent-edit', summary: '提交精剪草稿' },
        input.signal,
        input.commitId,
      )
      const history = this.services.history.history(root, current)
      this.services.history.pushUndo(history, current, saved.revision)
      return this.services.history.result(root, input.sessionId, saved)
    })
  }
}
