import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { recipePlugin } from '../../desktop/recipe-plugin.ts'
import { catalog, recipe } from './library.mjs'
const require = createRequire(
  new URL('../../desktop/package.json', import.meta.url),
)
const { createServer } = await import(
  require
    .resolve('vite/package.json')
    .replace('package.json', 'dist/node/index.js')
)
const vue = require('@vitejs/plugin-vue')
const root = resolve('desktop')
const css = fs
  .readFileSync('desktop/src/renderer/src/main.ts', 'utf8')
  .match(/^import '\.\/.*?\.css'$/gm)
  .join('\n')
  .replaceAll("'./", "'/src/renderer/src/")
const html = `<link rel="icon" href="data:,"><div id="app"></div><script type="module">
import {createApp,h} from '/node_modules/vue/dist/vue.esm-browser.js'
import Picker from '/src/renderer/src/components/editing/MotionStylePicker.vue'
${css}
document.documentElement.dataset.theme='light'
createApp({render:()=>h(Picker,{selectedIds:[],open:true})}).mount('#app')</script>`
const server = await createServer({
  root,
  configFile: false,
  plugins: [
    recipePlugin(root),
    vue(),
    {
      name: 'gallery-test',
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url !== '/gallery-check') return next()
          res.setHeader('Content-Type', 'text/html;charset=utf-8')
          res.end(
            html.replace(
              "'/node_modules/vue/dist/vue.esm-browser.js'",
              "'/@id/vue'",
            ),
          )
        })
      },
    },
  ],
  server: { host: '127.0.0.1', port: 0, fs: { allow: [resolve('.')] } },
})
await server.listen()
const browser = await require('playwright').chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  })
  const errors = [],
    videos = []
  p.on('pageerror', (e) => {
    console.error(e.message.slice(0, 150))
    errors.push(e.message)
  })
  p.on('request', (r) => {
    if (/\.mp4/.test(r.url())) videos.push(r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 180))
  })
  await p.goto(
    'http://127.0.0.1:' + server.httpServer.address().port + '/gallery-check',
  )
  const search = p.getByTestId('motion-style-search')
  await search.waitFor({ timeout: 8000 })
  await p.waitForSelector('.preview canvas[data-rendered-id]', {
    timeout: 8000,
  })
  assert.equal(await p.locator('[data-style-option]').count(), 337)
  const rows = []
  for (const id of catalog.keys()) {
    const result = await p.evaluate(async (id) => {
      const input = (s, v) => {
        const el = document.querySelector(s)
        el.value = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
      input('[data-testid=motion-style-search]', id)
      await Promise.resolve()
      const end = performance.now() + 4000
      while (
        !document.querySelector(
          '.preview canvas[data-rendered-id="' + id + '"]',
        )
      ) {
        if (performance.now() > end) throw Error('No native canvas ' + id)
        await new Promise(requestAnimationFrame)
      }
      const target = document.querySelector('.preview canvas')
      const sample = document.createElement('canvas')
      sample.width = 96
      sample.height = 54
      const ctx = sample.getContext('2d')
      const frames = []
      for (const n of id === 'MF2'
        ? [0, 22, 59]
        : id === 'MF1'
          ? [23, 525, 899]
          : [23, 94, 154]) {
        input('[aria-label=预览进度]', n)
        const deadline = performance.now() + 4000
        while (
          target?.dataset.renderedId !== id ||
          Number(target.dataset.renderedFrame) !== n
        ) {
          if (performance.now() > deadline)
            throw Error(id + ' ' + JSON.stringify(target?.dataset))
          await new Promise(requestAnimationFrame)
        }
        ctx.drawImage(target, 0, 0, 96, 54)
        const pixels = ctx.getImageData(0, 0, 96, 54).data
        frames.push(
          pixels.reduce((h, x) => Math.imul(h ^ x, 16777619), 2166136261),
        )
      }
      return { id, frames, audio: !!document.querySelector('audio') }
    }, id)
    rows.push(result)
    if (rows.length % 50 === 0) console.log(rows.length)
  }
  await search.fill('M1')
  await p.waitForSelector('.preview canvas[data-rendered-id=M1]')
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.getByText('下载源码', { exact: true }).click(),
  ])
  assert.equal(file.suggestedFilename(), 'M1.draw.js')
  assert.equal(
    fs
      .readFileSync(await file.path(), 'utf8')
      .split('\n')
      .slice(1)
      .join('\n'),
    recipe('M1').scene.objects[0].draw.split('\n').slice(1).join('\n'),
  )
  await p.getByLabel('播放预览', { exact: true }).click()
  await p.waitForFunction(
    () =>
      Number(document.querySelector('.preview canvas').dataset.renderedFrame) >
      3,
  )
  await p.getByLabel('暂停预览', { exact: true }).click()
  await p.getByLabel('放大', { exact: true }).click()
  await p.screenshot({ path: 'dist/motion-library/gallery.png' })
  const staticIds = rows
    .filter((x) => new Set(x.frames).size === 1)
    .map((x) => x.id)
  const audio = rows.filter((x) => x.audio).map((x) => x.id)
  fs.writeFileSync(
    'dist/motion-library/gallery-report.json',
    JSON.stringify({ rows, errors, videos, staticIds, audio }, null, 2),
  )
  console.log(rows.length, { staticIds, audio, errors, videos })
  assert.equal(audio.length, 8)
  assert.deepEqual(errors, [])
  assert.deepEqual(videos, [])
  assert.deepEqual(staticIds, [])
} finally {
  await browser.close()
  await server.close()
}
