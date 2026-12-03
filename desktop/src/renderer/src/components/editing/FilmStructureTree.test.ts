// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VideoAgentActivityEvent, VideoProject } from '@emperor/core/editing'
import FilmStructureTree from './FilmStructureTree.vue'

const mock = vi.hoisted(() => ({
  state: null as any,
  core: vi.fn(),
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

function createSampleProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'proj-tree-1',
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
    structure: {
      version: 1,
      thesis: '先抛结论，再用实操拆解剪辑结构',
      chapters: [
        {
          id: 'ch-1',
          code: '01',
          title: '开场钩子',
          summary: '用 10 秒建立核心冲突',
          scenes: [
            {
              id: 'sc-1',
              code: 'S1',
              title: '主讲人定场',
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

async function mountTree(props: {
  activity?: VideoAgentActivityEvent | null
  activePlayerNodeId?: string | null
} = {}) {
  const emitted = {
    playRoot: vi.fn(),
    playScene: vi.fn(),
    openCinema: vi.fn(),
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
    onPlayScene: emitted.playScene,
    onOpenCinema: emitted.openCinema,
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

describe('FilmStructureTree', () => {
  it('shows empty onboarding state and triggers media import when project has no clips or structure', async () => {
    mock.state.project = {
      ...createSampleProject(),
      assets: [],
      clips: [],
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

  it('renders 4-column structure tree with root, chapter, scene, detail branches, and cover branch', async () => {
    const emitted = await mountTree()
    expect(root.querySelector('[data-testid="film-structure-tree"]')).not.toBeNull()
    expect(
      root.querySelector('[data-testid="tree-node-root"]')?.textContent,
    ).toContain('AI 剪辑演示')
    expect(
      root.querySelector('[data-testid="tree-node-root"]')?.textContent,
    ).toContain('先抛结论，再用实操拆解剪辑结构')
    expect(
      root.querySelector('[data-testid="tree-chapter-ch-1"]')?.textContent,
    ).toContain('开场钩子')
    const sceneEl = root.querySelector('[data-testid="tree-scene-sc-1"]')
    expect(sceneEl?.textContent).toContain('主讲人定场')
    expect(sceneEl?.textContent).toContain('已精剪 -2.0s')
    expect(
      root.querySelector('[data-testid="tree-node-cover-branch"]'),
    ).not.toBeNull()

    // Clicking scene viewport emits play-scene with resolved anchor timing [0, 10]
    sceneEl!.querySelector<HTMLElement>('.node-viewport')!.click()
    await nextTick()
    expect(emitted.playScene).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'sc-1',
        start: 0,
        end: 10,
      }),
      undefined,
    )

    // P1: Real computed rhythm bars rendered on root and scene
    expect(
      root.querySelectorAll('[data-testid="tree-root-rhythm"] .rhythm-bar'),
    ).toHaveLength(10)
    expect(
      root.querySelectorAll('[data-testid="scene-rhythm-sc-1"] .rhythm-bar'),
    ).toHaveLength(10)

    // P1: Stale rationale badge + refresh action
    expect(root.querySelector('[data-testid="scene-stale-sc-1"]')).not.toBeNull()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="scene-refresh-rationale-sc-1"]',
      )!
      .click()
    expect(emitted.refreshRationale).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sc-1' }),
    )

    // P1: Hover-to-scrub requests filmstrip and displays time pill
    const vp = sceneEl!.querySelector<HTMLElement>('.node-viewport')!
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
    vp.dispatchEvent(new MouseEvent('pointermove', { clientX: 120, bubbles: true }))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(root.querySelector('[data-testid="scene-scrub-pill-sc-1"]')).not.toBeNull()
    expect(mock.core).toHaveBeenCalledWith(
      'videoProject.sceneFilmstrip',
      expect.objectContaining({ assetId: 'asset-a' }),
    )

    // P1: Toggle before/after Diff mode shows diff chips, removed scene tray, and undo action
    root.querySelector<HTMLButtonElement>('[data-testid="tree-diff-toggle"]')!.click()
    await nextTick()
    expect(root.querySelector('[data-testid="tree-diff-summary"]')?.textContent).toContain(
      '对比 r3 → r4',
    )
    expect(root.querySelector('[data-testid="scene-diff-sc-1"]')?.textContent).toContain(
      '精剪 -2.0s',
    )
    expect(
      root.querySelector('[data-testid="tree-removed-diff-tray"]')?.textContent,
    ).toContain('废话开场')
    root.querySelector<HTMLButtonElement>('[data-testid="tree-undo-diff"]')!.click()
    expect(emitted.undoDiff).toHaveBeenCalledOnce()

    // Clicking "@ 发给 Agent" on scene node emits scene reference
    const sceneRefBtn = Array.from(
      sceneEl!.querySelectorAll<HTMLButtonElement>('button'),
    ).find((b) => b.textContent?.includes('发给 Agent'))
    expect(sceneRefBtn).toBeDefined()
    sceneRefBtn!.click()
    expect(emitted.addReference).toHaveBeenCalledWith({
      kind: 'scene',
      id: 'sc-1',
    })
  })

  it('renders AgentCursorLayer with live tool label when video_agent_activity is active', async () => {
    await mountTree({
      activity: {
        event: 'video_agent_activity',
        session_id: 'session-1',
        toolName: 'video_structure_apply',
        agentLabel: 'MCP Agent',
        actionLabel: '更新树结构',
        targetKind: 'scene',
        targetId: 'sc-1',
        phase: 'start',
        timestamp: Date.now(),
      },
    })
    const cursor = root.querySelector('[data-testid="agent-live-cursor"]')
    expect(cursor).not.toBeNull()
    expect(cursor?.textContent).toContain('MCP Agent')
    expect(cursor?.textContent).toContain('更新树结构')
    expect(
      root
        .querySelector('[data-testid="tree-scene-sc-1"]')
        ?.hasAttribute('data-agent-target'),
    ).toBe(true)
  })
})
