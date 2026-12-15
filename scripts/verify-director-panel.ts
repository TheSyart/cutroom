// Offline audit of sealed panel trials. No submitted project code is loaded.
// Usage: vite-node scripts/verify-director-panel.ts -- DIRECTORY TRUSTED_PROTOCOL_SHA256
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { realpathSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { z } from 'zod'
import {
  reviewLedgerSchema,
  digest,
} from '../packages/core/src/editing/review/task-schema'
import { standards } from '../packages/core/src/editing/review/creative-schema'
import { panelDecision } from '../packages/core/src/editing/review/panel'
const sha = z.string().regex(/^[a-f0-9]{64}$/)
const text = z.string().trim().min(1)
const asset = z.strictObject({ path: text, sha256: sha })
const entry = z.strictObject({
  batch: z.union([z.literal(1), z.literal(2)]),
  topic: sha,
  length: z.enum(['short', 'medium', 'long']),
  run: z.number().int().min(1).max(3),
  protocol: sha,
  project: z.uuid(),
  creativeSession: text,
  model: text,
  requests: asset,
  ledger: asset,
  first: asset,
  final: asset,
  version: z.uuid(),
  costUsd: z.number().nonnegative().nullable(),
  elapsedSeconds: z.number().positive(),
})
const plan = z.strictObject({
  build: sha,
  skills: sha,
  standards: sha,
  budget: sha,
  judges: z.array(z.strictObject({ model: text, calibration: sha })).min(1),
  references: z.array(sha).min(1),
  creators: z.array(text).min(1),
  exclusions: z.array(sha),
})
const slots = {
  short: [15, 30, 2],
  medium: [40, 65, 3],
  long: [90, 150, 1],
} as const
const args = process.argv.slice(2).filter((a) => a !== '--')
assert.equal(args.length, 2, 'Expected directory and frozen protocol digest')
const root = realpathSync(args[0]!)
function local(file: string) {
  const p = realpathSync(resolve(root, file))
  assert(p.startsWith(root + sep), 'outside trial directory')
  return p
}
const hash = (p: string) =>
  createHash('sha256').update(readFileSync(p)).digest('hex')
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
function verify(a: z.infer<typeof asset>) {
  const p = local(a.path)
  assert.equal(hash(p), a.sha256, a.path)
  return p
}
const protocol = local('protocol.json')
assert.equal(hash(protocol), sha.parse(args[1]))
const frozen = plan.parse(json(protocol))
const runs = z
  .array(entry)
  .length(36)
  .parse(json(local('runs.json')))
const unique = new Set<string>()
function once(id: string) {
  assert(!unique.has(id), 'reused ' + id)
  unique.add(id)
}
const topics = new Map<string, Set<number>>(),
  groups = new Map<string, string>()
const totals: Record<string, number> = {}
const checked = []
for (const r of runs) {
  const group = r.batch + '-' + r.length
  assert.equal(r.protocol, args[1])
  assert(frozen.creators.includes(r.model))
  assert(!frozen.exclusions.includes(r.topic))
  if (!groups.has(r.topic)) groups.set(r.topic, group)
  assert.equal(
    groups.get(r.topic),
    group,
    'topic reused across batches or lengths',
  )
  const attempts = topics.get(r.topic) ?? new Set<number>()
  assert(!attempts.has(r.run))
  attempts.add(r.run)
  topics.set(r.topic, attempts)
  once(r.project)
  once(r.creativeSession)
  once(r.final.sha256)
  once(r.version)
  once(r.requests.sha256)
  const calls = z
    .array(
      z.object({ model: text, session: text, input: asset, output: asset }),
    )
    .min(1)
    .parse(json(verify(r.requests)))
  assert(
    calls.some((c) => c.session === r.creativeSession && c.model === r.model),
  )
  for (const c of calls) {
    verify(c.input)
    verify(c.output)
  }
  const ledger = reviewLedgerSchema.parse(json(verify(r.ledger)))
  const task = ledger.tasks.find((t) => t.taskId === ledger.active)
  assert(
    task?.approved &&
      !task.pending &&
      task.creative?.brief.acceptance === 'panel',
  )
  const state = task.creative
  assert(state.brief.intent?.length)
  assert.equal(state.standardId, digest(standards(state.brief)))
  assert(
    state.brief.references?.some(
      (ref) =>
        ref.assetId && ref.sha256 && frozen.references.includes(ref.sha256),
    ),
  )
  const edition = task.versions.find((v) => v.versionId === r.version)
  assert(
    edition?.stage === 'final' && !edition.reviewRange && !edition.qc.length,
  )
  assert.equal(edition.sha256, r.final.sha256)
  assert.equal(edition.directionVersion, task.directionVersion)
  assert(
    task.deliveries.some(
      (d) => d.versionId === r.version && d.status === 'delivered',
    ),
  )
  assert(
    state.history.some(
      (h) => h.decision.kind === 'compare' && h.decision.winner,
    ),
  )
  const initial = task.versions
    .filter((v) => v.stage === 'final')
    .sort((a, b) => a.createdAt - b.createdAt)[0]
  assert.equal(initial?.sha256, r.first.sha256)
  verify(r.first)
  const vote = panelDecision(state, edition)
  assert.equal(vote.outcome, 'meets', vote.reason)
  for (const a of edition.assessments ?? []) {
    const receipt = a.evidence?.panel?.receipt
    if (!receipt) continue
    once(receipt.sessionId)
    if (a.evidence?.phase === 'blind') once(receipt.viewer)
    assert(
      frozen.judges.some(
        (j) =>
          j.model === receipt.model && j.calibration === receipt.calibration,
      ),
    )
    assert(
      calls.some(
        (c) => c.model === receipt.model && c.session === receipt.sessionId,
      ),
    )
  }
  const movie = verify(r.final)
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-protocol_whitelist',
        'file,pipe',
        '-show_entries',
        'stream=codec_type,duration:format=duration',
        '-of',
        'json',
        movie,
      ],
      { encoding: 'utf8' },
    ),
  )
  const duration = Number(probe.format.duration),
    [min, max] = slots[r.length]
  assert(
    duration >= min - 0.001 &&
      duration <= max + 0.001 &&
      Math.abs(duration - edition.duration) < 0.05,
  )
  for (const kind of ['video', 'audio'])
    assert(
      probe.streams.some(
        (s: { codec_type: string; duration: string }) =>
          s.codec_type === kind &&
          Math.abs(Number(s.duration) - duration) < 0.05,
      ),
    )
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-xerror',
    '-protocol_whitelist',
    'file,pipe',
    '-i',
    movie,
    '-map',
    '0:v:0',
    '-map',
    '0:a:0',
    '-f',
    'null',
    '-',
  ])
  totals[group] = (totals[group] ?? 0) + 1
  checked.push({
    batch: r.batch,
    topic: r.topic,
    run: r.run,
    duration,
    votes: vote.votes,
    edits: state.revisionCount,
    first: r.first.sha256 === r.final.sha256,
    costUsd: r.costUsd,
    elapsedSeconds: r.elapsedSeconds,
  })
}
assert.equal(topics.size, 12)
for (const set of topics.values()) assert.equal(set.size, 3)
for (const batch of [1, 2])
  for (const [length, [, , n]] of Object.entries(slots))
    assert.equal(totals[batch + '-' + length], n * 3)
console.log(
  JSON.stringify({ verified: checked.length, totals, checked }, null, 2),
)
