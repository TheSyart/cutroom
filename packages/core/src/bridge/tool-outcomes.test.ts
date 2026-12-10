import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VideoProjectService } from '../editing/project-store'
import { HarnessHost } from '../harness/host/host'
import { ExternalMcpSession } from './external-mcp-session'
import { externalMcpProjects } from './external-mcp-projects'
import { beginExternalCall } from './tool-history'
import {
  applyMediaAuthorizationToReceipt,
  derivePersistentExternalOperationId,
  hashToolArguments,
  projectToolOutcomes,
  reconcileInterruptedOperation,
} from './tool-outcomes'

describe('A2 durable tool receipts, cross-reconnect dedup, and crash reconciliation', () => {
  it('deduplicates formal external MCP retries across reconnects, rejects parameter conflicts, and reconciles crashes via lastMutation.operationId vs needs_reconcile', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-a2-dedup-'))
    const projectDir = join(root, 'project')
    mkdirSync(projectDir, { recursive: true })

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
    host.installVideoProjectTools(service)

    const opened = await service.open({
      projectPath: projectDir,
      initialize: true,
    })
    const projects = externalMcpProjects(
      () => service,
      () => [projectDir],
      () => ({}) as never,
    )
    const delegate = {
      externalProjects: projects,
      resolveSessionId: () => opened.sessionId,
      listToolSchemas: (sessionId: string, allowlist: ReadonlySet<string>) =>
        host.listBridgeToolSchemas(sessionId, allowlist),
      executeTool: (
        sessionId: string,
        name: string,
        args: unknown,
        signal: AbortSignal,
        execution?: Parameters<typeof host.executeBridgeTool>[4],
      ) => host.executeBridgeTool(sessionId, name, args, signal, execution),
      readImageAttachment: (id: string) => host.readBridgeImageAttachment(id),
    }

    const openExternalClient = async (credential = 'cred-principal-alpha') => {
      const mcp = new ExternalMcpSession(
        delegate,
        projects,
        credential,
        () => ({ name: 'codex-external', version: '1.0.0' }),
      )
      const listed = await mcp.call(
        'cutroom_project',
        { action: 'list' },
        new AbortController().signal,
      )
      const firstKey = (
        JSON.parse(
          (listed.content[0] as { text: string }).text,
        ) as { projects: Array<{ key: string }> }
      ).projects[0]!.key
      await mcp.call(
        'cutroom_project',
        { action: 'open', key: firstKey },
        new AbortController().signal,
      )
      return mcp
    }

    try {
      const initialRev = (await service.inspect(opened.sessionId)).project
        .revision

      // 1. Client 1 commits a single subtitle edit with explicit `_meta["cutroom/operationId"]`.
      const client1 = await openExternalClient()
      const addCueArgs = {
        expectedRevision: initialRev,
        commands: [
          {
            type: 'addSubtitle',
            start: 0,
            end: 2,
            text: '第一句测试字幕',
          },
        ],
      }
      const asMcpRes = (r: unknown) =>
        r as {
          content: Array<Record<string, unknown>>
          isError?: boolean
          _meta?: Record<string, unknown>
        }
      const res1 = asMcpRes(
        await client1.call(
          'video_edit_apply',
          addCueArgs,
          new AbortController().signal,
          'client-op-add-cue-1',
        ),
      )
      expect(res1.isError, JSON.stringify(res1)).not.toBe(true)
      const afterFirst = (await service.inspect(opened.sessionId)).project
      expect(afterFirst.revision).toBe(initialRev + 1)
      expect(afterFirst.subtitles).toHaveLength(1)
      const cueId = afterFirst.subtitles[0]!.id
      const persistedOpId = afterFirst.lastMutation?.operationId
      expect(persistedOpId).toBeTruthy()
      client1.closed.abort()

      // 2. Client 2 reconnects (new ExternalMcpSession -> new ephemeral `this.id`!) with SAME credential
      //    and replays the EXACT SAME `_meta["cutroom/operationId"]` with reordered object keys.
      const client2 = await openExternalClient()
      const reorderedArgs = {
        commands: [
          {
            text: '第一句测试字幕',
            end: 2,
            start: 0,
            type: 'addSubtitle',
          },
        ],
        expectedRevision: initialRev,
      }
      const resReplay = asMcpRes(
        await client2.call(
          'video_edit_apply',
          reorderedArgs,
          new AbortController().signal,
          'client-op-add-cue-1',
        ),
      )
      expect(resReplay.isError).not.toBe(true)
      // Revision MUST NOT advance a second time!
      expect((await service.inspect(opened.sessionId)).project.revision).toBe(
        initialRev + 1,
      )

      // 3. Same operationId with DIFFERENT parameters across reconnect -> rejected with `id_conflict`!
      const resConflict = asMcpRes(
        await client2.call(
          'video_edit_apply',
          {
            expectedRevision: initialRev,
            commands: [
              {
                type: 'addSubtitle',
                start: 0,
                end: 3,
                text: '改了参数',
              },
            ],
          },
          new AbortController().signal,
          'client-op-add-cue-1',
        ),
      )
      expect(resConflict.isError).toBe(true)
      expect(
        (resConflict._meta as { code?: string } | undefined)?.code,
      ).toBe('id_conflict')
      expect((await service.inspect(opened.sessionId)).project.revision).toBe(
        initialRev + 1,
      )

      // 4. Crash after timeline write, BEFORE mcp/receipt was persisted:
      //    Pre-record `mcp/request` + `bridge/tool-outcome(started)` for `client-op-crash-applied`,
      //    perform the timeline write stamping `lastMutation.operationId`, leave NO `mcp/receipt`,
      //    then reconnect Client 3 and retry `client-op-crash-applied` -> MUST reconcile as `applied` without re-writing!
      const binding = await projects.inspect(opened.sessionId)
      const crashOpId = derivePersistentExternalOperationId({
        projectId: binding.projectId,
        projectIdentity: binding.identity,
        principal: 'cred-principal-alpha',
        clientOperationId: 'client-op-crash-applied',
      })
      const revBeforeCrash = (await service.inspect(opened.sessionId)).project
        .revision
      const crashArgs = {
        expectedRevision: revBeforeCrash,
        commands: [
          {
            type: 'updateSubtitle',
            subtitleId: cueId,
            text: '崩溃前已落盘的新字幕',
          },
        ],
      }
      const session = host.openSessionForBridge(opened.sessionId).session
      // Persist intent (simulating pre-execution step)
      const startedRes = beginExternalCall(
        session,
        crashOpId,
        'external-mcp-crashed-conn',
        'video_edit_apply',
        JSON.stringify(crashArgs),
        binding.projectId,
        {
          parsedArgs: crashArgs,
          liveProject: (await service.inspect(opened.sessionId)).project,
          subordinateIds: { clientOperationId: 'client-op-crash-applied' },
        },
      )
      expect(startedRes).toBeUndefined()
      // Simulate timeline.json commit with `lastMutation.operationId === crashOpId` WITHOUT writing mcp/receipt!
      const { projectOperation } = await import('../editing/mcp-operation')
      await projectOperation.run(
        {
          externalBinding: binding,
          externalScope: 'cred-principal-alpha/crashed',
          observedRevision: revBeforeCrash,
          turn: 0,
          source: 'external_mcp',
          model: '',
          sessionId: opened.sessionId,
          callId: crashOpId,
          projectPath: binding.path,
          commits: [],
        },
        () =>
          service.mutateBatch({
            sessionId: opened.sessionId,
            expectedRevision: revBeforeCrash,
            commands: crashArgs.commands as never,
          }),
      )
      const revAfterCrashWrite = (await service.inspect(opened.sessionId))
        .project.revision
      expect(revAfterCrashWrite).toBe(revBeforeCrash + 1)

      client2.closed.abort()
      const client3 = await openExternalClient()
      const resRecovered = asMcpRes(
        await client3.call(
          'video_edit_apply',
          crashArgs,
          new AbortController().signal,
          'client-op-crash-applied',
        ),
      )
      expect(resRecovered.isError).not.toBe(true)
      const recoveredBody = JSON.parse(
        (resRecovered.content[0] as { text: string }).text,
      ) as Record<string, unknown>
      expect(recoveredBody).toMatchObject({
        recovered: true,
        status: 'applied',
        operationId: crashOpId,
        revisionBefore: revBeforeCrash,
        revisionAfter: revAfterCrashWrite,
      })
      // Revision MUST NOT increment again!
      expect((await service.inspect(opened.sessionId)).project.revision).toBe(
        revAfterCrashWrite,
      )

      // 5. Overwritten lastMutation after crash -> MUST return `needs_reconcile` and NEVER auto-replay!
      const overwrittenOpId = derivePersistentExternalOperationId({
        projectId: binding.projectId,
        projectIdentity: binding.identity,
        principal: 'cred-principal-alpha',
        clientOperationId: 'client-op-overwritten',
      })
      const overwrittenArgs = {
        expectedRevision: revAfterCrashWrite,
        commands: [
          {
            type: 'updateSubtitle',
            subtitleId: cueId,
            text: '被后续提交覆盖的意图',
          },
        ],
      }
      beginExternalCall(
        session,
        overwrittenOpId,
        'external-mcp-crashed-conn-2',
        'video_edit_apply',
        JSON.stringify(overwrittenArgs),
        binding.projectId,
        {
          parsedArgs: overwrittenArgs,
          liveProject: (await service.inspect(opened.sessionId)).project,
          subordinateIds: { clientOperationId: 'client-op-overwritten' },
        },
      )
      // A newer unrelated commit advances revision so `lastMutation.operationId` no longer matches `overwrittenOpId`.
      await service.mutateBatch({
        sessionId: opened.sessionId,
        expectedRevision: revAfterCrashWrite,
        commands: [
          {
            type: 'updateSubtitle',
            subtitleId: cueId,
            text: '新提交覆盖了标记',
          },
        ],
      })
      const revAfterOverwrite = (await service.inspect(opened.sessionId))
        .project.revision
      const resNeedsReconcile = asMcpRes(
        await client3.call(
          'video_edit_apply',
          overwrittenArgs,
          new AbortController().signal,
          'client-op-overwritten',
        ),
      )
      expect(resNeedsReconcile.isError).toBe(true)
      expect(
        (resNeedsReconcile._meta as { code?: string } | undefined)?.code,
      ).toBe('needs_reconcile')
      expect((await service.inspect(opened.sessionId)).project.revision).toBe(
        revAfterOverwrite,
      )

      // 6. Verify `video_handoff_read({ view: 'receipts' })` reliably locates durable receipts by operationId or clientOperationId!
      const receiptsRes = asMcpRes(
        await client3.call(
          'video_handoff_read',
          { view: 'receipts', operationId: 'client-op-crash-applied' },
          new AbortController().signal,
        ),
      )
      expect(receiptsRes.isError).not.toBe(true)
      const receiptsBody = JSON.parse(
        (receiptsRes.content[0] as { text: string }).text,
      ) as {
        receipts: Array<{
          operationId: string
          status: string
          recoveredFromLastMutation?: boolean
        }>
      }
      expect(receiptsBody.receipts).toHaveLength(1)
      expect(receiptsBody.receipts[0]).toMatchObject({
        operationId: crashOpId,
        status: 'applied',
        recoveredFromLastMutation: true,
      })

      const projected = projectToolOutcomes(session)
      expect(projected.latestByOperationId.get(overwrittenOpId)?.status).toBe(
        'needs_reconcile',
      )

      client3.closed.abort()
    } finally {
      await host.close()
      rmSync(root, { recursive: true, force: true })
    }
  }, 30_000)

  it('requires needs_reconcile for interrupted media/export/draft tools and re-verifies media authorization when reusing receipts', () => {
    // Non-timeline side-effect tool (export) cannot be reconciled from lastMutation alone.
    const exportReconcile = reconcileInterruptedOperation({
      operationId: 'op-export-1',
      toolName: 'video_export',
      expectedProjectId: 'proj-1',
      revisionBefore: 5,
      liveProject: {
        projectId: 'proj-1',
        revision: 6,
        lastMutation: {
          revision: 6,
          source: 'agent-edit',
          operationId: 'op-export-1',
          summary: 'export',
          at: new Date().toISOString(),
        },
      },
    })
    expect(exportReconcile.kind).toBe('needs_reconcile')

    // Draft edit without matching timeline proof -> needs_reconcile.
    const draftReconcile = reconcileInterruptedOperation({
      operationId: 'op-draft-1',
      toolName: 'video_edit_apply',
      expectedProjectId: 'proj-1',
      revisionBefore: 5,
      draft: { runId: 'run-1', generation: 2 },
      liveProject: {
        projectId: 'proj-1',
        revision: 5,
      },
    })
    expect(draftReconcile.kind).toBe('needs_reconcile')

    // Media authorization re-check on receipt replay:
    const receiptWithImage = {
      isError: false,
      content: [
        { type: 'text' as const, text: '{"revision":18,"cue":"cue-1"}' },
        {
          type: 'image' as const,
          attachment: {
            attachmentId: 'att-frame-1',
            mediaType: 'image/png',
            bytes: 128,
          },
        },
      ],
      meta: { operation: { status: 'succeeded', mutated: false } },
    }
    const allowed = applyMediaAuthorizationToReceipt(receiptWithImage, true)
    expect(allowed.result.content.some((b) => b.type === 'image')).toBe(true)
    expect(allowed.mediaDelivery).toEqual({ status: 'available' })

    const revoked = applyMediaAuthorizationToReceipt(receiptWithImage, false)
    expect(revoked.result.content.some((b) => b.type === 'image')).toBe(false)
    expect(
      revoked.result.content.some(
        (b) => b.type === 'text' && b.text.includes('"revision":18'),
      ),
    ).toBe(true)
    expect(revoked.mediaDelivery).toMatchObject({
      status: 'unavailable',
      reason: 'media_unauthorized',
      strippedCount: 1,
    })

    // Key-order independent argument hashing.
    expect(hashToolArguments('video_edit_apply', { b: 2, a: 1 })).toBe(
      hashToolArguments('video_edit_apply', { a: 1, b: 2 }),
    )
    expect(hashToolArguments('video_edit_apply', { b: 2, a: 1 })).not.toBe(
      hashToolArguments('video_edit_apply', { a: 1, b: 3 }),
    )
  })
})
