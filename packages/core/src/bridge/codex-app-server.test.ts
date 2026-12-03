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
          if (msg.method === 'initialize') {
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.163.0' } })}\n`,
            )
          } else if (msg.method === 'thread/start') {
            threadSeq += 1
            const threadId = `thread-${threadSeq}`
            child.stdout.write(
              `${JSON.stringify({ id: msg.id, result: { thread: { id: threadId } } })}\n`,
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

    expect(spawnProcess).toHaveBeenCalledTimes(1)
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
    // Still only 1 resident child process reused for quota reads.
    expect(spawnProcess).toHaveBeenCalledTimes(1)
    host.close()
  })
})
