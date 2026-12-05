import { execFileSync, spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import type { CoreApi } from './core-api'
import { invokeCoreOperation } from './operations'
import { makeApi, tmp } from './test-helpers'

const apis: CoreApi[] = []
afterEach(async () => {
  for (const api of apis.splice(0)) await api.close()
  vi.unstubAllEnvs()
})

describe('video project Core operations', () => {
  it('grants media for a linked original and refreshes it after reimport', async () => {
    const { api, root } = await makeApi()
    apis.push(api)
    const projectPath = join(root, 'workspace')
    mkdirSync(projectPath)
    const { sessionId } = await api.videoProject.open({
      projectPath,
      initialize: true,
    })
    const source = join(root, 'original.mp4')
    const moved = join(root, 'moved.mp4')
    writeFileSync(source, 'footage')
    const imported = await api.videoProject.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    const request = { source: 'project' as const, sessionId, path: asset.path }
    const before = await api.files.mediaUrl(request)
    expect(api.files.mediaGrant(before.url.split('/').at(-1)!)).toMatchObject({
      absPath: realpathSync(source),
      identity: expect.any(String),
    })
    renameSync(source, moved)
    await expect(api.files.mediaUrl(request)).rejects.toMatchObject({
      code: 'asset_missing',
    })
    const repaired = await api.videoProject.importAssets({
      sessionId,
      sourcePaths: [moved],
    })
    expect(repaired.project.assets.map((item) => item.id)).toEqual([asset.id])
    const after = await api.files.mediaUrl(request)
    expect(api.files.mediaGrant(after.url.split('/').at(-1)!)).toMatchObject({
      absPath: realpathSync(moved),
      identity: expect.any(String),
    })
  })

  it('opens a persistent Build workspace, edits, and authorizes imported media', async () => {
    const { api, root } = await makeApi()
    apis.push(api)
    const projectPath = join(root, 'workspace')
    mkdirSync(projectPath)
    const opened = await invokeCoreOperation(api, 'videoProject.open', [
      { projectPath, initialize: true },
    ])
    expect(opened.project).toMatchObject({ revision: 0, clips: [] })
    expect(api.host.kept.sessionStore.get(opened.sessionId)).toMatchObject({
      mode: 'build',
      project_path: opened.projectPath,
    })
    const editingAgent = api.host.agentFor(opened.sessionId)
    expect(api.host.tools.get('video_project_read', editingAgent)).toBeDefined()
    expect(api.host.tools.get('read', editingAgent)).toBeUndefined()
    expect(api.host.tools.get('bash', editingAgent)).toBeUndefined()
    const chat = api.host.kept.sessionStore.create('普通对话', { mode: 'chat' })
    expect(
      api.host.tools.get('video_project_read', api.host.agentFor(chat.id)),
    ).toBeUndefined()
    const source = join(root, 'source.png')
    writeFileSync(source, 'image-fixture')
    const imported = await invokeCoreOperation(
      api,
      'videoProject.importAssets',
      [
        {
          sessionId: opened.sessionId,
          expectedRevision: opened.project.revision,
          sourcePaths: [source],
        },
      ],
    )
    const asset = imported.project.assets[0]!
    const added = await invokeCoreOperation(api, 'videoProject.mutate', [
      {
        sessionId: opened.sessionId,
        expectedRevision: imported.project.revision,
        command: { type: 'addClip', assetId: asset.id },
      },
    ])
    expect(added.project.clips).toHaveLength(1)
    const media = await invokeCoreOperation(api, 'files.mediaUrl', [
      {
        source: 'project',
        sessionId: opened.sessionId,
        path: asset.path,
      },
    ])
    expect(media.url).toMatch(/^app:\/\/workspace-media\//)
    const reopened = await invokeCoreOperation(api, 'videoProject.open', [
      { projectPath },
    ])
    expect(reopened.sessionId).toBe(opened.sessionId)
    expect(reopened.project.clips).toHaveLength(1)
    expect(readFileSync(source, 'utf8')).toBe('image-fixture')
  })

  it('rejects forged inputs and stale revisions at the IPC boundary', async () => {
    const { api, root } = await makeApi()
    apis.push(api)
    const projectPath = join(root, 'workspace')
    mkdirSync(projectPath)
    const opened = await invokeCoreOperation(api, 'videoProject.open', [
      { projectPath, initialize: true },
    ])
    await expect(
      invokeCoreOperation(api, 'videoProject.open', [
        { projectPath, initialize: true, forged: true } as never,
      ]),
    ).rejects.toThrow()
    await expect(
      invokeCoreOperation(api, 'videoProject.undo', [
        {
          sessionId: opened.sessionId,
          expectedRevision: 99,
        },
      ]),
    ).rejects.toThrow(/重新加载/)
    await expect(
      invokeCoreOperation(api, 'videoProject.importAssets', [
        {
          sessionId: 'draft:unsafe',
          expectedRevision: 0,
          sourcePaths: ['/tmp/source.png'],
        },
      ]),
    ).rejects.toThrow(/持久 Build/)
  })
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'issues session-bound opaque handles for regenerable media and supports clearing and rebuilding it',
  async () => {
    const root = tmp('cutroom-preview-grants-')
    vi.stubEnv('CUTROOM_CACHE_DIR', join(root, 'cache-for-test'))
    const { api } = await makeApi({ root })
    apis.push(api)
    const folder = join(root, 'edit')
    const other = join(root, 'other')
    mkdirSync(folder)
    mkdirSync(other)
    const current = await api.videoProject.open({
      projectPath: folder,
      initialize: true,
    })
    const foreign = await api.videoProject.open({
      projectPath: other,
      initialize: true,
    })
    const video = join(root, 'sample.mp4')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=red:s=48x32:r=10:d=1',
      '-c:v',
      'libx264',
      video,
    ])
    const imported = await api.videoProject.importAssets({
      sessionId: current.sessionId,
      sourcePaths: [video],
    })
    const input = {
      sessionId: current.sessionId,
      assetId: imported.project.assets[0]!.id,
      kind: 'poster' as const,
    }
    const result = await invokeCoreOperation(api, 'videoProject.previewMedia', [
      input,
    ])
    expect(result.path).toMatch(/^cutroom-preview:[a-f0-9]{32}$/)
    const handle = result.path.split(':')[1]!
    await expect(
      invokeCoreOperation(api, 'videoProject.cacheMediaUrl', [
        { sessionId: foreign.sessionId, handle },
      ]),
    ).rejects.toThrow()
    const { url } = await invokeCoreOperation(
      api,
      'videoProject.cacheMediaUrl',
      [{ sessionId: current.sessionId, handle }],
    )
    const token = new URL(url).pathname.slice(1)
    const grant = api.files.mediaGrant(token)!
    expect(grant.sessionId).toBe(current.sessionId)
    expect(grant.absPath.startsWith(current.projectPath + '/')).toBe(false)
    expect(readFileSync(grant.absPath).subarray(0, 2)).toEqual(
      Buffer.from([0xff, 0xd8]),
    )
    expect(
      await invokeCoreOperation(api, 'videoProject.clearMediaCache', []),
    ).toMatchObject({ removedFiles: 1, files: 0 })
    await expect(
      invokeCoreOperation(api, 'videoProject.cacheMediaUrl', [
        { sessionId: current.sessionId, handle },
      ]),
    ).rejects.toThrow()
    expect(
      (await invokeCoreOperation(api, 'videoProject.previewMedia', [input]))
        .proxy,
    ).toBe(true)
    expect(
      (await invokeCoreOperation(api, 'videoProject.mediaCacheUsage', []))
        .files,
    ).toBe(1)
    expect((await api.videoProject.inspect(input.sessionId)).project).toEqual(
      imported.project,
    )
    await invokeCoreOperation(api, 'videoProject.clearMediaCache', [])
  },
)

it('summarizes local video projects with real size, timeline duration, cover grant and missing fallback', async () => {
  const { api } = await makeApi()
  apis.push(api)
  const projectPath = join(tmp('cutroom-home-summary-'), 'vlog-cut')
  mkdirSync(projectPath, { recursive: true })
  const opened = await api.videoProject.open({ projectPath, initialize: true })
  const photo = join(tmp('cutroom-home-photo-'), 'cover.png')
  writeFileSync(photo, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 1, 2]))
  const imported = await api.videoProject.importAssets({
    sessionId: opened.sessionId,
    sourcePaths: [photo],
  })
  const asset = imported.project.assets[0]!
  const withClip = await api.videoProject.mutate({
    sessionId: opened.sessionId,
    expectedRevision: imported.project.revision,
    command: { type: 'addClip', assetId: asset.id, duration: 4.5 },
  })
  const missingPath = join(tmp('cutroom-home-missing-'), 'gone')
  const summaries = await invokeCoreOperation(
    api,
    'videoProject.listSummaries',
    [{ projectPaths: [opened.projectPath, missingPath] }],
  )
  const found = summaries.find(
    (item) => item.projectPath === opened.projectPath,
  )
  expect(found).toMatchObject({
    projectPath: opened.projectPath,
    name: withClip.project.name,
    sessionId: opened.sessionId,
    assetCount: 1,
    clipCount: 1,
    durationSeconds: 4.5,
    missing: false,
  })
  expect(found?.sizeBytes).toBeGreaterThan(0)
  expect(found?.coverUrl).toMatch(/^app:\/\/workspace-media\/[0-9a-f]{32}$/)
  const token = new URL(found!.coverUrl!).pathname.slice(1)
  expect(api.files.mediaGrant(token)?.mimeType).toBe('image/jpeg')
  expect(api.files.mediaGrant(token)?.absPath).toContain('.cutroom/cover.jpg')
  expect(summaries.find((item) => item.projectPath === missingPath)).toEqual({
    projectPath: missingPath,
    missing: true,
  })
})

it('creates projects inside isolated default workspace, discovers them on Home, renames and configures workspace path', async () => {
  const { api, stateRoot } = await makeApi()
  apis.push(api)
  const initialConfig = await invokeCoreOperation(
    api,
    'videoProject.workspaceConfig',
    [],
  )
  expect(initialConfig.source).toBe('default')
  expect(initialConfig.configuredDir).toBeNull()
  expect(initialConfig.effectiveDir).toBe(join(stateRoot, 'user-projects'))

  const created = await invokeCoreOperation(api, 'videoProject.create', [
    { name: '默认工作区工程', settings: { fps: 60 } },
  ])
  expect(
    created.projectPath.startsWith(realpathSync(initialConfig.effectiveDir)),
  ).toBe(true)
  expect(created.project.name).toBe('默认工作区工程')

  // Home listSummaries discovers default workspace projects even when no paths are passed.
  const summaries = await invokeCoreOperation(
    api,
    'videoProject.listSummaries',
    [{ projectPaths: [] }],
  )
  expect(
    summaries.find((item) => item.projectPath === created.projectPath),
  ).toMatchObject({
    projectPath: created.projectPath,
    name: '默认工作区工程',
    sessionId: created.sessionId,
    settings: { fps: 60 },
    missing: false,
  })

  // Rename updates project manifest, timeline and session title.
  const renamed = await invokeCoreOperation(api, 'videoProject.rename', [
    {
      sessionId: created.sessionId,
      expectedRevision: created.project.revision,
      name: '新名字剪辑',
    },
  ])
  expect(renamed.name).toBe('新名字剪辑')
  expect(
    api.sessions.list().find((item) => item.id === created.sessionId)?.title,
  ).toBe('新名字剪辑')

  // Manifest settings round-trip via Core operations.
  const updatedManifest = await invokeCoreOperation(
    api,
    'videoProject.updateSettings',
    [
      {
        sessionId: created.sessionId,
        settings: {
          resolution: { preset: '9:16', width: 1080, height: 1920 },
          defaultExport: { codec: 'hevc' },
        },
      },
    ],
  )
  expect(updatedManifest.settings.resolution.preset).toBe('9:16')
  expect(updatedManifest.settings.defaultExport.codec).toBe('hevc')
  expect(
    (
      await invokeCoreOperation(api, 'videoProject.getManifest', [
        { sessionId: created.sessionId },
      ])
    ).name,
  ).toBe('新名字剪辑')

  // Custom workspace directory can be configured and reset to default.
  const customDir = join(tmp('cutroom-custom-ws-'), 'my-projects')
  const updatedConfig = await invokeCoreOperation(
    api,
    'videoProject.setWorkspaceConfig',
    [{ defaultProjectsDir: customDir }],
  )
  expect(updatedConfig).toMatchObject({
    configuredDir: customDir,
    effectiveDir: customDir,
    source: 'config',
  })
  const inCustom = await invokeCoreOperation(api, 'videoProject.create', [])
  expect(inCustom.projectPath.startsWith(realpathSync(customDir))).toBe(true)

  const resetConfig = await invokeCoreOperation(
    api,
    'videoProject.setWorkspaceConfig',
    [{ defaultProjectsDir: null }],
  )
  expect(resetConfig.configuredDir).toBeNull()
  expect(resetConfig.effectiveDir).toBe(join(stateRoot, 'user-projects'))
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'publishes an exact mastered playback grant outside the project, reuses it, and regenerates it after clearing',
  async () => {
    const { api, root } = await makeApi()
    apis.push(api)
    const folder = join(root, 'master-project')
    mkdirSync(folder)
    const { sessionId } = await api.videoProject.open({
      projectPath: folder,
      initialize: true,
    })
    const path = join(root, 'source.wav')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=f=350:d=3',
      path,
    ])
    const added = await api.videoProject.importAssets({
      sessionId,
      sourcePaths: [path],
    })
    const assetId = added.project.assets[0]!.id
    const withDuration = await api.videoProject.updateAssetMetadata({
      sessionId,
      expectedRevision: added.project.revision,
      assetId,
      duration: 3,
      width: null,
      height: null,
    })
    await api.videoProject.mutate({
      sessionId,
      expectedRevision: withDuration.project.revision,
      command: { type: 'addClip', assetId },
    })
    const read = () =>
      invokeCoreOperation(api, 'videoProject.masterAudio', [{ sessionId }])
    const first = await read()
    expect(first.calibration.targetStatus).toBe('matched')
    const grant = api.files.mediaGrant(new URL(first.url!).pathname.slice(1))!
    expect(grant.mimeType).toBe('audio/mp4')
    expect(grant.absPath.startsWith(folder + '/')).toBe(false)
    const rerun = await read()
    expect(rerun.handle).toBe(first.handle)
    expect(
      api.files.mediaGrant(new URL(rerun.url!).pathname.slice(1))!.absPath,
    ).toBe(grant.absPath)
    expect(
      await invokeCoreOperation(api, 'videoProject.clearMediaCache', []),
    ).toMatchObject({ removedFiles: 1 })
    const rebuilt = await read()
    expect(rebuilt.calibration).toEqual(first.calibration)
    expect(
      readFileSync(
        api.files.mediaGrant(new URL(rebuilt.url!).pathname.slice(1))!.absPath,
      ).byteLength,
    ).toBeGreaterThan(1024)
  },
)
