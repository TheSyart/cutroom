import { z } from 'zod'

const word = z
  .object({
    from: z.number().int().min(0).max(499),
    to: z.number().int().min(1).max(500),
    start: z.number().finite().min(0).max(86_400),
    end: z.number().finite().positive().max(86_400),
  })
  .strict()

export const captionHighlightSchema = z
  .object({
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    words: z.array(word).min(1).max(250),
  })
  .strict()

type Highlight = z.infer<typeof captionHighlightSchema>
type TimedCaption = {
  start: number
  end: number
  text: string
  highlight?: Highlight
}
const epsilon = 1e-8

export function validCaptionHighlight(cue: TimedCaption): boolean {
  const duration = cue.end - cue.start
  let previousEnd = 0
  let previousOffset = 0
  const insidePair = (offset: number) =>
    /[\uDC00-\uDFFF]/u.test(cue.text[offset] ?? '')
  for (const word of cue.highlight?.words ?? []) {
    if (
      word.start < previousEnd - epsilon ||
      word.end <= word.start ||
      word.end > duration + epsilon ||
      word.from < previousOffset ||
      word.to <= word.from ||
      word.to > cue.text.length ||
      insidePair(word.from) ||
      insidePair(word.to) ||
      !cue.text.slice(word.from, word.to).trim()
    )
      return false
    previousEnd = word.end
    previousOffset = word.to
  }
  return true
}

export function clipCaptionHighlight(
  cue: TimedCaption,
  start: number,
  end: number,
): Highlight | undefined {
  if (!cue.highlight) return
  const words = cue.highlight.words.flatMap((word) => {
    const from = Math.max(start, cue.start + word.start)
    const to = Math.min(end, cue.start + word.end)
    return to - from > epsilon
      ? [{ ...word, start: from - start, end: to - start }]
      : []
  })
  if (words.length) return { color: cue.highlight.color, words }
}

export function remapCaptionTiming<T extends TimedCaption>(
  cue: T,
  mapTime: (time: number) => number,
): T {
  const start = mapTime(cue.start)
  const end = mapTime(cue.end)
  const next = { ...cue, start, end }
  if (cue.highlight) {
    const words = cue.highlight.words.flatMap((word) => {
      const from = Math.max(0, mapTime(cue.start + word.start) - start)
      const to = Math.min(end - start, mapTime(cue.start + word.end) - start)
      return to - from > epsilon ? [{ ...word, start: from, end: to }] : []
    })
    if (words.length) next.highlight = { color: cue.highlight.color, words }
    else delete next.highlight
  }
  return next
}

export function captionLineRuns(
  text: string,
  lines: readonly string[],
  range?: { from: number; to: number },
): Array<Array<{ text: string; highlighted: boolean }>> {
  let cursor = 0
  return lines.map((line) => {
    const offset = text.indexOf(line, cursor)
    if (offset < 0 || !line) return [{ text: line, highlighted: false }]
    cursor = offset + line.length
    if (!range || range.to <= offset || range.from >= cursor)
      return [{ text: line, highlighted: false }]
    const from = Math.max(0, range.from - offset)
    const to = Math.min(line.length, range.to - offset)
    return [
      { text: line.slice(0, from), highlighted: false },
      { text: line.slice(from, to), highlighted: true },
      { text: line.slice(to), highlighted: false },
    ].filter((part) => part.text.length > 0)
  })
}
