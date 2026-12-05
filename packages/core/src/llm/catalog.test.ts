import { describe, expect, it } from 'vitest'
import {
  PROVIDERS,
  findByName,
  normalizeApiBase,
  providerOptions,
  type ProviderProtocol,
} from './catalog'

const dualProtocolBases: Record<string, string> = {
  deepseek: 'https://api.deepseek.com/anthropic',
  dashscope: 'https://dashscope.aliyuncs.com/apps/anthropic',
  moonshot: 'https://api.moonshot.cn/anthropic',
  zhipu: 'https://open.bigmodel.cn/api/anthropic',
  volcengine: 'https://ark.cn-beijing.volces.com/api/compatible',
  volcengine_coding_plan: 'https://ark.cn-beijing.volces.com/api/coding',
  byteplus: 'https://ark.ap-southeast.bytepluses.com/api/coding',
  minimax: 'https://api.minimax.io/anthropic',
  stepfun: 'https://api.stepfun.com/step_plan',
  xiaomi_mimo: 'https://api.xiaomimimo.com/anthropic',
  longcat: 'https://api.longcat.chat/anthropic',
  qianfan: 'https://qianfan.baidubce.com/anthropic/coding',
  siliconflow: 'https://api.siliconflow.cn',
}

describe('provider registry', () => {
  it('exposes the five supported tri-mode protocols', () => {
    const protocols = new Set(
      PROVIDERS.flatMap((provider) => provider.protocols),
    )

    expect(protocols).toEqual(
      new Set<ProviderProtocol>([
        'openai',
        'anthropic',
        'google-genai',
        'cli-bridge',
      ]),
    )
    expect(findByName('anthropic')).toMatchObject({
      protocols: ['anthropic'],
      defaultProtocol: 'anthropic',
      apiBases: { anthropic: 'https://api.anthropic.com' },
      defaultApiBase: 'https://api.anthropic.com',
    })
    expect(findByName('openai')).toMatchObject({
      protocols: ['openai'],
      defaultProtocol: 'openai',
      apiBases: { openai: 'https://api.openai.com/v1' },
    })
    expect(PROVIDERS.every((provider) => !('backend' in provider))).toBe(true)
  })

  it.each(Object.entries(dualProtocolBases))(
    '%s supports OpenAI and Anthropic with the verified Anthropic base',
    (name, anthropicBase) => {
      const provider = findByName(name)

      expect(provider?.protocols).toEqual(['openai', 'anthropic'])
      expect(provider?.defaultProtocol).toBe('openai')
      expect(provider?.apiBases.anthropic).toBe(anthropicBase)
      expect(provider?.apiBases.openai).toBeTruthy()
      expect(provider?.modelDiscovery).toMatchObject({
        openai: 'openai_compat',
        anthropic: 'anthropic',
      })
    },
  )

  it('requires custom callers to select a protocol and provide a base', () => {
    const custom = findByName('custom')

    expect(custom).toMatchObject({
      protocols: ['openai', 'anthropic'],
      defaultProtocol: null,
      modelDiscovery: {
        openai: 'openai_compat',
        anthropic: 'anthropic',
      },
      isDirect: true,
    })
    expect(custom?.apiBases).toEqual({})
  })

  it.each([
    'azure_openai',
    'azure-openai',
    'AZURE_OPENAI',
    'bedrock',
    'github_copilot',
    'github-copilot',
  ])('does not resolve removed provider alias %s', (name) => {
    expect(findByName(name)).toBeUndefined()
  })

  it('registers unified official CLI bridges and retires legacy openai_codex and gemini_cli', () => {
    expect(PROVIDERS).toHaveLength(35)
    expect(findByName('openai_codex')).toBeUndefined()
    expect(findByName('gemini_cli')).toBeUndefined()
    expect(findByName('grok_cli')).toMatchObject({
      accessKind: 'cli_bridge',
      billingCategory: 'acp',
      iconId: 'xai',
      protocols: ['cli-bridge'],
    })
    expect(findByName('kimi_coding_plan')?.billingCategory).toBe('coding_plan')
    expect(findByName('minimax_coding_plan')?.billingCategory).toBe(
      'coding_plan',
    )
    expect(findByName('zhipu_coding_plan')?.billingCategory).toBe('coding_plan')
    expect(findByName('xiaomi_mimo_token_plan')?.billingCategory).toBe(
      'coding_plan',
    )
    expect(findByName('claude_code')).toMatchObject({
      accessKind: 'cli_bridge',
      iconId: 'anthropic',
      protocols: ['cli-bridge'],
      defaultProtocol: 'cli-bridge',
    })
    expect(findByName('antigravity_cli')).toMatchObject({
      accessKind: 'cli_bridge',
      iconId: 'antigravity',
      protocols: ['cli-bridge'],
    })
    expect(findByName('codex_cli')).toMatchObject({
      accessKind: 'cli_bridge',
      iconId: 'codex',
      protocols: ['cli-bridge'],
    })
    expect(findByName('moonshot')).toMatchObject({
      websiteUrl: 'https://platform.moonshot.cn',
      apiBases: { openai: 'https://api.moonshot.cn/v1' },
      modelOverrides: [
        ['kimi-k2', { temperature: 1 }],
        ['kimi-k2.5', { temperature: 1 }],
        ['kimi-k2.6', { temperature: 1 }],
      ],
    })
    expect(findByName('gemini')?.protocols).toEqual(['openai', 'google-genai'])
    expect(findByName('ollama')).toMatchObject({
      region: 'local',
      isLocal: true,
      apiBases: { openai: 'http://localhost:11434/v1' },
    })
  })

  it.each([
    [
      'openai',
      'https://api.example.test/v1/chat/completions/',
      'https://api.example.test/v1',
    ],
    [
      'anthropic',
      'https://api.example.test/v1/messages/',
      'https://api.example.test',
    ],
    ['openai', 'https://api.example.test/v1/', 'https://api.example.test/v1'],
    [
      'anthropic',
      'https://api.example.test/v1/',
      'https://api.example.test/v1',
    ],
  ] satisfies Array<[ProviderProtocol, string, string]>)(
    'normalizes %s API base %s without deleting required path segments',
    (protocol, input, expected) => {
      expect(normalizeApiBase(protocol, input)).toBe(expected)
    },
  )

  it('exposes protocol-aware UI metadata without removed providers', () => {
    const options = providerOptions()
    const deepseek = options.find((option) => option.name === 'deepseek')

    expect(options).toHaveLength(PROVIDERS.length)
    expect(options.some((option) => option.name === 'azure_openai')).toBe(false)
    expect(options.some((option) => option.name === 'github_copilot')).toBe(
      false,
    )
    expect(options.some((option) => option.name === 'openai_codex')).toBe(false)
    expect(options.some((option) => option.name === 'gemini_cli')).toBe(false)
    expect(options.some((option) => option.name === 'claude_code')).toBe(true)
    expect(options.some((option) => option.name === 'antigravity_cli')).toBe(
      true,
    )
    expect(options.some((option) => option.name === 'codex_cli')).toBe(true)
    expect(deepseek).toMatchObject({
      protocols: ['openai', 'anthropic'],
      defaultProtocol: 'openai',
      apiBases: {
        openai: 'https://api.deepseek.com',
        anthropic: 'https://api.deepseek.com/anthropic',
      },
      iconId: 'deepseek',
      modelDiscovery: {
        openai: 'openai_compat',
        anthropic: 'anthropic',
      },
      reasoningAdapter: {
        openai: 'thinking_toggle',
        anthropic: 'anthropic',
      },
    })
  })
})
