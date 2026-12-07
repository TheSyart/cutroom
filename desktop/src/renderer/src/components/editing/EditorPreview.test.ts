// @vitest-environment jsdom
import { computed, createApp, nextTick, reactive, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { timelineLayout, type VideoProject } from '@emperor/core/editing'
import EditorPreview from './EditorPreview.vue'
import { pipOutlineCss } from './monitorFit'
import { requestMasterPreview } from './useMasterPreviewAudio'

const mock = vi.hoisted(() => ({
  state: {} as any,
  mutate: vi.fn(),
  setPreviewQuality: vi.fn(),
  setPlayhead: vi.fn(),
  reportPlayhead: vi.fn(),
  takeMotionControl: vi.fn(),
  resumeMotionFollow: vi.fn(),
  stopAudition: vi.fn(),
  openOfflineRelink: vi.fn(),
  refreshFromDisk: vi.fn(async () => undefined),
  invokeCore: vi.fn(),
  paint: vi.fn(async (..._args: unknown[]) => 'data:image/jpeg;base64,'),
  core: vi.fn(),
  getWindowFullscreen: vi.fn(async () => false),
  setWindowFullscreen: vi.fn(async (next: boolean) => next),
  fullscreenListeners: new Set<(next: boolean) => void>(),
}))

vi.mock('../../api/backend', () => ({
  invokeCore: (...args: unknown[]) => mock.invokeCore(...args),
  openWorkspaceMedia: vi.fn(),
  revealWorkspaceMedia: vi.fn(),
  desktopMotionFrame: (...args: unknown[]) => mock.paint(...args),
  getWindowFullscreen: () => mock.getWindowFullscreen(),
  setWindowFullscreen: (next: boolean) => mock.setWindowFullscreen(next),
  onWindowFullscreenChange: (cb: (next: boolean) => void) => {
    mock.fullscreenListeners.add(cb)
    return () => mock.fullscreenListeners.delete(cb)
  },
}))
vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    ...mock,
    previewQuality: computed(() => mock.state.previewQuality),
    readOnly: computed(() => mock.state.view === 'draft'),
    displayProject: computed(() => mock.state.project),
    displayMissingAssetIds: computed(() => mock.state.missingAssetIds ?? []),
    layout: computed(() =>
      mock.state.project
        ? timelineLayout(mock.state.project)
        : { clips: [], tracks: [], subtitles: [], totalDuration: 0 },
    ),
    motionScenes: computed(() => mock.state.project?.motionScenes ?? []),
    activeMotion: computed(() => null),
    visibleMotionWork: computed(() => null),
  }),
}))

const project: VideoProject = {
  schemaVersion: 2,
  projectId: 'p-preview',
  name: 'Preview Demo',
  revision: 3,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  assets: [
    {
      id: 'a1',
      kind: 'video',
      path: 'assets/clip.mp4',
      displayName: 'clip.mp4',
      duration: 30,
      width: 1920,
      height: 1080,
    },
  ],
  tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
  subtitles: [],
  clips: [
    {
      id: 'c1',
      trackId: 'main',
      assetId: 'a1',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 5,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    },
    {
      id: 'c2',
      trackId: 'main',
      assetId: 'a1',
      timelineStart: 5,
      sourceIn: 10,
      sourceOut: 15,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    },
  ],
  canvas: { fit: 'contain', aspectRatio: '4:3', background: '#000000' },
}

let app: App | undefined
let root: HTMLDivElement

beforeEach(() => {
  mock.state = reactive({
    project: structuredClone(project),
    previewQuality: 'auto',
    sessionId: 'session-preview',
    view: 'live',
    playhead: 1.5,
    playing: false,
    seekRevision: 0,
    auditionEnd: null,
    motionFollow: false,
    selectedMotionSceneId: null,
    selectedMotionObjectId: null,
    motionCue: null,
  })
  mock.mutate.mockResolvedValue(undefined)
  mock.invokeCore.mockResolvedValue({ path: 'assets/clip.mp4', proxy: false })
  mock.core.mockResolvedValue({
    url: 'app://workspace-media/' + 'a'.repeat(32),
  })
})

afterEach(() => {
  app?.unmount()
  root?.remove()
  vi.clearAllMocks()
})

function mount(props: { loopRange?: { start: number; end: number } } = {}) {
  root = document.createElement('div')
  document.body.append(root)
  app = createApp(EditorPreview, props)
  app.mount(root)
}

describe('EditorPreview studio monitor & playback stability', () => {
  it('shows the missing linked original and restores playback when it reconnects', async () => {
    mock.state.project.assets[0].linkedSource = {
      path: '/Volumes/Media/clip.mp4',
      sha256: 'a'.repeat(64),
    }
    mock.state.missingAssetIds = ['a1']
    mount()
    await nextTick()
    const placeholder = root.querySelector(
      '[data-testid="preview-offline-original"]',
    )!
    expect(placeholder.textContent).toContain('原片离线')
    expect(placeholder.textContent).toContain('clip.mp4')
    expect(mock.invokeCore).not.toHaveBeenCalledWith(
      'videoProject.previewMedia',
      expect.objectContaining({ assetId: 'a1' }),
    )
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="preview-relink-original"]',
      )!
      .click()
    expect(mock.openOfflineRelink).toHaveBeenCalledWith('a1')
    mock.state.missingAssetIds = []
    await nextTick()
    expect(
      root.querySelector('[data-testid="preview-offline-original"]'),
    ).toBeNull()
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'videoProject.previewMedia',
      expect.objectContaining({ assetId: 'a1' }),
    )
  })

  it('rechecks the project when a linked video fails after the project opens', async () => {
    mock.state.project.assets[0].linkedSource = {
      path: '/Volumes/Media/clip.mp4',
      sha256: 'a'.repeat(64),
    }
    mock.core.mockRejectedValue(
      Object.assign(new Error('原片已移动'), { code: 'asset_missing' }),
    )
    mock.refreshFromDisk.mockImplementationOnce(async () => {
      mock.state.missingAssetIds = ['a1']
    })
    mount()
    await vi.waitFor(() => {
      expect(
        root.querySelector('[data-testid="preview-offline-original"]'),
      ).not.toBeNull()
    })
    expect(mock.refreshFromDisk).toHaveBeenCalledTimes(1)
    expect(mock.refreshFromDisk).toHaveBeenCalledWith('session-preview')
  })

  it('requests the selected playback tier and offers all approved preview modes', async () => {
    mock.state.previewQuality = 720
    mount()
    await nextTick()
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'videoProject.previewMedia',
      expect.objectContaining({ kind: 'playback', height: 720 }),
    )
    root
      .querySelector<HTMLButtonElement>('[data-testid="preview-quality"]')!
      .click()
    await nextTick()
    expect(
      Array.from(document.querySelectorAll('[data-quality-option]'), (el) =>
        el.getAttribute('data-quality-option'),
      ),
    ).toEqual(['auto', '540', '720', '1080'])
    document
      .querySelector<HTMLButtonElement>('[data-quality-option="1080"]')!
      .click()
    expect(mock.setPreviewQuality).toHaveBeenCalledWith(1080)
  })

  it.each(['master loudness', 'agent gain envelope'])(
    'requests the visible revision with %s and never takes over on a stale receipt',
    async (mode) => {
      if (mode === 'master loudness')
        mock.state.project.masterLoudness = {
          targetLufs: -14,
          truePeakDbtp: -1,
        }
      else
        mock.state.project.clips[0].gainKeyframes = [
          { sourceTime: 0, gain: 0.5 },
        ]
      mock.invokeCore.mockImplementation(async (op) =>
        op === 'videoProject.masterAudio'
          ? {
              revision: 2,
              url: 'app://workspace-media/' + 'b'.repeat(32),
              handle: 'stale',
            }
          : { path: 'assets/clip.mp4', proxy: false },
      )
      mount()
      await nextTick()
      await nextTick()
      expect(mock.invokeCore).toHaveBeenCalledWith('videoProject.masterAudio', {
        sessionId: 'session-preview',
      })
      expect(
        root.querySelector('[data-testid="master-preview-audio"]'),
      ).toBeNull()
    },
  )

  it('displays an Agent-authored word highlight only at its aligned time', async () => {
    mock.state.project.subtitles = [
      {
        id: 's1',
        start: 0.5,
        end: 3,
        text: '打开 Cutroom。',
        highlight: {
          color: '#e8b667',
          words: [{ from: 3, to: 10, start: 1, end: 1.4 }],
        },
      },
    ]
    mock.state.playhead = 1.2
    mount()
    const highlight = () =>
      root.querySelector<HTMLElement>('.subtitle-word-highlight')
    expect(highlight()).toBeNull()
    mock.state.playhead = 1.7
    await nextTick()
    expect(root.querySelector('.subtitle-overlay')?.textContent?.trim()).toBe(
      '打开 Cutroom。',
    )
    expect(highlight()?.textContent).toBe('Cutroom')
    expect(highlight()?.style.color).toBe('rgb(232, 182, 103)')
    mock.state.playhead = 2.1
    await nextTick()
    expect(highlight()).toBeNull()
  })

  it('keeps the master muted until decoded, then hands off exclusively and invalidates it on revision change', async () => {
    mock.state.project.masterLoudness = { targetLufs: -14, truePeakDbtp: -1 }
    const running = new WeakSet<HTMLMediaElement>()
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementation(async function (this: HTMLMediaElement) {
        running.add(this)
      })
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(function (this: HTMLMediaElement) {
        running.delete(this)
      })
    try {
      mock.invokeCore.mockImplementation(async (op) =>
        op === 'videoProject.masterAudio'
          ? {
              revision: 3,
              url: 'app://workspace-media/' + 'b'.repeat(32),
              handle: 'master-handle',
            }
          : { path: 'assets/clip.mp4', proxy: false },
      )
      mount()
      await requestMasterPreview({ sessionId: 'session-preview', revision: 3 })
      expect(
        mock.invokeCore.mock.calls.filter(
          ([op]) => op === 'videoProject.masterAudio',
        ),
      ).toHaveLength(1)
      await nextTick()
      await nextTick()
      const audio = root.querySelector<HTMLAudioElement>(
        '[data-testid="master-preview-audio"]',
      )!
      const activeVideo = root.querySelector<HTMLVideoElement>(
        '[data-preview-active="true"] video',
      )!
      expect(audio.muted).toBe(true)
      expect(activeVideo.muted).toBe(false)
      expect(play).not.toHaveBeenCalled()
      Object.defineProperties(audio, {
        currentTime: { value: 1.5, writable: true },
        duration: { value: 10 },
        readyState: { value: 4 },
        paused: { get: () => !running.has(audio) },
      })
      mock.state.playing = true
      await nextTick()
      await nextTick()
      await nextTick()
      expect(play).toHaveBeenCalled()
      expect(activeVideo.muted).toBe(true)
      expect(audio.muted).toBe(false)
      const monitor = root.querySelector<HTMLButtonElement>(
        '[data-testid="preview-monitor-mute"]',
      )!
      monitor.click()
      await nextTick()
      expect(audio.muted).toBe(true)
      expect(activeVideo.muted).toBe(true)
      monitor.click()
      await nextTick()
      expect(audio.muted).toBe(false)
      expect(activeVideo.muted).toBe(true)
      mock.state.project.revision = 4
      expect(audio.muted).toBe(true)
      await nextTick()
      await nextTick()
      expect(
        root.querySelector('[data-testid="master-preview-audio"]'),
      ).toBeNull()
      expect(activeVideo.muted).toBe(false)
      monitor.click()
      await nextTick()
      expect(activeVideo.muted).toBe(true)
    } finally {
      play.mockRestore()
      pause.mockRestore()
    }
  })

  it('holds the final output frame at EOS, including a sub-frame source tail, but preserves a real picture gap', async () => {
    const duration = 301 / 30
    mock.state.project.clips[1].sourceOut = 15.03
    mock.state.project.subtitles = [
      { id: 'last', text: '末帧', start: 10, end: duration },
    ]
    mock.state.playhead = duration
    mount()
    await nextTick()
    expect(root.querySelector('[data-preview-active="true"]')).not.toBeNull()
    expect(root.textContent).toContain('末帧')
    mock.state.project.clips[1].sourceOut = 14.97
    await nextTick()
    expect(root.querySelector('[data-preview-active="true"]')).toBeNull()
    expect(root.textContent).toContain('末帧')
  })

  it('renders only aspect ratio control in transport bar (no blur backdrop or fit/fill toggles) and updates aspect ratio via popover', async () => {
    mount()
    await nextTick()

    expect(
      root.querySelector('[data-testid="canvas-aspect-ratio"]'),
    ).not.toBeNull()
    expect(root.querySelector('[data-testid="canvas-backdrop"]')).toBeNull()
    expect(root.textContent).not.toContain('纯色底')
    expect(root.textContent).not.toContain('虚化底')
    expect(root.textContent).not.toContain('适应')
    expect(root.textContent).not.toContain('填满')
    expect(
      root.querySelector('[data-testid="monitor-spec"]')?.textContent?.trim(),
    ).toBe('4:3 · 1440 × 1080')

    root
      .querySelector<HTMLButtonElement>('[data-testid="canvas-aspect-ratio"]')!
      .click()
    await nextTick()

    const opt169 = document.body.querySelector<HTMLButtonElement>(
      '[data-ratio-option="16:9"]',
    )
    expect(opt169).not.toBeNull()
    opt169!.click()
    await nextTick()
    expect(mock.mutate).toHaveBeenCalledWith({
      type: 'updateCanvas',
      aspectRatio: '16:9',
    })
  })

  it('keeps deterministic DOM order for PreviewLayer slots across odd/even clip cuts so Chromium never auto-pauses video nodes', async () => {
    mount()
    await nextTick()

    const layersBefore = Array.from(root.querySelectorAll('.preview-layer'))
    expect(layersBefore).toHaveLength(2)
    expect(layersBefore[0]!.getAttribute('data-preview-active')).toBe('true')
    expect(layersBefore[1]!.getAttribute('data-preview-active')).toBe('false')

    // Advance playhead across cut boundary from clip 1 (slot 0) into clip 2 (slot 1)
    mock.state.playhead = 6.2
    await nextTick()

    const layersAfter = Array.from(root.querySelectorAll('.preview-layer'))
    expect(layersAfter).toHaveLength(1)
    // The surviving active element is the exact same DOM node that previously held slot 1
    expect(layersAfter[0]).toBe(layersBefore[1])
    expect(layersAfter[0]!.getAttribute('data-preview-active')).toBe('true')
  })

  it('holds the original media clock before a cut until the standby video has its first frame', async () => {
    vi.useFakeTimers()
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {})
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined)
    mock.reportPlayhead.mockImplementation((time: number) => {
      mock.state.playhead = time
    })
    try {
      mock.state.playhead = 4.96
      mount()
      await vi.advanceTimersByTimeAsync(10)
      const activeVideo = () =>
        root.querySelector<HTMLVideoElement>(
          '[data-preview-active="true"] video',
        )
      const outgoing = activeVideo()!
      const incoming = root.querySelector<HTMLVideoElement>(
        '[data-preview-active="false"] video',
      )!
      function decode(video: HTMLVideoElement) {
        Object.defineProperties(video, {
          readyState: { value: 4 },
          paused: { value: false },
        })
        video.dispatchEvent(new Event('loadedmetadata'))
        video.dispatchEvent(new Event('seeked'))
      }
      decode(outgoing)
      outgoing.currentTime = 5
      mock.state.playing = true
      await vi.advanceTimersByTimeAsync(100)
      expect(mock.state.playhead).toBeCloseTo(5 - 0.00001, 8)
      expect(activeVideo()).toBe(outgoing)
      expect(mock.state.playing).toBe(true)

      decode(incoming)
      await vi.advanceTimersByTimeAsync(20)
      expect(mock.state.playhead).toBe(5)
      expect(activeVideo()).toBe(incoming)
    } finally {
      app?.unmount()
      app = undefined
      mock.reportPlayhead.mockReset()
      pause.mockRestore()
      play.mockRestore()
      vi.useRealTimers()
    }
  })

  it('loops a card across captions using its own clock and cancels the pending frame on unmount', async () => {
    let pending: FrameRequestCallback | undefined
    const request = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((frame) => {
        pending = frame
        return 1
      })
    const cancel = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {
        pending = undefined
      })
    async function drawFrame(time: number) {
      const frame = pending
      pending = undefined
      expect(frame).toBeDefined()
      frame!(time)
      await nextTick()
    }
    try {
      mock.state.project.clips = []
      mock.state.project.subtitles = [
        { id: 'first', text: '开头', start: 2, end: 2.1 },
        { id: 'second', text: '后半段', start: 2.1, end: 2.25 },
      ]
      mount({ loopRange: { start: 2, end: 2.25 } })
      await nextTick()
      const caption = () => root.querySelector('.subtitle-overlay')?.textContent
      expect(caption()).toBe('开头')
      for (const t of [0, 80, 160]) await drawFrame(t)
      expect(caption()).toBe('后半段')
      for (const t of [240, 320]) await drawFrame(t)
      expect(caption()).toBe('开头')
      expect(mock.state.playhead).toBe(1.5)
      expect(mock.state.playing).toBe(false)
      expect(mock.reportPlayhead).not.toHaveBeenCalled()
      expect(mock.setPlayhead).not.toHaveBeenCalled()
      expect(pending).toBeDefined()
      app!.unmount()
      app = undefined
      expect(pending).toBeUndefined()
    } finally {
      app?.unmount()
      app = undefined
      request.mockRestore()
      cancel.mockRestore()
    }
  })

  it('toggles cinema fullscreen without remounting PreviewLayer and syncs native window fullscreen IPC', async () => {
    mount()
    await nextTick()

    const monitor = root.querySelector('.program-monitor')!
    const layerBefore = root.querySelector('.preview-layer')!
    expect(monitor.hasAttribute('data-fullscreen')).toBe(false)
    expect(
      root.querySelector('[data-testid="preview-fullscreen-hud"]'),
    ).toBeNull()

    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="preview-fullscreen-toggle"]',
      )!
      .click()
    await nextTick()
    await Promise.resolve()

    expect(monitor.hasAttribute('data-fullscreen')).toBe(true)
    expect(
      root.querySelector('[data-testid="preview-fullscreen-hud"]'),
    ).not.toBeNull()
    expect(root.querySelector('.preview-layer')).toBe(layerBefore)
    expect(mock.setWindowFullscreen).toHaveBeenCalledWith(true)

    // External OS fullscreen exit (e.g. macOS traffic-light) closes cinema fullscreen cleanly
    for (const listener of mock.fullscreenListeners) listener(false)
    await nextTick()
    expect(monitor.hasAttribute('data-fullscreen')).toBe(false)
    expect(root.querySelector('.preview-layer')).toBe(layerBefore)
  })

  it('keeps audition time moving while a motion frame decode is unresolved', async () => {
    const paint = mock.paint.getMockImplementation()
    mock.paint.mockImplementation(() => new Promise(() => undefined))
    try {
      mock.state.project.clips = []
      mock.state.project.motionScenes = [
        {
          id: 'slow-motion',
          name: 'slow motion',
          version: 1,
          mode: 'stage',
          startFrame: 0,
          durationFrames: 120,
          sourceInFrame: 0,
          objects: [],
        },
      ]
      mount()
      mock.state.playing = true
      await vi.waitFor(() =>
        expect(
          mock.reportPlayhead.mock.calls.some(([seconds]) => seconds > 1.5),
        ).toBe(true),
      )
      expect(mock.state.playing).toBe(true)
    } finally {
      mock.paint.mockImplementation(paint!)
    }
  })

  it('prepares the first frame of an approaching cut while the monitor stays paused', async () => {
    const stage = {
      id: 'opening',
      name: 'stage',
      story: '',
      startFrame: 0,
      sourceInFrame: 0,
      durationFrames: 60,
      version: 1,
      mode: 'stage',
      objects: [],
    }
    mock.state.project.motionScenes = [
      stage,
      { ...stage, id: 'next', startFrame: 60, sourceInFrame: 4 },
    ]
    mount()
    await vi.waitFor(() =>
      expect(
        mock.paint.mock.calls.filter(
          (args) => (args[3] as { prefetch?: boolean })?.prefetch,
        ).length,
      ).toBeGreaterThan(0),
    )
    const [scene, frame] = mock.paint.mock.calls.find(
      (args) => (args[3] as { prefetch?: boolean })?.prefetch,
    )!
    expect([scene, frame]).toMatchObject([{ id: 'next' }, 4])
    expect(mock.state.playing).toBe(false)
  })

  it('uses CSS max(1px, ...cqw) for stage_pip outline width instead of bloated cqw units', async () => {
    mock.state.project.motionScenes = [
      {
        id: 'pip-scene',
        name: 'PiP Scene',
        startFrame: 0,
        durationFrames: 120,
        sourceInFrame: 0,
        version: 1,
        mode: 'stage_pip',
        pip: {
          preset: 'right-portrait',
          placement: 'right',
          borderWidth: 2,
          borderColor: '#ffffff',
        },
        objects: [
          {
            id: 'bg',
            name: 'Stage',
            html: '<div></div>',
            draw: '',
            bounds: { x: 0, y: 0, width: 1440, height: 1080 },
            layer: 'stage',
          },
        ],
      },
    ]
    mount()
    await nextTick()

    const stack = root.querySelector<HTMLElement>('.picture-stack')!
    expect(stack.hasAttribute('data-motion-pip')).toBe(true)
    expect(stack.style.outline).not.toContain('1cqw')
    expect(pipOutlineCss(2, 1440, '#ffffff')).toBe(
      'max(1px, 0.1389cqw) solid #ffffff',
    )
    expect(pipOutlineCss(0, 1440, '#ffffff')).toBe('none')
  })

  it('keeps an opaque stage backdrop within authored intervals and preserves a one-frame gap and overlay transparency', async () => {
    mock.state.playhead = 1.0
    mock.state.project.motionScenes = [
      {
        id: 'stage-a',
        name: 'Stage A',
        startFrame: 0,
        durationFrames: 60,
        sourceInFrame: 0,
        version: 1,
        mode: 'stage',
        background: '#171411',
        objects: [
          {
            id: 'card-a',
            name: 'Card A',
            html: '<div>A</div>',
            draw: '',
            bounds: { x: 100, y: 100, width: 400, height: 200 },
          },
        ],
      },
      {
        id: 'stage-b',
        name: 'Stage B',
        startFrame: 61,
        durationFrames: 60,
        sourceInFrame: 0,
        version: 1,
        mode: 'stage',
        designBrief: {
          theme: 'warm',
          palette: ['#0f172a', '#f59e0b'],
          typography: 'PingFang SC',
          styleNotes: 'editorial',
        },
        objects: [
          {
            id: 'card-b',
            name: 'Card B',
            html: '<div>B</div>',
            draw: '',
            bounds: { x: 100, y: 100, width: 400, height: 200 },
          },
        ],
      },
      {
        id: 'overlay-c',
        name: 'Overlay C',
        startFrame: 150,
        durationFrames: 60,
        sourceInFrame: 0,
        version: 1,
        mode: 'overlay',
        objects: [
          {
            id: 'tag-c',
            name: 'Tag C',
            html: '<div>C</div>',
            draw: '',
            bounds: { x: 80, y: 80, width: 220, height: 60 },
          },
        ],
      },
    ]
    mount()
    await nextTick()

    // Active stage-a renders opaque backdrop using its background
    const backdropA = root.querySelector<HTMLElement>('.motion-stage-backdrop')
    expect(backdropA).not.toBeNull()
    expect(backdropA!.style.background).toBe('rgb(23, 20, 17)')

    // At frame 60 the author left a one-frame gap between stages.
    mock.state.playhead = 2.0
    await nextTick()
    const backdropSeam = root.querySelector<HTMLElement>(
      '.motion-stage-backdrop',
    )
    expect(backdropSeam).toBeNull()

    // Active stage-b picks designBrief.palette[0] when scene.background is omitted
    mock.state.playhead = 2.5
    await nextTick()
    const backdropB = root.querySelector<HTMLElement>('.motion-stage-backdrop')
    expect(backdropB).not.toBeNull()
    expect(backdropB!.style.background).toBe('rgb(15, 23, 42)')

    // Overlay scene must NOT obscure speaker video with an opaque backdrop
    mock.state.playhead = 5.5
    await nextTick()
    expect(root.querySelector('.motion-stage-backdrop')).toBeNull()
  })

  it('switches into SourceMonitor mode when previewSourceAsset is set and exits back to timeline on button click', async () => {
    const closeSourcePreview = vi.fn(() => {
      mock.state.previewSourceAssetId = null
      mock.state.sourcePlaying = false
    })
    ;(mock as Record<string, unknown>).closeSourcePreview = closeSourcePreview
    mock.state.previewSourceAssetId = 'a1'
    mock.state.sourcePlayhead = 0
    mock.state.sourcePlaying = true

    const asset = computed(
      () =>
        mock.state.project?.assets.find(
          (a: { id: string }) => a.id === mock.state.previewSourceAssetId,
        ) ?? null,
    )
    const { defineComponent, h } = await import('vue')
    const Wrapper = defineComponent({
      setup: () => () => h(EditorPreview),
    })
    // Inject computed previewSourceAsset on mock workspace by updating mock state before mounting.
    ;(mock as Record<string, unknown>).previewSourceAsset = asset
    app = createApp(Wrapper)
    app.mount(root)
    await nextTick()

    expect(root.querySelector('[data-testid="source-monitor"]')).not.toBeNull()
    expect(root.querySelector('.monitor-mode')?.textContent).toContain(
      '素材预览 · clip.mp4',
    )
    const exit = root.querySelector<HTMLButtonElement>(
      '[data-testid="exit-source-preview"]',
    )!
    expect(exit).not.toBeNull()
    exit.click()
    await nextTick()
    expect(closeSourcePreview).toHaveBeenCalledOnce()
    expect(root.querySelector('[data-testid="source-monitor"]')).toBeNull()
  })

  it('hides duplicate monitor heading in cinemaHosted mode and tucks quality + aspect ratio into overflow menu', async () => {
    const { defineComponent, h } = await import('vue')
    const Wrapper = defineComponent({
      setup: () => () => h(EditorPreview, { cinemaHosted: true }),
    })
    app = createApp(Wrapper)
    app.mount(root)
    await nextTick()

    expect(root.querySelector('.monitor-heading')).toBeNull()
    expect(
      root.querySelector('[data-testid="preview-fullscreen-toggle"]'),
    ).toBeNull()
    const moreBtn = root.querySelector<HTMLButtonElement>(
      '[data-testid="cinema-options-trigger"]',
    )!
    expect(moreBtn).not.toBeNull()
    moreBtn.click()
    await nextTick()

    expect(
      document.body.querySelector('[data-quality-option="1080"]'),
    ).not.toBeNull()
    const opt169 = document.body.querySelector<HTMLButtonElement>(
      '[data-ratio-option="16:9"]',
    )!
    expect(opt169).not.toBeNull()
    opt169.click()
    await nextTick()
    expect(mock.mutate).toHaveBeenCalledWith({
      type: 'updateCanvas',
      aspectRatio: '16:9',
    })
  })
})
