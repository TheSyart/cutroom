// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import type { VideoProjectResult } from '@emperor/core/editing'
import EditorTimeline from './EditorTimeline.vue'
import { createEditingWorkspace, type EditingWorkspace } from './editingStore'
import * as http from '../../api/http'

let workspace: EditingWorkspace
vi.mock('./editingStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./editingStore')>()),
  useEditingWorkspace: () => workspace,
}))
vi.mock('./MotionImage.vue', () => ({ default: { render: () => null } }))
vi.mock('./SubtitleGenerateDialog.vue', () => ({
  default: { render: () => null },
}))
let app: App<Element> | undefined
afterEach(() => {
  app?.unmount()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const source: VideoProjectResult = {
  sessionId: 's',
  projectPath: '/tmp/edit',
  canRedo: false,
  canUndo: true,
  project: {
    schemaVersion: 2,
    projectId: 'p',
    name: '请求',
    revision: 1,
    createdAt: '2026-11-20T02:00:00Z',
    updatedAt: '2026-11-20T02:00:00Z',
    assets: [],
    clips: [],
    subtitles: [],
    tracks: [],
    canvas: { fit: 'contain', background: '#000000' },
    motionScenes: [
      {
        id: 'flow',
        name: '调用',
        mode: 'overlay',
        startFrame: 0,
        sourceInFrame: 0,
        durationFrames: 240,
        version: 3,
        story: '',
        objects: [
          {
            id: 'arrow',
            name: '返回箭头',
            draw: '',
            html: '',
            bounds: { x: 0, y: 0, width: 20, height: 30 },
            markers: [{ frame: 46, label: '收到返回' }],
          },
        ],
      },
    ],
  },
}
async function mountTimeline(input = structuredClone(source), loading = false) {
  const calls = vi.fn(async () => input)
  workspace = createEditingWorkspace({
    core: calls as never,
    confirm: vi.fn(),
    selectDirectory: vi.fn(),
    selectMediaFiles: vi.fn(),
  })
  await workspace.openProject({ sessionId: 's' })
  workspace.state.loading = loading
  const root = document.createElement('div')
  document.body.append(root)
  const reference = vi.fn()
  app = createApp(EditorTimeline, { onAddReference: reference })
  app.mount(root)
  await nextTick()
  return { root, reference, calls }
}

it('adds the camera lane with the first shot and collapses it after the last shot disappears', async () => {
  const input = structuredClone(source)
  input.project.motionScenes = []
  const { root } = await mountTimeline(input)
  const rails = () => root.querySelector('.rail-rows')?.textContent
  expect(rails()).toBe('动效画面字幕')
  expect(root.querySelectorAll('.track-rows > *')).toHaveLength(3)
  const project = workspace.state.project!
  const framing = { zoom: 1, focusX: 0.5, focusY: 0.5, tiltX: 0, tiltY: 0, rotation: 0 }
  project.cameraClips = [{
    id: 'pan', target: { kind: 'main' }, start: 0, end: 1, enter: 0.2, exit: 0.2,
    from: framing, to: { ...framing, zoom: 1.4 }, easing: 'linear',
  }]
  await nextTick()
  expect(rails()).toBe('动效镜头画面字幕')
  expect(root.querySelectorAll('.track-rows > *')).toHaveLength(4)
  project.cameraClips = []
  await nextTick()
  expect(rails()).toBe('动效画面字幕')
  expect(root.querySelectorAll('.track-rows > *')).toHaveLength(3)
})

it('marks only offline linked clips and preserves their segment position after relinking', async () => {
  const input = structuredClone(source)
  input.project.tracks = [{ id: 'main', kind: 'video', index: 0, name: '画面' }]
  input.project.assets = [{
    id: 'linked', kind: 'video', displayName: '外置原片', path: 'assets/clip.mp4',
    duration: 10, width: 1920, height: 1080,
    linkedSource: { path: '/Volumes/Media/clip.mp4', sha256: 'a'.repeat(64) },
  }]
  input.project.clips = [{
    id: 'offline-clip', assetId: 'linked', trackId: 'main',
    timelineStart: 1, sourceIn: 2, sourceOut: 5, speed: 1, volume: 1,
    muted: false, transform: { x: 0, y: 0, scale: 1 },
  }]
  input.missingAssetIds = ['linked']
  const { root } = await mountTimeline(input)
  const selector = '[data-clip-id="offline-clip"]'
  const clip = root.querySelector<HTMLElement>(selector)!
  const { left, width } = clip.style
  expect(clip.hasAttribute('data-offline-source')).toBe(true)
  expect(clip.textContent).toContain('原片离线')
  const openOfflineRelink = vi.spyOn(workspace, 'openOfflineRelink')
  clip.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
  expect(openOfflineRelink).toHaveBeenCalledWith('linked')
  workspace.state.missingAssetIds = []
  await nextTick()
  expect(root.querySelector(selector)).toBe(clip)
  expect(clip.hasAttribute('data-offline-source')).toBe(false)
  expect({ left: clip.style.left, width: clip.style.width }).toEqual({ left, width })
})

it('loads original audio into its picture segment when a cold project finishes opening', async () => {
  const input = structuredClone(source)
  input.project.tracks = [{ id: 'main', kind: 'video', index: 0, name: '画面' }]
  input.project.assets = [
    {
      id: 'recording',
      kind: 'video',
      displayName: '录屏',
      path: 'assets/screen.mp4',
      duration: 5,
      width: 1920,
      height: 1080,
    },
  ]
  input.project.clips = [
    {
      id: 'clip',
      assetId: 'recording',
      trackId: 'main',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 5,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { x: 0, y: 0, scale: 1 },
    },
  ]
  const ipc = vi.spyOn(http, 'core').mockResolvedValue([0.2, 0.9, 0.6])
  const { root } = await mountTimeline(input, true)
  expect(root.querySelector('.clip-wave')).toBeNull()
  workspace.state.loading = false
  await vi.waitFor(() =>
    expect(root.querySelector('.timeline-clip .clip-wave i')).not.toBeNull(),
  )
  expect(ipc).toHaveBeenCalledWith('videoProject.waveform', {
    sessionId: 's',
    assetId: 'recording',
  })
  expect(root.querySelector('[data-head-kind="audio"]')).toBeNull()
  expect(root.querySelector('[data-head-kind="video"]')?.textContent?.trim()).toBe('画面')
})

it('selects and cites a whole animated scene without creating object rows or editing controls', async () => {
  const input = structuredClone(source)
  const scene = input.project.motionScenes![0]!
  scene.objects = Array.from({ length: 183 }, (_, i) => ({
    ...scene.objects[0]!,
    id: 'obj-' + i,
  }))
  const { root, reference, calls } = await mountTimeline(input)
  const lane = root.querySelector<HTMLElement>('[data-testid="motion-lane"]')!
  const before = lane.style.height
  const segment = lane.querySelector<HTMLButtonElement>(
    '[data-motion-scene="flow"]',
  )!
  segment.click()
  segment.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
  await nextTick()
  expect(lane.style.height).toBe(before)
  expect(lane.querySelectorAll('button')).toHaveLength(1)
  expect(
    root.querySelector(
      '[data-motion-object], [data-motion-marker], [data-motion-expand]',
    ),
  ).toBeNull()
  expect(workspace.state.selectedMotionSceneId).toBe('flow')
  segment.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 10,
    }),
  )
  await nextTick()
  document
    .querySelector<HTMLButtonElement>('[data-testid="timeline-add-reference"]')!
    .click()
  expect(reference).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'timeline',
      timeline: expect.objectContaining({
        target: { kind: 'motion', id: 'flow' },
        start: 0,
        end: 8,
        sceneVersion: 3,
      }),
    }),
  )
  expect(calls).toHaveBeenCalledTimes(1)
})

it('places box effects and legacy zooms in their respective lanes and gives the Agent a stable camera reference', async () => {
  const input = structuredClone(source)
  const box = {
    kind: 'box' as const,
    id: 'highlight',
    start: 1,
    end: 2,
    x: 0.2,
    y: 0.2,
    width: 0.4,
    height: 0.4,
    color: '#ffaa77',
  }
  input.project.annotations = [box, { ...box, id: 'closeup', kind: 'zoom' }]
  const { root, reference } = await mountTimeline(input)
  expect(
    root.querySelector(
      '[data-testid="motion-lane"] [data-annotation-id="highlight"]',
    ),
  ).not.toBeNull()
  const camera = root.querySelector<HTMLButtonElement>(
    '[data-testid="camera-lane"] [data-camera-id="closeup"]',
  )!
  camera.click()
  await nextTick()
  expect(workspace.state.selectedEffect).toEqual({
    kind: 'camera',
    id: 'closeup',
  })
  expect(workspace.state.playhead).toBe(1)
  expect(workspace.state.selectedMotionSceneId).toBeNull()
  camera.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 10,
    }),
  )
  await nextTick()
  document
    .querySelector<HTMLButtonElement>('[data-testid="timeline-add-reference"]')!
    .click()
  const chip = reference.mock.calls[0]![0]
  expect(chip.timeline.target).toEqual({ kind: 'camera', id: 'closeup' })
  expect(chip.timeline).toMatchObject({ start: 1, end: 2 })
  workspace.selectCanvas()
  workspace.revealTimelineReference(chip.timeline)
  expect(workspace.state.selectedEffect?.id).toBe('closeup')
})

it('keeps track heads outside the scrolling pane and previews and submits native media drops at the same coordinate', async () => {
  const input = structuredClone(source)
  input.project.motionScenes = []
  input.project.tracks = [
    { id: 'main', kind: 'video', index: 0, name: '主画面' },
  ]
  input.project.assets = [
    {
      id: 'image',
      path: 'assets/p.png',
      displayName: '插图',
      kind: 'image',
      duration: null,
      width: 40,
      height: 40,
    },
  ]
  input.project.clips = [
    {
      id: 'base',
      trackId: 'main',
      assetId: 'image',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 5,
      speed: 1,
      muted: false,
      volume: 1,
      transform: { x: 0, y: 0, scale: 1 },
    },
  ]
  const { root, calls } = await mountTimeline(input)
  const pane = root.querySelector<HTMLElement>('.timeline-scroll')!
  expect(pane.querySelector('.track-label')).toBeNull()
  const rail = root.querySelector('.track-rail')!
  expect(rail.querySelector('.ruler-tick,.playhead,.lane')).toBeNull()
  const ruler = root.querySelector<HTMLElement>('.timeline-ruler')!
  vi.spyOn(ruler, 'getBoundingClientRect').mockReturnValue({
    left: -50,
  } as DOMRect)
  const lane = pane.querySelector<HTMLElement>(
    '.lane[data-timeline-track="main"]',
  )!
  workspace.state.draggedAssetId = 'image'
  function drag(type: string, target: Element) {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: 150,
      clientY: 100,
    })
    Object.defineProperty(event, 'dataTransfer', {
      value: {
        types: ['text/x-video-asset'],
        getData: () => (type === 'drop' ? 'image' : ''),
        dropEffect: 'copy',
      },
    })
    target.dispatchEvent(event)
  }
  drag('dragover', lane)
  await nextTick()
  const ghost = pane.querySelector<HTMLElement>(
    '[data-testid="timeline-drop-ghost"]',
  )!
  expect(ghost.style.left).toBe('200px')
  expect(
    ghost.closest('[data-timeline-track]')?.getAttribute('data-timeline-track'),
  ).not.toBe('main')
  expect(rail.textContent).toContain('新建画面轨')
  drag('drop', ghost.parentElement!)
  await vi.waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      'videoProject.mutate',
      expect.objectContaining({
        command: {
          type: 'addClip',
          placement: 'available',
          assetId: 'image',
          timelineStart: 2.5,
          trackId: 'main',
        },
      }),
    ),
  )
  expect(pane.querySelector('[data-testid="timeline-drop-ghost"]')).toBeNull()
})
