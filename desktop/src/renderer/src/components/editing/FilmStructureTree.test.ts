// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VideoAgentActivityEvent, VideoProject } from '@emperor/core/editing'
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
      fps: 30,
      aspectRatio: '16:9',
      fit: 'contain',
      background: '#000000',
    },
    audio: {
      masterLoudnessTarget: -14,
      masterGain: 1,
      muted: false,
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
        fps: 30,
        hasAudio: true,
        linked: false,
      },
    ],
    tracks: [
      {
        id: 'v1',
        kind: 'video',
        name: '主视频轨',
        index: 0,
        muted: false,
        hidden: false,
        locked: false,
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
        objects: [],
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
  mock.desktopMotionFrame.mockResolvedValue('data:image/png;base64,iVBORw0KGgo=')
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
    activity?: VideoAgentActivityEvent | null
    activePlayerNodeId?: string | null
  } = {},
) {
  const emitted = {
    playRoot: vi.fn(),
    playChapter: vi.fn(),
    playScene: vi.fn(),
    playMotion: vi.fn(),
    openPip: vi.fn(),
    addReference: vi.fn(),
    refreshRationale: vi.fn(),
    undoDiff: vi.fn(),
    importMedia: vi.fn(),
  }
  app = createApp(FilmStructureTree, {
    activity: props.activity ?? null,
    activePlayerNodeId: props.activePlayerNodeId ?? null,
    coverRevision: 0,
    onPlayRoot: emitted.playRoot,
    onPlayChapter: emitted.playChapter,
    onPlayScene: emitted.playScene,
    onPlayMotion: emitted.playMotion,
    onOpenPip: emitted.openPip,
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
  it('shows empty onboarding state and triggers media import when project has no clips or structure', async () => {
    mock.state.project = {
      ...createSampleProject(),
      assets: [],
      clips: [],
      motionScenes: [],
      structure: undefined,
    }
    const emitted = await mountTree()
    expect(root.querySelector('[data-testid="tree-empty-state"]')).not.toBeNull()
    const importBtn = Array.from(
      root.querySelectorAll<HTMLButtonElement>('[data-testid="tree-empty-state"] button'),
    ).find((b) => b.textContent?.includes('导入'))
    expect(importBtn).toBeDefined()
    importBtn!.click()
    expect(emitted.importMedia).toHaveBeenCalledOnce()
  })

  it('renders bidirectional 5-column layout, visual motion card, PiP buttons, scrub, rhythm, stale rationale, diff, and Ctrl+wheel zoom', async () => {
    const emitted = await mountTree()

    // Col 0 Left Inputs: Sources + Global Outline
    expect(root.querySelector('[data-testid="tree-node-sources"]')?.textContent).toContain(
      '主口播.mp4',
    )
    expect(root.querySelector('[data-testid="tree-node-outline"]')?.textContent).toContain(
      '强结论快节奏发布片',
    )

    // Col 1 Center Hub: clean overview without raw filenames, with top-right PiP button
    const rootCard = root.querySelector('[data-testid="tree-node-root"]')!
    expect(rootCard.textContent).toContain('AI 剪辑演示')
    expect(rootCard.textContent).not.toContain('主口播.mp4')
    root.querySelector<HTMLButtonElement>('[data-testid="pip-trigger-root"]')!.click()
    expect(emitted.openPip).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'root' }),
    )

    // Col 2 Acts: Act 1 expanded with plan satellite, Act 2 collapsed by default
    expect(root.querySelector('[data-testid="tree-chapter-ch-1"]')).not.toBeNull()
    expect(
      root.querySelector('[data-testid="tree-chapter-plan-ch-1"]')?.textContent,
    ).toContain('透明大字主标题')
    expect(root.querySelector('[data-testid="tree-scene-sc-2"]')).toBeNull()

    // Col 3 Scenes: Pre-cut thinking satellite + scene card + rhythm + stale rationale + scrub
    expect(
      root.querySelector('[data-testid="tree-scene-plan-sc-1"]')?.textContent,
    ).toContain('先裁掉前 2 秒气口')
    const sceneEl = root.querySelector('[data-testid="tree-scene-sc-1"]')!
    expect(sceneEl.textContent).toContain('已精剪 -2.0s')
    expect(
      root.querySelectorAll('[data-testid="scene-rhythm-sc-1"] .rhythm-bar'),
    ).toHaveLength(10)
    expect(root.querySelector('[data-testid="scene-stale-sc-1"]')).not.toBeNull()
    root
      .querySelector<HTMLButtonElement>('[data-testid="scene-refresh-rationale-sc-1"]')!
      .click()
    expect(emitted.refreshRationale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sc-1' }),
    )

    // Hover-to-scrub triggers filmstrip RPC and time pill
    const vp = sceneEl.querySelector<HTMLElement>('.node-viewport')!
    vp.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 240, height: 135, right: 240, bottom: 135, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
    vp.dispatchEvent(new MouseEvent('pointermove', { clientX: 120, bubbles: true }))
    await nextTick()
    expect(root.querySelector('[data-testid="scene-scrub-pill-sc-1"]')).not.toBeNull()
    expect(mock.core).toHaveBeenCalledWith(
      'videoProject.sceneFilmstrip',
      expect.objectContaining({ assetId: 'asset-a' }),
    )

    // Col 4 Individual Visual Motion Card rendered via desktopMotionFrame
    const motionCard = root.querySelector<HTMLElement>('[data-testid="tree-motion-mot-1"]')!
    expect(motionCard).not.toBeNull()
    expect(motionCard.textContent).toContain('开场大字主标题')
    expect(mock.desktopMotionFrame).toHaveBeenCalled()
    motionCard.click()
    expect(emitted.playMotion).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'mot-1' }),
    )

    // Diff toggle & removed scene tray
    root.querySelector<HTMLButtonElement>('[data-testid="tree-diff-toggle"]')!.click()
    await nextTick()
    expect(root.querySelector('[data-testid="tree-removed-diff-tray"]')?.textContent).toContain(
      '废话开场',
    )
    root.querySelector<HTMLButtonElement>('[data-testid="tree-undo-diff"]')!.click()
    expect(emitted.undoDiff).toHaveBeenCalledOnce()

    // Mind-Map Ctrl + Wheel Zoom
    const canvasVp = root.querySelector<HTMLElement>('[data-testid="tree-canvas-viewport"]')!
    const beforePct = root.querySelector('[data-testid="tree-zoom-pct"]')?.textContent
    canvasVp.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -180, ctrlKey: true, bubbles: true, cancelable: true }),
    )
    await nextTick()
    const afterPct = root.querySelector('[data-testid="tree-zoom-pct"]')?.textContent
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
    expect(
      root
        .querySelector('[data-testid="tree-node-outline"]')
        ?.hasAttribute('data-agent-target'),
    ).toBe(true)
  })
})
