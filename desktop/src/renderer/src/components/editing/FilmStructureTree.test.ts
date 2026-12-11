// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  EditingProcessTree,
  VideoAgentActivityEvent,
  VideoProject,
} from '@emperor/core/editing'
import FilmStructureTree from './FilmStructureTree.vue'

const mock = vi.hoisted(() => ({
  state: null as any,
  core: vi.fn(),
  desktopMotionFrame: vi.fn(),
}))

vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    state: mock.state,
    displayProject: computed(() => mock.state.project),
  }),
}))

vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))

vi.mock('../../api/backend', () => ({
  onCoreEvent: () => () => {},
  desktopMotionFrame: (...args: unknown[]) => mock.desktopMotionFrame(...args),
}))

function createSampleProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'proj-tree-v4',
    name: 'AI 剪辑演示',
    revision: 4,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    canvas: {
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      fit: 'contain',
      background: '#000000',
    },
    assets: [
      {
        id: 'asset-a',
        kind: 'video',
        displayName: '主口播.mp4',
        path: 'assets/talk.mp4',
        duration: 40,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [
      {
        id: 'v1',
        kind: 'video',
        name: '主视频轨',
        index: 0,
      },
    ],
    clips: [
      {
        id: 'clip-1',
        trackId: 'v1',
        assetId: 'asset-a',
        timelineStart: 0,
        sourceIn: 2,
        sourceOut: 12,
        speed: 1,
        volume: 1,
        transform: { scale: 1, x: 0, y: 0 },
        muted: false,
      },
      {
        id: 'clip-2',
        trackId: 'v1',
        assetId: 'asset-a',
        timelineStart: 10,
        sourceIn: 18,
        sourceOut: 32,
        speed: 1,
        volume: 1,
        transform: { scale: 1, x: 0, y: 0 },
        muted: false,
      },
    ],
    subtitles: [
      {
        id: 'sub-1',
        start: 1,
        end: 6,
        text: '先看最终成片效果',
      },
    ],
    motionScenes: [
      {
        id: 'mot-1',
        name: '开场大字主标题',
        startFrame: 30,
        durationFrames: 90,
        width: 1920,
        height: 1080,
        fps: 30,
        code: 'export default function() {}',
        objects: [
          { id: 'title', name: '标题', html: '<div>标题</div>', parts: [] },
        ],
      } as any,
    ],
    structure: {
      thesis: '先抛结论，再用实操拆解剪辑结构',
      outline: {
        contentSummary: '口播主讲 AI 结构树剪辑优势',
        direction: '方向 A：强结论快节奏发布片',
        status: 'confirmed',
        notes: ['第一幕立痛点', '第二幕演实操'],
      },
      chapters: [
        {
          id: 'ch-1',
          code: '第一幕',
          title: '开场钩子',
          plan: '用 10 秒建立核心冲突并叠加透明大字主标题',
          scenes: [
            {
              id: 'sc-1',
              code: 'S1',
              title: '主讲人定场',
              plan: '先裁掉前 2 秒气口再出主标题动效',
              planStatus: 'executed',
              rationale: '保留最有情绪张力的 10 秒并裁去前 2 秒气口',
              rationaleRevision: 2,
              anchor: {
                kind: 'source_range',
                assetId: 'asset-a',
                sourceIn: 0,
                sourceOut: 12,
              },
            },
          ],
        },
        {
          id: 'ch-2',
          code: '第二幕',
          title: '实操收尾',
          plan: '慢节奏演示操作并留出阅读停留',
          scenes: [
            {
              id: 'sc-2',
              code: 'S2',
              title: '实操演示',
              plan: '完整保留关键操作步骤',
              planStatus: 'planned',
              anchor: {
                kind: 'source_range',
                assetId: 'asset-a',
                sourceIn: 18,
                sourceOut: 32,
              },
            },
          ],
        },
      ],
    },
  }
}

let app: App | undefined
let root: HTMLDivElement

beforeEach(() => {
  mock.state = reactive({
    sessionId: 'session-1',
    project: createSampleProject(),
    playhead: 0,
    playing: false,
  })
  mock.desktopMotionFrame.mockResolvedValue(
    'data:image/png;base64,iVBORw0KGgo=',
  )
  mock.core.mockImplementation(async (method: string) => {
    if (method === 'videoCover.get') {
      return {
        sets: [
          {
            id: 'set-1',
            brief: { title: '高点击率封面组' },
            variants: [
              {
                id: 'var-16x9',
                ratio: '16:9',
                status: 'ready',
                assetId: 'cover-asset-1',
                path: 'covers/16x9.png',
                version: 1,
              },
            ],
          },
        ],
      }
    }
    if (method === 'files.mediaUrl') {
      return { url: 'http://127.0.0.1/media/mock.png' }
    }
    if (method === 'videoProject.sceneFilmstrip') {
      return {
        url: 'http://127.0.0.1/media/strip.jpg',
        frameCount: 8,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: 0,
        sourceOut: 12,
      }
    }
    if (method === 'videoProject.treeDiff') {
      return {
        previousRevision: 3,
        currentRevision: 4,
        hasChanges: true,
        totalDurationDelta: -2.0,
        addedCount: 0,
        updatedCount: 1,
        removedCount: 1,
        summary: '对比 r3 → r4：1 场景已调整 · 移除 1 场景 · 总时长 -2.0s',
        scenes: {
          'sc-1': {
            sceneId: 'sc-1',
            kind: 'updated',
            previousStart: 0,
            previousEnd: 12,
            previousDuration: 12,
            durationDelta: -2,
            trimmedDelta: 2,
            titleChanged: false,
            rationaleChanged: false,
            summary: '时长 12.0s → 10.0s · 精剪 -2.0s',
          },
        },
        removedScenes: [
          {
            id: 'sc-old',
            code: 'S0',
            title: '废话开场',
            previousStart: 0,
            previousEnd: 3,
            previousDuration: 3,
          },
        ],
      }
    }
    return {}
  })
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  root.remove()
  vi.clearAllMocks()
})

async function mountTree(
  props: {
    process?: EditingProcessTree
    activity?: VideoAgentActivityEvent | null
    activePlayerNodeId?: string | null
  } = {},
) {
  const emitted = {
    playRoot: vi.fn(),
    playChapter: vi.fn(),
    playScene: vi.fn(),
    selectMotion: vi.fn(),
    openFullscreen: vi.fn(),
    addReference: vi.fn(),
    refreshRationale: vi.fn(),
    undoDiff: vi.fn(),
    importMedia: vi.fn(),
  }
  app = createApp(FilmStructureTree, {
    activity: props.activity ?? null,
    process: props.process,
    activePlayerNodeId: props.activePlayerNodeId ?? null,
    coverRevision: 0,
    onPlayRoot: emitted.playRoot,
    onPlayChapter: emitted.playChapter,
    onPlayScene: emitted.playScene,
    onSelectMotion: emitted.selectMotion,
    onOpenFullscreen: emitted.openFullscreen,
    onAddReference: emitted.addReference,
    onRefreshRationale: emitted.refreshRationale,
    onUndoDiff: emitted.undoDiff,
    onImportMedia: emitted.importMedia,
  })
  app.mount(root)
  await nextTick()
  await Promise.resolve()
  await nextTick()
  return emitted
}

describe('FilmStructureTree (v4 Bidirectional Hub + Visual Motion + Mind-Map Pan/Zoom)', () => {
  it('hands a completed library call to one real file while a parallel scene call keeps working', async () => {
    const process = reactive<EditingProcessTree>({
      boards: [],
      nodes: [
        {
          id: 'call/library',
          scope: 'sources',
          state: 'working',
          title: '生成配图',
          body: '',
          history: [],
          media: {
            callId: 'call-a',
            phase: 'generate',
            target: 'live',
            kind: 'image',
            materialized: false,
          },
        },
        {
          id: 'call/scene',
          scope: 'scene',
          sceneId: 'sc-1',
          state: 'working',
          title: '生成旁白',
          body: '',
          history: [],
          media: {
            callId: 'call-b',
            phase: 'generate',
            target: 'live',
            kind: 'audio',
            sceneId: 'sc-1',
            materialized: false,
          },
        },
      ],
    })
    await mountTree({ process })
    await vi.waitFor(() => {
      expect(
        root.querySelector(
          '.asset-branch [data-media-call-id="call-a"] .process-card[data-state="working"]',
        ),
      ).toBeTruthy()
      expect(
        root.querySelector(
          '[data-content-row="sc-1"] [data-media-call-id="call-b"] .process-card[data-state="working"]',
        ),
      ).toBeTruthy()
    })
    mock.state.project.assets.push({
      id: 'gen-a',
      kind: 'image',
      displayName: '星图',
      path: 'assets/sky.png',
      duration: null,
      width: 640,
      height: 360,
      origin: { kind: 'generated', operation: 'generateImage' },
    })
    Object.assign(process.nodes[0]!.media!, {
      assetId: 'gen-a',
      materialized: true,
    })
    process.nodes[0]!.state = 'done'
    await nextTick()
    expect(
      root.querySelectorAll('[data-media-node="file/gen-a"]'),
    ).toHaveLength(1)
    expect(
      root.querySelector(
        '[data-media-call-id="call-a"][data-media-state="product"] [data-use-count="0"]',
      ),
    ).toBeTruthy()
    expect(
      root.querySelectorAll('.process-card[data-state="working"]'),
    ).toHaveLength(1)
    process.nodes[1]!.state = 'stopped'
    await nextTick()
    expect(
      root.querySelectorAll('.process-card[data-state="working"]'),
    ).toHaveLength(0)
  })

  it('keeps a real cut accessible when the authored storyboard covers only part of the project', async () => {
    const p = createSampleProject()
    p.motionScenes = []
    p.structure!.chapters = [p.structure!.chapters[0]!]
    p.structure!.chapters[0]!.scenes[0]!.anchor = {
      kind: 'timeline_range',
      start: 0,
      end: 2,
    }
    mock.state.project = p
    await mountTree()
    // Default Director mode hides raw frame-boundary engineering nodes until 结构透视 is enabled.
    expect(
      root.querySelector('.unscoped-boundary button[data-kind="cut"]'),
    ).toBeNull()
    const xrayToggle = root.querySelector<HTMLButtonElement>(
      '[data-testid="tree-xray-toggle"]',
    )!
    expect(xrayToggle).toBeTruthy()
    xrayToggle.click()
    await nextTick()
    const button = await vi.waitFor(() => {
      const target = root.querySelector<HTMLButtonElement>(
        '.unscoped-boundary button[data-kind="cut"]',
      )
      expect(target).toBeTruthy()
      return target!
    })
    button.click()
    await nextTick()
    expect(
      root.querySelector('.unscoped-boundary section')?.textContent,
    ).toContain('帧 300')
  })

  it('shows an approved six-scene board on a blank canvas and lights only the working scene', async () => {
    mock.state.project = {
      ...createSampleProject(),
      assets: [],
      clips: [],
      subtitles: [],
      motionScenes: [],
      structure: undefined,
    }
    const boards = Array.from({ length: 6 }, (_, i) => ({
      name: '分镜' + i,
      start: i * 10,
      duration: 10,
      intent: '展示过程',
    }))
    await mountTree({
      process: {
        boards,
        nodes: [
          {
            id: 'motion:third',
            state: 'working',
            scope: 'scene',
            sceneId: 'third',
            sceneName: '分镜2',
            start: 20,
            title: '绘制视觉部件',
            body: '标尺',
            history: [],
          },
        ],
      },
    })
    expect(
      root.querySelectorAll('[data-testid^="process-board-"]'),
    ).toHaveLength(6)
    expect(
      root.querySelectorAll('.process-card[data-state="working"]'),
    ).toHaveLength(1)
    expect(
      root
        .querySelector('[data-process-id="motion:third"]')
        ?.getAttribute('data-process-owner'),
    ).toBe('cutroom-board:2')
    expect(root.querySelector('[data-testid="tree-empty-state"]')).toBeNull()
  })

  it('shows empty onboarding state and triggers media import when project has no clips or structure', async () => {
    mock.state.project = {
      ...createSampleProject(),
      assets: [],
      clips: [],
      motionScenes: [],
      structure: undefined,
    }
    const emitted = await mountTree()
    expect(
      root.querySelector('[data-testid="tree-empty-state"]'),
    ).not.toBeNull()
    const importBtn = Array.from(
      root.querySelectorAll<HTMLButtonElement>(
        '[data-testid="tree-empty-state"] button',
      ),
    ).find((b) => b.textContent?.includes('导入'))
    expect(importBtn).toBeDefined()
    importBtn!.click()
    expect(emitted.importMedia).toHaveBeenCalledOnce()
  })

  it('renders bidirectional 5-column layout, visual motion card, PiP buttons, scrub, stale rationale, diff, and Ctrl+wheel zoom', async () => {
    const emitted = await mountTree()

    // Source rows are visible on the input side of the material gallery.
    await vi.waitFor(() =>
      expect(root.querySelector('.root-toggle')).not.toBeNull(),
    )
    expect(
      root.querySelector('.root-toggle')?.getAttribute('aria-expanded'),
    ).toBe('true')
    const provenance = root.querySelector<HTMLElement>(
      '.source[data-origin="unknown"]',
    )!
    expect(provenance).toBeTruthy()
    expect(root.querySelector('.source[data-origin="generated"]')).toBeNull()
    provenance.click()
    await nextTick()
    expect(
      root.querySelector('[data-testid="tree-node-sources"]')?.textContent,
    ).toContain('主口播.mp4')
    const thinking = await vi.waitFor(() => {
      const item = root.querySelector<HTMLButtonElement>(
        '[aria-label="放大查看剪辑思路"]',
      )
      expect(item).toBeTruthy()
      return item!
    })
    thinking.click()
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      '强结论快节奏发布片',
    )
    document
      .querySelector<HTMLButtonElement>('[role="dialog"] button[data-dismiss]')
      ?.click()
    await nextTick()

    // Col 1 Center Hub: clean overview without raw filenames, with single Fullscreen entry (no PiP)
    const rootCard = root.querySelector('[data-testid="tree-node-root"]')!
    expect(rootCard.textContent).toContain('AI 剪辑演示')
    expect(rootCard.textContent).not.toContain('主口播.mp4')
    expect(rootCard.textContent).not.toContain('画中画')
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="fullscreen-trigger-root"]',
      )!
      .click()
    expect(emitted.openFullscreen).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'root' }),
    )

    // Col 2 Acts: Act 1 expanded with plan satellite, Act 2 collapsed by default
    root
      .querySelector<HTMLElement>('[data-testid="tree-chapter-ch-1"]')!
      .click()
    await nextTick()
    expect(
      root.querySelector('[data-testid="tree-chapter-ch-1"]'),
    ).not.toBeNull()
    expect(
      root.querySelector('[data-testid="tree-chapter-plan-ch-1"]')?.textContent,
    ).toContain('透明大字主标题')
    expect(root.querySelector('[data-testid="tree-scene-sc-2"]')).toBeNull()

    // Col 3 Scenes: Pre-cut thinking satellite + scene card + stale rationale + scrub
    const sceneEl = root.querySelector<HTMLElement>(
      '[data-testid="tree-scene-sc-1"]',
    )!
    sceneEl.click()
    await nextTick()
    expect(
      root.querySelector('[data-editorial-kind="direction"][data-editorial-id]')
        ?.textContent,
    ).toContain('先裁掉前 2 秒气口')
    expect(sceneEl.textContent).toContain('已精剪 -2.0s')
    expect(root.querySelectorAll('.rhythm-bar')).toHaveLength(0)
    expect(
      root.querySelector('[data-testid="scene-stale-sc-1"]'),
    ).not.toBeNull()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="scene-refresh-rationale-sc-1"]',
      )!
      .click()
    expect(emitted.refreshRationale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sc-1' }),
    )

    // Hover-to-scrub triggers filmstrip RPC and time pill
    const vp = sceneEl.querySelector<HTMLElement>('.node-viewport')!
    vp.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 240,
        height: 135,
        right: 240,
        bottom: 135,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect
    vp.dispatchEvent(
      new MouseEvent('pointermove', { clientX: 120, bubbles: true }),
    )
    await nextTick()
    expect(
      root.querySelector('[data-testid="scene-scrub-pill-sc-1"]'),
    ).not.toBeNull()
    expect(mock.core).toHaveBeenCalledWith(
      'videoProject.sceneFilmstrip',
      expect.objectContaining({ assetId: 'asset-a' }),
    )

    const nodeButton = (text: string) =>
      Array.from(
        root.querySelectorAll<HTMLButtonElement>('.node-trigger'),
      ).find((b) => b.textContent?.includes(text))!
    nodeButton('字幕聚合片段').click()
    await nextTick()
    expect(nodeButton('字幕卡')).toBeTruthy()
    expect(nodeButton('镜头分组')).toBeTruthy()
    nodeButton('镜头分组').click()
    await nextTick()
    expect(
      root.querySelectorAll('[data-editorial-kind="camera"][data-editorial-id]')
        .length,
    ).toBeGreaterThan(1)
    nodeButton('动效嵌套层').click()
    await nextTick()
    nodeButton('场景合成').click()
    await nextTick()
    const object = root.querySelector<HTMLElement>(
      '[data-preview-object="title"]',
    )
    expect(object).toBeTruthy()
    object!
      .closest('article')!
      .querySelector<HTMLButtonElement>('[aria-label="添加到对话"]')!
      .click()
    expect(emitted.addReference).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'motion',
        id: 'mot-1',
        objectId: 'title',
      }),
    )
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    // Diff toggle & removed scene tray
    root
      .querySelector<HTMLButtonElement>('[data-testid="tree-diff-toggle"]')!
      .click()
    await nextTick()
    expect(
      root.querySelector('[data-testid="tree-removed-diff-tray"]')?.textContent,
    ).toContain('废话开场')
    root
      .querySelector<HTMLButtonElement>('[data-testid="tree-undo-diff"]')!
      .click()
    expect(emitted.undoDiff).toHaveBeenCalledOnce()

    // Mind-Map Ctrl + Wheel Zoom
    const canvasVp = root.querySelector<HTMLElement>(
      '[data-testid="tree-canvas-viewport"]',
    )!
    const beforePct = root.querySelector(
      '[data-testid="tree-zoom-pct"]',
    )?.textContent
    canvasVp.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -180,
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    )
    await nextTick()
    const afterPct = root.querySelector(
      '[data-testid="tree-zoom-pct"]',
    )?.textContent
    expect(afterPct).not.toBe(beforePct)
  })

  it('renders AgentCursorLayer targeting outline or scene when video_agent_activity is active', async () => {
    await mountTree({
      activity: {
        event: 'video_agent_activity',
        session_id: 'session-1',
        toolName: 'video_structure_apply',
        agentLabel: 'MCP Agent',
        actionLabel: '更新全局大纲与思路',
        targetKind: 'outline',
        phase: 'start',
        timestamp: Date.now(),
      },
    })
    const cursor = root.querySelector('[data-testid="agent-live-cursor"]')
    expect(cursor).not.toBeNull()
    expect(cursor?.textContent).toContain('MCP Agent')
    expect(cursor?.textContent).toContain('更新全局大纲与思路')
    await vi.waitFor(() =>
      expect(
        root.querySelector('[data-testid="tree-node-outline"]'),
      ).toBeTruthy(),
    )
    expect(
      root
        .querySelector('[data-testid="tree-node-outline"]')
        ?.hasAttribute('data-agent-target'),
    ).toBe(true)
  })

  it('filters historical stopped receipts, redundant done cards, and stale placement issues off the canvas', async () => {
    await mountTree({
      process: {
        boards: [],
        nodes: [
          {
            id: 'stopped-media',
            scope: 'scene',
            sceneId: 'sc-1',
            state: 'stopped',
            title: '产物未在当前版本中找到',
            body: '保留操作记录，可回读当前工程核对',
            history: [],
            media: {
              callId: 'old-call-1',
              phase: 'place',
              target: 'live',
              kind: 'video',
              sceneId: 'sc-1',
              materialized: false,
            },
          },
          {
            id: 'stale-issue',
            scope: 'scene',
            sceneId: 'sc-1',
            state: 'issue',
            title: '正在放置素材',
            body: '同一轨道的片段不能重叠，请换一条轨道或移动位置。',
            issue: '同一轨道的片段不能重叠，请换一条轨道或移动位置。',
            history: ['同一轨道的片段不能重叠，请换一条轨道或移动位置。'],
            media: {
              callId: 'old-call-2',
              phase: 'place',
              target: 'live',
              kind: 'video',
              sceneId: 'sc-1',
              materialized: false,
            },
          },
          {
            id: 'done-caption',
            scope: 'root',
            state: 'done',
            title: '字幕已写入',
            body: '165 条字幕',
            history: [],
          },
        ],
      },
    })
    expect(root.querySelectorAll('.process-card')).toHaveLength(0)
    expect(root.textContent).not.toContain('产物未在当前版本中找到')
    expect(root.textContent).not.toContain('同一轨道的片段不能重叠')
    expect(root.textContent).not.toContain('字幕已写入')
  })
})
