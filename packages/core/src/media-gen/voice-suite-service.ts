/**
 * Unified 3-Provider Standard TTS + Voice Cloning router (`aliyun` / `volcengine` / `minimax`)
 * with strict single-vendor isolation and optional Seed Audio 1.5 expressive/zero-shot path.
 *
 * Guarantees:
 * 1. Routine TTS & voice cloning strictly follow `MediaSuiteConfigService.activeProvider`.
 *    Switching activeProvider NEVER silently calls another cloud vendor.
 * 2. When synthesizing with a Character Voice (`voiceResourceId`) from `GeneratedResourceLibrary`:
 *    - If `performance === 'expressive'` and Seed Audio 1.5 is enabled, uses Seed Audio 1.5
 *      zero-shot `reference_audio` (`@音频1`) directly with zero slot fees.
 *    - Otherwise resolves or lazily clones a `externalVoiceId` binding ONLY on the active vendor
 *      (Aliyun CosyVoice `voice-enrollment` or MiniMax `/v1/voice_clone`) and persists the binding.
 * 3. Every generated audio file returns exact `{ provider, model, savedPath, extension }` so
 *    callers can archive it directly into `GeneratedResourceLibrary` with full provenance.
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { EmperorError } from '../errors'
import type { GeneratedResourceLibrary } from '../media/resource-library'
import type {
  MediaSuiteConfigService,
  MediaSuiteVendorId,
} from './media-suite-config'
import type { SeedAudioService } from './seed-audio-service'

export interface UnifiedTtsRequest {
  text: string
  language?: 'auto' | 'zh' | 'en'
  /** Optional preset voice name (used when voiceResourceId is not provided) */
  voice?: string
  /** Optional Character Voice resourceId from GeneratedResourceLibrary (`kind: 'voice'`) */
  voiceResourceId?: string
  /** `standard` = active main vendor cheap TTS; `expressive` = Seed Audio 1.5 for laughs/emotions */
  performance?: 'standard' | 'expressive'
  /** Optional emotion/style hint (for expressive speech) */
  styleHint?: string
}

export interface UnifiedTtsResult {
  savedPath: string
  extension: '.wav' | '.mp3'
  provider: string
  model: string
  voiceResourceId?: string
  voiceName?: string
  bytes: number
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

  private minimaxBase(region: 'cn' | 'global'): string {
    return region === 'global'
      ? 'https://api.minimax.io'
      : 'https://api.minimaxi.com'
  }

  /** Lazily enroll a saved reference voice sample on Alibaba CosyVoice (active vendor only). */
  private async ensureAliyunVoiceBinding(
    voiceResourceId: string,
    apiKey: string,
    workspaceId: string,
    targetModel: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const record = this.library.get(voiceResourceId)
    const existing = record.voiceProfile?.bindings.find(
      (b) => b.provider === 'aliyun' && b.model === targetModel,
    )
    if (existing) return existing.externalVoiceId

    const samplePath = await this.library.originalPath(voiceResourceId)
    const sampleBuf = readFileSync(samplePath)
    const dataUri = `data:audio/wav;base64,${sampleBuf.toString('base64')}`
    const prefix = `cr${voiceResourceId.slice(0, 8)}`
    const res = await this.fetchImpl(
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
          input: {
            action: 'create_voice',
            target_model: targetModel,
            prefix,
            url: dataUri,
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
            `阿里云 CosyVoice 音色复刻失败（HTTP ${res.status}）。`,
        ),
        'voice_clone_failed',
      )
    }
    this.library.addVoiceBinding(voiceResourceId, {
      provider: 'aliyun',
      model: targetModel,
      externalVoiceId: voiceId,
      createdAt: new Date().toISOString(),
    })
    return voiceId
  }

  /** Lazily clone a saved reference voice sample on MiniMax (active vendor only). */
  private async ensureMinimaxVoiceBinding(
    voiceResourceId: string,
    apiKey: string,
    region: 'cn' | 'global',
    targetModel: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const record = this.library.get(voiceResourceId)
    const existing = record.voiceProfile?.bindings.find(
      (b) => b.provider === 'minimax',
    )
    if (existing) return existing.externalVoiceId

    const samplePath = await this.library.originalPath(voiceResourceId)
    const sampleBuf = readFileSync(samplePath)
    const base = this.minimaxBase(region)

    const form = new FormData()
    form.append('purpose', 'voice_clone')
    form.append(
      'file',
      new Blob([sampleBuf], { type: 'audio/wav' }),
      basename(samplePath),
    )
    const uploadRes = await this.fetchImpl(`${base}/v1/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal,
      body: form,
    })
    const uploadData = (await uploadRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    const fileObj = uploadData.file as Record<string, unknown> | undefined
    const fileId = fileObj?.file_id
    if (!uploadRes.ok || !fileId) {
      throw new EmperorError(
        `MiniMax 音色样本上传失败（HTTP ${uploadRes.status}）。`,
        'voice_clone_failed',
      )
    }

    const customVoiceId = `cutroom_${voiceResourceId.slice(0, 12)}`
    const cloneRes = await this.fetchImpl(`${base}/v1/voice_clone`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal,
      body: JSON.stringify({
        file_id: fileId,
        voice_id: customVoiceId,
      }),
    })
    const cloneData = (await cloneRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    const baseResp = cloneData.base_resp as Record<string, unknown> | undefined
    if (!cloneRes.ok || Number(baseResp?.status_code ?? 0) !== 0) {
      throw new EmperorError(
        String(
          baseResp?.status_msg ??
            `MiniMax 音色复刻失败（HTTP ${cloneRes.status}）。`,
        ),
        'voice_clone_failed',
      )
    }
    this.library.addVoiceBinding(voiceResourceId, {
      provider: 'minimax',
      model: targetModel,
      externalVoiceId: customVoiceId,
      createdAt: new Date().toISOString(),
    })
    return customVoiceId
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
    const voiceRecord = req.voiceResourceId
      ? this.library.get(req.voiceResourceId)
      : undefined
    const voiceName = voiceRecord?.name ?? req.voice

    // Expressive acting / laughs / zero-shot character performance via independent Seed Audio 1.5
    if (req.performance === 'expressive' && this.seedAudio.isReady()) {
      const stylePrefix = req.styleHint ? `（${req.styleHint}）` : ''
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
          bytes: outcome.tracks[0].bytes,
        }
      }
      const outcome = await this.seedAudio.generate(
        {
          mode: 'text_to_audio',
          prompt: `清晰自然人声朗读${stylePrefix}：“${text}”`,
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
        voiceName,
        bytes: outcome.tracks[0].bytes,
      }
    }

    // Strict single-vendor routing based on activeProvider
    const vendor: MediaSuiteVendorId = raw.activeProvider
    mkdirSync(this.outputDir, { recursive: true })

    if (vendor === 'aliyun') {
      const cfg = raw.aliyun
      if (!cfg.apiKey) {
        throw new EmperorError(
          '当前主力厂商为阿里云百炼，请先在「设置 › 媒体引擎」填写 DASHSCOPE_API_KEY。',
          'tts_key_missing',
        )
      }
      const useCosyVoice =
        Boolean(voiceRecord) || cfg.ttsModel.startsWith('cosyvoice')
      const model = useCosyVoice
        ? cfg.ttsModel.startsWith('cosyvoice')
          ? cfg.ttsModel
          : 'cosyvoice-v3.5-plus'
        : cfg.ttsModel
      const voice = voiceRecord
        ? await this.ensureAliyunVoiceBinding(
            voiceRecord.id,
            cfg.apiKey,
            cfg.workspaceId,
            model,
            signal,
          )
        : req.voice?.trim() || cfg.ttsVoice || 'Cherry'

      const endpoint = useCosyVoice
        ? `${this.aliyunBase(cfg.workspaceId)}/api/v1/services/audio/tts/SpeechSynthesizer`
        : `${this.aliyunBase(cfg.workspaceId)}/api/v1/services/aigc/multimodal-generation/generation`
      const res = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        signal,
        body: JSON.stringify({
          model,
          input: { text, voice },
          ...(useCosyVoice
            ? { parameters: { format: 'wav', sample_rate: 24000 } }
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
          const dl = await this.fetchImpl(audio.url, { signal })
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
        bytes: buf.length,
      }
    }

    if (vendor === 'minimax') {
      const cfg = raw.minimax
      if (!cfg.apiKey) {
        throw new EmperorError(
          '当前主力厂商为 MiniMax，请先在「设置 › 媒体引擎」填写 MiniMax API Key。',
          'tts_key_missing',
        )
      }
      const voiceId = voiceRecord
        ? await this.ensureMinimaxVoiceBinding(
            voiceRecord.id,
            cfg.apiKey,
            cfg.region,
            cfg.ttsModel,
            signal,
          )
        : req.voice?.trim() || cfg.ttsVoice || 'female-shaonv'

      const res = await this.fetchImpl(
        `${this.minimaxBase(cfg.region)}/v1/t2a_v2`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.apiKey}`,
          },
          signal,
          body: JSON.stringify({
            model: cfg.ttsModel,
            text,
            stream: false,
            voice_setting: {
              voice_id: voiceId,
              speed: 1,
              vol: 1,
              pitch: 0,
            },
            audio_setting: {
              sample_rate: 32000,
              bitrate: 128000,
              format: 'wav',
              channel: 1,
            },
          }),
        },
      )
      const body = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      const baseResp = body.base_resp as Record<string, unknown> | undefined
      const dataObj = body.data as Record<string, unknown> | undefined
      const hexAudio = typeof dataObj?.audio === 'string' ? dataObj.audio : ''
      if (!res.ok || Number(baseResp?.status_code ?? 0) !== 0 || !hexAudio) {
        throw new EmperorError(
          String(
            baseResp?.status_msg ??
              `MiniMax TTS 合成失败（HTTP ${res.status}）。`,
          ),
          'tts_failed',
        )
      }
      const buf = Buffer.from(hexAudio, 'hex')
      const outPath = join(this.outputDir, `minimax-${randomUUID()}.wav`)
      writeFileSync(outPath, buf, { mode: 0o600 })
      return {
        savedPath: outPath,
        extension: '.wav',
        provider: 'minimax_speech',
        model: cfg.ttsModel,
        voiceResourceId: voiceRecord?.id,
        voiceName: voiceRecord?.name ?? voiceId,
        bytes: buf.length,
      }
    }

    // vendor === 'volcengine'
    const vCfg = raw.volcengine
    // If a character voice sample is supplied on Volcengine and Ark key exists, use zero-shot Seed Audio 1.5 directly
    if (voiceRecord && (this.seedAudio.isReady() || vCfg.arkApiKey)) {
      const samplePath = await this.library.originalPath(voiceRecord.id)
      const outcome = await this.seedAudio.generate(
        {
          mode: 'reference_to_audio',
          prompt: `请参考 @音频1 的音色清晰自然地朗读：“${text}”`,
          referenceAudios: [{ pathOrUri: samplePath, label: voiceRecord.name }],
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
        bytes: outcome.tracks[0].bytes,
      }
    }

    // Low-cost standard narration via Doubao TTS v3 when Doubao Speech credentials are configured
    const hasDoubaoApp = Boolean(vCfg.appId && vCfg.accessToken)
    const hasDoubaoKey = Boolean(vCfg.speechApiKey)
    if (hasDoubaoApp || hasDoubaoKey) {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Api-Resource-Id': 'volc.service_type.10029',
      }
      if (vCfg.speechAuthMode === 'api_key' && hasDoubaoKey) {
        headers['X-Api-Key'] = vCfg.speechApiKey
      } else {
        headers['X-Api-App-Id'] = vCfg.appId
        headers['X-Api-Access-Key'] = vCfg.accessToken
      }
      const speaker = req.voice?.trim() || vCfg.ttsVoiceType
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
              audio_params: { format: 'wav', sample_rate: 24000 },
            },
          }),
        },
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        throw new EmperorError(
          errText.slice(0, 180) || `火山豆包 TTS 失败（HTTP ${res.status}）。`,
          'tts_failed',
        )
      }
      const rawText = await res.text()
      const chunks: Buffer[] = []
      for (const line of rawText.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const obj = JSON.parse(trimmed) as Record<string, unknown>
          if (typeof obj.data === 'string' && obj.data) {
            chunks.push(Buffer.from(obj.data, 'base64'))
          }
        } catch {
          // ignore non-JSON frames
        }
      }
      const buf = Buffer.concat(chunks)
      if (!buf.length) {
        throw new EmperorError('火山豆包 TTS 未返回音频数据。', 'tts_failed')
      }
      const outPath = join(this.outputDir, `doubao-${randomUUID()}.wav`)
      writeFileSync(outPath, buf, { mode: 0o600 })
      return {
        savedPath: outPath,
        extension: '.wav',
        provider: 'volcengine_doubao_tts',
        model: 'doubao-tts-v3',
        voiceName: speaker,
        bytes: buf.length,
      }
    }

    // Fallback inside Volcengine only: Seed Audio 1.5 text_to_audio when Ark key is present
    if (this.seedAudio.isReady()) {
      const outcome = await this.seedAudio.generate(
        {
          mode: 'text_to_audio',
          prompt: `自然清晰中文人声旁白朗读：“${text}”`,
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
        voiceName,
        bytes: outcome.tracks[0].bytes,
      }
    }

    throw new EmperorError(
      '当前主力厂商为火山引擎，请在「设置 › 媒体引擎」填写豆包语音凭据或开启 Seed Audio 1.5。',
      'tts_key_missing',
    )
  }
}
