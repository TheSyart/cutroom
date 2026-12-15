import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import type { SessionEvent } from '../../session-log/types'
import { projectOperation } from '../mcp-operation'
import { latestReply } from './agent'
import { loadTasks, own, fail, type Context } from './tasks'
import { decideScene, sceneProgress } from './scenes'
import type { sceneDecisionSchema } from './scenes-schema'

// Only the host transport may resolve this question. The tool input never
// contains the capability or the result of the user's confirmation.
export const sceneConsent = new AsyncLocalStorage<
  (prompt: string) => Promise<boolean>
>()
type Input = z.infer<typeof sceneDecisionSchema>
export async function confirmScene(
  ctx: Context,
  input: Input,
  events: readonly SessionEvent[],
) {
  const task = own(ctx, await loadTasks(ctx), input.taskId, input.epoch)
  const v = task.versions.find((x) => x.versionId === input.versionId)
  const s =
    v &&
    sceneProgress(task, v).find(
      (x) => x.sceneId === input.sceneId && x.fingerprint === input.fingerprint,
    )
  if (!v || !s || s.status !== 'decision')
    fail('当前版本没有等待用户决定的对应幕。', 'stale_question')
  const chosen = input.issueIds?.map((id) =>
    s.issues.find((i) => i.id === id && !i.accepted),
  )
  if (input.choice === 'accept' && (!chosen?.length || chosen.some((i) => !i)))
    fail('请明确指定仍未处理的质量问题。')
  const intent =
    input.choice === 'accept'
      ? '接受指定瑕疵 ' + chosen!.map((i) => i!.problem).join('、')
      : input.choice === 'extend'
        ? '追加返修 ' + (input.rounds ?? 0) + ' 轮'
        : '更换方案并追加返修 ' + (input.rounds ?? 0) + ' 轮'
  const prompt =
    '工程「' +
    ctx.project.name +
    '」的「' +
    s.name +
    '」已返修 ' +
    s.rounds +
    ' 轮。仅对版本 ' +
    v.sha256.slice(0, 12) +
    ' 确认' +
    intent +
    '？'
  if (projectOperation.getStore()?.source === 'external_mcp') {
    const ask = sceneConsent.getStore()
    if (!ask || !(await ask(prompt)))
      fail('未获宿主用户确认，保留预览。', 'user_consent_required')
    return decideScene(
      ctx,
      { ...input, reply: '用户确认' + intent },
      { source: 'host_relay', messageId: randomUUID() },
    )
  }
  const reports = task.sceneState?.reports.filter(
    (r) => r.sceneId === s.sceneId && r.versionId === v.versionId,
  )
  const last = latestReply(
    events,
    Math.max(v.createdAt, ...(reports ?? []).map((r) => r.submittedAt)),
  )
  const exact =
    '确认' + intent + '（' + s.name + '，' + v.sha256.slice(0, 12) + '）'
  if (!last || last.text !== input.reply || last.text !== exact)
    fail(
      '请向用户展示问题和该版本，再由用户明确回复「' + exact + '」。',
      'user_consent_required',
    )
  return decideScene(ctx, input, { source: 'user_message', messageId: last.id })
}
