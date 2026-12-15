// @vitest-environment jsdom
import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetModelAccessCache } from '../../../composables/useModelAccess'
import type { ModelAccessOverviewPayload } from '../../../types'
import SubscriptionAndBridgeGroup from './SubscriptionAndBridgeGroup.vue'

const api = vi.hoisted(() => ({
  getModelAccessOverview: vi.fn(),
  getCodexStatus: vi.fn(),
  startCodexLogin: vi.fn(),
  cancelCodexLogin: vi.fn(),
  useLocalCodex: vi.fn(),
  disconnectCodex: vi.fn(),
  syncCodexModels: vi.fn(),
  refreshCliBridges: vi.fn(),
  startCliSignIn: vi.fn(),
  saveCliModels: vi.fn(),
  setExternalCliMcp: vi.fn(),
}))

vi.mock('../../../api/model', () => api)
vi.mock('../../../api/backend', () => ({ openExternal: vi.fn() }))

function makeOverview(
  overrides: Partial<ModelAccessOverviewPayload> = {},
): ModelAccessOverviewPayload {
  return {
    codex: {
      provider: 'openai_codex',
      state: 'signed_in',
      source: 'codex_cli',
      accountLabel: 'plus@cutroom.dev',
      accountId: null,
      expiresAt: null,
      localCodexAvailable: true,
      authUrl: null,
      deviceCode: null,
      error: null,
    },
    codexModels: [],
    codexModelsSource: 'codex_cli',
    cliBridges: [
      {
        id: 'claude_code',
        title: 'Claude Code',
        executable: 'claude',
        executablePath: '/opt/homebrew/bin/claude',
        protocol: 'stream-json',
        version: '2.1.0',
        installed: true,
        accountState: 'signed_in',
        accountLabel: '本机终端已就绪',
        supportsNativeImageGen: false,
        quota: {
          mode: 'passive',
          planLabel: 'Pro / Max',
          windowLabel: '5 小时窗口',
          usedPercent: 34,
          resetsAt: Date.now() + 90 * 60_000,
          limited: false,
          creditsBalance: null,
          sourceTag: '流式事件同步',
          usageUrl: 'https://claude.ai/settings/usage',
          localStats: { turnsToday: 4, imagesToday: 0, sessionTokens: 12_400 },
          updatedAt: new Date().toISOString(),
        },
        models: [
          {
            slug: 'claude-sonnet-4-6',
            name: 'Claude Sonnet 4.6',
            description: '',
            efforts: ['low', 'medium', 'high'],
            defaultEffort: 'medium',
          },
        ],
        externalMcp: {
          connected: false,
          outdated: false,
          configPath: '/tmp/claude.json',
        },
        error: null,
      },
      {
        id: 'antigravity_cli',
        title: 'Antigravity CLI',
        executable: 'agy',
        executablePath: '/opt/homebrew/bin/agy',
        protocol: 'acp',
        version: '1.5.20',
        installed: true,
        accountState: 'signed_in',
        accountLabel: 'Google AI 套餐',
        supportsNativeImageGen: true,
        quota: {
          mode: 'managed',
          planLabel: 'Google AI',
          windowLabel: null,
          usedPercent: null,
          resetsAt: null,
          limited: false,
          creditsBalance: null,
          sourceTag: '套餐托管',
          usageUrl: 'https://one.google.com',
          localStats: { turnsToday: 2, imagesToday: 1 },
          updatedAt: new Date().toISOString(),
        },
        models: [
          {
            slug: 'gemini-3-pro',
            name: 'Gemini 3 Pro',
            description: '',
            efforts: ['low', 'medium', 'high'],
            defaultEffort: 'medium',
          },
        ],
        externalMcp: {
          connected: true,
          outdated: false,
          configPath: '/tmp/agy-mcp.json',
        },
        error: null,
      },
      {
        id: 'codex_cli',
        title: 'Codex CLI',
        executable: 'codex',
        executablePath: '/opt/homebrew/bin/codex',
        protocol: 'app-server',
        version: '0.116.0',
        installed: true,
        accountState: 'signed_in',
        accountLabel: 'plus@cutroom.dev (Plus)',
        supportsNativeImageGen: true,
        quota: {
          mode: 'exact',
          planLabel: 'Plus',
          windowLabel: '7 天窗口',
          usedPercent: 18,
          resetsAt: Date.now() + 3 * 3_600_000,
          limited: false,
          creditsBalance: '12.50',
          sourceTag: '官方 RPC',
          usageUrl: 'https://chatgpt.com/codex/settings/usage',
          localStats: { turnsToday: 5, imagesToday: 2 },
          updatedAt: new Date().toISOString(),
        },
        models: [
          {
            slug: 'gpt-5.4',
            name: 'GPT-5.4',
            description: '',
            efforts: ['low', 'medium', 'high'],
            defaultEffort: 'high',
          },
        ],
        externalMcp: {
          connected: false,
          outdated: false,
          configPath: '/tmp/codex.toml',
        },
        error: null,
      },
    ],
    checkedAt: new Date().toISOString(),
    probingCatalog: false,
    ...overrides,
  }
}

let app: App | null = null
let host: HTMLDivElement | null = null

function mountGroup(compact = true) {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp({
    render: () =>
      h(SubscriptionAndBridgeGroup, {
        compact,
        entries: [],
      }),
  })
  app.mount(host)
  return host
}

async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

beforeEach(() => {
  resetModelAccessCache()
  vi.clearAllMocks()
})

afterEach(() => {
  app?.unmount()
  app = null
  host?.remove()
  host = null
  resetModelAccessCache()
})

describe('SubscriptionAndBridgeGroup loading, cache & compliant quota behavior', () => {
  it('shows checking state with disabled loading buttons on all 3 official Agent cards before fast probe resolves', async () => {
    let resolveFast!: (value: ModelAccessOverviewPayload) => void
    let resolveFull!: (value: ModelAccessOverviewPayload) => void
    api.getModelAccessOverview.mockImplementation(
      (opts?: { mode?: 'fast' | 'full' }) => {
        if (opts?.mode === 'fast') {
          return new Promise<ModelAccessOverviewPayload>((resolve) => {
            resolveFast = resolve
          })
        }
        return new Promise<ModelAccessOverviewPayload>((resolve) => {
          resolveFull = resolve
        })
      },
    )

    const root = mountGroup(true)
    await nextTick()

    for (const id of [
      'claude_code',
      'codex_cli',
      'antigravity_cli',
      'grok_cli',
    ]) {
      expect(
        root.querySelector(`[data-access-status="${id}"]`)?.textContent?.trim(),
      ).toBe('检测中…')
    }
    expect(root.textContent).not.toContain('未安装')

    const buttons = [
      ...root.querySelectorAll<HTMLButtonElement>('button[aria-expanded]'),
    ]
    expect(buttons).toHaveLength(4)
    expect(buttons.every((btn) => btn.disabled)).toBe(true)

    resolveFast(makeOverview({ probingCatalog: true }))
    await flush()
    expect(
      root
        .querySelector('[data-access-status="codex_cli"]')
        ?.textContent?.trim(),
    ).toContain('已就绪')
    expect(
      root
        .querySelector('[data-access-status="claude_code"]')
        ?.textContent?.trim(),
    ).toContain('已就绪')
    expect(root.textContent).toContain('检测目录中…')
    const liveButtons = [
      ...root.querySelectorAll<HTMLButtonElement>('button[aria-expanded]'),
    ]
    expect(liveButtons.every((btn) => !btn.disabled)).toBe(true)

    resolveFull(makeOverview({ probingCatalog: false }))
    await flush()
    expect(root.textContent).not.toContain('检测目录中…')
    expect(root.textContent).toContain('详情')
  })

  it('reuses cached overview across unmount/remount without extra IPC calls', async () => {
    api.getModelAccessOverview.mockResolvedValue(makeOverview())

    const first = mountGroup(true)
    await flush()
    expect(
      first
        .querySelector('[data-access-status="codex_cli"]')
        ?.textContent?.trim(),
    ).toContain('已就绪')
    const callsAfterFirst = api.getModelAccessOverview.mock.calls.length
    expect(callsAfterFirst).toBeGreaterThanOrEqual(1)

    app!.unmount()
    host!.remove()

    const second = mountGroup(true)
    await nextTick()
    expect(
      second
        .querySelector('[data-access-status="codex_cli"]')
        ?.textContent?.trim(),
    ).toContain('已就绪')
    expect(
      second
        .querySelector('[data-access-status="antigravity_cli"]')
        ?.textContent?.trim(),
    ).toContain('已就绪')
    expect(second.textContent).not.toContain('plus@cutroom.dev')
    second
      .querySelector<HTMLButtonElement>(
        '[data-access-card="codex_cli"] button[aria-expanded]',
      )!
      .click()
    await nextTick()
    expect(second.textContent).toContain('plus@cutroom.dev')
    expect(api.getModelAccessOverview.mock.calls.length).toBe(callsAfterFirst)
  })

  it.each(['antigravity_cli', 'codex_cli'])(
    'submits a cloneable catalog selection for %s without resetting an existing effort',
    async (cli) => {
      api.getModelAccessOverview.mockResolvedValue(makeOverview())
      api.saveCliModels.mockImplementation(async (input) => {
        structuredClone(input)
        return { savedEntryIds: ['saved'] }
      })
      const root = mountGroup(false)
      await flush()
      root
        .querySelector<HTMLButtonElement>(`[data-testid="save-cli-${cli}"]`)!
        .click()
      await flush()
      expect(root.querySelector('.access-feedback')?.textContent).toContain(
        '已同步',
      )
      const model = api.saveCliModels.mock.lastCall?.[0].models[0]
      expect(model.reasoningEfforts).toBeInstanceOf(Array)
      expect(model).not.toHaveProperty('reasoningEffort')
    },
  )

  it('renders compliant exact, passive and managed/limited quota panels inside expanded official cards', async () => {
    const overview = makeOverview()
    // Mark Antigravity as 429 limited to verify warning styling
    overview.cliBridges[1]!.quota!.limited = true
    api.getModelAccessOverview.mockResolvedValue(overview)

    const root = mountGroup(false)
    await flush()

    const codexPanel = root.querySelector<HTMLElement>(
      '[data-access-card="codex_cli"] .quota-section',
    )!
    expect(codexPanel.dataset.quotaMode).toBe('exact')
    expect(codexPanel.textContent).toContain('7 天窗口 · 已用 18%')
    expect(codexPanel.textContent).toContain('官方 RPC')
    expect(codexPanel.textContent).toContain('点数 12.50')
    expect(
      codexPanel.querySelector<HTMLElement>('.meter-fill')?.style.transform,
    ).toBe('scaleX(0.18)')
    // MCP toggle is removed from Settings (default-on MCP control)
    expect(root.textContent).not.toContain('外部终端 MCP')

    const claudePanel = root.querySelector<HTMLElement>(
      '[data-access-card="claude_code"] .quota-section',
    )!
    expect(claudePanel.dataset.quotaMode).toBe('passive')
    expect(claudePanel.textContent).toContain('5 小时窗口 · 已用 34%')
    expect(claudePanel.textContent).toContain('本机累计 12.4k tokens')

    const agyPanel = root.querySelector<HTMLElement>(
      '[data-access-card="antigravity_cli"] .quota-section',
    )!
    expect(
      root.querySelector('[data-access-status="antigravity_cli"]')?.textContent,
    ).toContain('限流')
    expect(agyPanel.dataset.quotaMode).toBe('managed')
    expect(agyPanel.classList.contains('is-limited')).toBe(true)
    expect(agyPanel.textContent).toContain('当前已触发官方限流 (429)')
  })

  it.each([
    [false, false, '已就绪'],
    [true, false, '部分模型受限'],
    [true, true, '额度受限'],
  ] as const)(
    'shows dual-pool limits (%s, %s) as %s',
    async (first, second, expected) => {
      const overview = makeOverview()
      overview.cliBridges[1]!.quota = {
        mode: 'exact',
        planLabel: 'Google AI',
        windowLabel: '7 天窗口',
        usedPercent: 27,
        resetsAt: Date.now() + 6 * 86_400_000,
        limited: first && second,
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
            limited: first,
          },
          {
            id: 'third_party',
            label: 'Claude & GPT 模型池',
            shortLabel: 'Claude/GPT',
            weeklyUsedPercent: 30,
            weeklyResetsAt: Date.now() + 86_400_000,
            fiveHourUsedPercent: 0,
            fiveHourResetsAt: null,
            limited: second,
          },
        ],
        localStats: { turnsToday: 2, imagesToday: 1 },
        updatedAt: new Date().toISOString(),
      }
      api.getModelAccessOverview.mockResolvedValue(overview)

      const root = mountGroup(false)
      await flush()

      const agyPanel = root.querySelector<HTMLElement>(
        '[data-access-card="antigravity_cli"] .quota-section',
      )!
      expect(
        root.querySelector('[data-access-status="antigravity_cli"]')
          ?.textContent,
      ).toContain(expected)
      expect(agyPanel.dataset.quotaMode).toBe('exact')
      expect(agyPanel.textContent).toContain(
        first
          ? second
            ? '当前套餐已达上限'
            : '部分模型池已达上限'
          : '实时套餐额度',
      )
      expect(
        agyPanel.querySelector('[data-quota-pool="gemini"]')?.textContent,
      ).toContain('Gemini 模型池')
      expect(
        agyPanel.querySelector('[data-quota-pool="third_party"]')?.textContent,
      ).toContain('Claude & GPT 模型池')
      expect(agyPanel.textContent).toContain('套餐点数：0')
    },
  )
})
