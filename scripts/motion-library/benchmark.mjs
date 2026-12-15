import { bundle, read, catalog, recipe } from './library.mjs'
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync } from 'node:fs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cpus } from 'node:os'
import assert from 'node:assert/strict'
const mod = {}
new Function(
  'module',
  'require',
  bundle(
    "export {builtin,refresh} from './packages/core/src/editing/reuse/index';export {intent} from './packages/core/src/editing/reuse/contracts';export {rank} from './packages/core/src/editing/reuse/rank';export {resolveRecipe} from './packages/core/src/editing/reuse/recipe'",
  ),
)(mod, createRequire(import.meta.url))
const { builtin, refresh, intent, rank, resolveRecipe } = mod.exports
for (const id of catalog.keys())
  assert.deepEqual(resolveRecipe(id), recipe(id).scene)
const rows = JSON.parse(read('scripts/motion-library/retrieval-fixture.json'))
const samples = JSON.parse(
  read('scripts/motion-library/retrieval-samples.json'),
).map((x) => ({
  ref: { kind: x.kind, id: x.id, scope: 'personal', version: x.id },
  familyId: x.id,
  label: x.name,
  terms: x.purpose,
  actions: '',
  access: x.access,
  editable: false,
  engine: 'media',
}))
const entries = [...builtin, ...samples]
const results = rows.map((x) => {
  const q = intent.parse({ goal: x.query, kinds: x.kinds, avoid: x.avoid })
  const actual = rank(q, entries)
    .filter((h) => h.access === 'ready')
    .slice(0, 5)
    .map((h) => (x.group === 'id' ? h.ref.id : h.familyId))
  const expected = x.expected.map((id) =>
    x.group === 'id' ? id : (catalog.get(id)?.familyId ?? id),
  )
  const score = expected.length
    ? expected.filter((id) => actual.includes(id)).length / expected.length
    : Number(!actual.length)
  return { ...x, actual, score }
})
const hold = results.filter((x) => x.split === 'holdout' && x.expected.length)
const corpus = Array.from({ length: 10000 }, (_, i) => ({
  ...samples[i % samples.length],
  ref: { ...samples[i % samples.length].ref, id: String(i) },
  access: 'ready',
  familyId: String(i),
}))
const latency = [],
  root = mkdtempSync(join(tmpdir(), 'cr-index-'))
try {
  for (let j = 0; j < 201; j++) {
    const start = performance.now()
    refresh(root, corpus)
    rank(
      intent.parse({
        goal: j ? rows[j % rows.length].query : '轻微的扫过声',
        kinds: ['audio', 'image'],
      }),
      corpus,
    )
    latency.push(performance.now() - start)
  }
} finally {
  rmSync(root, { recursive: true, force: true })
}
const cold = latency.shift(),
  p95 = latency.sort((a, b) => a - b)[189]
const stats = {
  hardware: cpus()[0].model,
  cold,
  p95,
  hit: hold.filter((x) => x.score > 0).length / hold.length,
  recall: hold.reduce((sum, x) => sum + x.score, 0) / hold.length,
  none: results.filter((x) => !x.expected.length && x.score === 1).length,
  exact: results.filter((x) => x.group === 'id' && x.score === 1).length,
}
console.log(
  stats,
  results.filter((x) => x.score < 1).map((x) => x.group + ' ' + x.query),
)
mkdirSync('dist/reuse', { recursive: true })
writeFileSync(
  'dist/reuse/benchmark.json',
  JSON.stringify({ stats, results }, null, 2),
)
assert.ok(
  stats.hit >= 0.9 &&
    stats.recall >= 0.8 &&
    stats.none === 10 &&
    stats.exact === 10 &&
    cold <= 2000 &&
    p95 <= 300,
)
