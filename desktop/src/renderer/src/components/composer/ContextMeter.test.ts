// @vitest-environment jsdom
import { createApp, h, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionContextBreakdown } from '../../types'
import ContextMeter from './ContextMeter.vue'

let app: App | null = null
let host: HTMLDivElement | null = null

const SAMPLE_BREAKDOWN: SessionContextBreakdown = {
  sessionId: 'session-1',
  source: 'api_calibrated',
  usedTokens: 242_600,
  contextWindow: 1_000_000,
  ratio: 0.2426,
  remainingTokens: 757_400,
  autoCompactEnabled: true,
  autoCompactAtTokens: 850_000,
  categories: [
    {
      key: 'system',
      label: '系统提示词',
      tokens: 12_400,
      ratio: 0.0124,
      shareOfUsed: 12_400 / 242_600,
    },
    {
      key: 'tools',
      label: '工具定义',
      tokens: 28_600,
      ratio: 0.0286,
      shareOfUsed: 28_600 / 242_600,
      detail: '42 个工具',
    },
    {
      key: 'instructions',
      label: '规则与技能',
      tokens: 18_200,
      ratio: 0.0182,
      shareOfUsed: 18_200 / 242_600,
      detail: '3 段注入',
    },
    {
      key: 'compactionSummary',
      label: '历史压缩摘要',
      tokens: 10_000,
      ratio: 0.01,
      shareOfUsed: 10_000 / 242_600,
      detail: '已保留摘要',
    },
    {
      key: 'conversation',
      label: '对话消息',
      tokens: 46_800,
      ratio: 0.0468,
      shareOfUsed: 46_800 / 242_600,
      detail: '6 轮对话',
    },
    {
      key: 'toolResults',
      label: '工具结果与画面帧',
      tokens: 126_600,
      ratio: 0.1266,
      shareOfUsed: 126_600 / 242_600,
      detail: '14 次 · 3 帧',
    },
  ],
  lastUsage: {
    inputTokens: 60_000,
    cacheReadTokens: 182_600,
    cacheWriteTokens: 0,
    outputTokens: 1_200,
    cacheHitRate: 0.75,
  },
  canCompact: true,
  isBusy: false,
  isCompacting: false,
  compactDisabledReason: null,
  model: 'GPT-6.2-Sol',
  provider: 'openai_codex',
}

function mountMeter(overrides: Record<string, unknown> = {}) {
  const onCompact = vi.fn()
  const onHover = vi.fn()
  const props = reactive<Record<string, unknown>>({
    used: SAMPLE_BREAKDOWN.usedTokens,
    max: SAMPLE_BREAKDOWN.contextWindow,
    breakdown: SAMPLE_BREAKDOWN,
    compacting: false,
    onCompact,
    onHover,
    ...overrides,
  })
  host = document.createElement('div')
  document.body.append(host)
  app = createApp({ render: () => h(ContextMeter, props) })
  app.mount(host)
  return { root: host, props, onCompact, onHover }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  app?.unmount()
  app = null
  host?.remove()
  host = null
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('ContextMeter', () => {
  it('shows calibrated 6-category breakdown on hover without any bottom footer row', async () => {
    const { root, onHover } = mountMeter()
    const wrap = root.querySelector<HTMLElement>('.context-meter')!
    expect(root.querySelector('.trigger-pct')?.textContent?.trim()).toBe('24%')

    wrap.dispatchEvent(new MouseEvent('mouseenter'))
    expect(onHover).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    vi.advanceTimersByTime(130)
    await nextTick()

    const pop = document.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="上下文用量"]',
    )
    expect(pop).not.toBeNull()
    expect(pop!.textContent).toContain('242.6K / 1.0M')
    expect(pop!.textContent).toContain('24.3%')
    expect(pop!.querySelectorAll('.breakdown-item')).toHaveLength(6)
    expect(pop!.textContent).toContain('工具结果与画面帧')
    expect(pop!.textContent).toContain('14 次 · 3 帧')
    expect(pop!.textContent).toContain('缓存命中 75%')
    expect(pop!.textContent).toContain('剩余可用 757.4K')
    expect(pop!.querySelector<HTMLElement>('.threshold-tick')?.style.left).toBe(
      '85%',
    )
    // User explicitly requested removing the bottom compact hint/footer row.
    expect(pop!.textContent).not.toContain('点击圆环直接触发')
    expect(pop!.querySelector('button')).toBeNull()

    wrap.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('triggers compact immediately on click without secondary confirmation and ignores clicks while compacting', async () => {
    const { root, props, onCompact } = mountMeter()
    const trigger = root.querySelector<HTMLButtonElement>('.trigger')!
    trigger.click()
    expect(onCompact).toHaveBeenCalledOnce()

    props.compacting = true
    await nextTick()
    expect(trigger.getAttribute('data-tone')).toBe('compacting')
    expect(root.querySelector('.trigger-pct')?.textContent?.trim()).toBe(
      '压缩中',
    )
    trigger.click()
    expect(onCompact).toHaveBeenCalledOnce()
  })

  it('renders readonly CLI state cleanly for external CLI sessions', async () => {
    const { root } = mountMeter({
      used: 0,
      max: 1_000_000,
      breakdown: {
        ...SAMPLE_BREAKDOWN,
        source: 'external_cli',
        usedTokens: 0,
        ratio: 0,
        remainingTokens: 1_000_000,
        autoCompactEnabled: false,
        autoCompactAtTokens: null,
        categories: [],
        lastUsage: null,
        canCompact: false,
        compactDisabledReason: 'external_cli',
      },
    })
    const trigger = root.querySelector<HTMLButtonElement>('.trigger')!
    expect(trigger.getAttribute('data-tone')).toBe('readonly')
    expect(root.querySelector('.trigger-pct')?.textContent?.trim()).toBe('CLI')

    trigger.dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    const pop = document.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="上下文用量"]',
    )
    expect(pop?.textContent).toContain('外部托管')
    expect(pop?.textContent).toContain('外部 CLI 托管')
    expect(pop?.querySelector('.threshold-tick')).toBeNull()
  })

  it('renders compliant official CLI quota pill and popover when cliQuota is supplied', async () => {
    const { root } = mountMeter({
      used: 0,
      max: 272_000,
      breakdown: {
        ...SAMPLE_BREAKDOWN,
        source: 'external_cli',
        usedTokens: 0,
        ratio: 0,
        remainingTokens: 272_000,
        autoCompactEnabled: false,
        autoCompactAtTokens: null,
        categories: [],
        lastUsage: null,
        canCompact: false,
        compactDisabledReason: 'external_cli',
      },
      cliTitle: 'Codex CLI',
      cliQuota: {
        mode: 'exact',
        planLabel: 'Plus',
        windowLabel: '7 天窗口',
        usedPercent: 84,
        resetsAt: Date.now() + 90 * 60_000,
        limited: false,
        creditsBalance: null,
        sourceTag: '官方 RPC',
        usageUrl: 'https://chatgpt.com/codex/settings/usage',
        localStats: { turnsToday: 4, imagesToday: 1 },
        updatedAt: new Date().toISOString(),
      },
    })
    const trigger = root.querySelector<HTMLButtonElement>('.trigger')!
    expect(trigger.getAttribute('data-tone')).toBe('warn')
    expect(root.querySelector('.trigger-pct')?.textContent?.trim()).toBe(
      'week 84%',
    )

    trigger.dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    const pop = document.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="上下文用量"]',
    )
    expect(pop?.textContent).toContain('Codex CLI')
    expect(pop?.textContent).toContain('Plus')
    expect(pop?.textContent).toContain('今日对话 4 次 · 生图 1 张')
    expect(pop?.textContent).toContain('查看用量')
  })

  it('renders Antigravity dual-pool quota breakdown inside the popover', async () => {
    const { root } = mountMeter({
      used: 0,
      max: 1_000_000,
      breakdown: {
        ...SAMPLE_BREAKDOWN,
        source: 'external_cli',
        usedTokens: 0,
        ratio: 0,
        remainingTokens: 1_000_000,
        autoCompactEnabled: false,
        autoCompactAtTokens: null,
        categories: [],
        lastUsage: null,
        canCompact: false,
        compactDisabledReason: 'external_cli',
      },
      cliTitle: 'Antigravity (agy)',
      cliQuota: {
        mode: 'exact',
        planLabel: 'Google AI',
        windowLabel: '7 天窗口',
        usedPercent: 27,
        resetsAt: Date.now() + 6 * 86_400_000,
        limited: false,
        creditsBalance: '0',
        sourceTag: 'agy /usage 官方 CLI',
        usageUrl: 'https://antigravity.google/g1-upgrade',
        pools: [
          {
            id: 'gemini',
            label: 'Gemini 模型池',
            shortLabel: 'Gemini',
            weeklyUsedPercent: 27,
            weeklyResetsAt: Date.now() + 6 * 86_400_000,
            fiveHourUsedPercent: 9,
            fiveHourResetsAt: Date.now() + 4 * 3_600_000,
            limited: false,
          },
          {
            id: 'third_party',
            label: 'Claude & GPT 模型池',
            shortLabel: 'Claude/GPT',
            weeklyUsedPercent: 30,
            weeklyResetsAt: Date.now() + 86_400_000,
            fiveHourUsedPercent: 0,
            fiveHourResetsAt: null,
            limited: false,
          },
        ],
        localStats: { turnsToday: 2, imagesToday: 1 },
        updatedAt: new Date().toISOString(),
      },
    })
    expect(root.querySelector('.trigger-pct')?.textContent?.trim()).toBe(
      'Gemini week 27%',
    )
    const trigger = root.querySelector<HTMLButtonElement>('.trigger')!
    trigger.dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    const pop = document.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="上下文用量"]',
    )
    expect(
      pop?.querySelector('[data-cli-pool="gemini"]')?.textContent,
    ).toContain('Gemini 模型池')
    expect(
      pop?.querySelector('[data-cli-pool="third_party"]')?.textContent,
    ).toContain('Claude & GPT 模型池')
  })
})
