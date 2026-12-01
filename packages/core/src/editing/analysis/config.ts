import { readFile } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import { z } from 'zod'
import {
  hasCutroomConfig,
  mutateCutroomConfigRaw,
  readCutroomConfigRaw,
} from '../../config/cutroom-config-io'
import { EmperorError } from '../../errors'
import { isSealedSecret, type SecretSealer } from '../../security/secret-sealer'
import { writeJsonAtomic } from '../../store/atomic-json'

export type TranscriptionProvider = 'whisper' | 'fun-asr' | 'qwen-local'
export type TtsProvider = 'aliyun-qwen-tts' | 'qwen-local-tts'
export type SpeechPreset = 'cloud' | 'local' | 'custom'
export type LocalSpeechModelTier = '0.6b' | '1.7b'
export type LocalHfMirror = 'official' | 'hf-mirror'

const fields = z
  .object({
    whisperPath: z.string().trim().min(1).max(4096).optional(),
    ffmpegPath: z.string().trim().min(1).max(4096).optional(),
    modelPath: z.string().trim().min(1).max(4096).optional(),
    language: z.enum(['auto', 'zh', 'en']).optional(),
    autoTranscribe: z.boolean().optional(),
    transcriptionProvider: z
      .enum(['whisper', 'fun-asr', 'qwen-local'])
      .optional(),
    funAsrHotwords: z
      .array(z.string().trim().min(1).max(128))
      .max(500)
      .optional(),
    speechPreset: z.enum(['cloud', 'local', 'custom']).optional(),
    ttsProvider: z.enum(['aliyun-qwen-tts', 'qwen-local-tts']).optional(),
    ttsVoice: z.string().trim().min(1).max(128).optional(),
    ttsModel: z.string().trim().min(1).max(128).optional(),
    localModelTier: z.enum(['0.6b', '1.7b']).optional(),
    localHfMirror: z.enum(['official', 'hf-mirror']).optional(),
    localPythonPath: z.string().trim().min(1).max(4096).optional(),
  })
  .strict()

export const analysisConfigSchema = fields.extend({
  funAsrApiKey: z.string().trim().min(1).max(4096).nullable().optional(),
})
const diskSchema = fields.extend({
  sealedFunAsrKey: z.string().refine(isSealedSecret).optional(),
})
export const FUN_ASR_KEY_CONTEXT = 'video-analysis.fun-asr.beijing.api-key'
export type AnalysisConfig = z.infer<typeof analysisConfigSchema>
export interface ResolvedAnalysisConfig extends z.infer<typeof fields> {
  language: 'auto' | 'zh' | 'en'
  autoTranscribe: boolean
  transcriptionProvider: TranscriptionProvider
  ttsProvider: TtsProvider
  ttsVoice: string
  ttsModel: string
  localModelTier: LocalSpeechModelTier
  localHfMirror: LocalHfMirror
}

export function defaultAnalysisConfig(): ResolvedAnalysisConfig {
  return {
    language: 'zh',
    autoTranscribe: false,
    transcriptionProvider: 'fun-asr',
    speechPreset: 'cloud',
    ttsProvider: 'aliyun-qwen-tts',
    ttsVoice: 'Cherry',
    ttsModel: 'qwen3-tts-flash',
    localModelTier: '0.6b',
    localHfMirror: 'official',
  }
}

export class AnalysisConfigStore {
  private pending = Promise.resolve()
  constructor(
    private readonly path: string,
    private readonly sealer?: SecretSealer | null,
  ) {}

  private usesCutroom(): boolean {
    return (
      basename(this.path) === 'video-analysis.json' &&
      hasCutroomConfig(dirname(this.path))
    )
  }

  private async disk() {
    if (this.usesCutroom()) {
      const doc = await readCutroomConfigRaw(dirname(this.path))
      const raw =
        doc?.media && typeof doc.media === 'object' && !Array.isArray(doc.media)
          ? doc.media
          : {}
      try {
        return diskSchema.parse(raw)
      } catch {
        throw new EmperorError('转写设置无法读取。', 'analysis_config_invalid')
      }
    }
    try {
      return diskSchema.parse(JSON.parse(await readFile(this.path, 'utf8')))
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return {}
      throw new EmperorError('转写设置无法读取。', 'analysis_config_invalid')
    }
  }

  async snapshot() {
    const { sealedFunAsrKey, ...fields } = await this.disk()
    const config = {
      ...defaultAnalysisConfig(),
      ...fields,
    }
    return {
      config,
      funAsrConfigured: Boolean(sealedFunAsrKey && this.sealer?.available),
      openKey: () => {
        if (sealedFunAsrKey && this.sealer) {
          try {
            return this.sealer.open(sealedFunAsrKey, FUN_ASR_KEY_CONTEXT)
          } catch {
            /* Key must be entered again. */
          }
        }
        throw new EmperorError(
          '请在设置中重新填写阿里云北京 API Key。',
          'fun_asr_key_missing',
        )
      },
    }
  }
  async read(): Promise<ResolvedAnalysisConfig> {
    return (await this.snapshot()).config
  }
  write(input: AnalysisConfig): Promise<ResolvedAnalysisConfig> {
    const save = this.pending.then(async () => {
      const { funAsrApiKey, ...rest } = analysisConfigSchema.parse(input)
      const old = await this.disk()
      const sealedFunAsrKey =
        funAsrApiKey === undefined
          ? old.sealedFunAsrKey
          : funAsrApiKey === null
            ? undefined
            : this.sealer?.seal(funAsrApiKey, FUN_ASR_KEY_CONTEXT)
      if (funAsrApiKey && !sealedFunAsrKey)
        throw new EmperorError(
          '本机密钥存储不可用。',
          'secret_store_unavailable',
        )
      // Keep local settings replacement semantics. Preserve cloud/TTS selections when an older client saves.
      const next: ResolvedAnalysisConfig = {
        ...rest,
        language: rest.language ?? 'zh',
        autoTranscribe: rest.autoTranscribe ?? false,
        transcriptionProvider:
          rest.transcriptionProvider ?? old.transcriptionProvider ?? 'fun-asr',
        funAsrHotwords: rest.funAsrHotwords ?? old.funAsrHotwords,
        speechPreset: rest.speechPreset ?? old.speechPreset ?? 'cloud',
        ttsProvider: rest.ttsProvider ?? old.ttsProvider ?? 'aliyun-qwen-tts',
        ttsVoice: rest.ttsVoice ?? old.ttsVoice ?? 'Cherry',
        ttsModel: rest.ttsModel ?? old.ttsModel ?? 'qwen3-tts-flash',
        localModelTier: rest.localModelTier ?? old.localModelTier ?? '0.6b',
        localHfMirror: rest.localHfMirror ?? old.localHfMirror ?? 'official',
        localPythonPath: rest.localPythonPath ?? old.localPythonPath,
      }
      if (this.usesCutroom()) {
        await mutateCutroomConfigRaw(dirname(this.path), (doc) => {
          doc.media = {
            ...next,
            ...(sealedFunAsrKey ? { sealedFunAsrKey } : {}),
          }
          return doc
        })
      } else {
        await writeJsonAtomic(
          this.path,
          { ...next, sealedFunAsrKey },
          { mode: 0o600 },
        )
      }
      return next
    })
    this.pending = save.then(
      () => {},
      () => {},
    )
    return save
  }
}
