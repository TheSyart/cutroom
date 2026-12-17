import { createPortViews } from './motionPortViews'
import { shallowRef } from 'vue'
import { desktopBridge } from '../../api/desktopBridge'
import families from '../../../../../../skills/motion-director/recipes/families.txt?raw'
import type { createGl } from './recipeGl'
export const groups = new Map<
  string,
  { name: string; ids: string[]; variants: string[] }
>()
for (const line of families.trim().split(/\r?\n/)) {
  const [name, keys, , labels] = line.split('|')
  const group = { name, ids: keys.split(' '), variants: labels.split('、') }
  for (const id of group.ids) groups.set(id, group)
}
export function createGallery() {
  const ports = shallowRef<
    Record<
      string,
      { frames: number; audio: string | null; unavailable?: boolean }
    >
  >({})
  const ready = desktopBridge()
    ?.listMotionPorts?.()
    .then((index) => {
      ports.value = index
    })
  const portFor = (id: string) => ports.value[id]
  let gl: ReturnType<typeof createGl> | undefined
  let disposed = false
  const root = document.createElement('div')
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  root.append(canvas)
  const load = import('virtual:cutroom-recipes').then((m) => m.default)
  async function render(
    target: HTMLCanvasElement,
    id: string,
    frame: number,
    zoom = 1,
    preview = false,
  ) {
    const current = () =>
      !disposed &&
      target.isConnected &&
      target.width > 0 &&
      target.dataset.styleId === id
    const port = desktopBridge()?.motionPort
    if (port) await ready
    if (port && portFor(id)) {
      if (!current()) return
      if (preview) throw Error('移植动效请使用独立渲染区域')
      const data = await port(id, 'poster')
      if (!current()) return
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(data)], { type: 'image/png' }),
      )
      try {
        const img = new Image()
        img.src = url
        await img.decode()
        if (!current()) return
        const ctx = target.getContext('2d')!
        const w = target.width,
          h = target.height
        ctx.clearRect(0, 0, w, h)
        const factor = Math.min(w / img.width, h / img.height) * zoom
        ctx.drawImage(
          img,
          (w - img.width * factor) / 2,
          (h - img.height * factor) / 2,
          img.width * factor,
          img.height * factor,
        )
        target.dataset.renderedFrame = String(frame)
        target.dataset.renderedId = id
      } finally {
        URL.revokeObjectURL(url)
      }
      return
    }
    const entry = (await load)[id]
    if (!current()) return
    if (!entry) throw Error('样片尚未就绪')
    if (entry.gl && !gl) {
      const mod = await import('./recipeGl')
      if (!current()) return
      gl ??= mod.createGl()
    }
    const width = preview ? Math.max(1920, target.width) : 1920
    if (canvas.width !== width) {
      canvas.width = width
      canvas.height = Math.round((width * 9) / 16)
    }
    const ctx = canvas.getContext('2d')!
    ctx.reset()
    ctx.scale(width / 1920, width / 1920)
    root.id = 'art' + id
    const t = frame / 30
    entry.paint(
      root,
      t,
      frame,
      entry.gl ? gl?.frame(id, t, zoom, preview, target.width) : {},
      { zoom, speed: 1 },
    )
    target
      .getContext('2d')!
      .drawImage(canvas, 0, 0, target.width, target.height)
    target.dataset.renderedFrame = String(frame)
    target.dataset.renderedId = id
  }
  async function download(id: string) {
    const save = desktopBridge()?.saveDrawSource
    if (save) {
      await save(id)
      return
    }
    const entry = (await load)[id]
    if (!entry) return
    const url = URL.createObjectURL(
      new Blob(['const params={zoom:1,speed:1};\n', entry.source], {
        type: 'text/javascript',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = id + '.draw.js'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return {
    mountPort: createPortViews(),
    ready,
    render,
    portFor,
    download,
    dispose() {
      disposed = true
      gl?.dispose()
    },
  }
}
