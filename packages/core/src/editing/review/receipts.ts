import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Edition, Task } from './task-schema'
import {
  receiptSchema,
  type Receipt,
  type ReceivedWindows,
} from './receipt-schema'
export * from './receipt-schema'
import type { Media } from '../production/review-transport'
import { EmperorError } from '../../errors'

const hex = (value: Buffer | string) =>
  createHash('sha256').update(value).digest('hex')
export function deny(message: string): never {
  throw new EmperorError(message, 'reviewer_conflict')
}

// Only the launching host can mint a single-use binding. Never accept a
// conversation ID, reviewOnly flag or model-generated declaration as proof.
type Grant = Pick<Receipt, 'taskId' | 'epoch' | 'subjectId' | 'sha256'> & {
  sceneIds?: string[]
  projectId: string
  childSession: string
  current: () => boolean
}
const invitations = new Map<string, Grant>()
export function inviteReviewChild(grant: Grant) {
  const token = randomBytes(32).toString('hex')
  const key = hex(token)
  let live = true
  const revoke = () => {
    live = false
    invitations.delete(key)
  }
  invitations.set(key, { ...grant, current: () => live && grant.current() })
  return { token, revoke }
}
export function bindReviewChild(token: string) {
  const key = hex(token)
  const grant = invitations.get(key)
  invitations.delete(key)
  return grant
}
export type ReviewBlock = {
  type: 'image' | 'audio'
  mimeType: string
  data: string
}
export const childDelivery = new AsyncLocalStorage<{
  grant: Grant
  blocks: ReviewBlock[]
}>()

export function pendingDirectorScenes(task: Task, v: Edition, host?: string) {
  const reports = task.sceneState?.reports ?? []
  return (
    v.scenes?.filter(
      (s) =>
        reports.some(
          (r) =>
            r.role === 'director' &&
            r.reviewer === task.owner &&
            r.hostPrincipal === host &&
            r.epoch === task.epoch &&
            r.versionId === v.versionId &&
            r.sha256 === v.sha256 &&
            r.sceneId === s.sceneId &&
            r.fingerprint === s.fingerprint &&
            !r.issues.some((i) => i.severity !== 'suggestion'),
        ) &&
        !reports.some(
          (r) =>
            r.role === 'independent' &&
            r.sceneId === s.sceneId &&
            r.fingerprint === s.fingerprint &&
            r.epoch === task.epoch,
        ),
    ) ?? []
  )
}
export function selfReviewed(task: Task, v: Edition, host?: string) {
  return (
    v.author !== undefined &&
    !v.assessments?.some(
      (r) =>
        r.role === 'director' &&
        r.explanations?.some((e) => e.result !== 'visible'),
    ) &&
    v.assessments?.some(
      (r) =>
        r.versionId === v.versionId &&
        r.sha256 === v.sha256 &&
        r.role === 'director' &&
        r.reviewer === task.owner &&
        r.visual === 'full' &&
        (v.hasAudio === false || r.audio === 'listened') &&
        (!host || r.hostPrincipal === host),
    )
  )
}
export function matches(
  t: Task,
  r: Receipt,
  reviewer: string,
  subjectId: string,
  sha256: string,
) {
  return (
    !t.historyOnly &&
    reviewer !== t.owner &&
    r.taskId === t.taskId &&
    r.epoch === t.epoch &&
    r.directionVersion === t.directionVersion &&
    r.reviewer === reviewer &&
    r.subjectId === subjectId &&
    r.sha256 === sha256
  )
}
export function requireReceipt(
  t: Task,
  reviewer: string,
  subjectId: string,
  sha256: string,
  scope?: { sceneId: string; start: number; end: number },
) {
  const r = t.receipts?.find((x) => matches(t, x, reviewer, subjectId, sha256))
  if (!r) deny('缺少本任务、本版本及同一独立会话的媒体读取凭据。')
  const v = t.versions.find((v) => v.versionId === subjectId)
  if (
    v &&
    (v.sha256 !== sha256 ||
      v.duration !== r.duration ||
      !r.kinds.includes('video') ||
      (v.hasAudio !== false && !r.kinds.includes('audio')))
  )
    deny('审片版本、时长或音画轨道不符。')
  if (
    scope &&
    (scope.start < 0 ||
      !(scope.start < scope.end) ||
      scope.end > r.duration + 0.001)
  )
    deny('幕区间超出凭据范围。')
  let cursor = 0
  const units = new Map<string, number>()
  for (const [i, w] of r.windows.entries()) {
    if (
      w.start !== cursor ||
      w.end <= w.start ||
      w.tracks.length !== r.kinds.length
    )
      deny('媒体窗口或轨道缺失。')
    const required = !scope || (scope.start < w.end && scope.end > w.start)
    if (required && w.confirmedAt === undefined)
      deny(
        '未确认第 ' + (i + 1) + ' 窗 ' + r.kinds.join('、') + ' 的实际接收。',
      )
    for (const kind of r.kinds) {
      const entry = w.tracks.find((x) => x.kind === kind)
      if (!entry || entry.first !== (units.get(kind) ?? 0))
        deny('媒体帧或音频样本不连续。')
      units.set(kind, entry.first + entry.count)
    }
    cursor = w.end
  }
  if (
    cursor !== r.duration ||
    (r.kinds.includes('audio') &&
      Math.abs(units.get('audio')! / 16000 - cursor) > 0.001)
  )
    deny('缺少片尾画面或声音。')
  return r
}

// Called only after sendStreams has matched every adapter-owned consumed
// digest and the fresh child. The source file is verified inside the lock.
export function recordTransportReceipt(
  t: Task,
  v: Edition,
  reviewer: string,
  media: Media[],
  windows?: ReceivedWindows,
) {
  if (!selfReviewed(t, v)) deny('须先完成制作端自检。')
  const tracks = media.map((m) => {
    if (m.kind === 'frames' || !m.units || hex(m.data) !== m.sha256)
      deny('缺少连续媒体。')
    return { kind: m.kind, first: 0, count: m.units, sha256: m.sha256 }
  })
  if (windows)
    for (const track of tracks) {
      const count = windows.reduce(
        (n, w) => n + (w.tracks.find((t) => t.kind === track.kind)?.count ?? 0),
        0,
      )
      if (count !== track.count) deny('分窗读取未覆盖实际编码样本。')
    }
  const receipt = receiptSchema.parse({
    jobId: randomUUID(),
    taskId: t.taskId,
    epoch: t.epoch,
    directionVersion: t.directionVersion,
    reviewer,
    subjectId: v.versionId,
    sha256: v.sha256,
    source: 'host',
    duration: v.duration,
    kinds: tracks.map((x) => x.kind),
    windows: windows ?? [
      { start: 0, end: v.duration, tracks, confirmedAt: Date.now() },
    ],
  })
  ;(t.receipts ??= []).push(receipt)
  return requireReceipt(t, reviewer, v.versionId, v.sha256)
}
