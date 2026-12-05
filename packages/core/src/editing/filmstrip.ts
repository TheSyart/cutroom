import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { lstat, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { previewSourceIdentity } from './preview-media'

const execFileAsync = promisify(execFile)

export interface SceneFilmstripResult {
  file: string
  frameCount: number
  frameWidth: number
  frameHeight: number
  sourceIn: number
  sourceOut: number
}

const FRAME_WIDTH = 240
const FRAME_HEIGHT = 135
const inFlight = new Map<string, Promise<SceneFilmstripResult>>()

async function fileExists(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isFile()
  } catch {
    return false
  }
}

/**
 * Generate (or return cached) a single horizontal 1fps-style JPEG contact sheet (`tile=Nx1`)
 * for a video source range so the Film Structure Tree can hover-scrub at 60fps with zero live decoders.
 */
export async function prepareSceneFilmstrip(input: {
  sourceFile: string
  cacheDir: string
  ffmpegPath: string
  sourceIn: number
  sourceOut: number
  maxFrames?: number
  beginWrite?: (file: string) => () => void
  signal?: AbortSignal
}): Promise<SceneFilmstripResult> {
  const safeIn = Math.max(
    0,
    Number.isFinite(input.sourceIn) ? input.sourceIn : 0,
  )
  const safeOut = Math.max(
    safeIn + 0.2,
    Number.isFinite(input.sourceOut) ? input.sourceOut : safeIn + 1,
  )
  const span = safeOut - safeIn
  const maxFrames = Math.max(2, Math.min(12, Math.floor(input.maxFrames ?? 8)))
  const frameCount = Math.max(
    2,
    Math.min(maxFrames, Math.max(4, Math.round(span))),
  )
  const identity = await previewSourceIdentity(input.sourceFile)
  const key = createHash('sha256')
    .update(
      JSON.stringify([
        'filmstrip-v1',
        identity,
        Math.round(safeIn * 20),
        Math.round(safeOut * 20),
        frameCount,
        FRAME_WIDTH,
        FRAME_HEIGHT,
      ]),
    )
    .digest('hex')
  const outputPath = join(input.cacheDir, `${key}.jpg`)

  if (await fileExists(outputPath)) {
    return {
      file: outputPath,
      frameCount,
      frameWidth: FRAME_WIDTH,
      frameHeight: FRAME_HEIGHT,
      sourceIn: safeIn,
      sourceOut: safeOut,
    }
  }

  const existing = inFlight.get(outputPath)
  if (existing) return existing

  const run = (async (): Promise<SceneFilmstripResult> => {
    const release = input.beginWrite?.(outputPath)
    const tmpPath = `${outputPath}.tmp-${process.pid}-${Date.now()}.jpg`
    try {
      const fps = Math.max(0.05, frameCount / Math.max(0.25, span))
      const filter = [
        `fps=${fps.toFixed(4)}`,
        `scale=${FRAME_WIDTH}:${FRAME_HEIGHT}:force_original_aspect_ratio=increase`,
        `crop=${FRAME_WIDTH}:${FRAME_HEIGHT}`,
        `tile=${frameCount}x1`,
      ].join(',')

      await execFileAsync(
        input.ffmpegPath,
        [
          '-nostdin',
          '-v',
          'error',
          '-y',
          '-ss',
          safeIn.toFixed(3),
          '-t',
          span.toFixed(3),
          '-i',
          input.sourceFile,
          '-frames:v',
          '1',
          '-vf',
          filter,
          '-q:v',
          '5',
          tmpPath,
        ],
        {
          signal: input.signal,
          maxBuffer: 4 * 1024 * 1024,
        },
      )

      // Some very short clips may output fewer frames than expected; verify output exists
      if (!(await fileExists(tmpPath))) {
        throw new Error('FFmpeg 未能生成场景划帧缩略图。')
      }
      await rename(tmpPath, outputPath)
      return {
        file: outputPath,
        frameCount,
        frameWidth: FRAME_WIDTH,
        frameHeight: FRAME_HEIGHT,
        sourceIn: safeIn,
        sourceOut: safeOut,
      }
    } catch (err) {
      await unlink(tmpPath).catch(() => undefined)
      throw err
    } finally {
      release?.()
      inFlight.delete(outputPath)
    }
  })()

  inFlight.set(outputPath, run)
  return run
}
