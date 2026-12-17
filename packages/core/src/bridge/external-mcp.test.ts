import { randomUUID } from 'node:crypto'
import { DIRECTOR_PROTOCOL } from '../editing/review/director-prompt'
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
  writeFileSync,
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

    // Resources are bound to the selected project (tree, transcripts, exports, handoff).
    const noteWritten = await call('video_handoff_note', {
      summary: '外部 MCP 已完成首轮主旨核对',
      nextFocus: '回到 Cutroom 面板继续精调字幕预设',
      goal: '保持极简快节奏',
    })
    expect(noteWritten.isError, JSON.stringify(noteWritten)).not.toBe(true)
    const firstUris = (await client.listResources()).resources.map((r) => r.uri)
    expect(firstUris).toHaveLength(4)
    for (const uri of firstUris) {
      const resource = await client.readResource({ uri })
      expect(resource.contents[0]?.uri).toBe(uri)
      if (uri.endsWith('/handoff')) {
        const entry = resource.contents[0]
        const handoff = JSON.parse(entry && 'text' in entry ? entry.text : '{}')
        expect(handoff.directorNotes?.goal).toBe('保持极简快节奏')
        expect(handoff.directorNotes?.notes?.at(-1)?.summary).toBe(
          '外部 MCP 已完成首轮主旨核对',
        )
      }
    }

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

    // A second connection with identical clientInfo must select independently.
    await api.bootstrap({ sessionId: second.sessionId })
    await other.connect(
      new StdioClientTransport({ command: endpoint.launcherPath, args: [] }),
    )
    await expect(other.readResource({ uri: firstUris[0]! })).rejects.toThrow()
    const selectOther = (action: string, name?: string) =>
      other.callTool({
        name: 'cutroom_project',
        arguments: { action, ...(name ? { key: key(name) } : {}) },
      })
    expect(parse(await selectOther('status'))).toBeNull()
    expect(
      await other.callTool({ name: 'video_edit_apply', arguments: {} }),
    ).toMatchObject({ _meta: { code: 'project_required' } })
    expect(parse(await selectOther('open', 'First')).projectId).toBe(
      first.projectId,
    )
    expect(await selectOther('open', 'Second')).toMatchObject({
      _meta: { code: 'project_in_use' },
    })
    expect(parse(await selectOther('status')).projectId).toBe(first.projectId)
    expect(
      parse(await call('cutroom_project', { action: 'status' })).projectId,
    ).toBe(second.projectId)
    await call('cutroom_project', { action: 'release' })
    expect(parse(await selectOther('open', 'Second')).projectId).toBe(
      second.projectId,
    )
    expect(await call('video_edit_apply', {})).toMatchObject({
      _meta: { code: 'project_required' },
    })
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
  'blocks unreviewed video delivery and renders a playable private MP4 preview',
  async () => {
    const { api, root } = await makeApi({
      extra: {
        reviewSiteDirectory: join(
          process.cwd(),
          '../../desktop/src/renderer/public/review',
        ),
      },
    })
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
      expect(result.isError).toBe(true)
      expect(result.content).toMatchObject([
        { text: expect.stringContaining('prepare_final') },
      ])
      const preview = await call('video_export', {
        action: 'review',
        stage: 'requested',
      })
      expect(preview.isError, JSON.stringify(preview)).not.toBe(true)
      const job = await api.exportJobs.status(
        await api.videoProject.inspect(created.sessionId),
        parse(preview).jobId,
      )
      expect(job.status).toBe('succeeded')
      expect(job.reviewOnly).toBe(true)
      const history = parse(await call('video_export', { action: 'list' }))
      expect(history.jobs).toHaveLength(0)
      expect(existsSync(job.output!.path)).toBe(true)
      const streams = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', job.output!.path],
          { encoding: 'utf8' },
        ).toString(),
      ).streams
      expect(streams.map((s: { codec_type: string }) => s.codec_type)).toEqual(
        expect.arrayContaining(['video', 'audio']),
      )
      expect(snap.project.projectId).toBe(job.projectId)
      const task = parse(
        await call('video_handoff_note', {
          taskAction: {
            kind: 'create',
            requestId: randomUUID(),
            policy: {
              direction: '保留原画和原声',
              protectedSections: [
                {
                  assetId: added.project.assets[0]!.id,
                  start: 0,
                  end: 1,
                  label: '完整演示',
                },
              ],
            },
          },
        }),
      )
      const approve = async (questionId: string) =>
        parse(
          await call('video_edit_apply', {
            decision: {
              taskId: task.taskId,
              epoch: task.epoch,
              questionId,
              choice: 'approve',
              reply: '已确认此方案',
            },
          }),
        )
      expect((await approve(task.pending.questionId)).approved).toBe(true)
      const current = await api.videoProject.inspect(created.sessionId)
      const command = {
        type: 'updateClip',
        clipId: current.project.clips[0]!.id,
        muted: true,
      }
      const candidate = parse(await call('video_edit_preview', { command }))
      expect(
        candidate.narrativeReview?.proposalId,
        JSON.stringify(candidate),
      ).toBeTruthy()
      const apply = {
        command,
        narrativeReviewId: candidate.narrativeReview.proposalId,
      }
      const wait = parse(await call('video_edit_apply', apply))
      expect(wait.status).toBe('pending_confirmation')
      expect(
        (await api.videoProject.inspect(created.sessionId)).project.revision,
      ).toBe(current.project.revision)
      expect((await approve(wait.questionId)).approved).toBe(true)
      expect((await call('video_edit_apply', apply)).isError).not.toBe(true)
      expect(
        (await api.videoProject.inspect(created.sessionId)).project.clips[0]!
          .muted,
      ).toBe(true)
      const reviewed = await call('video_export', {
        action: 'review',
        stage: 'rough',
      })
      expect(reviewed.isError, JSON.stringify(reviewed)).not.toBe(true)
      const video = parse(reviewed)
      const again = parse(
        await call('video_export', {
          action: 'review',
          stage: 'rough',
          background: true,
        }),
      )
      expect(again.versionId).toBe(video.versionId)
      expect(
        parse(
          await call('video_export', { action: 'status', jobId: video.jobId }),
        ).versionId,
      ).toBe(video.versionId)
      const url = new URL(video.reviewUrl)
      expect((await fetch(url)).status).toBe(200)
      const response = await fetch(new URL(video.versionId + '.mp4', url), {
        headers: { Range: 'bytes=0-7' },
      })
      expect(response.status).toBe(206)
      expect((await response.arrayBuffer()).byteLength).toBe(8)
      expect((await call('video_export', { action: 'start' })).isError).toBe(
        true,
      )
      const batch = {
        batchId: randomUUID(),
        items: [{ versionId: video.versionId, at: 0.2, text: '复看动作' }],
      }
      for (let i = 0; i < 2; i++) {
        const post = await fetch(new URL('batches', url), {
          method: 'POST',
          headers: { Origin: url.origin, 'Content-Type': 'application/json' },
          body: JSON.stringify(batch),
        })
        expect(post.status).toBe(200)
      }
      expect(
        parse(await call('video_handoff_read', { view: 'feedback' })).feedback,
      ).toHaveLength(1)
      expect(
        (await api.videoProject.inspect(created.sessionId)).project.revision,
      ).toBe(current.project.revision + 1)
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

it.skipIf(
  spawnSync('ffmpeg', ['-version']).status !== 0 ||
    spawnSync('ffprobe', ['-version']).status !== 0,
)(
  'verifies caption presets + undo, reviewed companion .srt export, and bidirectional MCP handoff on a real project',
  async () => {
    const { api, root } = await makeApi({
      extra: {
        reviewSiteDirectory: join(
          process.cwd(),
          '../../desktop/src/renderer/public/review',
        ),
      },
    })
    const projectsDir = join(root, 'projects')
    vi.stubEnv('CUTROOM_PROJECTS_DIR', projectsDir)
    const client = new Client({ name: 'Codex MCP Acceptance', version: '1.0' })
    try {
      const { launcherPath } = await api.cliBridge.mcpHost.ensureStarted()
      await client.connect(
        new StdioClientTransport({ command: launcherPath, args: [] }),
      )
      const call = (name: string, args: Record<string, unknown>) =>
        client.callTool({ name, arguments: args })
      const created = parse(
        await call('cutroom_project', {
          action: 'create',
          name: 'DualPathAcceptance',
        }),
      ) as { sessionId: string; projectId: string; key: string }

      const file = join(root, 'clip.mp4')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=160x90:r=30:d=1.2',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:duration=1.2',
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

      // 1. Add clip + subtitle + switch caption preset via MCP, read back, undo, and re-apply
      const applyClipAndSub = await call('video_edit_apply', {
        commands: [
          { type: 'addClip', assetId: added.project.assets[0]!.id },
          {
            type: 'addSubtitle',
            start: 0.1,
            end: 1.0,
            text: 'Cutroom 双端协同实测字幕',
          },
          { type: 'setCaptionStyle', preset: 'dark_card' },
        ],
      })
      expect(applyClipAndSub.isError, JSON.stringify(applyClipAndSub)).not.toBe(
        true,
      )
      const readAfterPreset = parse(await call('video_project_read', {}))
      expect(readAfterPreset.project.captionPresetId).toBe('dark_card')
      expect(readAfterPreset.project.captionStyle.backgroundOpacity).toBe(0.78)

      // Undo preset change and verify rollback, then redo back to dark_card
      const undone = await call('video_edit_history', { action: 'undo' })
      expect(undone.isError, JSON.stringify(undone)).not.toBe(true)
      const redone = await call('video_edit_history', { action: 'redo' })
      expect(redone.isError, JSON.stringify(redone)).not.toBe(true)
      expect(
        parse(await call('video_project_read', {})).project.captionPresetId,
      ).toBe('dark_card')

      // 2. Write shared director note from external MCP and verify both MCP resource & in-app handoffBrief see it
      const noteRes = await call('video_handoff_note', {
        goal: '全片保持极简高效口播节奏',
        styleDirective: '暖黑底卡字幕 + 1080P 推荐成片',
        summary: '已完成 S01 字幕与暖黑底卡样式配置',
        nextFocus: '回到 Cutroom 面板核对封面并一键交付',
      })
      expect(noteRes.isError, JSON.stringify(noteRes)).not.toBe(true)
      const notesRead = parse(
        await call('video_handoff_read', { view: 'notes' }),
      )
      expect(notesRead.directorNotes.goal).toBe('全片保持极简高效口播节奏')
      const handoffUri = (await client.listResources()).resources.find((r) =>
        r.uri.endsWith('/handoff'),
      )?.uri
      expect(handoffUri).toBeTruthy()
      const handoffEntry = (await client.readResource({ uri: handoffUri! }))
        .contents[0]
      const handoffDoc = JSON.parse(
        handoffEntry && 'text' in handoffEntry ? handoffEntry.text : '{}',
      )
      expect(handoffDoc.directorNotes.notes.at(-1).summary).toBe(
        '已完成 S01 字幕与暖黑底卡样式配置',
      )
      const bridgeVersion = await api.host.bridgeProjectVersion(
        created.sessionId,
      )
      expect(bridgeVersion?.directorNotesSummary).toContain(
        '已完成 S01 字幕与暖黑底卡样式配置',
      )

      // 3. Direct agent video export is blocked. Verify the same timeline via independent MCP review.
      await api.videoProject.updateProjectSettings({
        sessionId: created.sessionId,
        settings: { defaultExport: { brandOutro: false } },
      })
      const exp = await call('video_export', {
        action: 'start',
        preset: 'recommended',
        exportSrt: true,
        filename: 'dual-path-delivery',
      })
      expect(exp.isError).toBe(true)
      expect(exp.content).toMatchObject([
        { text: expect.stringContaining('prepare_final') },
      ])
      const checked = async (name: string, args: Record<string, unknown>) => {
        const result = await call(name, args)
        expect(result.isError, JSON.stringify(result)).not.toBe(true)
        return parse(result)
      }
      const task = await checked('video_handoff_note', {
        taskAction: {
          kind: 'create',
          requestId: randomUUID(),
          policy: { direction: '保留字幕和测试音', protectedSections: [] },
        },
      })
      expect(task.reviewUrl).toMatch(/^http:\/\/127\.0\.0\.1:/)
      const opening = await fetch(task.reviewUrl + 'state')
      expect(opening.status).toBe(200)
      expect(await opening.json()).toMatchObject({
        versions: [],
        progress: { direction: '保留字幕和测试音' },
      })
      await checked('video_edit_apply', {
        decision: {
          taskId: task.taskId,
          epoch: task.epoch,
          questionId: task.pending.questionId,
          choice: 'approve',
          reply: '确认方案',
        },
      })
      const { versionId, sha256 } = await checked('video_export', {
        action: 'prepare_final',
      })
      const delivery = {
        action: 'deliver',
        versionId,
        qa: '测试字幕与音频',
        confirmation: '确认交付该版本',
        exportSrt: true,
      }
      expect((await call('video_export', delivery)).isError).toBe(true)
      // Synthetic host reports exercise the protocol, not a real viewer.
      const report = {
        versionId,
        sha256,
        visual: 'full',
        audio: 'listened',
        summary: '字幕与测试音',
        issues: [],
      }
      const self = await checked('video_handoff_note', {
        assessment: { ...report, role: 'director' },
      })
      expect(self.reviewMediaUrl).not.toContain(task.reviewUrl)
      expect(
        (await fetch(self.reviewMediaUrl, { headers: { Range: 'bytes=0-7' } }))
          .status,
      ).toBe(206)
      expect((await fetch(new URL('state', self.reviewMediaUrl))).status).toBe(
        410,
      )
      const reviewer = new Client({
        name: 'Codex MCP Acceptance',
        version: '1.0',
      })
      try {
        await reviewer.connect(
          new StdioClientTransport({ command: launcherPath, args: [] }),
        )
        const opened = await reviewer.callTool({
          name: 'cutroom_project',
          arguments: { action: 'open', key: created.key, reviewOnly: true },
        })
        expect(parse(opened).reviewOnly).toBe(true)
        const independent = await reviewer.callTool({
          name: 'video_handoff_note',
          arguments: {
            assessment: {
              ...report,
              role: 'independent',
              hostReview: {
                freshContext: true,
                subagent: true,
                observations: [
                  { at: 0.4, kind: 'video', detail: '黑色背景上出现卡片字幕' },
                  { at: 0.6, kind: 'audio', detail: '持续的单频测试音' },
                ],
              },
            },
          },
        })
        // An ordinary second connection cannot attest its own independence.
        expect(independent.isError).toBe(true)
        expect((await call('video_export', delivery)).isError).toBe(true)
        // Seed the trusted boundary only for this SRT integration test.
        const { seedReview } =
          await import('../editing/review/scenes-test-fixture')
        const { update, active } = await import('../editing/review/tasks')
        const snapshot = await api.videoProject.inspect(created.sessionId)
        await update(snapshot, (db) => {
          const t = active(db)!,
            v = t.versions.find((x) => x.versionId === versionId)!
          const child = 'e'.repeat(64)
          seedReview(t, v, child)
          v.assessments!.push({
            versionId,
            sha256,
            visual: 'full',
            audio: 'listened',
            issues: [],
            summary: '测试音与字幕',
            role: 'independent',
            reviewer: child,
            receiptEpoch: t.epoch,
            submittedAt: Date.now(),
            evidence: {
              source: 'host',
              hostSession: child,
              recipientHash: 'test',
              start: 0,
              end: v.duration,
              media: [],
              observations: [
                { at: 0.4, kind: 'video', detail: '黑色背景上出现卡片字幕' },
                { at: 0.6, kind: 'audio', detail: '持续的单频测试音' },
              ],
            },
          })
        })
      } finally {
        await reviewer.close()
      }
      const job = await checked('video_export', delivery)
      expect(job.status).toBe('delivered')
      expect(existsSync(job.exportPath)).toBe(true)
      expect(job.srtPath).toBeTruthy()
      expect(existsSync(job.srtPath!)).toBe(true)
      const srtText = readFileSync(job.srtPath!, 'utf8')
      expect(srtText).toContain('00:00:00,100 --> 00:00:01,000')
      expect(srtText).toContain('Cutroom 双端协同实测字幕')
    } finally {
      await client.close()
      await api.close()
      vi.unstubAllEnvs()
      rmSync(root, { recursive: true, force: true })
    }
  },
  60000,
)

it('GAP-1: auto-reconnects external stdio cutroom-mcp transparently after host restarts on a new port', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-mcp-reconnect-'))
  const delegate = {
    resolveSessionId: () => null,
    listToolSchemas: () => [],
    executeTool: async () => ({ content: [], isError: false }),
  }
  const host1 = new CutroomMcpHost(dir, delegate)
  let host2: CutroomMcpHost | null = null
  const client = new Client({ name: 'reconnect-client', version: '1.0.0' })
  try {
    const ep1 = await host1.ensureStarted()
    const transport = new StdioClientTransport({
      command: ep1.launcherPath,
      args: [],
    })
    await client.connect(transport)
    expect((await client.listTools()).tools.map((t) => t.name)).toContain(
      'cutroom_project',
    )

    // Simulate Cutroom Desktop restart: close host1, start host2 on a new ephemeral port
    await host1.close()
    host2 = new CutroomMcpHost(dir, delegate)
    const ep2 = await host2.ensureStarted()
    expect(ep2.url).not.toBe(ep1.url)

    // Existing stdio client transparently reconnects and succeeds without restarting!
    const toolsAfterRestart = await client.listTools()
    expect(toolsAfterRestart.tools.map((t) => t.name)).toContain(
      'cutroom_project',
    )
  } finally {
    await client.close().catch(() => {})
    await host1.close().catch(() => {})
    await host2?.close().catch(() => {})
    rmSync(dir, { recursive: true, force: true })
  }
})

it('U3: aborts in-flight host call and settles cleanly when external stdio cutroom-mcp is hard-killed (SIGKILL)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-mcp-sigkill-'))
  let toolStartedResolve!: () => void
  const toolStarted = new Promise<void>((r) => {
    toolStartedResolve = r
  })
  let abortedObserved = false
  let settledResolve!: () => void
  const settled = new Promise<void>((r) => {
    settledResolve = r
  })
  const delegate = {
    resolveSessionId: () => 'session-u3',
    listToolSchemas: () => [
      {
        name: 'video_project_read',
        description: 'slow read for U3 SIGKILL test',
        parameters: { type: 'object', properties: {} },
      },
    ],
    executeTool: async (
      _sessionId: string,
      _name: string,
      _args: Record<string, unknown>,
      signal: AbortSignal,
    ) => {
      toolStartedResolve()
      await new Promise<void>((resolve) => {
        if (signal.aborted) {
          abortedObserved = true
          resolve()
          return
        }
        signal.addEventListener(
          'abort',
          () => {
            abortedObserved = true
            resolve()
          },
          { once: true },
        )
      })
      settledResolve()
      return { content: [], isError: true }
    },
  }
  const host = new CutroomMcpHost(dir, delegate)
  const client = new Client({ name: 'sigkill-client', version: '1.0.0' })
  try {
    const ep = await host.ensureStarted()
    const transport = new StdioClientTransport({
      command: ep.launcherPath,
      args: [],
    })
    await client.connect(transport)

    const inFlight = client
      .callTool({ name: 'video_project_read', arguments: {} })
      .catch((err) => ({ crashed: String(err) }))
    await toolStarted

    const pid = transport.pid
    expect(pid).toBeTruthy()
    process.kill(pid!, 'SIGKILL')

    await Promise.race([
      settled,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('U3 host did not abort after SIGKILL')),
          4000,
        ),
      ),
    ])
    expect(abortedObserved).toBe(true)
    await inFlight
  } finally {
    await client.close().catch(() => {})
    await host.close().catch(() => {})
    rmSync(dir, { recursive: true, force: true })
  }
})

it('exposes initialize.instructions, project-independent cutroom_skill (#ID slices), and projectSkills on bind', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-mcp-skills-'))
  const projDir = join(dir, 'demo-project')
  mkdirSync(join(projDir, '.cutroom', 'skills', 'channel-style'), {
    recursive: true,
  })
  writeFileSync(
    join(projDir, '.cutroom', 'skills', 'channel-style', 'SKILL.md'),
    [
      '---',
      'name: channel-style',
      'description: Custom channel watermark and pacing rules.',
      '---',
      '# Channel Style',
      'Always keep watermark top-right.',
    ].join('\n'),
  )
  const binding = {
    sessionId: 'sess-sk',
    projectId: 'proj-sk',
    name: 'Demo Project',
    path: projDir,
    identity: 'id-sk',
  }
  const delegate = {
    resolveSessionId: () => null,
    listToolSchemas: () => [],
    executeTool: async () => ({ content: [], isError: false }),
    externalProjects: {
      list: async () => [
        {
          key: 'key-demo',
          name: binding.name,
          path: binding.path,
          sessionId: binding.sessionId,
          identity: binding.identity,
        },
      ],
      inspect: async () => binding,
      open: async () => binding,
      create: async () => binding,
      createRoot: async () => dir,
      transcripts: async () => [],
    },
  }
  const host = new CutroomMcpHost(dir, delegate)
  const client = new Client({ name: 'skill-client', version: '1.0.0' })
  try {
    const ep = await host.ensureStarted()
    const transport = new StdioClientTransport({
      command: ep.launcherPath,
      args: [],
    })
    await client.connect(transport)

    // 1) initialize.instructions present
    const instructions = client.getInstructions()
    expect(instructions).toContain('cutroom_skill')
    expect(instructions).toContain('stage_pip')
    expect(instructions).toContain(DIRECTOR_PROTOCOL)

    // 2) cutroom_skill works BEFORE any project is bound
    const listRes = await client.callTool({
      name: 'cutroom_skill',
      arguments: { action: 'list' },
    })
    const listed = JSON.parse(
      (listRes.content as Array<{ text: string }>)[0]!.text,
    )
    expect(listed.projectBound).toBe(false)
    expect(listed.skills.map((s: { name: string }) => s.name)).toContain(
      'motion-director',
    )

    for (const [name, reference] of [
      ['script-writer', 'references/script.md#W1'],
      ['script-writer', 'references/hooks.md#H1'],
      ['concept-explainer', 'references/demo.md#C1'],
    ]) {
      const result = parse(
        await client.callTool({
          name: 'cutroom_skill',
          arguments: { action: 'read', name: 'cutroom-' + name, reference },
        }),
      )
      expect(result.content).toContain('### ' + reference!.split('#')[1])
    }
    // 3) cutroom_skill supports cutroom- prefix alias + #ID section slice
    const sliceRes = await client.callTool({
      name: 'cutroom_skill',
      arguments: {
        action: 'read',
        name: 'cutroom-motion-director',
        reference: 'references/styles/industrial-hardware.md#IH1',
      },
    })
    const sliced = JSON.parse(
      (sliceRes.content as Array<{ text: string }>)[0]!.text,
    )
    expect(sliced.name).toBe('motion-director')
    expect(sliced.content).toContain('### IH1')
    const recipe = parse(
      await client.callTool({
        name: 'cutroom_skill',
        arguments: {
          action: 'read',
          name: 'editorial-director',
          reference: 'references/direction-and-review.md#D3',
        },
      }),
    )
    expect(recipe.content).toContain('### D3')
    expect(recipe.content).toContain('requestAssessment')
    expect(recipe.content).not.toContain('### D2')

    // 4) Opening a project exposes .cutroom/skills in projectSkills and cutroom_skill
    const openRes = await client.callTool({
      name: 'cutroom_project',
      arguments: { action: 'open', key: 'key-demo' },
    })
    const opened = JSON.parse(
      (openRes.content as Array<{ text: string }>)[0]!.text,
    )
    expect(opened.key).toBe('key-demo')
    expect(opened.projectSkills.map((s: { name: string }) => s.name)).toContain(
      'channel-style',
    )

    const customRes = await client.callTool({
      name: 'cutroom_skill',
      arguments: { action: 'read', name: 'channel-style' },
    })
    const custom = JSON.parse(
      (customRes.content as Array<{ text: string }>)[0]!.text,
    )
    expect(custom.source).toBe('project')
    expect(custom.content).toContain('Always keep watermark top-right.')
  } finally {
    await client.close().catch(() => {})
    await host.close().catch(() => {})
    rmSync(dir, { recursive: true, force: true })
  }
})

it('stdio bridge auto-restores boundProjectKey after restart and never retries timed-out tools/call', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-mcp-rebind-'))
  const projDir = join(dir, 'rebind-proj')
  mkdirSync(projDir, { recursive: true })
  const binding = {
    sessionId: 'sess-rb',
    projectId: 'proj-rb',
    name: 'Rebind Project',
    path: projDir,
    identity: 'id-rb',
  }
  let slowCalls = 0
  const makeDelegate = () => ({
    resolveSessionId: () => null,
    listToolSchemas: () => [
      {
        name: 'video_project_read',
        description: 'read project',
        parameters: { type: 'object', properties: {} },
      },
      {
        name: 'video_cover',
        description: 'slow mutating cover',
        parameters: {
          type: 'object',
          properties: { action: { type: 'string' } },
        },
      },
    ],
    executeTool: async (_sid: string, toolName: string) => {
      if (toolName === 'video_cover') {
        slowCalls += 1
        await new Promise((r) => setTimeout(r, 400))
        return {
          content: [{ type: 'text' as const, text: '{"ok":true}' }],
          isError: false,
        }
      }
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ projectId: binding.projectId }),
          },
        ],
        isError: false,
      }
    },
    externalProjects: {
      list: async () => [
        {
          key: 'key-rb',
          name: binding.name,
          path: binding.path,
          sessionId: binding.sessionId,
          identity: binding.identity,
        },
      ],
      inspect: async () => binding,
      open: async () => binding,
      create: async () => binding,
      createRoot: async () => dir,
      transcripts: async () => [],
    },
  })

  const host1 = new CutroomMcpHost(dir, makeDelegate())
  let host2: CutroomMcpHost | null = null
  const client = new Client({ name: 'rebind-client', version: '1.0.0' })
  try {
    const ep1 = await host1.ensureStarted()
    const transport = new StdioClientTransport({
      command: ep1.launcherPath,
      args: [],
      env: { ...process.env, CUTROOM_MCP_HTTP_TIMEOUT_MS: '180' },
    })
    await client.connect(transport)

    // Bind project on host1
    await client.callTool({
      name: 'cutroom_project',
      arguments: { action: 'open', key: 'key-rb' },
    })

    // Restart Cutroom host on a new port
    await host1.close()
    host2 = new CutroomMcpHost(dir, makeDelegate())
    await host2.ensureStarted()

    // Calling video_project_read directly succeeds because stdio auto-rebound key-rb!
    const readRes = await client.callTool({
      name: 'video_project_read',
      arguments: {},
    })
    expect(readRes.isError).not.toBe(true)
    expect((readRes.content as Array<{ text: string }>)[0]!.text).toContain(
      'proj-rb',
    )

    // Slow mutating tool times out at 180ms and MUST NOT be retried a second time!
    await expect(
      client.callTool({
        name: 'video_cover',
        arguments: { action: 'expand' },
      }),
    ).rejects.toThrow(/超时/)
    await new Promise((r) => setTimeout(r, 350))
    expect(slowCalls).toBe(1)
  } finally {
    await client.close().catch(() => {})
    await host1.close().catch(() => {})
    await host2?.close().catch(() => {})
    rmSync(dir, { recursive: true, force: true })
  }
})

it('requires transport-confirmed takeover across live stdio conversations and protects the previous project after failed selection', async () => {
  const { api, root } = await makeApi()
  const projects = join(root, 'projects')
  mkdirSync(projects)
  vi.stubEnv('CUTROOM_PROJECTS_DIR', projects)
  const first = new Client({ name: 'owner', version: '1' })
  const second = new Client(
    { name: 'next', version: '1' },
    { capabilities: { elicitation: { form: {} } } },
  )
  let allow = false
  const { ElicitRequestSchema } =
    await import('@modelcontextprotocol/sdk/types.js')
  second.setRequestHandler(ElicitRequestSchema, async (req) => {
    expect(req.params.message).toContain('One')
    return allow
      ? { action: 'accept' as const, content: { confirm: true } }
      : { action: 'decline' as const }
  })
  const select = (client: Client, args: Record<string, unknown>) =>
    client.callTool({ name: 'cutroom_project', arguments: args })
  try {
    const { launcherPath } = await api.cliBridge.mcpHost.ensureStarted()
    for (const client of [first, second])
      await client.connect(
        new StdioClientTransport({ command: launcherPath, args: [] }),
      )
    const one = parse(await select(first, { action: 'create', name: 'One' }))
    const two = parse(await select(second, { action: 'create', name: 'Two' }))
    expect(one.projectId).not.toBe(two.projectId)
    const args = { action: 'open', key: one.key }
    const conflict = await select(second, args)
    expect(conflict.isError).toBe(true)
    const { takeoverId } = parse(conflict)
    expect(takeoverId).toBeTruthy()
    const takeover = { ...args, takeoverId, userReply: '确认接管' }
    await expect(select(second, takeover)).rejects.toThrow('用户未授权接管')
    expect(parse(await select(first, { action: 'status' })).projectId).toBe(
      one.projectId,
    )
    allow = true
    expect(parse(await select(second, takeover)).projectId).toBe(one.projectId)
    expect(parse(await select(first, { action: 'status' }))).toBeNull()
  } finally {
    await Promise.all([first.close(), second.close()])
    await api.close()
    vi.unstubAllEnvs()
    rmSync(root, { recursive: true, force: true })
  }
}, 20000)
