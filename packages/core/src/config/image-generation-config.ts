import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type {
  ImageProviderStatus,
  SubscriptionImageProvider,
} from '../media/image-gen/types'
import { writeJsonAtomic } from '../store/atomic-json'
import {
  loadLocalConfig,
  saveLocalConfig,
  type LocalConfig,
} from './local-config'
import {
  hasCutroomConfig,
  mutateCutroomConfigRaw,
  readCutroomConfigRaw,
} from './cutroom-config-io'

export const imageProviderPreference = z.enum([
  'auto',
  'gemini_subscription',
  'gpt_subscription',
  'grok_subscription',
  'aliyun_image',
  'volcengine_image',
  'minimax_image',
])
export const imageQuality = z.enum(['standard', 'high'])
const preferences = z.object({
  preferredProvider: imageProviderPreference.default('auto'),
  defaultQuality: imageQuality.default('standard'),
})
const diskSchema = preferences.extend({ version: z.literal(1) })
// A patch must preserve omitted settings; disk defaults belong only to load().
export const imageGenerationUpdate = z
  .object({
    preferredProvider: imageProviderPreference.optional(),
    defaultQuality: imageQuality.optional(),
    enabled: z.boolean().optional(),
  })
  .strict()
export type ImageGenerationConfigPayload = z.infer<typeof preferences> & {
  enabled: boolean
  active: boolean
  providers: Record<SubscriptionImageProvider, ImageProviderStatus>
}
const disconnected = (label: string): ImageProviderStatus => ({
  ready: false,
  source: 'none',
  label,
  error: null,
})

export class ImageGenerationConfigStore {
  private prefs = preferences.parse({})
  private readonly file: string
  private providers: ImageGenerationConfigPayload['providers'] = {
    gpt_subscription: disconnected('Codex 订阅'),
    gemini_subscription: disconnected('Antigravity 订阅'),
    grok_subscription: disconnected('Grok 订阅'),
    volcengine_image: disconnected('火山 Seedream'),
    aliyun_image: disconnected('阿里云万相'),
    minimax_image: disconnected('MiniMax Image'),
  }
  private checkedAt = 0
  private detecting: Promise<void> | undefined
  private pending = Promise.resolve()
  private probe?: (
    provider: SubscriptionImageProvider,
  ) => Promise<ImageProviderStatus>

  constructor(
    private readonly options: {
      stateRoot: string
      getLocalConfig(): LocalConfig
      setLocalConfig(config: LocalConfig): void
    },
  ) {
    this.file = join(options.stateRoot, 'image-generation.json')
  }
  configureProbe(
    probe: (
      provider: SubscriptionImageProvider,
    ) => Promise<ImageProviderStatus>,
  ) {
    this.probe = probe
  }
  async load() {
    if (hasCutroomConfig(this.options.stateRoot)) {
      const doc = await readCutroomConfigRaw(this.options.stateRoot)
      const ig =
        doc?.imageGeneration &&
        typeof doc.imageGeneration === 'object' &&
        !Array.isArray(doc.imageGeneration)
          ? (doc.imageGeneration as Record<string, unknown>)
          : {}
      try {
        this.prefs = preferences.parse({
          preferredProvider: ig.preferredProvider,
          defaultQuality: ig.defaultQuality,
        })
      } catch {
        this.prefs = preferences.parse({})
      }
      return
    }
    let text: string
    try {
      text = await readFile(this.file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    try {
      this.prefs = preferences.parse(diskSchema.parse(JSON.parse(text)))
    } catch {
      this.prefs = preferences.parse({})
    }
  }
  isActive() {
    return (
      this.options.getLocalConfig().mediaTools.imageGeneration &&
      Object.values(this.providers).some((p) => p.ready)
    )
  }
  async refresh(force = false) {
    if (!this.probe || (!force && Date.now() - this.checkedAt < 30_000)) return
    if (this.detecting) return this.detecting
    const probe = this.probe
    const read = async (provider: SubscriptionImageProvider) => {
      try {
        return await probe(provider)
      } catch {
        const labels: Record<SubscriptionImageProvider, string> = {
          gpt_subscription: 'Codex 订阅',
          gemini_subscription: 'Antigravity 订阅',
          grok_subscription: 'Grok 订阅',
          volcengine_image: '火山 Seedream',
          aliyun_image: '阿里云万相',
          minimax_image: 'MiniMax Image',
        }
        return {
          ...disconnected(labels[provider]),
          error: '无法检测生图引擎状态。',
        }
      }
    }
    this.detecting = Promise.all([
      read('gpt_subscription'),
      read('gemini_subscription'),
      read('grok_subscription'),
      read('volcengine_image'),
      read('aliyun_image'),
      read('minimax_image'),
    ])
      .then(([gpt, gemini, grok, volc, aliyun, minimax]) => {
        this.providers = {
          gpt_subscription: gpt,
          gemini_subscription: gemini,
          grok_subscription: grok,
          volcengine_image: volc,
          aliyun_image: aliyun,
          minimax_image: minimax,
        }
        this.checkedAt = Date.now()
      })
      .finally(() => {
        this.detecting = undefined
      })
    await this.detecting
  }
  async describe(force = true): Promise<ImageGenerationConfigPayload> {
    await this.refresh(force)
    return {
      ...this.prefs,
      enabled: this.options.getLocalConfig().mediaTools.imageGeneration,
      active: this.isActive(),
      providers: { ...this.providers },
    }
  }
  update(input: z.infer<typeof imageGenerationUpdate>) {
    const update = imageGenerationUpdate.parse(input)
    const task = this.pending.then(async () => {
      const next = {
        preferredProvider:
          update.preferredProvider ?? this.prefs.preferredProvider,
        defaultQuality: update.defaultQuality ?? this.prefs.defaultQuality,
      }
      const changed =
        next.preferredProvider !== this.prefs.preferredProvider ||
        next.defaultQuality !== this.prefs.defaultQuality
      if (hasCutroomConfig(this.options.stateRoot)) {
        await mutateCutroomConfigRaw(this.options.stateRoot, (doc) => {
          const prev =
            doc.imageGeneration &&
            typeof doc.imageGeneration === 'object' &&
            !Array.isArray(doc.imageGeneration)
              ? { ...(doc.imageGeneration as Record<string, unknown>) }
              : {}
          doc.imageGeneration = {
            ...prev,
            ...next,
            ...(update.enabled !== undefined
              ? { enabled: update.enabled }
              : {}),
          }
          return doc
        })
        if (update.enabled !== undefined) {
          const local = await loadLocalConfig(this.options.stateRoot)
          this.options.setLocalConfig({
            ...local,
            mediaTools: {
              ...local.mediaTools,
              imageGeneration: update.enabled,
            },
          })
        }
        this.prefs = next
        return this.describe(false)
      }
      if (changed)
        await writeJsonAtomic(
          this.file,
          { version: 1, ...next },
          { mode: 0o600 },
        )
      try {
        if (update.enabled !== undefined) {
          const local = await loadLocalConfig(this.options.stateRoot)
          const merged = {
            ...local,
            mediaTools: {
              ...local.mediaTools,
              imageGeneration: update.enabled,
            },
          }
          await saveLocalConfig(this.options.stateRoot, merged)
          this.options.setLocalConfig(merged)
        }
      } catch (error) {
        if (changed)
          await writeJsonAtomic(
            this.file,
            { version: 1, ...this.prefs },
            { mode: 0o600 },
          )
        throw error
      }
      this.prefs = next
      return this.describe(false)
    })
    this.pending = task.then(
      () => undefined,
      () => undefined,
    )
    return task
  }
}
