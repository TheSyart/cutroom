// Run with node desktop/tests/electron/motion/part-discovery.mjs [timeline.json].
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import electron from 'electron'
import { build } from 'esbuild'
import { _electron } from 'playwright-core'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const fixture = {
  durationFrames: 60,
  objects: [
    {
      id: '仪表',
      html: `<svg><defs><g id="unused"/></defs><g id="3d-wheel" aria-label="表盘"/>
      <path data-motion-part="needle" aria-label="指针"/><g id="刻度"/>
      <circle class="particle"/><circle class="particle"/><g id="ambiguous"/><g id="ambiguous"/></svg>`,
    },
  ],
}
const scenes = [fixture]
if (process.argv[2])
  scenes.push(
    ...JSON.parse(await readFile(process.argv[2], 'utf8')).motionScenes,
  )
const source = join(desktop, '../packages/core/src/editing/motion-parts.ts')
async function bundle(platform) {
  return build({
    entryPoints: [source],
    bundle: true,
    write: false,
    metafile: true,
    platform,
    ...(platform === 'browser'
      ? { format: 'iife', globalName: 'MotionParts' }
      : { format: 'esm' }),
  })
}
const [node, browser] = await Promise.all([bundle('node'), bundle('browser')])
assert(
  Object.keys(node.metafile.inputs).some((file) => file.includes('/parse5/')),
)
assert(
  !Object.keys(browser.metafile.inputs).some((file) =>
    file.includes('/parse5/'),
  ),
)
const { motionVisualParts } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(node.outputFiles[0].contents).toString('base64')
)
const expected = scenes.flatMap((scene) =>
  scene.objects.map((object) => motionVisualParts(object, scene)),
)
assert.deepEqual(
  expected[0].map((part) => part.id),
  ['3d-wheel', 'needle', '刻度'],
)

const state = await mkdtemp(join(tmpdir(), 'cutroom-svg-parity-'))
let app
try {
  const main = join(state, 'main.cjs')
  await writeFile(
    main,
    `const {app,BrowserWindow} = require('electron');
    app.whenReady().then(async () => {
      global.win = new BrowserWindow({show:false, webPreferences:{sandbox:true,contextIsolation:true}})
      await global.win.loadURL('about:blank')
    });`,
  )
  app = await _electron.launch({
    executablePath: electron,
    args: [main, '--user-data-dir=' + state],
  })
  const page = await app.firstWindow()
  await page.addScriptTag({ content: browser.outputFiles[0].text })
  const actual = await page.evaluate(
    (scenes) =>
      scenes.flatMap((scene) =>
        scene.objects.map((object) => {
          const parts = window.MotionParts.motionVisualParts(object, scene)
          const template = document.createElement('template')
          template.innerHTML = object.html
          for (const part of parts) {
            if (template.content.querySelectorAll(part.selector).length !== 1)
              throw new Error(object.id + ' / ' + part.selector)
          }
          return parts
        }),
      ),
    scenes,
  )
  assert.deepEqual(actual, expected)
  console.log(
    JSON.stringify(
      {
        electron: await app.evaluate(() => process.versions.electron),
        scenes: scenes.length,
        objects: actual.length,
        parts: actual.flat().length,
        nodeAndBrowserEqual: true,
        uniqueDomTargets: true,
        browserIncludesParse5: false,
      },
      null,
      2,
    ),
  )
} finally {
  try {
    await app?.close()
  } finally {
    await rm(state, { recursive: true, force: true })
  }
}
