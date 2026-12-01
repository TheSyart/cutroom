import { randomUUID } from 'node:crypto'
import type { TranscriptSegment } from './analysis/captions'
import type { VideoProject } from './types'

type WordEvidence = ReadonlyMap<
  string,
  { tokens?: readonly TranscriptSegment[] }
>
interface MappedPart {
  oldStart: number
  oldEnd: number
  start: number
  end: number
  words: string[]
}
const norm = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()

/** Use only timed source words for splitting edited wording. A complete or corrected
 * cue stays verbatim when it moves intact. Never duplicate a whole sentence at a new splice. */
function splitWording(text: string, parts: MappedPart[]): string[] | undefined {
  const glyphs = [...text]
  const original = norm(text)
  const positions: number[] = [0]
  let offset = 0
  for (const [i, g] of glyphs.entries()) {
    if (!norm(g)) continue
    offset += norm(g).length
    positions[offset] = i + 1
  }
  let cursor = 0
  const boundaries: number[] = []
  for (let i = 1; i < parts.length; i++) {
    const left = norm(parts[i - 1]!.words.join(''))
    const right = norm(parts[i]!.words.join(''))
    if (!left || !right) return
    let cut = -1
    for (let n = Math.min(10, left.length, right.length); n > 0; n--) {
      const match = left.slice(-n) + right.slice(0, n)
      const found = original.indexOf(match, Math.max(0, cursor - n))
      if (
        found >= 0 &&
        original.indexOf(match, found + 1) < 0 &&
        found + n > cursor
      ) {
        cut = found + n
        break
      }
    }
    if (cut < 0 || positions[cut] === undefined) return
    cursor = cut
    let pos = positions[cut]!
    while (pos < glyphs.length && !norm(glyphs[pos]!)) pos++
    boundaries.push(pos)
  }
  return [0, ...boundaries].map((start, i) =>
    glyphs.slice(start, boundaries[i]).join('').trim(),
  )
}

export function remapNarrativeCaptions(
  before: VideoProject,
  after: VideoProject,
  transcripts: WordEvidence,
  warnings: string[] = [],
): VideoProject['subtitles'] {
  const main = before.tracks.find((t) => t.index === 0)?.id
  const oldClips = before.clips.filter((c) => c.trackId === main)
  const newClips = after.clips.filter((c) => c.trackId === main)
  const result: VideoProject['subtitles'] = []
  for (const cue of before.subtitles) {
    const parts: MappedPart[] = []
    for (const old of oldClips) {
      const from = Math.max(
        old.sourceIn,
        old.sourceIn + (cue.start - old.timelineStart) * old.speed,
      )
      const to = Math.min(
        old.sourceOut,
        old.sourceIn + (cue.end - old.timelineStart) * old.speed,
      )
      if (to <= from) continue
      for (const dest of newClips) {
        if (old.assetId !== dest.assetId) continue
        const start = Math.max(dest.sourceIn, from),
          end = Math.min(dest.sourceOut, to)
        if (end - start < 0.002) continue
        const words =
          transcripts
            .get(old.assetId)
            ?.tokens?.filter((t) => {
              const middle = (t.start + t.end) / 2
              return middle >= start && middle < end
            })
            .map((t) => t.text) ?? []
        parts.push({
          oldStart: old.timelineStart + (start - old.sourceIn) / old.speed,
          oldEnd: old.timelineStart + (end - old.sourceIn) / old.speed,
          start: dest.timelineStart + (start - dest.sourceIn) / dest.speed,
          end: dest.timelineStart + (end - dest.sourceIn) / dest.speed,
          words,
        })
      }
    }
    const groups: MappedPart[] = []
    for (const part of parts.sort(
      (a, b) => a.oldStart - b.oldStart || a.start - b.start,
    )) {
      const prior = groups.at(-1)
      if (
        prior &&
        Math.abs(part.oldStart - prior.oldEnd) < 0.025 &&
        Math.abs(part.start - prior.end) < 0.025
      ) {
        prior.oldEnd = part.oldEnd
        prior.end = part.end
        prior.words.push(...part.words)
      } else groups.push(part)
    }
    const viable = groups.filter((g) => g.end - g.start >= 0.05)
    if (!viable.length) continue
    if (viable.length === 1) {
      const part = viable[0]!
      result.push({ ...cue, start: part.start, end: part.end })
      continue
    }
    const words = splitWording(cue.text, viable)
    if (words && words.every(Boolean)) {
      viable.forEach((part, i) =>
        result.push({
          ...cue,
          id: i ? randomUUID() : cue.id,
          start: part.start,
          end: part.end,
          text: words[i]!,
        }),
      )
    } else {
      // The original editor's wording may deliberately disagree with ASR. Keep it once,
      // on the longest retained part. The structural preview shows the actual resulting line.
      warnings.push(
        `字幕「${cue.text}」跨越已分开的剪口且没有可靠词级分界，已在最长保留区间显示一次，请对照原声。`,
      )
      const part = viable.reduce((a, b) =>
        a.end - a.start >= b.end - b.start ? a : b,
      )
      result.push({ ...cue, start: part.start, end: part.end })
    }
  }
  // Reused identical source ranges can map two old cues to the same destination.
  const sorted = result.sort((a, b) => a.start - b.start)
  const ordered: VideoProject['subtitles'] = []
  for (const cue of sorted) {
    const prior = ordered.at(-1)
    if (prior && cue.start < prior.end) {
      warnings.push(`字幕「${cue.text}」与前句重叠，请核对重复使用的源片段。`)
      cue.start = prior.end
    }
    if (cue.end - cue.start >= 0.05 - 1e-8) ordered.push(cue)
  }
  return ordered
}
