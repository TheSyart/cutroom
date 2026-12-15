import { describe, expect, it, vi } from 'vitest'
import { motionDrawProgram } from './motion-draw-program'

describe('motionDrawProgram cm.webgl bridge', () => {
  it('caches a single WebGLRenderer per object slot across cloned frames, blits to 2D canvas, projects 3D points, and disposes cleanly', async () => {
    const drawImage = vi.fn()
    const clearRect = vi.fn()
    const render = vi.fn()
    const disposeRenderer = vi.fn()
    const forceContextLoss = vi.fn()
    const disposeGeometry = vi.fn()
    const disposeMaterial = vi.fn()
    const disposeTexture = vi.fn()
    const customDispose = vi.fn()
    const updateCalls: Array<{ t: number; frame: number }> = []
    let setupCount = 0

    const createdRenderers: Array<{
      domElement: { addEventListener: ReturnType<typeof vi.fn> }
    }> = []

    class FakeVector3 {
      constructor(
        public x: number,
        public y: number,
        public z: number,
      ) {}
      project() {
        // Maps world (0, 0, 0) to NDC (0, 0, 0) -> logical center (960, 540)
        return { x: this.x * 0.5, y: this.y * 0.5, z: this.z }
      }
    }

    class FakeWebGLRenderer {
      domElement = { addEventListener: vi.fn() }
      setSize = vi.fn()
      setClearColor = vi.fn()
      getContext = () => ({ isContextLost: () => false })
      render = render
      dispose = disposeRenderer
      forceContextLoss = forceContextLoss
      constructor() {
        createdRenderers.push(this)
      }
    }

    const cleanups: Array<() => void> = []
    const makeCanvas = () => {
      const attrs = new Map<string, string>([
        ['width', '1920'],
        ['height', '1080'],
      ])
      return {
        tagName: 'CANVAS',
        id: 'gl-main',
        width: 1920,
        height: 1080,
        clientWidth: 1920,
        clientHeight: 1080,
        style: {},
        getAttribute: (k: string) => attrs.get(k) ?? null,
        getContext: (kind: string) =>
          kind === '2d' ? { clearRect, drawImage, globalAlpha: 1 } : null,
      }
    }

    const stageChildren: Array<Record<string, unknown>> = []
    const makeRoot = () => {
      const canvas = makeCanvas()
      const root: Record<string, unknown> = {
        id: '',
        dataset: {},
        style: {},
        innerHTML: '',
        querySelector: (sel: string) => (sel === '#gl-main' ? canvas : null),
        querySelectorAll: () => [],
        cloneNode: () => makeRoot(),
      }
      return root
    }

    const stage = {
      style: {},
      children: stageChildren,
      replaceChildren: () => {
        stageChildren.length = 0
      },
      append: (node: Record<string, unknown>) => {
        stageChildren.push(node)
      },
      getAnimations: () => [],
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ width: 960, height: 540 }),
    }

    const fakeWindow: Record<string, unknown> = {
      THREE: {
        WebGLRenderer: FakeWebGLRenderer,
        Vector3: FakeVector3,
      },
      registerCutroom3dCleanup: (fn: () => void) => {
        cleanups.push(fn)
      },
    }
    const fakeDocument = {
      documentElement: { style: {} },
      body: { style: {}, append: vi.fn() },
      head: { append: vi.fn() },
      fonts: { ready: Promise.resolve() },
      getElementById: (id: string) =>
        id === 'scene-defs-host' ? { innerHTML: '' } : null,
      querySelector: (sel: string) => (sel === '#stage' ? stage : null),
      createElement: () => makeRoot(),
    }
    const fakeGsap = {
      globalTimeline: { clear: vi.fn(), totalTime: vi.fn() },
      ticker: { sleep: vi.fn() },
    }

    const projectedResults: Array<{
      x: number
      y: number
      z: number
      visible: boolean
    }> = []

    ;(fakeWindow as Record<string, unknown>).__onSetup = () => {
      setupCount += 1
    }
    ;(fakeWindow as Record<string, unknown>).__onUpdate = (
      t: number,
      frame: number,
    ) => {
      updateCalls.push({ t, frame })
    }
    ;(fakeWindow as Record<string, unknown>).__onProject = (p: {
      x: number
      y: number
      z: number
      visible: boolean
    }) => {
      projectedResults.push(p)
    }
    ;(fakeWindow as Record<string, unknown>).__disposeHooks = {
      disposeGeometry,
      disposeMaterial,
      disposeTexture,
      customDispose,
    }

    const prevWindow = (globalThis as Record<string, unknown>).window
    ;(globalThis as Record<string, unknown>).window = fakeWindow
    try {
      const runner = new Function(
        'window',
        'document',
        'gsap',
        `return (${motionDrawProgram})`,
      )(fakeWindow, fakeDocument, fakeGsap)

      runner(
        [
          {
            id: 'world-3d',
            name: '3D Gallery',
            html: '<canvas id="gl-main" width="1920" height="1080"></canvas>',
            bounds: { x: 0, y: 0, width: 1920, height: 1080 },
            draw: `
              const view = cm.webgl('#gl-main', (THREE, ctx) => {
                window.__onSetup()
                const mesh = {
                  geometry: { dispose: window.__disposeHooks.disposeGeometry },
                  material: {
                    map: { dispose: window.__disposeHooks.disposeTexture },
                    dispose: window.__disposeHooks.disposeMaterial,
                  },
                }
                return {
                  scene: { children:[{isLight:true},{name:'pool',children:[{name:'steps'}]},{children:[{name:'lifeguard'}]},{geometry:{}}], traverse: (cb) => cb(mesh) },
                  camera: { isCamera: true },
                  update: (t, frame) => window.__onUpdate(t, frame),
                  dispose: () => window.__disposeHooks.customDispose(),
                }
              })
              window.__onProject(view.project(0, 0, 0))
            `,
            markers: [{ frame: 0, label: 'start' }],
          },
        ],
        {
          width: 1920,
          height: 1080,
          pixelWidth: 960,
          pixelHeight: 540,
          authoredWidth: 1920,
          authoredHeight: 1080,
          duration: 4,
          sourceInFrame: 0,
          mode: 'stage',
          background: '#f4f1ea',
          zones: {},
          assets: {},
        },
      )

      const drawFrame = fakeWindow.drawCutroomFrame as (
        frame: number,
      ) => Promise<number>
      await drawFrame(0)
      await drawFrame(0.625)
      await drawFrame(30)
      const collect = fakeWindow.drawCutroomFrame as (
        ...args: unknown[]
      ) => Promise<string[]>
      expect(await collect(60, 'all', undefined, null, null, true)).toEqual([
        'pool',
        'lifeguard',
        '',
      ])

      const root = stageChildren[0] as {
        querySelector: (key: string) => unknown
      }
      expect(root.querySelector('#gl-main')).toMatchObject({
        width: 960,
        height: 540,
        style: { width: '1920px', height: '1080px' },
      })
      expect(setupCount).toBe(1)
      expect(createdRenderers).toHaveLength(1)
      expect(updateCalls).toEqual([
        { t: 0, frame: 0 },
        { t: 1 / 48, frame: 0.625 },
        { t: 1, frame: 30 },
        { t: 2, frame: 60 },
      ])
      expect(render).toHaveBeenCalledTimes(4)
      expect(drawImage).toHaveBeenCalledTimes(4)
      expect(projectedResults[0]).toEqual({
        x: 960,
        y: 540,
        z: 0,
        visible: true,
      })

      // Verify full resource cleanup on scene disposal
      expect(cleanups).toHaveLength(1)
      cleanups[0]!()
      expect(customDispose).toHaveBeenCalledTimes(1)
      expect(disposeGeometry).toHaveBeenCalledTimes(1)
      expect(disposeTexture).toHaveBeenCalledTimes(1)
      expect(disposeMaterial).toHaveBeenCalledTimes(1)
      expect(disposeRenderer).toHaveBeenCalledTimes(1)
      expect(forceContextLoss).toHaveBeenCalledTimes(1)
    } finally {
      if (prevWindow === undefined)
        delete (globalThis as Record<string, unknown>).window
      else (globalThis as Record<string, unknown>).window = prevWindow
    }
  })
})
