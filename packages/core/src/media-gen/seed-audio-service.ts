/**
 * Complete 100% Volcengine Ark Seed Audio 1.5 (`doubao-seed-audio-1-5-261128`) client.
 *
 * Supports all 4 mutually-exclusive modes + subtitle artifact return + CNY cost estimation:
 *  1. `text_to_audio`       — SFX, ambient, music, expressive/emotional/laugh speech (¥1.00/min)
 *  2. `reference_to_audio`  — up to 6 `reference_audio` zero-shot clones (`@音频1..6`, ¥1.00/min),
 *                             OR 1 `reference_video` synced foley/scoring (¥6.00/min),
 *                             OR 1 `reference_image` (mutually exclusive with audio/video refs)
 *  3. `dubbing_video`       — 30-language video dubbing (`dubbing_config.target_language`, ¥4.00/min)
 *  4. `separate_audio`      — up to 6 semantic audio stems (`separate_audio` + text prompt, ¥0.35/min/stem)
 */
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { extname, join } from 'node:path'
import { EmperorError } from '../errors'
import type { MediaSuiteConfigService } from './media-suite-config'

export type SeedAudioMode =
  'text_to_audio' | 'reference_to_audio' | 'dubbing_video' | 'separate_audio'

export interface SeedAudioReferenceAudio {
  /** Local file path (2–30s WAV/MP3, <=15MB) OR `speaker://...` URI */
  pathOrUri: string
  /** Optional display label for logging / prompt clarity */
  label?: string
}

export interface SeedAudioRequest {
  mode: SeedAudioMode
  /** Required for text_to_audio, reference_to_audio, separate_audio; forbidden for dubbing_video */
  prompt?: string
  /** Up to 6 reference audio clips for zero-shot multi-speaker cloning (`@音频1..@音频6`) */
  referenceAudios?: SeedAudioReferenceAudio[]
  /** Optional 1 video file path for video-synced foley/scoring (mutually exclusive with referenceImagePath) */
  referenceVideoPath?: string
  /** Optional 1 image file path (mutually exclusive with referenceAudios and referenceVideoPath) */
  referenceImagePath?: string
  /** Required for dubbing_video: local video file path */
  dubbingVideoPath?: string
  /** Required for dubbing_video: target language code (e.g. 'en', 'zh', 'ja', 'ko', 'es', 'fr', ...) */
  targetLanguage?: string
  /** Required for separate_audio: local audio file path */
  separateAudioPath?: string
  /** Expected duration in seconds (for local cost estimation only; max 360s) */
  estimatedDurationSec?: number
  /** Expected stem count for separate_audio (1–6, default 2) */
  estimatedStemCount?: number
  /** Sample rate (default 48000) */
  sampleRate?: 24000 | 48000
  /** Native speech rate adjustment (-50..100, supported on text_to_audio / reference_to_audio) */
  speechRate?: number
  /** Native loudness adjustment (-50..100, supported on text_to_audio / reference_to_audio) */
  loudnessRate?: number
  /** Native pitch adjustment (-50..100, supported on text_to_audio / reference_to_audio) */
  pitchRate?: number
  /** Request official sentence-level SRT & word-level JSONL subtitles from Volcengine Ark */
  includeSubtitles?: boolean
}

export interface SeedAudioCostEstimate {
  mode: SeedAudioMode
  unitPriceCnyPerMin: number
  durationSeconds: number
  stemCount: number
  estimatedCny: number
  /** True when user-visible cost confirmation is required (reference_video, dubbing_video, separate_audio, or >30s) */
  highCost: boolean
  summary: string
}

export interface SeedAudioOutputTrack {
  savedPath: string
  bytes: number
  duration: number
  label?: string
}

export interface SeedAudioOutcome {
  ok: boolean
  mode: SeedAudioMode
  provider: 'volcengine_seed_audio'
  model: string
  tracks: SeedAudioOutputTrack[]
  subtitlesSrt?: string
  subtitlesJsonl?: string
  requestId?: string
  generationId?: string
  costEstimate: SeedAudioCostEstimate
  message: string
}

const ARK_AUDIO_ENDPOINT =
  'https://ark.cn-beijing.volces.com/api/v3/contents/generations'
const MAX_INLINE_MEDIA_BYTES = 50 * 1024 * 1024
const MAX_REFERENCE_AUDIO_BYTES = 15 * 1024 * 1024
const MIN_REFERENCE_AUDIO_SECONDS = 2
const MAX_REFERENCE_AUDIO_SECONDS = 30
const MAX_DOWNLOAD_BYTES = 160 * 1024 * 1024

function probeWavDurationFromBuffer(buf: Buffer): number | null {
  if (
    buf.length < 44 ||
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return null
  }
  let offset = 12
  let byteRate = 0
  let dataBytes = 0
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4)
    const chunkSize = buf.readUInt32LE(offset + 4)
    const bodyStart = offset + 8
    if (chunkId === 'fmt ' && chunkSize >= 16 && bodyStart + 16 <= buf.length) {
      byteRate = buf.readUInt32LE(bodyStart + 8)
    } else if (chunkId === 'data') {
      dataBytes = Math.min(chunkSize, buf.length - bodyStart)
    }
    offset = bodyStart + chunkSize + (chunkSize % 2)
  }
  if (!byteRate || !dataBytes) return null
  return dataBytes / byteRate
}

export const SEED_AUDIO_SUPPORTED_DUBBING_LANGUAGES = [
  'zh',
  'en',
  'ja',
  'ko',
  'es',
  'fr',
  'de',
  'ru',
  'pt',
  'it',
  'ar',
  'hi',
  'th',
  'vi',
  'id',
  'ms',
  'tr',
  'pl',
  'nl',
  'sv',
  'da',
  'no',
  'fi',
  'cs',
  'hu',
  'ro',
  'el',
  'uk',
  'he',
  'yue',
] as const

export function estimateSeedAudioCost(req: {
  mode: SeedAudioMode
  hasReferenceVideo?: boolean
  durationSeconds?: number
  stemCount?: number
}): SeedAudioCostEstimate {
  const durationSeconds = Math.max(1, Math.min(360, req.durationSeconds ?? 5))
  const minutes = durationSeconds / 60
  const stemCount = Math.max(1, Math.min(6, Math.round(req.stemCount ?? 2)))

  if (req.mode === 'dubbing_video') {
    const estimatedCny = Number((minutes * 4.0).toFixed(2))
    return {
      mode: req.mode,
      unitPriceCnyPerMin: 4.0,
      durationSeconds,
      stemCount: 1,
      estimatedCny,
      highCost: true,
      summary: `跨语种视频翻配（${durationSeconds.toFixed(1)}s · ¥4.00/分 · 预估约 ¥${estimatedCny.toFixed(2)}）`,
    }
  }
  if (req.mode === 'separate_audio') {
    const estimatedCny = Number((minutes * 0.35 * stemCount).toFixed(2))
    return {
      mode: req.mode,
      unitPriceCnyPerMin: 0.35,
      durationSeconds,
      stemCount,
      estimatedCny,
      highCost: true,
      summary: `语义音频分轨（${durationSeconds.toFixed(1)}s × ${stemCount} 轨 · ¥0.35/分/轨 · 预估约 ¥${estimatedCny.toFixed(2)}）`,
    }
  }
  if (req.mode === 'reference_to_audio' && req.hasReferenceVideo) {
    const estimatedCny = Number((minutes * 6.0).toFixed(2))
    return {
      mode: req.mode,
      unitPriceCnyPerMin: 6.0,
      durationSeconds,
      stemCount: 1,
      estimatedCny,
      highCost: true,
      summary: `贴画拟音 reference_video（${durationSeconds.toFixed(1)}s · ¥6.00/分 · 预估约 ¥${estimatedCny.toFixed(2)}）`,
    }
  }
  const estimatedCny = Number((minutes * 1.0).toFixed(2))
  const highCost = durationSeconds > 30
  return {
    mode: req.mode,
    unitPriceCnyPerMin: 1.0,
    durationSeconds,
    stemCount: 1,
    estimatedCny,
    highCost,
    summary: `${req.mode === 'reference_to_audio' ? '多参考零样本生音' : '文生音频'}（${durationSeconds.toFixed(1)}s · ¥1.00/分 · 预估约 ¥${estimatedCny.toFixed(2)}）`,
  }
}

export function validateSeedAudioRequest(req: SeedAudioRequest): void {
  const hasPrompt = Boolean(req.prompt?.trim())
  const refAudios = req.referenceAudios ?? []
  const hasRefVideo = Boolean(req.referenceVideoPath?.trim())
  const hasRefImage = Boolean(req.referenceImagePath?.trim())

  if (req.mode === 'text_to_audio') {
    if (!hasPrompt) {
      throw new EmperorError(
        '文生音频模式必须提供描述文本（prompt）。',
        'seed_audio_invalid_input',
      )
    }
    if (refAudios.length || hasRefVideo || hasRefImage) {
      throw new EmperorError(
        '文生音频模式不可同时传入参考素材，请使用 reference_to_audio 模式。',
        'seed_audio_invalid_input',
      )
    }
    return
  }

  if (req.mode === 'reference_to_audio') {
    if (!hasPrompt) {
      throw new EmperorError(
        '多模态参考生音模式必须提供提示词（prompt）。',
        'seed_audio_invalid_input',
      )
    }
    if (!refAudios.length && !hasRefVideo && !hasRefImage) {
      throw new EmperorError(
        '多模态参考生音模式至少需要提供 1 项参考音频、参考视频或参考图片。',
        'seed_audio_invalid_input',
      )
    }
    if (refAudios.length > 6) {
      throw new EmperorError(
        'Seed Audio 1.5 单次最多支持 6 段参考音频（@音频1..@音频6）。',
        'seed_audio_invalid_input',
      )
    }
    if (hasRefImage && (refAudios.length > 0 || hasRefVideo)) {
      throw new EmperorError(
        'Seed Audio 1.5 约束：参考图片不可与参考音频或参考视频同时传入。',
        'seed_audio_invalid_input',
      )
    }
    return
  }

  if (req.mode === 'dubbing_video') {
    if (!req.dubbingVideoPath?.trim()) {
      throw new EmperorError(
        '视频翻配模式必须提供待翻配的视频路径（dubbingVideoPath）。',
        'seed_audio_invalid_input',
      )
    }
    if (!req.targetLanguage?.trim()) {
      throw new EmperorError(
        '视频翻配模式必须指定目标语种（targetLanguage）。',
        'seed_audio_invalid_input',
      )
    }
    if (hasPrompt || refAudios.length || hasRefImage || hasRefVideo) {
      throw new EmperorError(
        'Seed Audio 1.5 约束：视频翻配模式禁止同时传入 prompt、图片或参考音频。',
        'seed_audio_invalid_input',
      )
    }
    return
  }

  if (req.mode === 'separate_audio') {
    if (!req.separateAudioPath?.trim()) {
      throw new EmperorError(
        '音频分轨模式必须提供待分离的音频路径（separateAudioPath）。',
        'seed_audio_invalid_input',
      )
    }
    if (!hasPrompt) {
      throw new EmperorError(
        '音频分轨模式必须提供拆分指令文本（如“分离出人声、背景音乐与环境声”）。',
        'seed_audio_invalid_input',
      )
    }
    if (refAudios.length || hasRefVideo || hasRefImage) {
      throw new EmperorError(
        'Seed Audio 1.5 约束：音频分轨模式禁止混传音色参考、图片或视频。',
        'seed_audio_invalid_input',
      )
    }
  }
}

function encodeLocalMediaDataUri(
  filePath: string,
  fallbackMime: string,
  options?: {
    maxBytes?: number
    validateReferenceAudio?: boolean
  },
): string {
  if (/^(https?:\/\/|speaker:\/\/|data:)/i.test(filePath)) {
    return filePath
  }
  if (!existsSync(filePath)) {
    throw new EmperorError(
      `找不到参考媒体文件：${filePath}`,
      'seed_audio_input_missing',
    )
  }
  const buf = readFileSync(filePath)
  const maxBytes = options?.maxBytes ?? MAX_INLINE_MEDIA_BYTES
  if (!buf.length || buf.length > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024))
    throw new EmperorError(
      `参考媒体文件为空或超过 ${limitMb} MiB 上限。`,
      'seed_audio_input_too_large',
    )
  }
  const ext = extname(filePath).toLowerCase()
  if (options?.validateReferenceAudio && ext === '.wav') {
    const duration = probeWavDurationFromBuffer(buf)
    if (
      duration !== null &&
      (duration < MIN_REFERENCE_AUDIO_SECONDS ||
        duration > MAX_REFERENCE_AUDIO_SECONDS)
    ) {
      throw new EmperorError(
        `Seed Audio 1.5 参考音频时长须在 ${MIN_REFERENCE_AUDIO_SECONDS}–${MAX_REFERENCE_AUDIO_SECONDS} 秒之间（当前 ${duration.toFixed(2)} 秒）。`,
        'seed_audio_invalid_input',
      )
    }
  }
  const mime =
    ext === '.wav'
      ? 'audio/wav'
      : ext === '.mp3'
        ? 'audio/mp3'
        : ext === '.m4a'
          ? 'audio/mp4'
          : ext === '.mp4'
            ? 'video/mp4'
            : ext === '.mov'
              ? 'video/quicktime'
              : ext === '.png'
                ? 'image/png'
                : ext === '.jpg' || ext === '.jpeg'
                  ? 'image/jpeg'
                  : ext === '.webp'
                    ? 'image/webp'
                    : fallbackMime
  return `data:${mime};base64,${buf.toString('base64')}`
}

function waveDurationSeconds(buffer: Buffer): number {
  if (
    buffer.length < 44 ||
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return 0
  }
  const riffSize = buffer.readUInt32LE(4)
  const end =
    riffSize === 0xffffffff || 8 + riffSize > buffer.length
      ? buffer.length
      : 8 + riffSize
  let blockAlign = 0
  let sampleRate = 0
  for (let offset = 12; offset + 8 <= end;) {
    const chunk = buffer.toString('ascii', offset, offset + 4)
    const rawSize = buffer.readUInt32LE(offset + 4)
    const start = offset + 8
    const size =
      rawSize === 0xffffffff || start + rawSize > end ? end - start : rawSize
    if (
      chunk === 'fmt ' &&
      size >= 16 &&
      buffer.readUInt16LE(start + 2) > 0 &&
      buffer.readUInt32LE(start + 4) > 0
    ) {
      blockAlign = buffer.readUInt16LE(start + 12)
      sampleRate = buffer.readUInt32LE(start + 4)
    }
    if (chunk === 'data' && blockAlign > 0 && size >= blockAlign) {
      return size / blockAlign / sampleRate
    }
    offset = start + size + (size % 2)
  }
  return 0
}

function isAllowedArkMediaHost(url: URL): boolean {
  return (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    /(?:^|\.)volces\.com$/i.test(url.hostname)
  )
}

export class SeedAudioService {
  private readonly outputDir: string

  constructor(
    stateRoot: string,
    private readonly suite: MediaSuiteConfigService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.outputDir = join(stateRoot, 'media-gen', 'seed-audio')
  }

  isReady(): boolean {
    return this.suite.isSeedAudioReady()
  }

  buildPayload(req: SeedAudioRequest, model: string): Record<string, unknown> {
    validateSeedAudioRequest(req)
    const content: Array<Record<string, unknown>> = []

    if (req.mode === 'text_to_audio') {
      content.push({ type: 'text', text: req.prompt!.trim() })
    } else if (req.mode === 'reference_to_audio') {
      content.push({ type: 'text', text: req.prompt!.trim() })
      for (const ref of req.referenceAudios ?? []) {
        const uri = encodeLocalMediaDataUri(ref.pathOrUri, 'audio/wav', {
          maxBytes: MAX_REFERENCE_AUDIO_BYTES,
          validateReferenceAudio: true,
        })
        content.push({
          type: 'audio_url',
          role: 'reference_audio',
          audio_url: { url: uri },
        })
      }
      if (req.referenceVideoPath) {
        content.push({
          type: 'video_url',
          role: 'reference_video',
          video_url: {
            url: encodeLocalMediaDataUri(req.referenceVideoPath, 'video/mp4'),
          },
        })
      }
      if (req.referenceImagePath) {
        content.push({
          type: 'image_url',
          role: 'reference_image',
          image_url: {
            url: encodeLocalMediaDataUri(req.referenceImagePath, 'image/png'),
          },
        })
      }
    } else if (req.mode === 'dubbing_video') {
      content.push({
        type: 'video_url',
        role: 'dubbing_video',
        video_url: {
          url: encodeLocalMediaDataUri(req.dubbingVideoPath!, 'video/mp4'),
        },
      })
    } else if (req.mode === 'separate_audio') {
      content.push({ type: 'text', text: req.prompt!.trim() })
      content.push({
        type: 'audio_url',
        role: 'separate_audio',
        audio_url: {
          url: encodeLocalMediaDataUri(req.separateAudioPath!, 'audio/wav'),
        },
      })
    }

    const audioConfig: Record<string, unknown> = {
      sample_rate: req.sampleRate ?? 48000,
    }
    if (req.mode === 'text_to_audio' || req.mode === 'reference_to_audio') {
      if (
        typeof req.speechRate === 'number' &&
        Number.isFinite(req.speechRate)
      ) {
        audioConfig.speech_rate = req.speechRate
      }
      if (
        typeof req.loudnessRate === 'number' &&
        Number.isFinite(req.loudnessRate)
      ) {
        audioConfig.loudness_rate = req.loudnessRate
      }
      if (
        typeof req.pitchRate === 'number' &&
        Number.isFinite(req.pitchRate)
      ) {
        audioConfig.pitch_rate = req.pitchRate
      }
    }

    return {
      model,
      content,
      output_format: 'wav',
      audio_config: audioConfig,
      ...(req.includeSubtitles
        ? { include: ['subtitles.srt', 'subtitles.jsonl'] }
        : {}),
      ...(req.mode === 'dubbing_video'
        ? { dubbing_config: { target_language: req.targetLanguage!.trim() } }
        : {}),
    }
  }

  private async downloadWave(
    rawUrl: unknown,
    signal?: AbortSignal,
  ): Promise<{ buffer: Buffer; duration: number }> {
    if (typeof rawUrl !== 'string' || !URL.canParse(rawUrl)) {
      throw new EmperorError(
        '火山方舟未返回有效的音频下载地址。',
        'seed_audio_invalid_output',
      )
    }
    const url = new URL(rawUrl)
    if (!isAllowedArkMediaHost(url)) {
      throw new EmperorError(
        '火山方舟返回了未受信任的音频下载域名。',
        'seed_audio_untrusted_host',
      )
    }
    const res = await this.fetchImpl(url, {
      redirect: 'error',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(120_000)])
        : AbortSignal.timeout(120_000),
    })
    if (!res.ok) {
      throw new EmperorError(
        `火山方舟音频下载失败（HTTP ${res.status}）。`,
        'seed_audio_download_failed',
      )
    }
    const buffer = Buffer.from(await res.arrayBuffer())
    if (!buffer.length || buffer.length > MAX_DOWNLOAD_BYTES) {
      throw new EmperorError(
        '火山方舟返回的音频大小异常。',
        'seed_audio_invalid_output',
      )
    }
    const duration = waveDurationSeconds(buffer)
    if (!duration) {
      throw new EmperorError(
        '火山方舟返回的文件缺少有效 WAV 音频数据。',
        'seed_audio_invalid_output',
      )
    }
    return { buffer, duration }
  }

  private async fetchOptionalSubtitleText(
    raw: unknown,
    signal?: AbortSignal,
  ): Promise<string | undefined> {
    if (typeof raw !== 'string' || !raw.trim()) return undefined
    const trimmed = raw.trim()
    if (!/^https:\/\//i.test(trimmed)) return trimmed
    if (!URL.canParse(trimmed)) return undefined
    const url = new URL(trimmed)
    if (!isAllowedArkMediaHost(url)) return undefined
    const res = await this.fetchImpl(url, {
      redirect: 'error',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(30_000)])
        : AbortSignal.timeout(30_000),
    }).catch(() => null)
    if (!res?.ok) return undefined
    return (await res.text().catch(() => '')) || undefined
  }

  async generate(
    req: SeedAudioRequest,
    signal?: AbortSignal,
  ): Promise<SeedAudioOutcome> {
    const rawCfg = this.suite.loadRaw()
    const costEstimate = estimateSeedAudioCost({
      mode: req.mode,
      hasReferenceVideo: Boolean(req.referenceVideoPath),
      durationSeconds: req.estimatedDurationSec,
      stemCount: req.estimatedStemCount,
    })

    if (!rawCfg.seedAudio15.enabled) {
      return {
        ok: false,
        mode: req.mode,
        provider: 'volcengine_seed_audio',
        model: rawCfg.seedAudio15.model,
        tracks: [],
        costEstimate,
        message:
          'Seed Audio 1.5 全能音频工作室尚未开启，请前往「设置 › 媒体引擎」开启。',
      }
    }
    const apiKey = this.suite.resolveSeedAudioArkKey(rawCfg)
    if (!apiKey) {
      return {
        ok: false,
        mode: req.mode,
        provider: 'volcengine_seed_audio',
        model: rawCfg.seedAudio15.model,
        tracks: [],
        costEstimate,
        message: '缺少火山方舟 Ark API Key，请前往「设置 › 媒体引擎」填写。',
      }
    }

    let requestId: string | undefined
    try {
      const payload = this.buildPayload(req, rawCfg.seedAudio15.model)
      const res = await this.fetchImpl(ARK_AUDIO_ENDPOINT, {
        method: 'POST',
        redirect: 'error',
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(360_000)])
          : AbortSignal.timeout(360_000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      })
      requestId = res.headers.get('x-request-id') ?? undefined
      const data = (await res.json().catch(() => null)) as Record<
        string,
        unknown
      > | null
      const errObj = data?.error as Record<string, unknown> | undefined
      if (!res.ok || errObj) {
        const code = String(errObj?.code ?? '').slice(0, 120)
        const detail =
          code === 'ModelNotOpen'
            ? '请在火山方舟控制台「开通管理」中开通 Seed Audio 1.5 模型。'
            : String(errObj?.message ?? '请检查模型权限、输入参数与服务状态。')
                .replaceAll(apiKey, '••••')
                .slice(0, 220)
        throw new Error(
          `Seed Audio 1.5 请求失败（HTTP ${res.status}${code ? ` / ${code}` : ''}）。${detail}`,
        )
      }

      const contentObj = data?.content as Record<string, unknown> | undefined
      const audios = Array.isArray(contentObj?.audios)
        ? (contentObj.audios as Array<Record<string, unknown>>)
        : []
      if (!audios.length) {
        throw new Error('火山方舟未返回任何音频产物。')
      }

      mkdirSync(this.outputDir, { recursive: true })
      const tracks: SeedAudioOutputTrack[] = []
      for (const [idx, item] of audios.entries()) {
        const { buffer, duration } = await this.downloadWave(item?.url, signal)
        const outPath = join(
          this.outputDir,
          `seed-audio-${req.mode}-${randomUUID()}-${idx + 1}.wav`,
        )
        const tmp = `${outPath}.part`
        try {
          writeFileSync(tmp, buffer, { mode: 0o600, flag: 'wx' })
          renameSync(tmp, outPath)
        } finally {
          rmSync(tmp, { force: true })
        }
        tracks.push({
          savedPath: outPath,
          bytes: buffer.length,
          duration,
          label:
            typeof item?.label === 'string'
              ? item.label
              : typeof item?.name === 'string'
                ? item.name
                : undefined,
        })
      }

      const rawSubs = contentObj?.subtitles
      let srtRef: unknown
      let jsonlRef: unknown
      if (Array.isArray(rawSubs)) {
        for (const item of rawSubs) {
          if (!item || typeof item !== 'object') continue
          const entry = item as Record<string, unknown>
          const fmt = String(entry.format ?? '').toLowerCase()
          const url = entry.url ?? entry.text
          if (fmt === 'srt' && srtRef === undefined) srtRef = url
          else if (fmt === 'jsonl' && jsonlRef === undefined) jsonlRef = url
        }
      } else if (rawSubs && typeof rawSubs === 'object') {
        const subs = rawSubs as Record<string, unknown>
        srtRef = subs.srt ?? subs.srt_url
        jsonlRef = subs.jsonl ?? subs.jsonl_url
      }
      const subtitlesSrt = await this.fetchOptionalSubtitleText(srtRef, signal)
      const subtitlesJsonl = await this.fetchOptionalSubtitleText(
        jsonlRef,
        signal,
      )

      const model =
        typeof data?.model === 'string' && data.model.trim()
          ? data.model.trim()
          : rawCfg.seedAudio15.model

      return {
        ok: true,
        mode: req.mode,
        provider: 'volcengine_seed_audio',
        model,
        tracks,
        ...(subtitlesSrt ? { subtitlesSrt } : {}),
        ...(subtitlesJsonl ? { subtitlesJsonl } : {}),
        requestId,
        generationId: typeof data?.id === 'string' ? data.id : undefined,
        costEstimate,
        message: `Seed Audio 1.5（${req.mode}）已生成 ${tracks.length} 条 WAV 音轨。`,
      }
    } catch (err) {
      return {
        ok: false,
        mode: req.mode,
        provider: 'volcengine_seed_audio',
        model: rawCfg.seedAudio15.model,
        tracks: [],
        requestId,
        costEstimate,
        message: err instanceof Error ? err.message : String(err),
      }
    }
  }
}
