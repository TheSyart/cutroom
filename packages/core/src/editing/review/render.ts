import { assessExplanations } from './visual-explanation'
import { registrations } from './scenes-dependencies'
import type { TranscriptSegment } from '../analysis/captions'
import { captureModels } from './runtime-models'
function matchingIndex(
  t: Task,
  v: Edition,
  speech: readonly TranscriptSegment[],
) {
  return (
    !!v.reviewRange ||
    (!!v.scenes?.length &&
      v.speechHash === digest(speech) &&
      v.scenes.every((s) => s.registrationHash === digest(registrations(t, s))))
  )
}
import { sceneSnapshot } from './scenes'
import { freezeIntents } from './intent'
import { requireReceipt } from './receipts'
import { checkCompletion } from './completion'
import { assessmentInput, statusOf, type Assessment } from './assessment'
import { requireSelection } from './creative'
import { reviewOperation } from './agent'
import { projectOperation } from '../mcp-operation'
import { positions } from './positions'
import { durationViolation } from './direction'
import { actor, feedbackSnapshot } from './tasks'
import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, link, mkdir, realpath, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { ExportJobService } from '../export-jobs'
import type { ReviewServer } from './server'
type ReviewDeps = {
  speech?: readonly TranscriptSegment[]
  jobs: ExportJobService
  getReviewServer?: () => Promise<ReviewServer>
  reviewSiteDirectory?: string
}
import type { VideoProjectResult } from '../types'
import type { ProjectBaseSettings } from '../project-manifest'
import type { RenderVideoOptions } from '../export'
import { inspectRenderedVideo } from '../draft-review'
import { portableDigest } from '../project-layout'
import { recordWorkspaceOutput } from '../workspace-inputs'
import { editionPath } from './server'
import {
  active,
  digest,
  fail,
  loadTasks,
  own,
  privateDir,
  update,
  type Edition,
  type Task,
  type Ledger,
} from './tasks'

type Snapshot = VideoProjectResult
export async function sourceKey(ctx: Snapshot, settings: ProjectBaseSettings) {
  const fingerprints = new Map<string, string>()
  for (const asset of ctx.project.assets) {
    const file = join(ctx.projectPath, asset.path)
    const path = await realpath(file).catch(() => null)
    if (!path || (path !== file && path !== asset.linkedSource?.path))
      fail('素材离线或来源已变化。', 'review_unavailable')
    const fingerprint = await portableDigest(path)
    if (
      !fingerprint ||
      (asset.linkedSource?.sha256 && asset.linkedSource.sha256 !== fingerprint)
    )
      fail('素材内容需要重新校验。', 'review_unavailable')
    fingerprints.set(asset.id, fingerprint)
  }
  const key = digest([
    'review-v3-receipts-scenes',
    ctx.project,
    settings,
    [...fingerprints],
  ])
  return { key, fingerprints }
}
function touchPending(t: Task, count: number) {
  return (
    t.feedback.length !== count ||
    t.feedback.some((f) => f.status !== 'resolved')
  )
}
export function checkFeedback(t: Task, v: Edition) {
  const violation = durationViolation(t.policy, v.duration)
  if (violation) fail(violation, 'delivery_unverified')
  if (
    !t.approved ||
    t.pending ||
    v.stage !== 'final' ||
    v.qc.length ||
    v.reviewRange ||
    (v.directionVersion !== undefined &&
      t.directionVersion !== v.directionVersion)
  )
    fail('方向、最终版本或复检尚未通过。', 'delivery_unverified')
  const open = t.feedback.filter((f) => {
    const last = f.results.at(-1)
    const result = t.versions.find((x) => x.versionId === last?.versionId)
    return (
      f.status === 'queued' ||
      f.status === 'working' ||
      !v.feedbackIds.includes(f.feedbackId) ||
      !result ||
      !f.claimId ||
      v.claims?.[f.feedbackId] !== f.claimId ||
      result.revision > v.revision ||
      result.createdAt > v.createdAt
    )
  })
  if (open.length)
    fail(
      '仍需返修或重新复检：' + open.map((f) => f.feedbackId).join(', '),
      'feedback_pending',
    )
}
export async function deliver(
  ctx: Snapshot,
  settings: ProjectBaseSettings,
  versionId: string,
  qa: string,
  confirmation: string | undefined,
  refresh: () => Promise<{ snapshot: Snapshot; settings: ProjectBaseSettings }>,
  exportSrt = settings.defaultExport.exportSrt,
  stillManaged?: () => Promise<boolean>,
) {
  const original = own(ctx, await loadTasks(ctx))
  const v = original.versions.find((v) => v.versionId === versionId)
  if (!v) fail('找不到最终版本。')
  const dir = join(ctx.projectPath, 'exports')
  await mkdir(dir, { recursive: true })
  if ((await realpath(dir)) !== dir) fail('交付目录无效。')
  const source = editionPath(ctx, v)
  const target = join(dir, 'Cutroom-' + v.versionId + '.mp4')
  const companion = async () => {
    if (!exportSrt) return {}
    const { serializeSubtitlesToSrt } = await import('../srt')
    const text = serializeSubtitlesToSrt(ctx.project.subtitles ?? [])
    if (!text) return {}
    const srtPath = target.slice(0, -4) + '.srt'
    const { writeFile, readFile } = await import('node:fs/promises')
    try {
      await writeFile(srtPath, text, { flag: 'wx' })
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      if (
        (await realpath(srtPath)) !== srtPath ||
        (await readFile(srtPath, 'utf8')) !== text
      )
        fail('字幕文件冲突。', 'delivery_unverified')
    }
    return { srtPath }
  }
  requireSelection(original, ctx)
  const sourceInfo = await sourceKey(ctx, settings)
  const prior = original.deliveries.find((d) => d.versionId === versionId)
  if (prior?.status === 'delivered') {
    if (touchPending(original, prior.batchCount))
      fail('有新一轮返修意见，请先处理。', 'feedback_pending')
    checkFeedback(original, v)
    const review = await checkCompletion(ctx, original, v)
    if (sourceInfo.key !== v.key || (await portableDigest(target)) !== v.sha256)
      fail('历史成片已被替换。', 'delivery_unverified')
    return {
      status: 'delivered',
      versionId,
      exportPath: target,
      sha256: v.sha256,
      replayed: true,
      ...(await companion()),
      review,
    }
  }
  async function checkGrant(t: Task) {
    const grant = t.delegation
    if (
      grant &&
      (grant.owner !== t.owner ||
        grant.epoch !== t.epoch ||
        grant.directionVersion !== t.directionVersion ||
        !(await stillManaged?.()))
    )
      fail('当前版本不在原工程的托管授权范围内。', 'confirmation_required')
  }
  await checkGrant(original)
  if (original.mode === 'ordinary' && !confirmation && !original.delegation)
    fail('请在对话中确认这个最终版本。', 'confirmation_required')
  checkFeedback(original, v)
  if (sourceInfo.key !== v.key || (await portableDigest(source)) !== v.sha256)
    fail('最终版已过期，请重新生成。', 'delivery_unverified')
  let reviewed = await checkCompletion(ctx, original, v)
  const verify = async (t: Task) => {
    await checkGrant(t)
    const current = t.versions.find((x) => x.versionId === versionId)
    if (!current || current.sha256 !== v.sha256)
      fail('待交付版本已失效。', 'delivery_unverified')
    requireSelection(t, ctx)
    checkFeedback(t, current)
    reviewed = await checkCompletion(ctx, t, current)
    if (
      t.deliveries.some(
        (d) => d.versionId === versionId && d.batchCount !== t.feedback.length,
      )
    )
      fail('新意见需重新复检。', 'feedback_pending')
  }
  await update(ctx, async (db) => {
    const t = own(ctx, db, original.taskId, original.epoch)
    await verify(t)
    if (!t.deliveries.some((d) => d.versionId === versionId))
      t.deliveries.push({
        versionId,
        sha256: v.sha256,
        qa,
        confirmation: t.mode === 'ordinary' ? confirmation : undefined,
        status: 'preparing',
        batchCount: t.feedback.length,
      })
  })
  let subtitle: { srtPath?: string } = {}
  const tmp = join(dir, '.review-' + randomUUID() + '.mp4')
  try {
    await copyFile(
      source,
      tmp,
      constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
    )
    const fresh = await refresh()
    if (
      fresh.snapshot.projectPath !== ctx.projectPath ||
      (await sourceKey(fresh.snapshot, fresh.settings)).key !== v.key ||
      (await portableDigest(tmp)) !== v.sha256
    )
      fail('候选版本已改变。', 'delivery_unverified')
    await update(ctx, async (db) => {
      const t = own(ctx, db, original.taskId, original.epoch)
      await verify(t)
      if ((await realpath(dir)) !== dir) fail('交付目录改变。')
      // Verify the companion before making the MP4 or its receipt visible.
      subtitle = await companion()
      try {
        await link(tmp, target)
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      }
      if ((await portableDigest(target)) !== v.sha256)
        fail('目标文件冲突。', 'delivery_unverified')
      t.deliveries.find((d) => d.versionId === versionId)!.status = 'delivered'
      for (const f of t.feedback)
        if (f.status === 'review') f.status = 'resolved'
    })
  } finally {
    await unlink(tmp).catch(() => {})
  }
  await recordWorkspaceOutput(ctx, target, {
    sha256: v.sha256,
    revision: v.revision,
    source: 'export',
  })
  return {
    status: 'delivered',
    versionId,
    exportPath: target,
    sha256: v.sha256,
    ...subtitle,
    review: reviewed,
    replayed: false,
    verifiedBy: original.mode === 'managed' ? 'agent' : 'user',
  }
}

type Work = { done: Promise<Edition>; started: Promise<string> }
const rendering = new Map<string, Work>()
const checking = new Set<string>()
export function isChecking(jobId: string) {
  return checking.has(jobId)
}

// The desktop can request a local viewing copy without taking the Agent's
// editing lease. Agent invocations always go through own().
type DesktopReview = Pick<Task, 'taskId' | 'epoch'>
function reviewTask(ctx: Snapshot, db: Ledger, desktop?: DesktopReview) {
  if (!desktop) return own(ctx, db)
  const task = active(db)
  if (
    reviewOperation() ||
    ctx.readOnlyReason ||
    db.frozen ||
    !task ||
    task.historyOnly ||
    task.taskId !== desktop.taskId ||
    task.epoch !== desktop.epoch
  )
    fail('审片任务已变化，请重新打开审片。', 'task_transferred')
  return task
}

export async function renderReview(
  ctx: Snapshot,
  settings: ProjectBaseSettings,
  deps: ReviewDeps,
  stage: Edition['stage'],
  options: RenderVideoOptions,
  onStarted?: (id: string) => void,
  desktopReview?: DesktopReview,
) {
  if (desktopReview && (stage !== 'requested' || options.reviewRange))
    fail('桌面预览仅可请求全片审片。', 'task_transferred')
  const t = reviewTask(ctx, await loadTasks(ctx), desktopReview)
  if (!ctx.project.clips.length && !ctx.project.motionScenes?.length)
    fail('工程还没有画面。', 'review_unavailable')
  const { key, fingerprints } = await sourceKey(ctx, settings)
  if (stage === 'final' && t.feedback.some((f) => f.status === 'queued'))
    fail('有未领取的批注，请先读取并安排返修。', 'feedback_pending')
  const speech = deps.speech ?? []
  const stamp = feedbackSnapshot(t)
  if (stage === 'final' && options.reviewRange) fail('区间试拍不能作为成片。')
  const rangeKey = options.reviewRange ? digest(options.reviewRange) : undefined
  const fingerprint = digest([
    ctx.projectPath,
    t.taskId,
    t.epoch,
    key,
    stage,
    rangeKey,
    stamp,
    t.objects,
    t.intents,
    speech,
  ])
  const running = rendering.get(fingerprint)
  if (running) {
    if (onStarted) void running.started.then(onStarted)
    return running.done
  }
  let begin!: (id: string) => void
  const started = new Promise<string>((resolve) => {
    begin = resolve
  })
  if (onStarted) void started.then(onStarted)
  async function run() {
    const dir = join(await privateDir(ctx.projectPath), 'reviews')
    await mkdir(dir, { recursive: true, mode: 0o700 })
    if ((await realpath(dir)) !== dir) fail('审片目录无效。')
    const existing = [...t.versions]
      .reverse()
      .find(
        (v) =>
          matchingIndex(t, v, speech) &&
          v.key === key &&
          v.stage === stage &&
          v.rangeKey === rangeKey &&
          v.directionVersion === stamp.directionVersion &&
          digest(v.claims ?? {}) === digest(stamp.claims) &&
          digest(v.feedbackIds) === digest(stamp.feedbackIds),
      )
    if (
      existing &&
      (await portableDigest(editionPath(ctx, existing))) === existing.sha256
    ) {
      if (existing.locator) return existing
      // Upgrade an old index only after verifying both the full render key
      // and media digest. Historical snapshots are never guessed.
      return update(ctx, (db) => {
        const task = desktopReview
          ? reviewTask(ctx, db, desktopReview)
          : own(ctx, db, t.taskId, t.epoch)
        const cached = task.versions.find(
          (v) => v.versionId === existing.versionId,
        )
        if (!cached || cached.sha256 !== existing.sha256 || cached.key !== key)
          fail('样片已变化，请重新审片。', 'review_unavailable')
        if (!cached.locator)
          Object.assign(
            cached,
            positions(
              ctx.project,
              cached.duration,
              fingerprints,
              cached.reviewRange,
            ),
          )
        return cached
      })
    }
    const versionId = randomUUID()
    const destination = editionPath(ctx, { versionId })
    const capture = captureModels(options.renderMotionFrame)
    const job = await deps.jobs.start(ctx, 'agent', {
      ...options,
      renderMotionFrame: capture.render,
      destination,
      recordWorkspaceOutput: false,
      deliveryFolder: false,
      reviewOnly: true,
      format: 'mp4',
      exportSrt: false,
      exportVideo: true,
      brandOutro: stage === 'final' && settings.defaultExport.brandOutro,
      codec: stage === 'final' ? settings.defaultExport.codec : 'h264',
      resolutionPreset:
        stage === 'final' ? settings.defaultExport.resolutionPreset : '720p',
    })
    checking.add(job.jobId)
    begin(job.jobId)
    try {
      const rendered = await job.done
      const receipt = await deps.jobs.status(ctx, job.jobId)
      if (
        receipt.availability !== 'available' ||
        !receipt.output?.videoCodec ||
        receipt.output.path !== destination ||
        (await sourceKey(ctx, settings)).key !== key
      )
        fail('样片校验失败。', 'review_unavailable')
      const index = positions(
        ctx.project,
        receipt.output.duration,
        fingerprints,
        rendered.reviewRange,
        undefined,
        speech,
      )
      const qc: string[] = []
      const holds: NonNullable<Edition['holds']> = []
      if (stage === 'final') {
        const result = await inspectRenderedVideo(ctx, rendered, {
          ffmpegPath: options.ffmpegPath,
          signal: options.signal,
          motionCues: index.motionReview,
          inspectCaptions: true,
        })
        if (!result.completeDecode) qc.push('未完整解码')
        const issues = new Map<string, number>()
        for (const issue of result.issues)
          if (issue.code === 'motion_still')
            holds.push({
              start: issue.start,
              end: issue.end,
              message: issue.message,
            })
          else if (issue.severity === 'error')
            issues.set(issue.message, (issues.get(issue.message) ?? 0) + 1)
        for (const [message, count] of issues)
          qc.push(message + (count > 1 ? '（共 ' + count + ' 处）' : ''))
      }
      if (Boolean(options.reviewRange) !== Boolean(rendered.reviewRange))
        fail('区间渲染回执与请求不一致。')
      const v: Edition = {
        versionId,
        runtimeModels: capture.read(),
        key,
        qc,
        holds,
        speechHash: digest(speech),
        jobId: job.jobId,
        stage,
        sha256: receipt.output.sha256,
        duration: receipt.output.duration,
        hasAudio: Boolean(receipt.output.audioCodec),
        createdAt: receipt.createdAt,
        revision: ctx.project.revision,
        ...index,
        author: t.owner,
        ...stamp,
        rangeKey,
        reviewRange: rendered.reviewRange,
      }
      await update(ctx, (db) => {
        const task = desktopReview
          ? reviewTask(ctx, db, desktopReview)
          : own(ctx, db, t.taskId, t.epoch)
        if (task.directionVersion !== stamp.directionVersion)
          fail('渲染期间方向已改变。')
        freezeIntents(task, v)
        v.scenes = sceneSnapshot(ctx, task, v, fingerprints, settings)
        task.versions.push(v)
        task.versions.sort((a, b) => a.createdAt - b.createdAt)
      })
      return v
    } finally {
      checking.delete(job.jobId)
    }
  }
  const work = run()
  rendering.set(fingerprint, { done: work, started })
  try {
    return await work
  } finally {
    rendering.delete(fingerprint)
  }
}
export async function reviewLink(
  ctx: Snapshot,
  deps: Pick<ReviewDeps, 'getReviewServer' | 'reviewSiteDirectory'>,
) {
  const task = active(await loadTasks(ctx))
  if (!task || !deps.getReviewServer || !deps.reviewSiteDirectory)
    fail('请先创建剪辑任务并在 Cutroom 中打开。', 'review_unavailable')
  return (await deps.getReviewServer()).link(
    ctx,
    deps.reviewSiteDirectory,
    task.taskId,
  )
}

// Reuse the verified precision render without spending another review pass.
export async function attachDraft(
  ctx: Snapshot,
  path: string,
  duration: number,
  errors: string[],
  scope: string,
  began?: Task,
  hasAudio?: boolean,
  holds?: Edition['holds'],
  speech: readonly TranscriptSegment[] = [],
  runtimeModels?: Edition['runtimeModels'],
) {
  const { previewTask } = await import('./tasks')
  if (!active(await loadTasks(ctx))) await previewTask(ctx)
  const initial = own(ctx, await loadTasks(ctx))
  const task = own(
    ctx,
    await loadTasks(ctx),
    (began ?? initial).taskId,
    (began ?? initial).epoch,
  )
  const sha256 = await portableDigest(path)
  if (!sha256) fail('草稿样片不可用。', 'review_unavailable')
  const key = digest(['draft-v3', scope, sha256])
  const same = task.versions
    .slice()
    .reverse()
    .find((v) => v.key === key && matchingIndex(task, v, speech))
  if (same && (await portableDigest(editionPath(ctx, same))) === sha256)
    return same.versionId
  const versionId = randomUUID()
  const dir = join(await privateDir(ctx.projectPath), 'reviews')
  await mkdir(dir, { recursive: true, mode: 0o700 })
  if ((await realpath(dir)) !== dir) fail('审片目录无效。')
  const dst = editionPath(ctx, { versionId })
  await copyFile(
    path,
    dst,
    constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
  )
  if ((await portableDigest(dst)) !== sha256)
    fail('审片文件已变化。', 'review_unavailable')
  const fingerprints = new Map<string, string>()
  for (const asset of ctx.project.assets) {
    const file = await realpath(join(ctx.projectPath, asset.path))
    const value = await portableDigest(file)
    if (!value) fail('无法核验草稿素材。', 'review_unavailable')
    fingerprints.set(asset.id, value)
  }
  await update(ctx, (db) => {
    const t = own(ctx, db, task.taskId, task.epoch)
    const v: Edition = {
      versionId,
      runtimeModels,
      holds,
      speechHash: digest(speech),
      key,
      jobId: randomUUID(),
      stage: t.feedback.length ? 'revision' : 'fine',
      hasAudio,
      sha256,
      duration,
      createdAt: Date.now(),
      revision: ctx.project.revision,
      qc: [...new Set(errors)],
      ...positions(
        ctx.project,
        duration,
        fingerprints,
        undefined,
        undefined,
        speech,
      ),
      author: t.owner,
      ...(began
        ? feedbackSnapshot(began)
        : { feedbackIds: [], directionVersion: t.directionVersion }),
    }
    freezeIntents(t, v)
    v.scenes = sceneSnapshot(ctx, t, v, fingerprints)
    t.versions.push(v)
  })
  return versionId
}

// An assessor may write a report without acquiring editing rights. A change of
// ownership does not turn the original filmmaker into an independent reviewer.
export async function recordAssessment(
  ctx: Snapshot,
  report: Omit<
    Assessment,
    'reviewer' | 'submittedAt' | 'evidence' | 'hostPrincipal'
  >,
  independentSession?: string,
  suppliedEvidence?: Assessment['evidence'],
) {
  return update(ctx, async (db) => {
    const task = active(db)
    const v = task?.versions.find((item) => item.versionId === report.versionId)
    if (
      !task ||
      !v ||
      v.sha256 !== report.sha256 ||
      (await portableDigest(editionPath(ctx, v))) !== v.sha256
    )
      fail('请重新核对审片版本及实际文件。', 'review_unavailable')
    if (independentSession && report.role !== 'independent')
      fail('自动评审身份无效。')
    const reviewer = independentSession ?? actor(ctx)
    if (report.role === 'director') own(ctx, db)
    else if (reviewer === task.owner || reviewer === v.author || !v.author)
      fail(
        '本版作者或当前导演不能独立审查自己制作的版本。',
        'reviewer_conflict',
      )
    if (report.issues.some((issue) => issue.at > v.duration))
      fail('问题超出样片时长。')
    if (
      report.role === 'director' &&
      report.visual === 'full' &&
      !v.reviewRange &&
      !v.pilotId
    ) {
      const fixes = assessExplanations(
        task.policy.screenplay,
        v.duration,
        report.explanations,
      )
      if (fixes.length) {
        if (fixes.length + report.issues.length > 100)
          fail('动效返修与其他意见合计超过 100 条，请合并重复问题。')
        report = { ...report, issues: [...report.issues, ...fixes] }
      }
    } else if (report.explanations) fail('仅导演整片自检可提交概念观察。')
    const reports = (v.assessments ??= [])
    let externalEvidence: Assessment['evidence']
    const op = projectOperation.getStore()
    const scope = op?.source === 'external_mcp' ? op.externalScope : undefined
    const hostPrincipal =
      scope && scope.indexOf('/') > 0
        ? digest(scope.slice(0, scope.indexOf('/')))
        : undefined
    if (report.hostReview && !independentSession) {
      const { observations } = report.hostReview
      if (
        report.role !== 'independent' ||
        independentSession ||
        !hostPrincipal ||
        !scope?.includes('/review/') ||
        !reports.some(
          (r) =>
            r.role === 'director' &&
            r.reviewer === task.owner &&
            r.visual === 'full' &&
            (v.hasAudio === false || r.audio === 'listened') &&
            r.hostPrincipal === hostPrincipal,
        ) ||
        observations.some((o) => o.at > v.duration) ||
        (report.visual === 'full' &&
          !observations.some((o) => o.kind === 'video')) ||
        (report.audio === 'listened' &&
          !observations.some((o) => o.kind === 'audio'))
      )
        fail(
          '须由同一宿主另开子会话，核对本版自检及实际视听观察。',
          'reviewer_conflict',
        )
      externalEvidence = {
        source: 'host',
        hostSession: reviewer,
        recipientHash: hostPrincipal,
        start: 0,
        end: v.duration,
        media: [],
        observations,
      }
    }
    const evidence = externalEvidence ?? suppliedEvidence
    const needsReceipt =
      report.role === 'independent' && evidence?.source === 'host'
    if (needsReceipt) {
      if (
        !evidence ||
        evidence.hostSession !== reviewer ||
        !evidence.observations.length
      )
        fail('独立审片缺少本次独立会话的观察。', 'reviewer_conflict')
      requireReceipt(task, reviewer, v.versionId, v.sha256)
    }
    // Stored reports are serialized in schema order. Normalize generated fixes
    // once so reordered JSON on retries does not create duplicate feedback.
    const reportHash = digest(assessmentInput.parse(report))
    const prior = reports.find(
      ({
        reviewer: id,
        submittedAt: _,
        evidence: _e,
        hostPrincipal: _host,
        receiptEpoch: _receipt,
        ...stored
      }) =>
        id === reviewer &&
        _e?.scopeKey === evidence?.scopeKey &&
        digest(stored) === reportHash,
    )
    if (
      !prior &&
      evidence?.panel &&
      reports.some(
        (r) =>
          r.evidence?.panel?.seat === evidence.panel!.seat &&
          r.evidence?.standardId === evidence.standardId &&
          r.evidence?.phase === evidence.phase,
      )
    )
      fail('该审片席位已有结果，请回读当前进度。', 'reviewer_conflict')
    if (!prior) {
      reports.push({
        ...report,
        reviewer,
        ...(needsReceipt ? { receiptEpoch: task.epoch } : {}),
        evidence,
        hostPrincipal,
        submittedAt: Date.now(),
      })
      const batchId = randomUUID()
      // A rejected treatment must not add repairs to the chosen treatment.
      if (!v.pilotId)
        for (const issue of report.issues.filter(
          (i) => i.severity === 'required',
        ))
          task.feedback.push({
            feedbackId: randomUUID(),
            batchId,
            versionId: v.versionId,
            at: issue.at,
            status: 'queued',
            text: [issue.observation, issue.change]
              .filter(Boolean)
              .join('。')
              .slice(0, 1600),
            results: [],
          })
    }
    return {
      versionId: v.versionId,
      replayed: !!prior,
      ...statusOf(v),
      ...(report.role === 'director' && v.motionReview
        ? {
            reviewWindows: v.motionReview,
            holds: v.holds,
            intents: v.intents,
          }
        : {}),
    }
  })
}

export async function reviewPilot(
  ctx: Snapshot,
  pilotId: string,
  desktopReview?: DesktopReview,
  analysis?: { ffmpegPath: string; signal?: AbortSignal },
) {
  const pilot = ctx.project.production?.pilots.find((v) => v.id === pilotId)
  if (!pilot) fail('找不到试拍版本。', 'production_target_lost')
  const { blob } = await import('../production/files')
  const file = blob(ctx.projectPath, pilot.sha256, true)
  if ((await portableDigest(file)) !== pilot.sha256)
    fail('试拍内容已变化。', 'review_unavailable')
  // Decode outside the task lock. An unavailable visual hint may not
  // prevent review, and the trace is never accepted as a viewing receipt.
  const saved =
    analysis &&
    active(await loadTasks(ctx))?.versions.find(
      (v) => v.pilotId === pilotId && v.sha256 === pilot.sha256 && v.rehearsal,
    )
  const rehearsal =
    analysis &&
    (saved?.rehearsal ??
      (await (
        await import('../production/rehearsal')
      )
        .measureRehearsal(analysis.ffmpegPath, file, analysis.signal)
        .catch(() => {
          analysis.signal?.throwIfAborted()
          return undefined
        })))
  const dir = join(await privateDir(ctx.projectPath), 'reviews')
  await mkdir(dir, { recursive: true, mode: 0o700 })
  if ((await realpath(dir)) !== dir) fail('审片目录已改变。')
  return update(ctx, async (db) => {
    const t = reviewTask(ctx, db, desktopReview)
    const key = digest([
      'pilot',
      pilot.id,
      pilot.version,
      pilot.sha256,
      t.directionVersion,
    ])
    const previous = t.versions.find((v) => v.key === key)
    if (
      previous &&
      (await portableDigest(editionPath(ctx, previous))) === pilot.sha256
    ) {
      if (rehearsal) previous.rehearsal = rehearsal
      if (!previous.locator)
        Object.assign(
          previous,
          positions(ctx.project, pilot.duration, new Map(), undefined, pilot),
        )
      return previous
    }
    const v: Edition = {
      versionId: randomUUID(),
      jobId: randomUUID(),
      key,
      author: t.owner,
      pilotId,
      rehearsal,
      directionVersion: t.directionVersion,
      stage: 'requested',
      sha256: pilot.sha256,
      duration: pilot.duration,
      revision: ctx.project.revision,
      qc: [],
      createdAt: Date.now(),
      ...positions(ctx.project, pilot.duration, new Map(), undefined, pilot),
      feedbackIds: [],
    }
    const dst = editionPath(ctx, v)
    await copyFile(
      file,
      dst,
      constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
    )
    if ((await portableDigest(dst)) !== pilot.sha256)
      fail('试拍内容已变化。', 'review_unavailable')
    t.versions.push(v)
    return v
  })
}
