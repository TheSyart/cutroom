/**
 * Deterministic token-level speech cleanup and post-cut audio/subtitle audit engine.
 *
 * Detects five spoken-video defect classes directly from word-level ASR tokens
 * (plus optional FFmpeg silence intervals), and audits timeline subtitles
 * against actual kept audio so agents never "wash subtitles" over dirty cuts:
 *   1. `stutter`         - intra-clause repeats, stammering, abandoned false starts
 *   2. `misspoken`       - explicit ("不对/说错了") & implicit quick self-corrections
 *   3. `sentence_repeat` - cross-clause / cross-period repeated takes
 *   4. `filler`          - vocal fillers ("嗯/啊/呃/额") & redundant discourse starters
 *   5. `long_pause`      - dead-air silences >= 0.55s tightened to natural breath
 *   6. `subtitle_audio_mismatch` - clean subtitle hiding uncut repeated audio
 */
import type { TranscriptSegment } from './analysis/captions'
import type { TranscriptToken } from './analysis/evidence'
import type { VideoProject } from './types'

export type SpeechIssueKind =
  | 'stutter'
  | 'misspoken'
  | 'sentence_repeat'
  | 'filler'
  | 'long_pause'
  | 'subtitle_audio_mismatch'

export type SpeechIssueConfidence = 'high' | 'medium'

export interface TimeRange {
  start: number
  end: number
}

export interface SpeechCleanupIssue {
  id: string
  kind: SpeechIssueKind
  confidence: SpeechIssueConfidence
  /** Source media time range of the full problematic span (including kept take when comparing). */
  sourceStart: number
  sourceEnd: number
  /** Exact recommended source range to cut with `cutSourceRanges`. */
  cutRange: TimeRange
  /** Timeline range when auditing an edited timeline. */
  timelineStart?: number
  timelineEnd?: number
  assetId?: string
  clipId?: string
  /** Bad / removable speech text. */
  removedText: string
  /** Kept clean take or following context for editor judgment. */
  keptText: string
  message: string
}

export interface DetectSpeechIssuesOptions {
  /** Minimum internal silence duration (seconds) flagged as `long_pause`. Default 0.55s. */
  minPauseSeconds?: number
  /** Natural breath duration preserved when tightening a `long_pause`. Default 0.20s. */
  keepBreathSeconds?: number
  /** Optional asset ID attached to returned issues. */
  assetId?: string
  /** Restrict analysis to a source time window [start, end]. */
  windowStart?: number
  windowEnd?: number
  /** Optional FFmpeg silencedetect pause intervals in source seconds. */
  audioPauses?: readonly TimeRange[]
}

interface NormToken {
  index: number
  start: number
  end: number
  raw: string
  norm: string
  charStart: number
  charEnd: number
  /** Optional mapping back to timeline coordinates when auditing a cut timeline. */
  timelineStart?: number
  timelineEnd?: number
  clipId?: string
  assetId?: string
}

const NON_WORD = /[^\p{L}\p{N}]/gu
const DIGITS_ONLY = /^\d+$/
const EXPLICIT_CORRECTION_RE =
  /^(?:不对|说错了|讲错了|念错了|重来|再来一次|重新说|重新来|不好意思重来)$/u
const STANDALONE_VOCAL_FILLER_RE = /^(?:嗯+|呃+|额+|啊+|诶+|哎+|哦+|嘶+|唔+)$/u
const ISOLATED_HESITATION_RE =
  /^(?:就是说|那个啥|怎么说呢|怎么讲|那个什么|什么来着)$/u
const LEADING_DISCOURSE_FILLER_RE =
  /^(?:那|那么|就是|然后|其实|对吧|还有呢|所以呢|呃|额|嗯|啊)$/u
const DEMONSTRATIVE_FOLLOW_RE =
  /^(?:个|些|种|档|条|笔|次|天|年|边|里|样|么|是|就|两|三|四|五|几|一|家|套|款|台|份|张|幕|段|句|块)/u
const REDUPLICATION_ALLOWLIST = new Set([
  '好好',
  '看看',
  '试试',
  '想想',
  '慢慢',
  '天天',
  '年年',
  '人人',
  '刚刚',
  '仅仅',
  '常常',
  '往往',
  '渐渐',
  '轻轻',
  '默默',
  '悄悄',
  '大大',
  '小小',
  '多多',
  '少少',
  '早早',
  '紧紧',
  '稳稳',
  '实实',
  '明明',
  '偏偏',
  '恰恰',
  '处处',
  '时时',
  '步步',
  '层层',
  '渐渐',
])
const SINGLE_CHAR_STUTTER_SET = new Set([
  '那',
  '这',
  '我',
  '你',
  '他',
  '它',
  '就',
  '但',
  '还',
  '或',
  '把',
  '从',
  '在',
  '有',
  '是',
  '的',
  '了',
  '啊',
  '嗯',
  '呃',
  '额',
  '会',
  '能',
  '要',
  '再',
])
const CONNECTOR_PREFIX_RE =
  /^(?:那但是|那就是|这就是|也就是|那所以|那其实|那比如|那如果|那么|但是|而且|所以|其实|于是|还有|不过|然后|就是|如果|因为|那|啊|呢|嗯|呃|额)/u
const TIER_WORDS = ['ultra', 'max', 'pro', 'plus', 'go'] as const

function normalizeWord(text: string): string {
  return text.toLowerCase().replace(NON_WORD, '')
}

function roundTime(value: number): number {
  return Math.round(value * 1000) / 1000
}

/**
 * Derive pseudo-tokens from segments when a transcript has no word-level tokens
 * (e.g. fallback or unit test fixtures without tokens).
 */
function synthesizeTokensFromSegments(
  segments: readonly TranscriptSegment[],
): TranscriptToken[] {
  const out: TranscriptToken[] = []
  for (const seg of segments) {
    if (!(seg.end > seg.start)) continue
    const clauses = (
      seg.text.match(/[^，。！？、；,.!?;]+[，。！？、；,.!?;]*/gu) ?? [
        seg.text,
      ]
    ).filter((part) => normalizeWord(part).length > 0)
    if (!clauses.length) continue
    const totalChars = clauses.reduce((sum, c) => sum + c.length, 0) || 1
    let cursor = seg.start
    for (const part of clauses) {
      const dur = ((seg.end - seg.start) * part.length) / totalChars
      out.push({ start: cursor, end: cursor + dur, text: part.trim() })
      cursor += dur
    }
  }
  return out
}

function buildNormTokens(
  rawTokens: readonly (TranscriptToken & {
    timelineStart?: number
    timelineEnd?: number
    clipId?: string
    assetId?: string
  })[],
): { tokens: NormToken[]; joined: string; charToToken: number[] } {
  const tokens: NormToken[] = []
  const charToToken: number[] = []
  let joined = ''
  const sorted = rawTokens
    .filter((t) => Number.isFinite(t.start) && t.end > t.start)
    .slice()
    .sort((a, b) => a.start - b.start)
  for (const t of sorted) {
    const norm = normalizeWord(t.text)
    if (!norm) continue
    const index = tokens.length
    const charStart = joined.length
    joined += norm
    const charEnd = joined.length
    for (let c = charStart; c < charEnd; c++) charToToken.push(index)
    tokens.push({
      index,
      start: t.start,
      end: t.end,
      raw: t.text.trim(),
      norm,
      charStart,
      charEnd,
      ...(t.timelineStart !== undefined
        ? { timelineStart: t.timelineStart }
        : {}),
      ...(t.timelineEnd !== undefined ? { timelineEnd: t.timelineEnd } : {}),
      ...(t.clipId !== undefined ? { clipId: t.clipId } : {}),
      ...(t.assetId !== undefined ? { assetId: t.assetId } : {}),
    })
  }
  return { tokens, joined, charToToken }
}

function stripLeadingConnector(text: string): {
  stripped: string
  offset: number
} {
  let current = text
  let offset = 0
  for (let pass = 0; pass < 2; pass++) {
    const m = CONNECTOR_PREFIX_RE.exec(current)
    if (!m || m[0].length >= current.length) break
    // Never strip a connector if it leaves fewer than 2 chars
    if (current.length - m[0].length < 2) break
    current = current.slice(m[0].length)
    offset += m[0].length
  }
  return { stripped: current, offset }
}

function commonPrefixLen(a: string, b: string): number {
  const max = Math.min(a.length, b.length)
  let n = 0
  while (n < max && a[n] === b[n]) n++
  return n
}

function extractTiers(text: string): Set<string> {
  const found = new Set<string>()
  for (const tier of TIER_WORDS) {
    if (text.includes(tier)) found.add(tier)
  }
  return found
}

function extractNumbers(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?/g) ?? []
}

function looksContrastiveParallel(
  abandonedText: string,
  keptWindowText: string,
  matchedPrefixLen: number,
): boolean {
  // If abandoned span is very short (<= 5 chars), it's a false start, not a parallel statement.
  if (abandonedText.length <= 5) return false
  // If a substantial exact prefix (>= 6 chars) repeats, check if it's truly two parallel comparisons
  // with different subjects/numbers (e.g. "99元的PLUS套餐是575万" vs "199元的PRO套餐是2975万").
  const tiersA = extractTiers(abandonedText)
  const tiersB = extractTiers(keptWindowText)
  if (tiersA.size > 0 && tiersB.size > 0) {
    const overlap = [...tiersA].some((t) => tiersB.has(t))
    if (!overlap && matchedPrefixLen < 6) return true
  }
  // Different numbers in complete clauses when prefix is short (e.g. "12.5个窗口" vs "3.48倍")
  const numsA = extractNumbers(abandonedText)
  const numsB = extractNumbers(keptWindowText)
  if (
    numsA.length > 0 &&
    numsB.length > 0 &&
    matchedPrefixLen < 5 &&
    !numsA.some((n) => numsB.includes(n))
  ) {
    // Allow explicit model-name self-correction like "kimi q -> kimi k3 -> kimi k3.1"
    const isModelRetake =
      abandonedText.length <= 12 &&
      matchedPrefixLen >= 4 &&
      /^(?:那)?(?:本期|关于|使用|采用|是)?[a-z0-9\u4e00-\u9fa5]{0,4}(?:kimi|gpt|claude|qwen|deepseek|k3|v3|r1)/i.test(
        abandonedText,
      )
    if (!isModelRetake) return true
  }
  return false
}

function joinTokensRaw(
  tokens: readonly NormToken[],
  from: number,
  toExclusive: number,
): string {
  const parts: string[] = []
  for (let k = Math.max(0, from); k < Math.min(tokens.length, toExclusive); k++)
    parts.push(tokens[k]!.raw)
  return parts.join('')
}

interface RawCandidate {
  kind: SpeechIssueKind
  confidence: SpeechIssueConfidence
  startTok: number
  /** Exclusive end token index of the bad/removed portion (cut ends at tokens[cutEndTok].start). */
  cutEndTok: number
  /** Exclusive end token index of the kept take preview. */
  keptEndTok: number
  message: string
}

function detectRawRetakes(
  tokens: readonly NormToken[],
  joined: string,
): RawCandidate[] {
  const candidates: RawCandidate[] = []
  const n = tokens.length

  // Pass 1: Explicit self-correction markers ("不对 / 说错了 / 讲错了 / 重来 ...")
  for (let j = 1; j < n - 1; j++) {
    const marker = tokens[j]!
    if (!EXPLICIT_CORRECTION_RE.test(marker.norm)) continue
    const nextTok = tokens[j + 1]!
    if (nextTok.start - marker.end > 2.0) continue
    // Find best restart origin up to 14 tokens / 6.5s earlier
    let startTok = Math.max(0, j - 1)
    const nextCore = stripLeadingConnector(
      joined.slice(nextTok.charStart, nextTok.charStart + 16),
    ).stripped
    for (let i = j - 1; i >= Math.max(0, j - 14); i--) {
      if (marker.start - tokens[i]!.start > 6.5) break
      const prevCore = stripLeadingConnector(
        joined.slice(tokens[i]!.charStart, marker.charStart),
      ).stripped
      if (
        prevCore.length >= 2 &&
        nextCore.length >= 2 &&
        commonPrefixLen(prevCore, nextCore) >= 2
      ) {
        startTok = i
      }
      // Also stop at a natural pause >= 0.45s before the mistake
      if (i > 0 && tokens[i]!.start - tokens[i - 1]!.end >= 0.45) {
        if (startTok === j - 1) startTok = i
        break
      }
    }
    candidates.push({
      kind: 'misspoken',
      confidence: 'high',
      startTok,
      cutEndTok: j + 1,
      keptEndTok: Math.min(n, j + 8),
      message: `显式口误重说（含“${marker.raw}”）`,
    })
  }

  // Pass 2: Immediate 1-2 token stutters ("但是但是", "那那", "还有还有", "还有啊还有")
  for (let i = 0; i < n - 1; i++) {
    const a = tokens[i]!
    if (DIGITS_ONLY.test(a.norm)) continue
    for (let step = 1; step <= 2 && i + step < n; step++) {
      const b = tokens[i + step]!
      if (b.start - a.end > 1.2) break
      if (a.norm !== b.norm) continue
      // If step === 2, the intervening token must strictly be a vocal/hesitation filler
      // (never a content modifier like "周" in "5小时限制，周限制").
      if (step === 2) {
        const mid = tokens[i + 1]!
        if (
          !STANDALONE_VOCAL_FILLER_RE.test(mid.norm) &&
          !ISOLATED_HESITATION_RE.test(mid.norm) &&
          !/^(?:呢|什么|那种|那个|就是)$/u.test(mid.norm)
        )
          continue
      }
      if (a.norm.length === 1) {
        if (
          !SINGLE_CHAR_STUTTER_SET.has(a.norm) ||
          REDUPLICATION_ALLOWLIST.has(a.norm + b.norm)
        )
          continue
      }
      candidates.push({
        kind: 'stutter',
        confidence: 'high',
        startTok: i,
        cutEndTok: i + step,
        keptEndTok: Math.min(n, i + step + 6),
        message: `词级卡顿重复：“${a.raw}”`,
      })
      break
    }
  }

  // Pass 3: Character-indexed prefix/clause retake & misspoken self-correction detection
  const SKIPPABLE_SHIFT_CHAR_RE =
    /^[那这的是了呢啊就但还在把从我你他它新老也又都]/u
  for (let i = 0; i < n - 1; i++) {
    const ti = tokens[i]!
    // Never start a match in the middle of a multi-digit number ("1|9|9")
    if (
      DIGITS_ONLY.test(ti.norm) &&
      i > 0 &&
      DIGITS_ONLY.test(tokens[i - 1]!.norm) &&
      ti.start - tokens[i - 1]!.end < 0.15
    )
      continue
    // Never pull trailing structural particles from the preceding clause as the start of a retake
    if (/^(?:的|了|着|过|型|们)$/u.test(ti.norm)) continue

    const maxJ = Math.min(n, i + 30)
    let bestMatch: {
      j: number
      matchLen: number
      spanChars: number
      isMisspoken: boolean
      isSentenceRepeat: boolean
    } | null = null

    for (let j = i + 1; j < maxJ; j++) {
      const tj = tokens[j]!
      // Never land inside the middle of a multi-digit number (e.g. "99元和1" vs "99元" inside "199元")
      if (
        DIGITS_ONLY.test(tj.norm) &&
        DIGITS_ONLY.test(tokens[j - 1]!.norm) &&
        tj.start - tokens[j - 1]!.end < 0.15
      )
        continue
      // Allow up to 8.5s total span and up to 4.5s inter-take breath pause
      if (tj.start - ti.start > 8.5) break
      const prevBeforeJ = tokens[j - 1]!
      if (tj.start - prevBeforeJ.end > 4.5) break
      const spanText = joined.slice(ti.charStart, tj.charStart)
      const spanChars = spanText.length
      if (spanChars < 2 || spanChars > 34) continue

      const keptSlice = joined.slice(
        tj.charStart,
        Math.min(joined.length, tj.charStart + Math.max(spanChars + 10, 24)),
      )
      if (keptSlice.length < 2) continue

      // Direct prefix match
      const directPrefix = commonPrefixLen(spanText, keptSlice)
      // Connector-normalized match — only apply when token i itself starts with a connector
      // or token j starts with a connector, so we never swallow preceding nouns into `i`.
      const coreA = stripLeadingConnector(spanText)
      const coreB = stripLeadingConnector(keptSlice)
      const corePrefix = commonPrefixLen(coreA.stripped, coreB.stripped)

      // Handle 1-char insertion/substitution after shared/skippable 1-char lead:
      // e.g. "那用户如果" vs "那新用户如果", "那是大概相当于" vs "那大概是相当于", "他们提供" vs "它能提供"
      let shiftedMatch = 0
      if (coreA.stripped.length >= 3 && coreB.stripped.length >= 4) {
        if (
          SKIPPABLE_SHIFT_CHAR_RE.test(coreB.stripped[0]!) &&
          coreB.stripped.slice(1).startsWith(coreA.stripped.slice(0, 3))
        ) {
          shiftedMatch = commonPrefixLen(
            coreA.stripped,
            coreB.stripped.slice(1),
          )
        } else if (
          SKIPPABLE_SHIFT_CHAR_RE.test(coreA.stripped[0]!) &&
          coreA.stripped.slice(1).startsWith(coreB.stripped.slice(0, 3))
        ) {
          shiftedMatch = commonPrefixLen(
            coreA.stripped.slice(1),
            coreB.stripped,
          )
        }
      }

      const bestPrefix = Math.max(directPrefix, corePrefix, shiftedMatch)
      if (bestPrefix < 2) continue

      // Require that token `i` itself participates in the match (not a stray trailing char
      // from the previous sentence that got skipped by `coreA` or `shiftedMatch`).
      if (
        directPrefix === 0 &&
        coreA.offset === 0 &&
        !SKIPPABLE_SHIFT_CHAR_RE.test(ti.norm[0] ?? '')
      )
        continue

      const effectiveSpan = Math.max(
        1,
        bestPrefix === directPrefix ? spanChars : coreA.stripped.length,
      )
      const coverage = bestPrefix / effectiveSpan

      const isShortRepeat =
        bestPrefix === 2 &&
        effectiveSpan <= 4 &&
        coverage >= 0.5 &&
        !DIGITS_ONLY.test(coreA.stripped.slice(0, 2)) &&
        (spanText.startsWith('还有') ||
          spanText.startsWith('或者') ||
          spanText.startsWith('但是') ||
          spanText.startsWith('那个') ||
          spanText.startsWith('就是') ||
          spanText.startsWith('我们') ||
          spanText.startsWith('那我') ||
          spanText.startsWith('那你') ||
          spanText.startsWith('那大') ||
          spanText.startsWith('大家') ||
          /^\d+元/.test(coreA.stripped))

      const isStrongRepeat =
        (bestPrefix >= 3 && coverage >= 0.42) ||
        (bestPrefix >= 5 && spanChars <= 22 && coverage >= 0.32) ||
        (bestPrefix >= 7 && coverage >= 0.28)

      if (!isShortRepeat && !isStrongRepeat) continue
      if (bestPrefix <= 3 && spanChars > 8) continue
      if (looksContrastiveParallel(spanText, keptSlice, bestPrefix)) continue

      const tailA = coreA.stripped.slice(bestPrefix)
      const tailB = coreB.stripped.slice(bestPrefix)
      const isMisspoken =
        (tailA.length >= 1 &&
          tailA.length <= 5 &&
          tailB.length >= 1 &&
          tailA !== tailB.slice(0, tailA.length) &&
          bestPrefix >= 3) ||
        shiftedMatch >= 3
      const isSentenceRepeat =
        effectiveSpan >= 6 &&
        coverage >= 0.72 &&
        tj.start - prevBeforeJ.end >= 0.08

      if (
        !bestMatch ||
        bestPrefix > bestMatch.matchLen ||
        (bestPrefix === bestMatch.matchLen && j < bestMatch.j)
      ) {
        bestMatch = {
          j,
          matchLen: bestPrefix,
          spanChars,
          isMisspoken,
          isSentenceRepeat,
        }
        if (coverage >= 0.65 && bestPrefix >= 4) break
      }
    }

    if (bestMatch) {
      const kind: SpeechIssueKind = bestMatch.isSentenceRepeat
        ? 'sentence_repeat'
        : bestMatch.isMisspoken
          ? 'misspoken'
          : 'stutter'
      const removedPreview = joinTokensRaw(tokens, i, bestMatch.j)
      const keptPreview = joinTokensRaw(
        tokens,
        bestMatch.j,
        Math.min(n, bestMatch.j + 8),
      )
      candidates.push({
        kind,
        confidence: 'high',
        startTok: i,
        cutEndTok: bestMatch.j,
        keptEndTok: Math.min(n, bestMatch.j + 8),
        message:
          kind === 'sentence_repeat'
            ? `重复句重录：“${removedPreview}” → “${keptPreview}”`
            : kind === 'misspoken'
              ? `口误改口重说：“${removedPreview}” → “${keptPreview}”`
              : `句内卡壳重复：“${removedPreview}” → “${keptPreview}”`,
      })
      // Advance directly to the start of the clean take (`j - 1` so `i++` lands on `j`).
      // This prevents shifted interior sub-matches (`[i+1, j+1]`) from eating into the clean take!
      i = bestMatch.j - 1
    }
  }

  return mergeCandidateChains(tokens, candidates)
}

/**
 * Merge overlapping or back-to-back retake chains (e.g. 3x or 4x failed starts
 * like "那你可以在 ×4" or "那就要从99元 ×4") into one clean cut interval.
 */
function mergeCandidateChains(
  tokens: readonly NormToken[],
  raw: readonly RawCandidate[],
): RawCandidate[] {
  if (!raw.length) return []
  const sorted = raw
    .slice()
    .sort((a, b) => a.startTok - b.startTok || b.cutEndTok - a.cutEndTok)
  const merged: RawCandidate[] = []

  const kindPriority: Record<SpeechIssueKind, number> = {
    misspoken: 4,
    sentence_repeat: 3,
    stutter: 2,
    filler: 1,
    long_pause: 1,
    subtitle_audio_mismatch: 5,
  }

  for (const item of sorted) {
    const prev = merged.at(-1)
    if (!prev) {
      merged.push({ ...item })
      continue
    }
    // Check if this candidate overlaps or chains directly onto the end of `prev`
    // (allowing at most 1 tiny filler token like "啊/那" between chain links).
    const tokenGap = item.startTok - prev.cutEndTok
    const bridgesWithFiller =
      tokenGap === 1 &&
      (STANDALONE_VOCAL_FILLER_RE.test(tokens[prev.cutEndTok]!.norm) ||
        LEADING_DISCOURSE_FILLER_RE.test(tokens[prev.cutEndTok]!.norm))

    if (item.startTok <= prev.cutEndTok || bridgesWithFiller) {
      prev.cutEndTok = Math.max(prev.cutEndTok, item.cutEndTok)
      prev.keptEndTok = Math.max(prev.keptEndTok, item.keptEndTok)
      if (kindPriority[item.kind] > kindPriority[prev.kind])
        prev.kind = item.kind
      const removedPreview = joinTokensRaw(
        tokens,
        prev.startTok,
        prev.cutEndTok,
      )
      const keptPreview = joinTokensRaw(
        tokens,
        prev.cutEndTok,
        Math.min(tokens.length, prev.cutEndTok + 8),
      )
      prev.message =
        prev.kind === 'sentence_repeat'
          ? `连续重录：“${removedPreview}” → “${keptPreview}”`
          : prev.kind === 'misspoken'
            ? `连续口误改口：“${removedPreview}” → “${keptPreview}”`
            : `连续卡壳重复：“${removedPreview}” → “${keptPreview}”`
    } else {
      merged.push({ ...item })
    }
  }

  // Align splice boundaries cleanly to clause starts and pull immediately
  // preceding standalone vocal fillers ("啊 49元 -> 那49元").
  for (const item of merged) {
    // If the token right before `startTok` and the token right before `cutEndTok`
    // are the same word or near-identical clause lead (e.g. "大概" vs "大概是"),
    // shift both pointers left so the cut lands cleanly before the clause start.
    while (item.startTok > 0 && item.cutEndTok > item.startTok + 1) {
      const prevStart = tokens[item.startTok - 1]!
      const prevEnd = tokens[item.cutEndTok - 1]!
      const sameLead =
        prevStart.norm === prevEnd.norm ||
        (prevStart.norm.length >= 2 &&
          prevEnd.norm.length >= 2 &&
          (prevStart.norm.startsWith(prevEnd.norm) ||
            prevEnd.norm.startsWith(prevStart.norm)))
      if (sameLead && tokens[item.startTok]!.start - prevStart.end <= 0.35) {
        item.startTok -= 1
        item.cutEndTok -= 1
      } else {
        break
      }
    }
    // If `cutEndTok` lands on a stray particle ("的/了") immediately followed by a
    // pause and a clean restart of the same prefix, swallow that dangling particle.
    if (
      item.cutEndTok < tokens.length - 1 &&
      /^(?:的|了|呢)$/u.test(tokens[item.cutEndTok]!.norm) &&
      tokens[item.cutEndTok + 1]!.start - tokens[item.cutEndTok]!.end >= 0.45
    ) {
      const startPrefix = joinTokensRaw(
        tokens,
        item.startTok,
        Math.min(item.cutEndTok, item.startTok + 3),
      )
      const afterPause = joinTokensRaw(
        tokens,
        item.cutEndTok + 1,
        Math.min(tokens.length, item.cutEndTok + 4),
      )
      if (
        commonPrefixLen(
          normalizeWord(startPrefix),
          normalizeWord(afterPause),
        ) >= 3
      ) {
        item.cutEndTok += 1
      }
    }
    while (item.startTok > 0) {
      const prevTok = tokens[item.startTok - 1]!
      const curTok = tokens[item.startTok]!
      if (
        curTok.start - prevTok.end <= 0.45 &&
        STANDALONE_VOCAL_FILLER_RE.test(prevTok.norm)
      ) {
        item.startTok -= 1
      } else {
        break
      }
    }
    const removedPreview = joinTokensRaw(tokens, item.startTok, item.cutEndTok)
    const keptPreview = joinTokensRaw(
      tokens,
      item.cutEndTok,
      Math.min(tokens.length, item.cutEndTok + 8),
    )
    item.message =
      item.kind === 'sentence_repeat'
        ? `重复句重录：“${removedPreview}” → “${keptPreview}”`
        : item.kind === 'misspoken'
          ? `口误改口重说：“${removedPreview}” → “${keptPreview}”`
          : `句内卡壳重复：“${removedPreview}” → “${keptPreview}”`
  }

  return merged
}

function isCoveredByRanges(
  start: number,
  end: number,
  ranges: readonly TimeRange[],
): boolean {
  return ranges.some((r) => start >= r.start - 0.02 && end <= r.end + 0.02)
}

/**
 * Detect all 5 speech defect classes on a source asset's ASR transcript.
 */
export function detectSpeechIssues(
  transcript: {
    segments: readonly TranscriptSegment[]
    tokens?: readonly TranscriptToken[]
  },
  duration: number,
  options: DetectSpeechIssuesOptions = {},
): SpeechCleanupIssue[] {
  const minPause = options.minPauseSeconds ?? 0.55
  const keepBreath = options.keepBreathSeconds ?? 0.2
  const rawTokens =
    transcript.tokens && transcript.tokens.length > 0
      ? transcript.tokens
      : synthesizeTokensFromSegments(transcript.segments)

  const filteredTokens = rawTokens.filter((t) => {
    if (options.windowStart !== undefined && t.end <= options.windowStart)
      return false
    if (options.windowEnd !== undefined && t.start >= options.windowEnd)
      return false
    return true
  })

  const { tokens, joined } = buildNormTokens(filteredTokens)
  const issues: SpeechCleanupIssue[] = []
  const coveredCutRanges: TimeRange[] = []
  let seq = 0
  const nextId = () => `sp-${++seq}`

  // 1. Retakes, stutters, misspoken self-corrections, sentence repeats
  const retakes = detectRawRetakes(tokens, joined)
  for (const r of retakes) {
    const startTok = tokens[r.startTok]!
    const cutEndTok = tokens[r.cutEndTok]!
    const keptEndTok = tokens[Math.min(tokens.length - 1, r.keptEndTok - 1)]!
    const cutStart = roundTime(startTok.start)
    const cutEnd = roundTime(Math.min(duration, cutEndTok.start))
    if (cutEnd - cutStart < 0.06) continue
    const cutRange = { start: cutStart, end: cutEnd }
    coveredCutRanges.push(cutRange)
    issues.push({
      id: nextId(),
      kind: r.kind,
      confidence: r.confidence,
      sourceStart: cutStart,
      sourceEnd: roundTime(Math.min(duration, keptEndTok.end)),
      cutRange,
      ...(options.assetId ? { assetId: options.assetId } : {}),
      removedText: joinTokensRaw(tokens, r.startTok, r.cutEndTok),
      keptText: joinTokensRaw(tokens, r.cutEndTok, r.keptEndTok),
      message: r.message,
    })
  }

  // 2. Standalone vocal fillers & redundant leading discourse markers
  const segmentStarts = new Set(
    transcript.segments.map((s) => Math.round(s.start * 20)),
  )
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!
    if (isCoveredByRanges(tok.start, tok.end, coveredCutRanges)) continue
    const prev = i > 0 ? tokens[i - 1] : undefined
    const next = i + 1 < tokens.length ? tokens[i + 1] : undefined
    const gapBefore = prev ? tok.start - prev.end : Infinity
    const gapAfter = next ? next.start - tok.end : Infinity
    const atSegmentStart =
      gapBefore >= 0.16 || segmentStarts.has(Math.round(tok.start * 20))

    if (STANDALONE_VOCAL_FILLER_RE.test(tok.norm)) {
      const isolated = gapBefore >= 0.12 || gapAfter >= 0.12 || !prev
      const confidence: SpeechIssueConfidence = isolated ? 'high' : 'medium'
      const cutEnd = roundTime(
        Math.min(duration, next && gapAfter < 0.18 ? next.start : tok.end),
      )
      const cutRange = { start: roundTime(tok.start), end: cutEnd }
      if (cutRange.end - cutRange.start >= 0.04) {
        coveredCutRanges.push(cutRange)
        issues.push({
          id: nextId(),
          kind: 'filler',
          confidence,
          sourceStart: cutRange.start,
          sourceEnd: roundTime(Math.min(duration, next?.end ?? tok.end)),
          cutRange,
          ...(options.assetId ? { assetId: options.assetId } : {}),
          removedText: tok.raw,
          keptText: joinTokensRaw(
            tokens,
            i + 1,
            Math.min(tokens.length, i + 7),
          ),
          message: `独立语气词：“${tok.raw}”`,
        })
      }
      continue
    }

    if (
      ISOLATED_HESITATION_RE.test(tok.norm) &&
      (gapBefore >= 0.12 || gapAfter >= 0.15)
    ) {
      const cutEnd = roundTime(
        Math.min(duration, next && gapAfter < 0.25 ? next.start : tok.end),
      )
      const cutRange = { start: roundTime(tok.start), end: cutEnd }
      coveredCutRanges.push(cutRange)
      issues.push({
        id: nextId(),
        kind: 'filler',
        confidence: 'high',
        sourceStart: cutRange.start,
        sourceEnd: roundTime(Math.min(duration, next?.end ?? tok.end)),
        cutRange,
        ...(options.assetId ? { assetId: options.assetId } : {}),
        removedText: tok.raw,
        keptText: joinTokensRaw(tokens, i + 1, Math.min(tokens.length, i + 7)),
        message: `口头禅停顿：“${tok.raw}”`,
      })
      continue
    }

    if (atSegmentStart && LEADING_DISCOURSE_FILLER_RE.test(tok.norm) && next) {
      // Protect semantic demonstratives like "那个方案", "那三档", "就是575万"
      if (
        (tok.norm === '那' || tok.norm === '那么') &&
        DEMONSTRATIVE_FOLLOW_RE.test(next.norm)
      )
        continue
      if (tok.norm === '就是' && /^\d/.test(next.norm)) continue
      const cutEnd = roundTime(
        Math.min(duration, gapAfter < 0.2 ? next.start : tok.end),
      )
      const cutRange = { start: roundTime(tok.start), end: cutEnd }
      if (cutRange.end - cutRange.start >= 0.06) {
        issues.push({
          id: nextId(),
          kind: 'filler',
          confidence: gapAfter >= 0.22 ? 'high' : 'medium',
          sourceStart: cutRange.start,
          sourceEnd: roundTime(Math.min(duration, next.end)),
          cutRange,
          ...(options.assetId ? { assetId: options.assetId } : {}),
          removedText: tok.raw,
          keptText: joinTokensRaw(
            tokens,
            i + 1,
            Math.min(tokens.length, i + 7),
          ),
          message: `句首冗余衔接语气词：“${tok.raw}”`,
        })
      }
    }
  }

  // 3. Long dead-air silences (>= minPauseSeconds) between tokens
  const halfBreath = keepBreath / 2
  for (let i = 0; i + 1 < tokens.length; i++) {
    const a = tokens[i]!
    const b = tokens[i + 1]!
    const gap = b.start - a.end
    if (gap < minPause) continue
    const cutStart = roundTime(a.end + halfBreath)
    const cutEnd = roundTime(b.start - halfBreath)
    if (cutEnd - cutStart < 0.15) continue
    if (isCoveredByRanges(cutStart, cutEnd, coveredCutRanges)) continue
    issues.push({
      id: nextId(),
      kind: 'long_pause',
      confidence: gap >= 0.85 ? 'high' : 'medium',
      sourceStart: roundTime(a.end),
      sourceEnd: roundTime(b.start),
      cutRange: { start: cutStart, end: cutEnd },
      ...(options.assetId ? { assetId: options.assetId } : {}),
      removedText: `[静音 ${gap.toFixed(2)}s]`,
      keptText: `${a.raw} … ${b.raw}`,
      message: `片内长停顿（${gap.toFixed(2)} 秒），建议收紧至 ${keepBreath.toFixed(2)} 秒气口`,
    })
  }

  // Also incorporate explicit FFmpeg audio pause intervals not already covered
  for (const pause of options.audioPauses ?? []) {
    const gap = pause.end - pause.start
    if (gap < minPause) continue
    if (options.windowStart !== undefined && pause.end <= options.windowStart)
      continue
    if (options.windowEnd !== undefined && pause.start >= options.windowEnd)
      continue
    const cutStart = roundTime(pause.start + halfBreath)
    const cutEnd = roundTime(pause.end - halfBreath)
    if (cutEnd - cutStart < 0.15) continue
    const overlapsExisting = issues.some(
      (item) =>
        item.kind === 'long_pause' &&
        item.sourceStart < pause.end &&
        item.sourceEnd > pause.start,
    )
    if (
      overlapsExisting ||
      isCoveredByRanges(cutStart, cutEnd, coveredCutRanges)
    )
      continue
    issues.push({
      id: nextId(),
      kind: 'long_pause',
      confidence: gap >= 0.85 ? 'high' : 'medium',
      sourceStart: roundTime(pause.start),
      sourceEnd: roundTime(pause.end),
      cutRange: { start: cutStart, end: cutEnd },
      ...(options.assetId ? { assetId: options.assetId } : {}),
      removedText: `[音频静音 ${gap.toFixed(2)}s]`,
      keptText: '',
      message: `音频能量长静音（${gap.toFixed(2)} 秒），建议收紧至 ${keepBreath.toFixed(2)} 秒气口`,
    })
  }

  issues.sort((a, b) => a.sourceStart - b.sourceStart)
  return issues.map((item, idx) => ({ ...item, id: `sp-${idx + 1}` }))
}

export interface TimelineSpeechAuditReport {
  totalAuditedClips: number
  shortClips: {
    code: 'short_clip'
    severity: 'warning'
    clipId: string
    assetId: string
    start: number
    end: number
  }[]
  summary: {
    totalIssues: number
    highIssues: number
    mediumIssues: number
    byKind: Record<SpeechIssueKind, number>
    subtitleMismatches: number
  }
  /** Ready-to-pass source cut ranges grouped by assetId for all high-confidence defects. */
  recommendedCutsByAsset: Record<string, TimeRange[]>
  issues: SpeechCleanupIssue[]
}

/**
 * Audit the ACTUAL kept clips on a timeline against cached word-level ASR
 * transcripts AND against written subtitles. Catches:
 *  - Surviving stutters, misspoken retakes, repeated sentences, fillers, long pauses
 *  - Newly created stutters across cut boundaries
 *  - Subtitle-vs-audio divergence ("clean subtitles hiding uncut dirty audio")
 */
export function auditTimelineSpeech(
  project: VideoProject,
  transcriptsByAsset: ReadonlyMap<
    string,
    {
      segments: readonly TranscriptSegment[]
      tokens?: readonly TranscriptToken[]
    }
  >,
  options: {
    timelineStart?: number
    timelineEnd?: number
    minPauseSeconds?: number
    keepBreathSeconds?: number
  } = {},
): TimelineSpeechAuditReport {
  const spokenAssetIds = new Set(
    project.assets.filter((a) => a.kind !== 'image').map((a) => a.id),
  )
  const keptClips = project.clips
    .filter((c) => !c.muted && c.volume > 0 && spokenAssetIds.has(c.assetId))
    .map((clip) => {
      const tlStart = clip.timelineStart
      const tlEnd =
        clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed
      return { clip, tlStart, tlEnd }
    })
    .filter(({ tlStart, tlEnd }) => {
      if (options.timelineStart !== undefined && tlEnd <= options.timelineStart)
        return false
      if (options.timelineEnd !== undefined && tlStart >= options.timelineEnd)
        return false
      return true
    })
    .sort((a, b) => a.tlStart - b.tlStart)

  const issues: SpeechCleanupIssue[] = []
  const minPause = options.minPauseSeconds ?? 0.55
  const keepBreath = options.keepBreathSeconds ?? 0.2
  const halfBreath = keepBreath / 2

  // Track projected tokens per clip for cross-boundary and subtitle-vs-audio audits
  const clipAudits: Array<{
    clipId: string
    assetId: string
    tlStart: number
    tlEnd: number
    sourceIn: number
    sourceOut: number
    speed: number
    keptTokens: NormToken[]
    clipHighDisfluencies: SpeechCleanupIssue[]
  }> = []

  for (const { clip, tlStart, tlEnd } of keptClips) {
    const tr = transcriptsByAsset.get(clip.assetId)
    if (!tr) continue
    const rawTokens =
      tr.tokens && tr.tokens.length > 0
        ? tr.tokens
        : synthesizeTokensFromSegments(tr.segments)
    const inClip = rawTokens.filter(
      (t) => t.end > clip.sourceIn + 0.025 && t.start < clip.sourceOut - 0.025,
    )
    const clipIssues = detectSpeechIssues(
      {
        segments: tr.segments.filter(
          (s) => s.end > clip.sourceIn && s.start < clip.sourceOut,
        ),
        tokens: inClip,
      },
      clip.sourceOut,
      {
        assetId: clip.assetId,
        minPauseSeconds: minPause,
        keepBreathSeconds: keepBreath,
      },
    )
    const toTimeline = (src: number) =>
      roundTime(
        tlStart +
          (Math.max(clip.sourceIn, Math.min(clip.sourceOut, src)) -
            clip.sourceIn) /
            clip.speed,
      )

    const mappedClipHigh: SpeechCleanupIssue[] = []
    for (const item of clipIssues) {
      // Clamp cutRange strictly inside this clip's source bounds
      const cutStart = roundTime(Math.max(clip.sourceIn, item.cutRange.start))
      const cutEnd = roundTime(Math.min(clip.sourceOut, item.cutRange.end))
      if (cutEnd - cutStart < 0.04) continue
      const mapped: SpeechCleanupIssue = {
        ...item,
        clipId: clip.id,
        assetId: clip.assetId,
        cutRange: { start: cutStart, end: cutEnd },
        timelineStart: toTimeline(cutStart),
        timelineEnd: toTimeline(cutEnd),
      }
      issues.push(mapped)
      if (
        mapped.confidence === 'high' &&
        (mapped.kind === 'stutter' ||
          mapped.kind === 'misspoken' ||
          mapped.kind === 'sentence_repeat')
      ) {
        mappedClipHigh.push(mapped)
      }
    }

    const { tokens: normClipTokens } = buildNormTokens(
      inClip.map((t) => ({
        ...t,
        timelineStart: toTimeline(t.start),
        timelineEnd: toTimeline(t.end),
        clipId: clip.id,
        assetId: clip.assetId,
      })),
    )

    // Detect leading/trailing dead air inside the clip itself (e.g. >0.65s empty head/tail)
    if (normClipTokens.length > 0) {
      const firstTok = normClipTokens[0]!
      const headGap = firstTok.start - clip.sourceIn
      if (headGap >= Math.max(minPause, 0.65)) {
        const cutStart = roundTime(clip.sourceIn)
        const cutEnd = roundTime(firstTok.start - halfBreath)
        if (cutEnd - cutStart >= 0.15) {
          issues.push({
            id: '',
            kind: 'long_pause',
            confidence: headGap >= 0.9 ? 'high' : 'medium',
            sourceStart: roundTime(clip.sourceIn),
            sourceEnd: roundTime(firstTok.start),
            cutRange: { start: cutStart, end: cutEnd },
            timelineStart: toTimeline(cutStart),
            timelineEnd: toTimeline(cutEnd),
            clipId: clip.id,
            assetId: clip.assetId,
            removedText: `[片段开头静音 ${headGap.toFixed(2)}s]`,
            keptText: firstTok.raw,
            message: `片段开头残留 ${headGap.toFixed(2)} 秒静音`,
          })
        }
      }
      const lastTok = normClipTokens.at(-1)!
      const tailGap = clip.sourceOut - lastTok.end
      if (tailGap >= Math.max(minPause, 0.65)) {
        const cutStart = roundTime(lastTok.end + halfBreath)
        const cutEnd = roundTime(clip.sourceOut)
        if (cutEnd - cutStart >= 0.15) {
          issues.push({
            id: '',
            kind: 'long_pause',
            confidence: tailGap >= 0.9 ? 'high' : 'medium',
            sourceStart: roundTime(lastTok.end),
            sourceEnd: roundTime(clip.sourceOut),
            cutRange: { start: cutStart, end: cutEnd },
            timelineStart: toTimeline(cutStart),
            timelineEnd: toTimeline(cutEnd),
            clipId: clip.id,
            assetId: clip.assetId,
            removedText: `[片段结尾静音 ${tailGap.toFixed(2)}s]`,
            keptText: lastTok.raw,
            message: `片段结尾残留 ${tailGap.toFixed(2)} 秒静音`,
          })
        }
      }
    }

    clipAudits.push({
      clipId: clip.id,
      assetId: clip.assetId,
      tlStart,
      tlEnd,
      sourceIn: clip.sourceIn,
      sourceOut: clip.sourceOut,
      speed: clip.speed,
      keptTokens: normClipTokens,
      clipHighDisfluencies: mappedClipHigh,
    })
  }

  // Cross-clip boundary repeat check (tail of clip A vs head of clip B)
  for (let idx = 0; idx + 1 < clipAudits.length; idx++) {
    const prev = clipAudits[idx]!
    const next = clipAudits[idx + 1]!
    if (next.tlStart - prev.tlEnd > 0.4) continue
    if (!prev.keptTokens.length || !next.keptTokens.length) continue
    const tail = prev.keptTokens.slice(-8)
    // The per-clip audit intentionally keeps words overlapping either edge.
    // At a forward cut in the same recording, count a shared ASR token on
    // the left only. Replaying an earlier source interval is a real repeat.
    const shared =
      prev.assetId === next.assetId && next.sourceIn >= prev.sourceOut - 1e-6
    const head = next.keptTokens
      .slice(0, 8)
      .filter(
        (token) =>
          !shared ||
          !tail.some(
            (left) =>
              left.start === token.start &&
              left.end === token.end &&
              left.norm === token.norm,
          ),
      )
    if (!head.length) continue
    const headJoined = head.map((t) => t.norm).join('')
    const headCore = stripLeadingConnector(headJoined).stripped
    for (let k = tail.length - 1; k >= 0; k--) {
      const tailSlice = tail
        .slice(k)
        .map((t) => t.norm)
        .join('')
      const tailCore = stripLeadingConnector(tailSlice).stripped
      if (tailCore.length < 3) continue
      const match = commonPrefixLen(tailCore, headCore)
      if (match >= 3 && match / tailCore.length >= 0.65) {
        const badStart = tail[k]!.start
        const badEnd = prev.sourceOut
        if (badEnd - badStart >= 0.08) {
          issues.push({
            id: '',
            kind: 'stutter',
            confidence: 'high',
            sourceStart: roundTime(badStart),
            sourceEnd: roundTime(badEnd),
            cutRange: { start: roundTime(badStart), end: roundTime(badEnd) },
            timelineStart: tail[k]!.timelineStart ?? prev.tlStart,
            timelineEnd: prev.tlEnd,
            clipId: prev.clipId,
            assetId: prev.assetId,
            removedText: tail
              .slice(k)
              .map((t) => t.raw)
              .join(''),
            keptText: head.map((t) => t.raw).join(''),
            message: `跨剪口拼接重复：前片段结尾与后片段开头撞词`,
          })
        }
        break
      }
    }
  }

  // Audio-vs-Subtitle divergence audit ("clean subtitles masking dirty un-cut audio")
  if (project.subtitles.length > 0) {
    for (const entry of clipAudits) {
      if (!entry.clipHighDisfluencies.length) continue
      const overlappingSubs = project.subtitles.filter(
        (sub) =>
          sub.end > entry.tlStart + 0.05 && sub.start < entry.tlEnd - 0.05,
      )
      if (!overlappingSubs.length) continue
      const subNorm = normalizeWord(overlappingSubs.map((s) => s.text).join(''))
      const audioNorm = entry.keptTokens.map((t) => t.norm).join('')
      // If kept audio is meaningfully longer than subtitle text AND has uncut repeats/stutters,
      // flag explicit subtitle_audio_mismatch so the agent cuts the audio instead of hiding behind clean text.
      if (
        subNorm.length >= 4 &&
        audioNorm.length > subNorm.length + 3 &&
        audioNorm.length / subNorm.length >= 1.22
      ) {
        for (const disfluency of entry.clipHighDisfluencies) {
          const removedNorm = normalizeWord(disfluency.removedText)
          if (removedNorm.length < 2) continue
          // Check if the repeated phrase appears twice in audio but only once in subtitles
          const countOccurrences = (haystack: string, needle: string) => {
            if (!needle) return 0
            let count = 0
            let pos = 0
            while ((pos = haystack.indexOf(needle, pos)) >= 0) {
              count++
              pos += needle.length
            }
            return count
          }
          const core = stripLeadingConnector(removedNorm).stripped.slice(0, 5)
          if (
            core.length >= 2 &&
            countOccurrences(audioNorm, core) > countOccurrences(subNorm, core)
          ) {
            issues.push({
              id: '',
              kind: 'subtitle_audio_mismatch',
              confidence: 'high',
              sourceStart: disfluency.sourceStart,
              sourceEnd: disfluency.sourceEnd,
              cutRange: disfluency.cutRange,
              timelineStart: disfluency.timelineStart,
              timelineEnd: disfluency.timelineEnd,
              clipId: entry.clipId,
              assetId: entry.assetId,
              removedText: disfluency.removedText,
              keptText: disfluency.keptText,
              message: `音字背离：字幕已删净但时间线原声仍保留重复/口误「${disfluency.removedText}」，必须剪除对应音频区间`,
            })
          }
        }
      }
    }
  }

  issues.sort(
    (a, b) =>
      (a.timelineStart ?? a.sourceStart) - (b.timelineStart ?? b.sourceStart) ||
      a.sourceStart - b.sourceStart,
  )
  const numbered = issues.map((item, idx) => ({ ...item, id: `au-${idx + 1}` }))

  const byKind: Record<SpeechIssueKind, number> = {
    stutter: 0,
    misspoken: 0,
    sentence_repeat: 0,
    filler: 0,
    long_pause: 0,
    subtitle_audio_mismatch: 0,
  }
  let highIssues = 0
  let mediumIssues = 0
  const cutsByAsset = new Map<string, TimeRange[]>()

  for (const item of numbered) {
    byKind[item.kind] += 1
    if (item.confidence === 'high') {
      highIssues += 1
      if (item.assetId && item.kind !== 'subtitle_audio_mismatch') {
        const list = cutsByAsset.get(item.assetId) ?? []
        list.push(item.cutRange)
        cutsByAsset.set(item.assetId, list)
      }
    } else {
      mediumIssues += 1
    }
  }

  // Merge overlapping recommended cuts per asset
  const recommendedCutsByAsset: Record<string, TimeRange[]> = {}
  for (const [assetId, ranges] of cutsByAsset) {
    const sorted = ranges.slice().sort((a, b) => a.start - b.start)
    const merged: TimeRange[] = []
    for (const r of sorted) {
      const prev = merged.at(-1)
      if (prev && r.start <= prev.end + 0.04) {
        prev.end = Math.max(prev.end, r.end)
      } else {
        merged.push({ start: r.start, end: r.end })
      }
    }
    recommendedCutsByAsset[assetId] = merged
  }

  return {
    totalAuditedClips: keptClips.length,
    shortClips: project.clips.flatMap((clip) => {
      const start = clip.timelineStart
      const duration = (clip.sourceOut - clip.sourceIn) / clip.speed
      const end = start + duration
      if (
        duration >= 0.45 - 1e-6 ||
        start >= (options.timelineEnd ?? Infinity) ||
        end <= (options.timelineStart ?? -Infinity)
      )
        return []
      return [
        {
          code: 'short_clip' as const,
          severity: 'warning' as const,
          clipId: clip.id,
          assetId: clip.assetId,
          start,
          end,
        },
      ]
    }),
    summary: {
      totalIssues: numbered.length,
      highIssues,
      mediumIssues,
      byKind,
      subtitleMismatches: byKind.subtitle_audio_mismatch,
    },
    recommendedCutsByAsset,
    issues: numbered,
  }
}
