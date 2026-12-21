import { allShots } from '../shot-library/catalog.mjs'
import { catalog, recipe, sha, dir } from './library.mjs'
import { ids, sourceFor } from './source.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const headers = [],
  items = []
for (const [id, info] of catalog) {
  const { meta, prelude, body, sourceFile, crafted } = sourceFor(id)
  if (!headers.includes(prelude)) headers.push(prelude)
  const file = dir + '/' + id + '/beat.wav'
  const {
    name,
    category,
    desc,
    fit,
    tags,
    scenes,
    useHint,
    palette,
    familyId,
    familyName,
    variant,
    ref,
  } = info
  items.push({
    id,
    name,
    category,
    desc,
    fit,
    tags,
    scenes,
    useHint,
    palette,
    familyId,
    familyName: familyName ?? '',
    variant: variant ?? '',
    ref,
    sourceFile,
    crafted: Boolean(crafted),
    ...(meta.referenceOnly ? { referenceOnly: true } : {}),
    events: meta.events,
    header: headers.indexOf(prelude),
    body,
    gl: prelude.includes('cm.webgl') || body.includes('cm.webgl'),
    track: fs.existsSync(file) ? sha(fs.readFileSync(file)) : '',
    version: recipe(id).sourceHash,
  })
}
assert.deepEqual(new Set(ids), new Set(catalog.keys()))
assert.deepEqual(
  [
    items.length,
    new Set(items.map((i) => i.familyId)).size,
    items.filter((i) => i.gl).length,
  ],
  [376, 337, 32],
)
assert.ok(
  items.every(
    (i) =>
      Array.isArray(i.tags) &&
      i.tags.length >= 3 &&
      Array.isArray(i.scenes) &&
      i.scenes.length >= 1 &&
      typeof i.useHint === 'string' &&
      i.useHint.trim().length > 0,
  ),
  'Every built-in motion style must include >=3 tags, >=1 scene preset, and a useHint',
)
const output = 'packages/core/src/editing/reuse/catalog.json'
const data = JSON.stringify({ headers, items }) + '\n'
// Built-in skill references must be explicitly linked. Keep this list in step
// with the winning source of each recipe when a drawing volume is split/renamed.
const skill = 'skills/motion-director/SKILL.md'
const current = fs.readFileSync(skill, 'utf8')
const block = /<!-- draw-volumes -->[\s\S]*?<!-- end-draw-volumes -->/
assert.ok(block.test(current), 'Missing draw volume markers in ' + skill)
const links = [
  ...new Set(items.filter((i) => i.crafted).map((i) => i.sourceFile)),
]
  .sort()
  .map((path) => {
    const name = /^references\/draw-crafted\/([\w-]+)\.md$/.exec(path)?.[1]
    assert.ok(name, 'Invalid drawing reference: ' + path)
    return '[' + name + '](' + path + ')'
  })
  .join(' · ')
const linked = current.replace(
  block,
  '<!-- draw-volumes -->\n\n' + links + '\n\n<!-- end-draw-volumes -->',
)
const shotPath = 'packages/core/src/editing/reuse/shots.json'
const shotData = JSON.stringify(allShots, null, 2) + '\n'
if (process.argv.includes('--check')) {
  assert.equal(fs.readFileSync(shotPath, 'utf8'), shotData, 'Stale shot index')
  assert.ok(
    data === fs.readFileSync(output, 'utf8') && current === linked,
    'Run node scripts/motion-library/build-index.mjs',
  )
} else {
  fs.writeFileSync(shotPath, shotData)
  fs.writeFileSync(output, data)
  if (current !== linked) fs.writeFileSync(skill, linked)
}
