import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mcpTestClient as client } from './mcp-test-client'
import { expect, it } from 'vitest'
import { HarnessHost } from '../harness/host/host'
import {
  PERMISSION_ALLOW,
  PERMISSION_QUESTION_ID,
} from '../harness/projection/interactions'
import { ExportJobService } from '../editing/export-jobs'
import { VideoProjectService } from '../editing/project-store'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { externalMcpProjects } from './external-mcp-projects'
import type { CliBridgeAdapter, CliBridgeTurnInput } from './types'

it('binds a native edit, its replay, errors and interactive results to the originating project', async () => {
  const root = mkdtempSync(join(tmpdir(), 'cutroom-mcp-operations-'))
  const host = await HarnessHost.create({
    root,
    eventSink: () => {},
    stateRoot: join(root, 'home'),
    stateRootSource: 'explicit',
    emperorHomePrepared: false,
  })
  const service = new VideoProjectService({
    getSession: (id) => host.kept.sessionStore.get(id),
    createBuildSession: (path, title) =>
      host.kept.sessionStore.create(title, {
        mode: 'build',
        project: { project_path: path },
      }),
  })
  const jobs = new ExportJobService()
  host.installVideoProjectTools(service, undefined, undefined, undefined, {
    agentExport: { jobs, renderer: {} },
  })
  mkdirSync(join(root, 'first'))
  mkdirSync(join(root, 'second'))
  const first = await service.open({
    projectPath: join(root, 'first'),
    initialize: true,
  })
  const second = await service.open({
    projectPath: join(root, 'second'),
    initialize: true,
  })
  let run!: (input: CliBridgeTurnInput) => Promise<void>
  const adapter: CliBridgeAdapter = {
    id: 'codex_cli',
    title: 'Codex',
    executable: 'codex',
    protocol: 'app-server',
    detectStatus: () => {
      throw Error('unused')
    },
    runTurn: async (input) => {
      await run(input)
      return { conversationId: 'native', reply: '已撤销', aborted: false }
    },
    disposeSession() {},
    disposeAll() {},
  }
  const coordinator = new CliBridgeCoordinator({
    stateRoot: join(root, 'bridge'),
    host,
    adapters: { codex_cli: adapter },
  })
  let stale: ReturnType<typeof client> | undefined
  try {
    run = async (input) => {
      const rpc = client(input.mcpLauncherPath)
      stale = rpc
      coordinator.bindActiveSession(second.sessionId)
      const listed = await rpc.request(90, 'tools/list')
      expect(listed.tools.map((tool: { name: string }) => tool.name)).toContain(
        'video_export',
      )
      const exports = await rpc.call(91, 'video_export', { action: 'list' })
      expect(exports._meta.operation).toMatchObject({
        sessionId: first.sessionId,
        projectId: first.project.projectId,
        status: 'succeeded',
      })
      expect(JSON.parse(exports.content[0].text)).toMatchObject({ jobs: [] })
      expect(listed.tools.map((tool: { name: string }) => tool.name)).toContain(
        'video_motion_inspect_film',
      )
      const audit = await rpc.call(93, 'video_motion_inspect_film', {
        startSecond: 0,
        maxSeconds: 1,
      })
      expect(audit.isError, JSON.stringify(audit)).toBe(false)
      expect(JSON.parse(audit.content[0].text)).toMatchObject({
        projectId: first.project.projectId,
        revision: 0,
      })
      const get = await rpc.call(94, 'video_export_settings', {
        action: 'get',
        brandOutro: false,
      })
      expect(JSON.parse(get.content[0].text)).toMatchObject({
        defaultExport: { brandOutro: true },
      })
      expect(get._meta.operation).toMatchObject({ mutated: false, commits: [] })
      const settings = await rpc.call(92, 'video_export_settings', {
        brandOutro: false,
      })
      expect(JSON.parse(settings.content[0].text)).toMatchObject({
        updated: true,
        defaultExport: { brandOutro: false },
      })
      expect(settings._meta.operation).toMatchObject({
        mutated: true,
        revisionBefore: 0,
        revisionAfter: 0,
        commits: [
          {
            settings: {
              before: { defaultExport: { brandOutro: true } },
              after: { defaultExport: { brandOutro: false } },
            },
          },
        ],
      })
      const manifestPath = join(first.projectPath, '.cutroom/project.json')
      const written = statSync(manifestPath, { bigint: true })
      const noop = await rpc.call(95, 'video_export_settings', {
        action: 'update',
        brandOutro: false,
      })
      expect(JSON.parse(noop.content[0].text)).toMatchObject({
        updated: false,
        defaultExport: { brandOutro: false },
      })
      expect(noop._meta.operation).toMatchObject({
        mutated: false,
        commits: [],
      })
      expect(statSync(manifestPath, { bigint: true }).ino).toBe(written.ino)
      expect(statSync(manifestPath, { bigint: true }).mtimeNs).toBe(
        written.mtimeNs,
      )
      const invalid = await rpc.call(96, 'video_export_settings', {
        action: 'update',
        fps: 31,
      })
      expect(invalid.isError).toBe(true)
      expect(invalid._meta.operation).toMatchObject({
        status: 'failed',
        mutated: false,
        commits: [],
      })
      const args = { ops: [{ op: 'set_thesis', thesis: '银河系科普' }] }
      const edit = await rpc.call(
        1,
        'video_structure_apply',
        args,
        'first-edit',
      )
      expect(edit.isError, JSON.stringify(edit)).toBe(false)
      expect((await service.inspect(first.sessionId)).project.revision).toBe(1)
      expect((await service.inspect(second.sessionId)).project.revision).toBe(0)
      expect(edit._meta?.operation).toMatchObject({
        source: 'codex_cli',
        sessionId: first.sessionId,
        projectId: first.project.projectId,
        turn: 1,
        revisionBefore: 0,
        revisionAfter: 1,
        status: 'succeeded',
        mutated: true,
      })
      expect(
        (await service.inspect(first.sessionId)).project.lastMutation
          ?.operationId,
      ).toBe(edit._meta.operation.callId)
      const replayClient = client(input.mcpLauncherPath)
      try {
        const replay = await replayClient.call(
          72,
          'video_structure_apply',
          args,
          'first-edit',
        )
        expect(replay).toEqual(edit)
        const conflict = await replayClient.call(
          73,
          'video_edit_history',
          { action: 'undo' },
          'first-edit',
        )
        expect(conflict.isError).toBe(true)
      } finally {
        replayClient.close()
      }
      const event = {
        type: 'tool_start' as const,
        name: 'mcp__cutroom__video_structure_apply',
        callId: 'provider-tool-id',
        detail: JSON.stringify(args),
      }
      input.onEvent(event)
      input.onEvent(event)
      input.onEvent({
        ...event,
        name: 'mcp/cutroom/video_structure_apply',
        callId: 'acp-echo',
      })
      input.onEvent({
        type: 'tool_end',
        name: 'mcp/cutroom/video_structure_apply',
        callId: 'acp-echo',
      })
      input.onEvent({
        type: 'tool_end',
        name: event.name,
        callId: event.callId,
      })
      expect(
        host
          .sessionLog(first.sessionId)
          ?.events.some(
            (e) => e.type === 'tool/call' && e.data.callId === 'acp-echo',
          ),
      ).toBe(false)
      const read = await rpc.call(2, 'video_tree_read', {})
      expect(read._meta.operation).toMatchObject({
        revisionBefore: 1,
        revisionAfter: 1,
        mutated: false,
      })
      expect(JSON.parse(read.content[0].text).thesis).toBe('银河系科普')
      const failed = await rpc.call(3, 'video_edit_apply', {
        command: { type: 'deleteClip', clipId: 'missing' },
      })
      expect(failed._meta.operation).toMatchObject({
        status: 'failed',
        revisionBefore: 1,
        revisionAfter: 1,
        mutated: false,
      })
      const undo = await rpc.call(4, 'video_edit_history', { action: 'undo' })
      expect(undo._meta.operation).toMatchObject({
        status: 'succeeded',
        revisionBefore: 1,
        revisionAfter: 2,
        mutated: true,
      })
      const ask = {
        questions: [
          {
            id: 'q',
            question: '继续吗？',
            options: [{ id: 'yes', label: '继续' }],
          },
        ],
      }
      const session = host.sessionLog(first.sessionId)!
      const answer = rpc.call(5, 'ask_user_question', ask)
      await expect
        .poll(() => session.lastOf('question/asked')?.data.callId)
        .toBeTruthy()
      const question = session.lastOf('question/asked')!.data
      host.answerInteraction('ask_' + question.id, {
        q: { selected: ['继续'] },
      })
      const answered = await answer
      expect(answered._meta.operation.callId).toBe(question.callId)
      expect(answered.content[0].text).toContain('继续')
      const pending = rpc.call(6, 'ask_user_question', ask)
      await expect
        .poll(() => session.lastOf('question/asked')?.data.id)
        .not.toBe(question.id)
      rpc.cancel(6)
      expect((await pending)._meta.operation).toMatchObject({
        status: 'cancelled',
        mutated: false,
      })
    }
    await coordinator.submitTurn(
      { sessionId: first.sessionId, content: '更新大纲再撤销' },
      { provider: 'codex_cli' } as never,
    )
    const records = host.sessionLog(first.sessionId)!.events
    expect(records.filter((e) => e.type === 'tool/call')).toHaveLength(12)
    expect(records.filter((e) => e.type === 'tool/result')).toHaveLength(12)
    expect(
      (await stale!.call(9, 'video_edit_history', { action: 'undo' })).isError,
    ).toBe(true)
    coordinator.bindActiveSession(first.sessionId)
    const shell = client(coordinator.mcpHost.launcher)
    try {
      const initial = await shell.call(1, 'video_tree_read', {})
      expect(initial._meta.operation).toMatchObject({
        projectId: first.project.projectId,
        source: 'external_mcp',
        turn: null,
      })
      const project = await shell.call(2, 'video_project_read', {})
      expect(JSON.parse(project.content[0].text).capabilities.vision).toBe(
        false,
      )
      coordinator.bindActiveSession(second.sessionId)
      const stillFirst = await shell.call(3, 'video_tree_read', {})
      expect(stillFirst._meta.operation.projectId).toBe(first.project.projectId)
      for (const [id, name, args] of [
        [
          4,
          'video_structure_apply',
          { ops: [{ op: 'set_thesis', thesis: '固定工程' }] },
        ],
        [5, 'ask_user_question', { questions: [] }],
        [6, 'video_stage_edit', {}],
        [7, 'video_export', { action: 'start' }],
        [8, 'video_project_read', { measureMasterAudio: true }],
        [9, 'video_export_settings', { brandOutro: true }],
        [10, 'video_motion_inspect_film', { maxSeconds: 1 }],
      ] as const) {
        expect(await shell.call(id, name, args)).toMatchObject({
          isError: true,
          _meta: { code: 'external_read_only' },
        })
      }
      expect((await service.inspect(first.sessionId)).project.revision).toBe(2)
      expect((await service.inspect(second.sessionId)).project.revision).toBe(0)
      const secondClient = client(coordinator.mcpHost.launcher)
      try {
        const result = await secondClient.call(1, 'video_tree_read', {})
        expect(result._meta.operation.projectId).toBe(second.project.projectId)
      } finally {
        secondClient.close()
      }
      const log = host.sessionLog(first.sessionId)!
      expect(log.events.filter((e) => e.type === 'mcp/receipt')).toHaveLength(3)
    } finally {
      shell.close()
    }
  } finally {
    stale?.close()
    await coordinator.close()
    await jobs.close()
    await host.close()
    rmSync(root, { recursive: true, force: true })
  }
}, 30_000)

it('aligns tool allowlists, vision capabilities, and actual image frame returns across restricted, formal external, and managed CLI MCP entries', async () => {
  const root = mkdtempSync(join(tmpdir(), 'cutroom-mcp-vision-modes-'))
  const samplePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  )
  const host = await HarnessHost.create({
    root,
    eventSink: () => {},
    stateRoot: join(root, 'home'),
    stateRootSource: 'explicit',
    emperorHomePrepared: false,
  })
  const service = new VideoProjectService({
    getSession: (id) => host.kept.sessionStore.get(id),
    createBuildSession: (path, title) =>
      host.kept.sessionStore.create(title, {
        mode: 'build',
        project: { project_path: path },
      }),
    analysis: {
      frames: async (_root: string, _asset: unknown, times: number[]) =>
        times.map((time) => ({ time, bytes: samplePng })),
    } as never,
  })
  host.installVideoProjectTools(service)
  const projectDir = join(root, 'projects', 'demo')
  mkdirSync(projectDir, { recursive: true })
  const opened = await service.open({
    projectPath: projectDir,
    initialize: true,
  })
  const samplePath = join(root, 'sample.png')
  writeFileSync(samplePath, samplePng)
  const imported = await service.importAssets({
    sessionId: opened.sessionId,
    sourcePaths: [samplePath],
  })
  const assetId = imported.project.assets[0]!.id

  const restrictedCoordinator = new CliBridgeCoordinator({
    stateRoot: join(root, 'bridge-restricted'),
    host,
  })
  const formalCoordinator = new CliBridgeCoordinator({
    stateRoot: join(root, 'bridge-formal'),
    host,
    externalProjects: externalMcpProjects(
      () => service,
      () => [projectDir],
      () => ({}) as never,
    ),
  })
  try {
    // 1. Restricted legacy read-only external MCP (!externalProjects)
    await restrictedCoordinator.mcpHost.ensureStarted()
    restrictedCoordinator.bindActiveSession(opened.sessionId)
    const restricted = client(restrictedCoordinator.mcpHost.launcher)
    try {
      const listed = await restricted.request(1, 'tools/list')
      const names = listed.tools.map((t: { name: string }) => t.name).sort()
      expect(names).toEqual([
        'cutroom_skill',
        'video_project_read',
        'video_tree_read',
      ])
      const read = await restricted.call(2, 'video_project_read', {})
      expect(JSON.parse(read.content[0].text).capabilities.vision).toBe(false)
      const frames = await restricted.call(3, 'video_inspect_frames', {
        assetId,
      })
      expect(frames).toMatchObject({
        isError: true,
        _meta: { code: 'model_required' },
      })
      expect(
        frames.content.some((b: { type?: string }) => b.type === 'image'),
      ).toBe(false)
    } finally {
      restricted.close()
    }

    // 2. Formal external MCP (with externalProjects + bound project)
    await formalCoordinator.mcpHost.ensureStarted()
    const formal = client(formalCoordinator.mcpHost.launcher)
    try {
      const listed = await formal.request(1, 'tools/list')
      const names = listed.tools.map((t: { name: string }) => t.name)
      expect(names).toContain('cutroom_project')
      expect(names).toContain('video_project_read')
      expect(names).toContain('video_inspect_frames')
      // A packaged host can start outside the repository. Use its actual runtime root.
      const skillDir = join(
        host.kept.skillLoaders.runtimeRoot,
        'skills',
        'fixture-editor',
      )
      mkdirSync(skillDir, { recursive: true })
      writeFileSync(
        join(skillDir, 'SKILL.md'),
        '---\nname: fixture-editor\ndescription: Test skill for the host.\n---\nRuntime fixture',
      )
      const readSkill = await formal.call(101, 'cutroom_skill', {
        action: 'read',
        name: 'fixture-editor',
      })
      expect(JSON.parse(readSkill.content[0].text).content).toContain(
        'Runtime fixture',
      )
      const projectsList = await formal.call(2, 'cutroom_project', {
        action: 'list',
      })
      const demoKey = JSON.parse(projectsList.content[0].text).projects[0].key
      const openedFormal = await formal.call(3, 'cutroom_project', {
        action: 'open',
        key: demoKey,
      })
      expect(openedFormal.isError).not.toBe(true)
      const read = await formal.call(4, 'video_project_read', {})
      expect(JSON.parse(read.content[0].text).capabilities.vision).toBe(true)
      const frames = await formal.call(5, 'video_inspect_frames', {
        assetId,
      })
      expect(frames.isError).not.toBe(true)
      expect(frames.content).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'image',
            mimeType: expect.stringMatching(/^image\//),
            data: expect.any(String),
          }),
        ]),
      )
    } finally {
      formal.close()
    }

    // 3. Managed CLI turns: with model vs empty model
    const session = host.agentFor(opened.sessionId).session
    session.append('turn/start', { turn: 1, source: 'codex_cli' })
    const withModelBinding = formalCoordinator.mcpHost.openTurn(
      {
        sessionId: opened.sessionId,
        turn: 1,
        turnId: `${opened.sessionId}:1`,
        source: 'codex_cli',
        model: 'gpt-5.4',
      },
      new AbortController().signal,
    )
    const managedWithModel = client(withModelBinding.launcherPath)
    try {
      const listed = await managedWithModel.request(1, 'tools/list')
      expect(listed.tools.map((t: { name: string }) => t.name)).toContain(
        'video_inspect_frames',
      )
      const read = await managedWithModel.call(2, 'video_project_read', {})
      expect(JSON.parse(read.content[0].text).capabilities.vision).toBe(true)
      const frameCall = managedWithModel.call(3, 'video_inspect_frames', {
        assetId,
      })
      await expect
        .poll(() =>
          session.events.some(
            (e) =>
              e.type === 'approval/asked' &&
              e.data.toolName === 'video_inspect_frames' &&
              !e.data.automatic,
          ),
        )
        .toBe(true)
      const asked = [...session.events]
        .reverse()
        .find(
          (e) =>
            e.type === 'approval/asked' &&
            e.data.toolName === 'video_inspect_frames' &&
            !e.data.automatic,
        )!
      if (asked.type === 'approval/asked') {
        host.answerInteraction(`approval_${asked.data.id}`, {
          [PERMISSION_QUESTION_ID]: { option_id: PERMISSION_ALLOW },
        })
      }
      const frames = await frameCall
      expect(frames.isError).not.toBe(true)
      expect(frames.content).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'image',
            mimeType: expect.stringMatching(/^image\//),
            data: expect.any(String),
          }),
        ]),
      )
    } finally {
      managedWithModel.close()
      await withModelBinding.close()
      session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
    }

    const noModelBinding = formalCoordinator.mcpHost.openTurn(
      {
        sessionId: opened.sessionId,
        turn: 2,
        turnId: `${opened.sessionId}:2`,
        source: 'codex_cli',
        model: '',
      },
      new AbortController().signal,
    )
    const managedNoModel = client(noModelBinding.launcherPath)
    try {
      const read = await managedNoModel.call(1, 'video_project_read', {})
      expect(JSON.parse(read.content[0].text).capabilities.vision).toBe(false)
      const frames = await managedNoModel.call(2, 'video_inspect_frames', {
        assetId,
      })
      expect(frames).toMatchObject({
        isError: true,
        _meta: { code: 'model_required' },
      })
      expect(
        frames.content.some((b: { type?: string }) => b.type === 'image'),
      ).toBe(false)
    } finally {
      managedNoModel.close()
      await noModelBinding.close()
    }
  } finally {
    await restrictedCoordinator.close()
    await formalCoordinator.close()
    await host.close()
    rmSync(root, { recursive: true, force: true })
  }
}, 30_000)
