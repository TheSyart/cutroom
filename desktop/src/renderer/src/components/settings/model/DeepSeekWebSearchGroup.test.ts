// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DeepSeekWebSearchGroup from './DeepSeekWebSearchGroup.vue'

const { core } = vi.hoisted(() => ({ core: vi.fn() }))
vi.mock('../../../api/http', () => ({ core }))

let app: App | undefined
let root: HTMLDivElement
let state: {
  provider: 'deepseek'
  enabled: boolean
  active: boolean
  keySource: 'dedicated' | 'model-route' | 'none'
  hasDedicatedKey: boolean
  keyTail: string | null
  reusableModelKeyTail: string | null
}

beforeEach(() => {
  state = {
    provider: 'deepseek',
    enabled: true,
    active: false,
    keySource: 'none',
    hasDedicatedKey: false,
    keyTail: null,
    reusableModelKeyTail: null,
  }
  core.mockImplementation(
    async (op: string, input?: Record<string, unknown>) => {
      if (op === 'webSearch.getConfig') return { ...state }
      if (op === 'webSearch.setConfig') {
        if (typeof input?.enabled === 'boolean') state.enabled = input.enabled
        if (input && 'apiKey' in input) {
          if (input.apiKey) {
            state.hasDedicatedKey = true
            state.keySource = 'dedicated'
            state.keyTail = String(input.apiKey).slice(-4)
          } else {
            state.hasDedicatedKey = false
            state.keySource = state.reusableModelKeyTail
              ? 'model-route'
              : 'none'
            state.keyTail = state.reusableModelKeyTail
          }
        }
        state.active = state.enabled && state.keySource !== 'none'
        return { ...state }
      }
      if (op === 'webSearch.test') {
        return { ok: true, resultCount: 2, latencyMs: 120 }
      }
      throw new Error(op)
    },
  )
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  root.remove()
  core.mockReset()
})

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

describe('DeepSeekWebSearchGroup', () => {
  it('defaults enabled, activates after saving an API key, tests search, and clears cleanly', async () => {
    app = createApp(DeepSeekWebSearchGroup)
    app.mount(root)
    await flush()

    expect(
      root.querySelector('[data-testid="web-search-status"]')?.textContent,
    ).toContain('填写 API Key 后开启')

    ;[...root.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
      .find((el) => el.textContent?.includes('独立搜索密钥'))!
      .click()
    await nextTick()
    const input = root.querySelector<HTMLInputElement>(
      '[data-testid="web-search-key-input"]',
    )!
    input.value = 'sk-deepseek-7890'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    root
      .querySelector<HTMLButtonElement>('[data-testid="web-search-save-key"]')!
      .click()
    await flush()

    expect(core).toHaveBeenCalledWith('webSearch.setConfig', {
      apiKey: 'sk-deepseek-7890',
      enabled: true,
    })
    expect(
      root.querySelector('[data-testid="web-search-status"]')?.textContent,
    ).toContain('已开启 · 独立密钥 …7890')

    root
      .querySelector<HTMLButtonElement>('[data-testid="web-search-test"]')!
      .click()
    await flush()
    expect(
      root.querySelector('[data-testid="web-search-feedback"]')?.textContent,
    ).toContain('返回 2 条搜索结果')

    root
      .querySelector<HTMLButtonElement>('[data-testid="web-search-clear-key"]')!
      .click()
    await flush()
    expect(core).toHaveBeenCalledWith('webSearch.setConfig', { apiKey: null })
  })
})
