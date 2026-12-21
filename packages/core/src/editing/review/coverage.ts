import type { Assessment } from './assessment-schema'
// Both host review routes use the same criteria for a visual explanation.
export const semanticReviewInstruction =
  ' Compare each spoken cue with the audio, captions and reviewWindows. Only log changes in that cue\u2019s subject, action, relationship or focus. Front-loaded answers, captions alone, drifting scenery, unrelated particles and decorative zooms cannot count as progress. Repeat the same subject state in before and after for a hold. Only confirm a legible, predeclared hold. For uncovered stalls mark required with time, impact and repair in both the film and affected scenes.'
export type Cue = { start: number; end: number; cue: string }
type Window = { start: number; end: number }
export function frozenSpeech(holds: Window[], cues: Cue[]) {
  return holds.flatMap((h) => {
    const hit = cues.filter(
      (c) =>
        Math.min(c.end, h.end) - Math.max(c.start, h.start) >=
        Math.min(0.4, (c.end - c.start) * 0.75),
    )
    if (!hit.length) return []
    return [
      `动效主体停滞 ${h.start.toFixed(2)}–${h.end.toFixed(2)} 秒，请按口播分步揭示「${hit
        .slice(0, 3)
        .map((c) => c.cue)
        .join(' / ')}」。`,
    ]
  })
}
// One continuous, ordered viewing by the same child. Never union separate
// audio-only and image-only reports, or patch holes from another edition.
export function coversPlayback(
  r: Assessment,
  duration: number,
  audio: boolean,
) {
  if (!audio || duration <= 8) return true
  const windows = r.hostReview?.playback
  if (!windows?.length) return false
  let cursor = 0
  const seen = new Set<string>()
  for (const w of windows) {
    if (
      Math.abs(w.start - cursor) > 0.001 ||
      w.end <= w.start ||
      w.end - w.start > 8.001 ||
      w.end > duration + 0.001 ||
      w.rate !== 1 ||
      seen.has(w.sync.trim())
    )
      return false
    seen.add(w.sync.trim())
    cursor = w.end
  }
  return Math.abs(cursor - duration) <= 0.001
}
export function coversCues(
  r: Assessment,
  cues: Cue[],
  edition: EditionEvidence = {},
) {
  if (!cues.length) return true
  const changes = r.hostReview?.changes ?? []
  const unique = new Set<string>()
  return (
    changes.length === cues.length &&
    cues.every(({ start, end, cue }, i) => {
      const c = changes[i]
      if (
        !c ||
        c.at < start ||
        c.at >= end ||
        (c.before.trim() === c.after.trim() &&
          !permitsHold(r, edition, { start, end }, cue))
      )
        return false
      const pair = JSON.stringify([c.before.trim(), c.after.trim()])
      if (unique.has(pair)) return false
      unique.add(pair)
      return true
    })
  )
}

// Reject both a post-hoc declaration and a review which covers only part of a hold.
// Match on the edition clock; a different reason, edition or reader cannot be joined.
type EditionEvidence = Pick<
  import('./task-schema').Edition,
  'intents' | 'holds' | 'motionReview'
>
export function permitsHold(
  report: Assessment,
  edition: EditionEvidence,
  span: Window,
  cue?: string,
) {
  return !!edition.intents?.some((i) => {
    if (
      i.start > span.start ||
      i.end < span.end ||
      (cue !== undefined && !cue.split(' / ').includes(i.cue))
    )
      return false
    const matches =
      report.hostReview?.intentReviews?.filter(
        (r) => r.requestId === i.requestId,
      ) ?? []
    const review = matches[0]
    return (
      matches.length === 1 &&
      !!review?.confirmed &&
      review.at >= span.start &&
      review.at < span.end &&
      !!report.evidence?.observations.some(
        (o) => o.kind === 'video' && o.at >= span.start && o.at < span.end,
      ) &&
      !report.issues.some(
        (x) =>
          x.severity === 'required' && x.at >= span.start && x.at < span.end,
      )
    )
  })
}
export function coversMotionEvidence(
  report: Assessment,
  edition: EditionEvidence,
) {
  const cues = edition.motionReview ?? []
  return (
    (edition.holds ?? []).every((h) =>
      cues.some(
        (c) =>
          c.start <= h.start &&
          c.end >= h.end &&
          permitsHold(report, edition, h, c.cue),
      ),
    ) &&
    coversCues(report, cues, edition) &&
    cues.every(({ start, end }) =>
      report.evidence?.observations.some(
        (o) => o.kind === 'video' && o.at >= start && o.at < end,
      ),
    )
  )
}
