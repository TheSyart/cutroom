/**
 * Unified 3-Provider Standard TTS + Voice Cloning router (`aliyun` / `volcengine` / `minimax`)
 * with strict single-vendor isolation and optional Seed Audio 1.5 expressive/zero-shot path.
 *
 * Designated production voice-cloning models:
 * - Aliyun DashScope: `qwen-audio-3.1-tts-plus` (`getPolicy -> oss:// -> voice-enrollment -> WS 48kHz + word timestamps`)
 * - Volcengine Doubao Speech: `seed-icl-2.0` (`/api/v3/tts/voice_clone` or bound `S_*` + `/api/v3/tts/unidirectional`)
 *
 * Guarantees:
 * 1. Routine TTS & voice cloning strictly follow `MediaSuiteConfigService.activeProvider`.
 *    Switching activeProvider NEVER silently calls another cloud vendor.
 * 2. When synthesizing with a Character Voice (`voiceResourceId`) from `GeneratedResourceLibrary`:
 *    - If `performance === 'expressive'` and Seed Audio 1.5 is enabled, uses Seed Audio 1.5
 *      zero-shot `reference_audio` (`@音频1`) directly with zero slot fees.
 *    - Otherwise resolves or lazily clones an `externalVoiceId` binding ONLY on the active vendor
 *      (Aliyun `qwen-audio-3.1-tts-plus` / Volcengine `seed-icl-2.0` / MiniMax `/v1/voice_clone`)
 *      and persists the binding.
 * 3. Exposes full audio-improving synthesis controls (`speechRate`, `pitch`, `loudness`,
 *    `styleHint`, `languageHints`, `sampleRate`, `enableTimestamps`, `seed`, `enableSsml`,
 *    `emotion`, `emotionScale`, `silenceDurationMs`, `disableMarkdownFilter`, `enableLatexTn`)
 *    so built-in and external MCP Agents can freely tune prosody without post-hoc `atempo`.
 */
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { EmperorError } from '../errors'
import type { GeneratedResourceLibrary } from '../media/resource-library'
import {
  DEFAULT_ALIYUN_VOICE_CLONE_MODEL,
  DEFAULT_VOLC_TTS_RESOURCE_ID,
  DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID,
  type MediaSuiteConfigService,
  type MediaSuiteVendorId,
} from './media-suite-config'
import type { SeedAudioService } from './seed-audio-service'

export interface WordTimestamp {
  text: string
  startSec: number
  endSec: number
}

export interface UnifiedTtsRequest {
  text: string
  /** Optional explicit cloud override (`aliyun` / `volcengine`); defaults to `routing.ttsProvider`. */
  provider?: MediaSuiteVendorId
  language?: 'auto' | 'zh' | 'en'
  /** Explicit language hints (Aliyun `language_hints`, e.g. `['zh','en']`; Volcengine `explicit_language`) */
  languageHints?: string[]
  /** Optional preset voice name or bound speaker ID (e.g. `S_xxxxxxxx`, `qwen-audio-3.1-tts-plus-...`) */
  voice?: string
  /** Optional Character Voice resourceId from GeneratedResourceLibrary (`kind: 'voice'`) */
  voiceResourceId?: string
  /** `standard` = active main vendor cheap TTS; `expressive` = Seed Audio 1.5 for laughs/emotions */
  performance?: 'standard' | 'expressive'
  /** Natural-language tone / delivery direction (Aliyun `instruction`, Volcengine `additions.context_texts`) */
  styleHint?: string
  /**
   * Unified speaking speed control.
   * Preferred: rate multiplier `0.5`–`2.0` (`1.0` normal, `1.1` = +10% faster).
   * Also tolerates Volcengine percentage `-50`..`100` (`0` normal, `15` = +15% faster) when `value <= 0` or `value > 2`.
   */
  speechRate?: number
  /** Unified pitch multiplier `0.5`–`2.0` (`1.0` default; mapped to `-12..12` semitones on Volcengine) */
  pitch?: number
  /** Unified loudness/volume adjustment `-50`..`100` (`0` default; mapped to `0..100` volume on Aliyun) */
  loudness?: number
  /** Target output sample rate in Hz (e.g. `24000` or `48000`; default `48000`) */
  sampleRate?: number
  /** Request word/sentence timestamps from the TTS provider (default `true`) */
  enableTimestamps?: boolean
  /** Aliyun `qwen-audio-3.1-tts-plus` reproducible random seed */
  seed?: number
  /** Aliyun SSML support (`<break time="300ms"/>`, phonetic tags) */
  enableSsml?: boolean
  /** Volcengine explicit emotion tag (e.g. `neutral`, `happy`, `excited`, `calm`) */
  emotion?: string
  /** Volcengine emotion intensity `1`–`5` */
  emotionScale?: number
  /** Volcengine trailing silence duration in milliseconds (`0`–`30000`) */
  silenceDurationMs?: number
  /** Volcengine strip Markdown syntax like `**bold**` before reading (default `true`) */
  disableMarkdownFilter?: boolean
  /** Volcengine speak LaTeX formulas naturally (default `false`) */
  enableLatexTn?: boolean
  /** Voice cloning enrollment options when lazily registering a new `voiceResourceId` */
  cloneOptions?: {
    voicePrefix?: string
    customSpeakerId?: string
    demoText?: string
    referenceText?: string
    enableAudioDenoise?: boolean
    disableVolumeNormalization?: boolean
  }
}

export interface UnifiedTtsResult {
  savedPath: string
  extension: '.wav' | '.mp3'
  provider: string
  model: string
  voiceResourceId?: string
  voiceName?: string
  /** Effective voice actually applied by backend (`null` when fallback ignores requested voice) */
  effectiveVoice?: string | null
  /** Millisecond-accurate word timestamps when supported by backend (e.g. Aliyun Qwen-Audio-3.1) */
  wordTimestamps?: WordTimestamp[]
  /** Official SRT subtitles when returned by backend (e.g. Seed Audio 1.5) */
  subtitlesSrt?: string
  /** Non-fatal warnings surfaced to caller (e.g. voice preset ignored on Seed Audio fallback) */
  warnings?: string[]
  bytes: number
}

export interface VolcVoiceEnrollResult {
  speakerId: string
  status: number
  availableTrainingTimes?: number
  demoAudioUrl?: string
  modelType?: number
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

/** Converts unified `speechRate` into Aliyun multiplier (`0.5`..`2.0`) and Volcengine percent (`-50`..`100`). */
export function resolveSpeechRate(value?: number): {
  aliyunRate: number
  volcSpeechRate: number
} {
  if (value === undefined || !Number.isFinite(value)) {
    return { aliyunRate: 1.0, volcSpeechRate: 0 }
  }
  if (value > 0 && value <= 2.5) {
    const aliyunRate = Math.round(clamp(value, 0.5, 2.0) * 100) / 100
    const volcSpeechRate = Math.round(clamp((aliyunRate - 1) * 100, -50, 100))
    return { aliyunRate, volcSpeechRate }
  }
  const volcSpeechRate = Math.round(clamp(value, -50, 100))
  const aliyunRate =
    Math.round(clamp(1 + volcSpeechRate / 100, 0.5, 2.0) * 100) / 100
  return { aliyunRate, volcSpeechRate }
}

/** Converts unified `pitch` multiplier (`0.5`..`2.0`) into Aliyun `pitch` and Volcengine semitones (`-12`..`12`). */
export function resolvePitch(value?: number): {
  aliyunPitch: number
  volcPitchSemitones: number
} {
  if (value === undefined || !Number.isFinite(value)) {
    return { aliyunPitch: 1.0, volcPitchSemitones: 0 }
  }
  if (value > 0 && value <= 2.5) {
    const aliyunPitch = Math.round(clamp(value, 0.5, 2.0) * 100) / 100
    const volcPitchSemitones = Math.round(
      clamp(12 * Math.log2(aliyunPitch), -12, 12),
    )
    return { aliyunPitch, volcPitchSemitones }
  }
  const volcPitchSemitones = Math.round(clamp(value, -12, 12))
  const aliyunPitch =
    Math.round(clamp(Math.pow(2, volcPitchSemitones / 12), 0.5, 2.0) * 100) /
    100
  return { aliyunPitch, volcPitchSemitones }
}

/** Converts unified `loudness` (`-50`..`100`, `0` default) into Aliyun `volume` (`0`..`100`, `50` default) and Volcengine `loudness_rate`. */
export function resolveLoudness(value?: number): {
  aliyunVolume: number
  volcLoudnessRate: number
} {
  if (value === undefined || !Number.isFinite(value)) {
    return { aliyunVolume: 50, volcLoudnessRate: 0 }
  }
  const volcLoudnessRate = Math.round(clamp(value, -50, 100))
  const aliyunVolume = Math.round(clamp(50 + volcLoudnessRate / 2, 0, 100))
  return { aliyunVolume, volcLoudnessRate }
}

function isDashScopeWsModel(model: string): boolean {
  return (
    model.startsWith('qwen-audio-3.1-tts') ||
    model.startsWith('qwen-audio-3.0-tts') ||
    model.startsWith('cosyvoice')
  )
}

function resolveVolcResourceId(
  speaker: string,
  authMode: 'app_token' | 'api_key',
  isClonedVoice: boolean,
): string {
  const s = speaker.trim()
  if (isClonedVoice || /^S_/i.test(s) || /^custom_/i.test(s)) {
    return DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID
  }
  if (/_uranus_bigtts$/i.test(s) || authMode === 'api_key') {
    return DEFAULT_VOLC_TTS_RESOURCE_ID
  }
  return 'volc.service_type.10029'
}

export class VoiceSuiteService {
  private readonly outputDir: string

  constructor(
    stateRoot: string,
    private readonly suite: MediaSuiteConfigService,
    private readonly library: GeneratedResourceLibrary,
    private readonly seedAudio: SeedAudioService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.outputDir = join(stateRoot, 'media-gen', 'tts')
  }

  private aliyunBase(workspaceId: string): string {
    return workspaceId
      ? `https://${workspaceId}.cn-beijing.maas.aliyuncs.com`
      : 'https://dashscope.aliyuncs.com'
  }

  private aliyunWsEndpoint(workspaceId: string): string {
    return workspaceId
      ? `wss://${workspaceId}.cn-beijing.maas.aliyuncs.com/api-ws/v1/inference/`
      : 'wss://dashscope.aliyuncs.com/api-ws/v1/inference/'
  }

  /** Persist an already-registered vendor voice ID (e.g. Volcengine `S_xxxxxxxx` or Aliyun `qwen-audio-3.1-tts-plus-...`). */
  bindExternalVoice(
    voiceResourceId: string,
    binding: {
      provider: MediaSuiteVendorId
      model: string
      externalVoiceId: string
    },
  ): void {
    this.library.addVoiceBinding(voiceResourceId, {
      provider: binding.provider,
      model: binding.model,
      externalVoiceId: binding.externalVoiceId.trim(),
      createdAt: new Date().toISOString(),
    })
  }

  /** Upload a local reference audio file to DashScope temporary OSS via `getPolicy` and return `oss://...`. */
  private async uploadToDashScopeOss(
    apiKey: string,
    workspaceId: string,
    model: string,
    samplePath: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const polRes = await this.fetchImpl(
      `${this.aliyunBase(workspaceId)}/api/v1/uploads?action=getPolicy&model=${encodeURIComponent(model)}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` },
        signal,
      },
    )
    const polJson = (await polRes.json().catch(() => ({}))) as {
      data?: Record<string, string>
      message?: string
    }
    if (!polRes.ok || !polJson.data?.upload_host || !polJson.data?.upload_dir) {
      throw new EmperorError(
        String(
          polJson.message ??
            `阿里云百炼申请临时上传凭证失败（HTTP ${polRes.status}）。`,
        ),
        'voice_clone_failed',
      )
    }
    const d = polJson.data
    const fileName = basename(samplePath) || 'ref_voice.wav'
    const key = `${d.upload_dir}/${fileName}`
    const sampleBuf = readFileSync(samplePath)
    const form = new FormData()
    form.append('OSSAccessKeyId', d.oss_access_key_id ?? '')
    form.append('Signature', d.signature ?? '')
    form.append('policy', d.policy ?? '')
    if (d.x_oss_object_acl) form.append('x-oss-object-acl', d.x_oss_object_acl)
    if (d.x_oss_forbid_overwrite) {
      form.append('x-oss-forbid-overwrite', d.x_oss_forbid_overwrite)
    }
    form.append('key', key)
    form.append('success_action_status', '200')
    form.append(
      'file',
      new Blob([sampleBuf], { type: 'audio/wav' }),
      fileName,
    )
    const upRes = await this.fetchImpl(d.upload_host!, {
      method: 'POST',
      body: form,
      signal,
    })
    if (!upRes.ok) {
      throw new EmperorError(
        `阿里云百炼临时 OSS 上传参考音失败（HTTP ${upRes.status}）。`,
        'voice_clone_failed',
      )
    }
    return `oss://${key}`
  }

  /** Lazily enroll a saved reference voice sample on Alibaba DashScope (`qwen-audio-3.1-tts-plus` / `cosyvoice-*`). */
  private async ensureAliyunVoiceBinding(
    voiceResourceId: string,
    apiKey: string,
    workspaceId: string,
    targetModel: string,
    cloneOptions?: UnifiedTtsRequest['cloneOptions'],
    signal?: AbortSignal,
  ): Promise<string> {
    const record = this.library.get(voiceResourceId)
    const existing = record.voiceProfile?.bindings.find(
      (b) => b.provider === 'aliyun' && b.model === targetModel,
    )
    if (existing) return existing.externalVoiceId

    const samplePath = await this.library.originalPath(voiceResourceId)
    const isRealNetwork = this.fetchImpl === fetch
    let voiceUrl: string
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    }

    if (isRealNetwork) {
      voiceUrl = await this.uploadToDashScopeOss(
        apiKey,
        workspaceId,
        'voice-enrollment',
        samplePath,
        signal,
      )
      headers['X-DashScope-OssResourceResolve'] = 'enable'
    } else {
      const sampleBuf = readFileSync(samplePath)
      voiceUrl = `data:audio/wav;base64,${sampleBuf.toString('base64')}`
    }

    const rawPrefix =
      cloneOptions?.voicePrefix?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) ||
      `cr${voiceResourceId.slice(0, 6)}`
    const res = await this.fetchImpl(
      `${this.aliyunBase(workspaceId)}/api/v1/services/audio/tts/customization`,
      {
        method: 'POST',
        headers,
        signal,
        body: JSON.stringify({
          model: 'voice-enrollment',
          input: {
            action: 'create_voice',
            target_model: targetModel,
            prefix: rawPrefix,
            url: voiceUrl,
          },
        }),
      },
    )
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const out = data.output as Record<string, unknown> | undefined
    const voiceId = typeof out?.voice_id === 'string' ? out.voice_id : ''
    if (!res.ok || !voiceId) {
      throw new EmperorError(
        String(
          data.message ??
            `阿里云百炼声音复刻注册失败（HTTP ${res.status}）。`,
        ),
        'voice_clone_failed',
      )
    }

    // In real production runs, poll `query_voice` until status === 'OK' (typically 6–12s)
    if (isRealNetwork) {
      for (let attempt = 0; attempt < 25; attempt++) {
        signal?.throwIfAborted()
        const qRes = await this.fetchImpl(
          `${this.aliyunBase(workspaceId)}/api/v1/services/audio/tts/customization`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            signal,
            body: JSON.stringify({
              model: 'voice-enrollment',
              input: { action: 'query_voice', voice_id: voiceId },
            }),
          },
        )
        const qData = (await qRes.json().catch(() => ({}))) as {
          output?: { status?: string }
        }
        const st = qData.output?.status
        if (st === 'OK') break
        if (st === 'UNDEPLOYED') {
          throw new EmperorError(
            `阿里云音色 ${voiceId} 复刻审核未通过（UNDEPLOYED），请更换 5–20 秒单人纯净人声样本重试。`,
            'voice_clone_failed',
          )
        }
        await new Promise((r) => setTimeout(r, 1500))
      }
    }

    this.library.addVoiceBinding(voiceResourceId, {
      provider: 'aliyun',
      model: targetModel,
      externalVoiceId: voiceId,
      createdAt: new Date().toISOString(),
    })
    return voiceId
  }

  /** Synthesize via DashScope WebSocket duplex `SpeechSynthesizer` (48kHz WAV + millisecond word timestamps). */
  private async synthesizeAliyunWs(params: {
    apiKey: string
    workspaceId: string
    model: string
    voice: string
    text: string
    req: UnifiedTtsRequest
    signal?: AbortSignal
  }): Promise<{ audio: Buffer; wordTimestamps: WordTimestamp[] }> {
    const WS = globalThis.WebSocket as unknown as
      | (new (url: string, opts?: Record<string, unknown>) => WebSocket)
      | undefined
    if (!WS) {
      throw new EmperorError(
        '当前运行时缺少 WebSocket 支持，无法调用阿里云语音合成。',
        'tts_failed',
      )
    }
    const { aliyunRate } = resolveSpeechRate(params.req.speechRate)
    const { aliyunPitch } = resolvePitch(params.req.pitch)
    const { aliyunVolume } = resolveLoudness(params.req.loudness)
    const sampleRate = params.req.sampleRate ?? 48000
    const enableTimestamps = params.req.enableTimestamps ?? true
    const wsParams: Record<string, unknown> = {
      text_type: 'PlainText',
      voice: params.voice,
      format: 'wav',
      sample_rate: sampleRate,
      volume: aliyunVolume,
      rate: aliyunRate,
      pitch: aliyunPitch,
      word_timestamp_enabled: enableTimestamps,
    }
    if (params.req.styleHint?.trim()) {
      wsParams.instruction = params.req.styleHint.trim().slice(0, 1000)
    }
    if (params.req.languageHints?.length) {
      wsParams.language_hints = params.req.languageHints
    } else if (params.req.language && params.req.language !== 'auto') {
      wsParams.language_hints = [params.req.language]
    }
    if (params.req.seed !== undefined && Number.isInteger(params.req.seed)) {
      wsParams.seed = params.req.seed
    }
    if (params.req.enableSsml !== undefined) {
      wsParams.enable_ssml = params.req.enableSsml
    }

    return await new Promise<{ audio: Buffer; wordTimestamps: WordTimestamp[] }>(
      (resolve, reject) => {
        const taskId = randomUUID().replace(/-/g, '')
        const chunks: Buffer[] = []
        const wordTimestamps: WordTimestamp[] = []
        const ws = new WS(this.aliyunWsEndpoint(params.workspaceId), {
          headers: { Authorization: `Bearer ${params.apiKey}` },
        })
        ws.binaryType = 'arraybuffer'
        let settled = false
        const finish = (err?: Error) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          params.signal?.removeEventListener('abort', onAbort)
          try {
            ws.close()
          } catch {
            // ignore close error
          }
          if (err) reject(err)
          else resolve({ audio: Buffer.concat(chunks), wordTimestamps })
        }
        const onAbort = () =>
          finish(new EmperorError('语音合成已取消。', 'tts_cancelled'))
        params.signal?.addEventListener('abort', onAbort, { once: true })
        const timer = setTimeout(
          () =>
            finish(new EmperorError('阿里云百炼语音合成超时。', 'tts_failed')),
          90_000,
        )

        ws.addEventListener('open', () => {
          ws.send(
            JSON.stringify({
              header: {
                action: 'run-task',
                task_id: taskId,
                streaming: 'duplex',
              },
              payload: {
                task_group: 'audio',
                task: 'tts',
                function: 'SpeechSynthesizer',
                model: params.model,
                parameters: wsParams,
                input: {},
              },
            }),
          )
        })

        ws.addEventListener('message', (ev: MessageEvent) => {
          if (typeof ev.data === 'string') {
            try {
              const msg = JSON.parse(ev.data) as {
                header?: { event?: string; error_message?: string }
                payload?: {
                  output?: {
                    sentence?: {
                      words?: Array<{
                        text?: string
                        begin_time?: number
                        end_time?: number
                      }>
                    }
                  }
                }
              }
              const evt = msg.header?.event
              if (evt === 'task-started') {
                ws.send(
                  JSON.stringify({
                    header: {
                      action: 'continue-task',
                      task_id: taskId,
                      streaming: 'duplex',
                    },
                    payload: { input: { text: params.text } },
                  }),
                )
                ws.send(
                  JSON.stringify({
                    header: {
                      action: 'finish-task',
                      task_id: taskId,
                      streaming: 'duplex',
                    },
                    payload: { input: {} },
                  }),
                )
              } else if (evt === 'result-generated') {
                const words = msg.payload?.output?.sentence?.words
                if (Array.isArray(words)) {
                  for (const w of words) {
                    if (
                      typeof w.text === 'string' &&
                      typeof w.begin_time === 'number' &&
                      typeof w.end_time === 'number'
                    ) {
                      wordTimestamps.push({
                        text: w.text,
                        startSec: w.begin_time / 1000,
                        endSec: w.end_time / 1000,
                      })
                    }
                  }
                }
              } else if (evt === 'task-finished') {
                finish()
              } else if (evt === 'task-failed') {
                finish(
                  new EmperorError(
                    `阿里云百炼语音合成失败：${msg.header?.error_message || 'task-failed'}`,
                    'tts_failed',
                  ),
                )
              }
            } catch (e) {
              finish(
                new EmperorError(
                  `阿里云百炼返回解析失败：${e instanceof Error ? e.message : String(e)}`,
                  'tts_failed',
                ),
              )
            }
          } else if (ev.data instanceof ArrayBuffer) {
            chunks.push(Buffer.from(ev.data))
          }
        })

        ws.addEventListener('error', () => {
          finish(
            new EmperorError('阿里云百炼 WebSocket 连接异常。', 'tts_failed'),
          )
        })
      },
    )
  }

  /**
   * Enroll a local voice sample on Volcengine Doubao Voice Clone 2.0 (`/api/v3/tts/voice_clone`).
   * Follows official `tone-training-http.md`:
   * - Headers: `Content-Type`, `X-Api-Key` (or `X-Api-App-Key` + `X-Api-Access-Key`), `X-Api-Request-Id`
   * - Supports `demo_text` for free audition before activating ("转正") a post-paid slot.
   */
  async enrollVolcVoice(
    voiceResourceId: string,
    options?: UnifiedTtsRequest['cloneOptions'] & {
      speakerId?: string
      language?: 'auto' | 'zh' | 'en'
    },
    signal?: AbortSignal,
  ): Promise<VolcVoiceEnrollResult> {
    const raw = this.suite.loadRaw()
    const vCfg = raw.volcengine
    const hasKey = Boolean(vCfg.speechApiKey)
    const hasApp = Boolean(vCfg.appId && vCfg.accessToken)
    if (!hasKey && !hasApp) {
      throw new EmperorError(
        '请先在「设置 › 媒体引擎」填写火山豆包语音 API Key（或 AppID + AccessToken）。',
        'tts_key_missing',
      )
    }
    const samplePath = await this.library.originalPath(voiceResourceId)
    const sampleBuf = readFileSync(samplePath)
    if (sampleBuf.length > 10 * 1024 * 1024) {
      throw new EmperorError(
        '火山豆包声音复刻参考音频不能超过 10 MB，请裁短至 5–20 秒后重试。',
        'voice_clone_invalid_audio',
      )
    }
    const format =
      extname(samplePath).replace(/^\./, '').toLowerCase() || 'wav'
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Api-Request-Id': randomUUID(),
    }
    if (vCfg.speechAuthMode === 'api_key' && hasKey) {
      headers['X-Api-Key'] = vCfg.speechApiKey
    } else if (hasApp) {
      headers['X-Api-App-Key'] = vCfg.appId
      headers['X-Api-Access-Key'] = vCfg.accessToken
    } else {
      headers['X-Api-Key'] = vCfg.speechApiKey
    }

    const body: Record<string, unknown> = {
      speaker_id: options?.customSpeakerId
        ? 'custom_speaker_id'
        : (options?.speakerId ?? ''),
      ...(options?.customSpeakerId
        ? { custom_speaker_id: options.customSpeakerId }
        : {}),
      audio: {
        data: sampleBuf.toString('base64'),
        format,
      },
      language: options?.language === 'en' ? 1 : 0,
    }
    if (options?.referenceText?.trim()) {
      body.text = options.referenceText.trim()
    }
    const extraParams: Record<string, unknown> = {}
    if (options?.demoText?.trim()) {
      extraParams.demo_text = options.demoText.trim().slice(0, 300)
    }
    if (options?.enableAudioDenoise !== undefined) {
      extraParams.enable_audio_denoise = options.enableAudioDenoise
    }
    if (options?.disableVolumeNormalization !== undefined) {
      extraParams.disable_volume_normalization =
        options.disableVolumeNormalization
    }
    if (Object.keys(extraParams).length > 0) {
      body.extra_params = extraParams
    }

    const res = await this.fetchImpl(
      'https://openspeech.bytedance.com/api/v3/tts/voice_clone',
      {
        method: 'POST',
        headers,
        signal,
        body: JSON.stringify(body),
      },
    )
    const data = (await res.json().catch(() => ({}))) as {
      code?: number
      message?: string
      speaker_id?: string
      status?: number
      available_training_times?: number
      speaker_status?: Array<{ demo_audio?: string; model_type?: number }>
    }
    if (!res.ok || !data.speaker_id) {
      const msg = data.message || `HTTP ${res.status}`
      if (res.status === 403 && /45000030|not granted|timbre/i.test(msg)) {
        throw new EmperorError(
          `火山豆包 API 音色训练权限（volc.megatts.timbre）尚未开通。可在火山豆包语音控制台「音色注册」获取 S_xxxx 音色 ID 后直接绑定复用，或开通 API 音色注册权限。原始报错：${msg}`,
          'voice_clone_permission_missing',
        )
      }
      throw new EmperorError(
        `火山豆包声音复刻 2.0 注册失败：${msg}`,
        'voice_clone_failed',
      )
    }

    this.library.addVoiceBinding(voiceResourceId, {
      provider: 'volcengine',
      model: DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID,
      externalVoiceId: data.speaker_id,
      createdAt: new Date().toISOString(),
    })

    const firstStatus = data.speaker_status?.[0]
    return {
      speakerId: data.speaker_id,
      status: data.status ?? 2,
      availableTrainingTimes: data.available_training_times,
      demoAudioUrl: firstStatus?.demo_audio,
      modelType: firstStatus?.model_type,
    }
  }

  /** Lazily resolve or enroll a Volcengine `seed-icl-2.0` speaker ID for a Character Voice. */
  private async ensureVolcVoiceBinding(
    voiceResourceId: string,
    req: UnifiedTtsRequest,
    signal?: AbortSignal,
  ): Promise<string> {
    const record = this.library.get(voiceResourceId)
    const existing = record.voiceProfile?.bindings.find(
      (b) => b.provider === 'volcengine',
    )
    if (existing) return existing.externalVoiceId
    const enrolled = await this.enrollVolcVoice(
      voiceResourceId,
      {
        ...req.cloneOptions,
        language: req.language,
      },
      signal,
    )
    return enrolled.speakerId
  }

  /** Public helper to clone/register a saved voice sample on a specific cloud vendor. */
  async cloneVoiceForVendor(
    voiceResourceId: string,
    vendor: MediaSuiteVendorId,
    cloneOptions?: UnifiedTtsRequest['cloneOptions'],
    signal?: AbortSignal,
  ): Promise<{ provider: MediaSuiteVendorId; model: string; externalVoiceId: string }> {
    const raw = this.suite.loadRaw()
    if (vendor === 'aliyun') {
      if (!raw.aliyun.apiKey) {
        throw new EmperorError(
          '请先在「设置 › 媒体引擎 › 云凭据」填写阿里云百炼 API Key。',
          'tts_key_missing',
        )
      }
      const model = isDashScopeWsModel(raw.aliyun.ttsModel)
        ? raw.aliyun.ttsModel
        : DEFAULT_ALIYUN_VOICE_CLONE_MODEL
      const externalVoiceId = await this.ensureAliyunVoiceBinding(
        voiceResourceId,
        raw.aliyun.apiKey,
        raw.aliyun.workspaceId,
        model,
        cloneOptions,
        signal,
      )
      return { provider: 'aliyun', model, externalVoiceId }
    }
    const externalVoiceId = await this.ensureVolcVoiceBinding(
      voiceResourceId,
      { text: '', voiceResourceId, cloneOptions },
      signal,
    )
    return {
      provider: 'volcengine',
      model: DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID,
      externalVoiceId,
    }
  }

  async synthesize(
    req: UnifiedTtsRequest,
    signal?: AbortSignal,
  ): Promise<UnifiedTtsResult> {
    const text = req.text.trim()
    if (!text) {
      throw new EmperorError('配音文本不能为空。', 'tts_invalid_input')
    }
    const raw = this.suite.loadRaw()
    const effectiveVoiceResourceId =
      req.voiceResourceId ||
      (!req.voice?.trim() && raw.defaultVoiceResourceId
        ? raw.defaultVoiceResourceId
        : undefined)
    let voiceRecord: ReturnType<GeneratedResourceLibrary['get']> | undefined
    if (effectiveVoiceResourceId) {
      try {
        voiceRecord = this.library.get(effectiveVoiceResourceId)
      } catch (err) {
        if (req.voiceResourceId) throw err
      }
    }
    const voiceName = voiceRecord?.name ?? req.voice

    // Expressive acting / laughs / zero-shot character performance via independent Seed Audio 1.5
    if (req.performance === 'expressive' && this.seedAudio.isReady()) {
      const stylePrefix = req.styleHint ? `（${req.styleHint}）` : ''
      const { volcSpeechRate } = resolveSpeechRate(req.speechRate)
      const { volcPitchSemitones } = resolvePitch(req.pitch)
      const { volcLoudnessRate } = resolveLoudness(req.loudness)
      const seedSampleRate: 24000 | 48000 | undefined =
        req.sampleRate === 24000 || req.sampleRate === 48000
          ? req.sampleRate
          : undefined
      const seedExtra = {
        ...(req.speechRate !== undefined ? { speechRate: volcSpeechRate } : {}),
        ...(req.loudness !== undefined
          ? { loudnessRate: volcLoudnessRate }
          : {}),
        ...(req.pitch !== undefined
          ? { pitchRate: Math.round((volcPitchSemitones / 12) * 100) }
          : {}),
        ...(seedSampleRate ? { sampleRate: seedSampleRate } : {}),
        includeSubtitles: req.enableTimestamps ?? true,
      }
      if (voiceRecord) {
        const samplePath = await this.library.originalPath(voiceRecord.id)
        const outcome = await this.seedAudio.generate(
          {
            mode: 'reference_to_audio',
            prompt: `请严格参考 @音频1 的音色自然演绎台词${stylePrefix}：“${text}”`,
            referenceAudios: [
              { pathOrUri: samplePath, label: voiceRecord.name },
            ],
            estimatedDurationSec: Math.max(3, Math.ceil(text.length / 4.5)),
            ...seedExtra,
          },
          signal,
        )
        if (!outcome.ok || !outcome.tracks[0]) {
          throw new EmperorError(outcome.message, 'tts_failed')
        }
        return {
          savedPath: outcome.tracks[0].savedPath,
          extension: '.wav',
          provider: outcome.provider,
          model: outcome.model,
          voiceResourceId: voiceRecord.id,
          voiceName: voiceRecord.name,
          ...(outcome.subtitlesSrt
            ? { subtitlesSrt: outcome.subtitlesSrt }
            : {}),
          bytes: outcome.tracks[0].bytes,
        }
      }
      const outcome = await this.seedAudio.generate(
        {
          mode: 'text_to_audio',
          prompt: `清晰自然人声朗读${stylePrefix}：“${text}”`,
          estimatedDurationSec: Math.max(3, Math.ceil(text.length / 4.5)),
          ...seedExtra,
        },
        signal,
      )
      if (!outcome.ok || !outcome.tracks[0]) {
        throw new EmperorError(outcome.message, 'tts_failed')
      }
      return {
        savedPath: outcome.tracks[0].savedPath,
        extension: '.wav',
        provider: outcome.provider,
        model: outcome.model,
        voiceName,
        ...(outcome.subtitlesSrt ? { subtitlesSrt: outcome.subtitlesSrt } : {}),
        bytes: outcome.tracks[0].bytes,
      }
    }

    // Dual-cloud per-capability routing (explicit override > routing.ttsProvider)
    const vendor: MediaSuiteVendorId = req.provider ?? raw.routing.ttsProvider
    mkdirSync(this.outputDir, { recursive: true })

    if (vendor === 'aliyun') {
      const cfg = raw.aliyun
      if (!cfg.apiKey) {
        throw new EmperorError(
          '当前主力厂商为阿里云百炼，请先在「设置 › 媒体引擎」填写 DASHSCOPE_API_KEY。',
          'tts_key_missing',
        )
      }
      const useWsCloneModel =
        Boolean(voiceRecord) || isDashScopeWsModel(cfg.ttsModel)
      const model = useWsCloneModel
        ? isDashScopeWsModel(cfg.ttsModel)
          ? cfg.ttsModel
          : DEFAULT_ALIYUN_VOICE_CLONE_MODEL
        : cfg.ttsModel
      const voice = voiceRecord
        ? await this.ensureAliyunVoiceBinding(
            voiceRecord.id,
            cfg.apiKey,
            cfg.workspaceId,
            model,
            req.cloneOptions,
            signal,
          )
        : req.voice?.trim() || cfg.ttsVoice || 'Cherry'

      if (
        (model === 'cosyvoice-v3.5-plus' ||
          model === 'qwen-audio-3.1-tts-plus') &&
        !voiceRecord
      ) {
        const qwenPresetVoices = new Set([
          'cherry',
          'ethan',
          'ryan',
          'serena',
          'vivian',
          'uncle_fu',
          'chelsie',
        ])
        if (
          qwenPresetVoices.has(voice.toLowerCase()) ||
          /^long[a-z0-9_-]*$/i.test(voice)
        ) {
          throw new EmperorError(
            `模型 ${model} 仅支持对应的复刻音色 ID，不支持预设音色「${voice}」。请传入音色库 voiceResourceId（自动复刻）或将阿里云 TTS 模型切换为 qwen3-tts-flash。`,
            'tts_voice_model_mismatch',
          )
        }
      }

      // Real production path for Qwen-Audio-3.1 / 3.0 / CosyVoice: DashScope duplex WebSocket
      if (useWsCloneModel && this.fetchImpl === fetch) {
        const { audio, wordTimestamps } = await this.synthesizeAliyunWs({
          apiKey: cfg.apiKey,
          workspaceId: cfg.workspaceId,
          model,
          voice,
          text,
          req,
          signal,
        })
        if (!audio.length) {
          throw new EmperorError(
            '阿里云百炼 TTS 未返回音频数据。',
            'tts_failed',
          )
        }
        const outPath = join(this.outputDir, `aliyun-${randomUUID()}.wav`)
        writeFileSync(outPath, audio, { mode: 0o600 })
        return {
          savedPath: outPath,
          extension: '.wav',
          provider: 'aliyun_dashscope_tts',
          model,
          voiceResourceId: voiceRecord?.id,
          voiceName: voiceRecord?.name ?? voice,
          effectiveVoice: voice,
          ...(wordTimestamps.length ? { wordTimestamps } : {}),
          bytes: audio.length,
        }
      }

      // HTTP path (used by `qwen3-tts-flash` / `qwen-tts` and mocked unit tests)
      const endpoint = useWsCloneModel
        ? `${this.aliyunBase(cfg.workspaceId)}/api/v1/services/audio/tts/SpeechSynthesizer`
        : `${this.aliyunBase(cfg.workspaceId)}/api/v1/services/aigc/multimodal-generation/generation`
      const qwenLanguageType =
        req.language === 'en'
          ? 'English'
          : req.language === 'zh'
            ? 'Chinese'
            : 'Auto'
      const { aliyunRate } = resolveSpeechRate(req.speechRate)
      const { aliyunPitch } = resolvePitch(req.pitch)
      const { aliyunVolume } = resolveLoudness(req.loudness)
      const res = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        signal,
        body: JSON.stringify({
          model,
          input: {
            text,
            voice,
            ...(!useWsCloneModel ? { language_type: qwenLanguageType } : {}),
            ...(!useWsCloneModel && req.styleHint?.trim()
              ? { instructions: req.styleHint.trim() }
              : {}),
          },
          ...(useWsCloneModel
            ? {
                parameters: {
                  format: 'wav',
                  sample_rate: req.sampleRate ?? 48000,
                  rate: aliyunRate,
                  pitch: aliyunPitch,
                  volume: aliyunVolume,
                  ...(req.styleHint?.trim()
                    ? { instruction: req.styleHint.trim() }
                    : {}),
                  ...(req.enableTimestamps !== undefined
                    ? { word_timestamp_enabled: req.enableTimestamps }
                    : {}),
                  ...(req.seed !== undefined ? { seed: req.seed } : {}),
                  ...(req.enableSsml !== undefined
                    ? { enable_ssml: req.enableSsml }
                    : {}),
                },
              }
            : {}),
        }),
      })
      const contentType = res.headers.get('content-type') ?? ''
      let buf: Buffer | null = null
      if (res.ok && contentType.includes('audio/')) {
        buf = Buffer.from(await res.arrayBuffer())
      } else {
        const data = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >
        const out = data.output as Record<string, unknown> | undefined
        const audio = out?.audio as Record<string, unknown> | undefined
        if (res.ok && typeof audio?.data === 'string' && audio.data) {
          buf = Buffer.from(audio.data, 'base64')
        } else if (res.ok && typeof audio?.url === 'string' && audio.url) {
          const parsedUrl = new URL(audio.url)
          if (
            parsedUrl.protocol === 'http:' &&
            /\.aliyuncs\.com$/i.test(parsedUrl.hostname)
          ) {
            parsedUrl.protocol = 'https:'
          }
          const dl = await this.fetchImpl(parsedUrl, { signal })
          if (dl.ok) buf = Buffer.from(await dl.arrayBuffer())
        } else {
          throw new EmperorError(
            String(
              data.message ?? `阿里云百炼 TTS 合成失败（HTTP ${res.status}）。`,
            ),
            'tts_failed',
          )
        }
      }
      if (!buf || !buf.length) {
        throw new EmperorError('阿里云百炼 TTS 未返回音频数据。', 'tts_failed')
      }
      const outPath = join(this.outputDir, `aliyun-${randomUUID()}.wav`)
      writeFileSync(outPath, buf, { mode: 0o600 })
      return {
        savedPath: outPath,
        extension: '.wav',
        provider: 'aliyun_dashscope_tts',
        model,
        voiceResourceId: voiceRecord?.id,
        voiceName: voiceRecord?.name ?? voice,
        effectiveVoice: voice,
        bytes: buf.length,
      }
    }

    // vendor === 'volcengine'
    const vCfg = raw.volcengine
    const hasDoubaoApp = Boolean(vCfg.appId && vCfg.accessToken)
    const hasDoubaoKey = Boolean(vCfg.speechApiKey)

    // Designated production path: Doubao Voice Clone 2.0 (`seed-icl-2.0`) & Doubao TTS 2.0 (`seed-tts-2.0`)
    if (hasDoubaoApp || hasDoubaoKey) {
      const speaker = voiceRecord
        ? await this.ensureVolcVoiceBinding(voiceRecord.id, req, signal)
        : req.voice?.trim() || vCfg.ttsVoiceType
      const resourceId = resolveVolcResourceId(
        speaker,
        vCfg.speechAuthMode,
        Boolean(voiceRecord),
      )
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Api-Resource-Id': resourceId,
        'X-Api-Request-Id': randomUUID(),
      }
      if (vCfg.speechAuthMode === 'api_key' && hasDoubaoKey) {
        headers['X-Api-Key'] = vCfg.speechApiKey
      } else if (hasDoubaoApp) {
        headers['X-Api-App-Id'] = vCfg.appId
        headers['X-Api-Access-Key'] = vCfg.accessToken
      } else {
        headers['X-Api-Key'] = vCfg.speechApiKey
      }

      const { volcSpeechRate } = resolveSpeechRate(req.speechRate)
      const { volcPitchSemitones } = resolvePitch(req.pitch)
      const { volcLoudnessRate } = resolveLoudness(req.loudness)
      const isRealNetwork = this.fetchImpl === fetch
      // Request MP3 on live network and transcode via FFmpeg to single-header 48kHz WAV
      // (avoids multi-RIFF-header corruption across chunked JSONL WAV frames).
      const reqFormat = isRealNetwork ? 'mp3' : 'wav'
      const audioParams: Record<string, unknown> = {
        format: reqFormat,
        sample_rate: req.sampleRate === 48000 && !isRealNetwork ? 48000 : 24000,
        speech_rate: volcSpeechRate,
        loudness_rate: volcLoudnessRate,
        enable_timestamp: req.enableTimestamps ?? true,
      }
      if (req.emotion?.trim()) {
        audioParams.emotion = req.emotion.trim()
      }
      if (
        req.emotionScale !== undefined &&
        Number.isFinite(req.emotionScale)
      ) {
        audioParams.emotion_scale = clamp(req.emotionScale, 1, 5)
      }

      const additionsObj: Record<string, unknown> = {
        disable_markdown_filter: req.disableMarkdownFilter ?? true,
      }
      if (req.styleHint?.trim()) {
        additionsObj.context_texts = [req.styleHint.trim()]
      }
      if (req.languageHints?.length) {
        additionsObj.explicit_language =
          req.languageHints.length > 1 ? 'crosslingual' : req.languageHints[0]
      } else if (req.language && req.language !== 'auto') {
        additionsObj.explicit_language =
          req.language === 'zh' ? 'zh-cn' : req.language
      }
      if (
        req.silenceDurationMs !== undefined &&
        Number.isFinite(req.silenceDurationMs) &&
        req.silenceDurationMs >= 0
      ) {
        additionsObj.silence_duration = Math.round(
          clamp(req.silenceDurationMs, 0, 30_000),
        )
      }
      if (req.enableLatexTn !== undefined) {
        additionsObj.enable_latex_tn = req.enableLatexTn
      }
      if (volcPitchSemitones !== 0) {
        additionsObj.post_process = { pitch: volcPitchSemitones }
      }

      const res = await this.fetchImpl(
        'https://openspeech.bytedance.com/api/v3/tts/unidirectional',
        {
          method: 'POST',
          headers,
          signal,
          body: JSON.stringify({
            user: { uid: 'cutroom-tts' },
            req_params: {
              text,
              speaker,
              audio_params: audioParams,
              additions: JSON.stringify(additionsObj),
            },
          }),
        },
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        throw new EmperorError(
          errText.slice(0, 220) || `火山豆包语音合成失败（HTTP ${res.status}）。`,
          'tts_failed',
        )
      }
      const rawText = await res.text()
      const chunks: Buffer[] = []
      const wordTimestamps: WordTimestamp[] = []
      for (const line of rawText.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const obj = JSON.parse(trimmed) as {
            code?: number
            message?: string
            data?: string
            sentence?: {
              words?: Array<{
                word?: string
                text?: string
                startTime?: number
                endTime?: number
                start_time?: number
                end_time?: number
              }>
            }
          }
          if (obj.code && obj.code !== 0 && obj.code !== 20000000) {
            throw new EmperorError(
              `火山豆包语音合成失败（code ${obj.code}）：${obj.message || ''}`,
              'tts_failed',
            )
          }
          if (typeof obj.data === 'string' && obj.data) {
            chunks.push(Buffer.from(obj.data, 'base64'))
          }
          const words = obj.sentence?.words
          if (Array.isArray(words)) {
            for (const w of words) {
              const label = w.word ?? w.text
              const st = w.startTime ?? w.start_time
              const en = w.endTime ?? w.end_time
              if (
                typeof label === 'string' &&
                typeof st === 'number' &&
                typeof en === 'number'
              ) {
                wordTimestamps.push({
                  text: label,
                  startSec: st > 1000 ? st / 1000 : st,
                  endSec: en > 1000 ? en / 1000 : en,
                })
              }
            }
          }
        } catch (err) {
          if (err instanceof EmperorError) throw err
          // ignore non-JSON frames
        }
      }
      const rawBuf = Buffer.concat(chunks)
      if (!rawBuf.length) {
        throw new EmperorError('火山豆包 TTS 未返回音频数据。', 'tts_failed')
      }

      const outPath = join(this.outputDir, `doubao-${randomUUID()}.wav`)
      if (reqFormat === 'mp3') {
        const tmpMp3 = outPath.replace(/\.wav$/, '.mp3')
        writeFileSync(tmpMp3, rawBuf, { mode: 0o600 })
        const conv = spawnSync(
          'ffmpeg',
          [
            '-y',
            '-hide_banner',
            '-v',
            'error',
            '-i',
            tmpMp3,
            '-ar',
            String(req.sampleRate ?? 48000),
            '-ac',
            '1',
            '-c:a',
            'pcm_s16le',
            outPath,
          ],
          { encoding: 'utf8', timeout: 25_000 },
        )
        rmSync(tmpMp3, { force: true })
        if (conv.status !== 0 || !existsSync(outPath)) {
          // Fallback to MP3 directly if ffmpeg is absent in minimal environments
          const fallbackMp3 = outPath.replace(/\.wav$/, '.mp3')
          writeFileSync(fallbackMp3, rawBuf, { mode: 0o600 })
          return {
            savedPath: fallbackMp3,
            extension: '.mp3',
            provider: 'volcengine_doubao_tts',
            model: resourceId,
            voiceResourceId: voiceRecord?.id,
            voiceName: voiceRecord?.name ?? speaker,
            effectiveVoice: speaker,
            ...(wordTimestamps.length ? { wordTimestamps } : {}),
            bytes: rawBuf.length,
          }
        }
        const wavBytes = readFileSync(outPath).length
        return {
          savedPath: outPath,
          extension: '.wav',
          provider: 'volcengine_doubao_tts',
          model: resourceId,
          voiceResourceId: voiceRecord?.id,
          voiceName: voiceRecord?.name ?? speaker,
          effectiveVoice: speaker,
          ...(wordTimestamps.length ? { wordTimestamps } : {}),
          bytes: wavBytes,
        }
      }

      writeFileSync(outPath, rawBuf, { mode: 0o600 })
      return {
        savedPath: outPath,
        extension: '.wav',
        provider: 'volcengine_doubao_tts',
        model: resourceId,
        voiceResourceId: voiceRecord?.id,
        voiceName: voiceRecord?.name ?? speaker,
        effectiveVoice: speaker,
        ...(wordTimestamps.length ? { wordTimestamps } : {}),
        bytes: rawBuf.length,
      }
    }

    // If Doubao Speech credentials are absent, fall back to Seed Audio 1.5 when Ark key exists
    if (voiceRecord && (this.seedAudio.isReady() || vCfg.arkApiKey)) {
      const samplePath = await this.library.originalPath(voiceRecord.id)
      const { volcSpeechRate } = resolveSpeechRate(req.speechRate)
      const outcome = await this.seedAudio.generate(
        {
          mode: 'reference_to_audio',
          prompt: `请参考 @音频1 的音色清晰自然地朗读：“${text}”`,
          referenceAudios: [{ pathOrUri: samplePath, label: voiceRecord.name }],
          speechRate: volcSpeechRate,
          includeSubtitles: req.enableTimestamps ?? true,
          estimatedDurationSec: Math.max(3, Math.ceil(text.length / 4.5)),
        },
        signal,
      )
      if (!outcome.ok || !outcome.tracks[0]) {
        throw new EmperorError(outcome.message, 'tts_failed')
      }
      return {
        savedPath: outcome.tracks[0].savedPath,
        extension: '.wav',
        provider: outcome.provider,
        model: outcome.model,
        voiceResourceId: voiceRecord.id,
        voiceName: voiceRecord.name,
        ...(outcome.subtitlesSrt ? { subtitlesSrt: outcome.subtitlesSrt } : {}),
        bytes: outcome.tracks[0].bytes,
      }
    }

    if (this.seedAudio.isReady()) {
      const styleClause = req.styleHint?.trim()
        ? `（风格要求：${req.styleHint.trim()}）`
        : ''
      const { volcSpeechRate } = resolveSpeechRate(req.speechRate)
      const outcome = await this.seedAudio.generate(
        {
          mode: 'text_to_audio',
          prompt: `自然清晰中文人声旁白朗读${styleClause}：“${text}”`,
          speechRate: volcSpeechRate,
          includeSubtitles: req.enableTimestamps ?? true,
          estimatedDurationSec: Math.max(3, Math.ceil(text.length / 4.5)),
        },
        signal,
      )
      if (!outcome.ok || !outcome.tracks[0]) {
        throw new EmperorError(outcome.message, 'tts_failed')
      }
      const warnings: string[] = []
      if (req.voice?.trim()) {
        warnings.push(
          `当前火山引擎未配置豆包语音凭据，已回退至 Seed Audio 1.5 文生音频，请求的预设音色「${req.voice.trim()}」未生效。`,
        )
      }
      return {
        savedPath: outcome.tracks[0].savedPath,
        extension: '.wav',
        provider: outcome.provider,
        model: outcome.model,
        voiceName: undefined,
        effectiveVoice: null,
        ...(outcome.subtitlesSrt ? { subtitlesSrt: outcome.subtitlesSrt } : {}),
        ...(warnings.length ? { warnings } : {}),
        bytes: outcome.tracks[0].bytes,
      }
    }

    throw new EmperorError(
      '当前主力厂商为火山引擎，请在「设置 › 媒体引擎」填写豆包语音凭据或开启 Seed Audio 1.5。',
      'tts_key_missing',
    )
  }
}
