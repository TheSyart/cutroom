import { afterEach, expect, it } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdtemp,
  mkdir,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ExportJobService } from './export-jobs'
import { portableDigest } from './project-layout'
import type { VideoProjectResult } from './types'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  )
})
async function project() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-export-jobs-')),
  )
  roots.push(root)
  await mkdir(join(root, '.cutroom'))
  return {
    projectPath: root,
    sessionId: 's',
    project: { projectId: 'copied-project', revision: 4 },
  } as VideoProjectResult
}

it.skipIf(
  ['ffmpeg', 'ffprobe'].some(
    (tool) => spawnSync(tool, ['-version']).status !== 0,
  ),
)(
  'isolates identical project IDs by root, persists reviewed receipts and detects a moved film',
  async () => {
    const first = await project()
    const copy = await project()
    const service = new ExportJobService()
    const film = join(first.projectPath, 'reviewed.mp4')
    execFileSync('ffmpeg', [
      '-nostdin',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=s=64x48:d=0.2',
      '-c:v',
      'libx264',
      film,
    ])
    const digest = (await portableDigest(film))!
    const id = '059d7561-b234-41a4-a1a9-cb25d6432830'
    await expect(
      service.recordReviewed(first, id, film, '0'.repeat(64), 'ffmpeg'),
    ).rejects.toThrow()
    await service.recordReviewed(first, id, film, digest, 'ffmpeg')
    const saved = await service.status(first, id)
    await service.recordReviewed(first, id, film, digest, 'ffmpeg')
    expect(await service.list(copy)).toEqual([])
    const reopened = new ExportJobService()
    const [job] = await reopened.list(first)
    expect(job).toMatchObject({
      jobId: id,
      finishedAt: saved.finishedAt,
      revision: 4,
      status: 'succeeded',
      source: 'managed',
      output: { path: film, sha256: digest, videoCodec: 'h264' },
    })
    expect(job?.output?.duration).toBeGreaterThan(0)
    const ledger = join(first.projectPath, '.cutroom', 'export-jobs')
    const broken = '5d3e724a-762e-48e3-be11-421323ce6d5e'
    await writeFile(join(ledger, broken + '.json'), '{')
    const history = await reopened.history(first)
    expect(history.jobs.map((j) => j.jobId)).toEqual([id])
    expect(history.unreadableJobIds).toEqual([broken])
    await rename(film, film + '.moved')
    expect((await reopened.status(first, id)).availability).toBe('missing')
    await writeFile(film, 'replacement')
    expect((await reopened.status(first, id)).availability).toBe('changed')
  },
)

it('opens an old project without a ledger and reports unfinished jobs after restart', async () => {
  const snapshot = await project()
  const dir = join(snapshot.projectPath, '.cutroom')
  await rm(dir, { recursive: true })
  const service = new ExportJobService()
  expect(await service.list(snapshot)).toEqual([])
  const ledger = join(dir, 'export-jobs')
  await mkdir(ledger, { recursive: true })
  const jobId = '20c81826-7621-49e1-864d-dca8d9054083'
  const data = {
    jobId,
    projectId: snapshot.project.projectId,
    revision: 1,
    source: 'agent',
    status: 'running',
    progress: 0,
    preset: 'mp4',
    pid: process.pid,
    createdAt: 1,
  }
  const file = join(ledger, jobId + '.json')
  await writeFile(file, JSON.stringify(data))
  expect((await service.status(snapshot, jobId)).status).toBe('interrupted')
})
