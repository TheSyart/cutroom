import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const CUTROOM_CONFIG_FILE = 'cutroom.config.json'
export const CUTROOM_CONFIG_SCHEMA_VERSION = 1 as const

/** Cutroom default context window for cloud / subscription models (1M tokens). */
export const DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS = 1_000_000
/** Cutroom default per-turn max output tokens (avoids huge output caps shrinking compaction usable budget). */
export const DEFAULT_MODEL_MAX_OUTPUT_TOKENS = 32_768
/** Default context window for local runtimes (Ollama / LM Studio / vLLM) when runtime length is unknown. */
export const DEFAULT_LOCAL_CONTEXT_WINDOW_TOKENS = 65_536
export const DEFAULT_LOCAL_MAX_OUTPUT_TOKENS = 8_192

export const LOCAL_MODEL_PROVIDERS = new Set<string>([
  'ollama',
  'lm_studio',
  'vllm',
  'ovms',
])

export interface CutroomModelDefaults {
  contextWindowTokens: number
  maxTokens: number
  localContextWindowTokens: number
  localMaxTokens: number
}

export interface CutroomCompactionSettings {
  auto: boolean
  thresholdRatio: number
  headroomTokens: number
  retainRatio: number
  maxTokens: number
}

export interface CutroomDefaults {
  schemaVersion: 1
  models: {
    defaults: CutroomModelDefaults
  }
  compaction: CutroomCompactionSettings
  editing: {
    defaultProjectsDir: string | null
  }
  media: {
    language: 'auto' | 'zh' | 'en'
    autoTranscribe: boolean
    transcriptionProvider: 'whisper' | 'fun-asr' | 'qwen-local'
    speechPreset: 'cloud' | 'local' | 'custom'
    ttsProvider: 'aliyun-qwen-tts' | 'qwen-local-tts'
    ttsVoice: string
    ttsModel: string
    localModelTier: '0.6b' | '1.7b'
    localHfMirror: 'official' | 'hf-mirror'
  }
  webSearch: {
    enabled: boolean
    provider: 'deepseek'
  }
  imageGeneration: {
    enabled: boolean
    preferredProvider:
      | 'auto'
      | 'gemini_subscription'
      | 'gpt_subscription'
      | 'grok_subscription'
    defaultQuality: 'standard' | 'high'
  }
}

export const BUILTIN_CUTROOM_DEFAULTS: CutroomDefaults = {
  schemaVersion: 1,
  models: {
    defaults: {
      contextWindowTokens: DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS,
      maxTokens: DEFAULT_MODEL_MAX_OUTPUT_TOKENS,
      localContextWindowTokens: DEFAULT_LOCAL_CONTEXT_WINDOW_TOKENS,
      localMaxTokens: DEFAULT_LOCAL_MAX_OUTPUT_TOKENS,
    },
  },
  compaction: {
    auto: true,
    thresholdRatio: 0.85,
    headroomTokens: 65_536,
    retainRatio: 0.16,
    maxTokens: 32_768,
  },
  editing: {
    defaultProjectsDir: null,
  },
  media: {
    language: 'zh',
    autoTranscribe: false,
    transcriptionProvider: 'fun-asr',
    speechPreset: 'cloud',
    ttsProvider: 'aliyun-qwen-tts',
    ttsVoice: 'Cherry',
    ttsModel: 'qwen3-tts-flash',
    localModelTier: '0.6b',
    localHfMirror: 'official',
  },
  webSearch: {
    enabled: true,
    provider: 'deepseek',
  },
  imageGeneration: {
    enabled: true,
    preferredProvider: 'auto',
    defaultQuality: 'standard',
  },
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function positiveInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : fallback
}

function boundedNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : fallback
}

export function normalizeCutroomModelDefaults(
  raw: unknown,
  base: CutroomModelDefaults = BUILTIN_CUTROOM_DEFAULTS.models.defaults,
): CutroomModelDefaults {
  const data = asRecord(raw)
  const contextWindowTokens = positiveInt(
    data.contextWindowTokens,
    base.contextWindowTokens,
  )
  const maxTokens = Math.min(
    positiveInt(data.maxTokens, base.maxTokens),
    contextWindowTokens,
  )
  const localContextWindowTokens = positiveInt(
    data.localContextWindowTokens,
    base.localContextWindowTokens,
  )
  const localMaxTokens = Math.min(
    positiveInt(data.localMaxTokens, base.localMaxTokens),
    localContextWindowTokens,
  )
  return {
    contextWindowTokens,
    maxTokens,
    localContextWindowTokens,
    localMaxTokens,
  }
}

export function normalizeCutroomCompactionSettings(
  raw: unknown,
  base: CutroomCompactionSettings = BUILTIN_CUTROOM_DEFAULTS.compaction,
): CutroomCompactionSettings {
  const data = asRecord(raw)
  const thresholdRatio = boundedNumber(
    data.thresholdRatio,
    0.5,
    0.95,
    base.thresholdRatio,
  )
  const maxRetain = Math.min(0.4, thresholdRatio - 0.05)
  const retainRatio = boundedNumber(
    data.retainRatio,
    0.05,
    maxRetain,
    Math.min(base.retainRatio, maxRetain),
  )
  return {
    auto: typeof data.auto === 'boolean' ? data.auto : base.auto,
    thresholdRatio,
    headroomTokens: boundedNumber(
      data.headroomTokens,
      0,
      262_144,
      base.headroomTokens,
    ),
    retainRatio,
    maxTokens: positiveInt(data.maxTokens, base.maxTokens),
  }
}

/**
 * Load optional repo-level `config/cutroom.defaults.json` over built-in defaults.
 * Safe in both source tree and packaged Electron bundles (falls back cleanly if absent).
 */
export function loadRepoCutroomDefaults(runtimeRoot?: string): CutroomDefaults {
  const base = structuredClone(BUILTIN_CUTROOM_DEFAULTS)
  if (!runtimeRoot) return base
  const filePath = join(runtimeRoot, 'config', 'cutroom.defaults.json')
  if (!existsSync(filePath)) return base
  try {
    const raw = asRecord(JSON.parse(readFileSync(filePath, 'utf8')))
    const models = asRecord(raw.models)
    const webSearch = asRecord(raw.webSearch)
    const imageGeneration = asRecord(raw.imageGeneration)
    return {
      ...base,
      models: {
        defaults: normalizeCutroomModelDefaults(
          models.defaults,
          base.models.defaults,
        ),
      },
      compaction: normalizeCutroomCompactionSettings(
        raw.compaction,
        base.compaction,
      ),
      webSearch: {
        enabled:
          typeof webSearch.enabled === 'boolean'
            ? webSearch.enabled
            : base.webSearch.enabled,
        provider: 'deepseek',
      },
      imageGeneration: {
        enabled:
          typeof imageGeneration.enabled === 'boolean'
            ? imageGeneration.enabled
            : base.imageGeneration.enabled,
        preferredProvider:
          imageGeneration.preferredProvider === 'gemini_subscription' ||
          imageGeneration.preferredProvider === 'gpt_subscription' ||
          imageGeneration.preferredProvider === 'grok_subscription' ||
          imageGeneration.preferredProvider === 'auto'
            ? imageGeneration.preferredProvider
            : base.imageGeneration.preferredProvider,
        defaultQuality:
          imageGeneration.defaultQuality === 'high' ||
          imageGeneration.defaultQuality === 'standard'
            ? imageGeneration.defaultQuality
            : base.imageGeneration.defaultQuality,
      },
    }
  } catch {
    return base
  }
}
