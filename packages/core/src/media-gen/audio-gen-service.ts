/**
 * Standalone Audio / TTS Generation capability plumbing:
 * 1. Alibaba DashScope (`qwen-tts` / `cosyvoice-v3`) — single Bearer API Key REST
 * 2. ByteDance VolcEngine Doubao TTS v3 (`openspeech.bytedance.com/api/v3/tts/unidirectional`)
 * 3. ByteDance VolcEngine Ark Seed Audio 1.5 adapter (Ark API Key + model endpoint)
 *
 * IMPORTANT SCOPE BOUNDARY:
 * Intentionally isolated from Cutroom Agent / EditRun / MCP tool registries.
 * Used strictly for independent configuration and test synthesis in Settings › 音频.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'

export type AudioGenProviderId =
  | 'aliyun_dashscope_tts'
  | 'volcengine_doubao_tts'
  | 'volcengine_seed_audio'

export interface AudioGenConfigPublic {
  aliyun: {
    hasApiKey: boolean
    apiKeyMask: string
    model: 'qwen-tts' | 'qwen3-tts-flash' | 'cosyvoice-v3'
    voice: string
  }
  volcengine: {
    mode: 'doubao_tts_v3' | 'seed_audio_1_5'
    appId: string
    hasAccessToken: boolean
    accessTokenMask: string
    voiceType: string
    hasArkApiKey: boolean
    arkApiKeyMask: string
    seedAudioModel: string
  }
}

export interface AudioGenConfigPatch {
  aliyun?: {
    apiKey?: string
    model?: AudioGenConfigPublic['aliyun']['model']
    voice?: string
  }
  volcengine?: {
    mode?: AudioGenConfigPublic['volcengine']['mode']
    appId?: string
    accessToken?: string
    voiceType?: string
    arkApiKey?: string
    seedAudioModel?: string
  }
}

export interface AudioGenTestRequest {
  provider: AudioGenProviderId
  text?: string
}

export interface AudioGenTestOutcome {
  ok: boolean
  provider: AudioGenProviderId
  savedPath: string | null
  audioUrl: string | null
  bytes: number
  message: string
}

interface StoredAudioGenConfig {
  schemaVersion: 1
  aliyun: {
    apiKey: string
    model: AudioGenConfigPublic['aliyun']['model']
    voice: string
  }
  volcengine: {
    mode: AudioGenConfigPublic['volcengine']['mode']
    appId: string
    accessToken: string
    voiceType: string
    arkApiKey: string
    seedAudioModel: string
  }
}

const AUDIO_GEN_CONFIG_FILE = 'audio_gen_config.json'

function maskKey(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  if (s.length <= 8) return '••••••••'
  return `${s.slice(0, 4)}••••••••${s.slice(-4)}`
}

function defaultStored(): StoredAudioGenConfig {
  return {
    schemaVersion: 1,
    aliyun: {
      apiKey: '',
      model: 'qwen-tts',
      voice: 'Cherry',
    },
    volcengine: {
      mode: 'doubao_tts_v3',
      appId: '',
      accessToken: '',
      voiceType: 'zh_female_tianmeixiaoyuan_moon_bigtts',
      arkApiKey: '',
      seedAudioModel: 'doubao-seed-audio-1-5',
    },
  }
}

export class AudioGenService {
  private readonly configPath: string
  private readonly outputDir: string

  constructor(
    stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.configPath = join(stateRoot, AUDIO_GEN_CONFIG_FILE)
    this.outputDir = join(stateRoot, 'media-gen', 'audio')
  }

  private openSecret(value: string, ctx: string): string {
    if (!value) return ''
    if (!this.sealer || !isSealedSecret(value)) return value
    try {
      return this.sealer.open(value, ctx)
    } catch {
      return ''
    }
  }

  private sealSecret(value: string, ctx: string): string {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (!this.sealer) return trimmed
    return this.sealer.seal(trimmed, ctx)
  }

  private loadRaw(): StoredAudioGenConfig {
    const base = defaultStored()
    if (!existsSync(this.configPath)) return base
    try {
      const parsed = JSON.parse(
        readFileSync(this.configPath, 'utf8'),
      ) as Partial<StoredAudioGenConfig>
      return {
        schemaVersion: 1,
        aliyun: {
          ...base.aliyun,
          ...(parsed.aliyun ?? {}),
          apiKey: this.openSecret(
            String(parsed.aliyun?.apiKey ?? ''),
            `${AUDIO_GEN_CONFIG_FILE}#aliyun/apiKey`,
          ),
        },
        volcengine: {
          ...base.volcengine,
          ...(parsed.volcengine ?? {}),
          accessToken: this.openSecret(
            String(parsed.volcengine?.accessToken ?? ''),
            `${AUDIO_GEN_CONFIG_FILE}#volcengine/accessToken`,
          ),
          arkApiKey: this.openSecret(
            String(parsed.volcengine?.arkApiKey ?? ''),
            `${AUDIO_GEN_CONFIG_FILE}#volcengine/arkApiKey`,
          ),
        },
      }
    } catch {
      return base
    }
  }

  getPublicConfig(): AudioGenConfigPublic {
    const cfg = this.loadRaw()
    return {
      aliyun: {
        hasApiKey: Boolean(cfg.aliyun.apiKey),
        apiKeyMask: maskKey(cfg.aliyun.apiKey),
        model: cfg.aliyun.model,
        voice: cfg.aliyun.voice,
      },
      volcengine: {
        mode: cfg.volcengine.mode,
        appId: cfg.volcengine.appId,
        hasAccessToken: Boolean(cfg.volcengine.accessToken),
        accessTokenMask: maskKey(cfg.volcengine.accessToken),
        voiceType: cfg.volcengine.voiceType,
        hasArkApiKey: Boolean(cfg.volcengine.arkApiKey),
        arkApiKeyMask: maskKey(cfg.volcengine.arkApiKey),
        seedAudioModel: cfg.volcengine.seedAudioModel,
      },
    }
  }

  saveConfig(patch: AudioGenConfigPatch): AudioGenConfigPublic {
    const cur = this.loadRaw()
    const next: StoredAudioGenConfig = {
      schemaVersion: 1,
      aliyun: {
        ...cur.aliyun,
        ...(patch.aliyun ?? {}),
        apiKey:
          patch.aliyun?.apiKey !== undefined
            ? patch.aliyun.apiKey.trim()
            : cur.aliyun.apiKey,
      },
      volcengine: {
        ...cur.volcengine,
        ...(patch.volcengine ?? {}),
        appId:
          patch.volcengine?.appId !== undefined
            ? patch.volcengine.appId.trim()
            : cur.volcengine.appId,
        accessToken:
          patch.volcengine?.accessToken !== undefined
            ? patch.volcengine.accessToken.trim()
            : cur.volcengine.accessToken,
        arkApiKey:
          patch.volcengine?.arkApiKey !== undefined
            ? patch.volcengine.arkApiKey.trim()
            : cur.volcengine.arkApiKey,
      },
    }
    const persisted: StoredAudioGenConfig = {
      schemaVersion: 1,
      aliyun: {
        ...next.aliyun,
        apiKey: this.sealSecret(
          next.aliyun.apiKey,
          `${AUDIO_GEN_CONFIG_FILE}#aliyun/apiKey`,
        ),
      },
      volcengine: {
        ...next.volcengine,
        accessToken: this.sealSecret(
          next.volcengine.accessToken,
          `${AUDIO_GEN_CONFIG_FILE}#volcengine/accessToken`,
        ),
        arkApiKey: this.sealSecret(
          next.volcengine.arkApiKey,
          `${AUDIO_GEN_CONFIG_FILE}#volcengine/arkApiKey`,
        ),
      },
    }
    mkdirSync(dirname(this.configPath), { recursive: true })
    durableReplaceSync(this.configPath, `${JSON.stringify(persisted, null, 2)}\n`)
    return this.getPublicConfig()
  }

  async testSynthesize(req: AudioGenTestRequest): Promise<AudioGenTestOutcome> {
    const cfg = this.loadRaw()
    const text = req.text?.trim() || '你好，这是 Cutroom 音频合成通道试听测试。'

    if (req.provider === 'aliyun_dashscope_tts') {
      if (!cfg.aliyun.apiKey) {
        return {
          ok: false,
          provider: req.provider,
          savedPath: null,
          audioUrl: null,
          bytes: 0,
          message: '请先填入阿里云百炼 DASHSCOPE_API_KEY。',
        }
      }
      try {
        const res = await this.fetchImpl(
          'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${cfg.aliyun.apiKey}`,
            },
            body: JSON.stringify({
              model: cfg.aliyun.model,
              input: { text, voice: cfg.aliyun.voice },
            }),
          },
        )
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
        const output = data.output as Record<string, unknown> | undefined
        const audio = output?.audio as Record<string, unknown> | undefined
        const audioUrl = typeof audio?.url === 'string' ? audio.url : null
        const audioB64 = typeof audio?.data === 'string' ? audio.data : null
        if (!res.ok || (!audioUrl && !audioB64)) {
          return {
            ok: false,
            provider: req.provider,
            savedPath: null,
            audioUrl: null,
            bytes: 0,
            message:
              String(data.message ?? '') ||
              `阿里云百炼 TTS 合成失败 (HTTP ${res.status})`,
          }
        }
        let savedPath: string | null = null
        let bytes = 0
        mkdirSync(this.outputDir, { recursive: true })
        const outPath = join(this.outputDir, `dashscope-${Date.now()}.wav`)
        if (audioB64) {
          const buf = Buffer.from(audioB64, 'base64')
          writeFileSync(outPath, buf)
          savedPath = outPath
          bytes = buf.length
        } else if (audioUrl) {
          const dl = await this.fetchImpl(audioUrl).catch(() => null)
          if (dl?.ok) {
            const buf = Buffer.from(await dl.arrayBuffer())
            writeFileSync(outPath, buf)
            savedPath = outPath
            bytes = buf.length
          }
        }
        return {
          ok: true,
          provider: req.provider,
          savedPath,
          audioUrl,
          bytes,
          message: `百炼 ${cfg.aliyun.model} 合成成功${bytes ? `（${(bytes / 1024).toFixed(1)} KB）` : ''}`,
        }
      } catch (err) {
        return {
          ok: false,
          provider: req.provider,
          savedPath: null,
          audioUrl: null,
          bytes: 0,
          message: err instanceof Error ? err.message : String(err),
        }
      }
    }

    if (req.provider === 'volcengine_doubao_tts') {
      if (!cfg.volcengine.appId || !cfg.volcengine.accessToken) {
        return {
          ok: false,
          provider: req.provider,
          savedPath: null,
          audioUrl: null,
          bytes: 0,
          message: '请先填入火山引擎豆包语音 AppID 与 Access Token。',
        }
      }
      try {
        const res = await this.fetchImpl(
          'https://openspeech.bytedance.com/api/v3/tts/unidirectional',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Api-App-Id': cfg.volcengine.appId,
              'X-Api-Access-Key': cfg.volcengine.accessToken,
              'X-Api-Resource-Id': 'volc.service_type.10029',
            },
            body: JSON.stringify({
              user: { uid: 'cutroom-test' },
              req_params: {
                text,
                speaker: cfg.volcengine.voiceType,
                audio_params: { format: 'mp3', sample_rate: 24000 },
              },
            }),
          },
        )
        if (!res.ok) {
          const errText = await res.text().catch(() => '')
          return {
            ok: false,
            provider: req.provider,
            savedPath: null,
            audioUrl: null,
            bytes: 0,
            message: errText.slice(0, 180) || `豆包 TTS 失败 (HTTP ${res.status})`,
          }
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
            // Ignore non-JSON frames.
          }
        }
        const buf = Buffer.concat(chunks)
        mkdirSync(this.outputDir, { recursive: true })
        const outPath = join(this.outputDir, `doubao-${Date.now()}.mp3`)
        if (buf.length > 0) writeFileSync(outPath, buf)
        return {
          ok: buf.length > 0,
          provider: req.provider,
          savedPath: buf.length > 0 ? outPath : null,
          audioUrl: null,
          bytes: buf.length,
          message:
            buf.length > 0
              ? `火山豆包 TTS 合成成功（${(buf.length / 1024).toFixed(1)} KB）`
              : '火山豆包 TTS 未返回音频数据，请检查音色与 Resource-Id 权限。',
        }
      } catch (err) {
        return {
          ok: false,
          provider: req.provider,
          savedPath: null,
          audioUrl: null,
          bytes: 0,
          message: err instanceof Error ? err.message : String(err),
        }
      }
    }

    // VolcEngine Ark Seed Audio 1.5 adapter
    if (!cfg.volcengine.arkApiKey) {
      return {
        ok: false,
        provider: req.provider,
        savedPath: null,
        audioUrl: null,
        bytes: 0,
        message: '请先填入火山方舟 ARK API Key。',
      }
    }
    try {
      const res = await this.fetchImpl(
        'https://ark.cn-beijing.volces.com/api/v3/audio/speech',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.volcengine.arkApiKey}`,
          },
          body: JSON.stringify({
            model: cfg.volcengine.seedAudioModel,
            input: text,
            voice: cfg.volcengine.voiceType,
            response_format: 'mp3',
          }),
        },
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        return {
          ok: false,
          provider: req.provider,
          savedPath: null,
          audioUrl: null,
          bytes: 0,
          message:
            errText.slice(0, 180) ||
            `Seed Audio 1.5 请求失败 (HTTP ${res.status})`,
        }
      }
      const buf = Buffer.from(await res.arrayBuffer())
      mkdirSync(this.outputDir, { recursive: true })
      const outPath = join(this.outputDir, `seed-audio-${Date.now()}.mp3`)
      writeFileSync(outPath, buf)
      return {
        ok: true,
        provider: req.provider,
        savedPath: outPath,
        audioUrl: null,
        bytes: buf.length,
        message: `火山方舟 Seed Audio 1.5 合成成功（${(buf.length / 1024).toFixed(1)} KB）`,
      }
    } catch (err) {
      return {
        ok: false,
        provider: req.provider,
        savedPath: null,
        audioUrl: null,
        bytes: 0,
        message: err instanceof Error ? err.message : String(err),
      }
    }
  }
}
