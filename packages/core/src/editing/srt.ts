import type { SubtitleCue } from './types'

/**
 * Format timeline seconds into standard SubRip timestamp `HH:MM:SS,mmm`.
 * Rounds to the nearest millisecond and carries overflow cleanly across seconds/minutes/hours.
 */
export function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(
    0,
    Math.round((Number.isFinite(seconds) ? seconds : 0) * 1000),
  )
  const hours = Math.floor(totalMs / 3_600_000)
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000)
  const secs = Math.floor((totalMs % 60_000) / 1000)
  const ms = totalMs % 1000
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const pad3 = (n: number) => String(n).padStart(3, '0')
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)},${pad3(ms)}`
}

/**
 * Serialize project subtitle cues into a valid UTF-8 SubRip (.srt) string.
 * Cues are ordered chronologically; empty or zero-duration cues are skipped.
 */
export function serializeSubtitlesToSrt(cues: readonly SubtitleCue[]): string {
  const ordered = [...cues]
    .filter((cue) => cue.end > cue.start && cue.text.trim().length > 0)
    .sort((a, b) => a.start - b.start || a.end - b.end)

  if (!ordered.length) return ''

  const blocks = ordered.map((cue, index) => {
    const start = formatSrtTimestamp(cue.start)
    const end = formatSrtTimestamp(cue.end)
    const text = cue.text.replace(/\r\n?/g, '\n').trim()
    return `${index + 1}\n${start} --> ${end}\n${text}`
  })

  return `${blocks.join('\n\n')}\n`
}
