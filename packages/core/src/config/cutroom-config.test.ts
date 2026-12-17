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
  saveModelConfig,
} from './model-config'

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

  it('migrates legacy config files losslessly, preserves sealed keys, migrates openai_codex to codex_cli, and upgrades non-locked ACP models to 1M', async () => {
    const root = tmpRoot()
    const sealer = createLocalKeySealer(root)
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
            entryId: 'm-agy',
            provider: 'antigravity_cli',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            modelId: 'gemini-3-pro',
            displayName: 'Antigravity Pro',
            apiBase: 'cli://antigravity',
            apiKey: null,
            contextWindowTokens: 256_000,
            maxTokens: 64_000,
            reasoningEffort: null,
          },
          {
            entryId: 'm-codex-astra',
            provider: 'codex_cli',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            modelId: 'gpt-6-astra',
            displayName: 'GPT-6-Astra',
            apiBase: 'cli://codex',
            apiKey: null,
            contextWindowTokens: 272_000,
            maxTokens: 128_000,
            reasoningEffort: 'high',
            metadata: { source: 'vendor_api', name: 'GPT-6-Astra' },
          },
          {
            entryId: 'm-locked',
            provider: 'claude_code',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            modelId: 'claude-sonnet-4-6',
            apiBase: 'cli://claude-code',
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
            entryId: 'm-retired-api',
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
      'Antigravity Pro',
      'GPT-6-Astra',
    ])

    // Verify converged model config reads from cutroom.config.json with lossless ACP migration & 1M upgrades.
    const modelConfig = await loadModelConfig(root, { sealer })
    const agy = modelConfig.models.find((m) => m.entryId === 'm-agy')!
    const astra = modelConfig.models.find((m) => m.entryId === 'm-codex-astra')!
    const locked = modelConfig.models.find((m) => m.entryId === 'm-locked')!
    expect(agy.contextWindowTokens).toBe(DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS)
    expect(astra.provider).toBe('codex_cli')
    expect(astra.protocol).toBe('cli-bridge')
    expect(astra.contextWindowTokens).toBe(DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS)
    expect(locked.contextWindowTokens).toBe(200_000)
    expect(
      modelConfig.models.find((m) => m.entryId === 'm-retired-api'),
    ).toBeUndefined()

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
    await igStore.update({ defaultQuality: 'standard', enabled: true })
    await analysisStore.write({ ...snap.config, language: 'en' })
    await saveModelConfig(root, modelConfig.raw, { sealer })

    const disk = JSON.parse(
      readFileSync(join(root, CUTROOM_CONFIG_FILE), 'utf8'),
    )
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
