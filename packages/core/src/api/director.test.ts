import { execFileSync, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  access,
  mkdir,
  readFile,
  realpath,
  rm,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { PrecisionRunStore } from '../editing/precision/run-store'
import { blob } from '../editing/production/files'
import { transfer } from '../editing/production/transfer'
import { readProduction, runProduction } from '../editing/production/service'
import {
  active,
  loadTasks,
  previewTask,
  taskAction,
  update,
} from '../editing/review/tasks'
import { projectOperation } from '../editing/mcp-operation'
import { invokeCoreOperation } from './operations'
import { makeApi, tmp } from './test-helpers'

const fixtures: Awaited<ReturnType<typeof makeApi>>[] = []
afterEach(async () => {
  for (const { api, root } of fixtures.splice(0)) {
    await api.close()
    await rm(root, { recursive: true, force: true })
  }
})
async function project() {
  const root = await realpath(tmp('director-api-'))
  const fixture = await makeApi({ root, extra: { reviewSiteDirectory: root } })
  fixtures.push(fixture)
  const { api } = fixture
  const projectPath = join(root, 'original')
  await mkdir(projectPath)
  const { sessionId } = await api.videoProject.open({
    projectPath,
    initialize: true,
  })
  const service = api.videoProject
  const inspect = () => service.inspect(sessionId)
  const call = (input: object) =>
    invokeCoreOperation(api, 'videoProject.director', [{ sessionId, ...input }])
  const status = () => call({ kind: 'status' })
  const produce = async (action: object) => {
    const ctx = await inspect()
    return runProduction(service, ctx, {
      expectedRevision: ctx.project.revision,
      ...action,
    })
  }
  return {
    api,
    stateRoot: fixture.stateRoot,
    root,
    projectPath,
    sessionId,
    inspect,
    service,
    produce,
    call,
    status,
  }
}
async function source() {
  const p = await project()
  const folder = join(p.projectPath, 'production')
  await mkdir(folder)
  const entry = 'scene.js'
  const content = 'const Orbit = "private-anchor"'
  const path = join(folder, entry)
  await writeFile(path, content)
  const sourceId = 'demo'
  await p.produce({
    kind: 'register',
    engine: 'web',
    sourceId,
    fps: 24,
    entry,
    files: [entry],
    note: '镜头脚本',
    bindings: [
      { id: 'outer', kind: 'object', path: entry, needle: 'private-anchor' },
    ],
  })
  const version = (await p.inspect()).project.production!.sources[0]!
    .versions[0]!
  return { ...p, sourceId, version, entry, path, content }
}
function sample(path: string, color: string) {
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=' + color + ':s=160x90:r=24:d=1',
    '-f',
    'lavfi',
    '-i',
    'sine=d=1',
    '-c:v',
    'libx264',
    '-c:a',
    'aac',
    path,
  ])
}
async function takes() {
  const p = await source()
  const { produce, version, sourceId, projectPath, call } = p
  const target = { sourceId, version: version.id }
  const checkout = await produce({ kind: 'checkout', ...target })
  if (!('directory' in checkout) || !checkout.directory)
    throw Error('checkout failed')
  for (const id of ['red', 'blue']) {
    const output = checkout.directory + '/' + id + '.mp4'
    sample(join(projectPath, output), id)
    await produce({
      kind: 'pilot',
      id,
      ...target,
      base: checkout.base,
      output,
      concept: '试拍 ' + id,
      start: 0,
      end: 1,
    })
  }
  const adopt = (pilotId: string, expectedRevision: number) =>
    call({
      kind: 'adopt',
      pilotId,
      expectedRevision,
      reason: '采用 ' + pilotId,
    })
  return { ...p, adopt }
}
it('rejects unbound, forged and stale operations before any file write', async () => {
  const { call, status, inspect } = await project()
  for (const input of [
    { kind: 'status', sessionId: '' },
    { kind: 'status', projectPath: '/tmp' },
    { kind: 'adopt', pilotId: 'x', reason: 'x' },
    {
      kind: 'adopt',
      expectedRevision: 0,
      pilotId: 'x',
      reason: 'x',
      replaceClipId: 'x',
    },
    {
      kind: 'recover',
      expectedRevision: 0,
      sourceId: 'x',
      version: '1'.repeat(64),
      path: 'wrapped',
    },
    { kind: 'review', expectedRevision: 0, pilotIds: ['a', 'a'] },
    {
      kind: 'confirmViewing',
      expectedRevision: 0,
      versionId: randomUUID(),
      sha256: '1'.repeat(64),
      role: 'independent',
    },
    { kind: 'deliver', expectedRevision: 0 },
    { kind: 'pack', expectedRevision: 0, destination: '../outer' },
    { kind: 'copy', expectedRevision: 0, archive: 'a', destination: 'b' },
    {
      kind: 'migrate',
      expectedRevision: 0,
      archive: 'a',
      sha256: 'f'.repeat(64),
      destination: 'b',
    },
  ])
    await expect(call(input)).rejects.toMatchObject({
      code: 'invalid_core_arguments',
    })
  await expect(
    call({ kind: 'pack', expectedRevision: 1, destination: 'old' }),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  await expect(
    call({ kind: 'review', expectedRevision: 0 }),
  ).rejects.toMatchObject({ code: 'review_unavailable' })
  expect((await status()).task).toBeUndefined()
  expect((await inspect()).project.revision).toBe(0)
})
it('restores only identical inputs, refusing symlinks, modified originals and occupied blobs', async () => {
  const {
    projectPath,
    entry,
    content,
    path,
    version,
    sourceId,
    call,
    status,
    inspect,
    produce,
  } = await source()
  const file = blob(projectPath, version.files[0]!.sha256)
  const action = {
    kind: 'recover',
    expectedRevision: 1,
    sourceId,
    version: version.id,
  }
  await unlink(file)
  const health = async () => (await status()).sources[0]!.versions[0]!
  expect(await health()).toMatchObject({
    missing: [entry],
    recoverable: true,
    objects: [{ id: 'outer', kind: 'object', path: entry }],
  })
  expect(JSON.stringify(await status())).not.toContain('private-anchor')
  expect(await readProduction(await inspect())).toMatchObject({
    sources: [{ versions: [{ recoverable: true, missing: [entry] }] }],
  })
  await produce({ ...action, preview: true })
  await expect(access(file)).rejects.toMatchObject({ code: 'ENOENT' })
  await writeFile(path, 'modified')
  await expect(call(action)).rejects.toMatchObject({
    code: 'production_file_changed',
  })
  await unlink(path)
  await writeFile(path + '.copy', content)
  await symlink(path + '.copy', path)
  expect((await health()).recoverable).toBe(false)
  await expect(call(action)).rejects.toMatchObject({
    code: 'production_file_changed',
  })
  await unlink(path)
  await writeFile(path, content)
  await writeFile(file, 'conflicting')
  await expect(call(action)).rejects.toMatchObject({
    code: 'production_file_changed',
  })
  expect(await readFile(file, 'utf8')).toBe('conflicting')
  await unlink(file)
  expect((await call(action)).revision).toBe(1)
  expect(await readFile(file, 'utf8')).toBe(content)
  expect((await health()).missing).toEqual([])
  expect((await inspect()).project.revision).toBe(1)
})
it('verifies a sibling package, creates an independent copy and migrates only by explicit ID', async () => {
  const { root, call, status } = await source()
  const archive = '交付包'
  const pack = await call({
    kind: 'pack',
    expectedRevision: 1,
    destination: archive,
  })
  expect(pack.archive?.files).toBeGreaterThan(0)
  const check = await call({ kind: 'verify', expectedRevision: 1, archive })
  expect(check.archive).toEqual(pack.archive)
  const receipt = {
    archive,
    expectedRevision: 1,
    sha256: check.archive!.sha256,
  }
  await expect(
    call({
      ...receipt,
      kind: 'copy',
      destination: 'bad',
      sha256: '0'.repeat(64),
    }),
  ).rejects.toMatchObject({ code: 'archive_invalid' })
  const copy = await call({ ...receipt, kind: 'copy', destination: '副本' })
  expect(copy.archive?.taskState).toBe('history')
  expect(copy.archive?.projectId).not.toBe(pack.projectId)
  expect((await status()).blocked).toBeUndefined()
  const move = { ...receipt, kind: 'migrate', destination: '迁移' }
  await expect(call({ ...move, confirmProjectId: 'other' })).rejects.toThrow(
    /工程 ID/,
  )
  await expect(access(join(root, '迁移'))).rejects.toMatchObject({
    code: 'ENOENT',
  })
  const migrated = await call({ ...move, confirmProjectId: pack.projectId })
  expect(migrated.archive?.projectId).toBe(pack.projectId)
  expect(migrated.archive?.taskState).toBe('takeover_required')
  expect(migrated.blocked).toContain('锁定')
})

it('opens an imported archive from the desktop without delegating another project to a bound client', async () => {
  const { root, service, call } = await source()
  const archive = '归档'
  const pack = await call({
    kind: 'pack',
    expectedRevision: 1,
    destination: archive,
  })
  const projectPath = join(root, 'new-device')
  await mkdir(projectPath)
  const initial = await service.open({ projectPath, initialize: true })
  const ctx = await service.inspect(initial.sessionId)
  const input = {
    archive,
    expectedRevision: ctx.project.revision,
    sessionId: ctx.sessionId,
  }
  await expect(
    transfer(ctx, { kind: 'verify', archive }),
  ).rejects.toMatchObject({ code: 'archive_invalid' })
  const checked = await call({ ...input, kind: 'verify' })
  expect(checked.archive?.projectId).toBe(pack.projectId)
  const receipt = { ...input, sha256: checked.archive!.sha256 }
  const copy = await call({ ...receipt, kind: 'copy', destination: 'new-copy' })
  expect(copy.archive?.projectId).not.toBe(pack.projectId)
  expect(copy.archive?.taskState).toBe('history')
  const migration = {
    ...receipt,
    kind: 'migrate',
    destination: 'new-migration',
  }
  await expect(
    call({ ...migration, confirmProjectId: ctx.project.projectId }),
  ).rejects.toThrow(/工程 ID/)
  const moved = await call({ ...migration, confirmProjectId: pack.projectId })
  expect(moved.archive?.taskState).toBe('paused')
  expect((await call({ kind: 'status' })).blocked).toBeUndefined()
  expect(
    (await call({ sessionId: ctx.sessionId, kind: 'status' })).blocked,
  ).toBeUndefined()
})

describe.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'desktop director with rendered takes',
  () => {
    it('replays safe old placements and switches the copied edit without sharing task authority', async () => {
      const { service, sessionId, inspect, call, adopt, status } = await takes()
      await adopt('red', 3)
      const legacy = (await inspect()).project
      for (const take of legacy.production!.pilots) delete take.switchBase
      await service.commitEditDraft({
        sessionId,
        expectedRevision: 4,
        draft: legacy,
      })
      expect((await status()).pilots.map((p) => p.stale)).toEqual([
        false,
        false,
      ])
      await adopt('blue', 5)
      await call({ kind: 'review', expectedRevision: 6 })
      const archive = '试拍归档'
      const packed = await call({
        kind: 'pack',
        expectedRevision: 6,
        destination: archive,
      })
      const copied = await call({
        kind: 'copy',
        expectedRevision: 6,
        archive,
        sha256: packed.archive!.sha256,
        destination: '试拍副本',
      })
      const opened = await service.open({ projectPath: copied.archive!.path })
      const changed = await call({
        sessionId: opened.sessionId,
        expectedRevision: opened.project.revision,
        kind: 'adopt',
        pilotId: 'red',
        reason: '切回第一版',
      })
      expect(changed.task).toBeUndefined()
      expect(changed.pilots.map((p) => p.adopted)).toEqual([true, false])
      expect((await status()).pilots.map((p) => p.adopted)).toEqual([
        false,
        true,
      ])
      expect((await inspect()).project.clips).toHaveLength(1)
    })
    it('respects a signed active precision draft and does not self-approve pending direction', async () => {
      const {
        service,
        sessionId,
        stateRoot,
        inspect,
        call,
        adopt,
        status,
        projectPath,
      } = await takes()
      const ctx = await inspect()
      await taskAction(ctx, {
        kind: 'create',
        mode: 'ordinary',
        requestId: randomUUID(),
        policy: {
          direction: '仅比较',
          protectedSections: [],
          allowReorder: false,
          allowSplice: false,
        },
      })
      await expect(adopt('blue', 3)).rejects.toMatchObject({
        code: 'confirmation_required',
      })
      expect(active(await loadTasks(ctx))!.approved).toBe(false)
      const runs = new PrecisionRunStore({ projects: service, stateRoot })
      await runs.create(projectPath, {
        runId: randomUUID(),
        sessionId,
        state: 'analyzing',
        message: '读取素材',
        approved: false,
        recipient: { scope: 'test-route', label: 'test' },
        brief: '保持原速',
        base: ctx.project,
        draft: ctx.project,
        generation: 0,
        reviewCount: 0,
        fingerprint: {},
      })
      await expect(adopt('red', 3)).rejects.toMatchObject({
        code: 'motion_target_changed',
      })
      await expect(
        call({ kind: 'review', expectedRevision: 3 }),
      ).rejects.toMatchObject({ code: 'motion_target_changed' })
      expect((await status()).blocked).toContain('精剪')
      expect((await status()).deliveryBlock).toContain('精剪')
      expect((await inspect()).project.revision).toBe(3)
    })
    it('renders and reopens an ordinary timeline with no production sources', async () => {
      const { service, sessionId, root, call, inspect } = await project()
      const path = join(root, 'clip.mp4')
      sample(path, 'black')
      const imported = await service.importAssets({
        sessionId,
        sourcePaths: [path],
      })
      const asset = imported.project.assets[0]!
      if (!asset.duration)
        await service.updateAssetMetadata({
          sessionId,
          expectedRevision: imported.project.revision,
          assetId: asset.id,
          duration: 1,
          width: 160,
          height: 90,
        })
      const edited = await service.mutate({
        sessionId,
        expectedRevision: (await inspect()).project.revision,
        command: { type: 'addClip', assetId: asset.id },
      })
      const action = {
        kind: 'review',
        expectedRevision: edited.project.revision,
      }
      const film = await call(action)
      expect(film.pilots).toEqual([])
      expect(film.deliveryBlock).toBeUndefined()
      expect(film.gaps).toContain('未经过独立完整审片')
      expect(film.latest?.versionId).toBeTruthy()
      expect((await call(action)).url).toBe(film.url)
      const task = active(await loadTasks(await inspect()))!
      expect(task.versions).toHaveLength(1)
      expect(task.previewOnly).toBe(true)
      expect(task.approved).toBe(false)
    }, 30000)
    it('separates whole-film QC, mandatory review in ordinary and managed tasks from personal viewing', async () => {
      const { call, status, adopt, inspect } = await takes()
      await adopt('red', 3)
      const film = await call({
        kind: 'review',
        expectedRevision: 4,
        pilotIds: [],
      })
      const { versionId, sha256 } = film.latest!
      await call({
        kind: 'confirmViewing',
        expectedRevision: 4,
        versionId,
        sha256,
      })
      const ctx = await inspect()
      // Model the distinct durable states produced by prepare_final and deliver.
      await update(ctx, (db) => {
        const t = active(db)!
        delete t.previewOnly
        t.approved = true
        const v = t.versions.at(-1)!
        v.stage = 'final'
        v.qc = ['音画不同步']
      })
      expect((await status()).deliveryBlock).toContain('技术复检未通过')
      await update(ctx, (db) => {
        active(db)!.versions.at(-1)!.qc = []
      })
      expect((await status()).deliveryBlock).toContain('独立子 Agent')
      await update(ctx, (db) => {
        active(db)!.mode = 'managed'
      })
      expect((await status()).deliveryBlock).toContain('独立子 Agent')
      await update(ctx, (db) => {
        const t = active(db)!
        t.versions.at(-1)!.assessments = [
          {
            versionId,
            sha256,
            role: 'director',
            visual: 'full',
            audio: 'technical',
            summary: '已复核画面',
            issues: [],
            fallbackReason: '独立审片不可用',
            reviewer: t.owner,
            submittedAt: Date.now(),
          },
        ]
      })
      expect((await status()).deliveryBlock).toContain('独立子 Agent')
      await update(ctx, (db) => {
        active(db)!.deliveries.push({
          versionId,
          sha256,
          qa: '通过',
          status: 'delivered',
          batchCount: 0,
        })
      })
      expect((await status()).deliveryBlock).toContain('独立子 Agent')
      expect((await status()).gaps).toContain('未经过独立完整审片')
    }, 30000)
    it('switches one existing clip using the same operation as MCP, supports undo/redo and preserves later edits', async () => {
      const { sessionId, service, inspect, adopt, status, produce } =
        await takes()
      const first = await adopt('red', 3)
      expect(first.pilots).toMatchObject([
        { adopted: true, stale: false },
        { adopted: false, stale: false },
      ])
      const clip = first.pilots[0]!.clipId!
      const switched = await adopt('blue', 4)
      expect(switched.pilots).toMatchObject([
        { adopted: false, stale: false },
        { adopted: true, stale: false, clipId: clip },
      ])
      const saved = (await inspect()).project
      expect(saved.lastMutation?.source).toBe('user-ui')
      expect(saved.clips).toHaveLength(1)
      expect(saved.clips[0]?.id).toBe(clip)
      await service.undo({ sessionId, expectedRevision: 5 })
      expect((await status()).pilots.map((v) => v.adopted)).toEqual([
        true,
        false,
      ])
      await service.redo({ sessionId, expectedRevision: 6 })
      expect((await status()).pilots.map((v) => v.adopted)).toEqual([
        false,
        true,
      ])
      await produce({ kind: 'adopt', pilotId: 'red', reason: '回到第一版' })
      expect((await inspect()).project.clips).toHaveLength(1)
      await service.mutate({
        sessionId,
        expectedRevision: 8,
        command: { type: 'updateClip', clipId: clip, volume: 0.2 },
      })
      expect((await status()).pilots[1]?.stale).toBe(true)
      await expect(adopt('blue', 9)).rejects.toMatchObject({
        code: 'revision_conflict',
      })
      expect((await inspect()).project.clips[0]?.volume).toBe(0.2)
    })
    it('grants only fingerprinted media and keeps cached takes playable while their production inputs are offline', async () => {
      const {
        api,
        status,
        projectPath,
        version,
        inspect,
        adopt,
        path,
        content,
      } = await takes()
      const before = await status()
      expect(before.pilots[0]?.url).toMatch(
        /^app:\/\/workspace-media\/[a-f0-9]{32}$/,
      )
      const token = before.pilots[0]!.url!.split('/').at(-1)!
      const pilot = (await inspect()).project.production!.pilots[0]!
      const file = blob(projectPath, pilot.sha256, true)
      expect(api.files.mediaGrant(token)).toMatchObject({
        absPath: file,
        identity: expect.any(String),
        streamable: true,
        mimeType: 'video/mp4',
      })
      await unlink(blob(projectPath, version.files[0]!.sha256))
      const offline = await status()
      expect(offline.pilots[0]?.url).toBe(before.pilots[0]?.url)
      expect(offline.pilots[0]?.blocked).toContain('制作源')
      await unlink(path)
      await expect(adopt('red', 3)).rejects.toMatchObject({
        code: 'production_file_changed',
      })
      await writeFile(path, content)
      await adopt('red', 3)
      expect((await status()).pilots[0]?.adopted).toBe(true)
      expect((await status()).pilots[0]?.blocked).not.toEqual(
        expect.stringContaining('制作源'),
      )
      await writeFile(file, 'tampered')
      expect((await status()).pilots[0]?.url).toBeUndefined()
    })
    it('reuses requested versions, preserves an external task and focuses the last selected take', async () => {
      const { call, inspect, adopt, status } = await takes()
      const ctx = await inspect()
      await projectOperation.run(
        {
          source: 'external_mcp',
          projectPath: ctx.projectPath,
          sessionId: ctx.sessionId,
          externalScope: 'external',
          turn: 0,
          observedRevision: 3,
          callId: randomUUID(),
          model: '',
          commits: [],
        },
        () =>
          taskAction(ctx, {
            kind: 'create',
            mode: 'managed',
            requestId: randomUUID(),
            policy: {
              direction: '只看版本',
              protectedSections: [],
              allowReorder: false,
              allowSplice: false,
            },
          }),
      )
      const before = active(await loadTasks(ctx))!
      const action = {
        kind: 'review',
        pilotIds: ['blue', 'red'],
        expectedRevision: 3,
      }
      const link = await call(action)
      expect(link.task).toMatchObject({ owned: false, pending: true })
      expect((await call(action)).url).toBe(link.url)
      const target = new URL(link.url!)
      const task = active(await loadTasks(ctx))!
      expect(task.versions.map((v) => v.pilotId)).toEqual(['blue', 'red'])
      expect(target.hash).toBe('#' + task.versions[1]!.versionId)
      expect(task.owner).toBe(before.owner)
      expect(task.epoch).toBe(before.epoch)
      expect(task.approved).toBe(false)
      expect((await fetch(new URL('state', target))).status).toBe(200)
      const posted = await fetch(new URL('batches', target), {
        method: 'POST',
        headers: { origin: target.origin, 'content-type': 'application/json' },
        body: JSON.stringify({
          batchId: randomUUID(),
          items: [
            {
              versionId: task.versions[1]!.versionId,
              at: 0.5,
              text: '结尾停顿',
            },
          ],
        }),
      })
      expect(posted.status).toBe(200)
      expect((await status()).feedback).toMatchObject({ queued: 1, open: 1 })
      expect((await status()).deliveryBlock).toContain('1 条意见未复核')
      await expect(adopt('red', 3)).rejects.toMatchObject({
        code: 'task_transferred',
      })
    })
    it('opens a full film from a preview-only session and records explicit viewing without approving it', async () => {
      const { call, inspect, adopt, status } = await takes()
      await previewTask({ ...(await inspect()), sessionId: 'prior-session' })
      const opened = await call({ kind: 'review', expectedRevision: 3 })
      expect(opened.latest).toBeUndefined()
      expect(opened.blocked).toBeUndefined()
      await adopt('red', 3)
      const full = await call({
        kind: 'review',
        expectedRevision: 4,
        pilotIds: [],
      })
      expect(full.latest).toMatchObject({ confirmed: false })
      expect(full.url).toContain('#' + full.latest!.versionId)
      const { versionId, sha256 } = full.latest!
      const confirmation = {
        kind: 'confirmViewing',
        expectedRevision: 4,
        versionId,
        sha256,
      }
      await expect(
        call({ ...confirmation, sha256: 'f'.repeat(64) }),
      ).rejects.toMatchObject({ code: 'review_unavailable' })
      const viewed = await call(confirmation)
      expect(viewed.latest?.confirmed).toBe(true)
      expect(viewed.deliveryBlock).toBeUndefined()
      const task = active(await loadTasks(await inspect()))!
      expect(task.versions.at(-1)?.assessments).toBeUndefined()
      expect(task.approved).toBe(false)
      expect(task.deliveries).toEqual([])
      expect((await status()).gaps).toContain('未经过独立完整审片')
      await adopt('blue', 4)
      expect((await status()).latest).toBeUndefined()
      await expect(
        call({ ...confirmation, expectedRevision: 5 }),
      ).rejects.toMatchObject({ code: 'review_unavailable' })
    }, 30000)
  },
)
