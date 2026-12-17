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
  '.ttf': 'font/ttf',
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

type Pack = Awaited<ReturnType<typeof openPack>>
export function motionHostId(url: URL) {
  if (url.protocol !== 'app:' || url.username || url.password || url.port)
    return
  const id = /^([a-z][a-z0-9]{1,9})\.motion\.local$/i
    .exec(url.hostname)?.[1]
    ?.toUpperCase()
  return id && portFor(id) ? id : undefined
}
// The gallery owns time and audio. Each isolated document paints at most
// one request at a time. Superseded seeks collapse into the latest frame.
const bridge = `(()=>{
let pending, busy=false
const send=data=>parent.postMessage(data,'*')
const draw=async()=>{
 if(busy||!pending||typeof window.seek!=='function')return
 busy=true
 const {frame,seq}=pending
 pending=null
 try{await window.seek(frame);send({frame,seq})}catch{send({error:true})}
 finally{busy=false;draw()}
}
addEventListener('message',e=>{
 if(e.source!==parent||!Number.isSafeInteger(e.data?.frame)||!Number.isSafeInteger(e.data.seq))return
 pending=e.data;draw()
})
const timer=setInterval(()=>{if(window.seek){clearInterval(timer);send({ready:true});draw()}},20)
})()`
export async function packResponse(
  pack: Pack,
  id: string,
  name: string,
  parent?: string,
) {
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
  if (parent && name === 'index.html')
    b = Buffer.concat([b, Buffer.from('<script>' + bridge + '</script>')])
  return new Response(new Uint8Array(b), {
    headers: {
      'Content-Type': mime[extname(name)] ?? 'application/octet-stream',
      'Content-Security-Policy':
        (parent
          ? "frame-ancestors 'self' " +
            parent +
            "; frame-src 'self'; base-uri 'self'; "
          : '') +
        "default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'none'",
    },
  })
}
export async function motionResponse(
  id: string,
  url: URL,
  devOrigin: string | null,
) {
  try {
    const name = decodeURIComponent(url.pathname.slice(1))
    if (name.startsWith('source/') || name.includes('\\'))
      return new Response(null, { status: 403 })
    return await packResponse(
      await openPack(id),
      id,
      name,
      devOrigin || 'app://bundle',
    )
  } catch {
    return new Response(null, { status: 404 })
  }
}
