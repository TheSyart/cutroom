// @vitest-environment jsdom
import { createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EditorExportModal from './EditorExportModal.vue'
import { editorExport } from './exportState'

const mock = vi.hoisted(() => ({
  state: null as any,
  layout: {
    value: { clips: [], tracks: [], subtitles: [], totalDuration: 168.6 },
  },
  selectAsset: vi.fn(),
  exportVideo: vi.fn(),
  cancelVideoExport: vi.fn(),
  revealVideoExport: vi.fn(),
  selectDirectory: vi.fn(),
  onCoreEvent: vi.fn(),
  core: vi.fn(),
}))

vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => mock,
}))
vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))
vi.mock('../../api/backend', () => ({
  exportVideo: (...args: unknown[]) => mock.exportVideo(...args),
  cancelVideoExport: (...args: unknown[]) => mock.cancelVideoExport(...args),
  revealVideoExport: (...args: unknown[]) => mock.revealVideoExport(...args),
  onCoreEvent: (...args: unknown[]) => mock.onCoreEvent(...args),
  selectDirectory: (...args: unknown[]) => mock.selectDirectory(...args),
}))
vi.mock('./AssetThumbnail.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      setup: () => () => h('div', { 'data-testid': 'cover-thumb' }),
    }),
  }
})
vi.mock('./CoverImage.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      setup: () => () => h('div', { 'data-testid': 'cover-gallery-img' }),
    }),
  }
})

let app: App | undefined
let root: HTMLDivElement

beforeEach(() => {
  editorExport.value = null
  mock.state = reactive({
    sessionId: 'session-1',
    projectPath: '/Users/demo/CutroomProjects/reel',
    missingAssetIds: [],
    project: {
      projectId: 'project-1',
      name: '病历识别短片',
      revision: 4,
      assets: [
        {
          id: 'a1',
          kind: 'video',
          path: 'assets/a1.mp4',
          displayName: 'main.mp4',
          duration: 168.6,
          width: 1920,
          height: 1080,
        },
      ],
      clips: [
        {
          id: 'c1',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 0,
          sourceIn: 0,
          sourceOut: 168.6,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      subtitles: [{ id: 's1', start: 0, end: 2.5, text: '欢迎来到 Cutroom' }],
      canvas: { fit: 'contain', aspectRatio: '16:9', background: '#000000' },
    },
  })
  mock.onCoreEvent.mockReturnValue(() => {})
  mock.core.mockImplementation(async (op: string) => {
    if (op === 'videoProject.getManifest') {
      return {
        settings: {
          fps: 30,
          defaultExport: {
            codec: 'h264',
            quality: 'recommended',
            format: 'mp4',
            resolutionPreset: '1080p',
            exportVideo: true,
            exportAudio: false,
            exportSrt: false,
            brandOutro: true,
            audioFormat: 'mp3',
          },
        },
      }
    }
    if (op === 'videoCover.get') return { sets: [] }
    return {}
  })
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  editorExport.value = null
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  vi.clearAllMocks()
})

async function mountModal(open = true) {
  app = createApp(EditorExportModal, {
    open,
    projectName: '病历识别短片',
    exportBlock: '',
  })
  app.mount(root)
  await nextTick()
  await nextTick()
}

function checkbox(id: string): HTMLInputElement {
  return document.body.querySelector<HTMLInputElement>(
    `[data-testid="${id}"] input`,
  )!
}

describe('editor export modal (1-screen AI-native delivery card)', () => {
  it('loads manifest defaults, supports toggling SRT companion export, and submits options to exportVideo', async () => {
    let resolveExport!: (value: unknown) => void
    mock.exportVideo.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveExport = resolve
        }),
    )
    await mountModal(true)

    const summary = () =>
      document.body.querySelector('[data-testid="export-footer-summary"]')
        ?.textContent ?? ''
    expect(summary()).toContain('成片 2 分 50.6 秒')
    expect(checkbox('export-brand-outro-toggle').checked).toBe(true)
    expect(checkbox('export-srt-toggle').checked).toBe(false)

    checkbox('export-srt-toggle').click()
    await nextTick()
    expect(summary()).toContain('含 .srt 字幕')

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-testid="editor-export-confirm"]',
      )!
      .click()
    await nextTick()

    expect(mock.exportVideo).toHaveBeenCalledTimes(1)
    const [req, onProgress] = mock.exportVideo.mock.calls[0]!
    expect(req.options).toMatchObject({
      directory: '/Users/demo/CutroomProjects/reel',
      filename: '病历识别短片',
      exportVideo: true,
      brandOutro: true,
      exportSrt: true,
      exportAudio: false,
      resolutionPreset: '1080p',
      format: 'mp4',
      codec: 'h264',
      quality: 'recommended',
      fps: 30,
    })

    onProgress(42, { phase: 'encoding', elapsedMs: 12000, etaMs: 18000 })
    await nextTick()
    const progressPanel = document.body.querySelector(
      '[data-testid="export-progress-panel"]',
    )!
    expect(progressPanel.textContent).toContain('正在编码视频轨')
    expect(document.body.textContent).toContain('42%')

    resolveExport({
      kind: 'done',
      path: '/Users/demo/CutroomProjects/reel/病历识别短片.mp4',
      srtPath: '/Users/demo/CutroomProjects/reel/病历识别短片.srt',
      duration: 170.58,
      bodyDuration: 168.58,
      brandOutro: true,
      revision: 4,
      sizeBytes: 210 * 1024 * 1024,
    })
    await nextTick()
    await nextTick()
    expect(progressPanel.textContent).toContain('导出已完成')
    expect(progressPanel.textContent).toContain('2 分 50.58 秒')
    expect(progressPanel.textContent).toContain('2 分 48.58 秒')
    expect(
      progressPanel.querySelector('[data-testid="export-brand-outro-result"]')
        ?.textContent,
    ).toContain('已添加')
    expect(
      progressPanel.querySelector('[data-testid="export-srt-result"]')
        ?.textContent,
    ).toContain('病历识别短片.srt')
    document.body
      .querySelector<HTMLButtonElement>('[data-testid="editor-export-reveal"]')!
      .click()
    expect(mock.revealVideoExport).toHaveBeenCalledOnce()
  })

  it('persists brandOutro and exportSrt, restores on reopen, and refreshes from Agent without echoing writes', async () => {
    let savedBrand: boolean | undefined
    let savedSrt: boolean | undefined
    mock.core.mockImplementation(async (op, args) => {
      if (op === 'videoProject.getManifest')
        return {
          settings: {
            defaultExport: { brandOutro: savedBrand, exportSrt: savedSrt },
          },
        }
      if (op === 'videoProject.updateSettings') {
        if (args.settings.defaultExport.brandOutro !== undefined)
          savedBrand = args.settings.defaultExport.brandOutro
        if (args.settings.defaultExport.exportSrt !== undefined)
          savedSrt = args.settings.defaultExport.exportSrt
      }
      if (op === 'videoCover.get') return { sets: [] }
    })
    const writes = () =>
      mock.core.mock.calls.filter(
        ([op]) => op === 'videoProject.updateSettings',
      )
    await mountModal()
    expect(checkbox('export-brand-outro-toggle').checked).toBe(true)
    checkbox('export-brand-outro-toggle').click()
    await nextTick()
    expect(writes()).toEqual([
      [
        'videoProject.updateSettings',
        {
          sessionId: 'session-1',
          settings: { defaultExport: { brandOutro: false } },
        },
      ],
    ])
    app!.unmount()
    await mountModal()
    expect(checkbox('export-brand-outro-toggle').checked).toBe(false)
    const event = mock.onCoreEvent.mock.calls.at(-1)![0]
    savedBrand = true
    event({ event: 'video_project_changed', session_id: 'other-session' })
    await nextTick()
    expect(checkbox('export-brand-outro-toggle').checked).toBe(false)
    event({ event: 'video_project_changed', session_id: 'session-1' })
    await nextTick()
    await nextTick()
    expect(checkbox('export-brand-outro-toggle').checked).toBe(true)
    expect(writes()).toHaveLength(1)
  })

  it('switches cleanly between 4K and audio-only delivery tiers and previews brand outro ratio', async () => {
    await mountModal()
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-testid="export-brand-outro-preview-toggle"]',
      )!
      .click()
    await nextTick()
    const preview = () =>
      document.body.querySelector<HTMLVideoElement>(
        '[data-testid="export-brand-outro-preview"]',
      )
    expect(preview()?.getAttribute('src')).toContain('outro-landscape.mp4')
    const play = vi.spyOn(preview()!, 'play').mockResolvedValue(undefined)
    document
      .querySelector<HTMLButtonElement>(
        '[data-testid="export-brand-outro-replay"]',
      )!
      .click()
    expect(play).toHaveBeenCalledOnce()

    // Switch to 4K tier
    document.body
      .querySelector<HTMLButtonElement>('[data-export-tier="4k"]')!
      .click()
    await nextTick()
    expect(
      document.querySelector('[data-testid="export-footer-summary"]')
        ?.textContent,
    ).toContain('3840×2160')

    // Switch to audio-only tier: disables brandOutro and hides video preview
    document.body
      .querySelector<HTMLButtonElement>('[data-export-tier="audio_only"]')!
      .click()
    await nextTick()
    expect(preview()).toBeNull()
    expect(checkbox('export-brand-outro-toggle').disabled).toBe(true)
    const summary = document.querySelector(
      '[data-testid="export-footer-summary"]',
    )!.textContent!
    expect(summary).toContain('音频 2 分 48.6 秒')
    expect(summary).not.toContain('成片')
  })

  it('submits disabled brandOutro and renders returned duration cleanly', async () => {
    mock.exportVideo.mockResolvedValue({
      kind: 'done',
      path: '/tmp/disabled.mp4',
      duration: 168.59,
      bodyDuration: 168.59,
      brandOutro: false,
      revision: 4,
    })
    await mountModal()
    checkbox('export-brand-outro-toggle').click()
    await nextTick()
    document
      .querySelector<HTMLButtonElement>(
        '[data-testid="editor-export-confirm"]',
      )!
      .click()
    await nextTick()
    await nextTick()
    expect(mock.exportVideo.mock.calls[0]![0].options.brandOutro).toBe(false)
    expect(
      document
        .querySelector('[data-testid="export-brand-outro-result"]')
        ?.textContent?.trim(),
    ).toBe('已关闭')
  })
})
