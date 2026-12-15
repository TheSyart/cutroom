import type { ProjectBaseSettings } from '../project-manifest'
import { requireReceipt } from './receipts'
import { dependencies, registrations } from './scenes-dependencies'
import type { SceneReport, SceneSnapshot, SceneState } from './scenes-schema'
import {
  digest,
  fail,
  type Context,
  type Edition,
  type Task,
} from './task-schema'
// Legacy reports without severity remain blocking.
const required = (issue: SceneReport['issues'][number]) =>
  issue.severity !== 'suggestion'
export function state(t: Task): SceneState {
  return (t.sceneState ??= { reports: [], rounds: [], decisions: [] })
}

export function budget(t: Task, s: SceneSnapshot) {
  const ids = new Set([s.sceneId, ...s.parents])
  const history = t.sceneState?.rounds.filter((r) => ids.has(r.sceneId)) ?? []
  const rounds = history.reduce((n, r) => Math.max(n, r.number), 0)
  const decisions =
    t.sceneState?.decisions.filter((d) => d.sceneId === s.sceneId) ?? []
  const limit = 3 + decisions.reduce((n, d) => n + (d.rounds ?? 0), 0)
  const seen = new Set<string>()
  const rejections =
    t.sceneState?.reports
      .slice()
      .reverse()
      .filter((r) => {
        if (
          !ids.has(r.sceneId) ||
          seen.has(r.sceneId) ||
          r.role !== 'independent'
        )
          return false
        seen.add(r.sceneId)
        return (
          r.issues.some(required) &&
          !history.some((round) =>
            round.sources
              ? round.sources.some(
                  (source) =>
                    source.sceneId === r.sceneId &&
                    source.versionId === r.versionId,
                )
              : round.sceneId === r.sceneId && round.from === r.versionId,
          )
        )
      }) ?? []
  return { rounds, limit, decisions, rejections, history }
}

// Called inside the ledger transaction, only after rendering and hashing
// succeeded. An unresolved review has no new rejection to spend against.
export function sceneSnapshot(
  ctx: Context,
  t: Task,
  v: Edition,
  files: ReadonlyMap<string, string>,
  settings?: ProjectBaseSettings,
) {
  if (v.reviewRange || v.pilotId) return undefined
  const list = dependencies(ctx, t, v, files, settings)
  for (const s of list) {
    const { rounds, limit, rejections } = budget(t, s)
    const first = rejections[0]
    if (!first || rounds >= limit || v.qc.length) continue
    // A merge is one repair. All source rejections must predate this render
    // and be superseded by it, or none of them can be charged.
    if (
      !rejections.every((r) => {
        const origin = t.versions.find((e) => e.versionId === r.versionId)
        const before = origin?.scenes?.find((x) => x.sceneId === r.sceneId)
        return (
          before &&
          v.createdAt >= r.submittedAt &&
          before.content !== s.content &&
          v.sha256 !== origin?.sha256
        )
      })
    )
      continue
    const sources = rejections.map((r) => ({
      sceneId: r.sceneId,
      versionId: r.versionId,
      issueIds: r.issues.filter(required).map((i) => i.id),
    }))
    state(t).rounds.push({
      sceneId: s.sceneId,
      number: rounds + 1,
      from: first.versionId,
      sources,
      issueIds: sources.flatMap((source) => source.issueIds),
      versionId: v.versionId,
      jobId: v.jobId,
      fingerprint: s.fingerprint,
      createdAt: v.createdAt,
    })
  }
  return list
}

export function pair(t: Task, v: Edition, s: SceneSnapshot) {
  const info = budget(t, s)
  const rejection = info.rejections[0]
  // An issue at the cap may only be accepted for the edition the child saw.
  // Recheck unchanged footage on a new edition without spending another repair.
  const recheck =
    info.rounds >= info.limit &&
    info.rejections.length === 1 &&
    rejection?.sceneId === s.sceneId &&
    rejection.fingerprint === s.fingerprint &&
    rejection.versionId !== v.versionId
  const reports =
    t.sceneState?.reports.filter(
      (r) => r.epoch === t.epoch && (!recheck || r.versionId === v.versionId),
    ) ?? []
  const independent = reports
    .slice()
    .reverse()
    .find(
      (r) =>
        r.sceneId === s.sceneId &&
        r.fingerprint === s.fingerprint &&
        r.role === 'independent',
    )
  const director = reports
    .slice()
    .reverse()
    .find(
      (r) =>
        r.sceneId === s.sceneId &&
        r.fingerprint === s.fingerprint &&
        r.role === 'director' &&
        (!independent || r.versionId === independent.versionId),
    )
  return {
    ...info,
    pending: recheck ? undefined : rejection,
    director,
    independent,
  }
}
export function scenesSelfReviewed(t: Task, v: Edition, host?: string) {
  return (
    !!v.scenes?.length &&
    v.scenes.every((s) => {
      const { director, independent } = pair(t, v, s)
      if (
        !director ||
        director.reviewer !== t.owner ||
        director.issues.some(required) ||
        !valid(t, director, s) ||
        (host && director.hostPrincipal !== host)
      )
        return false
      return director.versionId === v.versionId || !!independent
    })
  )
}
function valid(t: Task, r: SceneReport, s: SceneSnapshot) {
  const v = t.versions.find((e) => e.versionId === r.versionId)
  return (
    v &&
    v.author &&
    v.sha256 === r.sha256 &&
    v.scenes?.some(
      (x) => x.sceneId === s.sceneId && x.fingerprint === s.fingerprint,
    ) &&
    r.taskId === t.taskId
  )
}
export function verify(
  t: Task,
  s: SceneSnapshot,
  d: SceneReport,
  r: SceneReport,
) {
  if (
    !valid(t, d, s) ||
    !valid(t, r, s) ||
    d.versionId !== r.versionId ||
    d.submittedAt > r.submittedAt ||
    d.issues.some(required) ||
    d.reviewer !== t.owner ||
    d.hostPrincipal !== r.hostPrincipal ||
    (d.observation === r.observation && d.impact === r.impact) ||
    d.reviewer === r.reviewer ||
    t.versions.find((e) => e.versionId === r.versionId)?.author === r.reviewer
  )
    fail('幕的版本、作者或自检无效。')
  requireReceipt(t, r.reviewer, r.versionId, r.sha256, {
    sceneId: s.sceneId,
    start: s.reviewStart,
    end: s.reviewEnd,
  })
}

const hints = {
  self: '制作端逐幕自检',
  independent: '由独立会话补齐本幕音画读取及意见',
  repair: '合并问题返修，渲染后重新自检',
  decision: '自动返修已用尽，等待用户明确决定',
  complete: '保留本幕结论',
  accepted: '保留原报告及用户接受记录',
  blocked: '核实素材、版本及读取凭据',
}
export function progress(t: Task, v: Edition, s: SceneSnapshot) {
  const { rounds, limit, pending, decisions, history, director, independent } =
    pair(t, v, s)
  const priority = t.feedback.some((f) => {
    const at = f.projectAt ?? f.at
    return (
      (f.status === 'queued' || f.status === 'working') &&
      (f.subject?.sceneId === s.sceneId || (at >= s.start && at < s.end))
    )
  })
  const report = pending ?? independent ?? director
  const issues = (report?.issues ?? []).map((i) => ({
    ...i,
    accepted: decisions.some(
      (d) =>
        d.choice === 'accept' &&
        d.fingerprint === s.fingerprint &&
        d.versionId === v.versionId &&
        d.issueIds?.includes(i.id),
    ),
  }))
  const result = (
    status: keyof typeof hints,
    next: string = hints[status],
  ) => ({
    sceneId: s.sceneId,
    name: s.name,
    fingerprint: s.fingerprint,
    start: s.start,
    end: s.end,
    at: s.start,
    reviewStart: s.reviewStart,
    reviewEnd: s.reviewEnd,
    clipIds: s.clipIds,
    motionIds: s.motionIds,
    assetIds: s.assetIds,
    parents: s.parents,
    rounds,
    limit,
    issues,
    status,
    next,
    priority,
    reviewVersionId: report?.versionId,
    attempts: history,
  })
  if (s.modelGaps?.length) return result('blocked', s.modelGaps.join('、'))
  const registrationsInScene = registrations(t, s)
  if (digest(registrationsInScene) !== s.registrationHash)
    return result('blocked', '对象登记已变化，重新生成幕版本')
  const latestChecks = new Set<string>()
  for (const c of (t.assetChecks ?? []).slice().reverse()) {
    const objectId = c.archive?.objectId
    const id = objectId ?? c.assetId
    if (!id || latestChecks.has(id)) continue
    const dependency = objectId
      ? registrationsInScene.find((o) => o.id === id)?.sha256
      : s.sources.find(([key]) => key === id)?.[1]
    if (!dependency) continue
    latestChecks.add(id)
    if (
      c.epoch !== t.epoch ||
      c.self.sha256 !== dependency ||
      c.self.verdict !== 'passed' ||
      c.other?.verdict !== 'passed' ||
      !c.reviewer
    )
      return result('blocked', '当前幕素材需返修或补审：' + id)
    try {
      requireReceipt(t, c.reviewer, c.id, dependency)
    } catch (e) {
      return result('blocked', String(e))
    }
  }
  if (
    pending &&
    (pending.fingerprint !== s.fingerprint || pending.epoch !== t.epoch)
  )
    return rounds >= limit ? result('decision') : result('repair')
  if (!director || (!independent && director.versionId !== v.versionId))
    return result('self')
  if (director.issues.some(required)) return result('repair')
  if (!independent) return result('independent')
  try {
    verify(t, s, director, independent)
  } catch (e) {
    return result('blocked', String(e))
  }
  if (issues.some((i) => required(i) && !i.accepted))
    return result(rounds >= limit ? 'decision' : 'repair')
  return result(issues.some(required) ? 'accepted' : 'complete')
}

export function sceneProgress(t: Task, v: Edition) {
  return (v.scenes ?? [])
    .map((s) => progress(t, v, s))
    .sort(
      (a, b) => Number(b.priority) - Number(a.priority) || a.start - b.start,
    )
}
export function requireScenes(t: Task, v: Edition) {
  if (!v.scenes?.length || v.reviewRange || v.pilotId)
    fail('缺少整片逐幕版本，请重新渲染。', 'delivery_unverified')
  let end = 0
  for (const s of v.scenes) {
    if (
      s.start > end + 1e-7 ||
      s.end <= s.start ||
      s.reviewStart > s.start ||
      s.reviewEnd < s.end
    )
      fail('幕时间范围不完整。', 'delivery_unverified')
    end = Math.max(end, s.end)
  }
  if (end !== v.duration)
    fail('幕时间范围未覆盖候选片。', 'delivery_unverified')
  const gaps = sceneProgress(t, v).filter(
    (s) => s.status !== 'complete' && s.status !== 'accepted',
  )
  if (gaps.length)
    fail(
      gaps.map((s) => s.name + ' (' + s.sceneId + ') ' + s.next).join('；'),
      'delivery_unverified',
    )
}
