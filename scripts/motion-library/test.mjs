import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog, recipe, pilot } from './library.mjs'
test('catalog', () => {
  assert.equal(catalog.size, 376)
  assert.equal(new Set([...catalog.values()].map((s) => s.familyId)).size, 337)
  assert.notEqual(catalog.get('K20').familyId, catalog.get('Z5').familyId)
  assert.equal(catalog.get('M1').familyId, catalog.get('X29').familyId)
  assert.throws(() => recipe('../M1'))
})
test('pilot', () => {
  assert.equal(new Set(pilot).size, 16)
  for (const id of pilot) {
    const r = recipe(id)
    assert.equal(r.scene.id, id)
    assert.equal(r.scene.objects.length, 1)
    assert.notEqual(
      r.scene.objects[0].draw,
      recipe(id, { speed: 1.1, zoom: 1.06 }).scene.objects[0].draw,
    )
    assert.throws(() => recipe(id, { zoom: -1 }))
  }
})
import { bundle, read } from './library.mjs'
import { sourceFor, ids, localizeDrawing } from './source.mjs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
test('all published draw sources resolve through built-in skill and external plugin', async () => {
  const core = {}
  new Function(
    'module',
    'require',
    bundle(
      "export {readResolvedSkillReference} from './packages/core/src/skills/reference-reader';export {compileExternalSkillsFiles} from './packages/core/src/bridge/external-plugin-compiler'",
    ),
  )(core, createRequire(import.meta.url))
  const root = resolve('skills/motion-director')
  const skill = { source: 'builtin', root, content: read(root + '/SKILL.md') }
  const ref = 'references/draw.md'
  const pack = core.exports.compileExternalSkillsFiles(resolve('skills'))
  const copy = pack.files.find(
    (x) => x.relativePath === 'skills/cutroom-motion-director/' + ref,
  )
  assert.equal(copy?.content, read(root + '/' + ref))
  assert.deepEqual(new Set(ids), new Set(catalog.keys()))
  for (const id of ids) {
    const { sourceFile, body, template, crafted, meta } = sourceFor(id)
    const result = await core.exports.readResolvedSkillReference(
      skill,
      sourceFile + '#' + id,
    )
    const bundled = pack.files.find(
      (x) => x.relativePath === 'skills/cutroom-motion-director/' + sourceFile,
    )
    assert.ok(bundled?.content.includes(template), id + ' missing from plugin')
    assert.ok(result.includes(template), id)
    assert.doesNotMatch(result, /\p{Script=Han}/u)
    const dataPath = 'data/' + (crafted ? 'crafted' : 'draw') + '.zh-CN.json'
    const locale = await core.exports.readResolvedSkillReference(
      skill,
      dataPath + '#' + id,
    )
    const data = JSON.parse(locale).data
    assert.equal(localizeDrawing(id, template, data), body)
    assert.deepEqual(
      meta.events,
      meta.events.map((_, i) => data['beat' + (i + 1)]),
    )
    assert.deepEqual(
      JSON.parse(
        pack.files.find(
          (x) =>
            x.relativePath === 'skills/cutroom-motion-director/' + dataPath,
        ).content,
      )[id],
      data,
    )
    const { scene } = recipe(id)
    assert.equal(scene.id, id)
    new Function('root', 't', 'frame', 'gsap', 'cm', scene.objects[0].draw)
  }
})
test('Scenes retain native duration and cue points', () => {
  for (const [id, frames, beats] of [
    ['MF1', 900, [0, 150, 480]],
    ['MF2', 60, [0, 15, 31]],
    ['EV1', 270, [0, 114, 196]],
    ['EV2', 360, [0, 65, 274]],
    ['IH1', 180, [0, 60, 120]],
  ]) {
    const { scene } = recipe(id)
    assert.equal(scene.durationFrames, frames)
    assert.deepEqual(
      scene.objects[0].markers.map((m) => m.frame),
      beats,
    )
  }
})

test('Drawing tokens accept only literal glyph runs', () => {
  assert.throws(() => localizeDrawing('bad', '@{t1}', {}))
  assert.throws(() => localizeDrawing('bad', '@{t1}', { t1: "';run()//" }))
})
