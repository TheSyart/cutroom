// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectManagerModal from './ProjectManagerModal.vue'
import type { RecentVideoProject } from './editingStore'

vi.mock('../../composables/useTheme', async () => {
  const { ref } = await import('vue')
  return {
    useTheme: () => ({ theme: ref('dark') }),
  }
})

let app: App | undefined
let root: HTMLDivElement

const sampleProjects: RecentVideoProject[] = [
  {
    projectPath: '/tmp/latest',
    name: '宇宙起源一分钟',
    sessionId: 's-1',
    openedAt: '2026-12-07T01:00:00.000Z',
    assetCount: 4,
    clipCount: 8,
    durationSeconds: 60,
    sizeBytes: 1_200_000_000,
    width: 1920,
    height: 1080,
  },
  {
    projectPath: '/tmp/empty',
    name: '空白新工程',
    sessionId: 's-2',
    openedAt: '2026-12-06T01:00:00.000Z',
    assetCount: 0,
    clipCount: 0,
    durationSeconds: 0,
    sizeBytes: 12_000_000,
  },
]

beforeEach(() => {
  localStorage.clear()
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  vi.clearAllMocks()
})

describe('ProjectManagerModal', () => {
  it('renders rich project cards, supports grid/list switching, search filtering and project actions', async () => {
    const onOpenRecent = vi.fn()
    const onCreate = vi.fn()
    const onOpenFolder = vi.fn()
    const onDeleteRecent = vi.fn()
    app = createApp(ProjectManagerModal, {
      open: true,
      projects: sampleProjects,
      activeProjectPath: '/tmp/latest',
      onOpenRecent,
      onCreate,
      onOpenFolder,
      onDeleteRecent,
    })
    app.mount(root)
    await nextTick()

    expect(
      document.body.querySelector('[data-testid="pm-summary"]')?.textContent,
    ).toContain('2 个项目')
    expect(
      document.body.querySelector('[data-testid="pm-project-grid"]'),
    ).not.toBeNull()
    expect(document.body.textContent).toContain('宇宙起源一分钟')
    expect(document.body.textContent).toContain('当前打开')

    // Toggle to list view
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="pm-view-list"]')!
      .click()
    await nextTick()
    expect(
      document.body.querySelector('[data-testid="pm-project-list"]'),
    ).not.toBeNull()

    // Search filters projects
    const search = document.body.querySelector<HTMLInputElement>(
      '[data-testid="pm-search-input"]',
    )!
    search.value = '空白'
    search.dispatchEvent(new Event('input'))
    await nextTick()
    expect(document.body.textContent).toContain('空白新工程')
    expect(document.body.textContent).not.toContain('宇宙起源一分钟')

    // Selecting a project emits openRecent
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="recent-project-s-2"]')!
      .click()
    expect(onOpenRecent).toHaveBeenCalledWith(sampleProjects[1])
  })
})
