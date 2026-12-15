// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { motionAssetHash } from './motion-paint-input'
import {
  captionLayout,
  resolveCaptionStyle,
  type MotionScene,
} from '@emperor/core/editing'
import {
  closeMotionPainters,
  exportMotionFrame,
  inspectMotionScene,
  previewMotionFrame,
  validateMotionFrame,
} from './motion-painter'

const capture = vi.hoisted(() => vi.fn())
const decodeBitmap = vi.hoisted(() =>
  vi.fn((_png: Buffer): Buffer => Buffer.from([0, 0, 0, 255])),
)
const execute = vi.hoisted(() =>
  vi.fn<(script: string, windowId?: number) => unknown>(() => ({ issues: [] })),
)
let nextWindowId = 0
let activeCaptureWindowId = 0
vi.mock('./motion-segment-cache', () => ({
  MotionSegmentCache: class {
    constructor() {
      throw new Error('Authoring frames must stay in RAM')
    }
  },
}))
vi.mock('electron', () => ({
  session: {
    fromPartition: () => ({
      setPermissionRequestHandler() {},
      setPermissionCheckHandler() {},
      setDevicePermissionHandler() {},
      on() {},
      webRequest: { onBeforeRequest() {} },
    }),
  },
  BrowserWindow: class {
    private readonly windowId = ++nextWindowId
    isDestroyed() {
      return false
    }
    destroy() {}
    setContentSize() {}
    webContents = {
      debugger: {
        attach() {},
        sendCommand: async (command: string, options?: { format: string }) => {
          if (command === 'Page.captureScreenshot') {
            activeCaptureWindowId = this.windowId
            capture(options?.format)
            return {
              data: Buffer.from('bitmap-' + capture.mock.calls.length).toString(
                'base64',
              ),
            }
          }
        },
      },
      setAudioMuted() {},
      setWindowOpenHandler() {},
      on() {},
      async loadURL() {},
      executeJavaScript: (script: string) => execute(script, this.windowId),
    }
  },
  nativeImage: {
    createFromBuffer: (png: Buffer) => ({
      toBitmap: () => decodeBitmap(png),
      resize: () => ({ toBitmap: () => decodeBitmap(png) }),
    }),
  },
}))

const scene: MotionScene = {
  id: 'test',
  name: 'test',
  story: '',
  mode: 'stage',
  version: 1,
  startFrame: 30,
  sourceInFrame: 5,
  durationFrames: 60,
  objects: [
    {
      id: 'line',
      name: 'line',
      html: '<span></span>',
      draw: 'root.style.opacity=String(t);',
      bounds: { x: 0, y: 0, width: 48, height: 24 },
      markers: [{ frame: 12, label: 'line' }],
    },
  ],
}
const context = {
  validatedWorkId: 'work-one',
  canvas: { width: 1920, height: 1080 },
  assets: { image: 'data:image/png;base64,AAAA' },
}
afterEach(() => {
  closeMotionPainters()
  capture.mockClear()
  execute.mockClear()
})

it('checks every requested source frame before entering any paint surface', async () => {
  const retimed = {
    ...scene,
    mode: 'fullscreen' as const,
    startFrame: 90,
    sourceInFrame: 8,
    durationFrames: 3,
    playback: { phase: 0.5, rate: 2.25 },
  }
  const renderers = [
    (candidate: MotionScene, frame: number) =>
      previewMotionFrame(candidate, frame, 640),
    validateMotionFrame,
    exportMotionFrame,
    (candidate: MotionScene, frame: number) =>
      inspectMotionScene(candidate, {
        canvas: context.canvas,
        frames: [8, frame],
        probes: [],
      }),
  ]
  for (const render of renderers) {
    for (const frame of [7, 14, 8.5, NaN, Infinity]) {
      await expect(async () => render(retimed, frame)).rejects.toMatchObject({
        code: 'motion_frame_invalid',
      })
    }
    await expect(async () =>
      render({ ...retimed, objects: [] }, 8),
    ).rejects.toMatchObject({
      code: 'motion_scene_invalid',
    })
  }
  const resolveAssets = vi.fn()
  await expect(
    previewMotionFrame(
      {
        ...retimed,
        assets: [{ key: 'still', assetId: 'still' }],
      },
      14,
      640,
      false,
      {},
      resolveAssets,
    ),
  ).rejects.toMatchObject({ code: 'motion_frame_invalid' })
  expect(resolveAssets).not.toHaveBeenCalled()
  expect(execute).not.toHaveBeenCalled()
  expect(capture).not.toHaveBeenCalled()
  for (const frame of [8, 13])
    await expect(exportMotionFrame(retimed, frame)).resolves.toBeInstanceOf(
      Buffer,
    )
})

it('resolves easing in the drawing document for segments, staggers and counters', async () => {
  document.body.innerHTML =
    '<svg id="scene-defs-host"></svg><div id="stage"></div>'
  const stage = document.getElementById('stage')!
  stage.getAnimations = () => []
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve() },
  })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const aliases = {
    none: 'linear',
    linear: 'linear',
    expoOut: 'expoOut',
    'expo.out': 'expoOut',
    power3Out: 'power3Out',
    'power3.out': 'power3Out',
    power3In: 'power3In',
    'power3.in': 'power3In',
    power2InOut: 'power2InOut',
    'power2.inOut': 'power2InOut',
    backOut: 'backOut',
    'back.out': 'backOut',
    'unknown-curve': 'linear',
  }
  const draw = `
    const sample = (easeFn) => {
      const segment = cm.segment(0.25, 0, 1, easeFn)
      const stagger = cm.stagger(0.5, 1, 0, 0.25, 1, easeFn)
      cm.counter(root, 0, 10000, 0.25, 0, 1, String, easeFn)
      return [segment, stagger, Number(root.textContent)]
    }
    const pairs = Object.entries(${JSON.stringify(aliases)}).map(([alias, name]) =>
      [sample(alias), sample(cm.ease[name])])
    root.dataset.samples = JSON.stringify(pairs)
    root.dataset.defaults = JSON.stringify(sample(undefined))
  `
  try {
    await execute.withImplementation(
      (script) => window.eval(script),
      async () => {
        await previewMotionFrame(
          { ...scene, objects: [{ ...scene.objects[0]!, draw }] },
          8,
          640,
          false,
          context,
        )
      },
    )
    const root = document.getElementById('line')!
    const pairs: [number[], number[]][] = JSON.parse(root.dataset.samples!)
    expect(pairs).toHaveLength(Object.keys(aliases).length)
    for (const [alias, fn] of pairs) expect(alias).toEqual(fn)
    const expoAtQuarter = 1 - 2 ** -2.5
    expect(JSON.parse(root.dataset.defaults!)).toEqual([
      expoAtQuarter,
      expoAtQuarter,
      1250,
    ])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('unknown-curve'))
    expect(warn).toHaveBeenCalledTimes(1)
  } finally {
    warn.mockRestore()
  }
})

it('reuses the audited 640px PNG at a different preview width only for the exact work, scene, pixel inputs, layer and frame', async () => {
  await validateMotionFrame(scene, 8, undefined, context)
  const hit = await previewMotionFrame(scene, 8, 1024, false, context)
  expect(capture.mock.calls).toEqual([['png']])
  expect(hit.mime).toBe('image/png')
  expect(hit.bytes.toString()).toBe('bitmap-1')
  const miss = async (...args: Parameters<typeof previewMotionFrame>) =>
    expect((await previewMotionFrame(...args)).bytes.toString()).not.toBe(
      'bitmap-1',
    )
  await miss(scene, 9, 1024, false, context)
  await miss(scene, 10, 1024, false, { ...context, cacheScope: 'revision' })
  await miss(scene, 8, 1024, false, { ...context, layerFilter: 'under-pip' })
  await miss(scene, 8, 1024, false, { ...context, layerFilter: 'over-pip' })
  await miss(scene, 8, 1024, false, {
    ...context,
    assets: { image: 'changed' },
  })
  await miss(scene, 8, 1024, false, {
    ...context,
    canvas: { width: 1080, height: 1920 },
  })
  await miss({ ...scene, background: '#CC3300' }, 8, 1024, false, context)
  await miss({ ...scene, version: 2 }, 8, 1024, false, context)
  await miss(scene, 8, 1024, false, {
    ...context,
    validatedWorkId: 'other-work',
  })
  await miss(scene, 8, 1024, false, { ...context, validatedWorkId: undefined })
})

it('bounds validated versions and forgets all their PNGs when the painters close', async () => {
  for (let i = 5; i < 15; i++)
    await validateMotionFrame(scene, i, undefined, context)
  expect((await previewMotionFrame(scene, 5, 960, false, context)).mime).toBe(
    'image/jpeg',
  )
  expect((await previewMotionFrame(scene, 9, 960, false, context)).mime).toBe(
    'image/png',
  )
  closeMotionPainters()
  expect((await previewMotionFrame(scene, 9, 960, false, context)).mime).toBe(
    'image/jpeg',
  )
})

it('composites active captions only for inspected frames and retains the unsubtitled motion pixels for static checks', async () => {
  const style = resolveCaptionStyle()
  const caption = {
    cueId: 'cue-id',
    style,
    layout: captionLayout('工程字幕', style, context.canvas),
  }
  const options = {
    canvas: context.canvas,
    frames: [8, 9],
    probes: [], // Isolate the caption-compositing capture count in this test.
    captions: [null, caption],
  }
  await execute.withImplementation(
    (script) => {
      if (script.startsWith('window.auditCutroomFrame'))
        return { issues: [], minRenderedFontPx: null }
      if (script.includes('const items ='))
        return { sheet: Buffer.from('sheet').toString('base64'), mobile: null }
      return undefined
    },
    async () => {
      const inspected = await inspectMotionScene(scene, options)
      const calls = () =>
        execute.mock.calls
          .map(([src]) => src)
          .filter((src) => src.startsWith('window.overlayCutroomCaption'))
      expect(calls()).toHaveLength(1)
      expect(calls()[0]).toContain('工程字幕')
      expect(capture.mock.calls).toHaveLength(3)
      expect(inspected.staticDetected).toBe(true)
      await inspectMotionScene({ ...scene, hideProjectCaptions: true }, options)
      await exportMotionFrame(scene, 9, undefined, { canvas: context.canvas })
      expect(calls()).toHaveLength(1)
      expect(capture.mock.calls).toHaveLength(6)
    },
  )
})

it.each(['stable', 'moving', 'missing'] as const)(
  'samples subject actions and checks the first, middle and last reading frame (%s)',
  async (reading) => {
    const windowState = new Map<
      number,
      { frame: number; isolated: boolean; hideSubject: boolean }
    >()
    const stateFor = (windowId = 0) => {
      let s = windowState.get(windowId)
      if (!s) {
        s = { frame: 0, isolated: false, hideSubject: false }
        windowState.set(windowId, s)
      }
      return s
    }
    const images = new Map<string, Buffer>()
    const brief = {
      look: '墨线',
      palette: ['#faf3dd'],
      subject: 'line',
      beats: [
        { frame: 12, cue: '先看', action: '出现' },
        { frame: 33, cue: '变化', action: '描线' },
      ],
      holds: [{ startFrame: 49, endFrame: 62, reason: '看结果' }],
    }
    await capture.withImplementation(
      () => {
        const { frame, isolated, hideSubject } = stateFor(activeCaptureWindowId)
        // Simulate a moving backdrop in every full screenshot. The isolated
        // subject changes only at the second cue, after its footprint is stable.
        let value = frame * 2
        if (isolated) value = frame >= 33 ? 160 : 20
        if (isolated && reading === 'moving' && frame === 61) value = 220
        // A fully occluded subject still has isolated geometry and opaque pixels.
        // Only the full composite compared against the subject-hidden shot can tell.
        if (hideSubject && !(reading === 'missing' && frame === 55)) value = 0
        images.set(
          'bitmap-' + capture.mock.calls.length,
          Buffer.alloc(128, value),
        )
      },
      async () =>
        decodeBitmap.withImplementation(
          (png) => images.get(png.toString())!,
          async () => {
            await execute.withImplementation(
              (src, windowId) => {
                const state = stateFor(windowId)
                if (src.startsWith('window.drawCutroomFrame'))
                  state.frame = Number(src.match(/\((\d+),/)![1])
                if (src.startsWith('window.isolateCutroomSubject')) {
                  expect(src).toContain('"line"')
                  state.isolated = true
                }
                if (src.startsWith('window.hideCutroomSubject'))
                  state.hideSubject = true
                if (src.startsWith('window.restoreCutroomSubject')) {
                  state.isolated = false
                  state.hideSubject = false
                }
                if (src.startsWith('window.auditCutroomFrame'))
                  return { issues: [], minRenderedFontPx: null }
                if (src.includes('const items ='))
                  return { sheet: 'c2hlZXQ=', mobile: null }
                return undefined
              },
              async () => {
                const report = await inspectMotionScene(
                  { ...scene, designBrief: brief },
                  { canvas: context.canvas, frames: [31, 60] },
                )
                expect(report.frames).toEqual([31, 60])
                expect(
                  report.subjectChecks?.map((p) => [p.cue, p.status]),
                ).toEqual([
                  ['先看', 'review'],
                  ['变化', 'changed'],
                  ['看结果', reading === 'stable' ? 'hold' : 'review'],
                ])
                const samples = report.subjectChecks?.at(-1)?.holdSamples
                expect(samples?.map((s) => s.frame)).toEqual([49, 55, 61])
                expect(samples?.map((s) => s.visible)).toEqual([
                  true,
                  reading !== 'missing',
                  true,
                ])
                expect(samples?.map((s) => s.changed)).toEqual([
                  false,
                  false,
                  reading === 'moving',
                ])
                expect(report.issues).toHaveLength(reading === 'stable' ? 1 : 2)
                if (reading !== 'stable')
                  expect(report.issues[1]).toMatchObject({
                    code:
                      reading === 'moving'
                        ? 'hold_subject_changed'
                        : 'hold_subject_missing',
                    severity: 'warning',
                    frame: reading === 'moving' ? 61 : 55,
                    projectFrame: reading === 'moving' ? 86 : 80,
                  })
                expect(report.issues[0]).toMatchObject({
                  code: 'subject_motion_missing',
                  severity: 'warning',
                  frame: 12,
                  projectFrame: 37,
                  objectId: 'line',
                })
                expect(report.issues[0]!.message).toContain('1.23 秒')
              },
            )
          },
        ),
    )
  },
)

it('rechecks mutable image references and reuses a frozen snapshot', () => {
  const assets = { photo: 'first' }
  const first = motionAssetHash(assets)
  assets.photo = 'second'
  expect(motionAssetHash(assets)).not.toBe(first)
  expect(motionAssetHash(Object.freeze({ photo: 'first' }))).toBe(first)
})

it('draws foreground while the underlying preview is still painting', async () => {
  let unblock!: () => void
  const blocked = new Promise<void>((resolve) => {
    unblock = resolve
  })
  let firstStarted!: () => void
  const started = new Promise<void>((resolve) => {
    firstStarted = resolve
  })
  await execute.withImplementation(
    (script) => {
      if (
        script.startsWith('window.drawCutroomFrame') &&
        script.includes('"under-pip"')
      ) {
        firstStarted()
        return blocked
      }
      return undefined
    },
    async () => {
      const under = previewMotionFrame(scene, 12, 640, false, {
        layerFilter: 'under-pip',
      })
      try {
        await started
        const over = await previewMotionFrame(scene, 12, 640, false, {
          layerFilter: 'over-pip',
        })
        expect(over.mime).toBe('image/png')
      } finally {
        unblock()
        await under
      }
    },
  )
})

it('M6: inspects 6 audit frames concurrently across the 3-worker validating pool while preserving deterministic order', async () => {
  const frames = [8, 12, 16, 20, 24, 28]
  let inFlight = 0
  let maxInFlight = 0
  const seenWindows = new Set<number>()
  await execute.withImplementation(
    async (script, windowId) => {
      if (script.startsWith('window.drawCutroomFrame')) {
        if (windowId !== undefined) seenWindows.add(windowId)
        inFlight += 1
        maxInFlight = Math.max(maxInFlight, inFlight)
        await new Promise((r) => setTimeout(r, 45))
        inFlight -= 1
        return undefined
      }
      if (script.startsWith('window.auditCutroomFrame'))
        return { issues: [], minRenderedFontPx: null }
      if (script.includes('const items ='))
        return { sheet: Buffer.from('sheet').toString('base64'), mobile: null }
      return undefined
    },
    async () => {
      const t0 = Date.now()
      const report = await inspectMotionScene(scene, {
        canvas: context.canvas,
        frames,
        probes: [],
      })
      const elapsedMs = Date.now() - t0
      expect(maxInFlight).toBe(3)
      expect(seenWindows.size).toBe(3)
      // 6 frames x 45ms = 270ms serial; 3 workers finishes in ~90ms (+ overhead)
      expect(elapsedMs).toBeLessThan(190)
      expect(report.frames).toEqual(frames)
    },
  )
})

it('M7: marks beat probes with < 2 samples as insufficient instead of emitting false subject_motion_missing warnings', async () => {
  await execute.withImplementation(
    (script) => {
      if (script.startsWith('window.auditCutroomFrame'))
        return { issues: [], minRenderedFontPx: null }
      if (script.includes('const items ='))
        return { sheet: Buffer.from('sheet').toString('base64'), mobile: null }
      return undefined
    },
    async () => {
      const report = await inspectMotionScene(scene, {
        canvas: context.canvas,
        frames: [12, 30],
        probes: [
          {
            frame: 12,
            projectFrame: 37,
            cue: '单帧边界采样',
            action: '出场',
            subject: 'line',
            frames: [12],
          },
        ],
      })
      expect(report.subjectChecks).toHaveLength(1)
      expect(report.subjectChecks?.[0]?.status).toBe('insufficient')
      expect(
        report.issues.some((i) => i.code === 'subject_motion_missing'),
      ).toBe(false)
    },
  )
})

it('Batch 3C: emits valid JS with multi-aspect graded font floor and severe overflow audit rules', async () => {
  const { motionDrawProgram } = await import('./motion-draw-program')
  expect(typeof new Function('return ' + motionDrawProgram)()).toBe('function')
  expect(motionDrawProgram).toContain(
    'const shortSide = Math.min(width, height)',
  )
  expect(motionDrawProgram).toContain('minFontErrorFloor')
  expect(motionDrawProgram).toContain('severeOverflowPx')
  expect(motionDrawProgram).toContain('clippedRatio >= 0.15')
})

it('keeps adjacent high-cadence samples distinct across preview and export', async () => {
  const current = { ...scene, sampling: 'project' as const }
  const first = await previewMotionFrame(current, 5, 640)
  const next = await previewMotionFrame(current, 5.625, 640)
  expect(first.bytes).not.toEqual(next.bytes)
  expect(await previewMotionFrame(current, 5.625, 640)).toEqual(next)
  await exportMotionFrame(current, 64.5, undefined, { outputFps: 60 })
  expect(
    execute.mock.calls
      .map(([script]) => script)
      .filter((script) => script.startsWith('window.drawCutroomFrame(')),
  ).toEqual([
    expect.stringContaining('(5,'),
    expect.stringContaining('(5.625,'),
    expect.stringContaining('(64.5,'),
  ])
  for (const frame of [4.99, 65, Infinity, NaN]) {
    await expect(exportMotionFrame(current, frame)).rejects.toMatchObject({
      code: 'motion_frame_invalid',
    })
  }
})
