/**
 * Unified Dual-Cloud Media Suite configuration (`aliyun` + `volcengine`) +
 * independent Seed Audio 1.5 Studio (`doubao-seed-audio-1-5-261128`).
 *
 * Design guarantees:
 * 1. Alibaba Cloud Bailian (`aliyun`) and Volcengine (`volcengine`) credentials live
 *    in ONE sealed configuration file (`media_suite_config.json`).
 * 2. Credentials are entered once; each capability (`video`, `tts`, `asr`) routes
 *    independently across the two clouds (allowing e.g. Volcengine TTS/Video +
 *    Aliyun ASR + ACP Image).
 * 3. `defaultVoiceResourceId` stays bidirectionally synced with Global Resource Library.
 * 4. Seed Audio 1.5 automatically inherits `volcengine.arkApiKey` by default.
 * 5. Legacy `minimax` or `offlineSpeech` values on disk migrate smoothly without error.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { FUN_ASR_KEY_CONTEXT } from '../editing/analysis/config'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'

export type MediaSuiteVendorId = 'aliyun' | 'volcengine'

export type AliyunRegion = 'cn-beijing' | 'ap-southeast-1'

export type AliyunVideoModel =
  | 'wan3.0-video'
  | 'wan3.0-video-prime'
  | 'happywan'
  | 'happywan-prime'
  | 'wan2.7-t2v'
  | 'wan2.7-i2v'
  | 'wan2.6-t2v'

export type AliyunImageModel =
  | 'qwen-image-3.0-pro'
  | 'qwen-image-3.0'
  | 'wan2.7-image-pro'
  | 'wanx2.1-t2i-plus'

export type AliyunTtsModel =
  | 'qwen-audio-3.1-tts-plus'
  | 'qwen-audio-3.1-tts-flash'
  | 'qwen-audio-3.0-tts-plus'
  | 'qwen3-tts-flash'
  | 'cosyvoice-v3.5-plus'
  | 'cosyvoice-v3.5-flash'
  | 'cosyvoice-v3'
  | 'qwen-tts'

export type AliyunAsrModel = 'qwen-audio-3.1-asr-flash-filetrans' | 'fun-asr'

export const DEFAULT_ALIYUN_VOICE_CLONE_MODEL: AliyunTtsModel =
  'qwen-audio-3.1-tts-plus'
export const DEFAULT_ALIYUN_ASR_MODEL: AliyunAsrModel =
  'qwen-audio-3.1-asr-flash-filetrans'
export const DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID = 'seed-icl-2.0'
export const DEFAULT_VOLC_TTS_RESOURCE_ID = 'seed-tts-2.0'
export const DEFAULT_VOLC_ASR_RESOURCE_ID = 'volc.seedasr.auc'

export type VolcengineVideoModel =
  | 'doubao-seedance-2-5'
  | 'doubao-seedance-2-5-flash'
  | 'doubao-seedance-2-0'
  | 'doubao-seedance-2-5-260628'
  | 'doubao-seedance-2-0-260128'
  | 'doubao-seedance-2-0-fast-260128'

export type VolcengineImageModel =
  | 'doubao-seedream-5-5'
  | 'doubao-seedream-5-0-pro'
  | 'doubao-seedream-5-0-flash'
  | 'doubao-seedream-4-0-250828'
  | 'doubao-seedream-3-0-t2i-250415'

export interface MediaSuiteRouting {
  videoProvider: MediaSuiteVendorId
  ttsProvider: MediaSuiteVendorId
  asrProvider: MediaSuiteVendorId
}

export interface MediaSuiteConfigPublic {
  activeProvider: MediaSuiteVendorId
  routing: MediaSuiteRouting
  defaultVoiceResourceId: string
  /** Always false (local offline speech engines removed); kept for backward read compatibility. */
  offlineSpeech: false
  aliyun: {
    hasApiKey: boolean
    apiKeyMask: string
    workspaceId: string
    region: AliyunRegion
    videoModel: AliyunVideoModel
    imageModel: AliyunImageModel
    ttsModel: AliyunTtsModel
    ttsVoice: string
    asrModel: AliyunAsrModel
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
  routing?: Partial<MediaSuiteRouting>
  defaultVoiceResourceId?: string
  /** Ignored (local offline speech removed). */
  offlineSpeech?: boolean
  aliyun?: {
    apiKey?: string
    workspaceId?: string
    region?: AliyunRegion
    videoModel?: AliyunVideoModel
    imageModel?: AliyunImageModel
    ttsModel?: AliyunTtsModel
    ttsVoice?: string
    asrModel?: AliyunAsrModel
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
  seedAudio15?: {
    enabled?: boolean
    useVolcArkKey?: boolean
    standaloneArkApiKey?: string
    model?: string
  }
}

export interface MediaSuiteRawConfig {
  schemaVersion: 2
  activeProvider: MediaSuiteVendorId
  routing: MediaSuiteRouting
  defaultVoiceResourceId: string
  offlineSpeech: false
  aliyun: {
    apiKey: string
    workspaceId: string
    region: AliyunRegion
    videoModel: AliyunVideoModel
    imageModel: AliyunImageModel
    ttsModel: AliyunTtsModel
    ttsVoice: string
    asrModel: AliyunAsrModel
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
  seedAudio15: {
    enabled: boolean
    useVolcArkKey: boolean
    standaloneArkApiKey: string
    model: string
  }
}

export interface MediaSuiteConnectionTestResult {
  ok: boolean
  target: 'aliyun' | 'volcengine_ark' | 'volcengine_speech'
  latencyMs: number
  message: string
}

const SUITE_CONFIG_FILE = 'media_suite_config.json'
const LEGACY_AUDIO_FILE = 'audio_gen_config.json'
const LEGACY_VIDEO_FILE = 'video_gen_config.json'
const LEGACY_ANALYSIS_FILE = 'video-analysis.json'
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

function normalizeVendor(
  value: unknown,
  fallback: MediaSuiteVendorId,
): MediaSuiteVendorId {
  return value === 'aliyun' || value === 'volcengine' ? value : fallback
}

function normalizeAliyunAsrModel(value: unknown): AliyunAsrModel {
  return value === 'fun-asr' ? 'fun-asr' : DEFAULT_ALIYUN_ASR_MODEL
}

function defaultRaw(): MediaSuiteRawConfig {
  return {
    schemaVersion: 2,
    activeProvider: 'volcengine',
    routing: {
      videoProvider: 'volcengine',
      ttsProvider: 'volcengine',
      asrProvider: 'aliyun',
    },
    defaultVoiceResourceId: '',
    offlineSpeech: false,
    aliyun: {
      apiKey: '',
      workspaceId: '',
      region: 'cn-beijing',
      videoModel: 'wan3.0-video',
      imageModel: 'qwen-image-3.0-pro',
      ttsModel: DEFAULT_ALIYUN_VOICE_CLONE_MODEL,
      ttsVoice: '',
      asrModel: DEFAULT_ALIYUN_ASR_MODEL,
    },
    volcengine: {
      arkApiKey: '',
      speechAuthMode: 'api_key',
      appId: '',
      accessToken: '',
      speechApiKey: '',
      videoModel: 'doubao-seedance-2-5',
      videoRatio: '16:9',
      videoDuration: 5,
      imageModel: 'doubao-seedream-5-5',
      ttsVoiceType: '',
      asrResourceId: DEFAULT_VOLC_ASR_RESOURCE_ID,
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
  private readonly legacyAnalysisPath: string

  constructor(
    private readonly stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.configPath = join(stateRoot, SUITE_CONFIG_FILE)
    this.legacyAudioPath = join(stateRoot, LEGACY_AUDIO_FILE)
    this.legacyVideoPath = join(stateRoot, LEGACY_VIDEO_FILE)
    this.legacyAnalysisPath = join(stateRoot, LEGACY_ANALYSIS_FILE)
  }

  private readLegacyAnalysisAliyunKey(): string {
    if (!existsSync(this.legacyAnalysisPath)) return ''
    try {
      const parsed = JSON.parse(
        readFileSync(this.legacyAnalysisPath, 'utf8'),
      ) as Record<string, unknown>
      const sealed = parsed.sealedFunAsrKey
      if (typeof sealed === 'string' && sealed.trim()) {
        const opened = this.openSecret(sealed, FUN_ASR_KEY_CONTEXT)
        if (opened.trim()) return opened.trim()
      }
      const plain = parsed.funAsrApiKey
      if (typeof plain === 'string' && plain.trim()) {
        return plain.trim()
      }
    } catch {
      // Ignore corrupt legacy video-analysis.json
    }
    return ''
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
        if (token) {
          base.volcengine.accessToken = token
          base.volcengine.speechAuthMode = 'app_token'
        }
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
          parsed.seedance?.model === 'doubao-seedance-2-5' ||
          parsed.seedance?.model === 'doubao-seedance-2-5-flash' ||
          parsed.seedance?.model === 'doubao-seedance-2-0' ||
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

    if (!base.aliyun.apiKey) {
      const analysisKey = this.readLegacyAnalysisAliyunKey()
      if (analysisKey) {
        base.aliyun.apiKey = analysisKey
        hasAliyun = true
      }
    }

    const active: MediaSuiteVendorId = hasAliyun
      ? 'aliyun'
      : hasVolc
        ? 'volcengine'
        : 'volcengine'
    base.activeProvider = active
    base.routing = {
      videoProvider: hasVolc ? 'volcengine' : hasAliyun ? 'aliyun' : active,
      ttsProvider: hasVolc ? 'volcengine' : hasAliyun ? 'aliyun' : active,
      asrProvider: hasAliyun ? 'aliyun' : hasVolc ? 'volcengine' : active,
    }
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
      ) as Partial<MediaSuiteRawConfig> & { activeProvider?: unknown }
      const openedAliyunKey = this.openSecret(
        parsed.aliyun?.apiKey,
        `${SUITE_CONFIG_FILE}#aliyun/apiKey`,
      )
      const resolvedAliyunKey =
        openedAliyunKey || this.readLegacyAnalysisAliyunKey()
      const openedVolcArkKey = this.openSecret(
        parsed.volcengine?.arkApiKey,
        `${SUITE_CONFIG_FILE}#volcengine/arkApiKey`,
      )
      const openedVolcSpeechKey = this.openSecret(
        parsed.volcengine?.speechApiKey,
        `${SUITE_CONFIG_FILE}#volcengine/speechApiKey`,
      )
      const openedVolcToken = this.openSecret(
        parsed.volcengine?.accessToken,
        `${SUITE_CONFIG_FILE}#volcengine/accessToken`,
      )
      const fallbackActive: MediaSuiteVendorId =
        openedVolcArkKey || openedVolcSpeechKey || openedVolcToken
          ? 'volcengine'
          : resolvedAliyunKey
            ? 'aliyun'
            : 'volcengine'
      const active = normalizeVendor(parsed.activeProvider, fallbackActive)
      const rawRouting = parsed.routing
      const routing: MediaSuiteRouting = {
        videoProvider: normalizeVendor(rawRouting?.videoProvider, active),
        ttsProvider: normalizeVendor(rawRouting?.ttsProvider, active),
        asrProvider: normalizeVendor(
          rawRouting?.asrProvider,
          rawRouting ? active : resolvedAliyunKey ? 'aliyun' : active,
        ),
      }
      const region: AliyunRegion =
        parsed.aliyun?.region === 'ap-southeast-1'
          ? 'ap-southeast-1'
          : 'cn-beijing'

      return {
        schemaVersion: 2,
        activeProvider: active,
        routing,
        defaultVoiceResourceId:
          typeof parsed.defaultVoiceResourceId === 'string'
            ? parsed.defaultVoiceResourceId.trim()
            : '',
        offlineSpeech: false,
        aliyun: {
          ...base.aliyun,
          ...(parsed.aliyun ?? {}),
          region,
          apiKey: resolvedAliyunKey,
          asrModel: normalizeAliyunAsrModel(parsed.aliyun?.asrModel),
        },
        volcengine: {
          ...base.volcengine,
          ...(parsed.volcengine ?? {}),
          arkApiKey: openedVolcArkKey,
          accessToken: openedVolcToken,
          speechApiKey: openedVolcSpeechKey,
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
      routing: { ...cfg.routing },
      defaultVoiceResourceId: cfg.defaultVoiceResourceId,
      offlineSpeech: false,
      aliyun: {
        hasApiKey: Boolean(cfg.aliyun.apiKey),
        apiKeyMask: maskSecret(cfg.aliyun.apiKey),
        workspaceId: cfg.aliyun.workspaceId,
        region: cfg.aliyun.region,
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
    const nextActive = patch.activeProvider ?? cur.activeProvider
    const nextRouting: MediaSuiteRouting = {
      videoProvider:
        patch.routing?.videoProvider ??
        (patch.activeProvider && !patch.routing
          ? patch.activeProvider
          : cur.routing.videoProvider),
      ttsProvider:
        patch.routing?.ttsProvider ??
        (patch.activeProvider && !patch.routing
          ? patch.activeProvider
          : cur.routing.ttsProvider),
      asrProvider:
        patch.routing?.asrProvider ??
        (patch.activeProvider && !patch.routing
          ? patch.activeProvider
          : cur.routing.asrProvider),
    }

    const next: MediaSuiteRawConfig = {
      schemaVersion: 2,
      activeProvider: nextActive,
      routing: nextRouting,
      defaultVoiceResourceId:
        patch.defaultVoiceResourceId !== undefined
          ? patch.defaultVoiceResourceId.trim()
          : cur.defaultVoiceResourceId,
      offlineSpeech: false,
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

  async testConnection(
    target: 'aliyun' | 'volcengine_ark' | 'volcengine_speech',
    signal?: AbortSignal,
  ): Promise<MediaSuiteConnectionTestResult> {
    const raw = this.loadRaw()
    const started = Date.now()
    const combinedSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(12_000)])
      : AbortSignal.timeout(12_000)

    if (target === 'aliyun') {
      if (!raw.aliyun.apiKey) {
        return {
          ok: false,
          target,
          latencyMs: 0,
          message: '请先填写并保存阿里云百炼 API Key。',
        }
      }
      const base = raw.aliyun.workspaceId
        ? `https://${raw.aliyun.workspaceId}.${raw.aliyun.region}.maas.aliyuncs.com/compatible-mode/v1/models`
        : 'https://dashscope.aliyuncs.com/compatible-mode/v1/models'
      try {
        const res = await this.fetchImpl(base, {
          method: 'GET',
          headers: { Authorization: `Bearer ${raw.aliyun.apiKey}` },
          signal: combinedSignal,
        })
        const latencyMs = Date.now() - started
        if (res.ok) {
          return {
            ok: true,
            target,
            latencyMs,
            message: `阿里云百炼（${raw.aliyun.region}${raw.aliyun.workspaceId ? ' · maas' : ''}）鉴权通过（${latencyMs} ms）。`,
          }
        }
        return {
          ok: false,
          target,
          latencyMs,
          message: `阿里云百炼鉴权失败（HTTP ${res.status}），请检查 API Key 与 Workspace ID。`,
        }
      } catch (err) {
        return {
          ok: false,
          target,
          latencyMs: Date.now() - started,
          message: `阿里云百炼连接异常：${err instanceof Error ? err.message : String(err)}`,
        }
      }
    }

    if (target === 'volcengine_ark') {
      if (!raw.volcengine.arkApiKey) {
        return {
          ok: false,
          target,
          latencyMs: 0,
          message: '请先填写并保存火山方舟 Ark API Key。',
        }
      }
      try {
        const res = await this.fetchImpl(
          'https://ark.cn-beijing.volces.com/api/v3/models',
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${raw.volcengine.arkApiKey}` },
            signal: combinedSignal,
          },
        )
        const latencyMs = Date.now() - started
        if (res.ok) {
          return {
            ok: true,
            target,
            latencyMs,
            message: `火山方舟 Ark（北京 v3）鉴权通过（${latencyMs} ms）。`,
          }
        }
        return {
          ok: false,
          target,
          latencyMs,
          message: `火山方舟 Ark 鉴权失败（HTTP ${res.status}），请确认填写的是方舟 Ark Key 而非豆包语音 Key。`,
        }
      } catch (err) {
        return {
          ok: false,
          target,
          latencyMs: Date.now() - started,
          message: `火山方舟连接异常：${err instanceof Error ? err.message : String(err)}`,
        }
      }
    }

    // volcengine_speech (non-billable header auth probe)
    const v = raw.volcengine
    const authHeaders: Record<string, string> =
      v.speechAuthMode === 'api_key' && v.speechApiKey
        ? { 'X-Api-Key': v.speechApiKey }
        : v.appId && v.accessToken
          ? { 'X-Api-App-Key': v.appId, 'X-Api-Access-Key': v.accessToken }
          : {}
    if (Object.keys(authHeaders).length === 0) {
      return {
        ok: false,
        target,
        latencyMs: 0,
        message: '请先填写并保存豆包语音 API Key（或 AppID + Token）。',
      }
    }
    try {
      const res = await this.fetchImpl(
        'https://openspeech.bytedance.com/api/v3/tts/unidirectional',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Api-Resource-Id': DEFAULT_VOLC_VOICE_CLONE_RESOURCE_ID,
            ...authHeaders,
          },
          body: JSON.stringify({
            user: { uid: 'cutroom-probe' },
            req_params: {
              text: '',
              speaker: v.ttsVoiceType || 'S_probe',
              audio_params: { format: 'mp3' },
            },
          }),
          signal: combinedSignal,
        },
      )
      const latencyMs = Date.now() - started
      const statusCode = res.headers.get('x-api-status-code') || ''
      if (
        res.status === 401 ||
        res.status === 403 ||
        statusCode === '45000010'
      ) {
        return {
          ok: false,
          target,
          latencyMs,
          message: `豆包语音鉴权失败（HTTP ${res.status}${statusCode ? ` / ${statusCode}` : ''}），请检查豆包语音 Key。`,
        }
      }
      return {
        ok: true,
        target,
        latencyMs,
        message: `豆包语音 OpenSpeech 连通正常（${latencyMs} ms）。`,
      }
    } catch (err) {
      return {
        ok: false,
        target,
        latencyMs: Date.now() - started,
        message: `豆包语音连接异常：${err instanceof Error ? err.message : String(err)}`,
      }
    }
  }
}
