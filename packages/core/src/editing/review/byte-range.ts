export interface ByteRange {
  start: number
  end: number
}

/**
 * The first range of a `Range: bytes=…` header for a file of `size` bytes:
 * null when there is none to honour (no header, another unit, malformed:
 * the whole file), 'unsatisfiable' when it starts past the end. Chromium
 * never asks for several ranges; only the first one is served.
 *
 * Open-ended ranges (`bytes=start-`) MUST resolve to `size - 1` rather than
 * being truncated to a fixed chunk: on Electron's custom `app://` protocol,
 * Chromium's media loader treats a truncated `206` open-ended `Content-Length`
 * as resource EOF and abruptly jumps `<video>` to `ended` once playback
 * crosses that byte offset. Pull-driven `ReadableStream` backpressure already
 * keeps disk reads bounded to a few megabytes on multi-GB videos.
 */
export function parseByteRange(
  header: string | null,
  size: number,
): ByteRange | 'unsatisfiable' | null {
  const match = /^bytes=\s*(\d*)\s*-\s*(\d*)\s*(?:,|$)/.exec(header ?? '')
  if (!match || (!match[1] && !match[2])) return null
  if (!match[1]) {
    const suffix = Number(match[2])
    if (suffix === 0 || size === 0) return 'unsatisfiable'
    return { start: Math.max(0, size - suffix), end: size - 1 }
  }
  const start = Number(match[1])
  const end = match[2] ? Number(match[2]) : Infinity
  if (end < start) return null
  if (start >= size) return 'unsatisfiable'
  return { start, end: Math.min(end, size - 1) }
}
