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
      accountLabel: 'editor@cutroom.dev',
      accountId: 'acc-1',
      expiresAt: Date.now() + 3_600_000,
      localCodexAvailable: true,
      authUrl: null,
      deviceCode: null,
      error: null,
    },
    codexModels: [
      {
        id: 'gpt-6.2-sol',
        name: 'GPT-6.2-Sol',
        description: '',
        contextWindow: 1_000_000,
        maxTokens: 64_000,
        vision: true,
        reasoning: true,
        efforts: ['low', 'medium', 'high'],
        defaultEffort: 'high',
      },
    ],
    codexModelsSource: 'codex_api',
    cliBridges: [
      {
        id: 'antigravity_cli',
        title: 'Antigravity CLI',
        executable: 'agy',
        executablePath: '/opt/homebrew/bin/agy',
        installed: true,
        accountState: 'signed_in',
        models: [
          {
            slug: 'gemini-4-neon',
            name: 'Gemini 4 Neon',
            description: '',
            efforts: ['low', 'medium', 'high'],
            defaultEffort: 'medium',
          },
        ],
        externalMcp: {
          connected: true,
          outdated: false,
          configPath: '/tmp/mcp.json',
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

function mountGroup() {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp({
    render: () =>
      h(SubscriptionAndBridgeGroup, {
        compact: true,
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

describe('SubscriptionAndBridgeGroup loading & cache behavior', () => {
  it('shows checking state with disabled loading buttons on both cards before fast probe resolves (no 未连接 flicker)', async () => {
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

    const root = mountGroup()
    await nextTick()

    const codexStatus = root.querySelector('[data-access-status="codex"]')
    const cliStatus = root.querySelector('[data-access-status="cli-bridge"]')
    expect(codexStatus?.textContent?.trim()).toBe('检测中…')
    expect(cliStatus?.textContent?.trim()).toBe('检测中…')
    expect(root.textContent).not.toContain('未连接')
    expect(root.textContent).not.toContain('连接 GPT')
    expect(root.textContent).not.toContain('连接 Gemini')

    const buttons = [
      ...root.querySelectorAll<HTMLButtonElement>('button[aria-expanded]'),
    ]
    expect(buttons).toHaveLength(2)
    expect(buttons.every((btn) => btn.disabled)).toBe(true)

    // Phase 1 fast resolves -> cards immediately display connected state while catalog probes
    resolveFast(makeOverview({ probingCatalog: true }))
    await flush()
    expect(codexStatus?.textContent?.trim()).toBe('已连接')
    expect(cliStatus?.textContent?.trim()).toBe('1 个可用')
    expect(root.textContent).toContain('同步目录中…')
    expect(buttons.every((btn) => !btn.disabled)).toBe(true)

    // Phase 2 full resolves -> probing indicator clears
    resolveFull(makeOverview({ probingCatalog: false }))
    await flush()
    expect(root.textContent).not.toContain('同步目录中…')
    expect(root.textContent).toContain('管理连接')
  })

  it('reuses cached overview across unmount/remount without reloading or flickering', async () => {
    api.getModelAccessOverview.mockResolvedValue(makeOverview())

    const first = mountGroup()
    await flush()
    expect(
      first.querySelector('[data-access-status="codex"]')?.textContent?.trim(),
    ).toBe('已连接')
    const callsAfterFirst = api.getModelAccessOverview.mock.calls.length
    expect(callsAfterFirst).toBeGreaterThanOrEqual(1)

    app!.unmount()
    host!.remove()

    const second = mountGroup()
    await nextTick()
    expect(
      second.querySelector('[data-access-status="codex"]')?.textContent?.trim(),
    ).toBe('已连接')
    expect(
      second
        .querySelector('[data-access-status="cli-bridge"]')
        ?.textContent?.trim(),
    ).toBe('1 个可用')
    expect(api.getModelAccessOverview.mock.calls.length).toBe(callsAfterFirst)
  })
})
