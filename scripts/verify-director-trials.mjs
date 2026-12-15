// Verify an offline, randomized director comparison without executing submitted sources.
// Usage: node scripts/verify-director-trials.mjs DIRECTORY [replication]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2])
if (process.argv[3] === 'panel') {
  const { fileURLToPath } = await import('node:url')
  const script = fileURLToPath(
    new URL('./verify-director-panel.ts', import.meta.url),
  )
  const runner = fileURLToPath(
    new URL('../node_modules/vite-node/vite-node.mjs', import.meta.url),
  )
  execFileSync(
    process.execPath,
    [runner, script, '--', root, process.argv[4] ?? ''],
    { stdio: 'inherit' },
  )
  process.exit(0)
}
const replication = process.argv[3] === 'replication'
const rounds = replication ? 1 : 3
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const hash = (path) =>
  createHash('sha256')
    .update(readFileSync(join(root, path)))
    .digest('hex')
const protocol = read('sealed/protocol.json')
for (const key of [
  'trials.py',
  'old.txt',
  'new.txt',
  'rubric.json',
  'paint.mjs',
])
  assert.ok(protocol[key])
for (const [file, digest] of Object.entries(protocol)) {
  assert.match(file, /^[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/)
  assert.equal(hash(file), digest, file)
}
const topics = read('sealed/briefs.json')
assert.deepEqual(topics, read('calls/setter/valid.json').topics)
assert.equal(topics.length, replication ? 3 : 6)
const orders = read('sealed/assign.json')
assert.equal(Object.keys(orders).length, topics.length * rounds)
const used = new Set(),
  films = new Set()
const pairs = []
for (const [i, topic] of topics.entries()) {
  assert.equal(
    topic.genre,
    ['product', 'knowledge', 'emotion'][Math.floor(i / (replication ? 1 : 2))],
  )
  for (let r = 1; r <= rounds; r++) {
    const key = i + 1 + '-' + r
    const { left, blindId } = orders[key]
    assert.ok(['old', 'new'].includes(left))
    assert.match(blindId, /^[a-f0-9]{16}$/)
    assert.ok(!used.has(blindId))
    used.add(blindId)
    const base = 'review/' + blindId + '/'
    const { blind, informed, media } = read(base + 'result.json')
    assert.deepEqual(blind, read('calls/' + blindId + '-blind/valid.json'))
    assert.deepEqual(
      informed,
      read('calls/' + blindId + '-informed/valid.json'),
    )
    assert.ok(['A', 'B', 'tie', 'neither', 'unknown'].includes(informed.winner))
    const prompt = readFileSync(
      join(root, 'calls', blindId + '-blind/input.txt'),
      'utf8',
    )
    for (const phrase of [topic.goal, topic.audience, ...topic.facts])
      assert.ok(!prompt.includes(phrase))
    const after = readFileSync(
      join(root, 'calls', blindId + '-informed/input.txt'),
      'utf8',
    )
    const annotation = JSON.parse(after.trim().split('\n').at(-1))
    assert.deepEqual(annotation.blind, blind)
    assert.deepEqual(annotation.brief, topic)
    const row = {
      key,
      topic: i + 1,
      round: r,
      winner: informed.winner,
      reason: informed.reason,
    }
    for (const [j, letter] of ['A', 'B'].entries()) {
      const side = j === 0 ? left : left === 'old' ? 'new' : 'old'
      const prefix = 'films/' + key + '-' + side + '/'
      const source = read(prefix + 'pass.json')
      assert.deepEqual(
        read('calls/' + key + '-' + side + '/valid.json'),
        read(prefix + (source.recovered ? 'first' : 'A') + '.json'),
      )
      assert.equal(hash(prefix + 'A.json'), source.source)
      assert.equal(hash(prefix + 'take.mp4'), source.film)
      assert.ok(!films.has(source.film))
      films.add(source.film)
      assert.equal(media[j].mp4, source.film)
      assert.equal(hash(prefix + 'contact.jpg'), media[j].contact)
      assert.equal(hash(base + letter + '.jpg'), media[j].contact)
      const path = join(root, prefix + 'take.mp4')
      const probe = JSON.parse(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,width,height,nb_frames,r_frame_rate,duration',
          '-of',
          'json',
          path,
        ]),
      )
      const video = probe.streams.find((s) => s.codec_type === 'video')
      const sound = probe.streams.find((s) => s.codec_type === 'audio')
      assert.ok(
        video &&
          sound &&
          Math.abs(Number(video.duration) - 12) < 0.04 &&
          Math.abs(Number(sound.duration) - 12) < 0.05,
      )
      assert.equal(video.r_frame_rate, '30/1')
      assert.equal(Number(video.nb_frames), 360)
      execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-xerror',
          '-i',
          path,
          '-map',
          '0:v:0',
          '-map',
          '0:a:0',
          '-f',
          'null',
          '-',
        ],
        { timeout: 45000 },
      )
      assert.equal(typeof informed[letter].understood, 'boolean')
      assert.ok(Array.isArray(informed[letter].errors))
      row[side] = {
        ...informed[letter],
        blind: blind[letter],
        file: prefix + 'take.mp4',
        sha256: source.film,
        firstRender: !source.recovered,
      }
      if (informed.winner === letter) row.winner = side
    }
    pairs.push(row)
  }
}
function count(items, fn) {
  return items.filter(fn).length
}
const byTopic = topics.map((_, i) => {
  const group = pairs.filter((r) => r.topic === i + 1)
  const wins = count(group, (p) => p.winner === 'new')
  const factualErrors = group.flatMap((p) => p.new.errors).length
  return {
    topic: i + 1,
    wins,
    losses: count(group, (p) => p.winner === 'old'),
    factualErrors,
    relativeGate: replication ? null : wins >= 2 && factualErrors === 0,
  }
})
const totals = Object.fromEntries(
  ['old', 'new'].map((side) => [
    side,
    {
      wins: count(pairs, (p) => p.winner === side),
      understood: count(pairs, (p) => p[side].understood),
      firstRender: count(pairs, (p) => p[side].firstRender),
      flaggedErrors: pairs.flatMap((p) => p[side].errors).length,
    },
  ]),
)
console.log(
  JSON.stringify(
    {
      protocol,
      coverage: 'silent contact sheets at 2 fps',
      benchmark: 'unverified',
      replication,
      totals,
      byTopic,
      topics,
      pairs,
    },
    null,
    2,
  ),
)
