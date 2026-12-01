import { resolveCanvasSize } from './canvas-size'
import type { VideoProject } from './types'

export type ExportResolutionPreset = 'canvas' | '720p' | '1080p' | '2k' | '4k'
export type ExportContainerFormat = 'mp4' | 'mov'
export type ExportAudioFormat = 'mp3' | 'wav' | 'm4a'
export type ExportQualityPreset = 'standard' | 'recommended' | 'high'
export type ExportFps = 24 | 25 | 30 | 50 | 60
export const BRAND_OUTRO_SECONDS = 2

export function finalVideoDuration(bodySeconds: number, fps: number, brandOutro: boolean): number {
  if (!brandOutro || bodySeconds <= 0) return Math.max(0, bodySeconds)
  // Land the cut on the first frame boundary after the last body sample.
  const bodyFrames = Math.ceil(Number((bodySeconds * fps).toFixed(6)))
  return bodyFrames / fps + BRAND_OUTRO_SECONDS
}

function even(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2)
}

/** Resolve pixel dimensions for an export resolution preset while preserving canvas aspect ratio. */
export function resolveExportDimensions(
  canvas: VideoProject['canvas'],
  preset: ExportResolutionPreset = 'canvas',
): { width: number; height: number } {
  const base = resolveCanvasSize(canvas)
  if (preset === 'canvas') {
    return { width: even(base.width), height: even(base.height) }
  }
  const shortEdge = { '720p': 720, '1080p': 1080, '2k': 1440, '4k': 2160 }[
    preset
  ]
  if (base.width >= base.height) {
    return {
      width: even((shortEdge * base.width) / base.height),
      height: shortEdge,
    }
  }
  return {
    width: shortEdge,
    height: even((shortEdge * base.height) / base.width),
  }
}

/** Resolve target video bitrate (bps) from output dimensions, frame rate, codec, and quality preset. */
export function resolveVideoBitrateBps(
  width: number,
  height: number,
  fps: number,
  codec: 'h264' | 'hevc',
  quality: ExportQualityPreset,
): number {
  const pixelRatio = (width * height) / (1920 * 1080)
  const fpsFactor = fps >= 50 ? 1.38 : fps <= 25 ? 0.9 : 1.0
  const codecFactor = codec === 'hevc' ? 0.72 : 1.0
  const qualityFactor =
    quality === 'high' ? 1.5 : quality === 'standard' ? 0.65 : 1.0
  return Math.max(
    1_500_000,
    Math.round(10_000_000 * pixelRatio * fpsFactor * codecFactor * qualityFactor),
  )
}

/** Estimate exported video and audio file size in bytes for pre-flight UI feedback. */
export function estimateExportSizeBytes(
  durationSeconds: number,
  opts: {
    exportVideo?: boolean
    brandOutro?: boolean
    width: number
    height: number
    fps: number
    codec: 'h264' | 'hevc'
    quality: ExportQualityPreset
    exportAudio?: boolean
    audioFormat?: ExportAudioFormat
  },
): { videoBytes: number; audioBytes: number; totalBytes: number } {
  const dur = Math.max(0, durationSeconds)
  const videoDuration = finalVideoDuration(dur, opts.fps, opts.brandOutro !== false)
  const videoBytes =
    opts.exportVideo !== false
      ? Math.round(
          ((resolveVideoBitrateBps(
            opts.width,
            opts.height,
            opts.fps,
            opts.codec,
            opts.quality,
          ) +
            192_000) /
            8) *
            videoDuration,
        )
      : 0
  const audioBps =
    opts.audioFormat === 'wav'
      ? 1_536_000
      : opts.audioFormat === 'mp3'
        ? 320_000
        : 192_000
  const audioBytes = opts.exportAudio ? Math.round((audioBps / 8) * dur) : 0
  return { videoBytes, audioBytes, totalBytes: videoBytes + audioBytes }
}
