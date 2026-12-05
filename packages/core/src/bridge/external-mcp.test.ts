import { expect, it, vi } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { CutroomMcpHost } from './cutroom-mcp-host'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { execFileSync, spawnSync } from 'node:child_process'
import { makeApi } from '../api/test-helpers'

it('negotiates with an official HTTP client before any project is open', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-mcp-http-'))
  const host = new CutroomMcpHost(dir, {
    resolveSessionId: () => null,
    listToolSchemas: () => [],
    executeTool: async () => ({ content: [], isError: false }),
  })
  const client = new Client({ name: 'contract-client', version: '1.0.0' })
  try {
    const { url, token } = await host.ensureStarted()
    const transport = new StreamableHTTPClientTransport(new URL(url + '/mcp'), {
      requestInit: { headers: { Authorization: 'Bearer ' + token } },
    })
    await client.connect(transport)
    const result = await client.listTools()
    expect(result.tools.map((t) => t.name)).toContain('cutroom_project')
    expect(await client.listResourceTemplates()).toEqual({
      resourceTemplates: [],
    })
    const headers = {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'mcp-session-id': transport.sessionId!,
      'mcp-protocol-version': '2025-11-25',
    }
    const post = (extras: Record<string, string> = {}) =>
      fetch(url + '/mcp', {
        method: 'POST',
        headers: { ...headers, ...extras },
        body: JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/list' }),
      })
    expect((await post({ Authorization: 'Bearer invalid' })).status).toBe(401)
    expect((await post({ Origin: 'https://unrelated.invalid' })).status).toBe(
      403,
    )
    expect((await fetch(url + '/mcp', { headers })).status).toBe(405)
    expect((await post({ 'mcp-protocol-version': '2099-01-01' })).status).toBe(
      400,
    )
    await transport.terminateSession()
    expect((await post()).status).toBe(404)
  } finally {
    await client.close()
    await host.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

const parse = (result: Awaited<ReturnType<Client['callTool']>>) =>
  JSON.parse((result.content as { text: string }[])[0]!.text)

const approvalAsks = (
  api: Awaited<ReturnType<typeof makeApi>>['api'],
  id: string,
) =>
  api.host.sessionLog(id)?.events.filter((e) => e.type === 'approval/asked')
    .length ?? 0

it('lets a local HTTP/stdio client create, edit, undo, animate and read without any approval prompt', async () => {
  const { api, root, events } = await makeApi()
  const projectsDir = join(root, 'projects')
  mkdirSync(projectsDir)
  vi.stubEnv('CUTROOM_PROJECTS_DIR', projectsDir)
  const client = new Client({ name: 'Cutroom Test Editor', version: '9.1' })
  const other = new Client({ name: 'Cutroom Test Editor', version: '9.1' })
  try {
    const endpoint = await api.cliBridge.mcpHost.ensureStarted()
    const transport = new StreamableHTTPClientTransport(
      new URL(endpoint.url + '/mcp'),
      {
        requestInit: { headers: { Authorization: 'Bearer ' + endpoint.token } },
      },
    )
    await client.connect(transport)
    const call = (name: string, args: Record<string, unknown>) =>
      client.callTool({ name, arguments: args })
    expect(
      parse(await call('cutroom_project', { action: 'list' })).projects,
    ).toEqual([])

    // No focused project and no human confirmation: create runs directly.
    const firstCreate = await call('cutroom_project', {
      action: 'create',
      name: 'First',
    })
    expect(firstCreate.isError, JSON.stringify(firstCreate)).not.toBe(true)
    const first = parse(firstCreate) as {
      projectId: string
      sessionId: string
    }
    expect(readdirSync(projectsDir)).toHaveLength(1)
    const secondCreate = await call('cutroom_project', {
      action: 'create',
      name: 'Second',
    })
    expect(secondCreate.isError, JSON.stringify(secondCreate)).not.toBe(true)
    const second = parse(secondCreate) as {
      projectId: string
      sessionId: string
    }

    const inventory = parse(await call('cutroom_project', { action: 'list' }))
      .projects as { key: string; name: string }[]
    const key = (name: string) => inventory.find((p) => p.name === name)!.key
    const opened = parse(
      await call('cutroom_project', { action: 'open', key: key('First') }),
    )
    expect(opened).toMatchObject({
      projectId: first.projectId,
      sessionId: first.sessionId,
    })
    // The desktop follows the external selection with no prompt.
    expect(events).toContainEqual(
      expect.objectContaining({
        event: 'video_project_activated',
        session_id: first.sessionId,
        project_id: first.projectId,
        source: 'external_mcp',
      }),
    )

    const firstProjectPath = (await api.videoProject.inspect(first.sessionId))
      .projectPath
    const raw = () =>
      readFileSync(join(firstProjectPath, 'timeline.json'), 'utf8')
    const original = raw()
    const beforeThesis = (await api.videoProject.inspect(first.sessionId))
      .project.structure?.thesis
    const apply = { ops: [{ op: 'set_thesis', thesis: '外部直连测试' }] }
    const changed = await call('video_structure_apply', apply)
    expect(changed.isError, JSON.stringify(changed)).not.toBe(true)
    expect(raw()).not.toBe(original)
    expect(
      (await api.videoProject.inspect(first.sessionId)).project.structure
        ?.thesis,
    ).toBe('外部直连测试')
    expect(approvalAsks(api, first.sessionId)).toBe(0)

    // Every external write lands in the same undo history as the desktop.
    const undone = await call('video_edit_history', { action: 'undo' })
    expect(undone.isError, JSON.stringify(undone)).not.toBe(true)
    expect(
      (await api.videoProject.inspect(first.sessionId)).project.structure
        ?.thesis,
    ).toBe(beforeThesis)
    const redone = await call('video_edit_history', { action: 'redo' })
    expect(redone.isError, JSON.stringify(redone)).not.toBe(true)
    expect(
      (await api.videoProject.inspect(first.sessionId)).project.structure
        ?.thesis,
    ).toBe('外部直连测试')

    // Resources are bound to the selected project.
    const firstUris = (await client.listResources()).resources.map((r) => r.uri)
    expect(firstUris).toHaveLength(3)
    for (const uri of firstUris)
      expect((await client.readResource({ uri })).contents[0]?.uri).toBe(uri)

    // Retrying with the same operation id returns the recorded result.
    const keyedEdit = () =>
      client.callTool({
        name: 'video_structure_apply',
        arguments: apply,
        _meta: { 'cutroom/operationId': 'set-thesis' },
      })
    const keyed = await keyedEdit()
    expect(await keyedEdit()).toEqual(keyed)
    const conflict = await client.callTool({
      name: 'video_structure_apply',
      arguments: { ops: [] },
      _meta: { 'cutroom/operationId': 'set-thesis' },
    })
    expect(conflict).toMatchObject({
      isError: true,
      _meta: { code: 'id_conflict' },
    })

    // Switching the binding writes only the selected project.
    expect(
      (await call('cutroom_project', { action: 'open', key: key('Second') }))
        .isError,
    ).not.toBe(true)
    expect(
      (
        await call('video_structure_apply', {
          ops: [{ op: 'set_thesis', thesis: '第二个工程' }],
        })
      ).isError,
    ).not.toBe(true)
    expect(
      (await api.videoProject.inspect(second.sessionId)).project.structure
        ?.thesis,
    ).toBe('第二个工程')
    expect(
      (await api.videoProject.inspect(first.sessionId)).project.structure
        ?.thesis,
    ).toBe('外部直连测试')
    expect(approvalAsks(api, second.sessionId)).toBe(0)

    // 2D/3D motion authoring executes directly through the external facade.
    const revision = (await api.videoProject.inspect(second.sessionId)).project
      .revision
    const begun = await call('video_motion_begin', {
      sceneId: 'mcp-3d',
      name: '3D 直连',
      story: '一个方块升起',
      startFrame: 0,
      durationFrames: 30,
      expectedVersion: 0,
      expectedRevision: revision,
      mode: 'stage',
      scene3d: {
        parts: [
          {
            id: 'box',
            name: 'box',
            geometry: { kind: 'box', size: [1, 1, 1] },
            material: { color: '#e0a060' },
            keyframes: [
              { frame: 0, position: [0, 0, 0] },
              { frame: 30, position: [0, 1.2, 0] },
            ],
          },
        ],
        camera: {
          kind: 'perspective',
          keyframes: [
            {
              frame: 0,
              position: [3, 2, 4],
              lookAt: [0, 0.4, 0],
              fov: 40,
            },
          ],
        },
        lights: [{ kind: 'ambient', color: '#ffffff', intensity: 1 }],
      },
    })
    expect(begun.isError, JSON.stringify(begun)).not.toBe(true)
    const work = parse(begun) as { workId: string; seq: number }
    expect(work.workId).toBeTruthy()
    // A unit-test host has no motion renderer; cancel the drawing and exercise
    // the 3D scene write/read path, which renders in the Electron acceptance run.
    const cancelled = await call('video_motion_cancel', {
      workId: work.workId,
      expectedSeq: work.seq,
    })
    expect(cancelled.isError, JSON.stringify(cancelled)).not.toBe(true)
    const sceneRevision = (await api.videoProject.inspect(second.sessionId))
      .project.revision
    const scene3d = {
      parts: [
        {
          id: 'box',
          name: 'box',
          geometry: { kind: 'box', size: [1, 1, 1] },
          material: { color: '#e0a060' },
          keyframes: [
            { frame: 0, position: [0, 0, 0] },
            { frame: 30, position: [0, 1.2, 0] },
          ],
        },
      ],
      camera: {
        kind: 'perspective',
        keyframes: [
          { frame: 0, position: [3, 2, 4], lookAt: [0, 0.4, 0], fov: 40 },
        ],
      },
      lights: [{ kind: 'ambient', color: '#ffffff', intensity: 1 }],
    }
    const createdScene = await call('video_scene3d_edit', {
      sceneId: 'mcp-3d',
      expectedRevision: sceneRevision,
      edit: {
        type: 'create',
        name: '3D 直连',
        startFrame: 0,
        durationFrames: 30,
        scene3d,
      },
    })
    expect(createdScene.isError, JSON.stringify(createdScene)).not.toBe(true)
    const readScene = parse(
      await call('video_scene3d_read', { sceneId: 'mcp-3d', frame: 15 }),
    ) as { sceneId?: string; scene3d?: { parts?: unknown[] } }
    expect(readScene.sceneId).toBe('mcp-3d')
    expect(readScene.scene3d?.parts).toHaveLength(1)
    const updatedScene = await call('video_scene3d_edit', {
      sceneId: 'mcp-3d',
      expectedRevision: sceneRevision + 1,
      edit: {
        type: 'updatePart',
        partId: 'box',
        patch: { material: { color: '#ffd27a' } },
      },
    })
    expect(updatedScene.isError, JSON.stringify(updatedScene)).not.toBe(true)

    expect(events).toContainEqual(
      expect.objectContaining({
        event: 'video_agent_activity',
        source: 'external_mcp',
        agentLabel: 'Cutroom Test Editor 9.1',
        clientInfo: { name: 'Cutroom Test Editor', version: '9.1' },
      }),
    )

    // 3D and motion authoring are on the external facade.
    const listed = (await client.listTools()).tools.map((t) => t.name)
    expect(listed).toEqual(
      expect.arrayContaining([
        'video_tree_read',
        'video_edit_apply',
        'video_export',
        'video_scene3d_read',
        'video_scene3d_edit',
        'video_motion_read',
        'video_motion_begin',
        'video_motion_object',
        'video_motion_inspect',
        'video_motion_finish',
        'video_motion_cancel',
        'platform_list',
        'platform_publish',
      ]),
    )
    expect(listed).not.toContain('video_motion_part_read')
    expect(listed).not.toContain('video_motion_part_set')
    expect(listed).not.toContain('douyin_video_list')

    expect((await client.listPrompts()).prompts).toHaveLength(2)
    expect(
      (
        await client.getPrompt({
          name: 'make-topic-film',
          arguments: { topic: '飞鸟' },
        })
      ).messages[0]?.content,
    ).toMatchObject({ type: 'text', text: expect.stringContaining('飞鸟') })

    // A second connection is bound to the desktop's current project and cannot
    // read the first connection's project resources.
    await api.bootstrap({ sessionId: second.sessionId })
    await other.connect(
      new StdioClientTransport({ command: endpoint.launcherPath, args: [] }),
    )
    await expect(other.readResource({ uri: firstUris[0]! })).rejects.toThrow()
    expect(
      parse(
        await other.callTool({
          name: 'cutroom_project',
          arguments: { action: 'status' },
        }),
      ).projectId,
    ).toBe(second.projectId)
    expect(
      parse(await call('cutroom_project', { action: 'status' })).projectId,
    ).toBe(second.projectId)
  } finally {
    await Promise.allSettled([client.close(), other.close()])
    await api.close()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    rmSync(root, { recursive: true, force: true })
  }
}, 60000)

it('creates and opens projects from a headless host with no focused project and no consent gate', async () => {
  const { api, root, events } = await makeApi()
  const projectsDir = join(root, 'projects')
  mkdirSync(projectsDir)
  vi.stubEnv('CUTROOM_PROJECTS_DIR', projectsDir)
  const client = new Client({ name: 'Headless Client', version: '1.0' })
  try {
    const { launcherPath } = await api.cliBridge.mcpHost.ensureStarted()
    await client.connect(
      new StdioClientTransport({ command: launcherPath, args: [] }),
    )
    const created = await client.callTool({
      name: 'cutroom_project',
      arguments: { action: 'create', name: 'Headless' },
    })
    expect(created.isError, JSON.stringify(created)).not.toBe(true)
    const payload = parse(created) as { projectId: string; sessionId: string }
    expect(payload.projectId).toBeTruthy()
    expect(readdirSync(projectsDir)).toHaveLength(1)
    expect(events).toContainEqual(
      expect.objectContaining({
        event: 'video_project_activated',
        session_id: payload.sessionId,
        source: 'external_mcp',
      }),
    )
  } finally {
    await client.close()
    await api.close()
    vi.unstubAllEnvs()
    rmSync(root, { recursive: true, force: true })
  }
})

it.skipIf(
  spawnSync('ffmpeg', ['-version']).status !== 0 ||
    spawnSync('ffprobe', ['-version']).status !== 0,
)(
  'creates a project and returns a real exported MP4 with no consent callback',
  async () => {
    const { api, root } = await makeApi()
    const projectsDir = join(root, 'projects')
    vi.stubEnv('CUTROOM_PROJECTS_DIR', projectsDir)
    const client = new Client({ name: 'SDK film client', version: '1.0' })
    try {
      const { launcherPath } = await api.cliBridge.mcpHost.ensureStarted()
      await client.connect(
        new StdioClientTransport({ command: launcherPath, args: [] }),
      )
      const call = (name: string, args: Record<string, unknown>) =>
        client.callTool({ name, arguments: args })
      const created = parse(
        await call('cutroom_project', { action: 'create', name: 'ExportDemo' }),
      ) as { sessionId: string }
      const snap = await api.videoProject.inspect(created.sessionId)
      const file = join(root, 'source.mp4')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=navy:s=128x72:r=30:d=1',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=340:duration=1',
        '-c:v',
        'libx264',
        '-c:a',
        'aac',
        '-shortest',
        file,
      ])
      const added = await api.videoProject.importAssets({
        sessionId: created.sessionId,
        sourcePaths: [file],
      })
      const edit = await call('video_edit_apply', {
        command: { type: 'addClip', assetId: added.project.assets[0]!.id },
      })
      expect(edit.isError, JSON.stringify(edit)).not.toBe(true)
      await api.videoProject.updateProjectSettings({
        sessionId: created.sessionId,
        settings: { defaultExport: { brandOutro: false } },
      })
      const result = await call('video_export', {
        action: 'start',
        resolutionPreset: '720p',
        filename: 'via-mcp',
      })
      expect(result.isError, JSON.stringify(result)).not.toBe(true)
      const job = parse(result)
      expect(job.status).toBe('succeeded')
      const history = parse(await call('video_export', { action: 'list' }))
      expect(history.jobs[0].jobId).toBe(job.jobId)
      expect(existsSync(job.output.path)).toBe(true)
      const streams = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', job.output.path],
          { encoding: 'utf8' },
        ).toString(),
      ).streams
      expect(streams.map((s: { codec_type: string }) => s.codec_type)).toEqual(
        expect.arrayContaining(['video', 'audio']),
      )
      expect(snap.project.projectId).toBe(job.projectId)
      expect(approvalAsks(api, created.sessionId)).toBe(0)
    } finally {
      await client.close()
      await api.close()
      vi.unstubAllEnvs()
      rmSync(root, { recursive: true, force: true })
    }
  },
  60000,
)
