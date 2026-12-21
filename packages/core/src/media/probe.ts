import { dirname, join } from 'node:path'
import { EmperorError } from '../errors'
import { runMedia } from '../editing/analysis/media-process'
import { findExecutable } from '../editing/analysis/paths'

export interface UnifiedMediaProbe {
  duration: number | null
  width: number | null
  height: number | null
  hasVideo: boolean
  hasAudio: boolean
  fps: number | null
  videoCodec: string | null
  audioCodec: string | null
  /** Set only for explicitly signalled SDR Rec. 709 video. */
  rec709?: true
}

interface ProbeStreamJson {
  codec_type?: string
  codec_name?: string
  color_space?: string
  color_transfer?: string
  color_primaries?: string
  avg_frame_rate?: string
  duration?: string
  width?: number
  height?: number
  tags?: { rotate?: string }
  side_data_list?: Array<{ rotation?: string | number }>
  disposition?: { attached_pic?: number }
}

function parseFrameRate(raw?: string): number | null {
  if (!raw || !raw.includes('/')) {
    const val = Number(raw)
    return Number.isFinite(val) && val > 0 ? val : null
  }
  const [numStr, denStr] = raw.split('/')
  const num = Number(numStr)
  const den = Number(denStr)
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0 || num <= 0)
    return null
  return Math.round((num / den) * 1000) / 1000
}

function streamRotation(stream?: ProbeStreamJson): number {
  if (!stream) return 0
  const fromSide = stream.side_data_list?.find(
    (entry) => entry.rotation !== undefined,
  )?.rotation
  const raw = fromSide ?? stream.tags?.rotate
  const angle = Number(raw)
  return Number.isFinite(angle) ? angle : 0
}

export function parseFfprobeJson(rawJson: string): UnifiedMediaProbe {
  let parsed: { format?: { duration?: string }; streams?: ProbeStreamJson[] }
  try {
    parsed = JSON.parse(rawJson) as {
      format?: { duration?: string }
      streams?: ProbeStreamJson[]
    }
  } catch {
    throw new EmperorError('媒体探测输出解析失败。', 'media_check_failed')
  }
  const rawVideo = parsed.streams?.find(
    (s) => s.codec_type === 'video' && !s.disposition?.attached_pic,
  )
  const audio = parsed.streams?.find((s) => s.codec_type === 'audio')
  const rotation = Math.abs(Math.round(streamRotation(rawVideo))) % 180
  let width = typeof rawVideo?.width === 'number' ? rawVideo.width : null
  let height = typeof rawVideo?.height === 'number' ? rawVideo.height : null
  if (rotation === 90 && width !== null && height !== null) {
    ;[width, height] = [height, width]
  }
  const durations = [
    parsed.format?.duration,
    rawVideo?.duration,
    audio?.duration,
  ]
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
  const duration = durations.length ? Math.max(...durations) : null
  return {
    duration,
    width,
    height,
    hasVideo: Boolean(rawVideo),
    hasAudio: Boolean(audio),
    fps: parseFrameRate(rawVideo?.avg_frame_rate),
    videoCodec: rawVideo?.codec_name ?? null,
    ...(rawVideo?.color_space === 'bt709' &&
    rawVideo.color_transfer === 'bt709' &&
    rawVideo.color_primaries === 'bt709'
      ? { rec709: true as const }
      : {}),
    audioCodec: audio?.codec_name ?? null,
  }
}

/** Unified ffprobe wrapper returning normalized video/audio stream metadata. */
export async function probeMediaFile(
  ffprobeOrFfmpegPath: string,
  filePath: string,
  signal?: AbortSignal,
): Promise<UnifiedMediaProbe> {
  const isProbeBinary = /(?:^|[\\/])ffprobe(?:\.exe)?$/i.test(
    ffprobeOrFfmpegPath,
  )
  const ffprobe = isProbeBinary
    ? ffprobeOrFfmpegPath
    : findExecutable('ffprobe', join(dirname(ffprobeOrFfmpegPath), 'ffprobe'))
  if (!ffprobe)
    throw new EmperorError(
      '没有找到 ffprobe，请安装包含 ffprobe 的 FFmpeg。',
      'ffprobe_missing',
    )
  const output = await runMedia(
    ffprobe,
    [
      '-v',
      'error',
      '-protocol_whitelist',
      'file,pipe',
      '-show_entries',
      'format=duration:stream=codec_type,codec_name,avg_frame_rate,duration,width,height,color_space,color_transfer,color_primaries:stream_tags=rotate:stream_side_data=rotation:stream_disposition=attached_pic',
      '-of',
      'json',
      filePath,
    ],
    { signal, timeoutMs: 60_000 },
  )
  return parseFfprobeJson(output.toString('utf8'))
}
