import fs from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { bundle, sha, catalog } from '../library.mjs'
const mod = { exports: {} }
new Function(
  'module',
  'require',
  bundle(
    "export {recipes,resolveRecipe} from './packages/core/src/editing/reuse/recipe';export {portFor} from './packages/core/src/editing/reuse/ports';export {motionSceneSchema} from './packages/core/src/editing/motion-schema'",
  ),
)(mod, createRequire(import.meta.url))
const { recipes, resolveRecipe, portFor, motionSceneSchema } = mod.exports
const pins = createRequire(import.meta.url)(
  '../../../packages/core/src/editing/reuse/port-lock.json',
)
const inventory = []
assert.deepEqual(new Set(recipes.keys()), new Set(catalog.keys()))
assert.equal(recipes.size, 374)
assert.equal(new Set([...catalog.values()].map((x) => x.familyId)).size, 335)
assert.equal(Object.keys(pins).length, 101)
assert.equal(resolveRecipe('MF1').durationFrames, 900)
assert.equal(resolveRecipe('MF2').durationFrames, 60)
let packs = 0,
  markers = 0,
  audio = 0
for (const id of recipes.keys()) {
  const scene = resolveRecipe(id)
  motionSceneSchema.parse(scene)
  const spec = portFor(id)
  const recipe = recipes.get(id)
  assert.equal(spec?.digest, pins[id]?.digest, id + ' version mismatch')
  inventory.push({
    id,
    family: catalog.get(id).familyId,
    version: recipe.version,
    digest: spec?.digest ?? null,
    frames: scene.durationFrames,
    track: recipe.track || null,
    renderer: spec
      ? spec.markers
        ? 'stage'
        : 'nested'
      : recipe.gl
        ? 'webgl'
        : 'canvas',
  })
  if (!spec) continue
  const file = (name) =>
    fs.readFileSync(
      join(homedir(), '.cutroom', 'motion-ports', spec.digest, name),
    )
  const manifest = file('manifest.json')
  assert.equal(sha(manifest), spec.digest, id)
  const { files, item } = JSON.parse(manifest)
  assert.equal(id, item.id)
  assert(
    Object.keys(files).some((f) => f.startsWith('source/')),
    id,
  )
  assert.equal(sha(file('poster.png')), spec.poster, id)
  for (const [name, hash] of Object.entries(files))
    assert.equal(sha(file(name)), hash, id + ' ' + name)
  const entry = files['play.mjs'] ? 'play.mjs' : 'play.js'
  assert.ok(files['index.html'] && files[entry], id + ' missing entry')
  assert.ok(
    file('index.html').toString().includes(entry),
    id + ' entry not loaded',
  )
  const player = file(entry).toString()
  for (const method of ['seek', 'playPort']) {
    assert.match(
      player,
      new RegExp('window\\.' + method + '\\s*='),
      id + ' missing ' + method,
    )
  }
  if (files['scene.json']) {
    const original = JSON.parse(file('scene.json')).objects[0].markers
    assert.deepEqual(scene.objects[0].markers, original, id)
    assert.deepEqual(
      recipes.get(id).events,
      original.map((m) => m.label),
      id,
    )
    markers++
  }
  if (spec.audio) {
    assert.equal(spec.track, files[spec.audio])
    audio++
  }
  assert(scene.objects[0].draw.includes(spec.digest), id)
  packs++
}
assert.equal(packs, 101)
assert.equal(markers, 37)
assert.equal(audio, 74)
const output = process.argv.indexOf('--inventory')
if (output !== -1) {
  fs.writeFileSync(
    process.argv[output + 1],
    JSON.stringify(inventory, null, 2) + '\n',
  )
}
console.log({ recipes: recipes.size, packs, audio })
