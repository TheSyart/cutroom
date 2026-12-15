// Check exported acceptance records without opening a production library or host.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pilot } from './library.mjs'
const dir = process.argv[2]
assert(dir, 'Provide a directory with exported acceptance records')
const read = (name) =>
  JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8'))
const records = read('native'),
  rebound = read('rebound')
assert.equal(records.length, 20)
const accepted = new Set()
for (const x of records) {
  assert.equal(x.receipt.sha256, x.sha)
  assert.equal(x.receipt.duration, 7)
  assert.equal(
    x.receipt.windows.flatMap((w) => w.tracks).reduce((n, t) => n + t.count, 0),
    210,
  )
  let good = true
  for (const evidence of [x.self, x.verdict]) {
    assert.equal(evidence.version, x.version)
    assert(new Set(evidence.observations).size >= 2)
    const s = evidence.scores
    assert.equal(s.length, 5)
    assert(s.every((n) => Number.isInteger(n) && n >= 0 && n <= 5))
    good &&=
      s.every((n) => n >= 3) &&
      s[3] >= 4 &&
      [25, 20, 15, 25, 15].reduce((sum, w, i) => sum + w * s[i], 0) >= 425
  }
  assert.equal(x.state === 'published', good)
  if (!good) continue
  assert(!accepted.has(x.version))
  accepted.add(x.version)
  const result = rebound[x.version]
  assert.equal(result.version, x.version)
  assert(result.frames > 2 && result.after === result.expectedRevision + 1)
}
assert(accepted.size >= 18)
assert.deepEqual(accepted, new Set(Object.keys(rebound)))
const negatives = readFileSync(join(dir, 'negative.txt'), 'utf8')
  .split('\n')
  .filter((l) => l.includes('negative archive control:'))
assert(new Set(negatives).size >= 20 && negatives.every((l) => l.includes('✓')))
const external = read('mcp')
for (const [mode, ids] of [
  ['ordinary', pilot],
  ['precision', pilot.slice(0, 4)],
]) {
  const trials = read(mode)
  assert.deepEqual(
    trials.map((t) => t.id),
    ids,
  )
  for (const [i, t] of trials.entries()) {
    const m = external.find((x) => x.name === t.id)
    assert(m.ok && m.detail.version === t.ref.version && t.frames > 2)
    if (mode === 'precision') assert.equal(t.generation, i)
  }
  const lookup = read('lookup-' + mode)
  assert(
    lookup.unchanged &&
      lookup.events.some((e) => e.success && e.args.mode === 'discover'),
  )
  const author = read('author-' + mode)
  const events = author.events.filter((e) => e.success)
  const chosen = events.find((e) => e.args.mode === 'prepare').args.decision
  assert(
    chosen.reason &&
      events.some(
        (e) =>
          e.comparison?.eligible.filter(Boolean).length >= 2 &&
          e.comparison.evidenceIds.includes(chosen.auditionId),
      ),
  )
  assert(
    !author.unchanged && events.some((e) => e.name === 'video_motion_finish'),
  )
}
const blind = read('blind')
assert.equal(blind.length, 20)
assert.equal(new Set(blind.map((row) => row.i)).size, 20)
assert(blind.every((x) => !x.review.errors.includes(x.newRow)))
const noninferior = blind.filter((x) =>
  [x.newRow, 'tie'].includes(x.review.winner),
).length
assert(noninferior >= 16)
assert.equal(read('packaged').exitCode, 0)
console.log({
  published: accepted.size,
  replayed: Object.keys(rebound).length,
  negativeControls: negatives.length,
  noninferior,
})
console.log(
  'Local checks only. No inference about paid APIs or end-to-end production cost.',
)
if (process.argv.includes('--closeout')) {
  const lifecycle = read('archive'),
    state = read('verified'),
    captions = read('captions')
  const actions = lifecycle.events.filter((e) => e.success)
  const nomination = JSON.parse(
    actions.find((e) => e.args.mode === 'nominate').text,
  )
  const withdrawal = JSON.parse(
    actions.find((e) => e.args.mode === 'withdraw').text,
  )
  assert.equal(nomination.state, 'waiting')
  assert.equal(nomination.sha, state.sha)
  assert.equal(nomination.version, state.waiting)
  assert.equal(withdrawal.state, 'withdrawn')
  assert.equal(
    JSON.parse(
      actions.find((e) => e.args.mode === 'archive_status').text,
    ).jobs.find((j) => j.id === withdrawal.jobId).version,
    state.prior,
  )
  assert(lifecycle.unchanged && state.removed && state.frames === 210)
  assert(
    accepted.has(state.prior) &&
      !accepted.has(state.waiting) &&
      state.remaining === accepted.size - 1,
  )
  assert.equal(captions.cues.length, 3)
  assert.equal(captions.frames.length, 6)
  for (const f of captions.frames)
    assert(
      captions.checks.overlap.some(
        (i) => i.code === 'subtitle_collision' && i.frame === f,
      ),
    )
  assert.deepEqual(captions.checks.safe, [])
  assert.equal(captions.decoded, 180)
  assert.equal(captions.gaps.length, 180)
  assert(Math.min(...captions.gaps) > 0)
  const { createHash } = await import('node:crypto')
  assert.equal(
    createHash('sha256')
      .update(readFileSync(join(dir, 'safe.mp4')))
      .digest('hex'),
    captions.sha256,
  )
  console.log('Archive, withdrawal and caption checks passed')
}
