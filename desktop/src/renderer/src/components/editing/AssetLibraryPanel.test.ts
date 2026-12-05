// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AssetLibraryPanel from './AssetLibraryPanel.vue'

const mock = vi.hoisted(() => ({
  state: null as any,
  mutate: vi.fn(),
  selectAsset: vi.fn(),
  openSourcePreview: vi.fn(),
  dismissImportJob: vi.fn(),
  relinkAsset: vi.fn(),
  openOfflineRelink: vi.fn(),
  removeMissingAsset: vi.fn(),
  probeAssets: vi.fn(),
  core: vi.fn(),
  captureProject: vi.fn(),
  isCurrent: vi.fn(),
  refreshFromDisk: vi.fn(),
}))
vi.mock('../../api/http', () => ({ core: mock.core }))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    ...mock,
    readOnly: computed(() => mock.state.view === 'draft'),
    displayProject: computed(() => mock.state.project),
    displayMissingAssetIds: computed(() => mock.state.missingAssetIds ?? []),
  }),
}))
vi.mock('./AssetThumbnail.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { asset: { type: Object, required: true } },
      setup(props) {
        return () =>
          h('span', { 'data-thumb': (props.asset as { id: string }).id })
      },
    }),
  }
})

let app: App | undefined
let root: HTMLDivElement
beforeEach(() => {
  mock.state = reactive({
    project: {
      assets: [
        {
          id: 'a1',
          kind: 'video',
          path: 'assets/a1.mp4',
          displayName: 'interview.mp4',
          duration: 5,
          width: 1920,
          height: 1080,
        },
        {
          id: 'a2',
          kind: 'image',
          path: 'assets/a2.png',
          displayName: 'storyboard.png',
          duration: null,
          width: 360,
          height: 468,
        },
      ],
      clips: [],
    },
    sessionId: 'session-1',
    playhead: 1.25,
    selectedAssetId: null,
    missingAssetIds: [],
    metadataErrors: {},
    importJob: null,
  })
  mock.mutate.mockResolvedValue(undefined)
  mock.relinkAsset.mockResolvedValue(undefined)
  mock.removeMissingAsset.mockResolvedValue(undefined)
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(() => {
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  vi.clearAllMocks()
})

async function mount(importMedia = vi.fn()) {
  app = createApp(AssetLibraryPanel, { onImport: importMedia })
  app.mount(root)
  await nextTick()
  return importMedia
}

describe('asset library panel', () => {
  it('shows linked videos as offline and opens the original-relink flow', async () => {
    mock.state.project.assets[0].linkedSource = {
      path: '/Volumes/Media/interview.mp4',
      sha256: 'a'.repeat(64),
    }
    mock.state.missingAssetIds = ['a1', 'a2']
    await mount()
    const linked = root.querySelector<HTMLButtonElement>(
      '[data-testid="asset-a1"]',
    )!
    const legacy = root.querySelector<HTMLButtonElement>(
      '[data-testid="asset-a2"]',
    )!
    expect(linked.textContent).toContain('原片离线')
    expect(linked.querySelector('[data-thumb]')).toBeNull()
    expect(legacy.textContent).toContain('素材缺失')
    linked.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    expect(mock.openOfflineRelink).toHaveBeenCalledWith('a1')
    legacy.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    expect(mock.relinkAsset).toHaveBeenCalledWith('a2')
    mock.state.missingAssetIds = []
    await nextTick()
    expect(linked.textContent).not.toContain('原片离线')
    expect(linked.querySelector('[data-thumb]')).not.toBeNull()
  })

  it('shows only real filters and real thumbnails without bottom detail drawers', async () => {
    await mount()
    expect(root.textContent).toContain('全部')
    expect(root.textContent).toContain('视频')
    expect(root.textContent).toContain('图片')
    expect(root.textContent).toContain('音频')
    for (const unsupported of [
      '文本',
      '贴纸',
      '特效',
      '转场',
      '字幕',
      '滤镜',
      '模板',
    ])
      expect(root.textContent).not.toContain(unsupported)
    expect(root.querySelectorAll('[data-thumb]')).toHaveLength(2)
    expect(root.querySelector('.selected-asset')).toBeNull()
    expect(root.querySelector('[aria-label="生成记录"]')).toBeNull()
  })

  it('single-click selects only without detail drawers and exposes redraw inside the card menu', async () => {
    const asset = mock.state.project.assets[1]
    asset.path = 'assets/generated/bird.png'
    asset.generation = {
      prompt: '白色小鸟',
      provider: 'gpt_subscription',
      revisedPrompt: '白鸟振翼',
      referenceImages: [],
    }
    mock.captureProject.mockReturnValue({ sessionId: 'session-1', revision: 8 })
    mock.isCurrent.mockReturnValue(true)
    mock.core.mockResolvedValue({ assetId: 'new-bird' })
    await mount()
    expect(root.querySelectorAll('[aria-label="AI 生成"]')).toHaveLength(1)

    root.querySelector<HTMLButtonElement>('[data-testid="asset-a2"]')!.click()
    await nextTick()
    expect(mock.selectAsset).toHaveBeenCalledWith('a2')
    expect(root.querySelector('.selected-asset')).toBeNull()
    expect(root.querySelector('[aria-label="生成记录"]')).toBeNull()

    root
      .querySelector<HTMLButtonElement>('[data-testid="asset-menu-a2"]')!
      .click()
    await nextTick()
    const redrawItem = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="redraw-image"]',
    )!
    expect(redrawItem).not.toBeNull()
    redrawItem.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(mock.core).toHaveBeenCalledWith('imageGeneration.redraw', {
      sessionId: 'session-1',
      assetId: 'a2',
      expectedRevision: 8,
    })
    expect(mock.refreshFromDisk).toHaveBeenCalledWith('session-1')
    expect(mock.selectAsset).toHaveBeenCalledWith('new-bird')
  })

  it('filters by name and kind', async () => {
    await mount()
    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!
    search.value = 'story'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(root.querySelectorAll('.asset-card')).toHaveLength(1)
    search.value = ''
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    const image = [...root.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === '图片',
    )!
    image.click()
    await nextTick()
    expect(root.querySelectorAll('.asset-card')).toHaveLength(1)
    expect(root.textContent).toContain('storyboard.png')
  })

  it('selects on click, opens source monitor on double-click, and adds via action menu', async () => {
    await mount()
    const video = root.querySelector<HTMLButtonElement>(
      '[data-testid="asset-a1"]',
    )!
    const image = root.querySelector<HTMLButtonElement>(
      '[data-testid="asset-a2"]',
    )!
    video.click()
    expect(mock.selectAsset).toHaveBeenCalledWith('a1')
    expect(mock.mutate).not.toHaveBeenCalled()

    video.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    expect(mock.openSourcePreview).toHaveBeenCalledWith('a1', true)
    expect(mock.mutate).not.toHaveBeenCalled()

    image.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    expect(mock.openSourcePreview).toHaveBeenCalledWith('a2', false)

    root
      .querySelector<HTMLButtonElement>('[data-testid="asset-menu-a1"]')!
      .click()
    await nextTick()
    const addItem = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="asset-menu-add"]',
    )!
    addItem.click()
    await nextTick()
    expect(mock.mutate).toHaveBeenCalledWith({
      type: 'addClip',
      assetId: 'a1',
      placement: 'available',
      timelineStart: 1.25,
    })
  })

  it('keeps implicit asset-grid rows content-sized for large projects', () => {
    const source = readFileSync(
      join(
        process.cwd(),
        'src/renderer/src/components/editing/AssetLibraryPanel.vue',
      ),
      'utf8',
    )
    expect(source).toMatch(
      /\.asset-grid\s*\{[^}]*grid-auto-rows:\s*max-content/,
    )
  })

  it('imports from the empty state and from the header', async () => {
    mock.state.project.assets = []
    const importMedia = await mount()
    const buttons = [...root.querySelectorAll('button')].filter((button) =>
      button.textContent?.includes('导入'),
    )
    expect(buttons.length).toBeGreaterThanOrEqual(2)
    buttons[0]!.click()
    expect(importMedia).toHaveBeenCalledOnce()
  })

  it('displays live import progress, replaces the empty illustration while importing, and allows dismissing done/error banners', async () => {
    mock.state.project.assets = []
    mock.state.importJob = {
      phase: 'copying',
      total: 4,
      completed: 1,
      currentFile: 'DJI_002.MP4',
      copiedBytes: 512 * 1024 * 1024,
      totalBytes: 2 * 1024 * 1024 * 1024,
      percent: 25,
      message: '',
    }
    await mount()
    const banner = root.querySelector('[data-testid="asset-import-progress"]')!
    expect(banner).not.toBeNull()
    expect(banner.textContent).toContain('正在导入素材 2/4')
    expect(banner.textContent).toContain('DJI_002.MP4')
    expect(banner.textContent).toContain('512 MB / 2.0 GB')
    expect(banner.textContent).toContain('25%')
    expect(root.textContent).not.toContain('导入素材开始剪辑')
    expect(
      root.querySelector<HTMLButtonElement>('[data-testid="asset-import"]')!
        .disabled,
    ).toBe(true)

    mock.state.importJob = {
      phase: 'done',
      total: 4,
      completed: 4,
      currentFile: '',
      copiedBytes: 0,
      totalBytes: 0,
      percent: 100,
      message: '已导入 4 个素材',
    }
    await nextTick()
    expect(
      root.querySelector('[data-testid="asset-import-progress"]')?.textContent,
    ).toContain('已导入 4 个素材')
    root
      .querySelector<HTMLButtonElement>('[aria-label="关闭导入提示"]')!
      .click()
    expect(mock.dismissImportJob).toHaveBeenCalledOnce()
  })
})
