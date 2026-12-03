import { describe, expect, it } from 'vitest'
import type { CliBridgeQuota } from '../types'
import {
  formatLocalStatsSummary,
  formatPoolBadges,
  formatQuotaPillText,
  formatResetCountdown,
  formatWindowShort,
  percentTone,
  poolTone,
  quotaTone,
} from './cliQuotaFormat'

function makeQuota(patch: Partial<CliBridgeQuota> = {}): CliBridgeQuota {
  return {
    mode: 'exact',
    planLabel: 'Plus',
    windowLabel: '7 天窗口',
    usedPercent: 18,
    resetsAt: null,
    limited: false,
    creditsBalance: null,
    sourceTag: '官方 RPC',
    usageUrl: 'https://chatgpt.com/codex/settings/usage',
    localStats: { turnsToday: 0, imagesToday: 0 },
    updatedAt: null,
    ...patch,
  }
}

describe('cliQuotaFormat', () => {
  it('computes tone across normal, warn, error/limited, and null states', () => {
    expect(quotaTone(null)).toBe('neutral')
    expect(quotaTone(makeQuota({ usedPercent: 18 }))).toBe('ok')
    expect(quotaTone(makeQuota({ usedPercent: 80 }))).toBe('warn')
    expect(quotaTone(makeQuota({ usedPercent: 100 }))).toBe('error')
    expect(quotaTone(makeQuota({ usedPercent: 20, limited: true }))).toBe(
      'error',
    )
    expect(quotaTone(makeQuota({ mode: 'managed', usedPercent: null }))).toBe(
      'ok',
    )
  })

  it('formats reset countdowns cleanly', () => {
    const now = 1_700_000_000_000
    expect(formatResetCountdown(null, now)).toBe('')
    expect(formatResetCountdown(now - 1_000, now)).toBe('即将重置')
    expect(formatResetCountdown(now + 15 * 60_000, now)).toBe('15 分钟后重置')
    expect(formatResetCountdown(now + 2 * 3_600_000, now)).toBe('2 小时后重置')
    expect(formatResetCountdown(now + 2 * 3_600_000 + 30 * 60_000, now)).toBe(
      '2 小时 30 分钟后重置',
    )
    expect(formatResetCountdown(now + 26 * 3_600_000, now)).toBe(
      '1 天 2 小时后重置',
    )
  })

  it('formats window labels, pill text, and local telemetry summaries', () => {
    expect(formatWindowShort(makeQuota({ windowLabel: '7 天窗口' }))).toBe(
      'week',
    )
    expect(formatWindowShort(makeQuota({ windowLabel: '5 小时窗口' }))).toBe(
      '5h',
    )
    expect(formatQuotaPillText(null)).toBe('CLI')
    expect(formatQuotaPillText(makeQuota({ usedPercent: 42 }))).toBe(
      'week 42%',
    )
    expect(
      formatQuotaPillText(
        makeQuota({
          mode: 'passive',
          windowLabel: '5 小时窗口',
          usedPercent: null,
        }),
      ),
    ).toBe('对话同步')
    expect(
      formatQuotaPillText(
        makeQuota({
          mode: 'passive',
          windowLabel: '5 小时窗口',
          usedPercent: 60,
        }),
      ),
    ).toBe('5h 60%')
    expect(
      formatQuotaPillText(makeQuota({ mode: 'managed', usedPercent: null })),
    ).toBe('套餐托管')
    expect(
      formatQuotaPillText(
        makeQuota({ mode: 'managed', usedPercent: null, limited: true }),
      ),
    ).toBe('429 受限')

    expect(
      formatLocalStatsSummary(
        makeQuota({
          localStats: { turnsToday: 3, imagesToday: 2, sessionTokens: 12_400 },
        }),
      ),
    ).toBe('今日对话 3 次 · 生图 2 张 · 本机累计 12.4k tokens')
  })

  it('formats Antigravity dual-pool exact quotas and per-pool badges', () => {
    const dualQuota = makeQuota({
      mode: 'exact',
      planLabel: 'Google AI',
      usedPercent: 86,
      sourceTag: 'agy /usage 官方 CLI',
      pools: [
        {
          id: 'gemini',
          label: 'Gemini 模型池',
          shortLabel: 'Gemini',
          weeklyUsedPercent: 86,
          weeklyResetsAt: Date.now() + 86_400_000,
          fiveHourUsedPercent: 72,
          fiveHourResetsAt: Date.now() + 7_200_000,
          limited: false,
        },
        {
          id: 'third_party',
          label: 'Claude & GPT 模型池',
          shortLabel: 'Claude/GPT',
          weeklyUsedPercent: 30,
          weeklyResetsAt: Date.now() + 43_200_000,
          fiveHourUsedPercent: 0,
          fiveHourResetsAt: null,
          limited: false,
        },
      ],
    })
    expect(percentTone(86)).toBe('warn')
    expect(poolTone(dualQuota.pools![0]!)).toBe('warn')
    expect(poolTone(dualQuota.pools![1]!)).toBe('ok')
    expect(quotaTone(dualQuota)).toBe('warn')
    expect(formatQuotaPillText(dualQuota)).toBe('Gemini week 86%')
    expect(formatPoolBadges(dualQuota)).toEqual([
      { text: 'Gemini week 86%', tone: 'warn' },
      { text: 'Claude/GPT week 30%', tone: 'ok' },
    ])
  })
})
