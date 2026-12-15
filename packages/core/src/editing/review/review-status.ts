import { statusOf } from './assessment'
import { requireReceipt } from './receipts'
import type { Task, Edition } from './task-schema'

export function hasCompleteReceipt(t: Task, v: Edition) {
  const director =
    v.assessments?.filter(
      (a) => a.role === 'director' && a.reviewer === t.owner,
    ) ?? []
  return v.assessments?.some((r) => {
    if (
      r.role !== 'independent' ||
      r.reviewer === v.author ||
      r.receiptEpoch !== t.epoch
    )
      return false
    if (!statusOf({ ...v, assessments: [...director, r] }).independent)
      return false
    try {
      requireReceipt(t, r.reviewer, v.versionId, v.sha256)
      return true
    } catch {
      return false
    }
  })
}

// Status on the review page must agree with the final publish transaction.
export function previewAssessment(t: Task, v: Edition) {
  const status = statusOf(v)
  if (status.independent && !hasCompleteReceipt(t, v)) {
    status.independent = false
    status.gaps.push('当前版本缺少可核验的独立审片凭据，请补审。')
  } else if (!status.independent) {
    const latest = v.assessments
      ?.slice()
      .reverse()
      .find((a) => a.role === 'independent')
    if (latest && latest.visual !== 'full')
      status.gaps.push('独立审片未完整读取画面。')
    if (latest && v.hasAudio !== false && latest.audio !== 'listened')
      status.gaps.push('独立审片未完整听取原声。')
  }
  return status
}
