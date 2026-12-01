import type { NarrativeReview } from '../../../types'

export type Passage = NarrativeReview['source'][number]
type Block = { first: Passage; last: Passage; rows: Passage[] }
const epsilon = 0.055

export function narrativeTime(t: number) {
  const ms = Math.round(t * 100)
  return (
    String(Math.floor(ms / 6000)).padStart(2, '0') +
    ':' +
    ((ms % 6000) / 100).toFixed(2).padStart(5, '0')
  )
}
export function narrativeRange(start: number, end: number) {
  return narrativeTime(start) + '–' + narrativeTime(end)
}

function blocks(rows: Passage[]): Block[] {
  const result: Block[] = []
  for (const row of rows) {
    const block = result.at(-1)
    if (
      block &&
      row.assetId === block.last.assetId &&
      Math.abs(row.sourceStart - block.last.sourceEnd) < epsilon &&
      Math.abs((row.timelineStart ?? 0) - (block.last.timelineEnd ?? 0)) <
        epsilon
    ) {
      block.last = row
      block.rows.push(row)
    } else result.push({ first: row, last: row, rows: [row] })
  }
  return result
}
const origin = (a: Passage, b: Passage) =>
  a.assetId === b.assetId && Math.abs(a.sourceStart - b.sourceStart) <= epsilon
export function reviewHighlights(review: NarrativeReview) {
  const original = blocks(review.source),
    candidate = blocks(review.candidate)
  const before = original[0],
    after = candidate[0]
  const openingChanged = !!(
    before &&
    after &&
    !origin(before.first, after.first)
  )
  const originalRetainedAt =
    before &&
    review.candidate.find(
      (r) =>
        r.assetId === before.first.assetId &&
        r.sourceStart <= before.first.sourceStart + epsilon &&
        r.sourceEnd > before.first.sourceStart,
    )
  const splices = candidate.slice(1).flatMap((b, i) => {
    const a = candidate[i]!
    const existed = original.some(
      (old, j) =>
        j &&
        old.first.assetId === b.first.assetId &&
        original[j - 1]!.last.assetId === a.last.assetId &&
        Math.abs(old.first.sourceStart - b.first.sourceStart) < epsilon &&
        Math.abs(original[j - 1]!.last.sourceEnd - a.last.sourceEnd) < epsilon,
    )
    if (existed) return []
    return [
      {
        left: a.rows.findLast((r) => r.text) ?? a.last,
        right: b.rows.find((r) => r.text) ?? b.first,
      },
    ]
  })
  function sample(b: Block | undefined) {
    return b?.rows.find((r) => r.text) ?? b?.first
  }
  // A protected section may contain several spoken and silent source intervals.
  const retention = new Map<string, { seconds: number; kept: number }>()
  for (const row of review.protectedSections) {
    if (!row.label) continue
    const progress = retention.get(row.label) ?? { seconds: 0, kept: 0 }
    progress.seconds += row.sourceEnd - row.sourceStart
    let cursor = row.sourceStart
    const sameSource = review.candidate
      .filter(
        (c) =>
          c.assetId === row.assetId &&
          c.sourceEnd > row.sourceStart &&
          c.sourceStart < row.sourceEnd,
      )
      .sort((a, b) => a.sourceStart - b.sourceStart)
    for (const c of sameSource) {
      const end = Math.min(c.sourceEnd, row.sourceEnd)
      progress.kept += Math.max(0, end - Math.max(cursor, c.sourceStart))
      cursor = Math.max(cursor, end)
    }
    retention.set(row.label, progress)
  }
  const protectedLabels = [...retention].flatMap(
    ([label, { seconds, kept }]) =>
      kept < epsilon
        ? []
        : [seconds - kept < epsilon ? label : label + '（部分保留）'],
  )
  return {
    openingChanged,
    opening: sample(after),
    originalOpening: sample(before),
    originalRetainedAt,
    splices,
    protectedLabels,
  }
}
/** A caption can bridge disjoint cuts or change speed within its time range. */
export function cueSources(
  rows: Passage[],
  cue: NarrativeReview['candidateCaptions'][number],
): Passage[] {
  const clipped: Passage[] = []
  for (const row of rows) {
    const { timelineStart, timelineEnd } = row
    if (
      timelineStart === undefined ||
      timelineEnd === undefined ||
      timelineEnd <= timelineStart
    )
      continue
    const start = Math.max(cue.timelineStart, timelineStart),
      end = Math.min(cue.timelineEnd, timelineEnd)
    if (end <= start) continue
    const ratio =
      (row.sourceEnd - row.sourceStart) / (timelineEnd - timelineStart)
    clipped.push({
      ...row,
      timelineStart: start,
      timelineEnd: end,
      sourceStart: row.sourceStart + (start - timelineStart) * ratio,
      sourceEnd: row.sourceStart + (end - timelineStart) * ratio,
    })
  }
  return blocks(clipped).map(({ first, last }) => ({
    ...first,
    sourceEnd: last.sourceEnd,
    timelineEnd: last.timelineEnd,
  }))
}
export function quoteFor(
  row: Passage,
  captions: NarrativeReview['candidateCaptions'],
) {
  const cue = captions.find(
    (c) =>
      row.timelineStart !== undefined &&
      row.timelineEnd !== undefined &&
      c.timelineStart < row.timelineEnd &&
      c.timelineEnd > row.timelineStart,
  )
  if (cue && !cue.placeholder) return cue.text
  return (
    row.text ||
    (row.muted
      ? '片段已静音，可试听原文件。'
      : '该区间没有可靠文字，可试听原片。')
  )
}
/** Older combined precision asks stored their treatment in the prompt detail only. */
export function questionNarrative(
  question?: {
    narrativeReview?: NarrativeReview
    question: string
    detail?: string
  } | null,
) {
  const review = question?.narrativeReview
  if (!review || review.treatmentMarkdown) return review
  const legacyPlan = (question?.detail ?? question?.question ?? '').match(
    /(?:^|\n)(# 精剪方案(?:\n|$)[\s\S]*)$/u,
  )?.[1]
  return legacyPlan ? { ...review, treatmentMarkdown: legacyPlan } : review
}
export function narrativeReceipt(answer: unknown, status?: string) {
  if (status === 'cancelled' || status === 'unavailable')
    return status === 'cancelled' ? '已取消确认' : '确认未完成'
  if (!answer || typeof answer !== 'object') return '等待确认'
  const a = answer as {
    selectedOptionIds?: string[]
    selected_option_ids?: string[]
    selected?: string[]
    choice?: string
    custom?: string
    freeform?: string
  }
  const feedback = a.custom ?? a.freeform
  if (feedback?.trim()) return '已退回修改 · ' + feedback.trim()
  if (
    (a.selectedOptionIds ?? a.selected_option_ids)?.includes('approve') ||
    a.selected?.includes('采用这个剪法') ||
    a.choice === '采用这个剪法'
  )
    return '已采用本次候选剪法'
  if (
    (a.selectedOptionIds ?? a.selected_option_ids)?.includes('revise') ||
    a.selected?.includes('退回修改') ||
    a.choice === '退回修改'
  )
    return '已退回修改'
  return '确认未完成'
}
