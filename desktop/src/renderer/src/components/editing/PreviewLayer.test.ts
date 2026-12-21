// @vitest-environment jsdom
import { createApp, h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VideoAsset, VideoClip } from '@emperor/core/editing'
import PreviewLayer from './PreviewLayer.vue'

const mock = vi.hoisted(() => ({
  invokeCore: vi.fn(),
  core: vi.fn(),
}))

vi.mock('../../api/backend', () => ({
  invokeCore: (...args: unknown[]) => mock.invokeCore(...args),
  openWorkspaceMedia: vi.fn(),
  revealWorkspaceMedia: vi.fn(),
}))
vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))

const asset: VideoAsset = {
  id: 'asset-4k',
  kind: 'video',
  path: 'assets/IMG_1044.mov',
  displayName: 'IMG_1044.MOV',
  duration: 606.86,
  width: 2160,
  height: 3840,
}

const clip: VideoClip = {
  id: 'clip-1',
  assetId: asset.id,
  trackId: 'video-0',
  sourceIn: 292,
  sourceOut: 320,
  timelineStart: 0,
  speed: 1,
  volume: 1,
  muted: false,
  transform: { x: 0, y: 0, scale: 1 },
}

let unmount: (() => void) | null = null
let container: HTMLDivElement | null = null

afterEach(() => {
  unmount?.()
  unmount = null
  container?.remove()
  container = null
  vi.useRealTimers()
  vi.clearAllMocks()
})

async function mountLayer(overrides: Record<string, unknown> = {}) {
  const errors: string[] = []
  const readies: boolean[] = []
  container = document.createElement('div')
  document.body.appendChild(container)
  const app = createApp({
    render: () =>
      h(PreviewLayer, {
        clip,
        asset,
        editKey: 'k1',
        sessionId: 'session-1',
        fit: 'contain',
        start: 0,
        end: 28,
        playhead: 0,
        playing: false,
        playbackInProgress: false,
        active: true,
        audioOnly: false,
        seekRevision: 0,
        zIndex: 1,
        onError: (msg: string) => errors.push(msg),
        onReady: (ok: boolean) => readies.push(ok),
        ...overrides,
      }),
  })
  app.mount(container)
  unmount = () => app.unmount()
  await nextTick()
  return { root: container, errors, readies }
}

describe('PreviewLayer playback reliability', () => {
  it('honours a 10ms manual seek on an active paused clip', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + 'c'.repeat(32),
      proxy: true,
    })
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + 'a'.repeat(32),
    })
    const { root } = await mountLayer({ playhead: 1.28 })
    await vi.advanceTimersByTimeAsync(10)
    const video = root.querySelector('video')!
    Object.defineProperty(video, 'readyState', { configurable: true, value: 2 })
    vi.spyOn(video, 'pause').mockImplementation(() => {})
    video.currentTime = clip.sourceIn + 1.27
    video.dispatchEvent(new Event('loadedmetadata'))
    await nextTick()
    expect(video.currentTime).toBeCloseTo(clip.sourceIn + 1.28, 5)
  })
  it('settles paused seek once readyState reaches 2 without firing a false timeout', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + 'a'.repeat(32),
      proxy: true,
    })
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + 'b'.repeat(32),
    })

    const { root, errors, readies } = await mountLayer()
    await vi.advanceTimersByTimeAsync(10)
    await nextTick()

    const video = root.querySelector('video')!
    expect(video).not.toBeNull()
    let readyState = 1
    Object.defineProperty(video, 'readyState', {
      configurable: true,
      get: () => readyState,
    })
    Object.defineProperty(video, 'seeking', {
      configurable: true,
      get: () => false,
    })
    vi.spyOn(video, 'pause').mockImplementation(() => {})

    // Chromium fires loadedmetadata then seeked while readyState is still 1,
    // then paints the current frame (readyState === 2) without firing canplay.
    video.dispatchEvent(new Event('loadedmetadata'))
    video.dispatchEvent(new Event('seeked'))
    readyState = 2
    await vi.advanceTimersByTimeAsync(200)
    await nextTick()

    expect(readies.at(-1)).toBe(true)

    // Waiting well past the 15s timeout must never emit a false timeout error.
    await vi.advanceTimersByTimeAsync(20_000)
    expect(errors).toEqual([])
  })

  it('never arms the first-frame timeout on inactive standby slots', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + 'c'.repeat(32),
      proxy: true,
    })
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + 'd'.repeat(32),
    })

    const { errors } = await mountLayer({ active: false })
    await vi.advanceTimersByTimeAsync(25_000)
    expect(errors).toEqual([])
  })

  it('waits briefly for disk-cached proxy on heavy 4K MOV before falling back to raw path', async () => {
    vi.useFakeTimers()
    let resolveProxy!: (v: { path: string; proxy: boolean }) => void
    mock.invokeCore.mockReturnValue(
      new Promise((resolve) => {
        resolveProxy = resolve
      }),
    )
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + 'e'.repeat(32),
    })

    const { root } = await mountLayer({
      asset: { ...asset, id: 'asset-4k-cold', path: 'assets/COLD_4K.MOV' },
    })
    // Before proxy resolves (within 250ms), raw 4K MOV must not be requested via files.mediaUrl
    expect(mock.core).not.toHaveBeenCalled()
    expect(root.querySelector('video')).toBeNull()

    resolveProxy({ path: 'cutroom-preview:' + 'f'.repeat(32), proxy: true })
    await vi.advanceTimersByTimeAsync(20)
    await nextTick()

    expect(mock.core).toHaveBeenCalledTimes(1)
    expect(mock.core).toHaveBeenCalledWith(
      'videoProject.cacheMediaUrl',
      expect.objectContaining({ handle: 'f'.repeat(32) }),
    )
  })

  it('keeps an already playing original when a heavy proxy resolves after fallback', async () => {
    vi.useFakeTimers()
    let resolveProxy!: (v: { path: string; proxy: boolean }) => void
    mock.invokeCore.mockReturnValue(
      new Promise((resolve) => {
        resolveProxy = resolve
      }),
    )
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + 'a'.repeat(32),
    })
    const { root } = await mountLayer({
      asset: { ...asset, id: 'late-4k' },
      playing: true,
      playbackInProgress: true,
    })
    await vi.advanceTimersByTimeAsync(260)
    const video = root.querySelector('video')!
    Object.defineProperty(video, 'readyState', {
      configurable: true,
      get: () => 4,
    })
    video.dispatchEvent(new Event('loadedmetadata'))
    video.dispatchEvent(new Event('canplay'))
    await nextTick()
    resolveProxy({ path: 'cutroom-preview:' + '5'.repeat(32), proxy: true })
    await vi.advanceTimersByTimeAsync(10)
    expect(
      mock.core.mock.calls.some(([op]) => op === 'videoProject.cacheMediaUrl'),
    ).toBe(false)
  })

  it('ignores benign stalled events while paused so playback readiness does not flap', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + '1'.repeat(32),
      proxy: true,
    })
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + '2'.repeat(32),
    })

    const { root, readies } = await mountLayer({
      asset: { ...asset, id: 'asset-stalled', path: 'assets/STALLED.MOV' },
      playing: false,
    })
    await vi.advanceTimersByTimeAsync(20)
    await nextTick()
    const video = root.querySelector('video')!
    Object.defineProperty(video, 'readyState', {
      configurable: true,
      get: () => 2,
    })
    Object.defineProperty(video, 'seeking', {
      configurable: true,
      get: () => false,
    })
    vi.spyOn(video, 'pause').mockImplementation(() => {})
    video.dispatchEvent(new Event('loadedmetadata'))
    video.dispatchEvent(new Event('seeked'))
    await nextTick()
    expect(readies.at(-1)).toBe(true)

    const countBefore = readies.length
    video.dispatchEvent(new Event('stalled'))
    await nextTick()
    expect(readies.slice(countBefore)).not.toContain(false)
  })

  it('recovers automatically after a mid-playback waiting stall even when Chromium stops at readyState 2', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + '3'.repeat(32),
      proxy: true,
    })
    mock.core.mockResolvedValue({
      url: 'app://workspace-media/' + '4'.repeat(32),
    })

    const { root, errors, readies } = await mountLayer({
      asset: { ...asset, id: 'asset-waiting', path: 'assets/WAIT.MOV' },
      playing: true,
      playbackInProgress: true,
    })
    await vi.advanceTimersByTimeAsync(20)
    await nextTick()
    const video = root.querySelector('video')!
    let readyState = 4
    Object.defineProperty(video, 'readyState', {
      configurable: true,
      get: () => readyState,
    })
    Object.defineProperty(video, 'seeking', {
      configurable: true,
      get: () => false,
    })
    vi.spyOn(video, 'pause').mockImplementation(() => {})
    vi.spyOn(video, 'play').mockResolvedValue(undefined)

    video.dispatchEvent(new Event('loadedmetadata'))
    video.dispatchEvent(new Event('seeked'))
    await nextTick()
    expect(readies.at(-1)).toBe(true)

    // Mid-playback stall drops readyState < 2, then Chromium decodes only the
    // current frame (readyState === 2) without emitting canplay.
    readyState = 1
    video.dispatchEvent(new Event('waiting'))
    await nextTick()
    expect(readies.at(-1)).toBe(false)

    readyState = 2
    await vi.advanceTimersByTimeAsync(200)
    await nextTick()
    expect(readies.at(-1)).toBe(true)
    expect(errors).toEqual([])
  })

  it('refreshes an expired media grant via HEAD 404 probe before the 15s load timeout', async () => {
    vi.useFakeTimers()
    mock.invokeCore.mockResolvedValue({
      path: 'cutroom-preview:' + '5'.repeat(32),
      proxy: true,
    })
    const staleUrl = 'app://workspace-media/' + '6'.repeat(32)
    const freshUrl = 'app://workspace-media/' + '7'.repeat(32)
    mock.core
      .mockResolvedValueOnce({ url: staleUrl })
      .mockResolvedValueOnce({ url: freshUrl })

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 404 }))
    try {
      const { root, errors } = await mountLayer({
        asset: { ...asset, id: 'asset-expired', path: 'assets/EXPIRED.MOV' },
        playing: true,
        playbackInProgress: true,
      })
      await vi.advanceTimersByTimeAsync(20)
      await nextTick()

      const video = root.querySelector('video')!
      Object.defineProperty(video, 'readyState', {
        configurable: true,
        get: () => 1,
      })
      Object.defineProperty(video, 'seeking', {
        configurable: true,
        get: () => true,
      })
      vi.spyOn(video, 'pause').mockImplementation(() => {})
      video.dispatchEvent(new Event('loadedmetadata'))
      await vi.advanceTimersByTimeAsync(1_500)
      await nextTick()

      expect(fetchSpy).toHaveBeenCalledWith(staleUrl, { method: 'HEAD' })
      expect(root.querySelector('video')?.getAttribute('src')).toBe(freshUrl)
      expect(errors).toEqual([])
    } finally {
      fetchSpy.mockRestore()
    }
  })
})
