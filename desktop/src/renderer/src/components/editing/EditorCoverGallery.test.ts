// @vitest-environment jsdom
import { createApp, h, nextTick, reactive } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import Gallery from './EditorCoverGallery.vue'
import { closeImageViewer, imageViewer } from '../ui/imageViewer'

const { read } = vi.hoisted(() => ({ read: vi.fn() }))
vi.mock('../../api/http', () => ({
  core: (key: string, input: { path?: string }) =>
    key === 'files.mediaUrl'
      ? Promise.resolve({ url: '/media/' + input.path })
      : read(key, input),
}))
const variant = (ratio: string, version: number, status = 'ready') => ({
  ratio,
  version,
  status,
  id: ratio + '-' + version,
  ...(status === 'ready'
    ? {
        assetId: 'asset-' + ratio + '-' + version,
        width: 160,
        height: 90,
        path: version + '.png',
      }
    : {}),
})
const set = (id: string, title: string, variants = [variant('16:9', 1)]) => ({
  id,
  brief: { title },
  variants,
})
const props = () =>
  reactive({
    sessionId: 's',
    projectId: 'p',
    visible: true,
    revision: 0,
    request: null as { setId: string } | null,
  })
let stop = () => {}
function mount(input = props()) {
  const root = document.createElement('div')
  document.body.append(root)
  const app = createApp(() => h(Gallery, input))
  app.mount(root)
  stop = () => {
    app.unmount()
    root.remove()
  }
  return root
}
afterEach(() => {
  closeImageViewer()
  stop()
  read.mockReset()
})

it('loads saved sets and versions, serves original images, and exposes only preview controls', async () => {
  const input = props()
  read.mockResolvedValue({
    sets: [
      set('new', '新组', [
        variant('16:9', 1),
        variant('9:16', 1, 'failed'),
        variant('16:9', 2),
      ]),
      set('old', '旧组'),
    ],
  })
  const root = mount(input)
  await vi.waitFor(() =>
    expect(root.querySelector('.cover-stage img')?.getAttribute('alt')).toBe(
      '新组，16:9，版本 2',
    ),
  )
  const click = (selector: string) =>
    root.querySelector<HTMLButtonElement>(selector)!.click()
  click('[aria-label="预览 9:16"]')
  await nextTick()
  expect(root.querySelector('.cover-stage')?.textContent).toContain('生成失败')
  click('[aria-label="预览 16:9"]')
  await nextTick()
  click('[aria-label="预览版本"]')
  await vi.waitFor(() =>
    expect(
      document.querySelectorAll('[role="menuitem"]').length,
    ).toBeGreaterThan(1),
  )
  const previous = [
    ...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
  ].find((item) => item.textContent?.includes('版本 1'))!
  previous.click()
  await vi.waitFor(() =>
    expect(root.querySelector('.cover-stage img')?.getAttribute('src')).toBe(
      '/media/1.png',
    ),
  )
  const open = root.querySelector<HTMLButtonElement>(
    '[aria-label="放大预览 新组，16:9，版本 1"]',
  )!
  open.click()
  expect(imageViewer.value?.items).toEqual([
    { id: '16:9-1', path: '1.png', name: '新组，16:9，版本 1' },
  ])
  expect(imageViewer.value?.trigger).toBe(open)
  closeImageViewer()
  input.request = { setId: 'old' }
  await vi.waitFor(() =>
    expect(root.querySelector('h2')?.textContent).toBe('旧组'),
  )
  expect(root.querySelector('form,input,textarea')).toBeNull()
  expect(
    [...root.querySelectorAll('button')].some((el) =>
      /生成封面|返修|重做|导出/.test(el.textContent ?? ''),
    ),
  ).toBe(false)
  expect(read.mock.calls.every(([key]) => key === 'videoCover.get')).toBe(true)
})
it('loads on activation, ignores superseded reads, and displays old projects without covers', async () => {
  const input = props()
  input.visible = false
  let resolve!: (v: unknown) => void
  read.mockImplementationOnce(
    () =>
      new Promise((yes) => {
        resolve = yes
      }),
  )
  const root = mount(input)
  expect(read).not.toHaveBeenCalled()
  input.visible = true
  await nextTick()
  read.mockResolvedValue({ sets: [set('now', '当前组')] })
  input.revision++
  await vi.waitFor(() =>
    expect(root.querySelector('h2')?.textContent).toBe('当前组'),
  )
  resolve({ sets: [set('stale', '过时数据')] })
  await nextTick()
  expect(root.querySelector('h2')?.textContent).toBe('当前组')
  read.mockResolvedValue({ sets: [] })
  input.revision++
  await vi.waitFor(() => expect(root.textContent).toContain('暂无封面'))
})

it('supports U5 ratio expansion, setting main cover, and cleaning up historical drafts', async () => {
  const input = props()
  const initialSet = set('set-u5', 'U5 封面组', [
    variant('16:9', 1),
    variant('16:9', 2),
    variant('9:16', 1, 'failed'),
  ])
  const afterMain = {
    sets: [initialSet],
    mainAssetId: 'asset-16:9-2',
  }
  const afterExpand = {
    sets: [
      set('set-u5', 'U5 封面组', [
        variant('16:9', 1),
        variant('16:9', 2),
        variant('9:16', 1, 'failed'),
        variant('3:4', 1),
      ]),
    ],
    mainAssetId: 'asset-16:9-2',
  }
  const afterCleanup = {
    sets: [
      set('set-u5', 'U5 封面组', [variant('16:9', 2), variant('3:4', 1)]),
    ],
    mainAssetId: 'asset-16:9-2',
  }

  let getCount = 0
  read.mockImplementation(async (key: string) => {
    if (key === 'videoCover.get') {
      getCount++
      if (getCount === 1) return { sets: [initialSet] }
      if (getCount === 2) return afterMain
      return afterExpand
    }
    if (key === 'videoCover.setMain') return { ok: true }
    if (key === 'videoCover.expand') return afterExpand.sets[0]
    if (key === 'videoCover.cleanupDrafts') {
      return { removedCount: 2, gallery: afterCleanup }
    }
    throw new Error('Unexpected core call: ' + key)
  })

  const root = mount(input)
  await vi.waitFor(() =>
    expect(root.querySelector('[data-testid="cover-set-main"]')).not.toBeNull(),
  )
  // Cleanable drafts = 16:9 v1 + 9:16 failed = 2
  expect(
    root.querySelector('[data-testid="cover-cleanup-drafts"]')?.textContent,
  ).toContain('2')
  // Missing standard ratio slot 3:4 is offered for expansion
  expect(root.querySelector('[data-testid="cover-expand-3:4"]')).not.toBeNull()

  // 1. Set main cover
  root
    .querySelector<HTMLButtonElement>('[data-testid="cover-set-main"]')!
    .click()
  await vi.waitFor(() =>
    expect(root.querySelector('.cover-main-tag')?.textContent).toContain(
      '主封面',
    ),
  )
  expect(read).toHaveBeenCalledWith('videoCover.setMain', {
    sessionId: 's',
    projectId: 'p',
    setId: 'set-u5',
    variantId: '16:9-2',
  })

  // 2. Expand missing ratio 3:4
  root
    .querySelector<HTMLButtonElement>('[data-testid="cover-expand-3:4"]')!
    .click()
  await vi.waitFor(() =>
    expect(read).toHaveBeenCalledWith('videoCover.expand', {
      sessionId: 's',
      projectId: 'p',
      setId: 'set-u5',
      ratios: ['3:4'],
      baseVariantId: '16:9-2',
    }),
  )
  await vi.waitFor(() =>
    expect(root.querySelector('[data-testid="cover-expand-3:4"]')).toBeNull(),
  )

  // 3. Cleanup historical drafts
  root
    .querySelector<HTMLButtonElement>('[data-testid="cover-cleanup-drafts"]')!
    .click()
  await vi.waitFor(() =>
    expect(root.textContent).toContain('已清理 2 个历史废稿版本'),
  )
  expect(read).toHaveBeenCalledWith('videoCover.cleanupDrafts', {
    sessionId: 's',
    projectId: 'p',
    setId: 'set-u5',
  })
  expect(
    root.querySelector('[data-testid="cover-cleanup-drafts"]'),
  ).toBeNull()
})
