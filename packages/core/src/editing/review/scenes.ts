import { realpath } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import { projectOperation } from '../mcp-operation'
import { join } from 'node:path'
import type { z } from 'zod'
import { portableDigest } from '../project-layout'

import { requireReceipt, selfReviewed } from './receipts'
import { registrations } from './scenes-dependencies'
import {
  sceneReviewSchema,
  sceneDecisionSchema,
  sceneEvidenceSchema,
  type SceneSnapshot,
} from './scenes-schema'
import {
  active,
  actor,
  digest,
  fail,
  own,
  update,
  type Context,
  type Edition,
  type Task,
} from './tasks'
export * from './scenes-schema'

import {
  state,
  budget,
  pair,
  verify,
  progress,
  sceneProgress,
} from './scene-status'
export {
  sceneProgress,
  sceneSnapshot,
  requireScenes,
  scenesSelfReviewed,
} from './scene-status'
async function current(ctx: Context, t: Task, id: string) {
  const v = t.versions
    .slice()
    .reverse()
    .find((x) => !x.reviewRange && !x.pilotId)
  if (
    !v ||
    v.versionId !== id ||
    v.revision !== ctx.project.revision ||
    !v.author ||
    !v.scenes?.length ||
    (v.directionVersion !== undefined &&
      t.directionVersion !== v.directionVersion)
  )
    fail('幕版本或方向已变化，请读取当前任务。')
  const { editionPath } = await import('./server')
  if ((await portableDigest(editionPath(ctx, v))) !== v.sha256)
    fail('审片文件已变化。', 'review_unavailable')
  return v
}

async function checkScene(ctx: Context, t: Task, s: SceneSnapshot) {
  if (s.modelGaps?.length)
    fail(s.modelGaps.join('、'), 'resource_review_required')
  for (const [id, hash] of s.sources) {
    const asset = ctx.project.assets.find((a) => a.id === id)
    if (!asset) fail('幕素材已移除：' + id)
    const file = join(ctx.projectPath, asset.path)
    const real = await realpath(file).catch(() => undefined)
    if (
      !real ||
      (real !== file && real !== asset.linkedSource?.path) ||
      (await portableDigest(real)) !== hash
    )
      fail('幕素材已变化：' + id)
  }
  const { checkObjects } = await import('./objects')
  await checkObjects(ctx, t, s.clipIds, s.motionIds)
}

type Batch = z.infer<typeof sceneReviewSchema>
function checkItem(v: Edition, s: SceneSnapshot, item: Batch['items'][number]) {
  const outside = (at: number) => at < s.start || at >= s.end
  if (outside(item.at) || item.issues.some((i) => outside(i.at)))
    fail('观察或问题超出该幕。')
  if (v.hasAudio !== false && !item.audio) fail('有声幕缺少声音观察。')
  if (new Set(item.issues.map((i) => i.id)).size !== item.issues.length)
    fail('同幕问题编号重复。')
  if (new Set([item.observation, item.impact, item.audio]).size < 3)
    fail('分别说明看到的现象、声音及其影响。')
}
export async function sceneReview(
  ctx: Context,
  raw: Batch,
  trustedReviewer?: string,
) {
  const input = sceneReviewSchema.parse(raw)
  return update(ctx, async (db) => {
    const t = active(db)
    if (
      !t ||
      t.historyOnly ||
      t.taskId !== input.taskId ||
      t.epoch !== input.epoch
    )
      fail('任务或执行权已改变。')
    const v = await current(ctx, t, input.versionId)
    if (trustedReviewer !== undefined) {
      if (input.role !== 'independent' || !selfReviewed(t, v))
        fail('自动评审需先完成本版全片自检。', 'reviewer_conflict')
      if (
        requireReceipt(t, trustedReviewer, v.versionId, v.sha256).source !==
        'host'
      )
        fail('自动评审缺少可信宿主凭据。', 'reviewer_conflict')
    }
    const reviewer = trustedReviewer ?? actor(ctx)
    const op = projectOperation.getStore()
    const hostPrincipal =
      op?.source === 'external_mcp' && op.externalScope
        ? digest(op.externalScope.split('/')[0])
        : undefined
    if (input.role === 'director') own(ctx, db, input.taskId, input.epoch)
    else if (reviewer === t.owner || reviewer === v.author)
      fail('本版作者或导演不能独立复审。', 'reviewer_conflict')
    const results: {
      sceneId: string
      ok: boolean
      reason?: string
      replayed?: boolean
    }[] = []
    for (const item of input.items) {
      const { sceneId, fingerprint } = item
      try {
        const s = v.scenes?.find(
          (x) => x.sceneId === sceneId && x.fingerprint === fingerprint,
        )
        if (!s) fail('幕标识或版本不符。')
        if (digest(registrations(t, s)) !== s.registrationHash)
          fail('对象登记已变化。')
        checkItem(v, s, item)
        const { director, independent, pending } = pair(t, v, s)
        const existing = input.role === 'director' ? director : independent
        const record = {
          ...item,
          versionId: v.versionId,
          taskId: t.taskId,
          epoch: t.epoch,
          sha256: v.sha256,
          role: input.role,
          reviewer,
          ...(hostPrincipal ? { hostPrincipal } : {}),
        }
        if (existing?.versionId === v.versionId) {
          if (
            !isDeepStrictEqual(
              { ...record, submittedAt: existing.submittedAt },
              existing,
            )
          )
            fail('本幕本版已有不同意见。')
          results.push({ sceneId, ok: true, replayed: true })
          continue
        }
        if (independent) fail('本幕已有独立结论，请保留结论或先返修。')
        if (pending) fail('本幕尚未生成可复审的实质返修版本。')
        if (
          t.sceneState?.reports.some(
            (r) =>
              r.role === input.role &&
              r.versionId === v.versionId &&
              r.observation === item.observation &&
              r.impact === item.impact,
          )
        )
          fail('不同幕须分别给出针对性意见。')
        const report = { ...record, submittedAt: Date.now() }
        if (input.role === 'independent') {
          if (!director) fail('本幕缺少自检。')
          verify(t, s, director, report)
          await checkScene(ctx, t, s)
        }
        state(t).reports.push(report)
        results.push({ sceneId, ok: true })
      } catch (e) {
        results.push({
          sceneId,
          ok: false,
          reason: e instanceof Error ? e.message : String(e),
        })
      }
    }
    if (!results.some((r) => r.ok))
      fail(
        results.map((r) => r.sceneId + ' ' + r.reason).join('；'),
        'review_unavailable',
      )
    return { results, scenes: sceneProgress(t, v) }
  })
}

export async function decideScene(
  ctx: Context,
  raw: z.infer<typeof sceneDecisionSchema>,
  proof: z.infer<typeof sceneEvidenceSchema>,
) {
  const input = sceneDecisionSchema.parse(raw),
    evidence = sceneEvidenceSchema.parse(proof)
  return update(ctx, async (db) => {
    const t = own(ctx, db, input.taskId, input.epoch)
    const prior = t.sceneState?.decisions.find(
      (d) =>
        d.evidence.source === evidence.source &&
        d.evidence.messageId === evidence.messageId,
    )
    if (prior) {
      if (
        !isDeepStrictEqual(
          { ...input, evidence, decidedAt: prior.decidedAt },
          prior,
        )
      )
        fail('用户授权已用于其他决定。')
      return prior
    }
    // Unrelated shots can advance while a scene is paused. A new budget
    // may still target that outstanding rejection; acceptance is edition-local.
    const v =
      input.choice === 'accept'
        ? await current(ctx, t, input.versionId)
        : t.versions.find((x) => x.versionId === input.versionId)
    if (!v) fail('指定审片版本不存在。')
    const s = v.scenes?.find(
      (s) => s.sceneId === input.sceneId && s.fingerprint === input.fingerprint,
    )
    if (!s) fail('指定幕或版本已变化。')
    const p = progress(t, v, s)
    if (p.status !== 'decision' || p.reviewVersionId !== v.versionId)
      fail('仅可决定已到上限、已复核的本版问题。')
    if (input.choice === 'accept') {
      if (
        input.rounds ||
        !input.issueIds?.length ||
        input.issueIds.some(
          (id) =>
            !p.issues.some(
              (i) => i.id === id && i.severity !== 'suggestion' && !i.accepted,
            ),
        )
      )
        fail('须指定本版未处理的质量问题。')
      await checkScene(ctx, t, s)
    } else {
      if (!input.rounds || input.issueIds) fail('请明确授权追加的返修轮数。')
      if (
        !budget(t, s).rejections.some(
          (r) => r.sceneId === s.sceneId && r.versionId === input.versionId,
        )
      )
        fail('指定版本已处理或被替换。')
    }
    const record = { ...input, evidence, decidedAt: Date.now() }
    state(t).decisions.push(record)
    return record
  })
}
