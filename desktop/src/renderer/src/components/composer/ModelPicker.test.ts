// @vitest-environment jsdom
import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ModelEntry } from '../../types'
import ModelPicker from './ModelPicker.vue'

let app: App | null = null

afterEach(() => {
  app?.unmount()
  app = null
  document.body.innerHTML = ''
})

async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

describe('ModelPicker (DS-02 v2.9)', () => {
  it('renders unified trigger with model + thinking and omits legacy motion badge', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'main',
            provider: 'deepseek',
            modelId: 'deepseek-chat',
            effectiveDisplayName: 'DeepSeek',
          } as ModelEntry,
        ],
        activeId: 'main',
        label: 'DeepSeek',
        reasoningLabel: '高',
        reasoningValue: 'high',
        reasoningOptions: [
          { value: 'low', label: '低' },
          { value: 'high', label: '高' },
        ],
        providerOptions: [
          { name: 'deepseek', displayName: 'DeepSeek' } as never,
        ],
      }),
    )
    app.mount(host)
    await flush()

    const trigger = host.querySelector<HTMLElement>(
      '[data-testid="model-trigger"]',
    )!
    expect(trigger.textContent).toContain('DeepSeek')
    expect(
      host.querySelector('[data-testid="trigger-effort"]')?.textContent,
    ).toContain('高')
    expect(host.querySelector('[data-testid="trigger-motion"]')).toBeNull()
  })

  it('keeps the model list clean without an inline 添加模型… button', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [],
        activeId: '',
        label: '',
        reasoningLabel: '',
        reasoningValue: '',
        reasoningOptions: [],
        providerOptions: [],
      }),
    )
    app.mount(host)
    await flush()
    host
      .querySelector<HTMLButtonElement>('[data-testid="model-trigger"]')!
      .click()
    await flush()
    expect(
      document.querySelector('[data-testid="model-picker-add"]'),
    ).toBeNull()
  })

  it('renders dedicated full-height 思考强度 pane without legacy 动效强度 pane', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const selectReasoning = vi.fn()
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'main',
            provider: 'deepseek',
            modelId: 'deepseek-chat',
            effectiveDisplayName: 'DeepSeek',
          } as ModelEntry,
        ],
        activeId: 'main',
        label: 'DeepSeek',
        reasoningLabel: '中',
        reasoningValue: 'medium',
        reasoningOptions: [
          { value: null, label: '默认' },
          { value: 'low', label: '低' },
          { value: 'medium', label: '中' },
          {
            value: 'high',
            label: '高',
            description: '选「中」时也按「高」发送',
          },
        ],
        providerOptions: [],
        onSelectReasoning: selectReasoning,
      }),
    )
    app.mount(host)
    await flush()
    host
      .querySelector<HTMLButtonElement>('[data-testid="model-trigger"]')!
      .click()
    await flush()

    const effortPane = document.querySelector('[data-testid="effort-pane"]')!
    expect(effortPane.textContent).toContain('思考强度')
    expect(effortPane.textContent).toContain('3档')
    expect(document.querySelector('[data-testid="motion-pane"]')).toBeNull()

    const highBtn = document.querySelector<HTMLButtonElement>(
      '[data-effort-option="high"]',
    )!
    expect(highBtn.title).toBe('选「中」时也按「高」发送')
    highBtn.click()
    await flush()
    expect(selectReasoning).toHaveBeenCalledWith('high')
  })

  it('collapses the right column cleanly when the active model has no reasoning options', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'main',
            provider: 'deepseek',
            modelId: 'deepseek-chat',
            effectiveDisplayName: 'DeepSeek',
          } as ModelEntry,
        ],
        activeId: 'main',
        label: 'DeepSeek',
        reasoningLabel: '',
        reasoningValue: '',
        reasoningOptions: [],
        providerOptions: [],
      }),
    )
    app.mount(host)
    await flush()
    host
      .querySelector<HTMLButtonElement>('[data-testid="model-trigger"]')!
      .click()
    await flush()

    const panel = document.querySelector('[data-testid="model-picker-panel"]')!
    expect(panel.classList.contains('no-right')).toBe(true)
    expect(document.querySelector('[data-testid="effort-pane"]')).toBeNull()
  })

  it('renders pinned single-row quota footer for active ACP pool and balance for API vendors', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
      h(ModelPicker, {
        entries: [
          {
            entryId: 'ds-1',
            provider: 'deepseek',
            protocol: 'openai',
            authMode: 'api_key',
            modelId: 'deepseek-chat',
            effectiveDisplayName: 'DeepSeek',
          } as ModelEntry,
          {
            entryId: 'codex-1',
            provider: 'codex_cli',
            protocol: 'cli-bridge',
            authMode: 'external_cli',
            cliBridge: { cli: 'codex_cli', slug: 'gpt-6.1-terra' },
            modelId: 'gpt-6.1-terra',
            effectiveDisplayName: 'GPT 6.1 Terra',
          } as ModelEntry,
        ],
        activeId: 'codex-1',
        label: 'GPT 6.1 Terra',
        reasoningLabel: '高',
        reasoningValue: 'high',
        reasoningOptions: [
          { value: 'low', label: '低' },
          { value: 'high', label: '高' },
        ],
        providerOptions: [
          { name: 'deepseek', displayName: 'DeepSeek' } as never,
          {
            name: 'codex_cli',
            displayName: 'Codex CLI',
            isCliBridge: true,
            accessKind: 'cli_bridge',
          } as never,
        ],
        cliBridges: [
          {
            id: 'codex_cli',
            title: 'Codex CLI',
            executable: 'codex',
            executablePath: '/usr/local/bin/codex',
            protocol: 'app-server',
            version: '0.116.0',
            installed: true,
            accountState: 'signed_in',
            accountLabel: null,
            supportsNativeImageGen: true,
            quota: {
              mode: 'exact',
              planLabel: 'Pro Lite',
              windowLabel: '7 天窗口',
              usedPercent: 1,
              resetsAt: null,
              limited: false,
              creditsBalance: null,
              sourceTag: '官方 RPC',
              usageUrl: 'https://chatgpt.com/codex/settings/usage',
              pools: [
                {
                  id: 'codex',
                  label: 'Codex 套餐',
                  shortLabel: 'Codex',
                  weeklyUsedPercent: 1,
                  weeklyResetsAt: null,
                  fiveHourUsedPercent: null,
                  fiveHourResetsAt: null,
                  limited: false,
                },
              ],
              localStats: { turnsToday: 1, imagesToday: 0 },
              updatedAt: null,
            },
            models: [],
            externalMcp: { connected: false, outdated: false, configPath: '' },
            error: null,
          },
        ],
        providerQuotas: {
          deepseek: {
            kind: 'balance',
            provider: 'deepseek',
            apiBase: 'https://api.deepseek.com/v1',
            label: 'DeepSeek',
            remaining: 28.4,
            currency: 'CNY',
            formatted: '¥28.40',
            details: [],
            low: false,
            depleted: false,
            sourceHint: 'GET api.deepseek.com/user/balance',
            updatedAt: new Date().toISOString(),
          },
        },
      }),
    )
    app.mount(host)
    await flush()
    host
      .querySelector<HTMLButtonElement>('[data-testid="model-trigger"]')!
      .click()
    await flush()

    const foot = document.querySelector('[data-testid="dock-quota-footer"]')!
    expect(foot.textContent).toContain('套餐额度')
    expect(foot.textContent).toContain('week')
    expect(foot.textContent).toContain('1%')
    expect(foot.textContent).not.toContain('5h')

    // Switch left rail to DeepSeek -> footer switches to 账户余额 ¥28.40 CNY
    document
      .querySelector<HTMLButtonElement>('[data-rail-vendor="deepseek"]')!
      .click()
    await flush()
    const dsFoot = document.querySelector('[data-testid="dock-quota-footer"]')!
    expect(dsFoot.textContent).toContain('账户余额')
    expect(dsFoot.textContent).toContain('¥28.40 CNY')
  })
})
