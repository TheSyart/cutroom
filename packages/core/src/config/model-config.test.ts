import { existsSync } from 'node:fs'
import { mkdtemp, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { ValidationError } from '../errors'
import { createNodePersistenceAdapter } from '../store/persistence'
import {
  activateModelEntry,
  activeEntry,
  defaultModelConfig,
  deleteModelEntry,
  findEntry,
  loadModelConfig,
  maskSecret,
  parseModelConfig,
  saveModelConfig,
  saveModelEntry,
  validateCompleteModelEntries,
  type ModelConfigV2,
} from './model-config'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'emperor-mc-v2-'))
})

const entry = (
  overrides: Partial<ModelConfigV2['models'][number]> = {},
): ModelConfigV2['models'][number] => {
  const modelId = overrides.modelId ?? 'gpt-5.4'
  return {
    entryId: 'entry-codex',
    provider: 'codex_cli',
    protocol: 'cli-bridge',
    authMode: 'external_cli',
    cliBridge: { cli: 'codex_cli', slug: modelId },
    modelId,
    displayName: 'Codex GPT-5.4',
    apiBase: 'cli://codex',
    apiKey: null,
    contextWindowTokens: 1_000_000,
    maxTokens: 65_536,
    reasoningEffort: 'medium',
    ...overrides,
  }
}

describe('model_config v2 schema (ACP-only)', () => {
  it('uses an empty single-active-model v2 document by default', () => {
    expect(defaultModelConfig()).toEqual({
      schemaVersion: 2,
      activeModelId: null,
      models: [],
    })
  })

  it('removes known legacy display-name sentinels but preserves real aliases', () => {
    const parsed = parseModelConfig({
      schemaVersion: 2,
      activeModelId: 'primary',
      models: [
        entry({ entryId: 'primary', displayName: 'default' }),
        entry({
          entryId: 'secondary',
          modelId: 'gpt-5.4-mini',
          displayName: 'default · Secondary',
        }),
        entry({ entryId: 'custom', displayName: '工作模型' }),
      ],
    })

    expect(parsed.raw.models[0]).not.toHaveProperty('displayName')
    expect(parsed.raw.models[1]).not.toHaveProperty('displayName')
    expect(parsed.raw.models[2]?.displayName).toBe('工作模型')
  })

  it('normalizes v2 entries and resolves the single active entry', () => {
    const config = parseModelConfig({
      schemaVersion: 2,
      activeModelId: ' entry-codex ',
      models: [entry({ modelId: ' gpt-5.4 ', apiBase: ' cli://codex ' })],
    })

    expect(config.raw).toEqual({
      schemaVersion: 2,
      activeModelId: 'entry-codex',
      models: [entry()],
    })
    expect(activeEntry(config)?.modelId).toBe('gpt-5.4')
    expect(findEntry(config, 'entry-codex')?.displayName).toBe('Codex GPT-5.4')
  })

  it.each([
    [{ ...entry(), protocol: 'responses' }, /protocol/i],
    [{ ...entry(), provider: '' }, /provider/i],
    [{ ...entry(), modelId: '' }, /modelId/i],
    [{ ...entry(), contextWindowTokens: 0 }, /contextWindowTokens/i],
    [{ ...entry(), maxTokens: -1 }, /maxTokens/i],
    [{ ...entry(), maxTokens: 1.5 }, /maxTokens/i],
    [{ ...entry(), contextWindowTokens: '128000junk' }, /contextWindowTokens/i],
    [{ ...entry(), provider: 'openai' }, /provider/i],
    [{ ...entry(), provider: 'deepseek' }, /provider/i],
    [{ ...entry(), provider: 'bedrock' }, /provider/i],
    [{ ...entry(), provider: 'Azure-OpenAI' }, /provider/i],
  ])('rejects invalid or retired v2 entries %#', (invalid, message) => {
    expect(() =>
      parseModelConfig({
        schemaVersion: 2,
        activeModelId: 'entry-codex',
        models: [invalid],
      }),
    ).toThrow(message)
  })

  it('requires a non-empty model list and an active id that exists', () => {
    expect(() => validateCompleteModelEntries(defaultModelConfig())).toThrow(
      ValidationError,
    )
    expect(() =>
      validateCompleteModelEntries({
        schemaVersion: 2,
        activeModelId: 'missing',
        models: [entry()],
      }),
    ).toThrow(/activeModelId/)
    expect(() =>
      validateCompleteModelEntries({
        schemaVersion: 2,
        activeModelId: 'entry-codex',
        models: [entry()],
      }),
    ).not.toThrow()
  })

  it('enforces ACP cli-bridge protocol support from the registry', () => {
    for (const provider of [
      'antigravity_cli',
      'codex_cli',
      'claude_code',
      'grok_cli',
    ]) {
      expect(() =>
        parseModelConfig({
          schemaVersion: 2,
          activeModelId: 'entry-codex',
          models: [entry({ provider, protocol: 'openai' })],
        }),
      ).toThrow(/protocol/i)
      expect(() =>
        parseModelConfig({
          schemaVersion: 2,
          activeModelId: 'entry-codex',
          models: [entry({ provider, protocol: 'cli-bridge' })],
        }),
      ).not.toThrow()
    }
  })

  it('losslessly auto-migrates legacy openai_codex and gemini_cli entries to official CLI bridges', () => {
    const config = parseModelConfig({
      schemaVersion: 2,
      activeModelId: 'legacy-codex',
      models: [
        {
          entryId: 'legacy-codex',
          provider: 'openai_codex',
          protocol: 'openai-codex',
          authMode: 'oauth',
          oauthProvider: 'openai_codex',
          modelId: 'gpt-5.4',
          apiBase: 'https://chatgpt.com/backend-api',
          apiKey: null,
          contextWindowTokens: 272_000,
          maxTokens: 65_536,
          reasoningEffort: 'high',
        },
        {
          entryId: 'legacy-gemini',
          provider: 'gemini_cli',
          protocol: 'cli-bridge',
          authMode: 'external_cli',
          cliBridge: { cli: 'gemini_cli', slug: 'gemini-3.1-pro' },
          modelId: 'gemini-3.1-pro',
          apiBase: 'cli://gemini',
          apiKey: null,
          contextWindowTokens: 1_000_000,
          maxTokens: 65_536,
          reasoningEffort: 'medium',
        },
      ],
    })

    expect(config.models[0]).toMatchObject({
      entryId: 'legacy-codex',
      provider: 'codex_cli',
      protocol: 'cli-bridge',
      authMode: 'external_cli',
      cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      apiBase: 'cli://codex',
      apiKey: null,
    })
    expect(config.models[0]).not.toHaveProperty('oauthProvider')

    expect(config.models[1]).toMatchObject({
      entryId: 'legacy-gemini',
      provider: 'antigravity_cli',
      protocol: 'cli-bridge',
      authMode: 'external_cli',
      cliBridge: { cli: 'antigravity_cli', slug: 'gemini-3.1-pro' },
      apiBase: 'cli://antigravity',
      apiKey: null,
    })
  })
})

describe('typed entry mutation', () => {
  it('generates and persists a stable id for a new ACP entry', async () => {
    const saved = await saveModelEntry(dir, {
      provider: 'codex_cli',
      protocol: 'cli-bridge',
      authMode: 'external_cli',
      modelId: 'gpt-5.4-mini',
      apiBase: 'cli://codex',
      apiKey: null,
      contextWindowTokens: 1_000_000,
      maxTokens: 65_536,
      reasoningEffort: null,
    })

    expect(saved.models[0]?.entryId).toMatch(/^model-/)
    expect(saved.activeModelId).toBe(saved.models[0]?.entryId)
    expect((await loadModelConfig(dir)).models[0]?.entryId).toBe(
      saved.models[0]?.entryId,
    )
  })

  it('activates entries and refuses to delete the active one (MOD-03)', async () => {
    await saveModelConfig(dir, {
      schemaVersion: 2,
      activeModelId: 'a',
      models: [
        entry({ entryId: 'a' }),
        entry({ entryId: 'b', modelId: 'gpt-5.4-mini' }),
      ],
    })

    expect((await activateModelEntry(dir, 'b')).activeModelId).toBe('b')
    await expect(deleteModelEntry(dir, 'b')).rejects.toThrow('正在使用')
    const afterDelete = await deleteModelEntry(dir, 'a')
    expect(afterDelete.activeModelId).toBe('b')
    await expect(activateModelEntry(dir, 'missing')).rejects.toThrow(
      ValidationError,
    )
  })

  it('replaces submitted capability overrides so fields can return to automatic detection', async () => {
    await saveModelConfig(dir, {
      schemaVersion: 2,
      activeModelId: 'entry-codex',
      models: [
        entry({
          capabilityOverrides: {
            toolCall: false,
            vision: false,
            reasoning: true,
          },
        }),
      ],
    })

    await saveModelEntry(dir, {
      entryId: 'entry-codex',
      capabilityOverrides: { reasoning: false },
    })

    expect(
      (await loadModelConfig(dir)).raw.models[0]?.capabilityOverrides,
    ).toEqual({
      reasoning: false,
    })

    await saveModelEntry(dir, {
      entryId: 'entry-codex',
      capabilityOverrides: {},
    })

    expect((await loadModelConfig(dir)).raw.models[0]).not.toHaveProperty(
      'capabilityOverrides',
    )
  })

  it('does not expose masked placeholders as secrets', () => {
    expect(maskSecret('sk-old-secret')).toBe('***cret')
    expect(maskSecret('abc')).toBe('***')
    expect(maskSecret('')).toBe('')
  })
})

describe('v1 migration', () => {
  it('filters removed API-key backends and leaves removed-only files unconfigured', async () => {
    const path = join(dir, 'model_config.json')
    await writeFile(
      path,
      JSON.stringify({
        agents: { defaults: { model: 'work', secondaryModel: 'fast' } },
        models: [
          {
            name: 'work',
            provider: 'openai',
            model: 'gpt-4o',
            api_base: 'https://api.openai.com/v1',
          },
          {
            name: 'fast',
            provider: 'bedrock',
            model: 'claude-3-5',
            api_base: 'https://bedrock.example',
          },
        ],
      }),
      'utf8',
    )

    const migrated = await loadModelConfig(dir)
    expect(migrated.raw).toEqual(defaultModelConfig())
  })
})

describe('model-config IO recovery', () => {
  it('round-trips v2 with private permissions and accepts a direct file path', async () => {
    const path = join(dir, 'custom-models.json')
    const data: ModelConfigV2 = {
      schemaVersion: 2,
      activeModelId: 'entry-codex',
      models: [entry()],
    }
    await saveModelConfig(path, data, { validateComplete: true })

    expect((await loadModelConfig(path)).raw).toEqual(data)
    expect((await stat(path)).mode & 0o777).toBe(0o600)
  })

  it('keeps the previous v2 snapshot when its durable rename fails', async () => {
    const path = join(dir, 'model_config.json')
    const original: ModelConfigV2 = {
      schemaVersion: 2,
      activeModelId: 'entry-codex',
      models: [entry({ modelId: 'gpt-5.4' })],
    }
    await saveModelConfig(path, original)

    await expect(
      saveModelConfig(
        path,
        {
          ...original,
          models: [entry({ modelId: 'gpt-5.4-mini' })],
        },
        {
          persistenceAdapter: createNodePersistenceAdapter({
            beforeOperation(operation) {
              if (operation === 'rename') throw new Error('injected rename')
            },
          }),
        },
      ),
    ).rejects.toMatchObject({
      code: 'persistence_io',
      operation: 'rename',
    })

    await expect(loadModelConfig(path)).resolves.toMatchObject({
      raw: original,
    })
    expect(
      (await readdir(dir)).filter((name) => name.includes('.tmp-')),
    ).toEqual([])
  })

  it('isolates malformed JSON and invalid v2 schema into corrupt backups', async () => {
    const path = join(dir, 'model_config.json')
    await writeFile(path, '{"models":[', 'utf8')
    expect((await loadModelConfig(dir)).raw).toEqual(defaultModelConfig())
    expect(existsSync(path)).toBe(false)
    expect(
      (await readdir(dir)).some((name) =>
        name.startsWith('model_config.json.corrupt-'),
      ),
    ).toBe(true)

    await writeFile(
      path,
      JSON.stringify({ schemaVersion: 2, activeModelId: null, models: {} }),
      'utf8',
    )
    expect((await loadModelConfig(dir)).raw).toEqual(defaultModelConfig())
    expect(existsSync(path)).toBe(false)

    await writeFile(
      path,
      JSON.stringify({
        agents: { defaults: [] },
        models: [],
        providers: { openai: 'invalid' },
      }),
      'utf8',
    )
    expect((await loadModelConfig(dir)).raw).toEqual(defaultModelConfig())
    expect(existsSync(path)).toBe(false)
  })
})
