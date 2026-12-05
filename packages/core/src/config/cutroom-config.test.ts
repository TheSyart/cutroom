import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createLocalKeySealer } from '../security/secret-sealer'
import { AnalysisConfigStore } from '../editing/analysis/config'
import {
  BUILTIN_CUTROOM_DEFAULTS,
  CUTROOM_CONFIG_FILE,
  DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS,
  describeCutroomConfig,
  ensureCutroomConfig,
  loadRepoCutroomDefaults,
  readCutroomCompactionSettings,
  readCutroomModelDefaults,
  updateCutroomConfig,
} from './cutroom-config'
import { ImageGenerationConfigStore } from './image-generation-config'
import { loadLocalConfig, saveLocalConfig } from './local-config'
import {
  loadModelConfig,
  modelApiKeyContext,
  saveModelConfig,
} from './model-config'
import {
  DEEPSEEK_SEARCH_KEY_CONTEXT,
  WebSearchConfigStore,
} from './web-search-config'

function tmpRoot(): string {
  return mkdtempSync(join(tmpdir(), 'cutroom-config-'))
}

describe('cutroom.config.json unified store & migration', () => {
  it('stays in sync with repo config/cutroom.defaults.json (1M context default)', () => {
    const repoRoot = resolve(import.meta.dirname, '..', '..', '..', '..')
    const file = join(repoRoot, 'config', 'cutroom.defaults.json')
    expect(existsSync(file)).toBe(true)
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    expect(parsed.models.defaults.contextWindowTokens).toBe(1_000_000)
    expect(parsed.compaction.thresholdRatio).toBe(0.85)
    expect(loadRepoCutroomDefaults(repoRoot)).toEqual(BUILTIN_CUTROOM_DEFAULTS)
  })

  it('migrates all 5 legacy config files losslessly, preserves sealed keys, and upgrades non-locked cloud models to 1M', async () => {
    const root = tmpRoot()
    const sealer = createLocalKeySealer(root)
    const sealedModelKey = sealer.seal(
      'sk-deepseek-real',
      modelApiKeyContext('m-ds'),
    )
    const sealedSearchKey = sealer.seal(
      'sk-search-real',
      DEEPSEEK_SEARCH_KEY_CONTEXT,
    )
    const sealedFunAsrKey = sealer.seal(
      'sk-funasr-real',
      'video-analysis.fun-asr.beijing.api-key',
    )

    writeFileSync(
      join(root, 'settings.json'),
      JSON.stringify({
        version: 1,
        webTools: { webFetch: true, webSearch: false },
        mediaTools: { imageGeneration: false },
        editing: { defaultProjectsDir: '/tmp/my-projects' },
        enabledPlugins: ['demo-plugin'],
      }),
    )
    writeFileSync(
      join(root, 'model_config.json'),
      JSON.stringify({
        schemaVersion: 2,
        activeModelId: 'm-codex-astra',
        models: [
          {
            entryId: 'm-ds',
            provider: 'deepseek',
            protocol: 'openai',
            modelId: 'deepseek-flash',
            displayName: 'deepseek-flash',
            apiBase: 'https://api.deepseek.com',
            apiKey: sealedModelKey,
            contextWindowTokens: 256_000,
            maxTokens: 64_000,
            reasoningEffort: null,
          },
          {
            entryId: 'm-codex-astra',
            provider: 'openai_codex',
            protocol: 'openai-codex',
            authMode: 'oauth',
            oauthProvider: 'openai_codex',
            modelId: 'gpt-6-astra',
            displayName: 'GPT-6-Astra',
            apiBase: 'https://chatgpt.com/backend-api',
            apiKey: null,
            contextWindowTokens: 272_000,
            maxTokens: 128_000,
            reasoningEffort: 'high',
            metadata: { source: 'vendor_api', name: 'GPT-6-Astra' },
          },
          {
            entryId: 'm-locked',
            provider: 'openai',
            protocol: 'openai',
            modelId: 'gpt-5.2',
            apiBase: 'https://api.openai.com/v1',
            apiKey: null,
            contextWindowTokens: 200_000,
            maxTokens: 16_000,
            reasoningEffort: null,
            metadata: {
              source: 'catalog',
              userLocked: ['contextWindowTokens'],
            },
          },
          {
            entryId: 'm-local',
            provider: 'ollama',
            protocol: 'openai',
            modelId: 'qwen3:8b',
            apiBase: 'http://127.0.0.1:11434/v1',
            apiKey: null,
            contextWindowTokens: 32_768,
            maxTokens: 4_096,
            reasoningEffort: null,
          },
        ],
      }),
    )
    writeFileSync(
      join(root, 'video-analysis.json'),
      JSON.stringify({
        language: 'zh',
        autoTranscribe: true,
        transcriptionProvider: 'fun-asr',
        sealedFunAsrKey,
      }),
    )
    writeFileSync(
      join(root, 'web-search.json'),
      JSON.stringify({
        version: 1,
        provider: 'deepseek',
        sealedDeepSeekApiKey: sealedSearchKey,
      }),
    )
    writeFileSync(
      join(root, 'image-generation.json'),
      JSON.stringify({
        version: 1,
        preferredProvider: 'gemini_subscription',
        defaultQuality: 'high',
      }),
    )

    const result = await ensureCutroomConfig(root, { sealer })
    expect(result.migrated).toBe(true)
    expect(existsSync(join(root, CUTROOM_CONFIG_FILE))).toBe(true)
    // Legacy files remain intact as read-only backups.
    expect(existsSync(join(root, 'model_config.json'))).toBe(true)
    expect(result.upgradedModelEntries).toEqual([
      'deepseek-flash',
      'GPT-6-Astra',
    ])

    // Verify converged model config reads from cutroom.config.json with decrypted key & 1M upgrades.
    const modelConfig = await loadModelConfig(root, { sealer })
    const ds = modelConfig.models.find((m) => m.entryId === 'm-ds')!
    const astra = modelConfig.models.find((m) => m.entryId === 'm-codex-astra')!
    const locked = modelConfig.models.find((m) => m.entryId === 'm-locked')!
    const local = modelConfig.models.find((m) => m.entryId === 'm-local')!
    expect(ds.apiKey).toBe('sk-deepseek-real')
    expect(ds.contextWindowTokens).toBe(DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS)
    expect(astra.contextWindowTokens).toBe(DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS)
    expect(locked.contextWindowTokens).toBe(200_000)
    expect(local.contextWindowTokens).toBe(32_768)

    // Verify localConfig, webSearch, imageGeneration, and media all read from cutroom.config.json.
    const localCfg = await loadLocalConfig(root)
    expect(localCfg.editing.defaultProjectsDir).toBe('/tmp/my-projects')
    expect(localCfg.webTools.webSearch).toBe(false)
    expect(localCfg.mediaTools.imageGeneration).toBe(false)

    const analysisStore = new AnalysisConfigStore(
      join(root, 'video-analysis.json'),
      sealer,
    )
    const snap = await analysisStore.snapshot()
    expect(snap.config.autoTranscribe).toBe(true)
    expect(snap.openKey()).toBe('sk-funasr-real')

    let currentLocal = localCfg
    const wsStore = new WebSearchConfigStore({
      stateRoot: root,
      sealer,
      getLocalConfig: () => currentLocal,
      setLocalConfig: (next) => {
        currentLocal = next
      },
      getModelConfig: () => modelConfig,
    })
    await wsStore.load()
    expect(wsStore.resolveApiKey()).toEqual({
      key: 'sk-search-real',
      source: 'dedicated',
    })

    const igStore = new ImageGenerationConfigStore({
      stateRoot: root,
      getLocalConfig: () => currentLocal,
      setLocalConfig: (next) => {
        currentLocal = next
      },
    })
    await igStore.load()
    const igDesc = await igStore.describe(false)
    expect(igDesc.preferredProvider).toBe('gemini_subscription')
    expect(igDesc.defaultQuality).toBe('high')
    expect(igDesc.enabled).toBe(false)

    // Subsequent writes land directly inside cutroom.config.json.
    await saveLocalConfig(root, {
      ...currentLocal,
      webTools: { ...currentLocal.webTools, webSearch: true },
    })
    await wsStore.update({ enabled: true })
    await igStore.update({ defaultQuality: 'standard', enabled: true })
    await analysisStore.write({ ...snap.config, language: 'en' })
    await saveModelConfig(root, modelConfig.raw, { sealer })

    const disk = JSON.parse(
      readFileSync(join(root, CUTROOM_CONFIG_FILE), 'utf8'),
    )
    expect(disk.webSearch.enabled).toBe(true)
    expect(disk.imageGeneration.defaultQuality).toBe('standard')
    expect(disk.imageGeneration.enabled).toBe(true)
    expect(disk.media.language).toBe('en')
    expect(disk.preferences.enabledPlugins).toEqual(['demo-plugin'])
  })

  it('supports updating model defaults and compaction settings cleanly', async () => {
    const root = tmpRoot()
    await ensureCutroomConfig(root)
    const initial = await describeCutroomConfig(root)
    expect(initial.models.defaults.contextWindowTokens).toBe(1_000_000)
    expect(initial.compaction.thresholdRatio).toBe(0.85)

    const updated = await updateCutroomConfig(root, {
      models: {
        defaults: { contextWindowTokens: 2_000_000, maxTokens: 65_536 },
      },
      compaction: { auto: false, thresholdRatio: 0.9 },
    })
    expect(updated.models.defaults.contextWindowTokens).toBe(2_000_000)
    expect(updated.models.defaults.maxTokens).toBe(65_536)
    expect(updated.compaction.auto).toBe(false)
    expect(updated.compaction.thresholdRatio).toBe(0.9)

    expect((await readCutroomModelDefaults(root)).contextWindowTokens).toBe(
      2_000_000,
    )
    expect((await readCutroomCompactionSettings(root)).thresholdRatio).toBe(0.9)
  })
})
