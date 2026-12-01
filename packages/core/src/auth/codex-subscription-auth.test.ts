import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CodexSubscriptionAuth,
  bundledCodexModels,
  decodeCodexJwt,
  parseCodexDebugModelsOutput,
} from './codex-subscription-auth'
import { SubscriptionAuthStore } from './subscription-auth-store'
import { routeFromEntry } from '../llm/route'
import { compatibilityEntryForTest } from '../config/model-config'

const tempDirs: string[] = []
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-codex-auth-'))
  tempDirs.push(dir)
  return dir
}

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${header}.${body}.sig`
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('CodexSubscriptionAuth & tri-mode isolation', () => {
  it('decodes chatgpt_account_id, email, and exp from JWT', () => {
    const token = makeFakeJwt({
      exp: 1_900_000_000,
      'https://api.openai.com/auth': { chatgpt_account_id: 'acct_123' },
      'https://api.openai.com/profile': { email: 'director@cutroom.dev' },
    })
    expect(decodeCodexJwt(token)).toEqual({
      accountId: 'acct_123',
      email: 'director@cutroom.dev',
      expMs: 1_900_000_000_000,
    })
  })

  it('reuses local ~/.codex/auth.json safely, single-flight refreshes, and never deletes external auth on disconnect', async () => {
    const dir = makeTempDir()
    const externalAuthPath = join(dir, 'external-codex-auth.json')
    const nowMs = 1_800_000_000_000
    const expiredAccess = makeFakeJwt({
      exp: Math.floor((nowMs - 60_000) / 1000),
      'https://api.openai.com/auth': { chatgpt_account_id: 'acct_local' },
      'https://api.openai.com/profile': { email: 'user@example.com' },
    })
    const freshAccess = makeFakeJwt({
      exp: Math.floor((nowMs + 3_600_000) / 1000),
      'https://api.openai.com/auth': { chatgpt_account_id: 'acct_local' },
      'https://api.openai.com/profile': { email: 'user@example.com' },
    })
    writeFileSync(
      externalAuthPath,
      JSON.stringify({
        tokens: {
          access_token: expiredAccess,
          refresh_token: 'rt_old',
          account_id: 'acct_local',
        },
      }),
      'utf8',
    )

    const refreshFn = vi.fn(async () => ({
      access: freshAccess,
      refresh: 'rt_new',
      expires: nowMs + 3_600_000,
      accountId: 'acct_local',
    }))

    const auth = new CodexSubscriptionAuth(dir, {
      externalAuthPath,
      refreshFn,
      now: () => nowMs,
    })

    expect(auth.getStatus()).toMatchObject({
      state: 'signed_in',
      source: 'codex_cli',
      accountLabel: 'user@example.com',
      localCodexAvailable: true,
    })

    // Concurrent calls share one single-flight refresh.
    const [t1, t2] = await Promise.all([
      auth.getAccessToken(),
      auth.getAccessToken(),
    ])
    expect(t1).toBe(freshAccess)
    expect(t2).toBe(freshAccess)
    expect(refreshFn).toHaveBeenCalledTimes(1)

    // External auth.json received the rotated refresh_token cleanly.
    const updatedExternal = JSON.parse(readFileSync(externalAuthPath, 'utf8'))
    expect(updatedExternal.tokens.refresh_token).toBe('rt_new')

    // Disconnecting in Cutroom NEVER deletes user's external auth.json.
    const disconnected = auth.disconnect()
    expect(disconnected.state).toBe('signed_out')
    expect(disconnected.localCodexAvailable).toBe(true)
    expect(existsSync(externalAuthPath)).toBe(true)

    // Re-enabling local sharing works instantly.
    expect(auth.useLocalCodex().state).toBe('signed_in')
  })

  it('seals Cutroom-owned OAuth credentials separately from model_config.json', () => {
    const dir = makeTempDir()
    const sealer = {
      available: true,
      seal: (plain: string, ctx: string) => `el1:${Buffer.from(`${ctx}:${plain}`).toString('base64')}`,
      open: (sealed: string, ctx: string) => {
        const raw = Buffer.from(sealed.slice(4), 'base64').toString('utf8')
        if (!raw.startsWith(`${ctx}:`)) throw new Error('bad ctx')
        return raw.slice(ctx.length + 1)
      },
    }
    const store = new SubscriptionAuthStore(dir, sealer)
    store.saveCodex({
      access: 'secret_access',
      refresh: 'secret_refresh',
      expires: 1_900_000_000_000,
      accountId: 'acct_1',
      email: 'me@cutroom.dev',
      updatedAt: '2026-11-25T00:00:00Z',
    })
    const diskText = readFileSync(store.filePath, 'utf8')
    expect(diskText).not.toContain('secret_access')
    expect(diskText).not.toContain('secret_refresh')
    expect(diskText).toContain('el1:')
    expect(store.load().codex).toMatchObject({
      access: 'secret_access',
      refresh: 'secret_refresh',
      accountId: 'acct_1',
      email: 'me@cutroom.dev',
    })
  })

  it('parses `codex debug models` JSON and falls back cleanly to bundled GPT-5.6 models', async () => {
    const parsed = parseCodexDebugModelsOutput(
      `log line\n${JSON.stringify({
        models: [
          {
            slug: 'gpt-5.6-sol',
            display_name: 'GPT-5.6 Sol',
            visibility: 'list',
            priority: 1,
            default_reasoning_level: 'high',
            supported_reasoning_levels: [{ effort: 'low' }, { effort: 'high' }, { effort: 'xhigh' }],
          },
          { slug: 'hidden-internal', visibility: 'hide', priority: 0 },
        ],
      })}`,
    )
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({
      id: 'gpt-5.6-sol',
      name: 'GPT-5.6 Sol',
      efforts: ['low', 'high', 'xhigh'],
      defaultEffort: 'high',
    })

    const bundled = bundledCodexModels()
    expect(bundled.some((m) => m.id === 'gpt-5.6-sol')).toBe(true)
    expect(bundled.some((m) => m.id === 'gpt-5.6-luna')).toBe(true)
  })

  it('fetches live latest models (e.g. gpt-6.2-sol) directly from Codex backend when signed in, preserving real context_window & vision', async () => {
    const dir = makeTempDir()
    const externalAuthPath = join(dir, 'external-codex-auth.json')
    const nowMs = 1_800_000_000_000
    const access = makeFakeJwt({
      exp: Math.floor((nowMs + 3_600_000) / 1000),
      'https://api.openai.com/auth': { chatgpt_account_id: 'acct_live' },
      'https://api.openai.com/profile': { email: 'pro@example.com' },
    })
    writeFileSync(
      externalAuthPath,
      JSON.stringify({
        tokens: {
          access_token: access,
          refresh_token: 'rt_ok',
          account_id: 'acct_live',
        },
      }),
      'utf8',
    )
    const fetchCodexModels = vi.fn(async () =>
      JSON.stringify({
        models: [
          {
            slug: 'gpt-6.2-sol',
            display_name: 'GPT-6.2-Sol',
            visibility: 'list',
            priority: 1,
            context_window: 500_000,
            input_modalities: ['text', 'image'],
            default_reasoning_level: 'low',
            supported_reasoning_levels: [
              { effort: 'low' },
              { effort: 'medium' },
              { effort: 'high' },
              { effort: 'xhigh' },
              { effort: 'max' },
            ],
          },
          {
            slug: 'gpt-6.2-astra',
            display_name: 'GPT-6.2-Astra',
            visibility: 'list',
            priority: 2,
            context_window: 272_000,
            input_modalities: ['text', 'image'],
            default_reasoning_level: 'low',
            supported_reasoning_levels: [{ effort: 'high' }, { effort: 'xhigh' }],
          },
        ],
      }),
    )
    const runCodexModels = vi.fn(async () => null)
    const auth = new CodexSubscriptionAuth(dir, {
      externalAuthPath,
      fetchCodexModels,
      runCodexModels,
      now: () => nowMs,
    })

    const listed = await auth.listModels({ forceRefresh: true })
    expect(listed.source).toBe('codex_api')
    expect(listed.models.map((m) => m.id)).toEqual([
      'gpt-6.2-sol',
      'gpt-6.2-astra',
    ])
    expect(listed.models[0]).toMatchObject({
      id: 'gpt-6.2-sol',
      contextWindow: 500_000,
      vision: true,
    })
    expect(fetchCodexModels).toHaveBeenCalledWith({
      accessToken: access,
      accountId: 'acct_live',
    })
    expect(runCodexModels).not.toHaveBeenCalled()

    // Route & profile also infer full vision/reasoning + xhigh/max for gpt-6.2-sol.
    const route = routeFromEntry(
      compatibilityEntryForTest({
        entryId: 'codex-62',
        provider: 'openai_codex',
        protocol: 'openai-codex',
        authMode: 'oauth',
        oauthProvider: 'openai_codex',
        modelId: 'gpt-6.2-sol',
        apiBase: 'https://chatgpt.com/backend-api',
        apiKey: null,
        contextWindowTokens: 500_000,
        maxTokens: 128_000,
        reasoningEffort: 'xhigh',
      }),
    )
    expect(route).toMatchObject({
      adapter: 'pi-ai',
      protocol: 'openai-codex',
      vision: true,
      reasoning: true,
      defaultReasoningEffort: 'xhigh',
    })
    expect(route.reasoningEfforts).toContain('xhigh')
    expect(route.reasoningEfforts).toContain('max')
  })

  it('routes openai-codex and google-genai through pi-ai while rejecting cli-bridge from LlmClient', () => {
    const codexRoute = routeFromEntry(
      compatibilityEntryForTest({
        entryId: 'codex-1',
        provider: 'openai_codex',
        protocol: 'openai-codex',
        authMode: 'oauth',
        oauthProvider: 'openai_codex',
        modelId: 'gpt-5.6-sol',
        apiBase: 'https://chatgpt.com/backend-api',
        apiKey: null,
        contextWindowTokens: 272_000,
        maxTokens: 128_000,
        reasoningEffort: 'high',
      }),
    )
    expect(codexRoute).toMatchObject({
      adapter: 'pi-ai',
      protocol: 'openai-codex',
      authMode: 'oauth',
      vision: true,
      reasoning: true,
    })

    const geminiRoute = routeFromEntry(
      compatibilityEntryForTest({
        entryId: 'gem-1',
        provider: 'gemini',
        protocol: 'google-genai',
        modelId: 'gemini-3.1-pro-preview',
        apiBase: 'https://generativelanguage.googleapis.com/v1beta',
        apiKey: 'AIzaTestKey',
        contextWindowTokens: 1_000_000,
        maxTokens: 65_536,
        reasoningEffort: 'high',
      }),
    )
    expect(geminiRoute).toMatchObject({
      adapter: 'pi-ai',
      protocol: 'google-genai',
      vision: true,
      reasoning: true,
    })

    expect(() =>
      routeFromEntry(
        compatibilityEntryForTest({
          entryId: 'cli-1',
          provider: 'antigravity_cli',
          protocol: 'cli-bridge',
          authMode: 'external_cli',
          cliBridge: { cli: 'antigravity_cli', slug: 'gemini-3.1-pro' },
          modelId: 'gemini-3.1-pro',
          apiBase: 'cli://antigravity',
          apiKey: null,
          contextWindowTokens: 1_000_000,
          maxTokens: 65_536,
          reasoningEffort: null,
        }),
      ),
    ).toThrow(/external_cli/i)
  })
})
