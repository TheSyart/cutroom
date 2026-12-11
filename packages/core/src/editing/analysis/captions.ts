import type { SubtitleCue, VideoClip, VideoProject } from '../types'

export interface TranscriptSegment {
  start: number
  end: number
  text: string
}

const MAX_CHARS = 22
const MAX_DURATION = 7
const MIN_DURATION = 0.6

/** Whisper emits cues such as (音乐) for non-speech; do not put them on screen. */
function cleanSpeech(text: string): string {
  return text
    .replace(/[（(]\s*(音乐|掌声|笑声|music|applause)\s*[)）]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function chunks(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const sentences = clean
    .split(/(?<=[。！？!?；;])/u)
    .map((part) => part.trim())
    .filter(Boolean)
  const result: string[] = []
  for (const sentence of sentences) {
    if (sentence.length <= MAX_CHARS) {
      result.push(sentence)
      continue
    }
    const parts = sentence
      .split(/(?<=[，,、：:])/u)
      .map((part) => part.trim())
      .filter(Boolean)
    let buffer = ''
    for (const part of parts) {
      if (part.length > MAX_CHARS) {
        if (buffer) result.push(buffer)
        buffer = ''
        for (let index = 0; index < part.length; index += MAX_CHARS)
          result.push(part.slice(index, index + MAX_CHARS))
        continue
      }
      if (buffer && buffer.length + part.length > MAX_CHARS) {
        result.push(buffer)
        buffer = ''
      }
      buffer += part
    }
    if (buffer) result.push(buffer)
  }
  return result.filter(Boolean)
}

/** Split one ASR segment into readable cues, preserving its time span. */
export function splitTranscriptSegment(
  segment: TranscriptSegment,
): TranscriptSegment[] {
  const text = cleanSpeech(segment.text)
  const duration = segment.end - segment.start
  if (!text || duration <= 0) return []
  const parts = chunks(text)
  if (parts.length <= 1)
    return [
      { start: segment.start, end: segment.end, text: text.slice(0, 500) },
    ]
  if (duration < MIN_DURATION * parts.length)
    return [
      { start: segment.start, end: segment.end, text: text.slice(0, 500) },
    ]
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  let cursor = segment.start
  const result: TranscriptSegment[] = []
  for (const [index, part] of parts.entries()) {
    const share = index === parts.length - 1 ? 1 : part.length / total
    const last = index === parts.length - 1
    const available =
      segment.end - cursor - (parts.length - index - 1) * MIN_DURATION
    const end = last
      ? segment.end
      : cursor +
        Math.min(
          available,
          MAX_DURATION,
          Math.max(MIN_DURATION, duration * share),
        )
    if (end > cursor + 0.01)
      result.push({ start: cursor, end, text: part.slice(0, 500) })
    cursor = end
  }
  return result
}

/** Map ASR source-time segments to a clip's timeline span. */
export function segmentsForClip(
  clip: VideoClip,
  segments: TranscriptSegment[],
): TranscriptSegment[] {
  const duration = (clip.sourceOut - clip.sourceIn) / clip.speed
  const end = clip.timelineStart + duration
  const mapped: TranscriptSegment[] = []
  for (const segment of segments) {
    const from = Math.max(segment.start, clip.sourceIn)
    const to = Math.min(segment.end, clip.sourceOut)
    if (to - from < 0.05) continue
    const start = Math.max(
      clip.timelineStart,
      clip.timelineStart + (from - clip.sourceIn) / clip.speed,
    )
    const stop = Math.min(
      end,
      clip.timelineStart + (to - clip.sourceIn) / clip.speed,
    )
    if (stop - start < 0.05) continue
    mapped.push({ start, end: stop, text: segment.text })
  }
  return mapped
}

/**
 * Build one non-overlapping subtitle lane from transcripts of all used assets.
 * Overlapping dialogue across tracks keeps the earlier cue and trims the later
 * one so the project's subtitle invariant holds.
 */
export function buildSubtitleCues(
  project: Pick<VideoProject, 'clips'>,
  transcripts: Map<string, TranscriptSegment[]>,
): { start: number; end: number; text: string }[] {
  const cues = project.clips
    .flatMap((clip) => {
      const segments = transcripts.get(clip.assetId)
      if (!segments?.length) return []
      return segmentsForClip(clip, segments).flatMap(splitTranscriptSegment)
    })
    .sort((a, b) => a.start - b.start)
  const result: { start: number; end: number; text: string }[] = []
  let previousEnd = 0
  for (const cue of cues) {
    const start = Math.max(cue.start, previousEnd)
    const end = cue.end
    if (end - start < 0.05) continue
    const text = cue.text.trim()
    if (!text) continue
    result.push({ start, end, text: text.slice(0, 500) })
    previousEnd = end
  }
  return result
}

export function cuesForProject(
  project: Pick<VideoProject, 'clips'>,
  transcripts: Map<string, TranscriptSegment[]>,
): SubtitleCue[] {
  return buildSubtitleCues(project, transcripts).map((cue, index) => ({
    id: `pending-${index + 1}`,
    ...cue,
  }))
}

export interface SpeechWordTiming {
  text: string
  startSec: number
  endSec: number
}

export interface TimedCueWord {
  text: string
  from: number
  to: number
  start: number
  end: number
}

export interface TimedSpeechCue {
  start: number
  end: number
  text: string
  words?: TimedCueWord[]
}

export type SpeechTimingSource =
  'word_timestamps' | 'srt_subtitles' | 'estimated'

function roundMs(value: number): number {
  return Math.round(value * 1000) / 1000
}

function normalizeMatchToken(raw: string): string {
  return raw.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
}

function parseSrtTimestamp(raw: string): number | null {
  const m = /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/.exec(raw.trim())
  if (!m) return null
  const hh = Number(m[1])
  const mm = Number(m[2])
  const ss = Number(m[3])
  const ms = Number(m[4]!.padEnd(3, '0'))
  return hh * 3600 + mm * 60 + ss + ms / 1000
}

export function parseSrtSubtitles(srt: string): TranscriptSegment[] {
  const blocks = srt
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
  const out: TranscriptSegment[] = []
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim())
    const timeIdx = lines.findIndex((l) => l.includes('-->'))
    if (timeIdx < 0) continue
    const [rawStart, rawEnd] = lines[timeIdx]!.split('-->')
    if (!rawStart || !rawEnd) continue
    const start = parseSrtTimestamp(rawStart)
    const end = parseSrtTimestamp(rawEnd.split(/\s+/)[0] ?? rawEnd)
    const text = cleanSpeech(lines.slice(timeIdx + 1).join(' '))
    if (start !== null && end !== null && end > start + 0.02 && text) {
      out.push({ start, end, text: text.slice(0, 500) })
    }
  }
  return out
}

/**
 * Builds timeline subtitle cues from real TTS word timestamps or SRT when available,
 * falling back cleanly to `splitTranscriptSegment` and explicitly reporting `timingSource`.
 */
export function buildSubtitlesFromSpeechTiming(params: {
  text: string
  start: number
  duration: number
  wordTimestamps?: readonly SpeechWordTiming[]
  subtitlesSrt?: string
}): { cues: TimedSpeechCue[]; timingSource: SpeechTimingSource } {
  const clipStart = Math.max(0, params.start)
  const duration = Math.max(0.05, params.duration)
  const clipEnd = roundMs(clipStart + duration)
  const clean = cleanSpeech(params.text)
  if (!clean) return { cues: [], timingSource: 'estimated' }

  // 1. Real word-level timestamps (Aliyun Qwen-Audio-3.1 WS / Volcengine 2.0 `enable_subtitle`)
  const validWords = (params.wordTimestamps ?? [])
    .filter(
      (w) =>
        typeof w.text === 'string' &&
        w.text.trim().length > 0 &&
        Number.isFinite(w.startSec) &&
        Number.isFinite(w.endSec) &&
        w.endSec > w.startSec &&
        w.startSec < duration + 0.25,
    )
    .map((w) => ({
      text: w.text,
      norm: normalizeMatchToken(w.text),
      startSec: Math.max(0, Math.min(duration, w.startSec)),
      endSec: Math.max(0, Math.min(duration, w.endSec)),
    }))
    .filter((w) => w.endSec > w.startSec + 1e-4)
    .sort((a, b) => a.startSec - b.startSec)

  if (validWords.length > 0) {
    const parts = chunks(clean)
    const partList = parts.length ? parts : [clean.slice(0, 500)]
    // Build a flat searchable index over all chunks with UTF-16 offsets
    const chunkNorms = partList.map((part) => {
      const chars: Array<{ ch: string; utf16Start: number; utf16End: number }> =
        []
      let i = 0
      while (i < part.length) {
        const cp = part.codePointAt(i)!
        const len = cp > 0xffff ? 2 : 1
        const slice = part.slice(i, i + len)
        const norm = normalizeMatchToken(slice)
        if (norm) {
          chars.push({ ch: norm, utf16Start: i, utf16End: i + len })
        }
        i += len
      }
      return { part, chars }
    })

    const matchedByChunk: Array<
      Array<{
        text: string
        from: number
        to: number
        startSec: number
        endSec: number
      }>
    > = partList.map(() => [])

    let chunkIdx = 0
    let charIdx = 0
    let matchedCount = 0

    for (const word of validWords) {
      if (!word.norm) continue
      // Find word.norm starting from (chunkIdx, charIdx) within a small lookahead window
      let found = false
      let scanChunk = chunkIdx
      let scanChar = charIdx
      let steps = 0
      while (scanChunk < chunkNorms.length && steps < 40) {
        const cn = chunkNorms[scanChunk]!
        if (scanChar >= cn.chars.length) {
          scanChunk++
          scanChar = 0
          continue
        }
        // Check if word.norm matches starting at (scanChunk, scanChar)
        let k = 0
        let endChar = scanChar
        let buf = ''
        while (endChar < cn.chars.length && buf.length < word.norm.length) {
          buf += cn.chars[endChar]!.ch
          endChar++
          k++
        }
        if (buf === word.norm && k > 0) {
          const from = cn.chars[scanChar]!.utf16Start
          const to = cn.chars[endChar - 1]!.utf16End
          matchedByChunk[scanChunk]!.push({
            text: cn.part.slice(from, to),
            from,
            to,
            startSec: word.startSec,
            endSec: word.endSec,
          })
          chunkIdx = scanChunk
          charIdx = endChar
          matchedCount++
          found = true
          break
        }
        scanChar++
        steps++
      }
      if (!found && chunkNorms[chunkIdx]?.chars.length === 0) {
        chunkIdx++
        charIdx = 0
      }
    }

    const populatedChunks = matchedByChunk.filter((m) => m.length > 0).length
    if (matchedCount > 0 && populatedChunks >= Math.ceil(partList.length / 2)) {
      const cues: TimedSpeechCue[] = []
      let prevEnd = clipStart
      for (let idx = 0; idx < partList.length; idx++) {
        const textPart = partList[idx]!.slice(0, 500)
        const words = matchedByChunk[idx]!
        let cueStart: number
        let cueEnd: number
        if (words.length > 0) {
          cueStart = roundMs(Math.max(prevEnd, clipStart + words[0]!.startSec))
          cueEnd = roundMs(
            Math.min(clipEnd, clipStart + words[words.length - 1]!.endSec),
          )
        } else {
          // Interpolate unaligned chunk cleanly between previous end and next aligned chunk
          let nextStart = clipEnd
          for (let j = idx + 1; j < partList.length; j++) {
            if (matchedByChunk[j]!.length > 0) {
              nextStart = roundMs(clipStart + matchedByChunk[j]![0]!.startSec)
              break
            }
          }
          cueStart = prevEnd
          cueEnd = roundMs(
            Math.min(clipEnd, Math.max(cueStart + 0.06, nextStart)),
          )
        }
        if (cueEnd - cueStart < 0.05) {
          cueEnd = roundMs(Math.min(clipEnd, cueStart + 0.06))
        }
        if (cueEnd <= cueStart + 0.01) continue

        // Build valid monotonic UTF-16 word timings relative to cueStart
        const cueDur = roundMs(cueEnd - cueStart)
        const relWords: TimedCueWord[] = []
        let lastRelEnd = 0
        let lastOffset = 0
        for (const w of words) {
          if (w.from < lastOffset || w.to <= w.from || w.to > textPart.length) {
            continue
          }
          const relStart = roundMs(
            Math.max(
              lastRelEnd,
              Math.min(cueDur, clipStart + w.startSec - cueStart),
            ),
          )
          const relEnd = roundMs(
            Math.max(
              relStart,
              Math.min(cueDur, clipStart + w.endSec - cueStart),
            ),
          )
          if (relEnd > relStart + 1e-4 && textPart.slice(w.from, w.to).trim()) {
            relWords.push({
              text: w.text,
              from: w.from,
              to: w.to,
              start: relStart,
              end: relEnd,
            })
            lastRelEnd = relEnd
            lastOffset = w.to
          }
        }
        cues.push({
          start: cueStart,
          end: cueEnd,
          text: textPart,
          ...(relWords.length ? { words: relWords } : {}),
        })
        prevEnd = cueEnd
      }
      if (cues.length > 0) {
        return { cues, timingSource: 'word_timestamps' }
      }
    }
  }

  // 2. Real SRT subtitles (e.g., Seed Audio 1.5)
  if (params.subtitlesSrt?.trim()) {
    const parsed = parseSrtSubtitles(params.subtitlesSrt)
    const cues: TimedSpeechCue[] = []
    let prevEnd = clipStart
    for (const seg of parsed) {
      const start = roundMs(Math.max(prevEnd, clipStart + seg.start))
      const end = roundMs(Math.min(clipEnd, clipStart + seg.end))
      if (end - start >= 0.05) {
        cues.push({ start, end, text: seg.text })
        prevEnd = end
      }
    }
    if (cues.length > 0) {
      return { cues, timingSource: 'srt_subtitles' }
    }
  }

  // 3. Fallback: proportional text splitting
  const fallback = splitTranscriptSegment({
    start: clipStart,
    end: clipEnd,
    text: clean,
  })
  const cues: TimedSpeechCue[] = (
    fallback.length
      ? fallback
      : [{ start: clipStart, end: clipEnd, text: clean.slice(0, 500) }]
  ).map((c) => ({
    start: roundMs(c.start),
    end: roundMs(c.end),
    text: c.text,
  }))
  return { cues, timingSource: 'estimated' }
}
