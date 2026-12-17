import { describe, expect, it } from 'vitest'
import {
  providerIconAsset,
  providerIconFallback,
  providerIconGlyph,
  providerIconIsMonochrome,
  providerIconMaskCssUrl,
} from './providerIcons'

describe('providerIcons', () => {
  it.each([
    ['openai', 'openai.svg'],
    ['codex', 'codex.svg'],
    ['openai_codex', 'codex.svg'],
    ['antigravity', 'antigravity.svg'],
    ['antigravity_cli', 'antigravity.svg'],
    ['gemini_cli', 'gemini.svg'],
    ['claude-code', 'claude.svg'],
    ['anthropic', 'anthropic.svg'],
    ['dashscope', 'qwen.svg'],
    ['moonshot', 'kimi.svg'],
    ['volcengine', 'volcengine-color.svg'],
    ['volcengine_coding_plan', 'volcengine-color.svg'],
    ['qianfan', 'baidu.svg'],
    ['groq', 'groq.svg'],
    ['lm-studio', 'lmstudio.svg'],
    ['vllm', 'vllm-color.svg'],
  ])('maps %s to the pinned provider asset', (iconId, fileName) => {
    expect(providerIconAsset(iconId)).toMatch(
      new RegExp(`/provider-logos/${fileName}$`),
    )
  })
  it('keeps external agent logos readable as monochrome masks in both themes', () => {
    expect(providerIconIsMonochrome('codex')).toBe(true)
    expect(providerIconIsMonochrome('openai_codex')).toBe(true)
    expect(providerIconIsMonochrome('antigravity')).toBe(true)
    expect(providerIconIsMonochrome('antigravity_cli')).toBe(true)
    expect(providerIconIsMonochrome('claude-code')).toBe(true)
    expect(providerIconIsMonochrome('gemini_cli')).toBe(false)
  })

  it('returns null for providers without a copied upstream asset', () => {
    expect(providerIconAsset('ovms')).toBeNull()
    expect(providerIconAsset('custom')).toBeNull()
    expect(providerIconAsset(null)).toBeNull()
  })

  it('gives every active ACP and media provider a logo or a generic glyph', () => {
    for (const name of [
      'claude_code',
      'codex_cli',
      'antigravity_cli',
      'grok_cli',
      'dashscope',
      'volcengine',
    ]) {
      expect(
        providerIconAsset(name) ?? providerIconGlyph(name),
        name,
      ).toBeTruthy()
    }
    expect(providerIconGlyph('ovms')).toBe('server')
    expect(providerIconGlyph('custom')).toBe('custom')
    expect(providerIconGlyph('openai')).toBeNull()
  })

  it('creates a stable initial fallback from the display name', () => {
    expect(providerIconFallback('LM Studio')).toBe('L')
    expect(providerIconFallback('  智谱 GLM  ')).toBe('智')
    expect(providerIconFallback('')).toBe('?')
  })

  it('identifies monochrome assets that can follow the active theme', () => {
    expect(providerIconIsMonochrome('openai')).toBe(true)
    expect(providerIconIsMonochrome('anthropic')).toBe(true)
    expect(providerIconIsMonochrome('longcat')).toBe(true)
    expect(providerIconIsMonochrome('gemini')).toBe(false)
    expect(providerIconIsMonochrome('custom')).toBe(false)
  })

  it('quotes inline SVG data URIs before using them as CSS masks', () => {
    expect(
      providerIconMaskCssUrl(
        "data:image/svg+xml,%3csvg%20fill='currentColor'%3e",
      ),
    ).toBe(`url("data:image/svg+xml,%3csvg%20fill='currentColor'%3e")`)
  })
})
