// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EditorPage from './EditorPage.vue'

const mock = vi.hoisted(() => ({
  state: null as any,
  restore: vi.fn(),
  refreshFromDisk: vi.fn(async () => undefined),
  refreshMotion: vi.fn(async () => undefined),
  refreshDraft: vi.fn(async () => undefined),
  applyAgentFocus: vi.fn(),
  selectEffect: vi.fn(),
  selectView: vi.fn(),
  setPlayhead: vi.fn(),
  timelineReference: vi.fn(),
  layout: { value: { totalDuration: 20 } },
  auditionRange: vi.fn(),
  applyPreviewQuality: vi.fn(),
  setPreviewQuality: vi.fn(async () => undefined),
  closeSubtitleModal: vi.fn(),
  openSubtitleModal: vi.fn(),
  mutate: vi.fn(async () => undefined),
  togglePlayback: vi.fn(),
  restoreFilm: vi.fn(),
  refreshRecentProjects: vi.fn(async () => undefined),
  openRecent: vi.fn(async () => false),
  removeRecentProject: vi.fn(),
  deleteRecentProject: vi.fn(async () => undefined),
  closeProject: vi.fn(),
  createProject: vi.fn(),
  openFolder: vi.fn(),
  pickWorkspace: vi.fn(),
  importAssets: vi.fn(),
  updateAssetMetadata: vi.fn(),
}))

vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    ...mock,
    readOnly: computed(() => mock.state.view === 'draft'),
    displayProject: computed(() => mock.state.project),
    offlineLinkedAssets: computed(() => []),
    draftAvailable: computed(() => Boolean(mock.state.draft?.generation)),
  }),
}))

vi.mock('./EditorPreview.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { compact: Boolean, cinemaHosted: Boolean },
      emits: ['open-cinema'],
      setup(props, { expose }) {
        expose({ togglePlayback: mock.togglePlayback })
        return () =>
          h('div', {
            'data-testid': 'preview',
            'data-compact': props.compact ? 'true' : 'false',
            'data-cinema': props.cinemaHosted ? 'true' : 'false',
          })
      },
    }),
  }
})

vi.mock('./FilmStructureTree.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: {
        activity: Object,
        activePlayerNodeId: String,
        fullscreenActiveNodeId: String,
        coverRevision: Number,
      },
      emits: [
        'play-root',
        'play-chapter',
        'play-scene',
        'open-fullscreen',
        'add-reference',
        'refresh-rationale',
        'undo-diff',
        'import-media',
        'slot-rect-change',
      ],
      setup(props, { emit, slots }) {
        return () =>
          h(
            'div',
            {
              'data-testid': 'film-structure-tree',
              'data-active-node': props.activePlayerNodeId ?? '',
              'data-fullscreen-node': props.fullscreenActiveNodeId ?? '',
              'data-activity-tool': props.activity?.toolName ?? '',
              'data-activity-phase': props.activity?.phase ?? '',
            },
            [
              h(
                'button',
                {
                  type: 'button',
                  'data-testid': 'trigger-play-scene',
                  onClick: () => {
                    emit('slot-rect-change', { x: 40, y: 80, w: 280, h: 158 })
                    emit('play-scene', {
                      id: 'sc-1',
                      code: 'S1',
                      title: '开场结论',
                      start: 5,
                      end: 15,
                      status: 'active',
                    })
                  },
                },
                'play scene',
              ),
              h(
                'button',
                {
                  type: 'button',
                  'data-testid': 'trigger-open-fullscreen',
                  onClick: () => {
                    emit('open-fullscreen', {
                      id: 'root',
                      title: '成片总览',
                      start: 0,
                      end: 20,
                    })
                  },
                },
                'open fullscreen',
              ),
              slots['in-node-player']?.(),
            ],
          )
      },
    }),
  }
})

vi.mock('./EditorAgentDock.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      props: { sessionId: String, projectName: String },
      emits: ['delivery'],
      setup(props, { emit, expose }) {
        expose({ restoreFilm: mock.restoreFilm })
        return () =>
          h(
            'div',
            {
              'data-testid': 'agent-dock',
              'data-session': props.sessionId,
              'data-project': props.projectName,
            },
            [
              h('button', {
                'data-testid': 'report-delivery',
                onClick: () =>
                  emit('delivery', {
                    runId: 'finished-1',
                    exportPath: 'exports/final.mp4',
                  }),
              }),
            ],
          )
      },
    }),
  }
})

let app: App | undefined
let root: HTMLDivElement

function viewport(width: number, height = 900): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: height,
  })
  window.dispatchEvent(new Event('resize'))
}

function openProject(): void {
  mock.state.sessionId = 'session-1'
  mock.state.project = {
    projectId: 'p',
    name: 'Test',
    clips: [],
    assets: [],
    tracks: [],
    subtitles: [],
  }
}

function element(selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector)
  expect(found, selector).not.toBeNull()
  return found!
}

function key(
  target: EventTarget,
  keyName: string,
  code = keyName,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: keyName,
    code,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

beforeEach(() => {
  viewport(1440)
  mock.layout.value.totalDuration = 20
  localStorage.clear()
  localStorage.setItem('cutroom:onboarding-tour-v1', 'done')
  mock.state = reactive({
    project: null,
    sessionId: '',
    projectPath: '',
    recentProjects: [],
    selectedClipId: null,
    selectedAssetId: null,
    activeTab: 'assets',
    playhead: 0,
    seekRevision: 0,
    playing: false,
    loading: false,
    saving: false,
    error: '',
    canUndo: false,
    canRedo: false,
  })
  mock.openRecent.mockResolvedValue(false)
  mock.restore.mockResolvedValue(true)
  mock.createProject.mockResolvedValue(true)
  mock.openFolder.mockResolvedValue(true)
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  })
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  root.remove()
  vi.clearAllMocks()
})

async function mount() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/editor', name: 'editor', component: {} }],
  })
  await router.push('/editor')
  app = createApp(EditorPage)
  app.use(router)
  app.mount(root)
  await nextTick()
}

describe('editor page (AI-First 2-column Film Structure Tree)', () => {
  it('shows saved content and a recovery action when migration permits only reading', async () => {
    mock.state.readOnlySnapshot = {
      projectPath: '/readonly',
      readOnlyReason: '新旧目录冲突',
      project: {
        name: '审片',
        revision: 9,
        assets: [{ id: 'a', displayName: '口播', path: 'assets/voice.wav' }],
        clips: [{ id: 'c', trackId: 'main', timelineStart: 0, assetId: 'a' }],
        tracks: [{ id: 'main', name: '主画面' }],
        subtitles: [{ id: 't', start: 0, text: '已有字幕' }],
      },
    }
    await mount()
    expect(root.textContent).toContain('审片 · 只读查看')
    const sections = Array.from(
      root.querySelectorAll<HTMLElement>('[data-disclosure-row]'),
    )
    sections.find((el) => el.textContent?.includes('时间线片段'))!.click()
    sections.find((el) => el.textContent?.includes('工程字幕'))!.click()
    await nextTick()
    expect(root.textContent).toContain('主画面 · 00:00.00 · 口播')
    expect(root.textContent).toContain('已有字幕')
    expect(root.textContent).toContain('重新打开')
    expect(root.querySelector('[data-testid="agent-dock"]')).toBeNull()
  })

  it('lands directly on the blank workspace with readiness card and no legacy ProjectHome when zero projects exist', async () => {
    await mount()
    expect(
      root.querySelector('[data-testid="workspace-readiness-card"]'),
    ).not.toBeNull()
    expect(
      root.querySelector('[data-testid="blank-workspace-composer"]'),
    ).not.toBeNull()
    expect(
      root.querySelector('[data-testid="project-switcher-trigger"]'),
    ).not.toBeNull()
    expect(root.querySelector('[data-testid="editor-back-home"]')).toBeNull()
    expect(root.querySelector('[data-testid="agent-dock"]')).toBeNull()
    expect(root.textContent).toContain('未命名新项目')
    expect(root.textContent).toContain('工作台初始化检查')
  })

  it('auto-opens the most recently opened valid local project on startup', async () => {
    mock.state.recentProjects = [
      {
        projectPath: '/tmp/missing',
        name: 'Missing',
        sessionId: 's-missing',
        openedAt: '2026-12-07T02:00:00.000Z',
        missing: true,
      },
      {
        projectPath: '/tmp/latest',
        name: 'Latest Film',
        sessionId: 's-latest',
        openedAt: '2026-12-07T01:00:00.000Z',
        missing: false,
      },
      {
        projectPath: '/tmp/older',
        name: 'Older Film',
        sessionId: 's-older',
        openedAt: '2026-12-06T01:00:00.000Z',
        missing: false,
      },
    ]
    mock.openRecent.mockResolvedValueOnce(true)
    await mount()
    await vi.waitFor(() => {
      expect(mock.openRecent).toHaveBeenCalledWith(
        expect.objectContaining({ projectPath: '/tmp/latest' }),
      )
    })
  })

  it('shows the 4-step fullscreen onboarding tour on first launch and remembers dismissal', async () => {
    localStorage.removeItem('cutroom:onboarding-tour-v1')
    await mount()
    expect(
      document.body.querySelector('[data-testid="workspace-onboarding-tour"]'),
    ).not.toBeNull()
    expect(
      document.body.querySelector('[data-testid="workspace-tour-step"]')
        ?.textContent,
    ).toContain('1 / 4')
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="workspace-tour-skip"]')!
      .click()
    await nextTick()
    expect(
      document.body.querySelector('[data-testid="workspace-onboarding-tour"]'),
    ).toBeNull()
    expect(localStorage.getItem('cutroom:onboarding-tour-v1')).toBe('done')
  })

  it('handles project events including video_agent_activity and focus', async () => {
    let listener!: (event: unknown) => void
    Object.defineProperty(window, 'emperor', {
      configurable: true,
      value: {
        onCoreEvent: (callback: typeof listener) => {
          listener = callback
          return () => {}
        },
      },
    })
    try {
      openProject()
      await mount()
      listener({ event: 'video_project_changed', session_id: 'other' })
      expect(mock.refreshFromDisk).not.toHaveBeenCalled()
      listener({ event: 'video_project_changed', session_id: 'session-1' })
      expect(mock.refreshFromDisk).toHaveBeenCalledWith('session-1')
      listener({
        event: 'video_project_focus',
        session_id: 'session-1',
        clipId: 'clip',
      })
      expect(mock.applyAgentFocus).toHaveBeenCalledWith({ clipId: 'clip' })
      listener({
        event: 'video_project_focus',
        session_id: 'session-1',
        cameraId: 'opening-zoom',
        time: 2,
      })
      await vi.waitFor(() => {
        expect(mock.selectEffect).toHaveBeenCalledWith({
          kind: 'camera',
          id: 'opening-zoom',
        })
        expect(mock.setPlayhead).toHaveBeenCalledWith(2)
      })
      listener({
        event: 'video_agent_activity',
        session_id: 'session-1',
        toolName: 'video_structure_apply',
        agentLabel: 'MCP Agent',
        actionLabel: '更新树结构',
        targetKind: 'scene',
        targetId: 'sc-1',
        phase: 'start',
        timestamp: Date.now(),
      })
      await nextTick()
      const tree = element('[data-testid="film-structure-tree"]')
      expect(tree.dataset.activityTool).toBe('video_structure_apply')
      expect(tree.dataset.activityPhase).toBe('start')
    } finally {
      delete (window as unknown as Record<string, unknown>).emperor
    }
  })

  it('keeps exactly one zero-remount EditorPreview instance across hidden, in-node, and draggable/resizable PiP modes', async () => {
    openProject()
    await mount()
    const host = element('[data-testid="single-player-host"]')
    const previewEl = element('[data-testid="preview"]')
    expect(root.querySelectorAll('[data-testid="preview"]')).toHaveLength(1)
    expect(host.dataset.mode).toBe('hidden')

    // Switch to in-node playback over scene card
    element('[data-testid="trigger-play-scene"]').click()
    await nextTick()
    expect(host.dataset.mode).toBe('in-node')
    expect(root.querySelectorAll('[data-testid="preview"]')).toHaveLength(1)
    expect(element('[data-testid="preview"]')).toBe(previewEl)
    expect(previewEl.dataset.compact).toBe('true')
    expect(mock.auditionRange).toHaveBeenCalledWith(5, 15)

    // Enter single-entry immersive fullscreen cinema player (no PiP)
    element('[data-testid="trigger-open-fullscreen"]').click()
    await nextTick()
    expect(host.dataset.mode).toBe('fullscreen')
    expect(
      element('[data-testid="fullscreen-window-header"]').textContent,
    ).toContain('成片总览')
    expect(root.querySelector('[data-testid="pip-resize-handle"]')).toBeNull()
    expect(root.querySelectorAll('[data-testid="preview"]')).toHaveLength(1)
    expect(element('[data-testid="preview"]')).toBe(previewEl)
    expect(previewEl.dataset.compact).toBe('false')
    expect(previewEl.dataset.cinema).toBe('true')

    // Switching scenes in fullscreen keeps the same player and updates its range.
    element('[data-testid="trigger-play-scene"]').click()
    await nextTick()
    expect(host.dataset.mode).toBe('fullscreen')
    expect(
      element('[data-testid="fullscreen-window-header"]').textContent,
    ).toContain('开场结论')
    expect(mock.auditionRange).toHaveBeenLastCalledWith(5, 15)
    expect(element('[data-testid="preview"]')).toBe(previewEl)

    // Exit fullscreen with Escape
    key(window, 'Escape')
    await nextTick()
    expect(host.dataset.mode).toBe('hidden')
    expect(element('[data-testid="preview"]')).toBe(previewEl)
  })

  it.each([
    { duration: 20, at: 19.5, start: 17.5 },
    { duration: 1.2, at: 0.2, start: 0 },
  ])(
    'cites the player range within $duration seconds',
    async ({ duration, at, start }) => {
      openProject()
      mock.layout.value.totalDuration = duration
      await mount()
      element('[data-testid="trigger-open-fullscreen"]').click()
      await nextTick()
      mock.state.playhead = at
      element('[data-testid="fullscreen-ref-scene"]').click()
      expect(mock.timelineReference).toHaveBeenCalledWith({
        kind: 'range',
        start,
        end: duration,
      })
      await nextTick()
      expect(element('[data-testid="single-player-host"]').dataset.mode).toBe(
        'hidden',
      )
    },
  )

  it('keeps the film structure tree as the editing surface', async () => {
    openProject()
    await mount()
    expect(element('[data-testid="film-structure-tree"]')).toBeTruthy()
    expect(root.querySelector('[aria-label="剪辑时间线"]')).toBeNull()
    expect(
      root.querySelector('[data-testid="editor-debug-timeline"]'),
    ).toBeNull()
    expect(
      root.querySelector('[data-testid="editor-debug-timeline-toggle"]'),
    ).toBeNull()
  })

  it('uses the full canvas and preserves the bottom conversation when toggled', async () => {
    openProject()
    await mount()
    expect(root.querySelector('#editor-assets-panel')).toBeNull()
    expect(root.querySelector('#editor-properties-tab')).toBeNull()
    expect(root.querySelector('#editor-subtitles-tab')).toBeNull()
    expect(root.querySelector('#editor-cover-tab')).toBeNull()

    expect(root.querySelector('#editor-side-panel')).toBeNull()
    expect(element('[data-testid="film-structure-tree"]')).toBeTruthy()
    await vi.waitFor(() =>
      expect(root.querySelector('[data-testid="agent-dock"]')).not.toBeNull(),
    )
    const dock = element('[data-testid="agent-dock"]')
    dock.scrollTop = 75

    const toggle = element('[data-testid="editor-agent-toggle"]')
    toggle.click()
    await nextTick()
    expect(element('#editor-chat-panel').style.display).toBe('none')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.click()
    await nextTick()
    expect(element('#editor-chat-panel').style.display).not.toBe('none')
    expect(element('[data-testid="agent-dock"]')).toBe(dock)
    expect(dock.scrollTop).toBe(75)
  })

  it('opens a managed delivery over the native tree and restores the adopted run', async () => {
    openProject()
    await mount()
    await vi.waitFor(() =>
      expect(
        root.querySelector('[data-testid="report-delivery"]'),
      ).not.toBeNull(),
    )
    element('[data-testid="report-delivery"]').click()
    await nextTick()
    const modal = document.querySelector<HTMLElement>(
      '[role="dialog"][aria-label="新成片"]',
    )
    expect(modal).not.toBeNull()
    expect(element('[data-testid="film-structure-tree"]')).toBeTruthy()
    const restore = Array.from(modal!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('恢复开工前版本'),
    )
    restore!.click()
    expect(mock.restoreFilm).toHaveBeenCalledWith('finished-1')
  })

  it('keeps the bottom conversation and canvas usable together in a narrow window', async () => {
    viewport(680)
    openProject()
    await mount()
    expect(element('#editor-chat-panel').style.display).not.toBe('none')
    expect(element('.tree-panel').hasAttribute('inert')).toBe(false)
    expect(root.querySelector('.drawer-scrim')).toBeNull()
  })

  it('opens the film from the canvas on Space and leaves composer keys alone', async () => {
    openProject()
    await mount()
    const btn = element('[data-testid="editor-agent-toggle"]')
    expect(key(btn, ' ', 'Space').defaultPrevented).toBe(false)
    expect(
      key(element('#editor-chat-panel'), ' ', 'Space').defaultPrevented,
    ).toBe(false)
    expect(
      key(element('[data-testid="film-structure-tree"]'), ' ', 'Space')
        .defaultPrevented,
    ).toBe(true)
    await nextTick()
    expect(mock.togglePlayback).toHaveBeenCalledOnce()
    expect(
      element('[data-testid="film-structure-tree"]').dataset.activeNode,
    ).toBe('root')
  })

  it('creates and opens folders from the project switcher and readiness card', async () => {
    await mount()
    element('[data-testid="project-switcher-trigger"]').click()
    await nextTick()
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="switcher-new-project"]')!
      .click()
    element('[data-testid="readiness-open-folder"]').click()
    expect(mock.createProject).toHaveBeenCalledOnce()
    expect(mock.openFolder).toHaveBeenCalledOnce()
  })

  it('lazy-loads the bound Agent dock only inside the project workspace', () => {
    const source = readFileSync(join(__dirname, 'EditorPage.vue'), 'utf8')
    expect(source).toContain('defineAsyncComponent')
    expect(source).toContain("import('./EditorAgentDock.vue')")
    expect(source).toContain('editor-chat-panel')
    expect(source).toContain(':session-id="workspace.state.sessionId"')
  })

  it('keeps a recoverable initial error visible', async () => {
    mock.state.error = '这个文件夹还没有剪辑工程。'
    await mount()
    expect(root.textContent).toContain('这个文件夹还没有剪辑工程。')
  })
})
