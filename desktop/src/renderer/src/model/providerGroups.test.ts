import { describe, expect, it } from 'vitest'
import { formatTokenCount } from '../components/settings/model/modelFormModel'
import type { ModelEntry, ProviderOption } from '../types'
import {
  accessModeLabel,
  credentialSourceEntry,
  groupEntriesByProvider,
  isOfficialCliGroup,
  providerCredentialState,
  providerEndpointSummary,
  providerNameParts,
  providerSections,
} from './providerGroups'

const deepseek: ProviderOption = {
  name: 'deepseek',
  displayName: 'DeepSeek',
  protocols: ['openai', 'anthropic'],
  defaultProtocol: 'openai',
  apiBases: {
    openai: 'https://api.deepseek.com',
    anthropic: 'https://api.deepseek.com/anthropic',
  },
  iconId: 'deepseek',
  region: 'cn',
}

const ollama: ProviderOption = {
  name: 'ollama',
  displayName: 'Ollama',
  protocols: ['openai'],
  defaultProtocol: 'openai',
  apiBases: { openai: 'http://localhost:11434/v1' },
  iconId: 'ollama',
  region: 'local',
  isLocal: true,
}

const options: ProviderOption[] = [
  deepseek,
  ollama,
  { name: 'openai', displayName: 'OpenAI', region: 'foreign' },
  { name: 'openrouter', displayName: 'OpenRouter', region: 'aggregator' },
  { name: 'custom', displayName: 'Custom', region: 'other' },
  { name: 'visual', displayName: 'Visual Provider' },
]

function entry(patch: Partial<ModelEntry>): ModelEntry {
  return {
    entryId: 'a',
    provider: 'deepseek',
    protocol: 'openai',
    modelId: 'deepseek-chat',
    effectiveDisplayName: 'deepseek-chat',
    apiKey: '***1234',
    apiBase: 'https://api.deepseek.com',
    contextWindowTokens: 128_000,
    maxTokens: 8_000,
    reasoningEffort: null,
    resolvedProfile: {} as ModelEntry['resolvedProfile'],
    ...patch,
  }
}

describe('provider groups', () => {
  it('groups entries by provider in first-appearance order', () => {
    const groups = groupEntriesByProvider(
      [
        entry({ entryId: 'a' }),
        entry({ entryId: 'b', provider: 'ollama', apiKey: '' }),
        entry({ entryId: 'c', modelId: 'deepseek-reasoner' }),
        entry({ entryId: 'd', provider: 'retired', apiKey: '' }),
      ],
      options,
    )
    expect(groups.map((group) => group.provider)).toEqual([
      'deepseek',
      'ollama',
      'retired',
    ])
    expect(groups[0]!.entries.map((item) => item.entryId)).toEqual(['a', 'c'])
    expect(groups[0]!.label).toBe('DeepSeek')
    // An unknown provider keeps its registry name as label and icon id.
    expect(groups[2]).toMatchObject({ label: 'retired', iconId: 'retired' })
  })

  it('summarises credentials, endpoints and the key source', () => {
    const [ds, local] = groupEntriesByProvider(
      [
        entry({ entryId: 'a', apiKey: '' }),
        entry({
          entryId: 'b',
          protocol: 'anthropic',
          apiBase: 'https://api.deepseek.com/anthropic',
        }),
        entry({
          entryId: 'c',
          provider: 'ollama',
          apiKey: '',
          apiBase: 'http://localhost:11434/v1',
        }),
      ],
      options,
    )
    expect(providerCredentialState(ds!)).toBe('missing')
    expect(providerCredentialState(local!)).toBe('keyless')
    expect(
      providerCredentialState({ entries: [entry({})], option: deepseek }),
    ).toBe('ok')
    expect(credentialSourceEntry(ds)?.entryId).toBe('b')
    expect(credentialSourceEntry(local)).toBeNull()
    expect(providerEndpointSummary(ds!)).toBe(
      'api.deepseek.com · OpenAI / Anthropic',
    )
    expect(providerEndpointSummary(local!)).toBe('localhost:11434 · OpenAI')
  })

  it('splits a parenthesised note off catalog names for picker tiles', () => {
    expect(providerNameParts('SiliconFlow (硅基流动)')).toEqual({
      name: 'SiliconFlow',
      note: '硅基流动',
    })
    expect(providerNameParts('VolcEngine 火山方舟 (含豆包)')).toEqual({
      name: 'VolcEngine 火山方舟',
      note: '含豆包',
    })
    expect(providerNameParts('智谱（GLM）')).toEqual({
      name: '智谱',
      note: 'GLM',
    })
    expect(providerNameParts('OpenAI')).toEqual({ name: 'OpenAI', note: '' })
  })

  it('splits the catalog into region sections and filters by name', () => {
    expect(
      providerSections(options).map((section) => [
        section.label,
        section.providers.map((provider) => provider.name),
      ]),
    ).toEqual([
      ['国内厂商', ['deepseek']],
      ['海外厂商', ['openai']],
      ['聚合平台', ['openrouter']],
      ['本地部署', ['ollama']],
      ['自定义', ['custom', 'visual']],
    ])
    expect(
      providerSections(options, 'open').flatMap((section) =>
        section.providers.map((provider) => provider.name),
      ),
    ).toEqual(['openai', 'openrouter'])
    expect(providerSections(options, 'nothing')).toEqual([])
  })

  it('recognizes unified Official Agent CLI groups and legacy Codex entries without missing-key warnings', () => {
    const [codexGroup, agyGroup, claudeGroup, legacyCodexGroup] =
      groupEntriesByProvider(
        [
          entry({
            entryId: 'codex-1',
            provider: 'codex_cli',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
            modelId: 'gpt-5.4',
            apiKey: '',
            apiBase: '',
          }),
          entry({
            entryId: 'agy-1',
            provider: 'antigravity_cli',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            cliBridge: { cli: 'antigravity_cli', slug: 'gemini-3-pro' },
            modelId: 'gemini-3-pro',
            apiKey: '',
            apiBase: '',
          }),
          entry({
            entryId: 'claude-1',
            provider: 'claude_code',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            cliBridge: { cli: 'claude_code', slug: 'claude-sonnet-4-6' },
            modelId: 'claude-sonnet-4-6',
            apiKey: '',
            apiBase: '',
          }),
          entry({
            entryId: 'legacy-codex-1',
            provider: 'openai_codex',
            protocol: 'openai-codex',
            modelId: 'gpt-5.4',
            apiKey: '',
            apiBase: '',
          }),
        ],
        [
          {
            name: 'codex_cli',
            displayName: 'Codex CLI',
            iconId: 'codex',
            isCliBridge: true,
          },
          {
            name: 'antigravity_cli',
            displayName: 'Antigravity CLI (agy)',
            iconId: 'antigravity',
            isCliBridge: true,
          },
          {
            name: 'claude_code',
            displayName: 'Claude Code',
            iconId: 'claude_code',
            isCliBridge: true,
          },
        ],
      )
    expect(providerCredentialState(codexGroup!)).toBe('cli_bridge')
    expect(providerCredentialState(agyGroup!)).toBe('cli_bridge')
    expect(providerCredentialState(claudeGroup!)).toBe('cli_bridge')
    expect(providerCredentialState(legacyCodexGroup!)).toBe('cli_bridge')
    expect(isOfficialCliGroup(codexGroup!)).toBe(true)
    expect(isOfficialCliGroup(agyGroup!)).toBe(true)
    expect(isOfficialCliGroup(legacyCodexGroup!)).toBe(true)
    expect(accessModeLabel(codexGroup!)).toBe('官方 Agent')
    expect(accessModeLabel(agyGroup!)).toBe('官方 Agent')
    expect(accessModeLabel(claudeGroup!)).toBe('官方 Agent')
    expect(providerEndpointSummary(codexGroup!)).toContain(
      'Codex (codex) · app-server',
    )
    expect(providerEndpointSummary(agyGroup!)).toContain(
      'Antigravity (agy) · ACP',
    )
    expect(providerEndpointSummary(claudeGroup!)).toContain(
      'Claude Code (claude) · stream-json',
    )
  })
})

describe('token counts', () => {
  it('formats token counts compactly', () => {
    expect(formatTokenCount(8_000)).toBe('8K')
    expect(formatTokenCount(131_072)).toBe('131K')
    expect(formatTokenCount(1_000_000)).toBe('1M')
    expect(formatTokenCount(1_048_576)).toBe('1.05M')
    expect(formatTokenCount(0)).toBe('')
  })
})
