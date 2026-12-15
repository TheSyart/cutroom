import { frameClock } from '../analysis/frame-clock'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findExecutable } from '../analysis/paths'
import type { IndependentMediaRoute } from './review-transport'
import { runMedia, strictDecode, streamInput } from '../analysis/media-process'

type Media = Parameters<IndependentMediaRoute['send']>[0]['media'][number]
export type Portion = {
  start: number
  end: number
  first: number
  count: number
}
export function reviewWindows(
  pts: number[],
  seconds: number,
  samples?: number,
  boundaries: number[] = [],
) {
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !pts.length ||
    pts.some(
      (p, i) =>
        !Number.isSafeInteger(p) ||
        p >= seconds * 1e6 ||
        (i === 0 ? p !== 0 : p <= pts[i - 1]!),
    )
  )
    throw Error('Invalid presentation times')
  if (
    samples !== undefined &&
    (!Number.isSafeInteger(samples) ||
      Math.abs(samples / 16000 - seconds) > 0.001)
  )
    throw Error('Audio length mismatch')
  const windows: { video: Portion; audio?: Portion }[] = []
  let first = 0
  while (first < pts.length) {
    let next = first + 1
    while (
      next < pts.length &&
      !boundaries.some(
        (t) => pts[next - 1]! < t * 1e6 && pts[next]! >= t * 1e6,
      ) &&
      next - first < 75 &&
      pts[next]! - pts[first]! < 3000000
    )
      next++
    const start = pts[first]! / 1e6,
      end = next === pts.length ? seconds : pts[next]! / 1e6
    const a = Math.round(start * 16000),
      b = next === pts.length ? samples : Math.round(end * 16000)
    if (samples !== undefined && (!b || b <= a))
      throw Error('Empty audio interval')
    windows.push({
      video: { start, end, first, count: next - first },
      audio:
        samples === undefined
          ? undefined
          : {
              start: a / 16000,
              end: next === pts.length ? seconds : b! / 16000,
              first: a,
              count: b! - a,
            },
    })
    first = next
  }
  return windows
}

// Only accept the mono s16le WAV constructed by our review exporter.
export function wavSlice(wav: Buffer, samples: number, p: Portion) {
  const offset = wav.length - 2 * samples
  if (
    offset < 44 ||
    wav.toString('ascii', offset - 8, offset - 4) !== 'data' ||
    wav.readUInt32LE(offset - 4) !== samples * 2 ||
    p.first < 0 ||
    p.count < 1 ||
    p.first + p.count > samples
  )
    throw Error('Invalid WAV portion')
  const chunk = Buffer.concat([
    wav.subarray(0, offset),
    wav.subarray(offset + p.first * 2, offset + (p.first + p.count) * 2),
  ])
  chunk.writeUInt32LE(chunk.length - 8, 4)
  chunk.writeUInt32LE(p.count * 2, offset - 4)
  return chunk
}

export async function decodeForReview<T>(
  ffmpeg: string,
  media: Media[],
  seconds: number,
  signal: AbortSignal,
  visit: (pts: number[], read: (p: Portion) => Promise<Buffer[]>) => Promise<T>,
) {
  const video = media.find((m) => m.kind === 'video')
  if (
    !video ||
    !video.units ||
    media.some(
      (m) =>
        !m.units ||
        createHash('sha256').update(m.data).digest('hex') !== m.sha256,
    )
  )
    throw Error('Bad review input')
  const dir = await mkdtemp(join(tmpdir(), 'cutroom-decode-'))
  try {
    const file = join(dir, 'input.mp4')
    await writeFile(file, video.data, { mode: 0o600 })
    const pts: number[] = []
    let finalUs = 0
    await runMedia(
      ffmpeg,
      [
        ...strictDecode,
        '-v',
        'info',
        '-nostats',
        ...streamInput(file),
        '-map',
        '0:V:0',
        '-an',
        '-vf',
        'scale=384:384:force_original_aspect_ratio=decrease:force_divisible_by=2,settb=AVTB,showinfo=checksum=0',
        '-fps_mode',
        'passthrough',
        '-q:v',
        '2',
        join(dir, '%06d.jpg'),
      ],
      {
        signal,
        timeoutMs: 90000,
        onDiagnosticLine(line) {
          const stamp = frameClock(line)
          if (!stamp) return
          if (stamp.index !== pts.length) throw Error('Missing video frame')
          pts.push(stamp.ptsUs)
          finalUs = stamp.durationUs > 0 ? stamp.ptsUs + stamp.durationUs : 0
        },
      },
    )
    // Some fragmented MP4s with a microsecond clock carry the final
    // duration only in the track. Never guess it from nominal frame rate.
    if (!finalUs) {
      const probe = findExecutable('ffprobe')
      if (!probe) throw Error('Cannot verify the last video sample')
      const data = await runMedia(
        probe,
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=duration',
          '-of',
          'csv=p=0',
          ...streamInput(file),
        ],
        { signal, timeoutMs: 15000, maxOutputBytes: 1024 },
      )
      finalUs = Number(data.toString().trim()) * 1e6
    }
    if (
      !Number.isFinite(finalUs) ||
      pts.length !== video.units ||
      Math.abs(finalUs - seconds * 1e6) > 1000 ||
      video.picturePtsUs?.some((p, i) => p !== pts[i]) ||
      (await readdir(dir)).length !== 1 + pts.length
    )
      throw Error('Incomplete decoded video')
    return await visit(pts, async (p) =>
      Promise.all(
        Array.from({ length: p.count }, (_, i) =>
          readFile(
            join(dir, String(i + p.first + 1).padStart(6, '0') + '.jpg'),
            { signal },
          ),
        ),
      ),
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
