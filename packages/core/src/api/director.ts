import type { EditRunService } from '../editing/edit-run'
import type { AgentExportDeps } from '../editing/export-job-tool'
import type {
  VideoProjectService,
  VideoProjectServiceOptions,
} from '../editing/project-store'
import type { VideoProject, VideoProjectResult } from '../editing/types'
import { readProjectManifest } from '../editing/project-manifest'
import { editionPath } from '../editing/review/server'
import { portableDigest } from '../editing/project-layout'
import { previewSourceIdentity } from '../editing/preview-media'
import { blob } from '../editing/production/files'
import { readProduction, runProduction } from '../editing/production/service'
import { transfer } from '../editing/production/transfer'
import { withDesktopDirection, reviewOperation } from '../editing/review/agent'
import { statusOf, verifyAssessment } from '../editing/review/assessment'
import {
  checkFeedback,
  renderReview,
  reviewLink,
  reviewPilot,
  sourceKey,
} from '../editing/review/render'
import {
  active,
  actor,
  fail,
  loadTasks,
  own,
  previewTask,
  update,
  type Task,
  type Edition,
} from '../editing/review/tasks'
import type { DirectorInput } from './director-input'

interface DirectorDeps {
  service: VideoProjectService
  runs: Pick<EditRunService, 'isRunning' | 'withLiveMotionTarget'>
  grantPreview: NonNullable<VideoProjectServiceOptions['grantPreview']>
  agentExport: AgentExportDeps
  changed: (project: VideoProject) => void
}

async function preview(
  ctx: VideoProjectResult,
  sha256: string,
  grant: DirectorDeps['grantPreview'],
) {
  const file = blob(ctx.projectPath, sha256, true)
  try {
    const identity = await previewSourceIdentity(file)
    if (
      (await portableDigest(file)) === sha256 &&
      identity === (await previewSourceIdentity(file))
    )
      return grant({ file, source: file, identity, sessionId: ctx.sessionId })
  } catch {
    // A missing candidate must not hide healthy takes or prevent source recovery.
  }
}

function gaps(v?: Edition) {
  const status = statusOf(v ?? {})
  return [
    ...(v?.qc ?? []),
    ...status.required.map((i) => i.observation),
    ...(!status.watched ? ['审片报告未覆盖全片观看'] : []),
    ...(!status.independent ? ['未经过独立完整审片'] : []),
    ...(!status.heard ? ['审片报告未覆盖实际听音'] : []),
  ]
}

// Only a whole-film render of this exact project, direction and source set
// qualifies. Precision drafts use a different key, even at the same revision.
async function currentFilm(ctx: VideoProjectResult, task?: Task) {
  if (!task || task.historyOnly) return
  const versions = task.versions.filter(
    (v) =>
      !v.pilotId &&
      !v.reviewRange &&
      v.revision === ctx.project.revision &&
      v.directionVersion === task.directionVersion,
  )
  if (!versions.length) return
  const manifest = await readProjectManifest(ctx.projectPath)
  if (manifest?.projectId !== ctx.project.projectId) return
  const source = await sourceKey(ctx, manifest.settings).catch(() => undefined)
  if (!source) return
  const latest = versions.reverse().find((v) => v.key === source.key)
  if (
    latest &&
    (await portableDigest(editionPath(ctx, latest))) === latest.sha256
  )
    return latest
}

// A passive preview does not itself create a delivery obligation. A formal
// task must keep the exact same repair, QC and mode gates as video_export.
function deliveryBlock(
  ctx: VideoProjectResult,
  blocked: string | undefined,
  open: number,
  task?: Task,
  latest?: Edition,
) {
  if (open) return '还有 ' + open + ' 条意见未复核。'
  if (blocked) return blocked
  const missing = new Set(ctx.missingAssetIds)
  if (ctx.project.clips.some((c) => missing.has(c.assetId)))
    return '请先重新定位时间线上的离线素材。'
  if (!ctx.project.clips.length && !ctx.project.motionScenes?.length)
    return '正式时间线还没有画面。'
  if (latest?.qc.length) return '技术复检未通过。' + latest.qc[0]
  if (latest && statusOf(latest).required.length)
    return '当前全片仍有必须返修的问题。'
  if (!task) return
  const unresolvedTake = task.versions.some(
    (v) =>
      v.pilotId &&
      ctx.project.production?.pilots.some(
        (p) =>
          p.id === v.pilotId &&
          p.sha256 === v.sha256 &&
          p.clipId &&
          ctx.project.clips.some(
            (c) => c.id === p.clipId && c.assetId === 'take-' + p.sha256,
          ),
      ) &&
      statusOf(v).required.length,
  )
  if (unresolvedTake) return '已采用的试拍仍有必须返修的问题。'
  if (task.previewOnly && !task.feedback.length) return
  if (!latest || latest.stage !== 'final')
    return '请让 Agent 生成当前终版并完成技术复检。'
  try {
    checkFeedback(task, latest)
    verifyAssessment(task, latest)
  } catch {
    return '当前版本仅可预览。请处理返修意见，由制作 Agent 完成自检，再由宿主新开的独立子 Agent 复审同一版本。'
  }
  const receipt = task.deliveries.find(
    (d) =>
      d.versionId === latest.versionId &&
      d.sha256 === latest.sha256 &&
      d.status === 'delivered' &&
      d.batchCount === task.feedback.length,
  )
  if (task.mode === 'ordinary' && !receipt?.confirmation)
    return '请在对话中确认当前终版并让 Agent 完成交付。'
  if (!receipt) return '请让 Agent 完成当前终版的托管交付。'
}

async function directorStatus(ctx: VideoProjectResult, deps: DirectorDeps) {
  const { project, sessionId } = ctx
  const [production, db] = await Promise.all([
    readProduction(ctx),
    loadTasks(ctx),
  ])
  if (!('pilots' in production)) fail('无法读取制作记录。')
  const current = active(db)
  const owned =
    !!current &&
    current.owner === actor(ctx) &&
    !current.historyOnly &&
    !db.frozen
  const blocked =
    ctx.readOnlyReason ??
    (db.frozen
      ? '工程交接后已锁定，请从接收端继续。'
      : deps.runs.isRunning(sessionId)
        ? '正在精剪，请先完成或取消草稿。'
        : current && !owned && !current.previewOnly
          ? '当前任务由其他会话执行。'
          : current &&
              (current.pending || (!current.previewOnly && !current.approved))
            ? '请先在对话中确认剪辑方向。'
            : undefined)
  const feedback = { open: 0, queued: 0, working: 0, review: 0, resolved: 0 }
  for (const f of current?.feedback ?? []) {
    feedback[f.status]++
    if (f.status !== 'resolved') feedback.open++
  }
  const sources = production.sources.map((s, i) => ({
    ...s,
    versions: s.versions.map((v, j) => {
      const version = project.production!.sources[i]!.versions[j]!
      return {
        id: v.id,
        note: v.note,
        missing: v.missing,
        recoverable: v.recoverable,
        files: version.files.map((f) => f.path),
        objects: version.bindings.map(({ id, kind, path }) => ({
          id,
          kind,
          path,
        })),
      }
    }),
  }))
  const pilots = []
  for (const p of production.pilots) {
    const {
      id,
      concept,
      sourceId,
      version,
      start,
      end,
      duration,
      hasAudio,
      adopted,
      stale,
      clipId,
      reasons,
    } = p
    const source = sources
      .find((s) => s.id === sourceId)
      ?.versions.find((v) => v.id === version)
    const url = await preview(ctx, p.sha256, deps.grantPreview)
    const reviewed =
      current?.versions.filter(
        (v) => v.pilotId === id && v.sha256 === p.sha256,
      ) ?? []
    const latest = reviewed.at(-1)
    const issue = !url
      ? '样片缺失或内容已发生变化。'
      : !source || source.missing.length
        ? '请先恢复制作源。'
        : stale
          ? '镜头基版已变化，请重新试拍。'
          : reviewed.some((v) => statusOf(v).required.length)
            ? '试拍仍有必须返修的问题。'
            : undefined
    pilots.push({
      id,
      concept,
      sourceId,
      version,
      start,
      end,
      duration,
      hasAudio,
      adopted,
      stale,
      clipId,
      reasons,
      url,
      gaps: gaps(latest),
      blocked: issue ?? blocked,
    })
  }
  const latest = await currentFilm(ctx, current)
  return {
    projectId: project.projectId,
    latest: latest && {
      versionId: latest.versionId,
      sha256: latest.sha256,
      confirmed: latest.viewedByUserAt !== undefined,
    },
    revision: project.revision,
    sources,
    pilots,
    groups: production.groups.map(({ id, name, count }) => ({
      id,
      name,
      count,
    })),
    events: production.events.map(({ id, at, after, subtitleId, offset }) => ({
      id,
      at,
      after,
      subtitleId,
      offset,
    })),
    feedback,
    blocked,
    deliveryBlock: deliveryBlock(ctx, blocked, feedback.open, current, latest),
    task: current && {
      taskId: current.taskId,
      mode: current.mode,
      owned,
      approved: current.approved,
      pending: !!current.pending,
      previewOnly: !!current.previewOnly,
    },
    gaps: [
      ...(feedback.open ? ['还有 ' + feedback.open + ' 条意见未复核。'] : []),
      ...gaps(latest),
    ],
  }
}

export type DirectorResult = Awaited<ReturnType<typeof directorStatus>> & {
  url?: string
  archive?: Awaited<ReturnType<typeof transfer>> & {
    mode?: string
    taskState?: string
  }
}

async function review(
  ctx: VideoProjectResult,
  deps: DirectorDeps,
  pilotIds?: string[],
) {
  const { service, agentExport } = deps
  if (!agentExport.reviewSiteDirectory || !agentExport.getReviewServer)
    fail('当前宿主未提供审片站。', 'review_unavailable')
  const pilots = ctx.project.production?.pilots ?? []
  const ids = pilotIds ?? pilots.map((p) => p.id)
  for (const id of ids) {
    const p = pilots.find((p) => p.id === id)
    if (!p) fail('找不到指定的试拍。', 'production_target_lost')
    if (
      (await portableDigest(blob(ctx.projectPath, p.sha256, true))) !== p.sha256
    )
      fail('样片缺失或内容已变化。', 'review_unavailable')
  }
  if (
    !ids.length &&
    !ctx.project.clips.length &&
    !ctx.project.motionScenes?.length
  )
    fail('工程还没有画面。', 'review_unavailable')
  const task = active(await loadTasks(ctx))
  const taskId = task?.taskId ?? (await previewTask(ctx))
  const server = await reviewLink(ctx, agentExport)
  let edition: Edition | undefined
  const lease = { taskId, epoch: task?.epoch ?? 1 }
  if (ids.length) {
    for (const id of ids) edition = await reviewPilot(ctx, id, lease)
  } else {
    const [{ settings }, { ffmpegPath }] = await Promise.all([
      service.getProjectManifest(ctx.sessionId),
      service.analysisStatus(),
    ])
    if (!ffmpegPath) fail('请先配置 FFmpeg。', 'ffmpeg_missing')
    edition = await renderReview(
      ctx,
      settings,
      agentExport,
      'requested',
      {
        ...agentExport.renderer,
        ffmpegPath,
        destination: '',
        fps: settings.fps,
        quality: settings.defaultExport.quality,
        resolveMotionAssets: (scene, signal) =>
          service.resolveMotionAssets(
            ctx.sessionId,
            ctx.project,
            scene,
            signal,
          ),
      },
      undefined,
      lease,
    )
  }
  if (!edition || active(await loadTasks(ctx))?.taskId !== taskId)
    fail('审片任务已变化。', 'task_transferred')
  return server + '#' + edition.versionId
}

export async function runDirector(
  input: DirectorInput,
  deps: DirectorDeps,
): Promise<DirectorResult> {
  const { sessionId } = input
  const inspect = async () => {
    const ctx = await deps.service.inspect(sessionId)
    if (
      input.kind !== 'status' &&
      ctx.project.revision !== input.expectedRevision
    )
      fail('工程已更新，请重新读取。', 'revision_conflict')
    if (
      ctx.readOnlyReason &&
      input.kind !== 'status' &&
      input.kind !== 'verify'
    )
      fail(ctx.readOnlyReason)
    return ctx
  }
  if (input.kind === 'status') return directorStatus(await inspect(), deps)
  const action = async () => {
    const ctx = await inspect()
    if (input.kind === 'review')
      return { url: await review(ctx, deps, input.pilotIds) }
    if (input.kind === 'confirmViewing') {
      if (reviewOperation())
        fail('请由本人在工作台确认。', 'confirmation_required')
      await update(ctx, async (db) => {
        const v = await currentFilm(ctx, active(db))
        if (!v || v.versionId !== input.versionId || v.sha256 !== input.sha256)
          fail('请核对当前完整样片后重新确认。', 'review_unavailable')
        // User attestation never supplies a director/independent assessment,
        // authorizes delivery, resolves feedback, or changes the task lease.
        v.viewedByUserAt ??= Date.now()
      })
      return {}
    }
    if (input.kind === 'recover' || input.kind === 'adopt') {
      const db = await loadTasks(ctx)
      const task = active(db)
      if (
        db.frozen ||
        (task && (!task.previewOnly || task.historyOnly || task.pending))
      )
        own(ctx, db)
      const { sessionId: _, ...production } = input
      const result = await withDesktopDirection(sessionId, () =>
        runProduction(
          deps.service,
          ctx,
          production,
          undefined,
          undefined,
          'user-ui',
        ),
      )
      if (
        !('status' in result) ||
        !['committed', 'recovered'].includes(result.status ?? '')
      )
        fail('请先在对话中确认剪辑方向，再重新操作。', 'confirmation_required')
      if (result.status === 'committed')
        deps.changed((await deps.service.inspect(sessionId)).project)
      return {}
    }
    return {
      archive: await transfer(
        ctx,
        input,
        undefined,
        reviewOperation() ? 'bound' : 'desktop',
      ),
    }
  }
  const result =
    input.kind === 'verify' || input.kind === 'pack' || input.kind === 'copy'
      ? await action()
      : await deps.runs.withLiveMotionTarget(sessionId, action)
  return {
    ...(await directorStatus(await deps.service.inspect(sessionId), deps)),
    ...result,
  }
}
