import { read, recipe, sha, pilot, available, catalog } from './library.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export function check(ids, root = 'dist/motion-library/') {
  const decode = JSON.parse(read(root + 'decode-report.json'))
  const reviews = JSON.parse(read(root + 'independent.json'))
  const seen = new Set(),
    failures = []
  for (const id of ids) {
    try {
      const pack = JSON.parse(read(root + id + '.json'))
      const fresh = recipe(id)
      const reviewer = reviews[id]
      const video = sha(fs.readFileSync(root + id + '.mp4'))
      assert.equal(video, pack.videoHash, 'wrong media')
      assert.equal(
        pack.posterHash,
        sha(fs.readFileSync(root + id + '.webp')),
        'wrong poster',
      )
      assert.ok(!seen.has(video), 'duplicate')
      seen.add(video)
      assert.equal(fresh.sourceHash, pack.sourceHash, 'stale source')
      assert.deepEqual(pack.scene, fresh.scene, 'embedded scene differs')
      assert.equal(decode.files[id].sha256, video, 'stale decode')
      assert.equal(decode.files[id].frames, pack.scene.durationFrames)
      assert.equal(reviewer?.sha256, video, 'review missing or stale')
      assert.ok(
        reviewer.passed === true &&
          reviewer.method &&
          reviewer.opinion &&
          reviewer.seconds?.length >= 3,
        'review incomplete or failed',
      )
      assert.equal(new Set(pack.original).size, 3)
      assert.notDeepEqual(pack.original, pack.changed)
    } catch (e) {
      failures.push([id, e.message.split('\n')[0]])
    }
  }
  const flags = decode.pairs.filter(
    (p) => p.alert && ids.includes(p.a) && ids.includes(p.b),
  )
  return {
    total: ids.length,
    passed: ids.length - failures.length,
    failures,
    flags,
  }
}
if (import.meta.main) {
  const result = check(
    process.argv.includes('--all')
      ? [...catalog.keys()]
      : process.argv.includes('--available')
        ? available
        : pilot,
  )
  console.log(
    JSON.stringify(
      { ...result, failures: result.failures.slice(0, 8) },
      null,
      2,
    ),
  )
  if (result.failures.length || result.flags.length) process.exitCode = 1
}
