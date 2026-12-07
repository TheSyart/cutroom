// @vitest-environment jsdom
import { createApp, nextTick, reactive, ref, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ModelAccessOverviewPayload } from '../../types'
import ImageGenerationSection from './ImageGenerationSection.vue'

const { core, selectView, selectAsset, refreshFromDisk, mockOverview } =
  vi.hoisted(() => ({
    core: vi.fn(),
    selectView: vi.fn(),
    selectAsset: vi.fn(),
    refreshFromDisk: vi.fn(),
    mockOverview: { value: null as ModelAccessOverviewPayload | null },
  }))
vi.mock('../../api/http', () => ({ core }))
vi.mock('../../composables/useModelAccess', () => ({
  useModelAccess: () => ({
    overview: ref(mockOverview.value),
    load: vi.fn(async () => mockOverview.value),
  }),
}))
const state = reactive({
  sessionId: '',
  project: null as { assets: { id: string }[] } | null,
})
vi.mock('../editing/editingStore', () => ({
  useEditingWorkspace: () => ({
    state,
    selectView,
    selectAsset,
    refreshFromDisk,
  }),
}))

const provider = (ready: boolean) => ({
  ready,
  source: 'none',
  label: '官方 CLI',
  error: null,
})
const config = (gpt = true, gemini = true, grok = false) => ({
  enabled: true,
  active: gpt || gemini || grok,
  preferredProvider: 'auto',
  defaultQuality: 'standard',
  providers: {
    gpt_subscription: provider(gpt),
    gemini_subscription: provider(gemini),
    grok_subscription: provider(grok),
  },
})
const generated = {
  provider: 'gpt_subscription',
  thumbnail: { mimeType: 'image/png', data: 'YWJj' },
  assetId: 'generated-1',
}
let app: App
let el: HTMLDivElement
let current = config()
async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}
async function mount() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/editor', component: ImageGenerationSection }],
  })
  await router.push('/editor?settings=images')
  app = createApp(ImageGenerationSection)
  app.use(router)
  app.mount(el)
  await flush()
  return router
}
function button(label: string) {
  const target = Array.from(el.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === label,
  )
  if (!target) throw new Error('找不到操作 ' + label)
  return target
}
beforeEach(() => {
  el = document.createElement('div')
  document.body.append(el)
  current = config()
  mockOverview.value = null
  state.project = null
  state.sessionId = ''
  core.mockImplementation(async (operation, update) => {
    if (operation === 'imageGeneration.getConfig') return current
    if (operation === 'imageGeneration.setConfig')
      return (current = {
        ...current,
        ...update,
        active:
          (update.enabled ?? current.enabled) &&
          (current.providers.gpt_subscription.ready ||
            current.providers.gemini_subscription.ready),
      })
    if (operation === 'imageGeneration.test') return generated
    throw new Error(operation)
  })
})
afterEach(() => {
  app.unmount()
  el.remove()
  vi.resetAllMocks()
})
it.each([
  [true, true, '2 路引擎就绪'],
  [true, false, '1 路引擎就绪'],
  [false, true, '1 路引擎就绪'],
  [false, false, '暂无可用引擎'],
] as const)(
  'reflects actual official CLI readiness %s/%s and links to ACP settings',
  async (gpt, gemini, label) => {
    current = config(gpt, gemini)
    const router = await mount()
    expect(el.textContent).toContain(label)
    expect(el.querySelector('input[type=password]')).toBeNull()
    expect(button('测试生图').disabled).toBe(!(gpt || gemini))
    if (!gpt && !gemini) {
      expect(
        el.querySelector('[data-testid="image-no-engine-notice"]'),
      ).not.toBeNull()
    }
    button('前往 ACP 管理授权 →').click()
    await flush()
    expect(router.currentRoute.value.query).toEqual({
      settings: 'acp',
      settingsOrigin: 'images',
    })
  },
)
it('saves only the selected field, shows fallback availability, quota badges, and previews without a project', async () => {
  current = config(true, false)
  mockOverview.value = {
    codex: {
      provider: 'openai_codex',
      state: 'signed_in',
      source: 'codex_cli',
      accountLabel: 'editor@cutroom.dev',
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
        id: 'codex_cli',
        title: 'Codex CLI',
        executable: 'codex',
        executablePath: '/opt/homebrew/bin/codex',
        protocol: 'app-server',
        version: '0.116.0',
        installed: true,
        accountState: 'signed_in',
        accountLabel: 'editor@cutroom.dev',
        supportsNativeImageGen: true,
        quota: {
          mode: 'exact',
          planLabel: 'Plus',
          windowLabel: '7 天窗口',
          usedPercent: 25,
          resetsAt: Date.now() + 3_600_000,
          limited: false,
          creditsBalance: null,
          sourceTag: '官方 RPC',
          usageUrl: 'https://chatgpt.com/codex/settings/usage',
          localStats: { turnsToday: 1, imagesToday: 1 },
          updatedAt: new Date().toISOString(),
        },
        models: [],
        externalMcp: { connected: false, outdated: false, configPath: '' },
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
        accountLabel: null,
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
          localStats: { turnsToday: 0, imagesToday: 0 },
          updatedAt: new Date().toISOString(),
        },
        models: [],
        externalMcp: { connected: false, outdated: false, configPath: '' },
        error: null,
      },
    ],
    checkedAt: new Date().toISOString(),
    probingCatalog: false,
  }
  await mount()
  expect(el.textContent).toContain('Codex')
  expect(el.textContent).toContain('Antigravity')
  expect(el.textContent).toContain('Grok')
  const trigger = el.querySelector<HTMLButtonElement>(
    'button[aria-label="首选引擎"]',
  )!
  trigger.click()
  await flush()
  const option = [
    ...document.body.querySelectorAll<HTMLButtonElement>(
      '[role="menuitemradio"], button',
    ),
  ].find((b) => b.textContent?.includes('Antigravity（gemini-3-pro-image）'))!
  option.click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.setConfig', {
    preferredProvider: 'gemini_subscription',
  })
  expect(el.textContent).toContain('首选引擎未就绪')
  button('高清').click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.setConfig', {
    defaultQuality: 'high',
  })
  button('测试生图').click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.test')
  expect(
    el.querySelector<HTMLImageElement>('img[alt="测试生成的图片"]')?.src,
  ).toBe('data:image/png;base64,YWJj')
  expect(el.textContent).not.toContain('查看素材')
  el.querySelector<HTMLButtonElement>('[role=switch]')!.click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.setConfig', {
    enabled: false,
  })
  expect(button('测试生图').disabled).toBe(true)
})
it('opens the saved result in its original project and surfaces provider errors', async () => {
  state.sessionId = 'project-a'
  state.project = { assets: [{ id: generated.assetId }] }
  const router = await mount()
  core.mockRejectedValueOnce(new Error('订阅额度不足'))
  button('测试生图').click()
  await flush()
  expect(el.textContent).toContain('订阅额度不足')
  button('测试生图').click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.test', {
    sessionId: 'project-a',
  })
  state.sessionId = 'project-b'
  await nextTick()
  expect(el.textContent).not.toContain('查看素材')
  state.sessionId = 'project-a'
  await nextTick()
  const opened = vi.fn()
  window.addEventListener('cutroom:open-asset-library', opened, { once: true })
  button('查看素材').click()
  await flush()
  expect(refreshFromDisk).toHaveBeenCalledWith('project-a')
  expect(selectView).toHaveBeenCalledWith('live')
  expect(selectAsset).toHaveBeenCalledWith(generated.assetId)
  expect(router.currentRoute.value.query).toEqual({})
  expect(opened).toHaveBeenCalledOnce()
})
