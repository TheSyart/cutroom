// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SubtitleDetailPanel from './SubtitleDetailPanel.vue'

const mock = vi.hoisted(() => ({
  state: {} as any,
  mutate: vi.fn(async () => undefined),
  auditionRange: vi.fn(),
  openSubtitleModal: vi.fn(),
  closeSubtitleModal: vi.fn(),
  selectSubtitle: vi.fn(),
  setPlayhead: vi.fn(),
}))

vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    ...mock,
    readOnly: computed(() => false),
    layout: computed(() => ({
      subtitles: mock.state.subtitles,
    })),
  }),
}))

let app: App | null = null
let root: HTMLDivElement | null = null

beforeEach(() => {
  mock.state = reactive({
    subtitleModalOpen: true,
    playhead: 0,
    playing: false,
    auditionEnd: null,
    subtitles: [
      { id: 's1', start: 0.2, end: 3.4, text: '第一句测试字幕' },
      { id: 's2', start: 22.7, end: 26.2, text: '5 小时就像一道阀门' },
    ],
  })
  mock.openSubtitleModal.mockImplementation(() => {
    mock.state.subtitleModalOpen = true
  })
  mock.closeSubtitleModal.mockImplementation(() => {
    mock.state.subtitleModalOpen = false
  })
})

afterEach(() => {
  app?.unmount()
  app = null
  root?.remove()
  root = null
  vi.clearAllMocks()
})

describe('SubtitleDetailPanel minimalist time-range + audition + text edit', () => {
  it('lists subtitles by time range, triggers audio audition, and saves edited text via updateSubtitle', async () => {
    root = document.createElement('div')
    document.body.append(root)
    app = createApp(SubtitleDetailPanel)
    app.mount(root)
    await nextTick()
    await nextTick()

    const modalBody = document.body.querySelector(
      '[data-testid="subtitle-detail-panel"]',
    )!
    expect(modalBody).not.toBeNull()
    expect(modalBody.textContent).toContain('00:00.2 – 00:03.4')
    expect(modalBody.textContent).toContain('00:22.7 – 00:26.2')

    const row2 = modalBody.querySelector('[data-subtitle-row="s2"]')!
    row2.querySelector<HTMLButtonElement>('.audition-btn')!.click()
    expect(mock.auditionRange).toHaveBeenCalledWith(22.7, 26.2)

    const textarea = row2.querySelector<HTMLTextAreaElement>('.sub-input')!
    textarea.value = '5 小时就像一道刷新阀门'
    textarea.dispatchEvent(new Event('change'))
    await nextTick()

    expect(mock.mutate).toHaveBeenCalledWith({
      type: 'updateSubtitle',
      subtitleId: 's2',
      text: '5 小时就像一道刷新阀门',
    })
  })
})
