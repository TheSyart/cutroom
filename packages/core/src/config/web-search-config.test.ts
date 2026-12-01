import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseLocalConfig, type LocalConfig } from './local-config'
import { WebSearchConfigStore } from './web-search-config'
import { createLocalKeySealer } from '../security/secret-sealer'
import { makeApi } from '../api/test-helpers'
import { invokeCoreOperation } from '../api/operations'

describe('WebSearchConfigStore (DeepSeek default search)', () => {
  let root = ''

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'cutroom-web-search-'))
  })

  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true })
  })

  function createStore(options?: {
    models?: Array<{
      entryId: string
      apiBase: string | null
      apiKey: string | null
    }>
    fetch?: typeof fetch
  }) {
    let localConfig: LocalConfig = parseLocalConfig({})
    const modelConfig = {
      activeModelId: options?.models?.[0]?.entryId ?? null,
      models: options?.models ?? [],
    }
    const sealer = createLocalKeySealer(root)
    const store = new WebSearchConfigStore({
      stateRoot: root,
      sealer,
      getLocalConfig: () => localConfig,
      setLocalConfig: (next) => {
        localConfig = next
      },
      getModelConfig: () => modelConfig,
      fetch: options?.fetch,
    })
    return { store, sealer }
  }

  it('defaults enabled=true with inactive state until a DeepSeek key is provided', async () => {
    const { store } = createStore()
    await store.load()
    expect(store.describe()).toEqual({
      provider: 'deepseek',
      enabled: true,
      active: false,
      keySource: 'none',
      hasDedicatedKey: false,
      keyTail: null,
      reusableModelKeyTail: null,
    })

    const saved = await store.update({ apiKey: 'sk-deepseek-9876' })
    expect(saved).toMatchObject({
      provider: 'deepseek',
      enabled: true,
      active: true,
      keySource: 'dedicated',
      hasDedicatedKey: true,
      keyTail: '9876',
    })

    // Persists sealed key across reload.
    const second = createStore().store
    await second.load()
    expect(second.describe()).toMatchObject({
      active: true,
      keySource: 'dedicated',
      keyTail: '9876',
    })

    // Turning off switch deactivates without erasing key.
    expect((await store.update({ enabled: false })).active).toBe(false)
    expect((await store.update({ enabled: true })).active).toBe(true)
    expect((await store.update({ apiKey: null })).active).toBe(false)
  })

  it('automatically reuses an official DeepSeek model route key and ignores third-party proxies', async () => {
    const proxyStore = createStore({
      models: [
        {
          entryId: 'proxy-ds',
          apiBase: 'https://proxy.example.com/v1',
          apiKey: 'sk-proxy-1111',
        },
      ],
    }).store
    await proxyStore.load()
    expect(proxyStore.describe().active).toBe(false)
    expect(proxyStore.describe().keySource).toBe('none')

    const officialStore = createStore({
      models: [
        {
          entryId: 'official-ds',
          apiBase: 'https://api.deepseek.com',
          apiKey: 'sk-official-4321',
        },
      ],
    }).store
    await officialStore.load()
    expect(officialStore.describe()).toMatchObject({
      enabled: true,
      active: true,
      keySource: 'model-route',
      hasDedicatedKey: false,
      keyTail: '4321',
      reusableModelKeyTail: '4321',
    })
  })

  it('exposes web_search in HarnessHost dynamically once a DeepSeek key is saved via Core API', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              url: 'https://www.deepseek.com/',
              title: 'DeepSeek',
              snippet: 'DeepSeek official site',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    const { api } = await makeApi({
      replies: [{ text: 'ok' }],
      extra: { webSearchFetch: mockFetch },
    })
    try {
      const initial = await invokeCoreOperation(api, 'webSearch.getConfig', [])
      expect(initial.enabled).toBe(true)
      expect(initial.active).toBe(false)
      expect(
        api.host.tools.schemas().some((tool) => tool.name === 'web_search'),
      ).toBe(false)

      const updated = await invokeCoreOperation(api, 'webSearch.setConfig', [
        { apiKey: 'sk-live-deepseek-5678' },
      ])
      expect(updated.active).toBe(true)
      expect(
        api.host.tools.schemas().some((tool) => tool.name === 'web_search'),
      ).toBe(true)

      const tested = await invokeCoreOperation(api, 'webSearch.test', [])
      expect(tested.ok).toBe(true)
      expect(tested.resultCount).toBe(1)
    } finally {
      await api.close()
    }
  })
})
