// Exercise real reviewed packages in a disposable snapshot. Never edit the source ledger.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  published,
  transition,
} from '../../packages/core/src/editing/reuse/jobs'
import { prepare } from '../../packages/core/src/editing/reuse/instance'
import {
  bindings,
  intent,
} from '../../packages/core/src/editing/reuse/contracts'
import { motionSceneSchema } from '../../packages/core/src/editing/motion-schema'
import { hash } from '../../packages/core/src/editing/reuse/recipe'
import type { Scope } from '../../packages/core/src/editing/reuse/discover'
const { DatabaseSync } = createRequire(import.meta.url)(
  'node:sqlite',
) as typeof import('node:sqlite')
const state = realpathSync(process.env.CR_STATE!)
const prefix = resolve('dist/reuse-qa/objects-v2') + '/'
assert(
  state.startsWith(prefix) &&
    /^audit-0-[a-zA-Z0-9]+$/.test(state.slice(prefix.length)),
)
process.env.CUTROOM_DATA_DIR = state
delete process.env.CUTROOM_REUSE_PUBLISH
const root = mkdtempSync(resolve('dist/reuse-qa/withdraw-'))
const src = new DatabaseSync(join(state, 'library/reuse-v1/ledger.sqlite'), {
  readOnly: true,
})
src.prepare('VACUUM INTO ?').run(join(root, 'ledger.sqlite'))
src.close()
const db = new DatabaseSync(join(root, 'ledger.sqlite'), { readOnly: true })
const ctx = {
  library: { reuseRoot: root },
  snap: { project: { revision: 1, assets: [] } },
} as unknown as Scope
const b = bindings.parse({ subject: '复验', durationMs: 6500 })
const q = intent.parse({ goal: '可替换主体动效' })
const original = published(root)
assert(original.length)
const count = () => Number(db.prepare('SELECT COUNT(*) AS n FROM log').get()!.n)
const initial = count()
const rows = []
for (const { ref } of original) {
  const job = db
    .prepare("SELECT owner,id FROM jobs WHERE version=? AND state='published'")
    .get(ref.version)!
  const scene = prepare(ctx, ref, b, q)
  const path = join(root, ref.version + '.json')
  writeFileSync(path, JSON.stringify(scene))
  const saved = hash(readFileSync(path))
  const change = (mode: 'withdraw' | 'restore') =>
    transition(root, String(job.owner), String(job.id), mode)
  change('withdraw')
  assert(!published(root).some((e) => e.ref.version === ref.version))
  assert.throws(() => prepare(ctx, ref, b, q), { code: 'rights_blocked' })
  const prior = motionSceneSchema.parse(JSON.parse(readFileSync(path, 'utf8')))
  assert.equal(prior.durationFrames, 195)
  assert.equal(hash(readFileSync(path)), saved)
  change('restore')
  assert.equal(JSON.stringify(prepare(ctx, ref, b, q)), JSON.stringify(scene))
  rows.push({ version: ref.version, saved })
}
assert.equal(count() - initial, 2 * rows.length)
db.close()
writeFileSync(join(root, 'withdrawal.json'), JSON.stringify(rows, null, 2))
console.log(join(root, 'withdrawal.json'))
