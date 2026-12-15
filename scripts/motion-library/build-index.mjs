import { catalog, recipe, sha, dir } from './library.mjs'
import { ids, sourceFor } from './source.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const headers = [],
  items = []
for (const [id, info] of catalog) {
  const { meta, prelude, body } = sourceFor(id)
  if (!headers.includes(prelude)) headers.push(prelude)
  const file = dir + '/' + id + '/beat.wav'
  const {
    name,
    category,
    desc,
    fit,
    tags,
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
    familyId,
    familyName: familyName ?? '',
    variant: variant ?? '',
    ref,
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
  [372, 333, 31],
)
const output = 'packages/core/src/editing/reuse/catalog.json'
const data = JSON.stringify({ headers, items }) + '\n'
if (process.argv.includes('--check'))
  assert.ok(
    data === fs.readFileSync(output, 'utf8'),
    'Run node scripts/motion-library/build-index.mjs',
  )
else fs.writeFileSync(output, data)
