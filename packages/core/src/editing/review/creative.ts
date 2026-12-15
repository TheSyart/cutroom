import { recheckPlan } from './recheck'
import { portableDigest } from '../project-layout'
import { referenceFile } from './references'
import { motionReview, rehearsalHints } from './rehearsal'
import { statusOf, creativeReview } from './assessment'
import {
  standards,
  type CreativeState,
  type DirectAction,
} from './creative-schema'
import type { DirectionPolicy } from './direction'
import { digest, fail, type Context, type Task } from './task-schema'
import { join } from 'node:path'
import type { Pilot } from '../production/schema'

export async function initializeCreative(
  ctx: Context,
  policy: DirectionPolicy,
  prior?: CreativeState,
): Promise<CreativeState> {
  const brief = policy.creative ??
    prior?.brief ?? {
      genres: ['original'] as ['original'],
      goal: policy.direction.slice(0, 400),
    }
  if (
    brief.acceptance === 'panel' &&
    (!brief.intent?.length ||
      !brief.genres.every((g) =>
        brief.references?.some((r) => r.genre === g && r.assetId),
      ))
  )
    fail(
      '正式盲测须预先登记创作意图与可核验的题材标杆。',
      'creative_reference_invalid',
    )
  const verifiedAssets: string[] = []
  for (const ref of brief.references ?? []) {
    if (!ref.assetId) continue
    if (!(await referenceFile(ctx, ref)))
      fail('参考素材已更改或观看区间无效。', 'creative_reference_invalid')
    verifiedAssets.push(ref.assetId)
  }
  return {
    // Persist the choice on approval. Missing on historical records means
    // the original comparison contract is still in force.
    brief: { ...brief, alternatives: brief.alternatives ?? false },
    standardId: digest(standards(brief)),
    verifiedAssets,
    reservedUsd: prior?.reservedUsd ?? 0,
    revisionCount: prior?.revisionCount ?? 0,
    history: prior?.history ?? [],
  }
}
// The latest decision for each shot supersedes its predecessors, including an
// explicit rejection. A re-shoot reservation alone does not discard a good take.
export function currentChoices(t: Task) {
  return [...lastDecisions(t).values()].flatMap((h) => {
    const d = h.decision
    if (d.kind !== 'compare') return []
    const id = h.versions.find((v) => v.versionId === d.winner)
    if (!id) return []
    const edition = t.versions.find(
      (v) =>
        v.directionVersion === t.directionVersion &&
        v.versionId === id.versionId &&
        v.sha256 === id.sha256,
    )
    return edition &&
      !edition.qc.length &&
      creativeReview(t, edition).reviewed &&
      !statusOf(edition).required.length
      ? [id]
      : []
  })
}
export function selectedTake(t: Task, pilot: Pilot) {
  return (
    t.approved &&
    !t.pending &&
    !t.historyOnly &&
    currentChoices(t).some(
      (v) =>
        v.pilotId === pilot.id &&
        v.sourceVersion === pilot.version &&
        v.sha256 === pilot.sha256,
    )
  )
}
function lastDecisions(t: Task) {
  const choices = new Map<string, CreativeState['history'][number]>()
  for (const h of t.creative?.history ?? []) {
    if (
      h.directionVersion !== t.directionVersion ||
      h.decision.kind !== 'compare'
    )
      continue
    choices.set(h.decision.shotId ?? '', h)
  }
  return choices
}

export function requiresComparison(t: Task) {
  return Boolean(
    t.creative &&
    (t.creative.brief.alternatives !== false || lastDecisions(t).size > 0),
  )
}

export function creativeProgress(t: Task) {
  const state = t.creative
  if (!state) return
  const revisionsLeft = Math.max(
    0,
    (state.brief.limits?.maxRevisions ?? 3) - state.revisionCount,
  )
  const expired = Date.now() >= (state.brief.limits?.deadlineMs ?? Infinity)
  const compare = requiresComparison(t)
  const selected = currentChoices(t)
  const decisions = lastDecisions(t)
  const current = t.versions.filter(
    (v) => v.directionVersion === t.directionVersion,
  )
  const candidates = current
    .filter((v) => compare || (!v.pilotId && !v.reviewRange))
    .map((v) => {
      const evaluation = creativeReview(t, v)
      const required = statusOf(v).required
      const first = v.assessments?.some(
        (r) =>
          r.role === 'independent' &&
          r.visual === 'full' &&
          r.evidence?.phase === 'blind' &&
          r.evidence.standardId === state.standardId &&
          !r.evidence.conflicts?.length,
      )
      const passed = compare
        ? 'compare'
        : v.stage === 'final'
          ? 'verifyDelivery'
          : 'assemble'
      const next =
        v.qc.length || required.length
          ? 'repair'
          : evaluation.panel
            ? (evaluation.panel.phase ??
              (evaluation.panel.outcome === 'meets'
                ? passed
                : evaluation.panel.outcome === 'revise'
                  ? 'revise'
                  : 'evidence'))
            : !evaluation.reviewed
              ? first
                ? 'informed'
                : 'blind'
              : evaluation.judgment === 'revise'
                ? 'revise'
                : passed
      return {
        versionId: v.versionId,
        stage: v.stage,
        next,
        ...(evaluation.panel && { panel: evaluation.panel }),
        reviewed: evaluation.reviewed,
        qualified: evaluation.qualified,
        basis: evaluation.basis,
        gaps: evaluation.gaps,
        required: required.length,
      }
    })
  const last = state.history
    .filter((h) => h.directionVersion === t.directionVersion)
    .at(-1)
  const previousBest = selected.map((s) => s.versionId)
  const rejected = decisions.size > selected.length
  const canRevise = !expired && revisionsLeft > 0
  const pendingRetry =
    last?.decision.kind === 'revise' &&
    !t.versions.some(
      (v) =>
        v.directionVersion === t.directionVersion &&
        v.createdAt >= last.at &&
        !last.versions.some((r) => r.versionId === v.versionId),
    )
  const latest = candidates.at(-1)
  function nextAction() {
    if (!t.approved || t.pending) return 'direction'
    if (!compare && !latest) return 'assemble'
    if (pendingRetry && compare) return expired ? 'stop' : 'rehearse'
    if (latest && latest.next !== 'compare')
      return latest.next === 'revise' && !canRevise ? 'stop' : latest.next
    if (!selected.length || rejected) {
      if (last?.decision.kind === 'compare')
        return canRevise ? 'revise' : 'stop'
      return candidates.length >= 2 ? 'compare' : expired ? 'stop' : 'rehearse'
    }
    if (latest?.stage === 'final') return 'verifyDelivery'
    return last?.decision.kind === 'revise' ? 'compare' : 'assemble'
  }
  return {
    next: nextAction(),
    alternatives: compare,
    revisionsLeft,
    expired,
    remainingUsd: Math.max(
      0,
      (state.brief.limits?.maxCostUsd ?? 0) - state.reservedUsd,
    ),
    previousBest,
    rehearsalHints: rehearsalHints(current),
    motionReview: motionReview(current),
    recheck: recheckPlan(current, state.brief),
    unresolvedChoices: decisions.size - selected.length,
    total: candidates.length,
    candidates: candidates.slice(-12),
  }
}

export function rehearsalPermit(
  t: Task,
  pilots: Pilot[],
  start: number,
  end: number,
  cost = 0,
) {
  const c = t.creative
  if (!c) return
  if (!t.approved || t.pending || t.historyOnly)
    fail('请先完成方向授权。', 'direction_required')
  if (Date.now() >= (c.brief.limits?.deadlineMs ?? Infinity))
    fail('试拍时间已用完。', 'creative_budget_exhausted')
  const group = new Set(
    pilots.filter((p) => p.start === start && p.end === end).map((p) => p.id),
  )
  const relevant = t.versions.filter(
    (v) =>
      v.directionVersion === t.directionVersion &&
      v.pilotId &&
      group.has(v.pilotId),
  )
  const history = c.history.filter(
    (h) =>
      h.directionVersion === t.directionVersion &&
      h.versions.some((a) => relevant.some((v) => a.versionId === v.versionId)),
  )
  const last = history.at(-1)
  if (last?.decision.kind === 'revise') {
    if (cost > last.decision.upperCostUsd + 1e-9)
      fail('试拍成本超过已留额度。', 'creative_budget_exhausted')
    if (pilots.some((p) => p.revisionRequestId === last.requestId))
      fail('请先复核本次试拍，再决定是否继续。', 'creative_recheck_required')
    return last.requestId
  }
  if (cost > 0 || last?.decision.kind === 'compare')
    fail(
      '请先记录追加拍摄的原因、幅度、预期改善和资源上限。',
      'creative_revision_required',
    )
}
export function requireSelection(t: Task, ctx: Context) {
  if (!requiresComparison(t)) return
  const results = currentChoices(t)
  if (!results.length || results.length !== lastDecisions(t).size)
    fail(
      '请比较不同完整样片并选择可采用的版本。',
      'creative_selection_required',
    )
  for (const v of results) {
    if (!v.pilotId) continue
    const pilot = ctx.project.production?.pilots.find((p) => p.id === v.pilotId)
    if (
      !pilot?.clipId ||
      !selectedTake(t, pilot) ||
      !ctx.project.clips.some(
        (clip) =>
          clip.id === pilot.clipId && clip.assetId === 'take-' + pilot.sha256,
      )
    )
      fail(
        '正式工程未采用已选试拍，请核对采用结果。',
        'creative_selection_required',
      )
  }
}
export async function direct(ctx: Context, t: Task, a: DirectAction) {
  const c = t.creative
  if (!c || !t.approved || t.pending || t.previewOnly || t.historyOnly)
    fail('需要已授权的创作任务。', 'direction_required')
  const d = a.decision
  if (d.kind === 'compare' && !requiresComparison(t))
    fail(
      '本轮直接修改工程。用户明确要求多个方案时再变更制作方向。',
      'direction_required',
    )
  const fingerprint = digest([t.directionVersion, d])
  const prior = c.history.find((h) => h.requestId === a.requestId)
  if (prior) {
    if (prior.fingerprint !== fingerprint)
      fail('导演请求编号已被其他决定使用。')
    return { ...prior, replayed: true }
  }
  if (c.history.length >= 200) fail('导演记录达到上限。')
  const versions: CreativeState['history'][number]['versions'] = []
  const ids =
    d.kind === 'compare' ? d.candidates.map((v) => v.versionId) : [d.versionId]
  if (new Set(ids).size !== ids.length) fail('不能重复比较同一个版本。')
  for (const id of ids) {
    const v = t.versions.find(
      (v) => v.versionId === id && v.directionVersion === t.directionVersion,
    )
    if (
      !v ||
      (await portableDigest(
        join(ctx.projectPath, '.cutroom', 'reviews', id + '.mp4'),
      )) !== v.sha256
    )
      fail('候选版本已过期或样片丢失。', 'review_unavailable')
    if (versions.some((x) => x.sha256 === v.sha256))
      fail('候选内容相同，请尝试不同拍法。')
    const pilot = v.pilotId
      ? ctx.project.production?.pilots.find(
          (p) => p.id === v.pilotId && p.sha256 === v.sha256,
        )
      : undefined
    if (v.pilotId && !pilot) fail('对应试拍已失效。', 'review_unavailable')
    if (d.kind === 'compare') {
      const candidate = d.candidates.find((x) => x.versionId === id)!
      if (candidate.keyMoments.some((s) => s.end > v.duration))
        fail('关键时段超出实际样片，请补拍。')
      const start = v.locator?.start ?? 0
      if (
        c.brief.requiredWindows?.some(
          (w) =>
            !candidate.keyMoments.some(
              (s) =>
                start + s.start <= w.start + 1e-6 &&
                start + s.end >= w.end - 1e-6,
            ),
        )
      )
        fail('样片没有覆盖事先约定的关键时段。', 'creative_window_missing')
      const check = creativeReview(t, v)
      if (!check.reviewed)
        fail(
          '请由宿主另开全新上下文子 Agent 复审样片和关键动作。',
          'creative_review_required',
        )
      if (
        d.winner === id &&
        (v.qc.length ||
          statusOf(v).required.length ||
          (check.panel && !check.qualified))
      )
        fail('选中版本仍有必须返修的问题。', 'creative_repair_required')
    }
    versions.push({
      versionId: id,
      sha256: v.sha256,
      pilotId: pilot?.id,
      sourceVersion: pilot?.version,
    })
  }
  if (d.kind === 'compare') {
    const earlier = lastDecisions(t).get(d.shotId ?? '')?.decision
    if (
      earlier?.kind === 'compare' &&
      earlier.winner &&
      !ids.includes(earlier.winner) &&
      currentChoices(t).some((v) => v.versionId === earlier.winner)
    )
      fail(
        '重拍后请与该镜头上一次选中的版本同场比较。',
        'creative_incumbent_required',
      )
    if (d.winner && !ids.includes(d.winner)) fail('选择必须来自本轮候选。')
  } else {
    const limits = c.brief.limits
    const edition = t.versions.find((v) => v.versionId === d.versionId)!
    if (
      !creativeReview(t, edition).reviewed &&
      !edition.qc.length &&
      !statusOf(edition).required.length
    )
      fail('请先复核问题版本，再决定重拍范围。', 'creative_review_required')
    if (
      c.revisionCount >= (limits?.maxRevisions ?? 3) ||
      Date.now() >= (limits?.deadlineMs ?? Infinity) ||
      c.reservedUsd + d.upperCostUsd > (limits?.maxCostUsd ?? 0) + 1e-9
    )
      fail(
        '已达重拍上限或费用未授权，请保留最佳合格版本并披露缺口。',
        'creative_budget_exhausted',
      )
    if (
      c.history.some(
        (h) =>
          h.directionVersion === t.directionVersion &&
          h.decision.kind === 'revise' &&
          h.decision.versionId === d.versionId &&
          h.decision.scope === d.scope,
      )
    )
      fail('请先复看新样片，再追加同类重拍。', 'creative_recheck_required')
    c.revisionCount++
    c.reservedUsd = Math.round((c.reservedUsd + d.upperCostUsd) * 1e9) / 1e9
  }
  const item = {
    requestId: a.requestId,
    fingerprint,
    at: Date.now(),
    directionVersion: t.directionVersion,
    decision: d,
    versions,
  }
  c.history.push(item)
  return {
    ...item,
    revisionCount: c.revisionCount,
    reservedUsd: c.reservedUsd,
    replayed: false,
  }
}
