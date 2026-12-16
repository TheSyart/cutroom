import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { bundle, recipe } from '../library.mjs'
const require = createRequire(import.meta.url)
const pins = require('../../../packages/core/src/editing/reuse/port-lock.json')
const code = bundle(
  "export {recipes, resolveRecipe, recipeFrames} from './packages/core/src/editing/reuse/recipe'; export {listMotionPorts} from './packages/core/src/editing/reuse/ports'",
)
function load(home) {
  const mod = { exports: {} }
  new Function('module', 'require', 'console', code)(
    mod,
    (name) =>
      name === 'node:os'
        ? { ...require(name), homedir: () => home }
        : require(name),
    { warn() {} },
  )
  return mod.exports
}
test('a clean profile retains every self-contained recipe and timing', () => {
  const home = mkdtempSync(join(tmpdir(), 'motion-bare-'))
  try {
    const core = load(home)
    assert.deepEqual(core.listMotionPorts(), {})
    assert.equal(core.recipes.size, 374)
    assert.equal(core.recipeFrames('MF1'), 900)
    assert.equal(core.recipeFrames('MF2'), 60)
    for (const id of Object.keys(pins)) {
      assert.deepEqual(core.resolveRecipe(id), recipe(id).scene)
    }
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
test('an unverified manifest cannot replace a built-in scene', () => {
  const home = mkdtempSync(join(tmpdir(), 'motion-invalid-'))
  try {
    const root = join(home, '.cutroom', 'motion-ports', pins.A5.digest)
    mkdirSync(root, { recursive: true })
    writeFileSync(
      join(root, 'manifest.json'),
      JSON.stringify({
        item: { id: 'A5' },
        duration: 7,
        files: {},
        publish: false,
      }),
    )
    const core = load(home)
    assert.deepEqual(core.listMotionPorts(), {})
    assert.deepEqual(core.resolveRecipe('A5'), recipe('A5').scene)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
