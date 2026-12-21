import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  activeEntry,
  loadModelConfig,
  MODEL_CONFIG_FILE,
  purgeDeprecatedLlmFiles,
} from './model-config'

const temps: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-acp-migration-'))
  temps.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of temps.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('ACP-only model_config migration & deprecated LLM cleanup', () => {
  it('strips API Key / Coding Plan / Codex OAuth entries on load, switches activeModelId to ACP, and rewrites clean config', async () => {
    const dir = makeTempDir()
    const file = join(dir, MODEL_CONFIG_FILE)
    writeFileSync(
      file,
      JSON.stringify(
        {
          schemaVersion: 2,
          activeModelId: 'legacy-deepseek',
          policy: {
            fallback: {
              enabled: true,
              entryId: 'legacy-openai',
              triggerOn: ['rate_limit'],
            },
            cost: { maxUsdPerAgentTurn: 2 },
          },
          models: [
            {
              entryId: 'legacy-deepseek',
              provider: 'deepseek',
              protocol: 'anthropic',
              authMode: 'api_key',
              modelId: 'deepseek-chat',
              apiBase: 'https://api.deepseek.com/anthropic',
              apiKey: 'sk-secret-deepseek-key',
              contextWindowTokens: 128_000,
              maxTokens: 8_192,
            },
            {
              entryId: 'legacy-openai',
              provider: 'openai',
              protocol: 'openai',
              authMode: 'api_key',
              modelId: 'gpt-5',
              apiBase: 'https://api.openai.com/v1',
              apiKey: 'sk-secret-openai-key',
              contextWindowTokens: 200_000,
              maxTokens: 16_384,
            },
            {
              entryId: 'legacy-codex-oauth',
              provider: 'openai',
              protocol: 'openai-codex',
              authMode: 'oauth',
              modelId: 'gpt-5.3-codex',
              apiBase: 'https://chatgpt.com/backend-api/codex',
              apiKey: null,
              contextWindowTokens: 400_000,
              maxTokens: 32_768,
            },
            {
              entryId: 'acp-agy-pro',
              provider: 'antigravity_cli',
              protocol: 'cli-bridge',
              authMode: 'external_cli',
              modelId: 'gemini-3.1-pro',
              displayName: 'Gemini 3.1 Pro',
              apiBase: 'cli://antigravity',
              apiKey: null,
              cliBridge: { cli: 'antigravity_cli', slug: 'gemini-3.1-pro' },
              contextWindowTokens: 1_000_000,
              maxTokens: 65_536,
              reasoningEffort: 'medium',
            },
          ],
        },
        null,
        2,
      ),
    )

    const loaded = await loadModelConfig(dir)
    expect(loaded.models).toHaveLength(1)
    expect(loaded.models[0]?.entryId).toBe('acp-agy-pro')
    expect(loaded.activeModelId).toBe('acp-agy-pro')
    expect(activeEntry(loaded)?.modelId).toBe('gemini-3.1-pro')
    expect(loaded.rejectedEntries).toEqual([])

    const disk = JSON.parse(readFileSync(file, 'utf8'))
    expect(disk.activeModelId).toBe('acp-agy-pro')
    expect(disk.models).toHaveLength(1)
    expect(disk.models[0].entryId).toBe('acp-agy-pro')
    expect(disk.models[0].apiKey).toBeNull()
    expect(disk.policy).toBeUndefined()
    expect(readFileSync(file, 'utf8')).not.toContain('sk-secret-')
  })

  it('clears activeModelId cleanly when legacy config had only API Key entries', async () => {
    const dir = makeTempDir()
    const file = join(dir, MODEL_CONFIG_FILE)
    writeFileSync(
      file,
      JSON.stringify({
        schemaVersion: 2,
        activeModelId: 'only-key',
        models: [
          {
            entryId: 'only-key',
            provider: 'dashscope',
            protocol: 'openai',
            authMode: 'api_key',
            modelId: 'qwen-max',
            apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
            apiKey: 'sk-dashscope-llm',
            contextWindowTokens: 128_000,
            maxTokens: 8_192,
          },
        ],
      }),
    )

    const loaded = await loadModelConfig(dir)
    expect(loaded.models).toEqual([])
    expect(loaded.activeModelId).toBeNull()
    expect(activeEntry(loaded)).toBeUndefined()
  })

  it('removes oauth_credentials.json and web-search.json while 100% preserving Aliyun/Volcengine media suite configs', async () => {
    const dir = makeTempDir()
    writeFileSync(join(dir, 'oauth_credentials.json'), '{"codex":{}}')
    writeFileSync(join(dir, 'web-search.json'), '{"provider":"deepseek"}')
    writeFileSync(
      join(dir, 'media_suite_config.json'),
      '{"aliyun":{"apiKey":"sealed:aliyun"},"volcengine":{"arkApiKey":"sealed:volc"}}',
    )
    writeFileSync(join(dir, 'video-analysis.json'), '{"language":"zh"}')
    writeFileSync(
      join(dir, 'image-generation.json'),
      '{"preferredProvider":"auto"}',
    )

    const removed = await purgeDeprecatedLlmFiles(dir)
    expect(removed.sort()).toEqual([
      'oauth_credentials.json',
      'web-search.json',
    ])
    expect(existsSync(join(dir, 'oauth_credentials.json'))).toBe(false)
    expect(existsSync(join(dir, 'web-search.json'))).toBe(false)
    expect(existsSync(join(dir, 'media_suite_config.json'))).toBe(true)
    expect(existsSync(join(dir, 'video-analysis.json'))).toBe(true)
    expect(existsSync(join(dir, 'image-generation.json'))).toBe(true)
    expect(
      readFileSync(join(dir, 'media_suite_config.json'), 'utf8'),
    ).toContain('sealed:aliyun')
    expect(
      readFileSync(join(dir, 'media_suite_config.json'), 'utf8'),
    ).toContain('sealed:volc')
  })
})
