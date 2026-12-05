// @vitest-environment jsdom
import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import EditorTodoBoard from './EditorTodoBoard.vue'

let app: App | null = null
let root: HTMLDivElement | null = null

afterEach(() => {
  app?.unmount()
  app = null
  root?.remove()
  root = null
})

function mount(board: TodoBoardPayload, opts: { hasSubtitles?: boolean } = {}) {
  const onOpenSubtitles = vi.fn()
  root = document.createElement('div')
  document.body.append(root)
  app = createApp({
    render: () =>
      h(EditorTodoBoard, {
        board,
        hasSubtitles: opts.hasSubtitles ?? false,
        onOpenSubtitles,
      }),
  })
  app.mount(root)
  return { root, onOpenSubtitles }
}

const sampleBoard: TodoBoardPayload = {
  title: '口播精剪',
  approach: '先清理重复与长停顿，再对齐时间线字幕。',
  todos: [
    { content: '1 · 词级口播清理', status: 'completed', stage: 'cut' },
    { content: '2 · 字幕时间轴对齐', status: 'in_progress', stage: 'captions' },
    { content: '3 · 成片交付检查', status: 'pending', stage: 'deliver' },
  ],
}

describe('EditorTodoBoard minimalist workflow strip', () => {
  it('renders overall approach, step progress, and opens subtitle modal from captions step', async () => {
    const { root: el, onOpenSubtitles } = mount(sampleBoard, {
      hasSubtitles: true,
    })
    await nextTick()

    expect(el.textContent).toContain('1/3')
    expect(el.textContent).toContain('思路：先清理重复与长停顿')
    expect(el.querySelectorAll('.todo-item')).toHaveLength(3)

    const stepSubBtn = el.querySelector<HTMLButtonElement>(
      '[data-testid="todo-step-subtitle-btn"]',
    )
    expect(stepSubBtn).not.toBeNull()
    stepSubBtn!.click()
    expect(onOpenSubtitles).toHaveBeenCalledTimes(1)
  })

  it('keeps every step visible after completion without a collapse control', async () => {
    const completed = sampleBoard.todos.map((step) => ({
      ...step,
      status: 'completed' as const,
    }))
    const { root: el } = mount({ ...sampleBoard, todos: completed })
    await nextTick()
    expect(el.textContent).toContain('3/3')
    expect(el.querySelectorAll('.todo-item')).toHaveLength(3)
    expect(el.querySelector('[aria-expanded]')).toBeNull()
  })
})
