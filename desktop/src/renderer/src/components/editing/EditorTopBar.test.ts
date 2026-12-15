// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EditorTopBar from './EditorTopBar.vue'
import {
  resetSelectedMotionStylesForTests,
  selectedMotionStyleIdsFor,
} from './motionStyleSelection'

const mock = vi.hoisted(() => ({
  state: null as any,
  layout: {
    value: { clips: [], tracks: [], subtitles: [], totalDuration: 120 },
  },
  createProject: vi.fn(),
  openFolder: vi.fn(),
  pickWorkspace: vi.fn(),
  openSettings: vi.fn(),
  toggleTheme: vi.fn(),
  openPath: vi.fn(),
  exportVideo: vi.fn(),
  cancelVideoExport: vi.fn(),
  revealVideoExport: vi.fn(),
  selectDirectory: vi.fn(),
  selectAsset: vi.fn(),
  core: vi.fn(),
}))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    ...mock,
    readOnly: computed(() => mock.state.view === 'draft'),
  }),
}))
vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))
vi.mock('../settings/useSettingsRoute', () => ({
  useSettingsRoute: () => ({ openSettings: mock.openSettings }),
}))
vi.mock('../../composables/useTheme', async () => {
  const { ref } = await import('vue')
  const theme = ref('dark')
  return {
    useTheme: () => ({
      theme,
      toggle: () => {
        theme.value = theme.value === 'dark' ? 'light' : 'dark'
        mock.toggleTheme()
      },
    }),
  }
})
vi.mock('../../api/backend', () => ({
  onCoreEvent: () => () => {},
  exportVideo: (...args: unknown[]) => mock.exportVideo(...args),
  cancelVideoExport: (...args: unknown[]) => mock.cancelVideoExport(...args),
  revealVideoExport: (...args: unknown[]) => mock.revealVideoExport(...args),
  selectDirectory: (...args: unknown[]) => mock.selectDirectory(...args),
  openPath: (...args: unknown[]) => mock.openPath(...args),
}))

let app: App | undefined
let root: HTMLDivElement
beforeEach(() => {
  mock.state = reactive({
    projectPath: '/tmp/edit',
    sessionId: 'session-1',
    missingAssetIds: [],
    recentProjects: [],
    project: {
      name: 'Launch film',
      projectId: 'project-1',
      revision: 3,
      assets: [],
      clips: [],
      canvas: { fit: 'contain', aspectRatio: '16:9', background: '#000000' },
    },
  })
  mock.core.mockRejectedValue(new Error('not needed'))
  mock.createProject.mockResolvedValue(true)
  mock.openFolder.mockResolvedValue(true)
  mock.pickWorkspace.mockResolvedValue(true)
  mock.openPath.mockResolvedValue(undefined)
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(() => {
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  resetSelectedMotionStylesForTests()
  vi.clearAllMocks()
})

async function mount(props: Record<string, unknown> = {}) {
  const emitted = {
    openLibrary: vi.fn(),
    createProject: vi.fn(),
    openFolder: vi.fn(),
    openRecent: vi.fn(),
    openManager: vi.fn(),
    import: vi.fn(),
    rename: vi.fn(),
  }
  app = createApp(EditorTopBar, {
    hasProject: true,
    projectName: 'Launch film',
    saveLabel: '已保存 · r3',
    ...props,
    onOpenLibrary: emitted.openLibrary,
    onCreateProject: emitted.createProject,
    onOpenFolder: emitted.openFolder,
    onOpenRecent: emitted.openRecent,
    onOpenManager: emitted.openManager,
    onImport: emitted.import,
    onRename: emitted.rename,
  })
  app.mount(root)
  await nextTick()
  return emitted
}

describe('editor top bar', () => {
  it('allows export for a motion-only project and disables it for a lost anchor', async () => {
    mock.state.project.motionScenes = [{ id: 'solo' }]
    await mount()
    const button = root.querySelector<HTMLButtonElement>(
      '[data-testid="editor-export"]',
    )!
    expect(button.disabled).toBe(false)
    mock.state.project.motionScenes[0].anchor = { status: 'lost' }
    await nextTick()
    expect(button.disabled).toBe(true)
  })

  it('renders project switcher and trimmed top-right tools (library, theme, settings, export) without legacy clutter', async () => {
    const emitted = await mount()
    expect(root.querySelector('[data-testid="app-brand"]')).toBeNull()
    expect(root.querySelector('[data-testid="editor-back-home"]')).toBeNull()
    expect(
      root.querySelector('[data-testid="project-switcher-trigger"]'),
    ).not.toBeNull()
    expect(
      root.querySelector('[data-testid="editor-project-name"]')?.textContent,
    ).toContain('Launch film')
    expect(root.querySelector('.project-title')).toBeNull()
    expect(
      root.querySelector('[data-testid="topbar-tools-group"]'),
    ).not.toBeNull()
    const librariesGroup = root.querySelector(
      '[data-testid="topbar-utility-group"]',
    )!
    expect(
      librariesGroup.querySelector('[data-testid="motion-style-trigger"]'),
    ).not.toBeNull()
    expect(
      librariesGroup.querySelector('[data-testid="editor-library-button"]'),
    ).not.toBeNull()
    expect(
      librariesGroup.querySelector('[data-testid="editor-settings-button"]'),
    ).toBeNull()
    expect(
      root.querySelector('[data-testid="editor-theme-toggle"]'),
    ).not.toBeNull()
    expect(
      root.querySelector('[data-testid="editor-settings-button"]'),
    ).not.toBeNull()
    expect(root.querySelector('[data-testid="editor-export"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="editor-agent-toggle"]')).toBeNull()
    expect(root.querySelector('[data-testid="bell"]')).toBeNull()
    expect(root.querySelector('button[aria-label="撤销"]')).toBeNull()
    expect(root.querySelector('button[aria-label="重做"]')).toBeNull()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="project-switcher-trigger"]',
      )!
      .click()
    await nextTick()
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="switcher-manage-all"]')!
      .click()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="editor-library-button"]',
      )!
      .click()
    await nextTick()
    expect(emitted.openManager).toHaveBeenCalledOnce()
    expect(emitted.openLibrary).toHaveBeenCalledOnce()
  })

  it('opens the 372-style motion library from the top-right creative libraries capsule and updates shared selection', async () => {
    await mount()
    root
      .querySelector<HTMLButtonElement>('[data-testid="motion-style-trigger"]')!
      .click()
    await nextTick()
    expect(
      document.querySelector('[data-testid="motion-style-count"]')?.textContent,
    ).toContain('372 / 372 款')

    const search = document.querySelector<HTMLInputElement>(
      '[data-testid="motion-style-search"]',
    )!
    search.value = 'B6'
    search.dispatchEvent(new Event('input'))
    await nextTick()

    document
      .querySelector<HTMLButtonElement>('[data-style-option="B6"]')!
      .click()
    await nextTick()
    document
      .querySelector<HTMLButtonElement>('[data-testid="motion-style-apply"]')!
      .click()
    await nextTick()

    expect(selectedMotionStyleIdsFor('session-1')).toEqual(['B6'])
  })

  it('keeps the export, progress and cancellation attached to the originating project and run', async () => {
    let finish!: (result: unknown) => void
    mock.exportVideo.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    mock.state.project.clips = [{}]
    await mount()
    const button = () =>
      root.querySelector<HTMLButtonElement>('[data-testid="editor-export"]')!
    const cancel = () =>
      root.querySelector<HTMLButtonElement>(
        '[data-testid="editor-export-cancel"]',
      )
    button().click()
    await nextTick()
    const confirm = () =>
      document.body.querySelector<HTMLButtonElement>(
        '[data-testid="editor-export-confirm"]',
      )!
    confirm().click()
    const [request, progress] = mock.exportVideo.mock.calls[0]!
    expect(request).toMatchObject({
      projectId: 'project-1',
      sessionId: 'session-1',
      runId: expect.any(String),
      expectedRevision: 3,
    })
    progress(32)
    await nextTick()
    expect(root.textContent).toContain('32%')
    mock.state.project.projectId = 'project-2'
    progress(61)
    await nextTick()
    expect(root.textContent).not.toContain('61%')
    expect(cancel()).toBeNull()
    expect(button().disabled).toBe(true)
    mock.state.project.projectId = 'project-1'
    await nextTick()
    expect(root.textContent).toContain('61%')
    cancel()!.click()
    await nextTick()
    expect(mock.cancelVideoExport).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: request.runId,
        sessionId: request.sessionId,
        projectId: request.projectId,
      }),
    )
    mock.state.project.projectId = 'project-2'
    finish({ kind: 'cancelled' })
    await nextTick()
    await nextTick()
    expect(button().disabled).toBe(false)
    button().click()
    await nextTick()
    confirm().click()
    const second = mock.exportVideo.mock.calls[1]!
    expect(second[0].runId).not.toBe(request.runId)
    second[1](20)
    progress(97)
    await nextTick()
    expect(root.textContent).toContain('20%')
    expect(root.textContent).not.toContain('97%')
    finish({ kind: 'done', path: '/tmp/export.mp4', duration: 12, revision: 3 })
    await nextTick()
    await nextTick()
    expect(root.textContent).toContain('MP4 已导出')
  })

  it('keeps full workspace top bar in blank workspace mode with unnamed switcher and disabled export', async () => {
    await mount({
      hasProject: false,
      projectName: '',
      saveLabel: '空白工作台 · 导入后自动建项',
      canUndo: false,
      canRedo: false,
    })
    expect(root.querySelector('[data-testid="editor-back-home"]')).toBeNull()
    expect(
      root.querySelector('[data-testid="editor-project-name"]')?.textContent,
    ).toContain('未命名新项目')
    expect(
      root.querySelector<HTMLButtonElement>('[data-testid="editor-export"]')!
        .disabled,
    ).toBe(true)
    expect(
      root.querySelector('[data-testid="editor-theme-toggle"]'),
    ).not.toBeNull()
  })

  it('toggles the theme and opens settings', async () => {
    await mount()
    root
      .querySelector<HTMLButtonElement>('[data-testid="editor-theme-toggle"]')!
      .click()
    await nextTick()
    expect(mock.toggleTheme).toHaveBeenCalledOnce()
    const settings = [...root.querySelectorAll('button')].find(
      (button) => button.getAttribute('aria-label') === '设置',
    )!
    settings.click()
    expect(mock.openSettings).toHaveBeenCalledWith('acp')
  })

  it('supports inline project rename via rename button with Enter to commit and Escape to cancel', async () => {
    const emitted = await mount()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="editor-project-rename"]',
      )!
      .click()
    await nextTick()
    const input = root.querySelector<HTMLInputElement>(
      '[data-testid="editor-project-name-input"]',
    )!
    expect(input).not.toBeNull()
    expect(input.value).toBe('Launch film')

    // Escape cancels without emitting.
    input.value = '放弃的名字'
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(emitted.rename).not.toHaveBeenCalled()
    expect(
      root.querySelector('[data-testid="editor-project-name"]'),
    ).not.toBeNull()

    // Enter commits trimmed new name.
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="editor-project-rename"]',
      )!
      .click()
    await nextTick()
    const inputAgain = root.querySelector<HTMLInputElement>(
      '[data-testid="editor-project-name-input"]',
    )!
    inputAgain.value = '  秋日短片  '
    inputAgain.dispatchEvent(new Event('input'))
    inputAgain.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await nextTick()
    expect(emitted.rename).toHaveBeenCalledWith('秋日短片')
  })
})
