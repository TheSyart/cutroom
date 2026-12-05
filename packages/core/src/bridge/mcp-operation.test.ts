import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mcpTestClient as client } from './mcp-test-client'
import { expect, it } from 'vitest'
import { HarnessHost } from '../harness/host/host'
import { ExportJobService } from '../editing/export-jobs'
import { VideoProjectService } from '../editing/project-store'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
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
