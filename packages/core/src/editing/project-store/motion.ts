import {
  applyScene3dEdit,
  readScene3d,
  type Scene3dEdit,
} from '../scene3d-operations'
import { applyVideoProjectCommand } from '../commands'
import { checkDirection, currentDirection } from '../review/tasks'
import { mergeDirectionReview } from '../review/direction'
import { mediaPlacements } from '../media-placements'
import { inspectMotionContinuity } from '../motion-continuity'
import { resolveCanvasSize } from '../canvas-size'
import { readFile, realpath, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { EmperorError } from '../../errors'
import { timelineLayout } from '../timeline'
import {
  MotionAuthoring,
  motionInspectionCaptions,
  type MotionContext,
  motionTargetChanged,
  type MotionTarget,
} from '../motion-authoring'
import type { MotionScene } from '../motion'
import { type VideoProject, type VideoProjectCommand } from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectMotion {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      | 'files'
      | 'mutations'
      | 'options'
      | 'repository'
      | 'settings'
      | 'workspace'
    >,
    inspectTarget: (ctx: MotionContext) => Promise<MotionTarget>,
  ) {
    this.motion = new MotionAuthoring({
      inspect: inspectTarget,
      commit: (ctx, target, scene) => this.commitMotion(ctx, target, scene),
      validate: services.options.validateMotionFrame,
      inspectScene: services.options.inspectMotionScene,
      resolveAssets: (ctx, target, scene, signal) =>
        this.resolveMotionAssets(ctx.sessionId, target.project, scene, signal),
      emit: (sessionId, work) =>
        services.options.onMotionWork?.(sessionId, work),
    })
  }
  readonly motion: MotionAuthoring

  private readonly motionSessions = new Set<string>()

  private readonly motionProposalConsents = new Set<string>()

  rememberMotionSetting(
    sessionId: string,
    enabled: boolean,
    explicitDisable = false,
  ) {
    if (enabled) this.motionSessions.add(sessionId)
    else {
      this.motionSessions.delete(sessionId)
      if (explicitDisable) {
        this.motionProposalConsents.delete(sessionId)
        this.motion.end(sessionId, '项目动效制作已关闭。')
      }
    }
  }

  motionEnabled(sessionId: string): boolean {
    return this.motionSessions.has(sessionId)
  }

  hasMotionConsent(sessionId: string): boolean {
    return (
      this.motionSessions.has(sessionId) ||
      this.motionProposalConsents.has(sessionId)
    )
  }

  async grantMotionConsent(
    sessionId: string,
    options?: { persistent?: boolean },
  ): Promise<{ enabled: boolean; persistent: boolean }> {
    if (options?.persistent) {
      await this.setMotionEnabled({ sessionId, enabled: true })
      return { enabled: true, persistent: true }
    }
    this.motionProposalConsents.add(sessionId)
    return { enabled: true, persistent: false }
  }

  async resolveMotionAssets(
    sessionId: string,
    project: VideoProject,
    scene: MotionScene,
    signal?: AbortSignal,
  ): Promise<Record<string, string>> {
    if (!scene.assets?.length) return {}
    const root = await realpath(
      await this.services.files.rootForSession(sessionId),
    )
    const resolved: Record<string, string> = {}
    const mimeByExt: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
    }
    for (const ref of scene.assets) {
      signal?.throwIfAborted()
      const asset = project.assets.find((item) => item.id === ref.assetId)
      if (!asset)
        error(`找不到动效引用的工程素材「${ref.assetId}」。`, 'asset_not_found')
      const real = await this.services.files.resolveAssetFile(root, asset)
      if (!real)
        error(
          `动效引用的素材不可用：${asset.displayName}`,
          'invalid_asset_path',
        )
      if (asset.kind === 'image') {
        const info = await stat(real)
        if (info.size > 12 * 1024 * 1024)
          error(
            `素材「${asset.displayName}」超过 12MB 限制，请压缩后再用于动效。`,
            'motion_asset_too_large',
          )
        const mime = mimeByExt[extname(real).toLowerCase()] ?? 'image/png'
        const bytes = await readFile(real)
        resolved[ref.key] = `data:${mime};base64,${bytes.toString('base64')}`
      } else if (asset.kind === 'video') {
        if (!this.services.options.analysis)
          error(
            '当前环境无法从视频素材提取动效参考帧。',
            'motion_renderer_unavailable',
          )
        const frames = await this.services.options.analysis.frames(
          root,
          asset,
          [ref.sourceTime ?? 0],
          signal,
          undefined,
          true,
        )
        const frame = frames[0]
        if (!frame)
          error(
            `无法从素材「${asset.displayName}」提取参考帧。`,
            'frames_unavailable',
          )
        resolved[ref.key] =
          `data:image/jpeg;base64,${frame.bytes.toString('base64')}`
      }
    }
    return resolved
  }

  async inspectMotionFilm(
    sessionId: string,
    project: VideoProject,
    options: {
      startSecond?: number
      maxSeconds?: number
      signal?: AbortSignal
    } = {},
  ) {
    const painter = this.services.options.inspectMotionScene
    const canvas = resolveCanvasSize(project.canvas)
    let lastAssetScene: string | undefined
    let assets: Record<string, string> | undefined
    return inspectMotionContinuity(
      project.motionScenes ?? [],
      timelineLayout(project).totalDuration,
      painter
        ? async (scene, probes) => {
            if (lastAssetScene !== scene.id) {
              assets = scene.assets?.length
                ? await this.resolveMotionAssets(
                    sessionId,
                    project,
                    scene,
                    options.signal,
                  )
                : undefined
              lastAssetScene = scene.id
            }
            const { readingCaptions } = motionInspectionCaptions(
              project,
              scene,
              probes,
            )
            const result = await painter(scene, {
              readingCaptions,
              canvas,
              frames: [probes[0]!.frame],
              probes,
              assets,
              signal: options.signal,
              includeMobileCheck: false,
            })
            return result.subjectChecks
          }
        : undefined,
      options,
    )
  }

  async motionSettings({ sessionId }: { sessionId: string }) {
    const root = await this.services.files.rootForSession(sessionId)
    return this.services.repository.serialized(root, async () => {
      await this.services.repository.readBoundProject(root, sessionId)
      return {
        enabled: this.motionEnabled(sessionId),
      }
    })
  }

  async setMotionEnabled({
    sessionId,
    enabled,
  }: {
    sessionId: string
    enabled: boolean
  }) {
    const manifest = await this.services.settings.updateProjectSettings({
      sessionId,
      settings: { motionEnabled: enabled },
    })
    return { enabled: manifest.settings.motionEnabled }
  }

  leaveMotionWorkspace({ sessionId }: { sessionId: string }): Promise<void> {
    if (!this.services.options.getSession(sessionId)) return Promise.resolve()
    return this.motion.leave(
      sessionId,
      this.services.options.currentTurn?.(sessionId),
    )
  }

  async motionWork({ sessionId }: { sessionId: string }) {
    await this.motionSettings({ sessionId })
    return this.motion.latest(sessionId)
  }

  async motionTarget(
    ctx: MotionContext,
    readOnly = false,
  ): Promise<MotionTarget> {
    const current = await this.services.workspace.inspect(ctx.sessionId)
    const runs = await this.services.options.editRuns?.()
    const draft = await runs?.motionTarget(
      ctx.sessionId,
      ctx.scope,
      ctx.precisionTurn,
      readOnly,
    )
    if (ctx.precisionTurn && !draft)
      error('当前精剪回合已结束。', 'edit_run_inactive')
    if (draft) {
      const preferred = this.motionSessions.has(ctx.sessionId)
      const once = this.motionProposalConsents.has(ctx.sessionId)
      const disabledSinceApproval =
        draft.motionEnabledAtProposal === true && !preferred
      const external = ctx.external === true
      const motionAuthorized =
        external ||
        (draft.treatmentApproved &&
          Boolean(
            preferred ||
            once ||
            (draft.motionEnabled && !disabledSinceApproval),
          ))
      if (!readOnly && !motionAuthorized)
        error(
          '当前工程尚未开启本次动效授权，请先提交动效分镜并取得授权。',
          'motion_disabled',
        )
      return {
        ...draft,
        motionAuthorized,
        liveRevision: current.project.revision,
        lastMutation: current.project.lastMutation,
      }
    }
    const external = ctx.external === true
    const consented = external || this.hasMotionConsent(ctx.sessionId)
    if (!readOnly && !consented)
      error(
        '请先调用 video_motion_propose 向用户建议动效方案，经用户同意后再开始制作。',
        'motion_disabled',
      )
    return {
      project: current.project,
      motionAuthorized: consented,
    }
  }

  async applyMotionCanvas(
    ctx: MotionContext,
    expectedRevision: number,
    command: Extract<VideoProjectCommand, { type: 'updateCanvas' }>,
  ) {
    const runs = await this.services.options.editRuns?.()
    const target = await runs?.motionTarget(
      ctx.sessionId,
      ctx.scope,
      ctx.precisionTurn,
      true,
    )
    if (target && runs) {
      await runs.stage(
        ctx.sessionId,
        ctx.scope,
        'fine_cut',
        [command],
        ctx.signal,
        target.generation,
      )
      const draft = await runs.source(ctx.sessionId, ctx.scope)
      return { project: draft.project, draft: true }
    }
    const updated = await this.services.mutations.mutate({
      sessionId: ctx.sessionId,
      expectedRevision,
      command,
      signal: ctx.signal,
    })
    return { project: updated.project, draft: false }
  }

  async editScene3d(
    ctx: MotionContext,
    input: {
      sceneId: string
      edit: Scene3dEdit
      runId?: string
      expectedRevision?: number
      expectedGeneration?: number
    },
  ) {
    const target = await this.motionTarget(ctx)
    if (
      target.runId
        ? target.runId !== input.runId ||
          target.generation !== input.expectedGeneration
        : input.runId !== undefined ||
          target.project.revision !== input.expectedRevision
    )
      motionTargetChanged(target, '请读取 3D 场景的最新修订或草稿版本。')
    if (this.motion.isEditingLiveScene(ctx.sessionId, input.sceneId))
      error('这幕动效正在制作中。', 'motion_work_active')
    const prior = target.project.motionScenes?.find(
      (s) => s.id === input.sceneId,
    )
    const scene = applyScene3dEdit(input.sceneId, prior, input.edit)
    const receipt = await this.commitMotion(ctx, target, scene)
    const saved = await this.motionTarget(ctx, true)
    return {
      ...readScene3d(saved, {
        sceneId: scene.id,
        partId:
          input.edit.type === 'updatePart' ? input.edit.partId : undefined,
      }),
      commit: receipt,
    }
  }

  async setMotionPart(
    ctx: MotionContext,
    expected: {
      runId?: string
      expectedGeneration?: number
      expectedRevision?: number
    },
    command: Extract<VideoProjectCommand, { type: 'setMotionPart' }>,
  ) {
    const target = await this.motionTarget(ctx, true)
    const runs = await this.services.options.editRuns?.()
    if (target.runId) {
      if (
        !runs ||
        expected.runId !== target.runId ||
        expected.expectedGeneration !== target.generation
      )
        motionTargetChanged(target, '请先读取当前精剪草稿及其 generation。')
      const saved = await runs.stageMotionPart(
        ctx.sessionId,
        ctx.scope,
        target.runId,
        target.generation!,
        command,
        ctx.signal,
      )
      return {
        ...target,
        project: saved.motionPartProject!,
        generation: saved.generation,
      }
    } else {
      if (
        expected.runId ||
        expected.expectedRevision !== target.project.revision
      )
        motionTargetChanged(target, '请先读取当前工程修订。')
      const write = () =>
        this.services.mutations.mutate({
          sessionId: ctx.sessionId,
          command,
          expectedRevision: target.project.revision,
          signal: ctx.signal,
          mutation: {
            source: 'agent-motion',
            summary: '调整动效部件 ' + command.partId,
          },
        })
      const result = runs
        ? await runs.withLiveMotionTarget(ctx.sessionId, write)
        : await write()
      this.services.options.onMotionCommit?.(result)
      this.services.options.onReuseSnapshot?.(result)
      return { ...target, project: result.project }
    }
  }

  private async commitMotion(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
  ) {
    try {
      return await this.commitMotionTarget(ctx, target, scene)
    } catch (cause) {
      if (
        cause instanceof EmperorError &&
        [
          'motion_target_changed',
          'revision_conflict',
          'draft_generation_conflict',
          'edit_run_wrong_stage',
        ].includes(cause.code)
      )
        motionTargetChanged(
          await this.services.workspace.inspect(ctx.sessionId),
          cause.message,
        )
      throw cause
    }
  }

  private async commitMotionTarget(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
  ) {
    const runs = await this.services.options.editRuns?.()
    if (target.runId) {
      if (!runs) error('精剪任务已结束。', 'motion_target_changed')
      const result = await runs.stageMotion(
        ctx.sessionId,
        ctx.scope,
        target.runId,
        target.generation!,
        scene,
        ctx.signal,
      )
      return { generation: result.generation, placements: result.placements }
    }
    const snapshot = await this.services.workspace.inspect(ctx.sessionId)
    const task = await currentDirection(snapshot)
    if (task) {
      if (
        snapshot.project.revision !== target.project.revision ||
        snapshot.project.projectId !== target.project.projectId
      )
        error('工程已变化，请重新预演动效。', 'revision_conflict')
      const after = applyVideoProjectCommand(snapshot.project, {
        type: 'upsertMotionScene',
        scene,
      }).project
      const review = mergeDirectionReview(
        undefined,
        task.policy,
        snapshot.project,
        after,
        [snapshot.project.projectId, snapshot.project.revision, scene],
      )
      const waiting = await checkDirection(snapshot, review, after)
      if (waiting) error(JSON.stringify(waiting), 'direction_required')
    }
    const write = () =>
      this.services.mutations.applyMutation(
        {
          sessionId: ctx.sessionId,
          expectedRevision: target.project.revision,
          command: { type: 'upsertMotionScene', scene },
          allowMotion: ctx.external === true,
          signal: ctx.signal,
        },
        true,
      )
    const committed = runs
      ? await runs.withLiveMotionTarget(ctx.sessionId, write)
      : await write()
    this.services.options.onMotionCommit?.(committed)
    this.services.options.onReuseSnapshot?.(committed)
    return {
      revision: committed.project.revision,
      placements: mediaPlacements(target.project, committed.project, [
        { type: 'upsertMotionScene', scene },
      ]),
    }
  }
}
