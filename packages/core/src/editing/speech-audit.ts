import { EmperorError } from '../errors'
import type { TranscriptSegment } from './analysis/captions'
import { detectSpeechIssues } from './speech-cleanup'
import type { VideoProject } from './types'

interface Range {
  start: number
  end: number
}
export interface SpeechAnchor extends Range {
  assetId: string
  text: string
}
export interface SpeechAuditIssue extends Range {
  code:
    | 'speech_repeat'
    | 'speech_false_start'
    | 'speech_missing'
    | 'speech_long_pause'
    | 'speech_filler'
    | 'subtitle_audio_mismatch'
  severity: 'warning' | 'error'
  message: string
  remove?: Range
  source?: SpeechAnchor
}

interface Clause extends TranscriptSegment {
  timed: boolean
}
const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const canonical = (s: string) =>
  normalize(s)
    .replace(/^(?:也就是|那就是|这就是)/u, '')
    .replace(/(?:呢|啊)$/u, '')

function clauses(
  segments: TranscriptSegment[],
  tokens: readonly TranscriptSegment[],
  duration: number,
) {
  const result: Clause[] = []
  const words = tokens
    .filter((t) => t.end > t.start && normalize(t.text))
    .slice()
    .sort((a, b) => a.start - b.start)
  let cursor = 0
  for (const s of segments.slice().sort((a, b) => a.start - b.start)) {
    if (!(s.start >= 0 && s.end > s.start && s.start < duration)) continue
    while (cursor < words.length && words[cursor]!.start < s.start - 0.015)
      cursor++
    const parts = (
      s.text.match(/[^，。！？、；,.!?;]+[，。！？、；,.!?;]*/gu) ?? []
    ).filter((p) => normalize(p))
    let offset = 0
    const aligned: Clause[] = []
    for (const part of parts) {
      const expected = normalize(part)
      const first = words[cursor + offset]
      let actual = ''
      while (first && actual.length < expected.length) {
        const w = words[cursor + offset]
        if (!w || w.end > s.end + 0.015) break
        actual += normalize(w.text)
        offset++
      }
      if (!first || actual !== expected) break
      aligned.push({
        text: part.trim(),
        start: first.start,
        end: Math.min(duration, words[cursor + offset - 1]!.end),
        timed: true,
      })
    }
    if (aligned.length === parts.length) {
      result.push(...aligned)
      cursor += offset
    } else {
      // A sentence timestamp cannot locate a clause inside it.
      for (const part of parts)
        result.push({
          text: part.trim(),
          start: s.start,
          end: Math.min(s.end, duration),
          timed: parts.length === 1,
        })
    }
  }
  return result
}

function repeatKind(
  first: Clause,
  next: Clause,
): 'speech_repeat' | 'speech_false_start' | undefined {
  const a = canonical(first.text),
    b = canonical(next.text)
  if (a.length < 3 || b.length < a.length || a.length > 32) return
  const summaryOpening = /^(?:那就是|这就是|也就是)/u
  if (
    a.length >= 7 &&
    summaryOpening.test(first.text) &&
    summaryOpening.test(next.text) &&
    b.startsWith(a.slice(0, 3)) &&
    b.endsWith(a.slice(-2)) &&
    /(?:还有|以及|加上)/u.test(b) &&
    !/(?:还有|以及|加上)/u.test(a)
  )
    return 'speech_repeat'
  // Separate complete statements can deliberately build on the same opening.
  if (/[。.!！]$/u.test(first.text)) return
  if (a === b || b.startsWith(a)) return 'speech_repeat'
  if (/[?？]$/u.test(first.text) && a === b.replace('了', ''))
    return 'speech_repeat'
  let n = 0
  while (n < a.length && a[n] === b[n]) n++
  // A short incomplete tail following a shared opening (e.g. “我们给了第”).
  if (
    n >= 3 &&
    a.length - n <= 2 &&
    b.length > a.length &&
    (/(?:第|的|到|了|把|我们)$/u.test(a) || /^(?:那)?如果要/u.test(a))
  )
    return 'speech_false_start'
}

function correctedTake(items: Clause[], index: number): Clause | undefined {
  const first = items[index]!
  const opening = canonical(first.text)
  if (opening.length < 3) return
  const correctionMarker = /^(?:不对|说错了|讲错了|重来|再来一次)$/u
  let end = first.end
  for (let offset = 1; offset <= 3; offset++) {
    const next = items[index + offset]
    if (!next || next.start - end > 1.3) return
    if (!correctionMarker.test(normalize(next.text)))
      return offset > 1 && canonical(next.text).startsWith(opening.slice(0, 3))
        ? next
        : undefined
    end = next.end
  }
}

export function findSpeechDisfluencies(
  transcript: {
    segments: TranscriptSegment[]
    tokens?: readonly TranscriptSegment[]
  },
  duration: number,
): SpeechAuditIssue[] {
  const items = clauses(transcript.segments, transcript.tokens ?? [], duration)
  const issues: SpeechAuditIssue[] = []
  for (let i = 0; i + 1 < items.length; i++) {
    const a = items[i]!,
      b = items[i + 1]!,
      c = items[i + 2]
    let kept = b
    let code = repeatKind(a, b)
    const corrected = code ? undefined : correctedTake(items, i)
    if (corrected) {
      code = 'speech_false_start'
      kept = corrected
    }
    // A long abandoned take may precede a short stumble and then the clean take.
    if (
      !code &&
      c &&
      b.start - a.end <= 1.3 &&
      c.start - b.end <= 1.3 &&
      canonical(b.text).length <= 5 &&
      canonical(b.text).slice(0, 3) === canonical(c.text).slice(0, 3) &&
      canonical(a.text).length >= 6 &&
      canonical(c.text).startsWith(
        canonical(a.text).replace(/(?:到了|了)$/u, ''),
      )
    ) {
      code = 'speech_false_start'
      kept = c
    }
    if (
      !code ||
      (!corrected && kept.start - (kept === b ? a.end : b.end) > 1.3)
    )
      continue
    const precise =
      a.timed &&
      b.timed &&
      kept.timed &&
      a.end <= b.start &&
      b.start <= kept.start
    issues.push({
      code,
      severity: precise ? 'error' : 'warning',
      start: a.start,
      end: kept.end,
      message: '疑似口播重起：“' + a.text + '” → “' + kept.text + '”。',
      ...(precise ? { remove: { start: a.start, end: kept.start } } : {}),
    })
    if (kept !== b) i++
  }
  // Complement clause-level checks with token-level intra-clause stutter,
  // misspoken self-correction, cross-period retake, and dead-air detection
  // whenever word-level tokens are available.
  if (transcript.tokens && transcript.tokens.length > 0) {
    const tokenIssues = detectSpeechIssues(transcript, duration)
    for (const item of tokenIssues) {
      if (item.confidence !== 'high') continue
      if (item.kind === 'filler') continue
      const overlaps = issues.some(
        (existing) =>
          existing.start < item.cutRange.end + 0.15 &&
          existing.end > item.cutRange.start - 0.15,
      )
      if (overlaps) continue
      const code: SpeechAuditIssue['code'] =
        item.kind === 'long_pause'
          ? 'speech_long_pause'
          : item.kind === 'sentence_repeat'
            ? 'speech_repeat'
            : 'speech_false_start'
      issues.push({
        code,
        severity: 'error',
        start: item.sourceStart,
        end: item.sourceEnd,
        message: item.message,
        remove: item.cutRange,
      })
    }
    issues.sort((x, y) => x.start - y.start)
  }
  return issues
}

// Treat punctuation as a clause boundary except inside a number or model version.
const clauseBoundary = /(?:[。！？；、!?;：:\n]|(?<!\d)[.,]|[.,](?!\d))+/u
function normalizeQuote(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .split(clauseBoundary)
    .join('')
    .replace(/[^\p{L}\p{N}.,]/gu, '')
}

/** Verify against host-supplied source ASR, never model-supplied timestamps or text. */
export function verifyRetakeAnchor(
  before: SpeechAnchor,
  cleanStart: number,
  words: readonly TranscriptSegment[],
) {
  const invalid = () =>
    new EmperorError(
      '请提供原锚点内干净重说段的首词时间；须有词级转写证明重复或口误，且完整保留原句。',
      'speech_anchor_evidence_required',
    )
  if (!(cleanStart > before.start && cleanStart < before.end)) throw invalid()
  const span = words
    .filter(
      (w) =>
        w.end > before.start &&
        w.start < before.end &&
        w.end > w.start &&
        normalize(w.text),
    )
    .sort((a, b) => a.start - b.start)
  const index = span.findIndex((w) => Math.abs(w.start - cleanStart) <= 0.015)
  if (index < 1 || span[index - 1]!.end > span[index]!.start + 0.015)
    throw invalid()
  const removedText = span
    .slice(0, index)
    .map((w) => w.text)
    .join('')
  const keptText = span
    .slice(index)
    .map((w) => w.text)
    .join('')
    .trim()
  const approved = normalizeQuote(before.text),
    clean = normalizeQuote(keptText)
  const prefix = normalizeQuote(removedText).replace(
    /(?:不对|说错了|讲错了|重来|再来一次)+$/u,
    '',
  )
  let shared = 0
  while (shared < prefix.length && prefix[shared] === clean[shared]) shared++
  const repeated =
    shared >= 2 &&
    (shared === prefix.length || (shared >= 3 && prefix.length - shared <= 2))
  if (
    !repeated ||
    clean.length < 3 ||
    !(
      approved === clean ||
      (approved === normalizeQuote(removedText) + clean &&
        (prefix === clean ||
          /(?:不对|说错了|讲错了|重来|再来一次)$/u.test(
            normalize(removedText),
          )))
    ) ||
    keptText.length > 500 ||
    span[0]!.start < before.start - 0.02 ||
    span.at(-1)!.end > before.end + 0.02
  )
    throw invalid()
  return {
    before,
    after: { ...before, start: span[index]!.start, text: keptText },
    removedText,
  }
}

function renderedClauses(
  segments: readonly TranscriptSegment[],
  duration: number,
) {
  const groups: string[] = []
  let end = -Infinity
  for (const segment of [...segments].sort((a, b) => a.start - b.start)) {
    if (
      segment.end <= segment.start ||
      segment.start < 0 ||
      segment.end > duration + 0.1
    )
      continue
    if (segment.start - end > 0.8) groups.push('')
    groups[groups.length - 1] += ' ' + segment.text.trim()
    end = Math.max(end, segment.end)
  }
  return groups.map((text) =>
    text
      .normalize('NFKC')
      .split(clauseBoundary)
      .map(normalizeQuote)
      .filter(Boolean),
  )
}

/** Use whole, adjacent clauses so a negated or partial quote cannot satisfy a protected statement. */
function hasRenderedQuote(groups: string[][], quote: string): boolean {
  if (quote.length < 3) return false
  return groups.some((clauses) =>
    clauses.some((_, index) => {
      let phrase = ''
      for (
        let i = index;
        i < clauses.length && phrase.length < quote.length;
        i++
      ) {
        phrase += clauses[i]
        if (!quote.startsWith(phrase)) return false
      }
      return phrase === quote
    }),
  )
}

export function findMissingSpeechAnchors(
  project: VideoProject,
  anchors: readonly SpeechAnchor[],
  duration: number,
  rendered: readonly TranscriptSegment[] = [],
): SpeechAuditIssue[] {
  const issues: SpeechAuditIssue[] = []
  const clauses = renderedClauses(rendered, duration)
  for (const source of anchors) {
    if (!(source.end > source.start)) continue
    const visible = project.clips
      .filter((c) => c.assetId === source.assetId && c.timelineStart < duration)
      .map((c) => ({
        ...c,
        sourceOut: Math.min(
          c.sourceOut,
          c.sourceIn + (duration - c.timelineStart) * c.speed,
        ),
      }))
    const audible = visible
      .filter((c) => !c.muted && c.volume > 0)
      .sort((a, b) => a.sourceIn - b.sourceIn)
    let cursor = source.start,
      missing = 0
    for (const clip of audible) {
      const start = Math.max(source.start, clip.sourceIn),
        end = Math.min(source.end, clip.sourceOut)
      if (end <= cursor || start >= end) continue
      missing += Math.max(0, start - cursor)
      cursor = end
    }
    missing += source.end - cursor
    if (missing <= Math.min(0.24, (source.end - source.start) * 0.12) + 1e-6)
      continue
    let distance = Infinity,
      time = 0
    for (const clip of visible) {
      const pos = Math.min(
        clip.sourceOut,
        Math.max(clip.sourceIn, source.start),
      )
      if (Math.abs(pos - source.start) < distance) {
        distance = Math.abs(pos - source.start)
        time = clip.timelineStart + (pos - clip.sourceIn) / clip.speed
      }
    }
    const core = normalizeQuote(source.text)
    const heard = hasRenderedQuote(clauses, core)
    issues.push({
      code: 'speech_missing',
      severity: heard ? 'warning' : 'error',
      source,
      start: time,
      end: time,
      message:
        '关键原声“' +
        source.text +
        '”有 ' +
        missing.toFixed(2) +
        ' 秒未被有声片段覆盖。' +
        (heard ? '成片音轨转写中已找到完整原句。' : ''),
    })
  }
  return issues
}
