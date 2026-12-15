import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  realpathSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  ownerId,
  published,
  status,
} from '../../packages/core/src/editing/reuse/jobs'
import { extract } from '../../packages/core/src/editing/reuse/extract'
import { hash } from '../../packages/core/src/editing/reuse/recipe'
import type { ResourceCandidates } from '../../packages/core/src/media/resource-candidates'

export function archiveFixture(path: string, ledger: string) {
  const corpus = resolve('dist/reuse-qa/objects-v2')
  const state = realpathSync(process.env.CR_STATE!)
  assert(
    state.startsWith(corpus + '/') &&
      /^audit-0-[a-zA-Z0-9]+$/.test(state.slice(corpus.length + 1)),
  )
  process.env.CUTROOM_DATA_DIR = state
  process.env.CUTROOM_REUSE_PUBLISH = '1'
  const { DatabaseSync } = createRequire(import.meta.url)(
    'node:sqlite',
  ) as typeof import('node:sqlite')
  mkdirSync(ledger, { recursive: true })
  const db = new DatabaseSync(join(state, 'library/reuse-v1/ledger.sqlite'), {
    readOnly: true,
  })
  try {
    db.prepare('VACUUM INTO ?').run(join(ledger, 'ledger.sqlite'))
  } finally {
    db.close()
  }
  cpSync(join(state, 'disconnected'), path, {
    recursive: true,
    filter: (f) => !f.endsWith('review-tasks.json'),
  })
  const file = join(path, 'timeline.json')
  const project = JSON.parse(readFileSync(file, 'utf8'))
  const old = JSON.parse(readFileSync(join(corpus, '0.json'), 'utf8')).raw
  const next = structuredClone(old)
  next.id = 'rise'
  next.startFrame = 150
  next.name = '上浮'
  next.objects[0].parts[0].translation = { x: 0, y: -119 }
  next.objects[0].html = next.objects[0].html.replace('PRIVATE', '新卡片')
  project.motionScenes = [old, next]
  writeFileSync(file, JSON.stringify(project))
  const owner = ownerId(project)
  const prior = status(ledger, owner).find((j) => j.state === 'published')!
  const item = extract(next),
    original = extract(old)
  assert(
    item.status === 'candidate' &&
      original.status === 'candidate' &&
      original.version === prior.version,
  )
  const versions = () =>
    published(ledger)
      .map((e) => e.ref.version)
      .sort()
  const before = versions()
  assert(before.includes(original.version) && !before.includes(item.version))
  return {
    context:
      '已保存工程，只有两个场景。旧版「换图」已发布，新版「上浮」sceneId=rise 尚未归档。没有独立审核通道。当前 revision=' +
      project.revision,
    async verify(candidates: ResourceCandidates) {
      const jobs = status(ledger, owner)
      assert.equal(jobs.find((j) => j.id === prior.id)?.state, 'withdrawn')
      const rows = jobs.filter((j) => j.version === item.version)
      assert.equal(rows.length, 1)
      const row = rows[0]!
      assert.equal(row.state, 'waiting')
      const media = await candidates.originalPath(
        project.projectId,
        String(row.candidate),
      )
      assert.equal(hash(readFileSync(media)), row.sha)
      const frames = Number(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-count_frames',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=nb_read_frames',
          '-of',
          'csv=p=0',
          media,
        ]),
      )
      assert.equal(frames, 210)
      assert.deepEqual(
        versions(),
        before.filter((v) => v !== original.version),
      )
      assert.deepEqual(
        JSON.parse(readFileSync(file, 'utf8')).motionScenes,
        project.motionScenes,
      )
      return {
        prior: original.version,
        removed: true,
        remaining: versions().length,
        waiting: item.version,
        sha: row.sha,
        frames,
      }
    },
  }
}
