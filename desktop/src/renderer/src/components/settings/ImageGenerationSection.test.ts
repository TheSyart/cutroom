// @vitest-environment jsdom
import { createApp, nextTick, reactive, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ImageGenerationSection from './ImageGenerationSection.vue'

const { core, selectView, selectAsset, refreshFromDisk } = vi.hoisted(() => ({
  core: vi.fn(),
  selectView: vi.fn(),
  selectAsset: vi.fn(),
  refreshFromDisk: vi.fn(),
}))
vi.mock('../../api/http', () => ({ core }))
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
  label: '订阅',
  error: null,
})
const config = (gpt = true, gemini = true) => ({
  enabled: true,
  active: gpt || gemini,
  preferredProvider: 'auto',
  defaultQuality: 'standard',
  providers: {
    gpt_subscription: provider(gpt),
    gemini_subscription: provider(gemini),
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
  [true, true, '双订阅就绪'],
  [true, false, '仅 GPT 就绪'],
  [false, true, '仅 Gemini 就绪'],
  [false, false, '未连接'],
] as const)(
  'reflects actual account readiness %s/%s and links to account management',
  async (gpt, gemini, label) => {
    current = config(gpt, gemini)
    const router = await mount()
    expect(el.textContent).toContain(label)
    expect(el.querySelector('input[type=password]')).toBeNull()
    expect(button('测试生图').disabled).toBe(!(gpt || gemini))
    button('管理套餐连接 →').click()
    await flush()
    expect(router.currentRoute.value.query).toEqual({
      settings: 'plans',
      settingsOrigin: 'images',
    })
  },
)
it('saves only the selected field, shows fallback availability and previews without a project', async () => {
  current = config(true, false)
  await mount()
  button('Gemini 订阅').click()
  await flush()
  expect(core).toHaveBeenLastCalledWith('imageGeneration.setConfig', {
    preferredProvider: 'gemini_subscription',
  })
  expect(el.textContent).toContain('首选引擎未连接')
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
