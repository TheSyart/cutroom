/**
 * Unified 3-Provider Media Suite configuration + independent Seed Audio 1.5 Studio.
 *
 * Design guarantees:
 * 1. Alibaba Cloud DashScope (`aliyun`), Volcengine (`volcengine`), and MiniMax (`minimax`)
 *    credentials and model preferences live in ONE sealed configuration file.
 * 2. Selecting `activeProvider` strictly isolates routine Video, TTS, Voice Cloning, and ASR
 *    to that single vendor — never silently cross-mixing other cloud vendors.
 * 3. Seed Audio 1.5 (`doubao-seed-audio-1-5-261128`) is independently toggleable and
 *    automatically inherits `volcengine.arkApiKey` by default (or accepts its own Ark key).
 * 4. Automatically migrates existing keys from legacy `audio_gen_config.json` and
 *    `video_gen_config.json` on first load without data loss.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'

export type MediaSuiteVendorId = 'aliyun' | 'volcengine' | 'minimax'

export type AliyunVideoModel = 'wan2.7-t2v' | 'wan2.7-i2v' | 'wan2.6-t2v'
export type AliyunImageModel =
  'wan2.7-image-pro' | 'qwen-image-3.0-pro' | 'wanx2.1-t2i-plus'
export type AliyunTtsModel =
  | 'qwen3-tts-flash'
  | 'cosyvoice-v3.5-plus'
  | 'cosyvoice-v3.5-flash'
  | 'cosyvoice-v3'
  | 'qwen-tts'

export type VolcengineVideoModel =
  | 'doubao-seedance-2-5-260628'
  | 'doubao-seedance-2-0-260128'
  | 'doubao-seedance-2-0-fast-260128'
export type VolcengineImageModel =
  'doubao-seedream-4-0-250828' | 'doubao-seedream-3-0-t2i-250415'

export type MinimaxVideoModel =
  'MiniMax-H3' | 'MiniMax-H3-Highspeed' | 'MiniMax-H3-Lite'
export type MinimaxImageModel = 'MiniMax-H3-Image' | 'image-01'
export type MinimaxTtsModel =
  'speech-2.8-hd' | 'speech-2.8-turbo' | 'speech-2.6-hd' | 'speech-2.6-turbo'

export interface MediaSuiteConfigPublic {
  activeProvider: MediaSuiteVendorId
  offlineSpeech: boolean
  aliyun: {
    hasApiKey: boolean
    apiKeyMask: string
    workspaceId: string
    videoModel: AliyunVideoModel
    imageModel: AliyunImageModel
    ttsModel: AliyunTtsModel
    ttsVoice: string
    asrModel: string
  }
  volcengine: {
    hasArkApiKey: boolean
    arkApiKeyMask: string
    speechAuthMode: 'app_token' | 'api_key'
    appId: string
    hasAccessToken: boolean
    accessTokenMask: string
    hasSpeechApiKey: boolean
    speechApiKeyMask: string
    videoModel: VolcengineVideoModel
    videoRatio: '16:9' | '9:16' | '1:1'
    videoDuration: number
    imageModel: VolcengineImageModel
    ttsVoiceType: string
    asrResourceId: string
  }
  minimax: {
    hasApiKey: boolean
    apiKeyMask: string
    region: 'cn' | 'global'
    videoModel: MinimaxVideoModel
    videoResolution: '768P' | '2K'
    videoDuration: number
    generateAudio: boolean
    imageModel: MinimaxImageModel
    ttsModel: MinimaxTtsModel
    ttsVoice: string
    asrModel: string
  }
  seedAudio15: {
    enabled: boolean
    useVolcArkKey: boolean
    hasEffectiveKey: boolean
    effectiveKeyMask: string
    hasStandaloneKey: boolean
    standaloneKeyMask: string
    model: string
  }
}

export interface MediaSuiteConfigPatch {
  activeProvider?: MediaSuiteVendorId
  offlineSpeech?: boolean
  aliyun?: {
    apiKey?: string
    workspaceId?: string
    videoModel?: AliyunVideoModel
    imageModel?: AliyunImageModel
    ttsModel?: AliyunTtsModel
    ttsVoice?: string
    asrModel?: string
  }
  volcengine?: {
    arkApiKey?: string
    speechAuthMode?: 'app_token' | 'api_key'
    appId?: string
    accessToken?: string
    speechApiKey?: string
    videoModel?: VolcengineVideoModel
    videoRatio?: '16:9' | '9:16' | '1:1'
    videoDuration?: number
    imageModel?: VolcengineImageModel
    ttsVoiceType?: string
    asrResourceId?: string
  }
  minimax?: {
    apiKey?: string
    region?: 'cn' | 'global'
    videoModel?: MinimaxVideoModel
    videoResolution?: '768P' | '2K'
    videoDuration?: number
    generateAudio?: boolean
    imageModel?: MinimaxImageModel
    ttsModel?: MinimaxTtsModel
    ttsVoice?: string
    asrModel?: string
  }
  seedAudio15?: {
    enabled?: boolean
    useVolcArkKey?: boolean
    standaloneArkApiKey?: string
    model?: string
  }
}

export interface MediaSuiteRawConfig {
  schemaVersion: 1
  activeProvider: MediaSuiteVendorId
  offlineSpeech: boolean
  aliyun: {
    apiKey: string
    workspaceId: string
    videoModel: AliyunVideoModel
    imageModel: AliyunImageModel
    ttsModel: AliyunTtsModel
    ttsVoice: string
    asrModel: string
  }
  volcengine: {
    arkApiKey: string
    speechAuthMode: 'app_token' | 'api_key'
    appId: string
    accessToken: string
    speechApiKey: string
    videoModel: VolcengineVideoModel
    videoRatio: '16:9' | '9:16' | '1:1'
    videoDuration: number
    imageModel: VolcengineImageModel
    ttsVoiceType: string
    asrResourceId: string
  }
  minimax: {
    apiKey: string
    region: 'cn' | 'global'
    videoModel: MinimaxVideoModel
    videoResolution: '768P' | '2K'
    videoDuration: number
    generateAudio: boolean
    imageModel: MinimaxImageModel
    ttsModel: MinimaxTtsModel
    ttsVoice: string
    asrModel: string
  }
  seedAudio15: {
    enabled: boolean
    useVolcArkKey: boolean
    standaloneArkApiKey: string
    model: string
  }
}

const SUITE_CONFIG_FILE = 'media_suite_config.json'
const LEGACY_AUDIO_FILE = 'audio_gen_config.json'
const LEGACY_VIDEO_FILE = 'video_gen_config.json'
export const DEFAULT_SEED_AUDIO_MODEL = 'doubao-seed-audio-1-5-261128'

function maskSecret(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  if (s.length <= 8) return '••••••••'
  return `${s.slice(0, 4)}••••••••${s.slice(-4)}`
}

function normalizeSeedAudioModel(value?: string): string {
  const id = value?.trim()
  return !id || id === 'doubao-seed-audio-1-5' ? DEFAULT_SEED_AUDIO_MODEL : id
}

function defaultRaw(): MediaSuiteRawConfig {
  return {
    schemaVersion: 1,
    activeProvider: 'aliyun',
    offlineSpeech: false,
    aliyun: {
      apiKey: '',
      workspaceId: '',
      videoModel: 'wan2.7-t2v',
      imageModel: 'wan2.7-image-pro',
      ttsModel: 'cosyvoice-v3.5-plus',
      ttsVoice: 'Cherry',
      asrModel: 'fun-asr',
    },
    volcengine: {
      arkApiKey: '',
      speechAuthMode: 'app_token',
      appId: '',
      accessToken: '',
      speechApiKey: '',
      videoModel: 'doubao-seedance-2-5-260628',
      videoRatio: '16:9',
      videoDuration: 5,
      imageModel: 'doubao-seedream-4-0-250828',
      ttsVoiceType: 'zh_female_tianmeixiaoyuan_moon_bigtts',
      asrResourceId: 'volc.seedasr.auc',
    },
    minimax: {
      apiKey: '',
      region: 'cn',
      videoModel: 'MiniMax-H3',
      videoResolution: '768P',
      videoDuration: 6,
      generateAudio: true,
      imageModel: 'MiniMax-H3-Image',
      ttsModel: 'speech-2.8-hd',
      ttsVoice: 'female-shaonv',
      asrModel: 'asr-1.0',
    },
    seedAudio15: {
      enabled: false,
      useVolcArkKey: true,
      standaloneArkApiKey: '',
      model: DEFAULT_SEED_AUDIO_MODEL,
    },
  }
}

export class MediaSuiteConfigService {
  private readonly configPath: string
  private readonly legacyAudioPath: string
  private readonly legacyVideoPath: string

  constructor(
    private readonly stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
  ) {
    this.configPath = join(stateRoot, SUITE_CONFIG_FILE)
    this.legacyAudioPath = join(stateRoot, LEGACY_AUDIO_FILE)
    this.legacyVideoPath = join(stateRoot, LEGACY_VIDEO_FILE)
  }

  private openSecret(value: unknown, ctx: string): string {
    const raw = typeof value === 'string' ? value : ''
    if (!raw) return ''
    if (!this.sealer || !isSealedSecret(raw)) return raw
    try {
      return this.sealer.open(raw, ctx)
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

  private readLegacyMigration(): MediaSuiteRawConfig {
    const base = defaultRaw()
    let hasAliyun = false
    let hasVolc = false
    let hasMinimax = false

    if (existsSync(this.legacyAudioPath)) {
      try {
        const parsed = JSON.parse(
          readFileSync(this.legacyAudioPath, 'utf8'),
        ) as Record<string, Record<string, unknown>>
        const aliyunKey = this.openSecret(
          parsed.aliyun?.apiKey,
          `${LEGACY_AUDIO_FILE}#aliyun/apiKey`,
        )
        if (aliyunKey) {
          base.aliyun.apiKey = aliyunKey
          hasAliyun = true
        }
        if (typeof parsed.aliyun?.voice === 'string' && parsed.aliyun.voice) {
          base.aliyun.ttsVoice = parsed.aliyun.voice
        }
        const arkKey = this.openSecret(
          parsed.volcengine?.arkApiKey,
          `${LEGACY_AUDIO_FILE}#volcengine/arkApiKey`,
        )
        if (arkKey) {
          base.volcengine.arkApiKey = arkKey
          base.seedAudio15.enabled = true
          hasVolc = true
        }
        const token = this.openSecret(
          parsed.volcengine?.accessToken,
          `${LEGACY_AUDIO_FILE}#volcengine/accessToken`,
        )
        if (token) base.volcengine.accessToken = token
        if (typeof parsed.volcengine?.appId === 'string') {
          base.volcengine.appId = parsed.volcengine.appId
        }
        if (
          typeof parsed.volcengine?.voiceType === 'string' &&
          parsed.volcengine.voiceType
        ) {
          base.volcengine.ttsVoiceType = parsed.volcengine.voiceType
        }
        if (typeof parsed.volcengine?.seedAudioModel === 'string') {
          base.seedAudio15.model = normalizeSeedAudioModel(
            parsed.volcengine.seedAudioModel,
          )
        }
      } catch {
        // Ignore corrupt legacy file
      }
    }

    if (existsSync(this.legacyVideoPath)) {
      try {
        const parsed = JSON.parse(
          readFileSync(this.legacyVideoPath, 'utf8'),
        ) as Record<string, Record<string, unknown>>
        const mmKey = this.openSecret(
          parsed.minimax?.apiKey,
          `${LEGACY_VIDEO_FILE}#minimax/apiKey`,
        )
        if (mmKey) {
          base.minimax.apiKey = mmKey
          hasMinimax = true
        }
        if (
          parsed.minimax?.model === 'MiniMax-H3' ||
          parsed.minimax?.model === 'MiniMax-H3-Highspeed' ||
          parsed.minimax?.model === 'MiniMax-H3-Lite'
        ) {
          base.minimax.videoModel = parsed.minimax.model
        }
        const sdKey = this.openSecret(
          parsed.seedance?.apiKey,
          `${LEGACY_VIDEO_FILE}#seedance/apiKey`,
        )
        if (sdKey && !base.volcengine.arkApiKey) {
          base.volcengine.arkApiKey = sdKey
          base.seedAudio15.enabled = true
          hasVolc = true
        }
        if (
          parsed.seedance?.model === 'doubao-seedance-2-5-260628' ||
          parsed.seedance?.model === 'doubao-seedance-2-0-260128' ||
          parsed.seedance?.model === 'doubao-seedance-2-0-fast-260128'
        ) {
          base.volcengine.videoModel = parsed.seedance.model
        }
      } catch {
        // Ignore corrupt legacy file
      }
    }

    if (hasAliyun) base.activeProvider = 'aliyun'
    else if (hasVolc) base.activeProvider = 'volcengine'
    else if (hasMinimax) base.activeProvider = 'minimax'

    return base
  }

  loadRaw(): MediaSuiteRawConfig {
    if (!existsSync(this.configPath)) {
      return this.readLegacyMigration()
    }
    const base = defaultRaw()
    try {
      const parsed = JSON.parse(
        readFileSync(this.configPath, 'utf8'),
      ) as Partial<MediaSuiteRawConfig>
      const active = parsed.activeProvider
      return {
        schemaVersion: 1,
        activeProvider:
          active === 'aliyun' || active === 'volcengine' || active === 'minimax'
            ? active
            : base.activeProvider,
        offlineSpeech: Boolean(parsed.offlineSpeech),
        aliyun: {
          ...base.aliyun,
          ...(parsed.aliyun ?? {}),
          apiKey: this.openSecret(
            parsed.aliyun?.apiKey,
            `${SUITE_CONFIG_FILE}#aliyun/apiKey`,
          ),
        },
        volcengine: {
          ...base.volcengine,
          ...(parsed.volcengine ?? {}),
          arkApiKey: this.openSecret(
            parsed.volcengine?.arkApiKey,
            `${SUITE_CONFIG_FILE}#volcengine/arkApiKey`,
          ),
          accessToken: this.openSecret(
            parsed.volcengine?.accessToken,
            `${SUITE_CONFIG_FILE}#volcengine/accessToken`,
          ),
          speechApiKey: this.openSecret(
            parsed.volcengine?.speechApiKey,
            `${SUITE_CONFIG_FILE}#volcengine/speechApiKey`,
          ),
        },
        minimax: {
          ...base.minimax,
          ...(parsed.minimax ?? {}),
          apiKey: this.openSecret(
            parsed.minimax?.apiKey,
            `${SUITE_CONFIG_FILE}#minimax/apiKey`,
          ),
        },
        seedAudio15: {
          ...base.seedAudio15,
          ...(parsed.seedAudio15 ?? {}),
          model: normalizeSeedAudioModel(parsed.seedAudio15?.model),
          standaloneArkApiKey: this.openSecret(
            parsed.seedAudio15?.standaloneArkApiKey,
            `${SUITE_CONFIG_FILE}#seedAudio15/standaloneArkApiKey`,
          ),
        },
      }
    } catch {
      return base
    }
  }

  resolveSeedAudioArkKey(raw = this.loadRaw()): string {
    if (raw.seedAudio15.useVolcArkKey && raw.volcengine.arkApiKey) {
      return raw.volcengine.arkApiKey
    }
    return raw.seedAudio15.standaloneArkApiKey || raw.volcengine.arkApiKey || ''
  }

  isSeedAudioReady(raw = this.loadRaw()): boolean {
    return raw.seedAudio15.enabled && Boolean(this.resolveSeedAudioArkKey(raw))
  }

  getPublicConfig(): MediaSuiteConfigPublic {
    const cfg = this.loadRaw()
    const effectiveSeedKey = this.resolveSeedAudioArkKey(cfg)
    return {
      activeProvider: cfg.activeProvider,
      offlineSpeech: cfg.offlineSpeech,
      aliyun: {
        hasApiKey: Boolean(cfg.aliyun.apiKey),
        apiKeyMask: maskSecret(cfg.aliyun.apiKey),
        workspaceId: cfg.aliyun.workspaceId,
        videoModel: cfg.aliyun.videoModel,
        imageModel: cfg.aliyun.imageModel,
        ttsModel: cfg.aliyun.ttsModel,
        ttsVoice: cfg.aliyun.ttsVoice,
        asrModel: cfg.aliyun.asrModel,
      },
      volcengine: {
        hasArkApiKey: Boolean(cfg.volcengine.arkApiKey),
        arkApiKeyMask: maskSecret(cfg.volcengine.arkApiKey),
        speechAuthMode: cfg.volcengine.speechAuthMode,
        appId: cfg.volcengine.appId,
        hasAccessToken: Boolean(cfg.volcengine.accessToken),
        accessTokenMask: maskSecret(cfg.volcengine.accessToken),
        hasSpeechApiKey: Boolean(cfg.volcengine.speechApiKey),
        speechApiKeyMask: maskSecret(cfg.volcengine.speechApiKey),
        videoModel: cfg.volcengine.videoModel,
        videoRatio: cfg.volcengine.videoRatio,
        videoDuration: cfg.volcengine.videoDuration,
        imageModel: cfg.volcengine.imageModel,
        ttsVoiceType: cfg.volcengine.ttsVoiceType,
        asrResourceId: cfg.volcengine.asrResourceId,
      },
      minimax: {
        hasApiKey: Boolean(cfg.minimax.apiKey),
        apiKeyMask: maskSecret(cfg.minimax.apiKey),
        region: cfg.minimax.region,
        videoModel: cfg.minimax.videoModel,
        videoResolution: cfg.minimax.videoResolution,
        videoDuration: cfg.minimax.videoDuration,
        generateAudio: cfg.minimax.generateAudio,
        imageModel: cfg.minimax.imageModel,
        ttsModel: cfg.minimax.ttsModel,
        ttsVoice: cfg.minimax.ttsVoice,
        asrModel: cfg.minimax.asrModel,
      },
      seedAudio15: {
        enabled: cfg.seedAudio15.enabled,
        useVolcArkKey: cfg.seedAudio15.useVolcArkKey,
        hasEffectiveKey: Boolean(effectiveSeedKey),
        effectiveKeyMask: maskSecret(effectiveSeedKey),
        hasStandaloneKey: Boolean(cfg.seedAudio15.standaloneArkApiKey),
        standaloneKeyMask: maskSecret(cfg.seedAudio15.standaloneArkApiKey),
        model: cfg.seedAudio15.model,
      },
    }
  }

  saveConfig(patch: MediaSuiteConfigPatch): MediaSuiteConfigPublic {
    const cur = this.loadRaw()
    const next: MediaSuiteRawConfig = {
      schemaVersion: 1,
      activeProvider: patch.activeProvider ?? cur.activeProvider,
      offlineSpeech: patch.offlineSpeech ?? cur.offlineSpeech,
      aliyun: {
        ...cur.aliyun,
        ...(patch.aliyun ?? {}),
        apiKey:
          patch.aliyun?.apiKey !== undefined
            ? patch.aliyun.apiKey.trim()
            : cur.aliyun.apiKey,
        workspaceId:
          patch.aliyun?.workspaceId !== undefined
            ? patch.aliyun.workspaceId.trim()
            : cur.aliyun.workspaceId,
      },
      volcengine: {
        ...cur.volcengine,
        ...(patch.volcengine ?? {}),
        arkApiKey:
          patch.volcengine?.arkApiKey !== undefined
            ? patch.volcengine.arkApiKey.trim()
            : cur.volcengine.arkApiKey,
        appId:
          patch.volcengine?.appId !== undefined
            ? patch.volcengine.appId.trim()
            : cur.volcengine.appId,
        accessToken:
          patch.volcengine?.accessToken !== undefined
            ? patch.volcengine.accessToken.trim()
            : cur.volcengine.accessToken,
        speechApiKey:
          patch.volcengine?.speechApiKey !== undefined
            ? patch.volcengine.speechApiKey.trim()
            : cur.volcengine.speechApiKey,
      },
      minimax: {
        ...cur.minimax,
        ...(patch.minimax ?? {}),
        apiKey:
          patch.minimax?.apiKey !== undefined
            ? patch.minimax.apiKey.trim()
            : cur.minimax.apiKey,
      },
      seedAudio15: {
        ...cur.seedAudio15,
        ...(patch.seedAudio15 ?? {}),
        model: normalizeSeedAudioModel(
          patch.seedAudio15?.model ?? cur.seedAudio15.model,
        ),
        standaloneArkApiKey:
          patch.seedAudio15?.standaloneArkApiKey !== undefined
            ? patch.seedAudio15.standaloneArkApiKey.trim()
            : cur.seedAudio15.standaloneArkApiKey,
      },
    }

    const persisted: MediaSuiteRawConfig = {
      ...next,
      aliyun: {
        ...next.aliyun,
        apiKey: this.sealSecret(
          next.aliyun.apiKey,
          `${SUITE_CONFIG_FILE}#aliyun/apiKey`,
        ),
      },
      volcengine: {
        ...next.volcengine,
        arkApiKey: this.sealSecret(
          next.volcengine.arkApiKey,
          `${SUITE_CONFIG_FILE}#volcengine/arkApiKey`,
        ),
        accessToken: this.sealSecret(
          next.volcengine.accessToken,
          `${SUITE_CONFIG_FILE}#volcengine/accessToken`,
        ),
        speechApiKey: this.sealSecret(
          next.volcengine.speechApiKey,
          `${SUITE_CONFIG_FILE}#volcengine/speechApiKey`,
        ),
      },
      minimax: {
        ...next.minimax,
        apiKey: this.sealSecret(
          next.minimax.apiKey,
          `${SUITE_CONFIG_FILE}#minimax/apiKey`,
        ),
      },
      seedAudio15: {
        ...next.seedAudio15,
        standaloneArkApiKey: this.sealSecret(
          next.seedAudio15.standaloneArkApiKey,
          `${SUITE_CONFIG_FILE}#seedAudio15/standaloneArkApiKey`,
        ),
      },
    }

    mkdirSync(dirname(this.configPath), { recursive: true })
    durableReplaceSync(
      this.configPath,
      `${JSON.stringify(persisted, null, 2)}\n`,
    )
    return this.getPublicConfig()
  }
}
