import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'
import { findExecutable } from '../analysis/paths'
import { reviewSheets } from './review-sheets'

const ffmpeg = findExecutable('ffmpeg')
it.runIf(ffmpeg)(
  'packs sequential frames without dropping, duplicating or padding a partial row',
  async () => {
    const run = (args: string[], input?: Buffer) =>
      execFileSync(ffmpeg!, ['-v', 'error', ...args], { input })
    const video = run([
      '-f',
      'lavfi',
      '-i',
      'testsrc2=size=128x80:rate=30',
      '-frames:v',
      '32',
      '-f',
      'mjpeg',
      'pipe:1',
    ])
    const frames: Buffer[] = []
    for (let start = 0; start < video.length;) {
      const end = video.indexOf(Buffer.from([255, 217]), start) + 2
      if (end <= start) throw Error('bad jpeg')
      frames.push(video.subarray(start, end))
      start = end
    }
    expect(frames).toHaveLength(32)
    const result = await reviewSheets(
      frames,
      ffmpeg!,
      new AbortController().signal,
    )
    expect(result).toHaveLength(4)
    expect(result[2]).toBe(frames[30])
    expect(result[3]).toBe(frames[31])
    const images = run(
      [
        '-f',
        'image2pipe',
        '-c:v',
        'png',
        '-i',
        'pipe:0',
        '-vf',
        'untile=5x3',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      ],
      Buffer.concat(result.slice(0, 2)),
    )
    const original = run(
      [
        '-f',
        'mjpeg',
        '-i',
        'pipe:0',
        '-frames:v',
        '30',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      ],
      video,
    )
    expect(images.equals(original)).toBe(true)
    const cancel = AbortSignal.abort()
    await expect(reviewSheets(frames, ffmpeg!, cancel)).rejects.toThrow()
  },
)
