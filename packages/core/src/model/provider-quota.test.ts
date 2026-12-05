import { describe, expect, it, vi } from 'vitest'
import type { ModelEntry } from '../config/model-config'
import {
  detectProviderQuotaRoute,
  ProviderQuotaService,
} from './provider-quota'

function makeEntry(overrides: Partial<ModelEntry>): ModelEntry {
  return {
    entryId: 'e1',
    id: 'm1',
    name: 'Test',
    provider: 'deepseek',
    protocol: 'openai',
    apiBase: 'https://api.deepseek.com/v1',
    apiKey: 'sk-test-key',
    modelId: 'deepseek-chat',
    mainModelId: 'deepseek-chat',
    contextWindowTokens: 1_000_000,
    maxTokens: 8192,
    ...overrides,
  } as ModelEntry
}

describe('provider-quota routing and queries', () => {
  it('routes all supported coding plans and balance APIs and silently ignores unsupported hosts', () => {
    expect(
      detectProviderQuotaRoute('https://api.kimi.com/coding/v1')?.kind,
    ).toBe('coding_plan')
    expect(
      detectProviderQuotaRoute('https://open.bigmodel.cn/api/paas/v4')?.kind,
    ).toBe('coding_plan')
    expect(detectProviderQuotaRoute('https://api.minimaxi.com/v1')?.kind).toBe(
      'coding_plan',
    )
    expect(
      detectProviderQuotaRoute('https://token-plan-cn.xiaomimimo.com/v1')?.kind,
    ).toBe('coding_plan')

    expect(
      detectProviderQuotaRoute('https://api.deepseek.com/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'deepseek',
    })
    expect(
      detectProviderQuotaRoute('https://api.siliconflow.cn/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'siliconflow',
    })
    expect(
      detectProviderQuotaRoute('https://openrouter.ai/api/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'openrouter',
    })
    expect(
      detectProviderQuotaRoute('https://api.moonshot.cn/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'moonshot',
    })
    expect(
      detectProviderQuotaRoute('https://api.stepfun.com/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'stepfun',
    })
    expect(
      detectProviderQuotaRoute('https://api.xiaomimimo.com/v1'),
    ).toMatchObject({
      kind: 'balance',
      id: 'mimo',
    })

    // Unsupported endpoints return null silently
    expect(detectProviderQuotaRoute('https://api.openai.com/v1')).toBeNull()
    expect(detectProviderQuotaRoute('http://localhost:11434/v1')).toBeNull()
    expect(
      detectProviderQuotaRoute('https://custom.internal.corp/v1'),
    ).toBeNull()
  })

  it('queries DeepSeek balance and Kimi Coding Plan dual windows with TTL cache', async () => {
    const mockFetch = vi.fn(async (url: string | URL) => {
      const s = String(url)
      if (s.includes('api.deepseek.com/user/balance')) {
        return new Response(
          JSON.stringify({
            is_available: true,
            balance_infos: [
              {
                currency: 'CNY',
                total_balance: '42.50',
                granted_balance: '10.00',
                topped_up_balance: '32.50',
              },
            ],
          }),
          { status: 200 },
        )
      }
      if (s.includes('api.kimi.com/coding/v1/usages')) {
        return new Response(
          JSON.stringify({
            usage: {
              limit: 1000,
              used: 330,
              resetTime: '2026-12-10T00:00:00Z',
            },
            limits: [
              {
                window: { duration: 5, timeUnit: 'TIME_UNIT_HOUR' },
                detail: {
                  limit: 100,
                  used: 27,
                  resetTime: '2026-12-03T12:00:00Z',
                },
              },
            ],
          }),
          { status: 200 },
        )
      }
      return new Response('Not found', { status: 404 })
    })

    const svc = new ProviderQuotaService(mockFetch as unknown as typeof fetch)
    const entries = [
      makeEntry({
        provider: 'deepseek',
        apiBase: 'https://api.deepseek.com/v1',
      }),
      makeEntry({
        entryId: 'e2',
        provider: 'kimi_coding_plan',
        apiBase: 'https://api.kimi.com/coding/v1',
      }),
      makeEntry({
        entryId: 'e3',
        provider: 'openai',
        apiBase: 'https://api.openai.com/v1',
      }),
    ]

    const first = await svc.queryForEntries(entries)
    expect(first.deepseek).toMatchObject({
      kind: 'balance',
      currency: 'CNY',
      remaining: 42.5,
      formatted: '¥42.50',
    })
    expect(first.kimi_coding_plan).toMatchObject({
      kind: 'coding_plan',
    })
    if (first.kimi_coding_plan?.kind === 'coding_plan') {
      expect(first.kimi_coding_plan.windows).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: 'weekly',
            shortLabel: 'week',
            usedPercent: 33,
          }),
          expect.objectContaining({
            id: 'fiveHour',
            shortLabel: '5h',
            usedPercent: 27,
          }),
        ]),
      )
    }
    expect(first.openai).toBeUndefined()
    expect(mockFetch).toHaveBeenCalledTimes(2)

    // Second call uses TTL cache without extra network requests
    const cached = await svc.queryForEntries(entries)
    expect(cached.deepseek?.kind).toBe('balance')
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })
})
