import { EventEmitter } from 'node:events'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { HarnessHost } from '../harness/host/host'
import { VideoProjectService } from '../editing/project-store'
import { userText } from '../types/messages'
import { LOG_FILE, SessionLogStore } from '../session-log/store'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { CodexAppServerHost } from './codex-app-server-host'
import { CodexCliAdapter } from './codex-cli-adapter'
import { mcpTestClient } from './mcp-test-client'
import {
  buildProviderInstanceKey,
  projectSessionBindings,
} from './session-bindings'
import type {
  CliBridgeAdapter,
  CliBridgeTurnInput,
  CliProviderInstanceIdentity,
} from './types'

describe('Durable native session bindings (A1)', () => {
  it('persists Codex binding across restart, preserves it on dispose/stop, enforces instance/project/workspace isolation, and skips fork seedLength', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-session-bindings-'))
    const store = new SessionLogStore({ root: dir })
    let session = store.create({ id: 'chat-a1' })

    const projectA = join(dir, 'project-a')
    const projectACopy = join(dir, 'project-a-copy')
    mkdirSync(projectA)
    mkdirSync(projectACopy)

    let currentProject = {
      projectId: 'proj-1',
      projectPath: projectA,
      revision: 3,
    }
    let currentIdentity: CliProviderInstanceIdentity = {
      instanceKey: buildProviderInstanceKey({
        driver: 'codex_cli',
        executablePath: '/opt/homebrew/bin/codex',
        profileScope: join(dir, 'home-1', '.codex'),
        accountIdentity: 'alice@example.com',
      }),
      verified: true,
      accountLabel: 'alice@example.com',
    }

    let nextNativeSeq = 0
    const receivedInputs: CliBridgeTurnInput[] = []
    let shouldBlockNextTurn = false
    let blockTurn: (() => void) | null = null

    const makeAdapter = (): CliBridgeAdapter => ({
      id: 'codex_cli',
      title: 'Codex',
      executable: 'codex',
      protocol: 'app-server',
      detectStatus: () => {
        throw new Error('unused')
      },
      resolveInstanceIdentity: async () => currentIdentity,
      disposeSession() {},
      disposeAll() {},
      runTurn: async (input) => {
        receivedInputs.push(input)
        const id = input.conversationId ?? `thread-${++nextNativeSeq}`
        input.onEvent({ type: 'conversation_id', id })
        if (shouldBlockNextTurn) {
          shouldBlockNextTurn = false
          await new Promise<void>((resolve) => {
            blockTurn = resolve
            input.signal.addEventListener('abort', () => resolve(), {
              once: true,
            })
          })
          return {
            reply: '',
            conversationId: id,
            aborted: true,
            resumeOutcome: input.conversationId
              ? { outcome: 'native_resumed' }
              : { outcome: 'new_session' },
          }
        }
        return {
          reply: 'ok',
          conversationId: id,
          aborted: false,
          resumeOutcome: input.conversationId
            ? { outcome: 'native_resumed' }
            : { outcome: 'new_session' },
          providerAcceptance: 'accepted',
        }
      },
    })

    const makeCoordinator = () =>
      new CliBridgeCoordinator({
        stateRoot: join(dir, 'bridge'),
        host: {
          openSessionForBridge: () => ({ session }),
          createSubmittedUserMessage: (
            _agent: unknown,
            input: { content: string },
          ) => userText(input.content),
          bridgeProjectVersion: async () => currentProject,
        } as never,
        adapters: { codex_cli: makeAdapter() },
      })

    let coordinator = makeCoordinator()
    const send = (content: string, modelId = 'gpt-5.3-codex') =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId,
        cliBridge: { cli: 'codex_cli', slug: modelId },
      } as never)

    try {
      // 1. First turn binds thread-1 and syncs it durably to disk immediately.
      await send('记住首条字幕只改样式')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()
      const rawLogAfterTurn1 = readFileSync(
        join(dir, session.id, LOG_FILE),
        'utf8',
      )
      expect(rawLogAfterTurn1).toContain('"type":"bridge/session-binding"')
      expect(rawLogAfterTurn1).toContain('"nativeSessionId":"thread-1"')

      // 2. Switching to built-in (`disposeSession`) preserves verified binding.
      coordinator.disposeSession(session.id)
      await send('切回后继续，同时切换模型', 'gpt-5.4')
      expect(receivedInputs.at(-1)?.conversationId).toBe('thread-1')
      const projectedAfterModelSwitch = projectSessionBindings(session)
      expect([...projectedAfterModelSwitch.byId.values()][0]?.modelId).toBe(
        'gpt-5.4',
      )

      // 3. Stopping an active turn preserves verified binding.
      shouldBlockNextTurn = true
      const pendingTurn = send('等待停止的轮次')
      await expect.poll(() => blockTurn !== null).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      await pendingTurn
      await send('停止后继续')
      expect(receivedInputs.at(-1)?.conversationId).toBe('thread-1')

      // 4. Full restart (close coordinator + reopen log + fresh coordinator) resumes thread-1.
      await coordinator.close()
      store.close(session.id)
      session = store.open('chat-a1')
      coordinator = makeCoordinator()
      await send('重启后继续')
      expect(receivedInputs.at(-1)?.conversationId).toBe('thread-1')

      // 5. Forked child chat skips parent's header.seedLength bindings while keeping history readable.
      const forkChild = store.fork(session.id, 'chat-a1-fork')
      expect(forkChild.header.seedLength).toBe(session.events.length)
      expect(projectSessionBindings(forkChild).activeByScope.size).toBe(0)
      const parentSession = session
      session = forkChild
      await send('在派生聊天继续')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()
      expect(receivedInputs.at(-1)?.prompt).toContain('记住首条字幕只改样式')
      session = parentSession
      store.close(forkChild.id)

      // 6. Switching account (providerInstanceKey changes) NEVER reuses thread-1.
      currentIdentity = {
        instanceKey: buildProviderInstanceKey({
          driver: 'codex_cli',
          executablePath: '/opt/homebrew/bin/codex',
          profileScope: join(dir, 'home-2', '.codex'),
          accountIdentity: 'bob@example.com',
        }),
        verified: true,
        accountLabel: 'bob@example.com',
      }
      await send('换账号后的请求')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()

      // 7. Copying project to a new directory (same projectId, new workspaceIdentity) NEVER reuses old binding.
      currentProject = {
        projectId: 'proj-1',
        projectPath: projectACopy,
        revision: 3,
      }
      await send('副本目录请求')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()

      // 8. Switching to a different projectId NEVER reuses old binding.
      currentProject = {
        projectId: 'proj-2',
        projectPath: projectACopy,
        revision: 1,
      }
      await send('新工程请求')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()

      // 9. Unverified account identity refuses to reuse any native binding.
      currentIdentity = { instanceKey: null, verified: false }
      await send('未核验身份请求')
      expect(receivedInputs.at(-1)?.conversationId).toBeNull()
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        reason: 'instance_unverified',
      })
    } finally {
      await coordinator.close()
      store.close(session.id)
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('keeps legacy logs without binding events readable as cold-start handoffs and validates current-turn MCP scope after restart', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-a1-restart-mcp-'))
    const projectDir = join(root, 'project')
    mkdirSync(projectDir, { recursive: true })

    let staleLauncherPath = ''
    let staleClient: ReturnType<typeof mcpTestClient> | undefined
    const closeStale = () => staleClient?.close()
    let turnCount = 0
    const seenConvIds: Array<string | null> = []

    const runWithFreshHost = async (
      prompt: string,
      existingSessionId?: string,
    ) => {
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
        initialize: !existingSessionId,
      })
      const sessionId = existingSessionId ?? opened.sessionId

      const adapter: CliBridgeAdapter = {
        id: 'codex_cli',
        title: 'Codex',
        executable: 'codex',
        protocol: 'app-server',
        detectStatus: () => {
          throw new Error('unused')
        },
        resolveInstanceIdentity: async () => ({
          instanceKey: buildProviderInstanceKey({
            driver: 'codex_cli',
            executablePath: '/opt/homebrew/bin/codex',
            profileScope: join(root, '.codex'),
            accountIdentity: 'director@cutroom.dev',
          }),
          verified: true,
        }),
        disposeSession() {},
        disposeAll() {},
        runTurn: async (input) => {
          turnCount += 1
          seenConvIds.push(input.conversationId ?? null)
          const nativeId = input.conversationId ?? 'codex-thread-persisted'
          input.onEvent({ type: 'conversation_id', id: nativeId })

          // Current turn's MCP scope MUST work and read the same project.
          const currentMcp = mcpTestClient(input.mcpLauncherPath)
          try {
            const tree = await currentMcp.call(1, 'video_tree_read', {})
            expect(tree.isError).not.toBe(true)
            expect(tree._meta.operation.projectId).toBe(
              opened.project.projectId,
            )
          } finally {
            if (turnCount === 1) {
              staleLauncherPath = input.mcpLauncherPath
              staleClient = currentMcp
            } else {
              currentMcp.close()
            }
          }

          if (turnCount > 1) {
            // Stale Turn-1 launcher file was cleaned up on close, and even a
            // previously spawned Turn-1 MCP client must be rejected after restart.
            expect(existsSync(staleLauncherPath)).toBe(false)
            const denied = await staleClient!.call(2, 'video_tree_read', {})
            expect(denied.isError).toBe(true)
          }

          return {
            reply: `turn-${turnCount}-ok`,
            conversationId: nativeId,
            aborted: false,
            resumeOutcome: input.conversationId
              ? { outcome: 'native_resumed' }
              : { outcome: 'new_session' },
            providerAcceptance: 'accepted',
          }
        },
      }

      const coordinator = new CliBridgeCoordinator({
        stateRoot: join(root, 'bridge'),
        host,
        adapters: { codex_cli: adapter },
      })
      try {
        // Seed a legacy-style user message before turn 1 so legacy cold-start compatibility is exercised too.
        if (turnCount === 0) {
          host
            .openSessionForBridge(sessionId)
            .session.append('user/message', userText('历史旧消息无绑定事件'), {
              surfaceOp: 'append',
            })
        }
        await coordinator.submitTurn({ sessionId, content: prompt }, {
          provider: 'codex_cli',
          modelId: 'gpt-5.4',
          cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
        } as never)
        return {
          sessionId,
          projectId: opened.project.projectId,
          dispatches: projectSessionBindings(host.sessionLog(sessionId)!)
            .dispatches,
        }
      } finally {
        await coordinator.close()
        await host.close()
      }
    }

    try {
      const turn1 = await runWithFreshHost('第一轮绑定并读取工程')
      expect(seenConvIds).toEqual([null])
      expect(turn1.dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        nativeSessionId: 'codex-thread-persisted',
      })

      const turn2 = await runWithFreshHost(
        '重启后继续读取工程',
        turn1.sessionId,
      )
      expect(turn2.projectId).toBe(turn1.projectId)
      expect(seenConvIds).toEqual([null, 'codex-thread-persisted'])
      expect(turn2.dispatches.at(-1)).toMatchObject({
        outcome: 'native_resumed',
        nativeSessionId: 'codex-thread-persisted',
        providerAcceptance: 'accepted',
      })
    } finally {
      closeStale()
      rmSync(root, { recursive: true, force: true })
    }
  }, 30_000)

  it('prevents concurrent turns on the same chat during async preflight and supports stop() before turn start (P1-1)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-concurrency-'))
    const store = new SessionLogStore({ root: dir })
    const session = store.create({ id: 'chat-concurrent' })
    let releaseIdentity!: () => void
    let identityStarted = false
    let runTurnCount = 0

    const adapter: CliBridgeAdapter = {
      id: 'codex_cli',
      title: 'Codex',
      executable: 'codex',
      protocol: 'app-server',
      detectStatus: () => {
        throw new Error('unused')
      },
      resolveInstanceIdentity: async ({ signal } = {}) => {
        identityStarted = true
        await new Promise<void>((resolve) => {
          releaseIdentity = resolve
          signal?.addEventListener('abort', () => resolve(), { once: true })
        })
        return {
          instanceKey: buildProviderInstanceKey({
            driver: 'codex_cli',
            executablePath: '/opt/homebrew/bin/codex',
            profileScope: dir,
            accountIdentity: 'alice@example.com',
          }),
          verified: true,
        }
      },
      disposeSession() {},
      disposeAll() {},
      runTurn: async (input) => {
        runTurnCount += 1
        return {
          reply: `ok-${runTurnCount}`,
          conversationId: input.conversationId ?? 'thread-1',
          aborted: false,
          resumeOutcome: input.conversationId
            ? { outcome: 'native_resumed' }
            : { outcome: 'new_session' },
          providerAcceptance: 'accepted',
        }
      },
    }

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      host: {
        openSessionForBridge: () => ({ session }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-concurrent',
          projectPath: dir,
          revision: 1,
        }),
      } as never,
      adapters: { codex_cli: adapter },
    })

    const send = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)

    try {
      // 1. Two concurrent submissions on the same chat: second must fail busy immediately.
      const first = send('第一条并发')
      await expect(send('第二条并发')).rejects.toMatchObject({
        code: 'cli_bridge_busy',
      })
      await expect.poll(() => identityStarted).toBe(true)
      // Still rejected while awaiting async identity lookup.
      await expect(send('第三条并发')).rejects.toMatchObject({
        code: 'cli_bridge_busy',
      })
      releaseIdentity()
      const firstRes = await first
      expect(firstRes.result?.kind).toBe('completed')
      expect(runTurnCount).toBe(1)
      expect(
        session.events.filter((e) => e.type === 'turn/start'),
      ).toHaveLength(1)

      // 2. Stopping during async preflight returns true, skips adapter.runTurn, and cleans lock.
      identityStarted = false
      const cancelled = send('预检期被停止')
      await expect.poll(() => identityStarted).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      const cancelledRes = await cancelled
      expect(cancelledRes.result?.kind).toBe('aborted')
      expect(runTurnCount).toBe(1)
      expect(coordinator.isRunning(session.id)).toBe(false)

      // 3. Subsequent submission works cleanly after preflight abort cleanup.
      identityStarted = false
      const next = send('恢复后下一轮')
      await expect.poll(() => identityStarted).toBe(true)
      releaseIdentity()
      const nextRes = await next
      expect(nextRes.result?.kind).toBe('completed')
      expect(runTurnCount).toBe(2)
    } finally {
      await coordinator.close()
      store.close(session.id)
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('verifies Codex account live on the executing connection, never reuses old thread on apiKey/unverified/auth-fail, keeps unmigrated CLIs in-memory, and persists providerAcceptance (P1-2, P1-3, P2-2)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-live-identity-'))
    const store = new SessionLogStore({ root: dir })
    let session = store.create({ id: 'chat-live-codex' })
    const projectDir = join(dir, 'project')
    mkdirSync(projectDir)

    let accountMode: 'alice' | 'apiKey_only' | 'bob' | 'unauth_error' = 'alice'
    let turnBehavior:
      'normal' | 'disconnect_before_confirm' | 'disconnect_after_confirm' =
      'normal'
    let threadSeq = 0
    const resumedThreadIds: string[] = []
    const startedThreads: string[] = []
    const turnMethodsByCall: string[][] = []

    function makeMockChild() {
      const child = new EventEmitter() as EventEmitter & {
        stdin: PassThrough
        stdout: PassThrough
        stderr: PassThrough
        exitCode: number | null
        killed: boolean
        kill: () => boolean
      }
      child.stdin = new PassThrough()
      child.stdout = new PassThrough()
      child.stderr = new PassThrough()
      child.exitCode = null
      child.killed = false
      child.kill = () => {
        child.killed = true
        child.exitCode = 0
        child.emit('exit', 0)
        return true
      }
      const methods: string[] = []
      turnMethodsByCall.push(methods)
      let buffer = ''
      child.stdin.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8')
        let idx = buffer.indexOf('\n')
        while (idx !== -1) {
          const line = buffer.slice(0, idx).trim()
          buffer = buffer.slice(idx + 1)
          idx = buffer.indexOf('\n')
          if (!line) continue
          const msg = JSON.parse(line) as Record<string, unknown>
          if (typeof msg.method === 'string') methods.push(msg.method)
          if (msg.method === 'initialize') {
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0-alpha.17' } })}\n`,
            )
          } else if (msg.method === 'account/read') {
            if (accountMode === 'alice') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { account: { type: 'chatgpt', email: 'alice@example.com' } } })}\n`,
              )
            } else if (accountMode === 'bob') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { account: { type: 'chatgpt', email: 'bob@example.com' } } })}\n`,
              )
            } else if (accountMode === 'apiKey_only') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { account: { type: 'apiKey' } } })}\n`,
              )
            } else if (accountMode === 'unauth_error') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, error: { code: -32001, message: 'Unauthorized: login expired' } })}\n`,
              )
            }
          } else if (msg.method === 'thread/resume') {
            const params = msg.params as { threadId: string }
            resumedThreadIds.push(params.threadId)
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
            )
          } else if (msg.method === 'thread/start') {
            const id = `codex-thread-${++threadSeq}`
            startedThreads.push(id)
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { thread: { id }, model: 'gpt-5.4' } })}\n`,
            )
          } else if (msg.method === 'turn/start') {
            const params = msg.params as { threadId: string }
            if (turnBehavior === 'disconnect_before_confirm') {
              child.exitCode = 1
              child.emit('exit', 1)
              continue
            }
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { turn: { id: 'turn-live' } } })}\n`,
            )
            if (turnBehavior === 'disconnect_after_confirm') {
              setTimeout(() => {
                child.exitCode = 1
                child.emit('exit', 1)
              }, 15)
              continue
            }
            child.stdout.write(
              `${JSON.stringify({ method: 'item/agentMessage/delta', params: { threadId: params.threadId, delta: 'done' } })}\n`,
            )
            child.stdout.write(
              `${JSON.stringify({ method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'turn-live', status: 'completed' } } })}\n`,
            )
          }
        }
      })
      return child
    }

    const claudeSeenConvIds: Array<string | null> = []
    const unmigratedClaude: CliBridgeAdapter = {
      id: 'claude_code',
      title: 'Claude',
      executable: 'claude',
      protocol: 'stream-json',
      detectStatus: () => {
        throw new Error('unused')
      },
      disposeSession() {},
      disposeAll() {},
      runTurn: async (input) => {
        claudeSeenConvIds.push(input.conversationId ?? null)
        return {
          reply: 'claude-ok',
          conversationId: input.conversationId ?? 'claude-mem-1',
          aborted: false,
        }
      },
    }

    const makeCoordinator = () => {
      const codexHost = new CodexAppServerHost({
        resolveExecutable: () => '/opt/homebrew/bin/codex',
        spawnProcess: (() => makeMockChild()) as never,
      })
      const codexAdapter = new CodexCliAdapter(codexHost, {
        resolveExecutable: () => '/opt/homebrew/bin/codex',
      })
      return new CliBridgeCoordinator({
        stateRoot: join(dir, 'bridge'),
        homeDir: join(dir, 'home'),
        codexHost,
        host: {
          openSessionForBridge: () => ({ session }),
          createSubmittedUserMessage: (
            _agent: unknown,
            input: { content: string },
          ) => userText(input.content),
          bridgeProjectVersion: async () => ({
            projectId: 'proj-live',
            projectPath: projectDir,
            revision: 9,
          }),
        } as never,
        adapters: {
          codex_cli: codexAdapter,
          claude_code: unmigratedClaude,
        },
      })
    }

    let coordinator = makeCoordinator()
    const sendCodex = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)
    const sendClaude = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'claude_code',
        modelId: 'sonnet',
        cliBridge: { cli: 'claude_code', slug: 'sonnet' },
      } as never)

    try {
      // 1. Alice starts fresh and binds codex-thread-1.
      await sendCodex('Alice 首轮')
      expect(startedThreads).toEqual(['codex-thread-1'])
      expect(resumedThreadIds).toEqual([])
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        nativeSessionId: 'codex-thread-1',
        providerAcceptance: 'accepted',
      })

      // 2. Same profile switches to apiKey-only (no email/accountId):
      //    ZERO thread/resume calls, old Alice binding stays intact!
      accountMode = 'apiKey_only'
      await sendCodex('apiKey 匿名轮次')
      expect(resumedThreadIds).toEqual([])
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        reason: 'instance_unverified',
        bindingId: null,
        nativeSessionId: null,
        providerAcceptance: 'accepted',
      })

      // 3. Switch to Bob: ZERO thread/resume with Alice's thread; Bob gets his own thread.
      accountMode = 'bob'
      await sendCodex('Bob 首轮')
      expect(resumedThreadIds).toEqual([])
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        providerAcceptance: 'accepted',
      })

      // 4. Account verification fails (Unauthorized): ZERO thread/resume AND ZERO thread/start!
      const startedBeforeAuthErr = startedThreads.length
      accountMode = 'unauth_error'
      await sendCodex('鉴权过期轮次')
      expect(resumedThreadIds).toEqual([])
      expect(startedThreads.length).toBe(startedBeforeAuthErr)
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'uncertain',
        reason: 'unauthenticated',
        providerAcceptance: 'rejected',
      })

      // 5. Switch back to Alice after full restart: resumes Alice's codex-thread-1!
      await coordinator.close()
      store.close(session.id)
      session = store.open('chat-live-codex')
      coordinator = makeCoordinator()
      accountMode = 'alice'
      await sendCodex('Alice 重启后继续')
      expect(resumedThreadIds).toEqual(['codex-thread-1'])
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'native_resumed',
        nativeSessionId: 'codex-thread-1',
        providerAcceptance: 'accepted',
      })

      // 6. Replay disconnect BEFORE and AFTER turn/start confirmation and verify durable dispatch.
      turnBehavior = 'disconnect_before_confirm'
      await sendCodex('确认前断线')
      turnBehavior = 'disconnect_after_confirm'
      await sendCodex('确认后断线')
      await coordinator.close()
      store.close(session.id)
      session = store.open('chat-live-codex')
      const replayedDispatches = projectSessionBindings(session).dispatches
      expect(replayedDispatches.at(-2)).toMatchObject({
        outcome: 'native_resumed',
        nativeSessionId: 'codex-thread-1',
        providerAcceptance: 'uncertain',
      })
      expect(replayedDispatches.at(-1)).toMatchObject({
        outcome: 'native_resumed',
        nativeSessionId: 'codex-thread-1',
        providerAcceptance: 'accepted',
      })

      // 7. Unmigrated Claude adapter stays strictly in-memory (no durable binding across restart).
      coordinator = makeCoordinator()
      await sendClaude('Claude 首轮')
      await sendClaude('Claude 同进程第二轮')
      expect(claudeSeenConvIds).toEqual([null, 'claude-mem-1'])
      coordinator.disposeSession(session.id)
      await sendClaude('Claude dispose 后')
      expect(claudeSeenConvIds).toEqual([null, 'claude-mem-1', null])
      expect(
        session.events.some(
          (e) =>
            (e.type === 'bridge/session-binding' ||
              e.type === 'bridge/dispatch') &&
            e.data.driver === 'claude_code',
        ),
      ).toBe(false)
    } finally {
      await coordinator.close()
      store.close(session.id)
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('isolates same-email different accountId, uses the actual executing binary for instanceKey, and durably flushes accepted dispatch before turn completion (P1-1, P1-2, P2-3)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-strict-instance-'))
    const store = new SessionLogStore({ root: dir })
    const session = store.create({ id: 'chat-strict' })
    const projectDir = join(dir, 'project')
    mkdirSync(projectDir)

    let currentAccountId = 'Fixture-ID-A'
    let currentBinary = '/opt/codex-v1/codex'
    let holdTurnInFlight = false
    let holdTurnStartResponse = false
    let finishHeldTurn: (() => void) | null = null
    let releaseTurnStart: ((turnId: string) => void) | null = null
    let threadSeq = 0
    const spawnedBinaries: string[] = []
    const resumedCalls: Array<{ binary: string; threadId: string }> = []
    const interruptsSent: Array<{ threadId: string; turnId: string }> = []

    const codexHost = new CodexAppServerHost({
      resolveExecutable: () => currentBinary,
      spawnProcess: ((file: string) => {
        spawnedBinaries.push(file)
        const child = new EventEmitter() as EventEmitter & {
          stdin: PassThrough
          stdout: PassThrough
          stderr: PassThrough
          exitCode: number | null
          killed: boolean
          kill: () => boolean
        }
        child.stdin = new PassThrough()
        child.stdout = new PassThrough()
        child.stderr = new PassThrough()
        child.exitCode = null
        child.killed = false
        child.kill = () => {
          child.killed = true
          child.exitCode = 0
          child.emit('exit', 0)
          return true
        }
        let buffer = ''
        child.stdin.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8')
          let idx = buffer.indexOf('\n')
          while (idx !== -1) {
            const line = buffer.slice(0, idx).trim()
            buffer = buffer.slice(idx + 1)
            idx = buffer.indexOf('\n')
            if (!line) continue
            const msg = JSON.parse(line) as Record<string, unknown>
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: `codex/${file}` } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              child.stdout.write(
                `${JSON.stringify({
                  id: msg.id,
                  result: {
                    account: {
                      type: 'chatgpt',
                      email: 'same@example.com',
                      accountId: currentAccountId,
                    },
                  },
                })}\n`,
              )
            } else if (msg.method === 'thread/resume') {
              const params = msg.params as { threadId: string }
              resumedCalls.push({ binary: file, threadId: params.threadId })
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              const id = `strict-thread-${++threadSeq}`
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const params = msg.params as { threadId: string }
              const rpcId = msg.id
              const turnId = `native-turn-${threadSeq}`
              if (holdTurnStartResponse) {
                holdTurnStartResponse = false
                releaseTurnStart = (lateTurnId: string) => {
                  child.stdout.write(
                    `${JSON.stringify({ id: rpcId, result: { turn: { id: lateTurnId } } })}\n`,
                  )
                }
                continue
              }
              child.stdout.write(
                `${JSON.stringify({ id: rpcId, result: { turn: { id: turnId } } })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({ method: 'turn/started', params: { threadId: params.threadId, turn: { id: turnId } } })}\n`,
              )
              const complete = () => {
                child.stdout.write(
                  `${JSON.stringify({ method: 'item/agentMessage/delta', params: { threadId: params.threadId, delta: 'ok' } })}\n`,
                )
                child.stdout.write(
                  `${JSON.stringify({ method: 'turn/completed', params: { threadId: params.threadId, turn: { id: turnId, status: 'completed' } } })}\n`,
                )
              }
              if (holdTurnInFlight) {
                holdTurnInFlight = false
                finishHeldTurn = complete
              } else {
                complete()
              }
            } else if (msg.method === 'turn/interrupt') {
              const params = msg.params as { threadId: string; turnId: string }
              interruptsSent.push(params)
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
            }
          }
        })
        return child
      }) as never,
    })

    const observedExecPaths: Array<string | null | undefined> = []
    const realAdapter = new CodexCliAdapter(codexHost)
    const wrappedAdapter: CliBridgeAdapter = {
      ...realAdapter,
      id: realAdapter.id,
      title: realAdapter.title,
      executable: realAdapter.executable,
      protocol: realAdapter.protocol,
      supportsDurableBinding: true,
      detectStatus: (opts) => realAdapter.detectStatus(opts),
      resolveInstanceIdentity: (opts) =>
        realAdapter.resolveInstanceIdentity(opts),
      disposeSession: (sid) => realAdapter.disposeSession(sid),
      disposeAll: () => realAdapter.disposeAll(),
      runTurn: async (input) => {
        const res = await realAdapter.runTurn(input)
        observedExecPaths.push(res.executablePath)
        return res
      },
    }

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      homeDir: join(dir, 'home'),
      codexHost,
      host: {
        openSessionForBridge: () => ({ session }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-strict',
          projectPath: projectDir,
          revision: 4,
        }),
      } as never,
      adapters: { codex_cli: wrappedAdapter },
    })

    const send = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)

    try {
      // 1. Fixture-ID-A on v1 binds strict-thread-1.
      await send('Fixture-ID-A on v1')
      expect(resumedCalls).toEqual([])
      expect(observedExecPaths.at(-1)).toBe('/opt/codex-v1/codex')

      // 2. Same email, case-differing accountId (Fixture-ID-a) on v1 -> MUST NOT resume strict-thread-1!
      currentAccountId = 'Fixture-ID-a'
      await send('Fixture-ID-a same email on v1')
      expect(resumedCalls).toEqual([])
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        outcome: 'new_session',
        nativeSessionId: 'strict-thread-2',
        providerAcceptance: 'accepted',
      })

      // 3. Back to Fixture-ID-A, but executing binary changes to v2 while resident stays on v1:
      //    MUST NOT send strict-thread-1 to v2; instanceKey & outcome.executablePath MUST reflect v2!
      currentAccountId = 'Fixture-ID-A'
      currentBinary = '/opt/codex-v2/codex'
      await send('Fixture-ID-A on v2')
      expect(resumedCalls).toEqual([])
      expect(spawnedBinaries.at(-1)).toBe('/opt/codex-v2/codex')
      expect(observedExecPaths.at(-1)).toBe('/opt/codex-v2/codex')
      const bindingV2 = [...projectSessionBindings(session).byId.values()].find(
        (b) => b.nativeSessionId === 'strict-thread-3',
      )
      expect(bindingV2).toBeDefined()
      expect(bindingV2?.providerInstanceKey).toBe(
        buildProviderInstanceKey({
          driver: 'codex_cli',
          executablePath: '/opt/codex-v2/codex',
          profileScope: join(dir, 'home', '.codex'),
          accountIdentity: 'id:Fixture-ID-A',
        }),
      )
      expect(bindingV2?.providerInstanceKey).not.toBe(
        buildProviderInstanceKey({
          driver: 'codex_cli',
          executablePath: '/opt/codex-v2/codex',
          profileScope: join(dir, 'home', '.codex'),
          accountIdentity: 'id:Fixture-ID-a',
        }),
      )

      // 4. Next turn for Fixture-ID-A on v2 resumes strict-thread-3, AND once turn/start + turn/started
      //    confirm acceptance, bridge/dispatch (accepted) is IMMEDIATELY durable on disk BEFORE turn ends!
      //    Use read-only `readSnapshot()` so we NEVER mutate or crash-repair the live log!
      holdTurnInFlight = true
      const inFlight = send(
        'Fixture-ID-A on v2 resume + early durable dispatch',
      )
      await expect.poll(() => finishHeldTurn !== null).toBe(true)

      const snapshotReader = new SessionLogStore({ root: dir })
      const snapshot = snapshotReader.readSnapshot(session.id)
      const dispatchesOnDisk = projectSessionBindings(snapshot).dispatches
      expect(dispatchesOnDisk.at(-1)).toMatchObject({
        turnId: `${session.id}:4`,
        outcome: 'native_resumed',
        nativeSessionId: 'strict-thread-3',
        providerAcceptance: 'accepted',
      })
      // Verify readSnapshot did NOT append a crash-repair `interrupted` turn/end!
      expect(
        snapshot.events.some(
          (e) => e.type === 'turn/end' && e.data.reason.kind === 'interrupted',
        ),
      ).toBe(false)

      finishHeldTurn!()
      await inFlight
      expect(resumedCalls).toEqual([
        { binary: '/opt/codex-v2/codex', threadId: 'strict-thread-3' },
      ])
      // No duplicate dispatch appended when final state matches the early accepted dispatch.
      const turn4Dispatches = projectSessionBindings(session).dispatches.filter(
        (d) => d.turnId === `${session.id}:4`,
      )
      expect(turn4Dispatches).toHaveLength(1)

      // 5. Resumed turn where Stop fires BEFORE turn/start confirms, then late turn.id arrives:
      //    turn/interrupt MUST be sent, providerAcceptance stays `accepted` (never downgraded to `uncertain`),
      //    and user stop is recorded separately on `turn/end`.
      holdTurnStartResponse = true
      const stoppedTurn = send('先 Stop 后迟到确认')
      await expect.poll(() => releaseTurnStart !== null).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      releaseTurnStart!('late-resumed-turn-5')
      const stoppedRes = await stoppedTurn
      expect(stoppedRes.result?.kind).toBe('aborted')
      expect(interruptsSent).toEqual([
        { threadId: 'strict-thread-3', turnId: 'late-resumed-turn-5' },
      ])
      const turn5Dispatches = projectSessionBindings(session).dispatches.filter(
        (d) => d.turnId === `${session.id}:5`,
      )
      expect(turn5Dispatches).toHaveLength(1)
      expect(turn5Dispatches[0]).toMatchObject({
        outcome: 'native_resumed',
        nativeSessionId: 'strict-thread-3',
        providerAcceptance: 'accepted',
      })
      const turn5End = [...session.events]
        .reverse()
        .find((e) => e.type === 'turn/end' && e.data.turn === 5)
      expect(turn5End?.type === 'turn/end' && turn5End.data.reason).toEqual({
        kind: 'aborted',
        reason: { kind: 'user' },
      })
    } finally {
      await coordinator.close()
      store.close(session.id)
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('recovers early-flushed accepted dispatch cleanly after abrupt host exit (P2-3, P2-4)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-crash-recovery-'))
    const store1 = new SessionLogStore({ root: dir })
    const session1 = store1.create({ id: 'chat-crash' })
    const projectDir = join(dir, 'project')
    mkdirSync(projectDir)

    let releaseAdapter: (() => void) | null = null
    const adapter: CliBridgeAdapter = {
      id: 'codex_cli',
      title: 'Codex',
      executable: 'codex',
      protocol: 'app-server',
      detectStatus: () => {
        throw new Error('unused')
      },
      resolveInstanceIdentity: async () => ({
        instanceKey: buildProviderInstanceKey({
          driver: 'codex_cli',
          executablePath: '/opt/homebrew/bin/codex',
          profileScope: dir,
          accountIdentity: 'id:Crash-User-1',
        }),
        verified: true,
      }),
      disposeSession() {},
      disposeAll() {},
      runTurn: async (input) => {
        const nativeId = input.conversationId ?? 'crash-thread-1'
        input.onEvent({ type: 'conversation_id', id: nativeId })
        input.onEvent({
          type: 'turn_accepted',
          nativeSessionId: nativeId,
          nativeTurnId: 'crash-turn-1',
          resumeOutcome: { outcome: 'new_session' },
        })
        await new Promise<void>((resolve) => {
          releaseAdapter = resolve
        })
        // Simulate stale uncertain return after stop/teardown: monotonic guard
        // must keep `accepted` and never downgrade it to `uncertain`.
        return {
          reply: '',
          conversationId: nativeId,
          aborted: true,
          resumeOutcome: { outcome: 'new_session' },
          providerAcceptance: 'uncertain',
        }
      },
    }

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      host: {
        openSessionForBridge: () => ({ session: session1 }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-crash',
          projectPath: projectDir,
          revision: 1,
        }),
      } as never,
      adapters: { codex_cli: adapter },
    })

    try {
      const pending = coordinator.submitTurn(
        { sessionId: session1.id, content: '宿主崩溃前已确认接受' },
        {
          provider: 'codex_cli',
          modelId: 'gpt-5.4',
          cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
        } as never,
      )
      await expect.poll(() => releaseAdapter !== null).toBe(true)

      // 1. Copy the raw disk log mid-turn (simulating abrupt host death before turn/end
      //    without mutating the live writer's file), then open the copy with a fresh store!
      const crashDir = mkdtempSync(join(tmpdir(), 'cutroom-a1-crash-copy-'))
      try {
        mkdirSync(join(crashDir, session1.id), { recursive: true })
        const rawDiskBytes = readFileSync(join(dir, session1.id, LOG_FILE))
        const { writeFileSync } = await import('node:fs')
        writeFileSync(join(crashDir, session1.id, LOG_FILE), rawDiskBytes)

        const recoveryStore = new SessionLogStore({ root: crashDir })
        try {
          const recovered = recoveryStore.open(session1.id)
          expect(
            recovered.events.some(
              (e) =>
                e.type === 'turn/end' && e.data.reason.kind === 'interrupted',
            ),
          ).toBe(true)
          expect(projectSessionBindings(recovered).dispatches).toEqual([
            expect.objectContaining({
              turnId: `${session1.id}:1`,
              outcome: 'new_session',
              nativeSessionId: 'crash-thread-1',
              providerAcceptance: 'accepted',
            }),
          ])
        } finally {
          recoveryStore.close(session1.id)
        }
      } finally {
        rmSync(crashDir, { recursive: true, force: true })
      }

      // 2. Now let the live turn finish returning stale `providerAcceptance: 'uncertain'`:
      //    monotonic acceptance guard must keep `accepted` with zero downgrade!
      releaseAdapter!()
      await pending
      const finalDispatches = projectSessionBindings(session1).dispatches
      expect(finalDispatches).toHaveLength(1)
      expect(finalDispatches[0]).toMatchObject({
        turnId: `${session1.id}:1`,
        outcome: 'new_session',
        nativeSessionId: 'crash-thread-1',
        providerAcceptance: 'accepted',
      })
    } finally {
      await coordinator.close()
      store1.close(session1.id)
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('upgrades post-grace uncertain dispatch to accepted on late confirmation and separates user Stop from racing provider completion (P2-1, P2-2)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-stop-order-'))
    const store = new SessionLogStore({ root: dir })
    const session = store.create({ id: 'chat-stop-order' })
    const projectDir = join(dir, 'project')
    mkdirSync(projectDir)

    let mode: 'post_grace_late' | 'race_completed' = 'post_grace_late'
    let emitLateConfirmation: (() => void) | null = null
    let releaseRaceConfirm: (() => void) | null = null
    const interrupts: Array<{ threadId: string; turnId: string }> = []

    const codexHost = new CodexAppServerHost({
      resolveExecutable: () => '/opt/codex/codex',
      abortInterruptGraceMs: 40,
      spawnProcess: (() => {
        const child = new EventEmitter() as EventEmitter & {
          stdin: PassThrough
          stdout: PassThrough
          stderr: PassThrough
          exitCode: number | null
          killed: boolean
          kill: () => boolean
        }
        child.stdin = new PassThrough()
        child.stdout = new PassThrough()
        child.stderr = new PassThrough()
        child.exitCode = null
        child.killed = false
        child.kill = () => {
          child.killed = true
          child.exitCode = 0
          child.emit('exit', 0)
          return true
        }
        let buffer = ''
        child.stdin.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8')
          let idx = buffer.indexOf('\n')
          while (idx !== -1) {
            const line = buffer.slice(0, idx).trim()
            buffer = buffer.slice(idx + 1)
            idx = buffer.indexOf('\n')
            if (!line) continue
            const msg = JSON.parse(line) as Record<string, unknown>
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0-alpha.17' } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              child.stdout.write(
                `${JSON.stringify({
                  id: msg.id,
                  result: {
                    account: {
                      type: 'chatgpt',
                      email: 'stop@example.com',
                      accountId: 'Stop-User-1',
                    },
                  },
                })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'stop-thread-1' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'thread/resume') {
              const params = msg.params as { threadId: string }
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const rpcId = msg.id
              if (mode === 'post_grace_late') {
                emitLateConfirmation = () => {
                  child.stdout.write(
                    `${JSON.stringify({ id: rpcId, result: { turn: { id: 'late-turn-1' } } })}\n`,
                  )
                }
              } else {
                releaseRaceConfirm = () => {
                  child.stdout.write(
                    `${JSON.stringify({ id: rpcId, result: { turn: { id: 'race-turn-2' } } })}\n`,
                  )
                }
              }
            } else if (msg.method === 'turn/interrupt') {
              const params = msg.params as { threadId: string; turnId: string }
              interrupts.push(params)
              if (mode === 'race_completed') {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/completed',
                    params: {
                      threadId: params.threadId,
                      turn: {
                        id: params.turnId,
                        status: 'completed',
                        items: [
                          {
                            type: 'agentMessage',
                            text: 'completed before interrupt ack',
                          },
                        ],
                      },
                    },
                  })}\n`,
                )
              } else {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: {} })}\n`,
                )
              }
            }
          }
        })
        return child
      }) as never,
    })

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      homeDir: join(dir, 'home'),
      codexHost,
      host: {
        openSessionForBridge: () => ({ session }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-stop-order',
          projectPath: projectDir,
          revision: 2,
        }),
      } as never,
      adapters: { codex_cli: new CodexCliAdapter(codexHost) },
    })

    const send = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)

    try {
      // 1. Post-grace late confirmation on resident first turn:
      //    Turn settles as aborted + uncertain, then late turn/start confirmation
      //    both sends turn/interrupt AND upgrades that turnId's durable dispatch to accepted!
      mode = 'post_grace_late'
      const turn1 = send('宽限期后迟到确认')
      await expect.poll(() => emitLateConfirmation !== null).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      const turn1Res = await turn1
      expect(turn1Res.result?.kind).toBe('aborted')
      expect(projectSessionBindings(session).dispatches.at(-1)).toMatchObject({
        turnId: `${session.id}:1`,
        outcome: 'new_session',
        providerAcceptance: 'uncertain',
      })

      emitLateConfirmation!()
      await expect.poll(() => interrupts.length).toBe(1)
      expect(interrupts[0]).toEqual({
        threadId: 'stop-thread-1',
        turnId: 'late-turn-1',
      })
      const turn1Dispatches = projectSessionBindings(session).dispatches.filter(
        (d) => d.turnId === `${session.id}:1`,
      )
      expect(turn1Dispatches.at(-1)).toMatchObject({
        turnId: `${session.id}:1`,
        outcome: 'new_session',
        nativeSessionId: 'stop-thread-1',
        providerAcceptance: 'accepted',
      })
      // User Stop on turn/end remains intact.
      const turn1End = session.events.find(
        (e) => e.type === 'turn/end' && e.data.turn === 1,
      )
      expect(turn1End?.type === 'turn/end' && turn1End.data.reason).toEqual({
        kind: 'aborted',
        reason: { kind: 'user' },
      })

      // 2. Resumed turn where turn/completed races ahead of turn/interrupt ack:
      //    Coordinator preserves user Stop on turn/end AND records providerTurnStatus: 'completed' on dispatch!
      mode = 'race_completed'
      const turn2 = send('完成通知抢先到达')
      await expect.poll(() => releaseRaceConfirm !== null).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      releaseRaceConfirm!()
      const turn2Res = await turn2
      expect(turn2Res.result?.kind).toBe('aborted')
      const turn2End = session.events.find(
        (e) => e.type === 'turn/end' && e.data.turn === 2,
      )
      expect(turn2End?.type === 'turn/end' && turn2End.data.reason).toEqual({
        kind: 'aborted',
        reason: { kind: 'user' },
      })
      const turn2Dispatches = projectSessionBindings(session).dispatches.filter(
        (d) => d.turnId === `${session.id}:2`,
      )
      expect(turn2Dispatches.at(-1)).toMatchObject({
        turnId: `${session.id}:2`,
        outcome: 'native_resumed',
        nativeSessionId: 'stop-thread-1',
        providerAcceptance: 'accepted',
        providerTurnStatus: 'completed',
      })
    } finally {
      await coordinator.close()
      store.close(session.id)
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('suppresses late text/tool output after turn/end while retaining accepted confirmation, and records late turn/completed after turn/interrupt reply (P2-5, P2-6)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-a1-post-stop-clean-'))
    const store = new SessionLogStore({ root: dir })
    const session = store.create({ id: 'chat-post-stop' })
    const projectDir = join(dir, 'project')
    mkdirSync(projectDir)

    let emitLateOutputAfterTurnEnd: (() => void) | null = null
    let emitLateCompletedAfterInterruptReply: (() => void) | null = null
    let turnNumberSeen = 0

    const codexHost = new CodexAppServerHost({
      resolveExecutable: () => '/opt/codex/codex',
      abortInterruptGraceMs: 40,
      spawnProcess: (() => {
        const child = new EventEmitter() as EventEmitter & {
          stdin: PassThrough
          stdout: PassThrough
          stderr: PassThrough
          exitCode: number | null
          killed: boolean
          kill: () => boolean
        }
        child.stdin = new PassThrough()
        child.stdout = new PassThrough()
        child.stderr = new PassThrough()
        child.exitCode = null
        child.killed = false
        child.kill = () => {
          child.killed = true
          child.exitCode = 0
          child.emit('exit', 0)
          return true
        }
        let buffer = ''
        child.stdin.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8')
          let idx = buffer.indexOf('\n')
          while (idx !== -1) {
            const line = buffer.slice(0, idx).trim()
            buffer = buffer.slice(idx + 1)
            idx = buffer.indexOf('\n')
            if (!line) continue
            const msg = JSON.parse(line) as Record<string, unknown>
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0-alpha.17' } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              child.stdout.write(
                `${JSON.stringify({
                  id: msg.id,
                  result: {
                    account: {
                      type: 'chatgpt',
                      email: 'clean@example.com',
                      accountId: 'Post-Stop-User',
                    },
                  },
                })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'post-stop-thread' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              turnNumberSeen += 1
              if (turnNumberSeen === 1) {
                emitLateOutputAfterTurnEnd = () => {
                  child.stdout.write(
                    `${JSON.stringify({
                      method: 'item/agentMessage/delta',
                      params: {
                        threadId: 'post-stop-thread',
                        delta: 'late text should not enter ended turn',
                      },
                    })}\n`,
                  )
                  child.stdout.write(
                    `${JSON.stringify({
                      method: 'item/started',
                      params: {
                        threadId: 'post-stop-thread',
                        item: {
                          id: 'late-cmd-1',
                          type: 'commandExecution',
                          command: 'echo stale',
                        },
                      },
                    })}\n`,
                  )
                }
              } else {
                // Immediately confirm turn.id so Stop gets turn/interrupt reply BEFORE turn/completed!
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { turn: { id: 'interrupt-first-turn' } } })}\n`,
                )
              }
            } else if (msg.method === 'turn/interrupt') {
              const params = msg.params as { threadId: string; turnId: string }
              // Reply to turn/interrupt immediately; deliver turn/completed LATER!
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
              emitLateCompletedAfterInterruptReply = () => {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/completed',
                    params: {
                      threadId: params.threadId,
                      turn: { id: params.turnId, status: 'interrupted' },
                    },
                  })}\n`,
                )
              }
            }
          }
        })
        return child
      }) as never,
    })

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      homeDir: join(dir, 'home'),
      codexHost,
      host: {
        openSessionForBridge: () => ({ session }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-post-stop',
          projectPath: projectDir,
          revision: 3,
        }),
      } as never,
      adapters: { codex_cli: new CodexCliAdapter(codexHost) },
    })

    const send = (content: string) =>
      coordinator.submitTurn({ sessionId: session.id, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)

    try {
      // 1. Stop exceeds grace -> turn/end written. Then late text delta & tool_start arrive:
      //    delivery acceptance upgrades to `accepted`, but ZERO assistant/chunk or tool/call appended after turn/end!
      const turn1 = send('停后迟到普通输出')
      await expect.poll(() => emitLateOutputAfterTurnEnd !== null).toBe(true)
      expect(coordinator.stop(session.id)).toBe(true)
      await turn1
      const turn1EndSeq = session.events.findIndex(
        (e) => e.type === 'turn/end' && e.data.turn === 1,
      )
      expect(turn1EndSeq).toBeGreaterThan(-1)

      emitLateOutputAfterTurnEnd!()
      await expect
        .poll(
          () =>
            projectSessionBindings(session)
              .dispatches.filter((d) => d.turnId === `${session.id}:1`)
              .at(-1)?.providerAcceptance,
        )
        .toBe('accepted')

      const afterTurn1End = session.events.slice(turn1EndSeq + 1)
      expect(afterTurn1End.some((e) => e.type === 'assistant/chunk')).toBe(
        false,
      )
      expect(afterTurn1End.some((e) => e.type === 'tool/call')).toBe(false)
      expect(
        session.events.filter(
          (e) => e.type === 'turn/end' && e.data.turn === 1,
        ),
      ).toHaveLength(1)
    } finally {
      await coordinator.close()
      store.close(session.id)
    }

    // 2. Fresh resident session: turn/start confirms -> Stop -> turn/interrupt RPC responds BEFORE turn/completed(interrupted):
    //    Cutroom returns aborted, then late turn/completed(interrupted) upgrades original turnId with providerTurnStatus: 'interrupted'!
    const session2 = store.create({ id: 'chat-interrupt-first' })
    const coordinator2 = new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge2'),
      homeDir: join(dir, 'home'),
      codexHost,
      host: {
        openSessionForBridge: () => ({ session: session2 }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: async () => ({
          projectId: 'proj-post-stop-2',
          projectPath: projectDir,
          revision: 3,
        }),
      } as never,
      adapters: { codex_cli: new CodexCliAdapter(codexHost) },
    })
    try {
      const turn = coordinator2.submitTurn(
        { sessionId: session2.id, content: '先回 interrupt 再到 completed' },
        {
          provider: 'codex_cli',
          modelId: 'gpt-5.4',
          cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
        } as never,
      )
      await expect
        .poll(() =>
          projectSessionBindings(session2).dispatches.some(
            (d) =>
              d.turnId === `${session2.id}:1` &&
              d.providerAcceptance === 'accepted',
          ),
        )
        .toBe(true)
      expect(coordinator2.stop(session2.id)).toBe(true)
      const res = await turn
      expect(res.result?.kind).toBe('aborted')
      expect(emitLateCompletedAfterInterruptReply).not.toBeNull()

      // Now late turn/completed(status: 'interrupted') arrives after Cutroom already returned aborted.
      emitLateCompletedAfterInterruptReply!()
      await expect
        .poll(
          () =>
            projectSessionBindings(session2)
              .dispatches.filter((d) => d.turnId === `${session2.id}:1`)
              .at(-1)?.providerTurnStatus,
        )
        .toBe('interrupted')

      const finalDispatch = projectSessionBindings(session2)
        .dispatches.filter((d) => d.turnId === `${session2.id}:1`)
        .at(-1)
      expect(finalDispatch).toMatchObject({
        turnId: `${session2.id}:1`,
        outcome: 'new_session',
        nativeSessionId: 'post-stop-thread',
        providerAcceptance: 'accepted',
        providerTurnStatus: 'interrupted',
      })
      const turnEnds = session2.events.filter(
        (e) => e.type === 'turn/end' && e.data.turn === 1,
      )
      expect(turnEnds).toHaveLength(1)
      expect(
        turnEnds[0]?.type === 'turn/end' && turnEnds[0].data.reason,
      ).toEqual({
        kind: 'aborted',
        reason: { kind: 'user' },
      })
    } finally {
      await coordinator2.close()
      store.close(session2.id)
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('drains resumed dedicated connection for late turn/completed after turn/interrupt reply, revokes MCP immediately, and cleans up on drain timeout (P2-7)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-a1-resumed-drain-'))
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
    const sessionId = opened.sessionId

    interface MockChild extends EventEmitter {
      stdin: PassThrough
      stdout: PassThrough
      stderr: PassThrough
      exitCode: number | null
      killed: boolean
      kill: () => boolean
      mcpLauncherPath: string | null
    }

    const spawnedChildren: MockChild[] = []
    let emitTurn2LateOutputAndCompleted: (() => void) | null = null
    const turn2McpClient: { current: ReturnType<typeof mcpTestClient> | null } =
      { current: null }
    let turn3InterruptReplied = false

    const codexHost = new CodexAppServerHost({
      resolveExecutable: () => '/opt/codex/codex',
      abortInterruptGraceMs: 40,
      abortTerminalDrainMs: 80,
      spawnProcess: ((_cmd: string, args?: readonly string[]) => {
        const child = new EventEmitter() as MockChild
        child.stdin = new PassThrough()
        child.stdout = new PassThrough()
        child.stderr = new PassThrough()
        child.exitCode = null
        child.killed = false
        child.mcpLauncherPath = null
        child.kill = () => {
          if (!child.killed) {
            child.killed = true
            child.exitCode = 0
            child.emit('exit', 0)
          }
          return true
        }
        const spawnIndex = spawnedChildren.length + 1
        spawnedChildren.push(child)

        // Check if mcp launcher was passed via args
        const argList = args ?? []
        for (const a of argList) {
          const match = /^mcp_servers\.cutroom\.command=(.+)$/.exec(a)
          if (match?.[1]) {
            try {
              child.mcpLauncherPath = JSON.parse(match[1]) as string
            } catch {
              child.mcpLauncherPath = match[1]
            }
          }
        }

        let buffer = ''
        child.stdin.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8')
          let idx = buffer.indexOf('\n')
          while (idx !== -1) {
            const line = buffer.slice(0, idx).trim()
            buffer = buffer.slice(idx + 1)
            idx = buffer.indexOf('\n')
            if (!line) continue
            const msg = JSON.parse(line) as Record<string, unknown>
            const params =
              msg.params && typeof msg.params === 'object'
                ? (msg.params as Record<string, unknown>)
                : {}

            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0-alpha.17' } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              child.stdout.write(
                `${JSON.stringify({
                  id: msg.id,
                  result: {
                    account: {
                      type: 'chatgpt',
                      email: 'drain@example.com',
                      accountId: 'Resumed-Drain-User',
                    },
                  },
                })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              const cfg = params.config as Record<string, unknown> | undefined
              if (typeof cfg?.['mcp_servers.cutroom.command'] === 'string') {
                child.mcpLauncherPath = cfg['mcp_servers.cutroom.command']
              }
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'resumed-drain-thread' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'thread/resume') {
              const cfg = params.config as Record<string, unknown> | undefined
              if (typeof cfg?.['mcp_servers.cutroom.command'] === 'string') {
                child.mcpLauncherPath = cfg['mcp_servers.cutroom.command']
              }
              child.stdout.write(
                `${JSON.stringify({
                  id: msg.id,
                  result: {
                    thread: { id: params.threadId },
                    model: 'gpt-5.4',
                  },
                })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              if (spawnIndex === 1) {
                // Turn 1 completes normally to establish durable binding.
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { turn: { id: 'drain-turn-1' } } })}\n`,
                )
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/completed',
                    params: {
                      threadId: 'resumed-drain-thread',
                      turn: {
                        id: 'drain-turn-1',
                        status: 'completed',
                        items: [{ type: 'agentMessage', text: '首轮完成' }],
                      },
                    },
                  })}\n`,
                )
              } else if (spawnIndex === 2) {
                // Turn 2 (resumed dedicated connection): open MCP client while turn is active,
                // then confirm turn.id so Stop gets turn/interrupt reply BEFORE turn/completed.
                if (child.mcpLauncherPath && !turn2McpClient.current) {
                  turn2McpClient.current = mcpTestClient(child.mcpLauncherPath)
                }
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { turn: { id: 'drain-turn-2' } } })}\n`,
                )
              } else {
                // Turn 3 (resumed dedicated connection): confirm turn.id, reply to interrupt,
                // and NEVER emit turn/completed so drain timeout must clean up the process.
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { turn: { id: 'drain-turn-3' } } })}\n`,
                )
              }
            } else if (msg.method === 'turn/interrupt') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
              if (spawnIndex === 2) {
                emitTurn2LateOutputAndCompleted = () => {
                  // Send late ordinary text first (must be dropped), then turn/completed (must be recorded).
                  child.stdout.write(
                    `${JSON.stringify({
                      method: 'item/agentMessage/delta',
                      params: {
                        threadId: 'resumed-drain-thread',
                        delta: 'late resumed text must not enter ended turn',
                      },
                    })}\n`,
                  )
                  child.stdout.write(
                    `${JSON.stringify({
                      method: 'turn/completed',
                      params: {
                        threadId: 'resumed-drain-thread',
                        turn: { id: 'drain-turn-2', status: 'interrupted' },
                      },
                    })}\n`,
                  )
                }
              } else if (spawnIndex === 3) {
                turn3InterruptReplied = true
              }
            }
          }
        })
        return child
      }) as never,
    })

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(root, 'bridge'),
      homeDir: join(root, 'home'),
      codexHost,
      host,
      adapters: { codex_cli: new CodexCliAdapter(codexHost) },
    })

    const send = (content: string) =>
      coordinator.submitTurn({ sessionId, content }, {
        provider: 'codex_cli',
        modelId: 'gpt-5.4',
        cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
      } as never)

    try {
      // Turn 1: establishes durable binding on resident connection.
      const res1 = await send('首轮记住约束')
      expect(res1.result?.kind).toBe('completed')
      expect(spawnedChildren).toHaveLength(1)

      // Turn 2: resumes same native thread on dedicated connection -> Stop -> interrupt replies BEFORE turn/completed.
      const turn2 = send('续接轮点击停止')
      const session = host.openSessionForBridge(sessionId).session
      await expect
        .poll(() =>
          projectSessionBindings(session).dispatches.some(
            (d) =>
              d.turnId === `${sessionId}:2` &&
              d.outcome === 'native_resumed' &&
              d.providerAcceptance === 'accepted',
          ),
        )
        .toBe(true)

      // Verify Turn 2 MCP scope works BEFORE Stop.
      expect(turn2McpClient.current).not.toBeNull()
      const activeRead = await turn2McpClient.current!.call(
        1,
        'video_tree_read',
        {},
      )
      expect(activeRead.isError).not.toBe(true)

      expect(coordinator.stop(sessionId)).toBe(true)
      const res2 = await turn2
      expect(res2.result?.kind).toBe('aborted')
      expect(spawnedChildren).toHaveLength(2)
      const resumedChild2 = spawnedChildren[1]!
      expect(emitTurn2LateOutputAndCompleted).not.toBeNull()

      // Immediately after Stop returns:
      // 1) Turn 2 MCP launcher is deleted & scope is revoked.
      expect(resumedChild2.mcpLauncherPath).toBeTruthy()
      expect(existsSync(resumedChild2.mcpLauncherPath!)).toBe(false)
      const revokedRead = await turn2McpClient.current!.call(
        2,
        'video_tree_read',
        {},
      )
      expect(revokedRead.isError).toBe(true)
      // 2) Dedicated resumed child stays alive briefly inside drain window.
      expect(resumedChild2.killed).toBe(false)

      const turn2EndSeq = session.events.findIndex(
        (e) => e.type === 'turn/end' && e.data.turn === 2,
      )
      expect(turn2EndSeq).toBeGreaterThan(-1)

      // Now deliver late text delta + late turn/completed(status: 'interrupted') on resumedChild2.
      emitTurn2LateOutputAndCompleted!()
      await expect
        .poll(
          () =>
            projectSessionBindings(session)
              .dispatches.filter((d) => d.turnId === `${sessionId}:2`)
              .at(-1)?.providerTurnStatus,
        )
        .toBe('interrupted')

      // Dedicated resumed child closes right after receiving terminal status.
      await expect.poll(() => resumedChild2.killed).toBe(true)

      const turn2FinalDispatch = projectSessionBindings(session)
        .dispatches.filter((d) => d.turnId === `${sessionId}:2`)
        .at(-1)
      expect(turn2FinalDispatch).toMatchObject({
        turnId: `${sessionId}:2`,
        outcome: 'native_resumed',
        nativeSessionId: 'resumed-drain-thread',
        providerAcceptance: 'accepted',
        providerTurnStatus: 'interrupted',
      })
      // Late ordinary text was NOT appended after turn/end, and turn/end stayed single `aborted: user`.
      const afterTurn2End = session.events.slice(turn2EndSeq + 1)
      expect(afterTurn2End.some((e) => e.type === 'assistant/chunk')).toBe(
        false,
      )
      const turn2Ends = session.events.filter(
        (e) => e.type === 'turn/end' && e.data.turn === 2,
      )
      expect(turn2Ends).toHaveLength(1)
      expect(
        turn2Ends[0]?.type === 'turn/end' && turn2Ends[0].data.reason,
      ).toEqual({
        kind: 'aborted',
        reason: { kind: 'user' },
      })

      // Turn 3: resumed dedicated connection stops, interrupt replies, and turn/completed NEVER arrives ->
      // connection MUST still be killed automatically after abortTerminalDrainMs (80ms).
      const turn3 = send('续接轮无终态超时清理')
      await expect
        .poll(() =>
          projectSessionBindings(session).dispatches.some(
            (d) =>
              d.turnId === `${sessionId}:3` &&
              d.outcome === 'native_resumed' &&
              d.providerAcceptance === 'accepted',
          ),
        )
        .toBe(true)
      expect(coordinator.stop(sessionId)).toBe(true)
      const res3 = await turn3
      expect(res3.result?.kind).toBe('aborted')
      expect(turn3InterruptReplied).toBe(true)
      expect(spawnedChildren).toHaveLength(3)
      const resumedChild3 = spawnedChildren[2]!
      expect(existsSync(resumedChild3.mcpLauncherPath!)).toBe(false)

      // Bounded drain timer cleans up resumedChild3 without any turn/completed arriving.
      await expect
        .poll(() => resumedChild3.killed, { timeout: 1_000 })
        .toBe(true)
      const turn3FinalDispatch = projectSessionBindings(session)
        .dispatches.filter((d) => d.turnId === `${sessionId}:3`)
        .at(-1)
      expect(turn3FinalDispatch).toMatchObject({
        turnId: `${sessionId}:3`,
        outcome: 'native_resumed',
        nativeSessionId: 'resumed-drain-thread',
        providerAcceptance: 'accepted',
      })
      expect(turn3FinalDispatch?.providerTurnStatus).toBeUndefined()
    } finally {
      turn2McpClient.current?.close()
      await coordinator.close()
      await host.close()
      rmSync(root, { recursive: true, force: true })
    }
  }, 30_000)
})
