// Run only on trusted local project copies. Draw programs execute in a fresh,
// network-isolated Chromium context, never in Node or the review page.
import { chromium } from '@playwright/test'
import ts from 'typescript'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const [input, dest, ...args] = process.argv.slice(2)
if (!input || !dest)
  throw Error(
    'extract-three.mjs timeline.json NEW_DIRECTORY [--blend] [--frame=0]',
  )
const output = resolve(dest),
  project = JSON.parse(readFileSync(input, 'utf8'))
const frame = Number(args.find((x) => x.startsWith('--frame='))?.slice(8) ?? 0)
if (!Number.isSafeInteger(frame) || frame < 0) throw Error('invalid frame')
mkdirSync(output)
const hash = (x) => createHash('sha256').update(x).digest('hex')
function instrument(code) {
  const source = ts.createSourceFile(
    'draw.js',
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  )
  const points = []
  function visit(n) {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.name.text === 'render' &&
      n.arguments.length >= 2 &&
      ts.isIdentifier(n.arguments[0])
    ) {
      const arg = n.arguments[0]
      points.push([arg.getStart(source), arg.end])
    }
    ts.forEachChild(n, visit)
  }
  visit(source)
  for (const [a, b] of points.sort((x, y) => y[0] - x[0]))
    code =
      code.slice(0, a) +
      'window.__captureScene(' +
      code.slice(a, b) +
      ')' +
      code.slice(b)
  return code
}
const bundle = await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  entryPoints: ['three/addons/exporters/GLTFExporter.js'],
  bundle: true,
  globalName: 'CutroomGL',
  write: false,
})
const browser = await chromium.launch({
  channel: 'chrome',
  chromiumSandbox: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const manifest = { models: [], warnings: [] },
  seen = new Map()
try {
  for (const scene of project.motionScenes ?? []) {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      offline: true,
    })
    try {
      await page.route('**/*', (r) => r.abort())
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      await page.evaluate(() => {
        window.groups = new Map()
        window.__captureScene = (s) => {
          if (s?.isScene)
            s.traverse((o) => {
              if (!o.isGroup && !o.isObject3D) return
              if (
                o.isScene ||
                o.isCamera ||
                o.isLight ||
                (o.isMesh && o.parent?.isGroup)
              )
                return
              let count = 0
              o.traverse((x) => {
                if (x.isMesh) count++
              })
              if (count) window.groups.set(o, { count, name: o.name || o.type })
            })
          return s
        }
      })
      for (const obj of scene.objects) {
        if (!obj.draw) continue
        try {
          await page.evaluate(
            ({ code, frame }) =>
              new Function('frame', 'root', 'time', 't', code)(
                frame,
                document.createElement('div'),
                frame / 30,
                frame / 30,
              ),
            { code: instrument(obj.draw), frame },
          )
        } catch (e) {
          manifest.warnings.push([scene.id, obj.id, e.message.slice(0, 220)])
        }
      }
      const items = await page.evaluate(() =>
        Array.from(window.groups.values()),
      )
      for (const [i, item] of items.entries()) {
        try {
          const json = await page.evaluate((index) => {
            const o = [...window.groups.keys()][index].clone(true)
            o.position.set(0, 0, 0)
            o.quaternion.identity()
            o.scale.setScalar(1)
            o.visible = true
            o.updateMatrix()
            return JSON.stringify(o.toJSON())
          }, i)
          const names = new Map()
          const id = hash(
            json.replace(/[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/gi, (x) => {
              if (!names.has(x)) names.set(x, names.size)
              return 'id' + names.get(x)
            }),
          )
          const origin = { scene: scene.id, index: i, frame }
          if (seen.has(id)) {
            seen.get(id).origins.push(origin)
            continue
          }
          const row = { id, ...item, origins: [origin], source: id + '.mjs' }
          const code =
            '// Standalone Three.js component. Pass the host THREE namespace.\nexport async function createModel(THREE){return new THREE.ObjectLoader().parseAsync(' +
            json +
            ')}\n'
          writeFileSync(join(output, row.source), code, { flag: 'wx' })
          row.sourceSha256 = hash(code)
          seen.set(id, row)
          manifest.models.push(row)
          const glb = await page.evaluate(async (index) => {
            const o = [...window.groups.keys()][index].clone(true)
            o.position.set(0, 0, 0)
            o.quaternion.identity()
            o.scale.setScalar(1)
            o.visible = true
            o.traverse((n) => {
              if (n.pivot === undefined) n.pivot = null
            })
            const buf = await new window.CutroomGL.GLTFExporter().parseAsync(
              o,
              { binary: true, onlyVisible: false },
            )
            return await new Promise((ok, no) => {
              const f = new FileReader()
              f.onload = () => ok(f.result.split(',')[1])
              f.onerror = no
              f.readAsDataURL(new Blob([buf]))
            })
          }, i)
          const file = join(output, id + '.glb')
          writeFileSync(file, Buffer.from(glb, 'base64'), { flag: 'wx' })
          row.glb = id + '.glb'
          if (args.includes('--blend') || args.includes('--blend=' + id)) {
            execFileSync(
              'blender',
              [
                '-b',
                '--factory-startup',
                '--offline-mode',
                '--disable-autoexec',
                '--python-exit-code',
                '1',
                '-P',
                fileURLToPath(new URL('three-component.py', import.meta.url)),
                '--',
                file,
              ],
              { timeout: 60000 },
            )
            row.blend = id + '.blend'
          }
        } catch (e) {
          manifest.warnings.push([scene.id, i, e.message.slice(0, 220)])
        }
      }
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  writeFileSync(
    join(output, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  )
}
console.log({ models: seen.size, warnings: manifest.warnings.slice(0, 3) })
if (!seen.size || manifest.warnings.length) process.exitCode = 1
