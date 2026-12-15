import { createHash, randomUUID, randomBytes } from 'node:crypto'
import type { z } from 'zod'
import type { Context, Task, archiveTarget } from './task-schema'
import type { ToolExecutionResult } from '../../harness/tools/definition'
import {
  matches,
  deny,
  childDelivery,
  pendingDirectorScenes,
  selfReviewed,
} from './receipts'
import {
  receiptSchema,
  receiptReadSchema,
  type ReceivedWindows,
} from './receipt-schema'
type Input = z.infer<typeof receiptReadSchema>
type Target = z.infer<typeof archiveTarget>
export async function readReceiptMedia(
  ctx: Context,
  raw: Input,
  signal: AbortSignal = new AbortController().signal,
  resolve?: (target: Target) => Promise<string | undefined>,
): Promise<ToolExecutionResult> {
  const input = receiptReadSchema.parse(raw)
  const { subjectId, sha256, action } = input
  const channel = childDelivery.getStore()
  const { projectOperation } = await import('../mcp-operation')
  const op = projectOperation.getStore()
  if (
    !channel ||
    op?.source !== 'external_mcp' ||
    !op.externalScope?.includes('/review/') ||
    !op.externalCurrent?.()
  )
    deny('仅可由宿主绑定的独立子会话读取。')
  const { grant } = channel
  const { active, actor, digest, loadTasks, update } = await import('./tasks')
  const { portableDigest } = await import('../project-layout')
  const { resolveSubject, decodeSubject } = await import('./receipts-media')
  const reviewer = actor(ctx),
    host = digest(op.externalScope.split('/')[0])
  function verify(t?: Task) {
    signal.throwIfAborted()
    if (
      !grant.current() ||
      !grant.childSession ||
      grant.projectId !== ctx.project.projectId ||
      !t ||
      t.taskId !== grant.taskId ||
      t.epoch !== grant.epoch ||
      t.historyOnly ||
      t.owner === reviewer ||
      grant.subjectId !== subjectId ||
      grant.sha256 !== sha256
    )
      deny('媒体未分配给当前子会话，或授权已撤销。')
    const v = t.versions.find((x) => x.versionId === subjectId)
    if (v) {
      const allowed = grant.sceneIds
        ? pendingDirectorScenes(t, v, host).filter((s) =>
            grant.sceneIds!.includes(s.sceneId),
          )
        : undefined
      if (
        v.author === reviewer ||
        v.sha256 !== sha256 ||
        (allowed ? !allowed.length : !selfReviewed(t, v, host)) ||
        (v.directionVersion !== undefined &&
          v.directionVersion !== t.directionVersion)
      )
        deny('请先完成当前宿主及版本的制作自检。')
      return { task: t, v, allowed }
    }
    const c = t.assetChecks?.find((x) => x.id === subjectId)
    if (
      !c ||
      c.author !== t.owner ||
      c.host !== host ||
      c.epoch !== t.epoch ||
      c.self.sha256 !== sha256 ||
      c.self.verdict !== 'passed' ||
      t.assetChecks
        ?.slice()
        .reverse()
        .find((x) => x.subject === c.subject) !== c
    )
      deny('未找到当前素材的有效自检。')
    return { task: t, target: c.archive ?? { assetId: c.assetId } }
  }
  const initial = verify(active(await loadTasks(ctx)))
  const path = await resolveSubject(
    ctx,
    initial.v,
    initial.target,
    sha256,
    resolve,
  )
  if ((await portableDigest(path)) !== sha256) deny('审片原件已改变。')
  const lookup = (t: Task) =>
    t.receipts?.find((x) => matches(t, x, reviewer, subjectId, sha256))
  const previous = lookup(initial.task)
  if (!previous && action !== 'claim') deny('请先领取指定版本。')
  if (
    (action === 'read' || action === 'confirm') &&
    (input.window === undefined || !previous?.windows[input.window])
  )
    deny('窗口编号无效。')
  const permitted = (window: Pick<ReceivedWindows[number], 'start' | 'end'>) =>
    !initial.allowed ||
    initial.allowed.some(
      (s) => s.reviewStart < window.end && s.reviewEnd > window.start,
    )
  if (
    previous &&
    input.window !== undefined &&
    (!previous.windows[input.window] ||
      !permitted(previous.windows[input.window]!))
  )
    deny('本窗尚未自检或未授权。')
  const decoded =
    !previous || action === 'read'
      ? await decodeSubject(
          path,
          initial.v,
          signal,
          action === 'read' ? input.window : undefined,
          initial.allowed?.flatMap((s) => [s.reviewStart, s.reviewEnd]),
        )
      : undefined
  const result = await update(ctx, async (db) => {
    const { task } = verify(active(db))
    if (
      task.directionVersion !== initial.task.directionVersion ||
      (await portableDigest(path)) !== sha256
    )
      deny('读取期间版本发生变化。')
    let r = lookup(task)
    if (!r) {
      if (action !== 'claim' || !decoded) deny('读取授权已失效。')
      r = receiptSchema.parse({
        ...decoded.plan,
        jobId: randomUUID(),
        taskId: task.taskId,
        epoch: task.epoch,
        directionVersion: task.directionVersion,
        reviewer,
        subjectId,
        sha256,
        source: 'mcp',
      })
      ;(task.receipts ??= []).push(r)
    }
    const w = r.windows[input.window ?? 0]!
    let challenge: string | undefined
    if (action === 'read') {
      if (
        !decoded?.blocks.length ||
        digest(decoded.plan.windows[input.window!]!.tracks) !== digest(w.tracks)
      )
        deny('媒体内容或窗口已改变。')
      channel.blocks.push(...decoded.blocks)
      if (w.confirmedAt === undefined) {
        challenge = randomBytes(32).toString('hex')
        const answers = channel.blocks.map((b) =>
          createHash('sha256')
            .update(challenge!)
            .update(Buffer.from(b.data, 'base64'))
            .digest('hex'),
        )
        w.challengeHash = digest(answers)
      }
    }
    if (action === 'confirm') {
      if (
        !input.received ||
        !w.challengeHash ||
        w.challengeHash !== digest(input.received)
      )
        deny('媒体接收验证失败，请重新读取本窗全部画面和声音。')
      w.confirmedAt = Date.now()
      delete w.challengeHash
    }
    verify(task)
    return {
      object: initial.target?.objectId
        ? initial.task.objects?.find((o) => o.id === initial.target!.objectId)
        : undefined,
      jobId: r.jobId,
      subjectId,
      sha256,
      challenge,
      kinds: r.kinds,
      window: input.window,
      pictureSeconds: decoded?.pictureSeconds,
      windows: r.windows
        .map(({ start, end, confirmedAt }, window) => ({
          window,
          start,
          end,
          confirmed: confirmedAt !== undefined,
        }))
        .filter(permitted),
      reviewWindows: initial.allowed ? undefined : initial.v?.motionReview,
    }
  })
  return {
    isError: false,
    content: [{ type: 'text', text: JSON.stringify(result) }],
  }
}
