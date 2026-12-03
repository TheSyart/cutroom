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
  auditionRange: vi.fn(),
  applyPreviewQuality: vi.fn(),
  setPreviewQuality: vi.fn(async () => undefined),
  closeSubtitleModal: vi.fn(),
  openSubtitleModal: vi.fn(),
  mutate: vi.fn(async () => undefined),
  deleteSelection: vi.fn(async () => undefined),
  togglePlayback: vi.fn(),
  refreshRecentProjects: vi.fn(async () => undefined),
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
    canDelete: computed(
      () =>
        Boolean(mock.state.selectedClipId) && !mock.state.selectionProtected,
    ),
    displayProject: computed(() => mock.state.project),
    offlineLinkedAssets: computed(() => []),
    draftAvailable: computed(() => Boolean(mock.state.draft?.generation)),
  }),
}))

vi.mock('./EditorPreview.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { compact: Boolean },
      emits: ['open-cinema'],
      setup(props, { expose }) {
        expose({ togglePlayback: mock.togglePlayback })
        return () =>
          h('div', {
            'data-testid': 'preview',
            'data-compact': props.compact ? 'true' : 'false',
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
        pipActiveNodeId: String,
        coverRevision: Number,
      },
      emits: [
        'play-root',
        'play-chapter',
        'play-scene',
        'play-motion',
        'open-pip',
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
              'data-pip-node': props.pipActiveNodeId ?? '',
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
                  'data-testid': 'trigger-open-pip',
                  onClick: () => {
                    emit('open-pip', {
                      id: 'root',
                      title: '成片总览',
                      start: 0,
                      end: 20,
                    })
                  },
                },
                'open pip',
              ),
              h(
                'button',
                {
                  type: 'button',
                  'data-testid': 'trigger-play-motion',
                  onClick: () => {
                    emit('play-motion', {
                      id: 'mot-1',
                      name: '主标题动效',
                      start: 2,
                      end: 6,
                    })
                  },
                },
                'play motion',
              ),
              slots['in-node-player']?.(),
            ],
          )
      },
    }),
  }
})

vi.mock('./EditorTimeline.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h('div', { 'data-testid': 'timeline' }, slots.versions?.()),
    }),
  }
})

vi.mock('./EditorAgentDock.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      props: { sessionId: String, projectName: String },
      setup(props) {
        return () =>
          h('div', {
            'data-testid': 'agent-dock',
            'data-session': props.sessionId,
            'data-project': props.projectName,
          })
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

function key(target: EventTarget, keyName: string, code = keyName): KeyboardEvent {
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
  localStorage.clear()
  mock.state = reactive({
    project: null,
    sessionId: '',
    projectPath: '',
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

  it('shows the two initial project choices and no Agent dock without a project', async () => {
    await mount()
    expect(root.querySelector('[data-testid="new-project"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="open-folder"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="agent-dock"]')).toBeNull()
    expect(root.querySelector('[data-testid="app-brand"]')).toBeNull()
    expect(root.querySelector('[data-testid="editor-back-home"]')).toBeNull()
    expect(root.textContent).toContain('剪辑工作台')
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

    // Pop out draggable/resizable PiP floating player
    element('[data-testid="trigger-open-pip"]').click()
    await nextTick()
    expect(host.dataset.mode).toBe('pip')
    expect(element('[data-testid="pip-window-header"]').textContent).toContain(
      '成片总览',
    )
    expect(element('[data-testid="pip-resize-handle"]')).not.toBeNull()
    expect(root.querySelectorAll('[data-testid="preview"]')).toHaveLength(1)
    expect(element('[data-testid="preview"]')).toBe(previewEl)
    expect(previewEl.dataset.compact).toBe('false')

    // Clicking a scene or motion node while PiP is open syncs playback in PiP without unmounting
    element('[data-testid="trigger-play-motion"]').click()
    await nextTick()
    expect(host.dataset.mode).toBe('pip')
    expect(element('[data-testid="pip-window-header"]').textContent).toContain(
      '主标题动效',
    )
    expect(mock.auditionRange).toHaveBeenLastCalledWith(2, 6)
    expect(element('[data-testid="preview"]')).toBe(previewEl)

    // Close PiP with Escape
    key(window, 'Escape')
    await nextTick()
    expect(host.dataset.mode).toBe('hidden')
    expect(element('[data-testid="preview"]')).toBe(previewEl)
  })

  it('hides the read-only debug timeline by default and toggles it cleanly on demand', async () => {
    openProject()
    await mount()
    expect(root.querySelector('[data-testid="editor-debug-timeline"]')).toBeNull()
    expect(root.querySelector('[data-testid="timeline"]')).toBeNull()

    element('[data-testid="editor-debug-timeline-toggle"]').click()
    await nextTick()
    const drawer = element('[data-testid="editor-debug-timeline"]')
    expect(drawer.querySelector('[data-testid="timeline"]')).not.toBeNull()
    expect(drawer.querySelector('.debug-drawer-body')?.hasAttribute('inert')).toBe(true)

    element('[data-testid="editor-debug-timeline-toggle"]').click()
    await nextTick()
    expect(root.querySelector('[data-testid="editor-debug-timeline"]')).toBeNull()
  })

  it('uses a pure 2-column layout with Agent-only right dock, preserving dock scroll when toggled', async () => {
    openProject()
    await mount()
    expect(root.querySelector('#editor-assets-panel')).toBeNull()
    expect(root.querySelector('#editor-properties-tab')).toBeNull()
    expect(root.querySelector('#editor-subtitles-tab')).toBeNull()
    expect(root.querySelector('#editor-cover-tab')).toBeNull()

    const body = element('.editor-body')
    expect(body.dataset.layout).toBe('wide')
    await vi.waitFor(() =>
      expect(root.querySelector('[data-testid="agent-dock"]')).not.toBeNull(),
    )
    const dock = element('[data-testid="agent-dock"]')
    dock.scrollTop = 75

    const toggle = element('[data-testid="editor-agent-toggle"]')
    toggle.click()
    await nextTick()
    expect(element('#editor-side-panel').style.display).toBe('none')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.click()
    await nextTick()
    expect(element('#editor-side-panel').style.display).not.toBe('none')
    expect(element('[data-testid="agent-dock"]')).toBe(dock)
    expect(dock.scrollTop).toBe(75)
  })

  it('closes the narrow Agent drawer on Escape and restores focus to the Agent toggle', async () => {
    viewport(860)
    openProject()
    await mount()
    expect(element('.editor-body').dataset.layout).toBe('narrow')
    expect(element('#editor-side-panel').style.display).toBe('none')

    const agent = element('[data-testid="editor-agent-toggle"]')
    agent.click()
    await nextTick()
    expect(element('#editor-side-panel').style.display).not.toBe('none')
    expect(element('.tree-panel').hasAttribute('inert')).toBe(true)

    const inside = element('#editor-chat-panel')
    inside.tabIndex = 0
    inside.focus()
    expect(key(inside, 'Escape').defaultPrevented).toBe(true)
    await nextTick()
    expect(element('#editor-side-panel').style.display).toBe('none')
    expect(document.activeElement).toBe(agent)
    expect(element('.tree-panel').hasAttribute('inert')).toBe(false)
  })

  it('plays from tree background on Space while reserving Space for buttons and Agent dock', async () => {
    openProject()
    await mount()
    const tree = element('[data-testid="film-structure-tree"]')
    const btn = element('[data-testid="trigger-play-scene"]')
    expect(key(btn, ' ', 'Space').defaultPrevented).toBe(false)
    expect(mock.togglePlayback).not.toHaveBeenCalled()

    expect(key(tree, ' ', 'Space').defaultPrevented).toBe(true)
    expect(mock.togglePlayback).toHaveBeenCalledOnce()
  })

  it('calls create and open separately', async () => {
    await mount()
    element('[data-testid="new-project"]').click()
    element('[data-testid="open-folder"]').click()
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
