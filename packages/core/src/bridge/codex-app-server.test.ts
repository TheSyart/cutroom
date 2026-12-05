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
    host.close()
  })
})
