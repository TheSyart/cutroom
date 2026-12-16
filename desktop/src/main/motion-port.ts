import { BrowserWindow, session } from 'electron'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import {
  portFor,
  portRoot,
  checkPortFile,
} from '../../../packages/core/src/editing/reuse/ports'
const mime: Record<string, string> = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
}
export async function openPack(id: string) {
  const spec = portFor(id)
  if (!spec) throw Error('未知动效')
  const dir = join(portRoot, spec.digest)
  const manifest = await readFile(join(dir, 'manifest.json'))
  checkPortFile(manifest, spec.digest)
  const files: Record<string, string> = JSON.parse(manifest.toString()).files
  async function file(name: string) {
    if (name === 'manifest.json') return manifest
    if (
      (name !== 'poster.png' && !Object.hasOwn(files, name)) ||
      name.split('/').some((x) => !x || x === '.' || x === '..')
    )
      throw Error('无效资源')
    const b = await readFile(join(dir, name))
    return checkPortFile(b, name === 'poster.png' ? spec!.poster : files[name]!)
  }
  return { file, files, dir, spec }
}
export class PortPlayer {
  private win?: BrowserWindow
  private current = ''
  private queue: Promise<unknown> = Promise.resolve()
  private idle?: NodeJS.Timeout
  close() {
    clearTimeout(this.idle)
    const old = this.win
    this.win = undefined
    this.current = ''
    if (old && !old.isDestroyed()) old.destroy()
  }
  render(id: string, frame: number, width: number, hash?: string) {
    const task = this.queue.then(() => this.paint(id, frame, width, hash))
    this.queue = task.catch(() => this.close())
    return task
  }
  private async paint(id: string, frame: number, width: number, hash?: string) {
    const spec = portFor(id)
    if (
      !spec ||
      (hash !== undefined && spec.digest !== hash) ||
      !Number.isSafeInteger(frame) ||
      frame < 0
    )
      throw Error('动效版本或帧号无效')
    clearTimeout(this.idle)
    if (this.current !== id || !this.win || this.win.isDestroyed()) {
      this.close()
      const pack = await openPack(id)
      const isolated = session.fromPartition('motion-' + randomUUID(), {
        cache: false,
      })
      isolated.setPermissionRequestHandler((_w, _p, answer) => answer(false))
      isolated.setPermissionCheckHandler(() => false)
      isolated.webRequest.onBeforeRequest((req, done) =>
        done({ cancel: !/^(app:\/\/sample\/|blob:|data:)/.test(req.url) }),
      )
      isolated.protocol.handle('app', async (req) => {
        try {
          const url = new URL(req.url)
          const name = decodeURIComponent(url.pathname.slice(1))
          if (url.hostname !== 'sample' || name.startsWith('source/'))
            return new Response(null, { status: 403 })
          let b = await pack.file(name)
          // Wait for large slide tiles in series. Electron can reject parallel decode
          // after onload even when the image has already been decoded by Chromium.
          if (id === 'L15' && name === 'styles/microscope/demo/film.js') {
            b = Buffer.from(
              b
                .toString()
                .replace(
                  'await Promise.all(Object.values(IM).map(im => im.decode()));',
                  'for (const im of Object.values(IM)) { try { await im.decode() } catch(error) { if (!im.complete || !im.naturalWidth) throw error; const probe=document.createElement("canvas"); probe.width=probe.height=1; probe.getContext("2d").drawImage(im,0,0,1,1); } }',
                ),
            )
          }
          return new Response(new Uint8Array(b), {
            headers: {
              'Content-Type': mime[extname(name)] ?? 'application/octet-stream',
              'Content-Security-Policy':
                "default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'none'",
            },
          })
        } catch {
          return new Response(null, { status: 404 })
        }
      })
      const win = new BrowserWindow({
        width: 1920,
        height: 1080,
        show: false,
        frame: false,
        focusable: false,
        skipTaskbar: true,
        webPreferences: {
          session: isolated,
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          backgroundThrottling: false,
          disableDialogs: true,
        },
      })
      this.win = win
      const wc = win.webContents
      wc.setWindowOpenHandler(() => ({ action: 'deny' }))
      wc.on('will-navigate', (e) => e.preventDefault())
      wc.setAudioMuted(true)
      wc.debugger.attach()
      await win.loadURL('app://sample/index.html?paused')
      await wc.debugger.sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1920,
        height: 1080,
        deviceScaleFactor: 1,
        mobile: false,
      })
      await wc.executeJavaScript(
        "new Promise((ok,fail)=>{let n=0;function ready(){if(window.seek)ok(true);else if(++n>900)fail(Error('sample timeout'));else setTimeout(ready,50)}ready()})",
      )
      this.current = id
    }
    const wc = this.win.webContents
    await wc.executeJavaScript(
      'window.seek(' +
        Math.min(frame, spec.frames - 1) +
        ').then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))',
    )
    const shot = (await wc.debugger.sendCommand('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 1920, height: 1080, scale: width / 1920 },
    })) as { data: string }
    this.idle = setTimeout(() => this.close(), 20000)
    return 'data:image/png;base64,' + shot.data
  }
}
export async function compositePorts(
  wc: Electron.WebContents,
  player: PortPlayer,
  width: number,
) {
  const parts = (await wc.executeJavaScript(
    "Array.from(document.querySelectorAll('#stage canvas[data-cutroom-port]'),c=>[c.dataset.cutroomPort,Number(c.dataset.sourceFrame),c.dataset.portHash])",
  )) as [string, number, string][]
  for (const [i, [id, frame, hash]] of parts.entries()) {
    const data = await player.render(id, frame, Math.min(width, 1920), hash)
    await wc.executeJavaScript(
      `(async()=>{const c=document.querySelectorAll('#stage canvas[data-cutroom-port]')[${i}],g=c.getContext('2d'),im=new Image();im.src=${JSON.stringify(data)};await im.decode();const z=Number(c.dataset.portZoom)||1;g.drawImage(im,c.width*(1-z)/2,c.height*(1-z)/2,c.width*z,c.height*z)})()`,
    )
  }
}
