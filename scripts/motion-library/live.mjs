import { recipe, available, catalog, bundle, read } from './library.mjs'
import fs from 'node:fs'
const dir = 'dist/motion-library/'
const js = read('desktop/src/main/motion-draw-program.ts')
  .split('export const motionDrawProgram = ')[1]
  .trim()
  .replace(/;$/, '')
const program = Function('MOTION_FPS', 'return ' + js)(30)
const three = bundle(
  "import * as THREE from './desktop/node_modules/three/build/three.module.js';window.THREE=THREE",
  'browser',
)
const gsap = read('desktop/node_modules/gsap/dist/gsap.min.js')
fs.writeFileSync(
  dir + 'runtime.js',
  gsap + '\n;' + three + '\n;window.paint=' + program,
)
fs.writeFileSync(
  dir + 'live.json',
  JSON.stringify(
    available.map((id) => {
      const track = 'skills/motion-director/recipes/' + id + '/beat.wav'
      return {
        ...recipe(id),
        audio: fs.existsSync(track)
          ? 'data:audio/wav;base64,' + fs.readFileSync(track).toString('base64')
          : undefined,
      }
    }),
  ),
)
fs.copyFileSync('scripts/motion-library/frame.html', dir + 'frame.html')
fs.copyFileSync('scripts/motion-library/live.js', dir + 'live.js')

fs.writeFileSync(
  dir + 'index.json',
  JSON.stringify(
    available.map((id) => ({
      ...catalog.get(id),
      story: recipe(id).scene.story,
    })),
  ),
)
