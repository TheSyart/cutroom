import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { fingerprintLinkedVideo } from '../linked-media'
import { portableDigest } from '../project-layout'
import {
  defaultProjectSettings,
  readProjectManifest,
  writeProjectManifest,
} from '../project-manifest'
import {
  active,
  decide,
  loadTasks,
  publishChecked,
  taskAction,
  update,
  view,
} from '../review/tasks'
import { submit } from '../review/server'
import { videoProjectSchema, type VideoProjectResult } from '../types'
import {
  createProjectArchive,
  restoreProjectArchive,
  verifyProjectArchive,
} from './archive'
import { blob, register, storeFile } from './files'
import { emptyProduction } from './schema'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})

async function setup() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-archive-')))
  roots.push(root)
  const projectPath = join(root, '项目')
  const archive = join(root, 'archive')
  for (const folder of ['assets', 'production', '.cutroom/reviews'])
    await mkdir(join(projectPath, folder), { recursive: true })
  const source = join(root, 'original.mov')
  await writeFile(source, 'media')
  const linkedSource = await fingerprintLinkedVideo(source)
  await symlink(source, join(projectPath, 'assets/a.mov'))
  await writeFile(join(projectPath, 'assets/b.mov'), 'media')
  await writeFile(
    join(projectPath, '.cutroom/precision-run.key'),
    'private-key',
  )
  await writeFile(
    join(projectPath, '.cutroom/workspace.json'),
    'host-connection',
  )
  await writeFile(
    join(projectPath, 'production/scene.js'),
    'throw new Error("must never run")',
  )
  await writeFile(join(projectPath, 'production/face.ttf'), 'font')
  const production = emptyProduction()
  const { version } = await register(projectPath, production, {
    kind: 'register',
    sourceId: 'demo',
    engine: 'web',
    entry: 'scene.js',
    fps: 48,
    files: ['scene.js', 'face.ttf'],
    bindings: [],
    note: 'v1',
    expectedRevision: 0,
  })
  const pilotHash = linkedSource.sha256
  await storeFile(projectPath, source, pilotHash, true)
  production.pilots.push({
    id: 'pilot',
    sourceId: 'demo',
    version,
    base: pilotHash,
    start: 0,
    end: 1,
    concept: '样片',
    sha256: pilotHash,
    bytes: 5,
    duration: 1,
    width: 320,
    height: 180,
    hasAudio: true,
  })
  const stamp = '2026-01-01T00:00:00Z'
  const asset = {
    kind: 'video' as const,
    width: 320,
    height: 180,
    duration: 1,
    displayName: '素材',
  }
  const snapshot: VideoProjectResult = {
    projectPath,
    sessionId: 's',
    canUndo: false,
    canRedo: false,
    project: {
      schemaVersion: 2,
      projectId: randomUUID(),
      name: '迁移',
      revision: 0,
      createdAt: stamp,
      updatedAt: stamp,
      tracks: [{ id: 'main', index: 0, kind: 'video', name: '主轨' }],
      clips: [],
      subtitles: [],
      canvas: { fit: 'contain', background: '#000000' },
      production,
      assets: [
        { ...asset, id: 'a', path: 'assets/a.mov', linkedSource },
        { ...asset, id: 'b', path: 'assets/b.mov' },
        {
          ...asset,
          id: 'pilot',
          path: blob('', pilotHash, true),
          origin: {
            kind: 'generated',
            provider: 'Cutroom',
            operation: 'web',
            sha256: pilotHash,
          },
        },
      ],
    },
  }
  await writeFile(
    join(projectPath, 'timeline.json'),
    JSON.stringify(snapshot.project),
  )
  await writeProjectManifest(projectPath, {
    schemaVersion: 1,
    projectId: snapshot.project.projectId,
    name: '迁移',
    createdAt: stamp,
    updatedAt: stamp,
    lastOpenedAt: stamp,
    settings: defaultProjectSettings({ fps: 48, motionEnabled: true }),
    stats: {
      timelineRevision: 0,
      timelineMtimeMs: 0,
      assetsDirMtimeMs: 0,
      assetCount: 3,
      clipCount: 0,
      subtitleCount: 0,
      durationSeconds: 0,
      sourceDurationSeconds: 3,
      sizeBytes: 15,
    },
  })
  const taskId = randomUUID()
  await taskAction(snapshot, {
    kind: 'create',
    requestId: taskId,
    mode: 'ordinary',
    policy: {
      direction: '保留配乐',
      allowReorder: false,
      allowSplice: false,
      protectedSections: [],
    },
  })
  const questionId = active(await loadTasks(snapshot))!.pending!.questionId
  await decide(snapshot, {
    taskId,
    epoch: 1,
    questionId,
    choice: 'approve',
    reply: '同意',
  })
  const versionId = randomUUID()
  const review = join(projectPath, '.cutroom/reviews', versionId + '.mp4')
  await writeFile(review, 'review')
  const sha256 = (await portableDigest(review))!
  const pending = await update(snapshot, (db) => {
    const task = active(db)!
    task.versions.push({
      versionId,
      jobId: randomUUID(),
      stage: 'rough',
      key: 'key',
      revision: 0,
      sha256,
      qc: [],
      duration: 1,
      createdAt: 1,
      anchors: [],
      chapters: [],
      feedbackIds: [],
    })
    const feedback = submit(task, {
      batchId: randomUUID(),
      items: [
        { at: 0.1, text: '镜头延后', versionId },
        { at: 0.3, text: '保留声音', versionId },
      ],
    })
    task.feedback[1]!.status = 'resolved'
    return feedback[0]!.feedbackId
  })
  const claim = {
    kind: 'claim' as const,
    epoch: 1,
    taskId,
    feedbackId: pending,
  }
  await taskAction(snapshot, claim)
  return { snapshot, root, source, archive, claim, review, taskId }
}
async function restored(projectPath: string): Promise<VideoProjectResult> {
  return {
    projectPath,
    sessionId: 'new',
    canRedo: false,
    canUndo: false,
    project: videoProjectSchema.parse(
      JSON.parse(await readFile(join(projectPath, 'timeline.json'), 'utf8')),
    ),
  }
}

it('restores linked media, fonts, passive source and both comments offline without inheriting authority', async () => {
  const { root, source, archive, snapshot, taskId } = await setup()
  const copied = await createProjectArchive(snapshot, archive)
  expect(copied).toMatchObject({
    files: 6,
    objects: 4,
    feedback: 2,
    sources: 1,
  })
  expect(await verifyProjectArchive(archive)).toEqual(copied)
  const text = await readFile(join(archive, 'archive.json'), 'utf8')
  expect(text).not.toContain(root)
  expect(text).not.toContain('private-key')
  expect(text).not.toContain('host-connection')
  await rename(snapshot.projectPath, join(root, 'offline'))
  await rm(source)
  const result = await restoreProjectArchive(
    archive,
    join(root, 'copy'),
    'copy',
  )
  expect(result.projectId).not.toBe(snapshot.project.projectId)
  const copy = await restored(result.path)
  expect(copy.project.assets[0]!.linkedSource).toBeUndefined()
  expect((await lstat(join(result.path, 'assets/a.mov'))).isFile()).toBe(true)
  expect(await readFile(join(result.path, 'assets/a.mov'), 'utf8')).toBe(
    'media',
  )
  expect(await readProjectManifest(result.path)).toMatchObject({
    settings: { fps: 48, motionEnabled: false },
    lineage: { sourceProjectId: snapshot.project.projectId },
  })
  for (const f of copy.project.production!.sources[0]!.versions[0]!.files) {
    const path = blob(result.path, f.sha256)
    expect(await portableDigest(path)).toBe(f.sha256)
    expect((await lstat(path)).mode & 0o111).toBe(0)
  }
  expect(active(await loadTasks(copy))).toBeUndefined()
  expect((await loadTasks(copy)).tasks[0]).toMatchObject({
    historyOnly: true,
    approved: false,
  })
  expect(await view(copy, 'feedback', taskId)).toMatchObject({
    feedback: [expect.anything(), expect.anything()],
  })
  await expect(
    taskAction(copy, { kind: 'takeover', taskId, epoch: 2 }),
  ).rejects.toThrow()
  expect(existsSync(join(result.path, '.cutroom/workspace.json'))).toBe(false)
  const paused = await restoreProjectArchive(
    archive,
    join(root, 'paused'),
    'migrate',
  )
  expect(paused.taskState).toBe('paused')
  await expect(
    taskAction(await restored(paused.path), {
      kind: 'takeover',
      taskId,
      epoch: 2,
    }),
  ).rejects.toThrow(/独占/)
})

it('transfers one claimant, refuses stale writers and repeated migration, and queues a pending repair once', async () => {
  const { root, archive, snapshot, claim, taskId } = await setup()
  await createProjectArchive(snapshot, archive)
  const old = active(await loadTasks(snapshot))!.feedback[0]!.claimId
  const permit = (name: string) =>
    restoreProjectArchive(
      archive,
      join(root, name),
      'migrate',
      undefined,
      snapshot,
    )
  const result = await permit('new')
  const target = await restored(result.path)
  expect(result.projectId).toBe(snapshot.project.projectId)
  expect(
    active(await loadTasks(target))!.feedback.map((f) => f.status),
  ).toEqual(['queued', 'resolved'])
  await expect(taskAction(snapshot, claim)).rejects.toThrow(/迁移/)
  await expect(
    publishChecked(snapshot, snapshot.project, async () => true),
  ).rejects.toThrow(/迁移/)
  await expect(permit('duplicate')).rejects.toThrow()
  expect(existsSync(join(root, 'duplicate'))).toBe(false)
  await expect(taskAction(target, claim)).rejects.toThrow()
  await taskAction(target, { kind: 'takeover', taskId, epoch: 2 })
  const next = { ...claim, epoch: 3 }
  const claimed = await taskAction(target, next)
  expect(claimed).toMatchObject({
    status: 'working',
    claimId: expect.any(String),
  })
  expect(claimed).not.toMatchObject({ claimId: old })
  expect(await taskAction(target, next)).toEqual(claimed)
})

it('refuses stale links, illegitimate objects, missing review evidence and corrupt archives without partial publication', async () => {
  const { root, archive, snapshot, review, source } = await setup()
  const attempt = () => createProjectArchive(snapshot, archive)
  await writeFile(source, 'changed')
  await expect(attempt()).rejects.toThrow(/外链/)
  await writeFile(source, 'media')
  await rm(review)
  await expect(attempt()).rejects.toThrow(/缺失/)
  await writeFile(review, 'review')
  await expect(
    createProjectArchive(snapshot, archive, AbortSignal.abort()),
  ).rejects.toThrow()
  expect(
    (await readdir(root)).some((name) => name.startsWith('.cutroom-transfer-')),
  ).toBe(false)
  const saved = await attempt()
  await expect(attempt()).rejects.toThrow(/存在/)
  expect(await verifyProjectArchive(archive)).toEqual(saved)
  const object = join(
    archive,
    'objects',
    snapshot.project.assets[0]!.linkedSource!.sha256,
  )
  await rm(object)
  await symlink(source, object)
  await expect(
    restoreProjectArchive(archive, join(root, 'broken'), 'copy'),
  ).rejects.toThrow()
  expect(existsSync(join(root, 'broken'))).toBe(false)
  await writeFile(join(archive, 'archive.json'), '{}')
  await expect(verifyProjectArchive(archive)).rejects.toThrow(/清单/)
  expect((await loadTasks(snapshot)).frozen).toBeUndefined()
})
