import { createHash } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { sep } from 'node:path'
import { reviewAssetPath } from './object-registry'
import type { z } from 'zod'
import { type Context, type Edition, type archiveTarget, fail } from './tasks'
import { editionPath } from './server'
import { blob } from '../production/files'
import { extractMedia } from '../production/reviewer'
import {
  reviewWindows,
  decodeForReview,
  wavSlice,
} from '../production/review-windows'
import { runMedia, streamInput, strictDecode } from '../analysis/media-process'
import { findExecutable } from '../analysis/paths'
import type { ReviewBlock, receiptSchema } from './receipts'
type Target = z.infer<typeof archiveTarget>
export async function resolveSubject(
  ctx: Context,
  v: Edition | undefined,
  target: Target | undefined,
  sha256: string,
  lookup?: (t: Target) => Promise<string | undefined>,
) {
  let path: string | undefined
  if (v) path = editionPath(ctx, v)
  else if (
    target?.pilotId &&
    ctx.project.production?.pilots.some(
      (p) => p.id === target.pilotId && p.sha256 === sha256,
    )
  )
    path = blob(ctx.projectPath, sha256, true)
  else if (target?.assetId) {
    return reviewAssetPath(ctx, target.assetId)
  } else if (target?.candidateId || target?.resourceId) {
    const original = await lookup?.(target)
    if (original && (await realpath(original)) === original) return original
  }
  if (
    !path ||
    !path.startsWith(ctx.projectPath + sep) ||
    (await realpath(path)) !== path
  )
    fail('无法定位已自检的原件。', 'review_unavailable')
  return path
}
const hash = (bytes: Buffer[]) => {
  const h = createHash('sha256')
  for (const b of bytes) h.update(b)
  return h.digest('hex')
}
export async function decodeSubject(
  path: string,
  v: Edition | undefined,
  signal: AbortSignal,
  selected?: number,
  boundaries?: number[],
) {
  const ffmpeg = findExecutable('ffmpeg'),
    probe = findExecutable('ffprobe')
  if (!ffmpeg || !probe) fail('未找到媒体解码器。', 'review_unavailable')
  const { streams, format } = JSON.parse(
    (
      await runMedia(
        probe,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,duration,nb_frames:format=duration,format_name',
          '-of',
          'json',
          ...streamInput(path),
        ],
        { signal, timeoutMs: 20000 },
      )
    ).toString(),
  ) as {
    streams: { codec_type: string; duration?: string; nb_frames?: string }[]
    format: { duration?: string; format_name: string }
  }
  const video = streams.find((s) => s.codec_type === 'video')
  const audio = streams.find((s) => s.codec_type === 'audio')
  const blocks: ReviewBlock[] = []
  let pictureSeconds: number[] | undefined
  const duration = v?.duration ?? Number(video?.duration ?? format.duration)
  type Plan = Pick<
    z.infer<typeof receiptSchema>,
    'duration' | 'kinds' | 'windows'
  >
  const plan: Plan = { duration, kinds: [], windows: [] }
  const block = (bytes: Buffer, type: 'image' | 'audio', mimeType: string) =>
    blocks.push({ data: bytes.toString('base64'), type, mimeType })
  if (
    !v &&
    video &&
    !audio &&
    !Number.isFinite(duration) &&
    /^(image2|png_pipe|jpeg_pipe|webp_pipe|bmp_pipe|tiff_pipe)$/.test(
      format.format_name,
    )
  ) {
    const png = await runMedia(
      ffmpeg,
      [
        ...strictDecode,
        ...streamInput(path),
        '-frames:v',
        '1',
        '-c:v',
        'png',
        '-f',
        'image2pipe',
        'pipe:1',
      ],
      { signal, timeoutMs: 20000, maxOutputBytes: 4 * 1024 * 1024 },
    )
    if (!png.length) fail('视图解码失败。')
    plan.duration = 1
    plan.kinds = ['image']
    plan.windows.push({
      start: 0,
      end: 1,
      tracks: [{ kind: 'image', first: 0, count: 1, sha256: hash([png]) }],
    })
    if (selected === 0) block(png, 'image', 'image/png')
    return { plan, blocks }
  }
  if (
    !(duration > 0) ||
    !Number.isFinite(duration) ||
    (!audio && !video) ||
    (v && (!video || (!audio && v.hasAudio !== false)))
  )
    fail('缺少必需画面、音轨或时长。', 'review_unavailable')
  const kinds: ('audio' | 'video')[] = []
  if (video) kinds.push('video')
  if (audio) kinds.push('audio')
  plan.kinds = kinds
  const media = await extractMedia(
    kinds,
    path,
    ffmpeg,
    0,
    duration,
    signal,
    true,
  )
  if (media.length !== kinds.length)
    fail('解码未覆盖全部轨道。', 'review_unavailable')
  const sound = media.find((m) => m.kind === 'audio')
  if (video) {
    await decodeForReview(
      ffmpeg,
      media,
      duration,
      signal,
      async (pts, read) => {
        for (const [i, w] of reviewWindows(
          pts,
          duration,
          sound?.units,
          boundaries,
        ).entries()) {
          const { first, count, start, end } = w.video
          const frames = await read(w.video)
          const tracks: Plan['windows'][number]['tracks'] = [
            { kind: 'video', first, count, sha256: hash(frames) },
          ]
          if (i === selected) {
            pictureSeconds = pts.slice(first, first + count).map((x) => x / 1e6)
            for (const frame of frames) block(frame, 'image', 'image/jpeg')
          }
          if (sound && w.audio) {
            const wave = wavSlice(sound.data, sound.units!, w.audio)
            tracks.push({
              kind: 'audio',
              first: w.audio.first,
              count: w.audio.count,
              sha256: hash([wave]),
            })
            if (i === selected) block(wave, 'audio', 'audio/wav')
          }
          plan.windows.push({ start, end, tracks })
        }
      },
    )
  } else if (sound?.units) {
    plan.duration = sound.units / 16000
    for (let first = 0; first < sound.units; first += 48000) {
      const count = Math.min(48000, sound.units - first),
        start = first / 16000,
        end = (first + count) / 16000
      const wave = wavSlice(sound.data, sound.units, {
        first,
        count,
        start,
        end,
      })
      if (plan.windows.length === selected) block(wave, 'audio', 'audio/wav')
      plan.windows.push({
        start,
        end,
        tracks: [{ kind: 'audio', first, count, sha256: hash([wave]) }],
      })
    }
  }
  return { plan, blocks, pictureSeconds }
}
