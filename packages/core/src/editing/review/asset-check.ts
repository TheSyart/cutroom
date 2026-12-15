import { randomUUID } from 'node:crypto'
import { assetHash } from './object-registry'
import { projectOperation } from '../mcp-operation'
import {
  resourceReview,
  type ResourceReview,
} from '../../media/resource-review'
import { isProjectOnlyVoiceoverAsset } from '../../media/resource-library-scan'
import { originalProof, reviewStandard } from '../../media/resource-proof'
import { readComponentProof } from '../../media/resource-component'
import {
  active,
  actor,
  archiveTarget,
  digest,
  fail,
  own,
  previewTask,
  update,
  type Context,
  type Task,
} from './tasks'
import { z } from 'zod'
import { requireReceipt } from './receipts'
import { pilotSource } from './objects-source'
import { portableDigest } from '../project-layout'

export const childCheck = z.strictObject({
  checkId: z.uuid(),
  review: resourceReview,
})
type Target = z.infer<typeof archiveTarget>
type Check = NonNullable<Task['assetChecks']>[number]
type ObjectItem = NonNullable<Task['objects']>[number]
function scope() {
  const op = projectOperation.getStore()
  return op?.source === 'external_mcp' ? op.externalScope : undefined
}
function checkViews(review: ResourceReview) {
  if (!review.views || new Set(Object.values(review.views)).size !== 3)
    fail(
      '请分别说明独立试拍正面、侧面、背面的具体观察。',
      'resource_review_required',
    )
}
async function identity(
  ctx: Context,
  task: Task,
  target: Target,
  review: ResourceReview,
) {
  if (target.pilotId) {
    const { pilot, dependency } = await pilotSource(ctx, target.pilotId)
    if (pilot.sha256 !== review.sha256)
      fail('试拍版本不符。', 'resource_review_stale')
    if (target.objectId) {
      const o = task.objects?.find((x) => x.id === target.objectId)
      if (
        !o ||
        o.viewPilotId !== target.pilotId ||
        o.sha256 !== pilot.sha256 ||
        o.viewDigest !== dependency ||
        o.standard !== reviewStandard
      )
        fail('登记对象与试拍不匹配。', 'resource_review_stale')
      await (await import('./object-registry')).requireCurrentObject(ctx, o)
      checkViews(review)
      return { dependency: o.dependency, original: dependency }
    }
    return { dependency, original: dependency }
  }
  if (target.objectId)
    fail('对象复核须指定独立试拍。', 'resource_review_required')
  if (target.assetId) {
    const a = ctx.project.assets.find((x) => x.id === target.assetId)
    if (!a || (await assetHash(ctx, a.id)) !== review.sha256)
      fail('素材已变化。', 'resource_review_stale')
  }
  return { dependency: review.sha256, original: review.sha256 }
}
function proofOf(ctx: Context, task: Task, c: Check, original: string) {
  if (
    !c.reviewer ||
    !c.other ||
    !c.self.reusable ||
    !c.other.reusable ||
    c.other.verdict !== 'passed' ||
    c.self.verdict !== 'passed'
  )
    return
  // An independent quality verdict cannot turn a private imported recording
  // or a project voiceover into a shareable sound effect.
  const asset =
    c.archive?.assetId &&
    ctx.project.assets.find((a) => a.id === c.archive?.assetId)
  if (
    asset &&
    asset.kind === 'audio' &&
    (asset.origin?.kind !== 'generated' || isProjectOnlyVoiceoverAsset(asset))
  )
    return
  const receipt = requireReceipt(task, c.reviewer, c.id, c.self.sha256)
  return originalProof({
    projectId: ctx.project.projectId,
    taskId: task.taskId,
    checkId: c.id,
    epoch: c.epoch,
    author: c.author,
    reviewer: c.reviewer,
    standard: reviewStandard,
    dependency: original,
    self: c.self,
    other: c.other,
    receipt,
    objectDependency: c.archive?.objectId ? c.dependency : undefined,
  })
}
export async function selfCheck(
  ctx: Context,
  target: Target,
  review: ResourceReview,
) {
  const host = scope()
  if (host?.includes('/review/'))
    fail('复审连接不可提交自检。', 'reviewer_conflict')
  const taskId = await previewTask(ctx)
  return update(ctx, async (db) => {
    const task = own(ctx, db, taskId)
    const checks = (task.assetChecks ??= [])
    const archive = archiveTarget.parse(target)
    const { dependency, original } = await identity(ctx, task, archive, review)
    const subject = digest([
      target.assetId,
      target.candidateId,
      target.pilotId,
      target.resourceId,
      target.objectId,
    ])
    const last = checks
      .slice()
      .reverse()
      .find((c) => c.epoch === task.epoch && c.subject === subject)
    const current =
      last &&
      last.standard === reviewStandard &&
      last.dependency === dependency &&
      digest(last.self) === digest(resourceReview.parse(review)) &&
      digest(last.archive) === digest(archive)
    if (current) {
      if (!last.other)
        return {
          status: 'awaiting_independent' as const,
          checkId: last.id,
          sha256: review.sha256,
        }
      if (last.other.verdict !== 'passed')
        fail('素材复审未通过，请先返修。', 'resource_review_required')
      if (
        last.reviewer &&
        task.receipts?.some(
          (r) =>
            r.subjectId === last.id &&
            r.directionVersion === task.directionVersion,
        )
      ) {
        requireReceipt(task, last.reviewer, last.id, last.self.sha256)
        const proof = proofOf(ctx, task, last, original)
        return {
          status: 'passed' as const,
          reusable: Boolean(proof),
          checkId: last.id,
          proof,
        }
      }
    }
    const id = randomUUID()
    checks.push({
      id,
      subject,
      archive,
      assetId: target.assetId,
      epoch: task.epoch,
      author: actor(ctx),
      host: digest(host ? host.split('/')[0] : 'cutroom-internal'),
      self: review,
      standard: reviewStandard,
      dependency,
    })
    return {
      status: 'awaiting_independent' as const,
      checkId: id,
      sha256: review.sha256,
    }
  })
}
export async function submitChildCheck(
  ctx: Context,
  input: z.infer<typeof childCheck>,
  lookup?: (t: Target) => Promise<string>,
) {
  return update(ctx, async (db) => {
    const task = active(db),
      host = scope(),
      reviewer = actor(ctx)
    const c = task?.assetChecks?.find((x) => x.id === input.checkId)
    if (
      !task ||
      task.historyOnly ||
      !c ||
      !host?.includes('/review/') ||
      digest(host.split('/')[0]) !== c.host ||
      c.epoch !== task.epoch ||
      c.author !== task.owner ||
      c.author === reviewer ||
      c.self.sha256 !== input.review.sha256 ||
      task.assetChecks
        ?.slice()
        .reverse()
        .find((x) => x.subject === c.subject) !== c ||
      !c.archive ||
      c.standard !== reviewStandard
    )
      fail('素材、版本、宿主或独立复审身份不符。', 'reviewer_conflict')
    const receipt = requireReceipt(task, reviewer, c.id, c.self.sha256)
    if (
      c.other &&
      (c.reviewer !== reviewer || digest(c.other) !== digest(input.review))
    )
      fail('本次复审已提交。', 'reviewer_conflict')
    if (
      input.review.evidence.length < 5 ||
      input.review.evidence === c.self.evidence
    )
      fail('请提交独立观察及影响。', 'resource_review_required')
    const { dependency, original } = await identity(
      ctx,
      task,
      c.archive,
      input.review,
    )
    if (
      c.dependency !== dependency ||
      (c.archive.objectId && !receipt.kinds.includes('video'))
    )
      fail('对象视图或依赖已变化。', 'resource_review_stale')
    if (
      (c.archive.candidateId || c.archive.resourceId) &&
      (!lookup ||
        (await portableDigest(await lookup(c.archive))) !== c.self.sha256)
    )
      fail('原件已变化。', 'resource_review_stale')
    c.other = input.review
    c.reviewer = reviewer
    const proof = proofOf(ctx, task, c, original)
    const archive = proof ? { ...c.archive, review: c.self } : undefined
    return {
      checkId: c.id,
      status: input.review.verdict,
      archive,
      proof,
      ...(!archive && input.review.verdict === 'passed'
        ? { archived: false, scope: 'project_only' }
        : {}),
    }
  })
}
function passed(
  task: Task,
  c: Check | undefined,
  hash: string,
  dependency: string,
) {
  if (
    !c ||
    c.epoch !== task.epoch ||
    c.standard !== reviewStandard ||
    c.dependency !== dependency ||
    c.author !== task.owner ||
    !c.reviewer ||
    c.author === c.reviewer ||
    c.self.verdict !== 'passed' ||
    c.other?.verdict !== 'passed' ||
    c.self.sha256 !== hash ||
    c.other.sha256 !== hash
  )
    return false
  requireReceipt(task, c.reviewer, c.id, c.self.sha256)
  return true
}
export async function requireObjectReview(
  ctx: Context,
  task: Task,
  o: ObjectItem,
) {
  const c = task.assetChecks
    ?.slice()
    .reverse()
    .find((x) => x.archive?.objectId === o.id)
  if (!c) {
    const proof = await readComponentProof(
      ctx.projectPath,
      o.viewDigest,
      o.sha256,
    ).catch(() => undefined)
    if (proof?.objectDependency === o.dependency) return
  }
  if (!passed(task, c, o.sha256, o.dependency))
    fail('对象缺少独立多视图双审：' + o.id, 'resource_review_required')
}
export function checkUsedAssets(
  task: Task,
  required: Map<string, string>,
  dependency?: string,
) {
  for (const [name, hash] of required) {
    const c = task.assetChecks
      ?.slice()
      .reverse()
      .find(
        (x) =>
          !x.archive?.objectId &&
          x.epoch === task.epoch &&
          x.self.sha256 === hash,
      )
    if (!passed(task, c, hash, dependency ?? hash))
      fail('素材缺少当前版本独立双审：' + name, 'resource_review_required')
  }
}
