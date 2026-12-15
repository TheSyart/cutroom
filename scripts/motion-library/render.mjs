import { chromium } from '../../desktop/node_modules/playwright/index.mjs'
import {
  recipe,
  read,
  sha,
  bundle,
  pilot,
  available,
  renderMotionLayer,
} from './library.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const out = 'dist/motion-library'
fs.mkdirSync(out, { recursive: true })
const three = bundle(
  "import * as THREE from './desktop/node_modules/three/build/three.module.js';window.THREE=THREE",
  'browser',
)
const program = read('desktop/src/main/motion-draw-program.ts')
  .split('export const motionDrawProgram = ')[1]
  .trim()
  .replace(/;$/, '')
const draw = Function('MOTION_FPS', 'return ' + program)(30)
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const ff = (...args) =>
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args])
try {
  for (const id of process.argv.includes('--all')
    ? available
    : process.argv.length > 2
      ? process.argv.slice(2)
      : pilot) {
    const r = recipe(id),
      base = out + '/' + id
    const page = await browser.newPage({ offline: true })
    try {
      await page.setContent(
        '<svg id="scene-defs-host"></svg><div id="stage"></div>',
      )
      await page.addScriptTag({
        path: 'desktop/node_modules/gsap/dist/gsap.min.js',
      })
      if (r.scene.objects[0].draw.includes('cm.webgl'))
        await page.addScriptTag({ content: three })
      const setup = async (scene) =>
        page.evaluate(
          ({ draw, scene }) =>
            (0, eval)(draw)(scene.objects, {
              width: 1920,
              height: 1080,
              duration: 6,
              zones: {},
              background: '#fff',
              mode: scene.mode,
            }),
          { draw, scene },
        )
      await setup(r.scene)
      const capture = async (frame) =>
        Buffer.from(
          await page.evaluate(async (f) => {
            await window.drawCutroomFrame(f)
            return document
              .querySelector('#stage canvas')
              .toDataURL()
              .split(',')[1]
          }, frame),
          'base64',
        )
      const shots = [25, 81, 144]
      const hashes = async () => {
        const a = []
        for (const f of shots) a.push(sha(await capture(f)))
        return a
      }
      const original = await hashes()
      if (
        new Set(original).size !== 3 ||
        String(original) !== String(await hashes())
      )
        throw Error('static or nondeterministic ' + id)
      await setup(recipe(id, { speed: 0.85, zoom: 1.06 }).scene)
      const changed = await hashes()
      if (changed.every((v, i) => v === original[i]))
        throw Error('parameters ignored')
      await setup(r.scene)
      console.log('rendering', id)
      await renderMotionLayer(r.scene, base + '.mov', 'ffmpeg', (_, frame) =>
        capture(frame),
      )
      const track = 'skills/motion-director/recipes/' + id + '/beat.wav'
      const audio = fs.existsSync(track) ? ['-i', track, '-c:a', 'aac'] : []
      ff(
        '-i',
        base + '.mov',
        ...audio,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        base + '.tmp.mp4',
      )
      ff(
        '-ss',
        '4.6',
        '-i',
        base + '.tmp.mp4',
        '-frames:v',
        '1',
        '-vf',
        'scale=640:360',
        base + '.webp',
      )
      fs.renameSync(base + '.tmp.mp4', base + '.mp4')
      fs.writeFileSync(
        base + '.json',
        JSON.stringify(
          {
            ...r,
            original,
            changed,
            videoHash: sha(fs.readFileSync(base + '.mp4')),
            posterHash: sha(fs.readFileSync(base + '.webp')),
          },
          null,
          2,
        ),
      )
      console.log('done', id)
    } finally {
      await page.close()
      fs.rmSync(base + '.mov', { force: true })
    }
  }
} finally {
  await browser.close()
}
