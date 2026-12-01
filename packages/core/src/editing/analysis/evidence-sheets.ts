import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { imageDimensions } from '../../attachments/image-dimensions'
import { EmperorError } from '../../errors'
import { createEditingStaging } from '../staging'
import {
  checkMediaCancelled,
  runMedia,
  streamInput,
  strictDecode,
} from './media-process'
export interface FrameResult {
  time: number
  bytes: Buffer
}

const columns = 2
const rows = 3
export const framesPerEvidenceSheet = columns * rows
export const maxEvidenceFrames = 2 * framesPerEvidenceSheet

function timecode(seconds: number): string {
  const ms = Math.round(seconds * 1000)
  const part = (n: number) => String(n).padStart(2, '0')
  return (
    [
      part(Math.floor(ms / 3_600_000)),
      part(Math.floor(ms / 60_000) % 60),
      part(Math.floor(ms / 1000) % 60),
    ].join(':') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}

export async function buildEvidenceSheets(
  frames: readonly FrameResult[],
  ffmpegPath: string,
  signal?: AbortSignal,
) {
  checkMediaCancelled(signal)
  const size = frames[0] && imageDimensions(frames[0].bytes)
  if (!size) throw new EmperorError('无法读取取证画面的尺寸。', 'frames_failed')
  const scale = 768 / Math.max(size.width, size.height)
  const width = Math.max(192, 2 * Math.round((size.width * scale) / 2))
  const pictureHeight = Math.max(2, 2 * Math.round((size.height * scale) / 2))
  const height = pictureHeight + 36
  const sheets = []
  const staging = await createEditingStaging(tmpdir())
  try {
    for (
      let first = 0;
      first < frames.length;
      first += framesPerEvidenceSheet
    ) {
      const page = frames.slice(first, first + framesPerEvidenceSheet)
      const inputs: string[] = []
      const cells: string[] = []
      for (const [i, frame] of page.entries()) {
        checkMediaCancelled(signal)
        const file = join(staging.path, `cell-${i}.jpg`)
        await writeFile(file, frame.bytes, { mode: 0o600, signal })
        inputs.push(...streamInput(file))
        const stamp = timecode(frame.time).replaceAll(':', '\\:')
        cells.push(
          `[${i}:v]scale=${width}:${pictureHeight}:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,` +
            `pad=${width}:${height}:(ow-iw)/2:36+(${pictureHeight}-ih)/2,` +
            `drawtext=text='${stamp}':fontcolor=white:fontsize=22:x=8:y=5[cell${i}]`,
        )
      }
      const layout = page
        .map(
          (_, i) =>
            `${(i % columns) * width}_${Math.floor(i / columns) * height}`,
        )
        .join('|')
      const stack =
        page.length === 1
          ? '[cell0]'
          : page.map((_, i) => `[cell${i}]`).join('') +
            `xstack=inputs=${page.length}:layout=${layout}:fill=black,`
      cells.push(`${stack}pad=${columns * width}:${rows * height}:0:0[out]`)
      const bytes = await runMedia(
        ffmpegPath,
        [
          ...strictDecode,
          '-v',
          'error',
          ...inputs,
          '-filter_complex_threads',
          '1',
          '-filter_complex',
          cells.join(';'),
          '-map',
          '[out]',
          '-frames:v',
          '1',
          '-q:v',
          '3',
          '-c:v',
          'mjpeg',
          '-f',
          'image2pipe',
          'pipe:1',
        ],
        { signal, timeoutMs: 60_000 },
      )
      if (!imageDimensions(bytes))
        throw new EmperorError('无法生成取证拼图。', 'frames_failed')
      sheets.push({
        bytes,
        time: page[0]!.time,
        times: page.map((frame) => frame.time),
        rows,
        columns,
      })
    }
    return sheets
  } finally {
    await staging.close()
  }
}
