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
    ? { width: 160, height: 90, path: version + '.png' }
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
