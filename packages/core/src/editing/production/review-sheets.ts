import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runMedia } from '../analysis/media-process'

// Pack complete rows only. Never crop, subsample, or fill a partial sheet
// with black frames that a reviewer might interpret as a cut.
export async function reviewSheets(
  frames: Buffer[],
  ffmpeg: string,
  signal: AbortSignal,
) {
  const count = Math.floor(frames.length / 15)
  if (!count) return frames
  const dir = await mkdtemp(join(tmpdir(), 'cutroom-sheets-'))
  try {
    await writeFile(
      join(dir, 'window.mjpg'),
      Buffer.concat(frames.slice(0, count * 15)),
      { signal, mode: 0o600 },
    )
    let decoded = 0
    await runMedia(
      ffmpeg,
      [
        '-v',
        'info',
        '-nostats',
        '-xerror',
        '-f',
        'mjpeg',
        '-i',
        'window.mjpg',
        '-vf',
        'showinfo=checksum=0,tile=5x3',
        '-fps_mode',
        'passthrough',
        '-threads',
        '1',
        '%03d.png',
      ],
      {
        cwd: dir,
        signal,
        timeoutMs: 30000,
        onDiagnosticLine(line) {
          if (/Parsed_showinfo.*\bn:\s*\d+\s+pts:/.test(line)) decoded++
        },
      },
    )
    if (decoded !== count * 15) throw Error('Incomplete frame sheet')
    const sheets = await Promise.all(
      Array.from({ length: count }, (_, i) =>
        readFile(join(dir, String(i + 1).padStart(3, '0') + '.png'), {
          signal,
        }),
      ),
    )
    return [...sheets, ...frames.slice(count * 15)]
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
