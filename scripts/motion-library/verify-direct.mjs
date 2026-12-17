// Read-only source preflight. This does not exercise the packaged gallery.
import { chromium } from '../../desktop/node_modules/playwright/index.mjs'
import { recipePlugin } from '../../desktop/recipe-plugin.ts'
import { buildSync } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve, join, extname } from 'node:path'
import assert from 'node:assert/strict'
import { sha } from './library.mjs'

const [inventory, report] = process.argv.slice(2)
assert(
  inventory && report && resolve(inventory) !== resolve(report),
  'Pass the verified inventory and a separate output file',
)
const entries = JSON.parse(readFileSync(inventory, 'utf8'))
const pins = JSON.parse(
  readFileSync('packages/core/src/editing/reuse/port-lock.json', 'utf8'),
)
const catalog = JSON.parse(
  readFileSync('packages/core/src/editing/reuse/catalog.json', 'utf8'),
)
assert.deepEqual(
  new Set(entries.map((x) => x.id)),
  new Set(catalog.items.map((x) => x.id)),
)
assert.equal(entries.length, catalog.items.length)
for (const x of entries) {
  assert.equal(x.digest, pins[x.id]?.digest ?? null, x.id)
  assert(Number.isSafeInteger(x.frames) && x.frames > 0)
}
const plugin = recipePlugin(resolve('desktop'))
const recipes = await plugin.load(plugin.resolveId('virtual:cutroom-recipes'))
const bundle = buildSync({
  stdin: {
    contents: `
import entries from 'virtual:compiled'
import {createGl} from './desktop/src/renderer/src/components/editing/recipeGl.js'
let gl
const root=document.createElement('div'),canvas=document.createElement('canvas')
canvas.width=1920;canvas.height=1080;root.append(canvas);document.body.append(root)
const ctx=canvas.getContext('2d')
window.paintFrame=({id,frame})=>{
 const entry=entries[id]
 if(entry.gl&&!gl)gl=createGl()
 ctx.reset();root.id='art'+id
 const t=frame/30
 entry.paint(root,t,frame,entry.gl?gl.frame(id,t,1,true):{},{zoom:1,speed:1})
}`.replace(
      "import entries from 'virtual:compiled'",
      recipes.replace('export default {', 'const entries={'),
    ),
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'browser',
}).outputFiles[0].text
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}
const browser = await chromium.launch({ channel: 'chrome' })
const results = []
async function probe(x, fn) {
  const row = { id: x.id, frames: x.frames, seek: [] }
  const start = performance.now()
  try {
    await fn(async (paint) => {
      for (const f of [0, x.frames - 1, Math.floor(x.frames * 0.35)]) {
        await paint(f)
        row.seek.push(f)
      }
    })
  } catch (e) {
    row.failure = String(e).slice(0, 300)
    console.error(x.id, row.failure)
  }
  row.ms = Math.round(performance.now() - start)
  results.push(row)
}
async function ports(queue) {
  const page = await browser.newPage()
  const origin = 'https://preview.invalid'
  let active
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    const pack = active
    if (!pack || u.origin !== pack.origin) return route.abort()
    try {
      const name = decodeURIComponent(u.pathname.slice(1))
      if (
        name.startsWith('source/') ||
        name.split('/').some((x) => !x || x === '.' || x === '..')
      )
        return route.abort()
      const hash = name === 'manifest.json' ? pack.digest : pack.files[name]
      if (typeof hash !== 'string') return route.abort()
      const body = readFileSync(join(pack.dir, name))
      assert.equal(sha(body), hash, name)
      await route.fulfill({
        body,
        contentType: mime[extname(name)] || 'application/octet-stream',
      })
    } catch {
      await route.abort().catch(() => {})
    }
  })
  while (queue.length) {
    const x = queue.shift()
    await probe(x, async (run) => {
      const dir = join(homedir(), '.cutroom', 'motion-ports', x.digest)
      const manifest = readFileSync(join(dir, 'manifest.json'))
      assert.equal(sha(manifest), x.digest)
      const { files, item } = JSON.parse(manifest)
      assert.equal(item.id, x.id)
      active = {
        dir,
        files,
        digest: x.digest,
        origin: origin.replace('preview', x.id.toLowerCase()),
      }
      await page.setContent(
        '<iframe width="1920" height="1080" sandbox="allow-scripts allow-same-origin" src="' +
          active.origin +
          '/index.html?paused"></iframe>',
      )
      const frame = page
        .frames()
        .find((f) => f.url().startsWith(active.origin + '/'))
      assert(frame, 'missing isolated preview')
      await frame.waitForFunction(
        () =>
          typeof window.seek === 'function' &&
          typeof window.playPort === 'function',
        null,
        { timeout: 45000 },
      )
      await run((f) =>
        frame.evaluate(async (f) => {
          await window.seek(f)
        }, f),
      )
    })
  }
  await page.close()
}
try {
  const page = await browser.newPage()
  await page.route('**/*', (route) => route.abort())
  await page.addScriptTag({ content: bundle })
  for (const item of entries.filter((x) => !x.digest))
    await probe(item, (run) =>
      run((frame) =>
        page.evaluate((args) => window.paintFrame(args), {
          id: item.id,
          frame,
        }),
      ),
    )
  await page.close()
  const queue = entries.filter((x) => x.digest)
  await Promise.all([ports(queue), ports(queue)])
} finally {
  await browser.close()
  writeFileSync(report, JSON.stringify(results, null, 2) + '\n')
}
const failed = results.filter((r) => r.failure)
console.log({ total: results.length, failed: failed.length })
assert.equal(results.length, entries.length)
assert.equal(failed.length, 0)
