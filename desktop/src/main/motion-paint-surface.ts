import { PortPlayer, compositePorts } from './motion-port'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { motionAssetHash } from './motion-paint-input'
import { BrowserWindow, nativeImage, session, type Session } from 'electron'
import {
  type MotionAuditIssue,
  type MotionInspectionCaption,
  type MotionLayerFilter,
  type RenderMotionFrameOptions,
} from '@emperor/core/api'
import {
  CAPTION_FONT,
  MOTION_FPS,
  normalizeMotionMode,
  motionVisualParts,
  createScene3dSampler,
  createPartSampler,
  MotionEventClock,
  resolveMotionZones,
  resolveSceneAuthoredCanvas,
  type MotionCanvasSize,
  type MotionScene,
} from '@emperor/core/editing'
import gsapSource from 'gsap/dist/gsap.min.js?raw'
import { motionDrawProgram } from './motion-draw-program'
import { subjectPixelsChanged } from './motion-paint-analysis'

const blank =
  'data:text/html;charset=utf-8,' +
  encodeURIComponent(`<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'none'; form-action 'none'; base-uri 'none'">
<style>
*{box-sizing:border-box}
html,body{margin:0;overflow:hidden;background:transparent;-webkit-font-smoothing:antialiased;font-family:"PingFang SC","Hiragino Sans GB","Noto Sans SC",-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;font-variant-numeric:tabular-nums}
#stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;overflow:hidden}
</style>
<body><svg id="scene-defs-host" width="0" height="0" style="position:absolute;pointer-events:none;overflow:hidden"></svg><div id="stage"></div></body>`)

const LAYER_ORDER: Record<string, number> = {
  backdrop: 0,
  stage: 1,
  foreground: 2,
}

function webglContextLost(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /webgl_context_lost|context lost/i.test(message)
}

function disposeWindow3d(wc: {
  executeJavaScript?: (code: string) => Promise<unknown>
}): void {
  try {
    void Promise.resolve(
      wc.executeJavaScript?.('window.disposeCutroom3d?.()'),
    ).catch(() => undefined)
  } catch {
    // A destroyed or mock webContents cannot run the cleanup script.
  }
}

function selectObjects(
  scene: MotionScene,
  layerFilter: MotionLayerFilter = 'all',
) {
  const ordered = scene.objects
    .map((object, index) => ({
      object,
      index,
      rank: LAYER_ORDER[object.layer ?? 'stage'] ?? 1,
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.object)
  if (layerFilter === 'under-pip')
    return ordered.filter(
      (object) => (object.layer ?? 'stage') !== 'foreground',
    )
  if (layerFilter === 'over-pip')
    return ordered.filter((object) => object.layer === 'foreground')
  return ordered
}

// Runs only in the unprivileged drawing document. Every frame reconstructs its
let motionSandboxSession: Session | undefined

function getMotionSandboxSession(): Session {
  if (motionSandboxSession) return motionSandboxSession
  const isolated = session.fromPartition('cutroom-motion-sandbox', {
    cache: false,
  })
  isolated.setPermissionRequestHandler((_wc, _permission, respond) =>
    respond(false),
  )
  isolated.setPermissionCheckHandler(() => false)
  isolated.setDevicePermissionHandler(() => false)
  isolated.on('will-download', (event) => event.preventDefault())
  isolated.webRequest.onBeforeRequest((request, respond) =>
    respond({
      cancel: !request.url.startsWith('data:') && request.url !== 'about:blank',
    }),
  )
  motionSandboxSession = isolated
  return isolated
}

export type PreviewScope = { objectId: string; partId?: string }
interface MotionPaintOptions extends RenderMotionFrameOptions {
  previewScope?: PreviewScope
  audit?: boolean
  inspectionCaption?: MotionInspectionCaption | null
  format?: 'png' | 'jpeg'
  subjects?: (string | null)[]
  readingSubjects?: (string | null)[]
}
interface MotionPaintResult {
  png: Buffer
  motionOnly?: Buffer
  mime: 'image/png' | 'image/jpeg'
  audit?: { issues: MotionAuditIssue[]; minRenderedFontPx: number | null }
  subjects?: Map<string | null, Buffer>
  readings?: Map<string | null, { image: Buffer; visible: boolean }>
}

class PaintSurface {
  private ports = new PortPlayer()
  private window?: BrowserWindow
  private sceneKey = ''
  private readonly clock3d = new MotionEventClock()
  private readonly clock2d = new MotionEventClock()
  private sample3d?: ReturnType<typeof createScene3dSampler>
  private sampleParts?: ReturnType<typeof createPartSampler>
  private queue: Promise<unknown> = Promise.resolve()
  private idle?: NodeJS.Timeout

  render(
    scene: MotionScene,
    frame: number,
    width: number,
    signal?: AbortSignal,
    options?: MotionPaintOptions,
  ): Promise<MotionPaintResult> {
    const next = this.queue.then(async () => {
      signal?.throwIfAborted()
      clearTimeout(this.idle)
      let timeout: NodeJS.Timeout | undefined
      const attempt = async (retried: boolean): Promise<MotionPaintResult> => {
        try {
          return await Promise.race([
            this.paint(scene, frame, width, options),
            new Promise<never>((_, reject) => {
              timeout = setTimeout(
                () => {
                  this.close()
                  reject(new Error('动效帧绘制超时，请简化本步绘制。'))
                },
                scene.objects.some((o) =>
                  o.draw?.includes('dataset.cutroomPort'),
                )
                  ? 60000
                  : 8000,
              )
            }),
          ])
        } catch (error) {
          // A lost WebGL context rebuilds the isolated window once.
          if (!retried && webglContextLost(error)) {
            clearTimeout(timeout)
            this.close()
            return attempt(true)
          }
          throw error
        } finally {
          clearTimeout(timeout)
        }
      }
      try {
        return await attempt(false)
      } finally {
        this.idle = setTimeout(() => this.close(), 20000)
      }
    })
    this.queue = next.catch(() => {})
    return next
  }

  runUtility<T>(
    width: number,
    height: number,
    script: string,
    signal?: AbortSignal,
  ): Promise<T> {
    const next = this.queue.then(async () => {
      signal?.throwIfAborted()
      clearTimeout(this.idle)
      try {
        const win = await this.ensureWindow(width, height)
        const hadScene = Boolean(this.sceneKey)
        this.sceneKey = ''
        win.setContentSize(width, height)
        if (hadScene) disposeWindow3d(win.webContents)
        await win.webContents.loadURL(blank)
        return (await win.webContents.executeJavaScript(script)) as T
      } finally {
        this.idle = setTimeout(() => this.close(), 20000)
      }
    })
    this.queue = next.catch(() => {})
    return next
  }

  close() {
    this.ports.close()
    clearTimeout(this.idle)
    this.sceneKey = ''
    const win = this.window
    this.window = undefined
    this.sample3d = undefined
    this.sampleParts = undefined
    if (win && !win.isDestroyed()) {
      disposeWindow3d(win.webContents)
      win.destroy()
    }
  }

  private async ensureWindow(
    width: number,
    height: number,
  ): Promise<BrowserWindow> {
    if (!this.window || this.window.isDestroyed()) {
      const isolated = getMotionSandboxSession()
      this.window = new BrowserWindow({
        width,
        height,
        useContentSize: true,
        show: false,
        transparent: true,
        frame: false,
        focusable: false,
        skipTaskbar: true,
        webPreferences: {
          session: isolated,
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          webviewTag: false,
          backgroundThrottling: false,
          // Electron OSR loses composited canvas layers on repeat captures
          // at fractional device scales. Keep the sandbox hidden (show: false)
          // and let Chromium composite into its normal window surface.
          offscreen: false,
          disableDialogs: true,
          webSecurity: true,
        },
      })
      const wc = this.window.webContents
      wc.setAudioMuted(true)
      wc.setWindowOpenHandler(() => ({ action: 'deny' }))
      wc.on('will-navigate', (event) => event.preventDefault())
      wc.on('will-frame-navigate', (event) => event.preventDefault())
      wc.on('will-attach-webview', (event) => event.preventDefault())
      wc.debugger.attach()
    }
    return this.window
  }

  private async paint(
    scene: MotionScene,
    frame: number,
    width: number,
    options?: MotionPaintOptions,
  ): Promise<MotionPaintResult> {
    const canvas: MotionCanvasSize = options?.canvas ?? {
      width: 1920,
      height: 1080,
    }
    const layerFilter: MotionLayerFilter = options?.layerFilter ?? 'all'
    const normalizedMode = normalizeMotionMode(scene.mode)
    const height = Math.max(
      2,
      Math.round((width * canvas.height) / canvas.width / 2) * 2,
    )
    const win = await this.ensureWindow(width, height)
    const wc = win.webContents
    const allObjects = selectObjects(scene, 'all')
    const baseBackground =
      normalizedMode === 'overlay'
        ? 'transparent'
        : (scene.background ?? scene.designBrief?.palette?.[0] ?? '#121110')
    const preview = options?.previewScope
    const selected =
      preview && scene.objects.find((o) => o.id === preview.objectId)
    if (preview && !selected) throw new Error('找不到预览对象。')
    const part =
      selected && preview?.partId
        ? motionVisualParts(selected, scene).find(
            (p) => p.id === preview.partId,
          )
        : undefined
    if (preview?.partId && !part) throw new Error('找不到预览部件。')
    const crop = part?.previewBounds
    const scope = selected
      ? {
          objectId: selected.id,
          partSelector: part?.selector,
          bounds: crop
            ? {
                ...crop,
                x: selected.bounds.x + crop.x,
                y: selected.bounds.y + crop.y,
              }
            : selected.bounds,
          measureText:
            !part &&
            !selected.draw &&
            !/<(?:canvas|img|svg)\b/i.test(selected.html),
          // Tracing only a stroke changes its dash offset, not its geometric bounds.
          measureSvg:
            !part &&
            /^<svg\b/i.test(selected.html) &&
            (!selected.draw ||
              /^\s*cm\.drawPath\([^;]+\);?\s*$/.test(selected.draw)),
        }
      : undefined
    const background =
      preview || layerFilter === 'over-pip' ? 'transparent' : baseBackground
    const fit = resolveSceneAuthoredCanvas(scene.objects, canvas)
    const zones = resolveMotionZones(scene, {
      width: fit.authoredWidth,
      height: fit.authoredHeight,
    })
    const assetHash = motionAssetHash(options?.assets)
    // Key excludes layerFilter so stage_pip under-pip/over-pip alternate on the
    // same prepared document without reloading blank + GSAP every frame.
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          normalizedMode,
          baseBackground,
          scene.style ?? '',
          scene.defs ?? '',
          scene.sourceInFrame,
          scene.durationFrames,
          Boolean(scene.hideProjectCaptions),
          scene.cues ?? [],
          allObjects,
          scene.scene3d,
          zones,
          canvas.width,
          canvas.height,
          fit.authoredWidth,
          fit.authoredHeight,
          fit.scale,
          fit.offsetX,
          fit.offsetY,
          width,
          assetHash,
        ]),
      )
      .digest('hex')
    if (key !== this.sceneKey) {
      // A brand-new offscreen window has no document yet: executeJavaScript
      // before the first loadURL never resolves, so only dispose a loaded one.
      const hadScene = Boolean(this.sceneKey)
      this.sceneKey = ''
      win.setContentSize(width, height)
      if (hadScene) disposeWindow3d(wc)
      await wc.loadURL(blank)
      await wc.debugger.sendCommand('Emulation.setDeviceMetricsOverride', {
        width: canvas.width,
        height: canvas.height,
        deviceScaleFactor: width / canvas.width,
        mobile: false,
      })
      await wc.debugger.sendCommand(
        'Emulation.setDefaultBackgroundColorOverride',
        { color: { r: 0, g: 0, b: 0, a: 0 } },
      )
      await wc.executeJavaScript(gsapSource + '\n;void 0')
      const usesProgrammaticThree = allObjects.some(
        (object) =>
          typeof object.draw === 'string' &&
          /\b(?:cm\.webgl|THREE)\b/.test(object.draw),
      )
      if (scene.scene3d || usesProgrammaticThree) {
        const { default: inlineSource } =
          await import('virtual:cutroom-scene3d')
        const source =
          inlineSource ||
          readFileSync(
            new URL('./assets/scene3d-runtime.js', import.meta.url),
            'utf8',
          )
        await wc.executeJavaScript(source + '\n;void 0')
      }
      await wc.executeJavaScript(
        `(${motionDrawProgram})(${JSON.stringify(allObjects)},${JSON.stringify({
          width: canvas.width,
          height: canvas.height,
          pixelWidth: width,
          pixelHeight: height,
          authoredWidth: fit.authoredWidth,
          authoredHeight: fit.authoredHeight,
          scale: fit.scale,
          offsetX: fit.offsetX,
          offsetY: fit.offsetY,
          duration: scene.durationFrames / MOTION_FPS,
          sourceInFrame: scene.sourceInFrame,
          mode: normalizedMode,
          background: baseBackground,
          style: scene.style ?? '',
          defs: scene.defs ?? '',
          zones,
          assets: options?.assets ?? {},
          cues: scene.cues ?? [],
        })})`,
      )
      if (scene.scene3d) {
        await wc.executeJavaScript(
          'window.installCutroom3d(' +
            [
              scene.scene3d,
              options?.assets ?? {},
              canvas.width,
              canvas.height,
              width,
              height,
            ]
              .map((value) => JSON.stringify(value))
              .join(',') +
            ')',
        )
      }
      this.sampleParts = createPartSampler(scene.objects, this.clock2d)
      this.sample3d = scene.scene3d
        ? createScene3dSampler(scene.scene3d, this.clock3d)
        : undefined
      this.sceneKey = key
    }
    const roots = await wc.executeJavaScript(
      `window.drawCutroomFrame(${frame},${JSON.stringify(layerFilter)},${JSON.stringify(background)},${JSON.stringify(scope) ?? 'null'}${this.sampleParts ? ',' + JSON.stringify(this.sampleParts(frame)) : options?.onModelRoots ? ',null' : ''}${options?.onModelRoots ? ',true' : ''})`,
    )
    if (allObjects.some((o) => o.draw?.includes('dataset.cutroomPort')))
      await compositePorts(wc, this.ports, width)
    options?.onModelRoots?.(roots)
    if (this.sample3d) {
      const sample = this.sample3d(frame)
      await wc.executeJavaScript(
        'window.drawCutroom3d(' +
          JSON.stringify(sample) +
          ',' +
          String(!scope && layerFilter !== 'over-pip') +
          ')',
      )
    }
    const useJpeg = options?.format === 'jpeg' && background !== 'transparent'
    const capture = async () => {
      const shot = (await wc.debugger.sendCommand('Page.captureScreenshot', {
        format: useJpeg ? 'jpeg' : 'png',
        ...(useJpeg ? { quality: 88 } : {}),
        fromSurface: true,
        captureBeyondViewport: false,
        optimizeForSpeed: true,
      })) as { data: string }
      return Buffer.from(shot.data, 'base64')
    }
    let motionOnly: Buffer | undefined
    if (options?.inspectionCaption) {
      motionOnly = await capture()
      await wc.executeJavaScript(
        `window.overlayCutroomCaption(${JSON.stringify(options.inspectionCaption)},${JSON.stringify(CAPTION_FONT)})`,
      )
    }
    const audit = options?.audit
      ? ((await wc.executeJavaScript(`window.auditCutroomFrame(${frame})`)) as {
          issues: MotionAuditIssue[]
          minRenderedFontPx: number | null
        })
      : undefined
    const png = await capture()
    const phonePixels = (bytes: Buffer) =>
      nativeImage.createFromBuffer(bytes).resize({ width: 390 }).toBitmap()
    const captureSubject = async (script: string) => {
      try {
        await wc.executeJavaScript(script)
        return phonePixels(await capture())
      } finally {
        await wc.executeJavaScript('window.restoreCutroomSubject()')
      }
    }
    const subjects = new Map<string | null, Buffer>()
    for (const id of options?.subjects ?? []) {
      subjects.set(
        id,
        await captureSubject(
          `window.isolateCutroomSubject(${JSON.stringify(id)})`,
        ),
      )
    }
    const readings = new Map<
      string | null,
      { image: Buffer; visible: boolean }
    >()
    if (options?.readingSubjects?.length) {
      const composite = phonePixels(png)
      for (const id of options.readingSubjects) {
        // Compare the original composite against the very same frame with the
        // subject removed. An occluded or faded subject cannot pass visibility.
        const without = await captureSubject(
          `window.hideCutroomSubject(${JSON.stringify(id)})`,
        )
        const visible = subjectPixelsChanged(composite, without)
        const image = await captureSubject(
          `window.isolateCutroomSubject(${JSON.stringify(id)}, false)`,
        )
        readings.set(id, { image, visible })
      }
    }
    return {
      png,
      subjects,
      readings,
      motionOnly,
      mime: useJpeg ? 'image/jpeg' : 'image/png',
      audit,
    }
  }
}

// Each purpose owns its queue and isolated document. A slow prefetch never occupies the interactive surface.
export const motionSurfaces = {
  thumbnails: new PaintSurface(),
  interactive: new PaintSurface(),
  foreground: new PaintSurface(),
  prefetch: new PaintSurface(),
  prefetchForeground: new PaintSurface(),
  validating: new PaintSurface(),
  validatingWorker2: new PaintSurface(),
  validatingWorker3: new PaintSurface(),
  utility: new PaintSurface(),
  exporting: new PaintSurface(),
}
