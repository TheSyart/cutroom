// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_CONTEXT_KEY } from '../../composables/useAppContext'
import { answerConfirmsForTest } from '../ui/confirm'
import SettingsModal from './SettingsModal.vue'

const { core } = vi.hoisted(() => ({ core: vi.fn() }))
vi.mock('../../api/http', () => ({ core }))

async function flushPromises(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

let container: HTMLDivElement | null = null
let app: App | null = null

function makeContext() {
  return {
    boot: ref({
      model: 'demo-model',
      projects: [],
      tools: [],
      skills: [],
      memory: {
        long_term: '长期记忆原文',
        episodes: [],
        versions: { versions: [] },
      },
    }),
    configContent: ref(''),
    loadConfig: vi.fn(async () => {}),
    saveMemory: vi.fn(async () => {}),
    refreshMemory: vi.fn(async () => {}),
    runtimeText: () => '运行中',
    showToast: vi.fn(),
    refreshAll: vi.fn(async () => {}),
    runSafely: vi.fn(async (task: () => Promise<void>) => await task()),
    // The tokens section renders once its chunk resolves mid-test.
    tokens: ref(null),
    tokensLoading: ref(false),
    loadTokens: vi.fn(async () => {}),
  }
}

async function mount(path: string): Promise<{ router: Router }> {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/editor',
        name: 'editor',
        component: defineComponent({ render: () => h('div') }),
      },
      {
        path: '/chat/:sessionId?',
        name: 'chat',
        component: defineComponent({ render: () => h('div') }),
      },
    ],
  })
  await router.push(path)
  await router.isReady()
  container = document.createElement('div')
  document.body.append(container)
  app = createApp(() => h(SettingsModal))
  app.use(router)
  app.provide(APP_CONTEXT_KEY, makeContext() as never)
  app.mount(container)
  await flushPromises()
  return { router }
}

function modal(): HTMLElement | null {
  return document.body.querySelector('[data-testid="settings-modal"]')
}

beforeEach(() => {
  core.mockResolvedValue([])
})

afterEach(() => {
  app?.unmount()
  app = null
  container?.remove()
  container = null
  core.mockReset()
  answerConfirmsForTest(null)
})

describe('Cutroom settings', () => {
  it('stays closed until there is a settings query', async () => {
    await mount('/editor')
    expect(modal()).toBeNull()
  })
  it('shows all editing sections and navigates in the same project', async () => {
    const { router } = await mount('/editor?settings=model&projectSession=s')
    const buttons = [
      ...modal()!.querySelectorAll<HTMLButtonElement>('button[data-section]'),
    ]
    expect(buttons.map((b) => b.dataset.section)).toEqual([
      'acp',
      'api_key',
      'tokens',
      'media_engine',
      'search',
      'skills',
      'external_agents',
      'workspace',
      'voice',
      'platforms',
    ])
    buttons.find((b) => b.dataset.section === 'tokens')!.click()
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({
      settings: 'tokens',
      projectSession: 's',
    })
    expect(modal()?.querySelector('.nav-cell.active')?.textContent).toContain(
      '用量',
    )
  })
  it('closes on Escape, the close button and a mask click', async () => {
    const { router } = await mount('/editor?settings=tokens&foo=1')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ foo: '1' })
    expect(modal()).toBeNull()

    await router.push('/editor?settings=tokens')
    await nextTick()
    modal()?.querySelector<HTMLButtonElement>('.settings-close')?.click()
    await flushPromises()
    expect(router.currentRoute.value.query.settings).toBeUndefined()

    await router.push('/editor?settings=model')
    await nextTick()
    document.body
      .querySelector<HTMLElement>('.settings-mask')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.query.settings).toBeUndefined()
  })
})

describe('media settings through the editor router', () => {
  const state = { project: null as object | null, sessionId: 'test-session' }
  beforeEach(async () => {
    state.project = null
    vi.doMock('../editing/editingStore', () => ({
      useEditingWorkspace: () => ({ state }),
    }))
    core.mockImplementation(async (operation, patch) => {
      switch (operation) {
        case 'mediaSuite.getConfig':
          return {
            aliyun: {},
            volcengine: {},
            routing: {},
            seedAudio15: { enabled: false },
          }
        case 'imageGeneration.getConfig':
          return { enabled: true, preferredProvider: 'auto' }
        case 'imageGeneration.setConfig':
          return { preferredProvider: 'auto', ...patch }
        case 'videoProject.getAnalysisConfig':
          return { language: 'en', funAsrHotwords: ['Cutroom'] }
        case 'videoProject.setAnalysisConfig':
          return patch
        case 'imageGeneration.test':
          return {
            thumbnail: { mimeType: 'image/png', data: 'YWJj' },
            width: 32,
            height: 24,
            provider: 'test',
          }
        default:
          return []
      }
    })
  })
  afterEach(() => {
    vi.doUnmock('../editing/editingStore')
  })
  async function click(text: string) {
    const btn = [...modal()!.querySelectorAll('button')].find((b) =>
      b.textContent?.includes(text),
    )
    expect(btn, text).toBeDefined()
    btn!.click()
    await flushPromises()
  }
  async function openMedia(section: string, tab: string, card: string) {
    await mount('/editor?settings=' + section)
    await vi.waitFor(() => expect(modal()?.textContent).toContain('云凭据'), {
      timeout: 5000,
    })
    await click(tab)
    await click(card)
  }
  it.each([false, true])(
    'previews an image and scopes generation to an open project when present (%s)',
    async (withProject) => {
      if (withProject) state.project = {}
      await openMedia('images', '图像与视频', '生图引擎与画质')
      await click('试跑一张')
      expect(
        core.mock.calls.filter((c) => c[0] === 'imageGeneration.test'),
      ).toEqual([
        withProject
          ? ['imageGeneration.test', { sessionId: state.sessionId }]
          : ['imageGeneration.test'],
      ])
      expect(
        modal()!.querySelector('img[alt="生图测试预览"]')?.getAttribute('src'),
      ).toBe('data:image/png;base64,YWJj')
      core.mockRejectedValueOnce(new Error('测试服务暂不可用'))
      await click('试跑一张')
      expect(modal()!.textContent).toContain('测试服务暂不可用')
      expect(modal()!.querySelector('img[alt="生图测试预览"]')).toBeNull()
    },
  )
  it('saves only the image preference and disables test generation', async () => {
    await openMedia('media_engine', '图像与视频', '生图引擎与画质')
    modal()!.querySelector<HTMLElement>('[role=switch]')!.click()
    await flushPromises()
    expect(core).toHaveBeenCalledWith('imageGeneration.setConfig', {
      enabled: false,
    })
    expect(
      [...modal()!.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('试跑一张'),
      )?.disabled,
    ).toBe(true)
  })
  it('retains transcription language and deduplicates hotwords via the legacy audio URL', async () => {
    await openMedia('audio', '音频与转写', '录音文件转写引擎')
    const input = modal()!.querySelector('textarea')!
    expect(input.value).toBe('Cutroom')
    input.value = 'Cutroom， ACP, Cutroom\n MCP '
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    await click('保存转写偏好与热词')
    expect(core).toHaveBeenCalledWith('videoProject.setAnalysisConfig', {
      language: 'en',
      funAsrHotwords: ['Cutroom', 'ACP', 'MCP'],
    })
  })
})
