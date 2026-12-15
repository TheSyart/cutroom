import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'
import { CodexAppServerHost } from './codex-app-server-host'
import type { CliBridgeStreamEvent } from './types'

function createMockChild() {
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
  return child
}

describe('CodexAppServerHost', () => {
  it('multiplexes concurrent chat and ephemeral image_generation threads on a single resident process', async () => {
    let threadSeq = 0
    const elicitationReplies: Record<string, unknown>[] = []
    const cursors: unknown[] = []
    const resumed: Record<string, unknown>[] = []
    const spawnProcess = vi.fn((_file: string, args: string[]) => {
      expect(args).toContain('app-server')
      expect(args).toContain('--stdio')
      expect(args).toContain('--enable')
      expect(args).toContain('image_generation')

      const child = createMockChild()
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
          if (msg.id === 'permit' || msg.id === 'other') {
            elicitationReplies.push(msg)
          } else if (msg.method === 'initialize') {
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.163.0' } })}\n`,
            )
          } else if (msg.method === 'model/list') {
            const cursor = (msg.params as { cursor?: string }).cursor
            cursors.push(cursor)
            const row = (model: string) => ({
              id: model,
              model,
              displayName: model,
              supportedReasoningEfforts: [{ reasoningEffort: 'high' }],
            })
            const result = cursor
              ? { data: [row('model-a'), row('model-b')], nextCursor: null }
              : {
                  data: [row('model-a'), { ...row('hidden'), hidden: true }],
                  nextCursor: 'page-2',
                }
            child.stdout.write(JSON.stringify({ id: msg.id, result }) + '\n')
          } else if (msg.method === 'thread/resume') {
            const params = msg.params as {
              threadId: string
              config: Record<string, unknown>
            }
            resumed.push(params)
            child.stdout.write(
              JSON.stringify({
                id: msg.id,
                result: {
                  thread: { id: params.threadId },
                  model: 'actual-model',
                },
              }) + '\n',
            )
          } else if (msg.method === 'thread/start') {
            threadSeq += 1
            const threadId = `thread-${threadSeq}`
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { thread: { id: threadId }, model: 'actual-model' } })}\n`,
            )
          } else if (msg.method === 'turn/start') {
            const params = msg.params as {
              threadId: string
              input?: Array<{ text?: string }>
            }
            const turnId = `turn-${params.threadId}`
            const isImgTurn = Boolean(
              params.input?.[0]?.text?.includes('$imagegen'),
            )
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { turn: { id: turnId } } })}\n`,
            )
            if (!isImgTurn) {
              const notify = (value: object) =>
                child.stdout.write(JSON.stringify(value) + '\n')
              notify({
                method: 'item/started',
                params: {
                  threadId: params.threadId,
                  item: {
                    type: 'mcpToolCall',
                    id: 'tool-read',
                    server: 'cutroom',
                    tool: 'video_scene3d_read',
                  },
                },
              })
              for (const [id, serverName] of [
                ['permit', 'cutroom'],
                ['other', 'other-server'],
              ]) {
                notify({
                  id,
                  method: 'mcpServer/elicitation/request',
                  params: {
                    threadId: params.threadId,
                    serverName,
                    mode: 'form',
                    message:
                      'Allow the cutroom MCP server to run tool "video_scene3d_read"?',
                    requestedSchema: { type: 'object', properties: {} },
                    _meta: { codex_approval_kind: 'mcp_tool_call' },
                  },
                })
              }
              // Chat thread streams reply slightly slower than the concurrent image_generation thread.
              setTimeout(() => {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'item/agentMessage/delta',
                    params: {
                      threadId: params.threadId,
                      delta: '封面生成已启动并完成',
                    },
                  })}\n`,
                )
              }, 35)
              setTimeout(() => {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/completed',
                    params: {
                      threadId: params.threadId,
                      turn: { id: turnId, status: 'completed' },
                    },
                  })}\n`,
                )
              }, 55)
            } else {
              // Ephemeral image_generation thread emits ImageGenerationThreadItem.savedPath.
              setTimeout(() => {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'item/started',
                    params: {
                      threadId: params.threadId,
                      item: { id: 'img-1', type: 'imageGeneration' },
                    },
                  })}\n`,
                )
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'item/completed',
                    params: {
                      threadId: params.threadId,
                      item: {
                        id: 'img-1',
                        type: 'imageGeneration',
                        status: 'completed',
                        savedPath: '/tmp/generated-cover.png',
                        revisedPrompt: 'dramatic lighting poster',
                      },
                    },
                  })}\n`,
                )
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/completed',
                    params: {
                      threadId: params.threadId,
                      turn: { id: turnId, status: 'completed' },
                    },
                  })}\n`,
                )
              }, 10)
            }
          } else if (msg.method === 'account/read') {
            child.stdout.write(
              `${JSON.stringify({
                id: msg.id,
                result: {
                  account: {
                    type: 'chatgpt',
                    email: 'director@cutroom.dev',
                    planType: 'prolite',
                  },
                },
              })}\n`,
            )
          } else if (msg.method === 'account/rateLimits/read') {
            child.stdout.write(
              `${JSON.stringify({
                id: msg.id,
                result: {
                  ordinaryUsageAllowed: true,
                  rateLimits: {
                    planType: 'prolite',
                    primary: {
                      usedPercent: 87,
                      windowDurationMins: 10080,
                      resetsAt: 1_800_000_000,
                    },
                    credits: {
                      hasCredits: false,
                      unlimited: false,
                      balance: '0',
                    },
                    rateLimitReachedType: null,
                  },
                },
              })}\n`,
            )
          }
        }
      })
      return child as never
    })

    const host = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      spawnProcess: spawnProcess as never,
      mcpLauncherPath: () => '/tmp/cutroom-mcp',
    })

    const chatEvents: CliBridgeStreamEvent[] = []
    const controller = new AbortController()

    const chatPromise = host.runChatTurn({
      cwd: '/tmp/ws',
      mcpLauncherPath: '/tmp/project-turn-launcher',
      prompt: '帮我生成一张封面并插入片头',
      signal: controller.signal,
      onEvent: (ev) => chatEvents.push(ev),
    })

    const imgPromise = host.runImageGenerationTurn({
      stagingDir: '/tmp/stage',
      prompt: 'cinematic cover',
      referenceImagePaths: [],
      size: '1536x1024',
      quality: 'high',
      transparentBackground: false,
    })

    const [chatOutcome, imgOutcome] = await Promise.all([
      chatPromise,
      imgPromise,
    ])

    expect(elicitationReplies).toMatchObject([
      { id: 'permit', result: { action: 'accept', content: {} } },
      { id: 'other', error: { code: -32601 } },
    ])
    expect(spawnProcess).toHaveBeenCalledTimes(1)
    expect((await host.listModels()).map((m) => m.slug)).toEqual([
      'model-a',
      'model-b',
    ])
    expect(cursors).toEqual([undefined, 'page-2'])
    expect(chatOutcome.modelSelection?.confirmed).toBe('actual-model')
    expect(chatOutcome.reply).toBe('封面生成已启动并完成')
    expect(imgOutcome).toEqual({
      savedPath: '/tmp/generated-cover.png',
      revisedPrompt: 'dramatic lighting poster',
    })
    expect(
      chatEvents.some(
        (e) =>
          e.type === 'conversation_id' &&
          (e.id === 'thread-1' || e.id === 'thread-2'),
      ),
    ).toBe(true)

    const quota = await host.readAccountQuota()
    expect(quota).toMatchObject({
      email: 'director@cutroom.dev',
      planLabel: 'Pro Lite',
      windowLabel: '7 天窗口',
      usedPercent: 87,
      resetsAt: 1_800_000_000_000,
      limited: false,
      creditsBalance: '$0.00',
    })
    // The next bound turn must retain its conversation but start a fresh MCP client.
    expect(spawnProcess).toHaveBeenCalledTimes(1)
    const resumedOutcome = await host.runChatTurn({
      threadId: chatOutcome.threadId,
      cwd: '/tmp/ws',
      mcpLauncherPath: '/tmp/second-turn-launcher',
      prompt: '继续第三幕',
      signal: controller.signal,
      onEvent: () => {},
    })
    expect(resumedOutcome.threadId).toBe(chatOutcome.threadId)
    expect(resumed).toEqual([
      expect.objectContaining({
        threadId: chatOutcome.threadId,
        config: expect.objectContaining({
          'mcp_servers.cutroom.command': '/tmp/second-turn-launcher',
        }),
      }),
    ])
    expect(spawnProcess).toHaveBeenCalledTimes(2)
    // The original process is still available for unrelated threads and status.
    await host.readAccountQuota()
    expect(spawnProcess).toHaveBeenCalledTimes(2)
    expect(resumedOutcome.resumeOutcome).toEqual({ outcome: 'native_resumed' })
    expect(resumedOutcome.providerAcceptance).toBe('accepted')
    host.close()
  })

  it('classifies thread/resume missing vs unsupported vs transient failures without silent thread creation on uncertain errors', async () => {
    function runScenario(
      mode:
        | 'missing'
        | 'unsupported'
        | 'disconnect'
        | 'unauth'
        | 'cannot_resume_unauth'
        | 'cannot_resume_busy'
        | 'ambiguous_unsupported'
        | 'mismatch_id'
        | 'missing_id'
        | 'disconnect_before_turn_start'
        | 'disconnect_after_turn_start',
    ) {
      const methods: string[] = []
      const turnPrompts: string[] = []
      const spawnProcess = vi.fn(() => {
        const child = createMockChild()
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
            } else if (msg.method === 'thread/resume') {
              if (mode === 'missing') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32000, message: 'No rollout found for thread thread-old' } })}\n`,
                )
              } else if (mode === 'unsupported') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32601, message: 'Method not found' } })}\n`,
                )
              } else if (mode === 'unauth') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32001, message: 'Unauthorized: login required' } })}\n`,
                )
              } else if (mode === 'cannot_resume_unauth') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32000, message: 'Cannot resume: Unauthorized' } })}\n`,
                )
              } else if (mode === 'cannot_resume_busy') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32000, message: 'Cannot resume: session store busy' } })}\n`,
                )
              } else if (mode === 'ambiguous_unsupported') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, error: { code: -32000, message: 'Unsupported transient server state' } })}\n`,
                )
              } else if (mode === 'mismatch_id') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { thread: { id: 'different-thread' }, model: 'gpt-5.4' } })}\n`,
                )
              } else if (mode === 'missing_id') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { model: 'gpt-5.4' } })}\n`,
                )
              } else if (mode === 'disconnect') {
                child.exitCode = 1
                child.emit('exit', 1)
              } else if (
                mode === 'disconnect_before_turn_start' ||
                mode === 'disconnect_after_turn_start'
              ) {
                const params = msg.params as { threadId: string }
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
                )
              }
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'thread-fresh' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const params = msg.params as {
                threadId: string
                input?: Array<{ text?: string }>
              }
              turnPrompts.push(params.input?.[0]?.text ?? '')
              if (mode === 'disconnect_before_turn_start') {
                child.exitCode = 1
                child.emit('exit', 1)
                continue
              }
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { turn: { id: 'turn-1' } } })}\n`,
              )
              if (mode === 'disconnect_after_turn_start') {
                setTimeout(() => {
                  child.exitCode = 1
                  child.emit('exit', 1)
                }, 15)
                continue
              }
              child.stdout.write(
                `${JSON.stringify({ method: 'item/agentMessage/delta', params: { threadId: params.threadId, delta: 'fallback ok' } })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({ method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'turn-1', status: 'completed' } } })}\n`,
              )
            }
          }
        })
        return child as never
      })
      const host = new CodexAppServerHost({
        resolveExecutable: () => '/usr/local/bin/codex',
        spawnProcess: spawnProcess as never,
      })
      return { host, methods, turnPrompts }
    }

    const missing = runScenario('missing')
    try {
      const res = await missing.host.runChatTurn({
        threadId: 'thread-old',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'short resumed prompt',
        fallbackPrompt: 'full handoff prompt',
        signal: new AbortController().signal,
        onEvent: () => {},
      })
      expect(res.threadId).toBe('thread-fresh')
      expect(res.resumeOutcome).toEqual({
        outcome: 'handoff_fallback',
        reason: 'native_missing',
      })
      expect(res.providerAcceptance).toBe('accepted')
      expect(missing.turnPrompts).toEqual(['full handoff prompt'])
    } finally {
      missing.host.close()
    }

    const unsupported = runScenario('unsupported')
    try {
      const res = await unsupported.host.runChatTurn({
        threadId: 'thread-old',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'short resumed prompt',
        fallbackPrompt: 'full handoff prompt',
        signal: new AbortController().signal,
        onEvent: () => {},
      })
      expect(res.threadId).toBe('thread-fresh')
      expect(res.resumeOutcome).toEqual({
        outcome: 'handoff_fallback',
        reason: 'native_unsupported',
      })
    } finally {
      unsupported.host.close()
    }

    for (const [mode, expectedReason] of [
      ['disconnect', 'disconnected'],
      ['unauth', 'unauthenticated'],
      ['cannot_resume_unauth', 'unauthenticated'],
      ['cannot_resume_busy', 'ambiguous_delivery'],
      ['ambiguous_unsupported', 'ambiguous_delivery'],
      ['mismatch_id', 'ambiguous_delivery'],
      ['missing_id', 'ambiguous_delivery'],
    ] as const) {
      const scenario = runScenario(mode)
      try {
        const res = await scenario.host.runChatTurn({
          threadId: 'thread-old',
          cwd: '/tmp/ws',
          mcpLauncherPath: '/tmp/turn-mcp',
          prompt: 'continue',
          signal: new AbortController().signal,
          onEvent: () => {},
        })
        expect(res.threadId).toBe('thread-old')
        expect(res.error).toBeTruthy()
        expect(res.resumeOutcome).toEqual({
          outcome: 'uncertain',
          reason: expectedReason,
        })
        expect(res.providerAcceptance).toBe('rejected')
        expect(scenario.methods).not.toContain('thread/start')
        expect(scenario.methods).not.toContain('turn/start')
      } finally {
        scenario.host.close()
      }
    }

    // Disconnect BEFORE turn/start confirmation: thread resumed, acceptance uncertain.
    const beforeConfirm = runScenario('disconnect_before_turn_start')
    try {
      const res = await beforeConfirm.host.runChatTurn({
        threadId: 'thread-old',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'continue',
        signal: new AbortController().signal,
        onEvent: () => {},
      })
      expect(res.threadId).toBe('thread-old')
      expect(res.resumeOutcome).toEqual({ outcome: 'native_resumed' })
      expect(res.providerAcceptance).toBe('uncertain')
    } finally {
      beforeConfirm.host.close()
    }

    // Disconnect AFTER turn/start confirmation: thread resumed, acceptance confirmed.
    const afterConfirm = runScenario('disconnect_after_turn_start')
    try {
      const res = await afterConfirm.host.runChatTurn({
        threadId: 'thread-old',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'continue',
        signal: new AbortController().signal,
        onEvent: () => {},
      })
      expect(res.threadId).toBe('thread-old')
      expect(res.resumeOutcome).toEqual({ outcome: 'native_resumed' })
      expect(res.providerAcceptance).toBe('accepted')
    } finally {
      afterConfirm.host.close()
    }
  })

  it('does not send thread/resume when aborted during account/read and treats empty turn/start response without execution events as uncertain (P2-1, P2-2)', async () => {
    // 1. Abort while account/read is pending, then release account/read response -> ZERO thread/resume.
    const methodsAbort: string[] = []
    let replyAccountRead: (() => void) | null = null
    const abortHost = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      spawnProcess: vi.fn(() => {
        const child = createMockChild()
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
            if (typeof msg.method === 'string') methodsAbort.push(msg.method)
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0-alpha.17' } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              replyAccountRead = () => {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { account: { type: 'chatgpt', email: 'alice@example.com', accountId: 'acc-1' } } })}\n`,
                )
              }
            }
          }
        })
        return child as never
      }) as never,
    })
    try {
      const controller = new AbortController()
      const pending = abortHost.runChatTurn({
        hasDurableBindingCandidate: true,
        resolveThreadForAccount: () => ({
          instanceKey: 'codex_cli:key',
          threadId: 'thread-old',
        }),
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'continue',
        signal: controller.signal,
        onEvent: () => {},
      })
      await expect.poll(() => replyAccountRead !== null).toBe(true)
      controller.abort()
      const res = await pending
      // Stop must complete without waiting for the provider's reply.
      replyAccountRead!()
      expect(res.aborted).toBe(true)
      expect(res.providerAcceptance).toBe('rejected')
      expect(methodsAbort).toContain('account/read')
      expect(methodsAbort).not.toContain('thread/resume')
      expect(methodsAbort).not.toContain('thread/start')
      expect(methodsAbort).not.toContain('turn/start')
    } finally {
      abortHost.close()
    }

    // 2. Empty turn/start response {} followed by disconnect with no execution events -> uncertain (NOT accepted).
    const acceptedEvents: unknown[] = []
    const emptyTurnHost = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      spawnProcess: vi.fn(() => {
        const child = createMockChild()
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
            } else if (msg.method === 'thread/resume') {
              const params = msg.params as { threadId: string }
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              // Empty result: missing turn.id!
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
              setTimeout(() => {
                child.exitCode = 1
                child.emit('exit', 1)
              }, 15)
            }
          }
        })
        return child as never
      }) as never,
    })
    try {
      const res = await emptyTurnHost.runChatTurn({
        threadId: 'thread-old',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn-mcp',
        prompt: 'continue',
        signal: new AbortController().signal,
        onEvent: (ev) => {
          if (ev.type === 'turn_accepted') acceptedEvents.push(ev)
        },
      })
      expect(res.threadId).toBe('thread-old')
      expect(res.resumeOutcome).toEqual({ outcome: 'native_resumed' })
      expect(res.providerAcceptance).toBe('uncertain')
      expect(acceptedEvents).toEqual([])
    } finally {
      emptyTurnHost.close()
    }
  })

  it('sends turn/interrupt when Stop fires before turn/start confirms on both resident and resumed connections (P1)', async () => {
    function makeLateTurnScenario(opts: { graceMs?: number } = {}) {
      const interrupts: Array<{ threadId: string; turnId: string }> = []
      let releaseTurnStart: ((turnId: string) => void) | null = null
      const host = new CodexAppServerHost({
        resolveExecutable: () => '/usr/local/bin/codex',
        abortInterruptGraceMs: opts.graceMs ?? 500,
        spawnProcess: vi.fn(() => {
          const child = createMockChild()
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
              } else if (msg.method === 'thread/start') {
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { thread: { id: 'thread-resident' }, model: 'gpt-5.4' } })}\n`,
                )
              } else if (msg.method === 'thread/resume') {
                const params = msg.params as { threadId: string }
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: { thread: { id: params.threadId }, model: 'gpt-5.4' } })}\n`,
                )
              } else if (msg.method === 'turn/start') {
                const rpcId = msg.id
                releaseTurnStart = (turnId: string) => {
                  child.stdout.write(
                    `${JSON.stringify({ id: rpcId, result: { turn: { id: turnId } } })}\n`,
                  )
                }
              } else if (msg.method === 'turn/interrupt') {
                const params = msg.params as {
                  threadId: string
                  turnId: string
                }
                interrupts.push(params)
                child.stdout.write(
                  `${JSON.stringify({ id: msg.id, result: {} })}\n`,
                )
              }
            }
          })
          return child as never
        }) as never,
      })
      return {
        host,
        interrupts,
        getRelease: () => releaseTurnStart,
      }
    }

    // 1. Resident first turn: Stop before turn/start confirms, then late turn.id arrives -> turn/interrupt sent!
    const resident = makeLateTurnScenario()
    try {
      const controller = new AbortController()
      const pending = resident.host.runChatTurn({
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn1-mcp',
        prompt: 'first turn',
        signal: controller.signal,
        onEvent: () => {},
      })
      await expect.poll(() => resident.getRelease() !== null).toBe(true)
      controller.abort()
      resident.getRelease()!('late-turn-resident')
      const outcome = await pending
      expect(outcome.aborted).toBe(true)
      expect(outcome.providerAcceptance).toBe('accepted')
      expect(resident.interrupts).toEqual([
        { threadId: 'thread-resident', turnId: 'late-turn-resident' },
      ])
    } finally {
      resident.host.close()
    }

    // 2. Resumed dedicated connection: Stop before turn/start confirms, late turn.id triggers turn/interrupt before close!
    const resumed = makeLateTurnScenario()
    try {
      const controller = new AbortController()
      const pending = resumed.host.runChatTurn({
        threadId: 'thread-resumed',
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn2-mcp',
        prompt: 'second turn',
        signal: controller.signal,
        onEvent: () => {},
      })
      await expect.poll(() => resumed.getRelease() !== null).toBe(true)
      controller.abort()
      resumed.getRelease()!('late-turn-resumed')
      const outcome = await pending
      expect(outcome.aborted).toBe(true)
      expect(outcome.resumeOutcome).toEqual({ outcome: 'native_resumed' })
      expect(outcome.providerAcceptance).toBe('accepted')
      expect(resumed.interrupts).toEqual([
        { threadId: 'thread-resumed', turnId: 'late-turn-resumed' },
      ])
    } finally {
      resumed.host.close()
    }

    // 3. Resident connection where turn/start responds EVEN AFTER grace timer expired -> still sends turn/interrupt!
    const veryLate = makeLateTurnScenario({ graceMs: 30 })
    try {
      const controller = new AbortController()
      const pending = veryLate.host.runChatTurn({
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn1-mcp',
        prompt: 'very late',
        signal: controller.signal,
        onEvent: () => {},
      })
      await expect.poll(() => veryLate.getRelease() !== null).toBe(true)
      controller.abort()
      const outcome = await pending
      expect(outcome.aborted).toBe(true)
      expect(outcome.providerAcceptance).toBe('uncertain')
      // Now late turn/start response arrives on the still-running resident App Server.
      veryLate.getRelease()!('very-late-turn')
      await expect.poll(() => veryLate.interrupts.length).toBe(1)
      expect(veryLate.interrupts).toEqual([
        { threadId: 'thread-resident', turnId: 'very-late-turn' },
      ])
    } finally {
      veryLate.host.close()
    }
  })

  it('handles Stop + empty turn/start + turn/started, post-grace turn/started, and racing turn/completed before interrupt reply (P1, P2)', async () => {
    // 1. Stop -> turn/start returns {} -> turn/started carries real turn.id -> sends turn/interrupt & accepted!
    const interrupts1: Array<{ threadId: string; turnId: string }> = []
    let emitEmptyAndNotify: (() => void) | null = null
    const host1 = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      abortInterruptGraceMs: 500,
      spawnProcess: vi.fn(() => {
        const child = createMockChild()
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
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'thread-notify' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const rpcId = msg.id
              emitEmptyAndNotify = () => {
                // First empty RPC result, followed by async turn/started carrying valid turn.id.
                child.stdout.write(
                  `${JSON.stringify({ id: rpcId, result: {} })}\n`,
                )
                setTimeout(() => {
                  child.stdout.write(
                    `${JSON.stringify({
                      method: 'turn/started',
                      params: {
                        threadId: 'thread-notify',
                        turn: { id: 'notified-turn-1' },
                      },
                    })}\n`,
                  )
                }, 15)
              }
            } else if (msg.method === 'turn/interrupt') {
              interrupts1.push(
                msg.params as { threadId: string; turnId: string },
              )
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
            }
          }
        })
        return child as never
      }) as never,
    })
    try {
      const controller = new AbortController()
      const accepted: unknown[] = []
      const pending = host1.runChatTurn({
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn1-mcp',
        prompt: 'empty rpc then turn/started',
        signal: controller.signal,
        onEvent: (ev) => {
          if (ev.type === 'turn_accepted') accepted.push(ev)
        },
      })
      await expect.poll(() => emitEmptyAndNotify !== null).toBe(true)
      controller.abort()
      emitEmptyAndNotify!()
      const outcome = await pending
      expect(outcome.aborted).toBe(true)
      expect(outcome.providerAcceptance).toBe('accepted')
      expect(accepted).toHaveLength(1)
      expect(interrupts1).toEqual([
        { threadId: 'thread-notify', turnId: 'notified-turn-1' },
      ])
    } finally {
      host1.close()
    }

    // 2. Post-grace late turn/started on resident connection -> still sends turn/interrupt AND emits turn_accepted!
    const interrupts2: Array<{ threadId: string; turnId: string }> = []
    let emitLateTurnStarted: (() => void) | null = null
    const host2 = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      abortInterruptGraceMs: 30,
      spawnProcess: vi.fn(() => {
        const child = createMockChild()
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
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'thread-post-grace' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              emitLateTurnStarted = () => {
                child.stdout.write(
                  `${JSON.stringify({
                    method: 'turn/started',
                    params: {
                      threadId: 'thread-post-grace',
                      turn: { id: 'post-grace-notified-turn' },
                    },
                  })}\n`,
                )
              }
            } else if (msg.method === 'turn/interrupt') {
              interrupts2.push(
                msg.params as { threadId: string; turnId: string },
              )
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: {} })}\n`,
              )
            }
          }
        })
        return child as never
      }) as never,
    })
    try {
      const controller = new AbortController()
      const accepted: unknown[] = []
      const pending = host2.runChatTurn({
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn1-mcp',
        prompt: 'post grace turn/started',
        signal: controller.signal,
        onEvent: (ev) => {
          if (ev.type === 'turn_accepted') accepted.push(ev)
        },
      })
      await expect.poll(() => emitLateTurnStarted !== null).toBe(true)
      controller.abort()
      const outcome = await pending
      expect(outcome.aborted).toBe(true)
      expect(outcome.providerAcceptance).toBe('uncertain')
      expect(accepted).toHaveLength(0)
      // Now late turn/started arrives after grace window settled.
      emitLateTurnStarted!()
      await expect.poll(() => interrupts2.length).toBe(1)
      expect(interrupts2).toEqual([
        { threadId: 'thread-post-grace', turnId: 'post-grace-notified-turn' },
      ])
      expect(accepted).toHaveLength(1)
    } finally {
      host2.close()
    }

    // 3. Stop -> valid confirmation -> turn/interrupt sent -> turn/completed arrives BEFORE interrupt reply:
    //    must preserve aborted: true AND record providerTurnStatus: 'completed'!
    const interrupts3: Array<{ threadId: string; turnId: string }> = []
    let releaseConfirm: (() => void) | null = null
    const host3 = new CodexAppServerHost({
      resolveExecutable: () => '/usr/local/bin/codex',
      abortInterruptGraceMs: 500,
      spawnProcess: vi.fn(() => {
        const child = createMockChild()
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
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'thread-race' }, model: 'gpt-5.4' } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const rpcId = msg.id
              releaseConfirm = () => {
                child.stdout.write(
                  `${JSON.stringify({ id: rpcId, result: { turn: { id: 'race-turn-1' } } })}\n`,
                )
              }
            } else if (msg.method === 'turn/interrupt') {
              interrupts3.push(
                msg.params as { threadId: string; turnId: string },
              )
              // Emit turn/completed BEFORE replying to turn/interrupt!
              child.stdout.write(
                `${JSON.stringify({
                  method: 'turn/completed',
                  params: {
                    threadId: 'thread-race',
                    turn: {
                      id: 'race-turn-1',
                      status: 'completed',
                      items: [
                        { type: 'agentMessage', text: 'provider finished' },
                      ],
                    },
                  },
                })}\n`,
              )
            }
          }
        })
        return child as never
      }) as never,
    })
    try {
      const controller = new AbortController()
      const pending = host3.runChatTurn({
        cwd: '/tmp/ws',
        mcpLauncherPath: '/tmp/turn1-mcp',
        prompt: 'race turn/completed',
        signal: controller.signal,
        onEvent: () => {},
      })
      await expect.poll(() => releaseConfirm !== null).toBe(true)
      controller.abort()
      releaseConfirm!()
      const outcome = await pending
      expect(interrupts3).toEqual([
        { threadId: 'thread-race', turnId: 'race-turn-1' },
      ])
      expect(outcome.aborted).toBe(true)
      expect(outcome.providerAcceptance).toBe('accepted')
      expect(outcome.providerTurnStatus).toBe('completed')
      expect(outcome.reply).toBe('provider finished')
    } finally {
      host3.close()
    }
  })
})

it('does not restart the CLI from a late status probe after shutdown', async () => {
  const spawnProcess = vi.fn()
  const host = new CodexAppServerHost({
    resolveExecutable: () => '/bin/codex',
    spawnProcess,
  })
  const pending = host.ensureStarted()
  host.dispose()
  await expect(pending).rejects.toThrow('已经关闭')
  await expect(host.ensureStarted()).rejects.toThrow('已经关闭')
  expect(spawnProcess).not.toHaveBeenCalled()
})
