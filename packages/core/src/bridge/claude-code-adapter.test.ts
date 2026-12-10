import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ClaudeCodeAdapter } from './claude-code-adapter'
import type { CliBridgeStreamEvent } from './types'

const tempDirs: string[] = []
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-claude-test-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length)
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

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

describe('ClaudeCodeAdapter', () => {
  it('detects signed-in status cleanly from `claude auth status` without touching ~/.claude tokens', async () => {
    const adapter = new ClaudeCodeAdapter({
      resolveExecutable: () => '/usr/local/bin/claude',
      spawnProcess: (() => {
        const child = createMockChild()
        child.stdin.on('data', (chunk) => {
          const { request_id } = JSON.parse(chunk.toString())
          child.stdout.write(
            JSON.stringify({
              type: 'control_response',
              response: {
                subtype: 'success',
                request_id,
                response: {
                  models: [
                    {
                      value: 'default',
                      displayName: 'Default',
                      resolvedModel: 'backend-model',
                    },
                    {
                      value: 'custom',
                      displayName: 'Custom model',
                      resolvedModel: 'backend-model',
                      supportedEffortLevels: ['low'],
                    },
                  ],
                },
              },
            }) + '\n',
          )
        })
        return child
      }) as never,
      runCommand: async (_file, args) => {
        if (args[0] === 'auth') {
          return {
            status: 0,
            stdout: JSON.stringify({
              loggedIn: true,
              authMethod: 'claude.ai',
              email: 'creator@cutroom.ai',
            }),
            stderr: '',
          }
        }
        return { status: 0, stdout: '2.1.308 (Claude Code)\n', stderr: '' }
      },
    })

    const status = await adapter.detectStatus({ mode: 'full' })
    expect(status.models.map((row) => row.slug)).toEqual(['', 'custom'])
    expect(status.models[1]).toMatchObject({
      resolvedModel: 'backend-model',
      efforts: ['low'],
    })
    expect(status).toMatchObject({
      id: 'claude_code',
      protocol: 'stream-json',
      installed: true,
      version: '2.1.308',
      accountState: 'signed_in',
      accountLabel: 'creator@cutroom.ai',
      supportsNativeImageGen: false,
    })
  })

  it('uses --strict-mcp-config & --disallowedTools, auto-allows mcp__cutroom__*, and routes others to host UI', async () => {
    const workspaceDir = makeTempDir()
    const capturedArgs: string[][] = []
    const controlResponses: Array<Record<string, unknown>> = []
    const onPermissionRequest = vi.fn(async () => 'allow' as const)

    const spawnProcess = vi.fn((_file: string, args: string[]) => {
      capturedArgs.push(args)
      const child = createMockChild()
      let buf = ''
      child.stdin.on('data', (chunk: Buffer) => {
        buf += chunk.toString('utf8')
        let idx = buf.indexOf('\n')
        while (idx !== -1) {
          const line = buf.slice(0, idx).trim()
          buf = buf.slice(idx + 1)
          idx = buf.indexOf('\n')
          if (!line) continue
          const msg = JSON.parse(line) as Record<string, unknown>
          if (msg.type === 'control_response') {
            controlResponses.push(msg)
          } else if (msg.type === 'user') {
            // 1. cutroom MCP tool permission check -> auto-allowed without host prompt.
            child.stdout.write(
              `${JSON.stringify({
                type: 'control_request',
                request_id: 'req-cutroom',
                request: {
                  subtype: 'can_use_tool',
                  tool_name: 'mcp__cutroom__video_edit_apply',
                  input: { commands: [] },
                },
              })}\n`,
            )
            // 2. Non-cutroom tool -> routed to onPermissionRequest.
            setTimeout(() => {
              child.stdout.write(
                `${JSON.stringify({
                  type: 'control_request',
                  request_id: 'req-other',
                  request: {
                    subtype: 'can_use_tool',
                    tool_name: 'WebFetch',
                    input: { url: 'https://example.com' },
                  },
                })}\n`,
              )
            }, 15)
            setTimeout(() => {
              child.stdout.write(
                `${JSON.stringify({
                  type: 'rate_limit_event',
                  rate_limit_info: {
                    status: 'allowed_warning',
                    resetsAt: 1_800_010_000,
                    rateLimitType: 'five_hour',
                    utilization: 0.84,
                  },
                })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({
                  type: 'stream_event',
                  session_id: 'claude-sess-1',
                  event: {
                    type: 'content_block_delta',
                    delta: { type: 'text_delta', text: '已完成剪辑微调' },
                  },
                })}\n`,
              )
              child.stdout.write(
                JSON.stringify({
                  type: 'assistant',
                  message: { model: 'backend-model', content: [] },
                }) + '\n',
              )
              child.stdout.write(
                `${JSON.stringify({
                  type: 'result',
                  session_id: 'claude-sess-1',
                  is_error: false,
                  result: '已完成剪辑微调',
                  usage: { input_tokens: 1200, output_tokens: 340 },
                })}\n`,
              )
            }, 35)
          }
        }
      })
      return child as never
    })

    const adapter = new ClaudeCodeAdapter({
      resolveExecutable: () => '/usr/local/bin/claude',
      runCommand: async (_file, args) => {
        if (args[0] === 'auth') {
          return {
            status: 0,
            stdout: JSON.stringify({
              loggedIn: true,
              email: 'creator@cutroom.ai',
            }),
            stderr: '',
          }
        }
        return { status: 0, stdout: '2.1.308', stderr: '' }
      },
      spawnProcess: spawnProcess as never,
    })

    const events: CliBridgeStreamEvent[] = []
    const controller = new AbortController()
    const outcome = await adapter.runTurn({
      sessionId: 'c1',
      workspaceDir,
      mcpLauncherPath: '/tmp/cutroom-mcp',
      skillsSourceDir: join(workspaceDir, 'none'),
      modelSlug: 'sonnet',
      reasoningEffort: 'high',
      prompt: '调整节奏',
      signal: controller.signal,
      onEvent: (e) => events.push(e),
      onPermissionRequest,
    })

    expect(outcome).toMatchObject({
      reply: '已完成剪辑微调',
      conversationId: 'claude-sess-1',
      modelSelection: {
        selected: 'sonnet',
        sent: 'sonnet',
        confirmed: 'backend-model',
        source: 'assistant.message.model',
      },
      aborted: false,
    })
    const statusAfter = await adapter.detectStatus({ mode: 'fast' })
    expect(statusAfter.quota).toMatchObject({
      mode: 'passive',
      windowLabel: '5 小时窗口',
      usedPercent: 84,
      resetsAt: 1_800_010_000_000,
      limited: false,
      localStats: {
        turnsToday: 1,
        imagesToday: 0,
        sessionTokens: 1540,
      },
    })
    expect(capturedArgs[0]).toContain('--strict-mcp-config')
    expect(capturedArgs[0]).toContain('--permission-prompts')
    expect(capturedArgs[0]).toContain('host')
    expect(capturedArgs[0]).toContain('--disallowedTools')
    expect(capturedArgs[0]).toContain('Bash,Edit,Write,NotebookEdit')
    expect(onPermissionRequest).toHaveBeenCalledTimes(1)
    expect(onPermissionRequest).toHaveBeenCalledWith(
      expect.objectContaining({ toolName: 'WebFetch' }),
    )
    expect(controlResponses).toHaveLength(2)
    expect(controlResponses[0]).toMatchObject({
      type: 'control_response',
      response: {
        request_id: 'req-cutroom',
        response: { behavior: 'allow' },
      },
    })
    expect(controlResponses[1]).toMatchObject({
      type: 'control_response',
      response: {
        request_id: 'req-other',
        response: { behavior: 'allow' },
      },
    })
    expect(events.some((e) => e.type === 'text_delta')).toBe(true)
    adapter.disposeAll()
  })

  it('verifies instance identity strictly, supports --resume across restart with fresh MCP, and classifies resume failures without silent retry on transient errors (A1)', async () => {
    const workspaceDir = makeTempDir()
    let authPayload: Record<string, unknown> = {
      loggedIn: true,
      authMethod: 'claude.ai',
      email: 'director@cutroom.ai',
      accountId: 'Claude-Acc-A',
      configDirectory: join(workspaceDir, '.claude-profile'),
    }
    const spawnedArgs: string[][] = []
    const receivedPrompts: string[] = []
    let mode: 'ok' | 'missing' | 'auth_error' | 'mismatch' = 'ok'

    const spawnProcess = vi.fn((_file: string, args: string[]) => {
      spawnedArgs.push(args)
      const resumeIdx = args.indexOf('--resume')
      const resumeId = resumeIdx >= 0 ? args[resumeIdx + 1] : null
      const child = createMockChild()
      let buf = ''
      child.stdin.on('data', (chunk: Buffer) => {
        buf += chunk.toString('utf8')
        let idx = buf.indexOf('\n')
        while (idx !== -1) {
          const line = buf.slice(0, idx).trim()
          buf = buf.slice(idx + 1)
          idx = buf.indexOf('\n')
          if (!line) continue
          const msg = JSON.parse(line) as Record<string, unknown>
          if (msg.type === 'user') {
            const content = (msg.message as { content?: string })?.content ?? ''
            receivedPrompts.push(content)
            if (resumeId && mode === 'missing') {
              child.stderr.write(
                `No conversation found with session ID: ${resumeId}\n`,
              )
              child.kill()
              return
            }
            if (resumeId && mode === 'auth_error') {
              child.stdout.write(
                `${JSON.stringify({
                  type: 'result',
                  is_error: true,
                  result: '401 Unauthorized: token expired',
                })}\n`,
              )
              return
            }
            const returnedSid =
              resumeId && mode === 'mismatch'
                ? 'unexpected-other-session'
                : (resumeId ?? `claude-new-${spawnedArgs.length}`)
            child.stdout.write(
              `${JSON.stringify({
                type: 'stream_event',
                session_id: returnedSid,
                event: {
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text: 'ok' },
                },
              })}\n`,
            )
            child.stdout.write(
              `${JSON.stringify({
                type: 'result',
                session_id: returnedSid,
                is_error: false,
                result: 'ok',
              })}\n`,
            )
          }
        }
      })
      return child as never
    })

    const adapter = new ClaudeCodeAdapter({
      resolveExecutable: () => '/usr/local/bin/claude',
      runCommand: async (_file, args) => {
        if (args[0] === 'auth') {
          return {
            status: 0,
            stdout: JSON.stringify(authPayload),
            stderr: '',
          }
        }
        return { status: 0, stdout: '2.1.308', stderr: '' }
      },
      spawnProcess: spawnProcess as never,
    })

    const savedByInstance = new Map<string, string>()
    const run = (prompt: string, fallbackPrompt?: string) => {
      const events: CliBridgeStreamEvent[] = []
      return adapter
        .runTurn({
          sessionId: 'chat-claude-a1',
          workspaceDir,
          mcpLauncherPath: `/tmp/cutroom-mcp-${spawnedArgs.length + 1}`,
          skillsSourceDir: join(workspaceDir, 'none'),
          modelSlug: 'sonnet',
          reasoningEffort: null,
          prompt,
          fallbackPrompt,
          resolveNativeSessionForInstance: (key) =>
            key ? (savedByInstance.get(key) ?? null) : null,
          signal: new AbortController().signal,
          onEvent: (e) => events.push(e),
        })
        .then((outcome) => ({ outcome, events }))
    }

    // 1. Cold start with verified account -> new_session + accepted.
    const r1 = await run('首轮约束')
    expect(r1.outcome).toMatchObject({
      conversationId: 'claude-new-1',
      resumeOutcome: { outcome: 'new_session' },
      providerAcceptance: 'accepted',
      providerTurnStatus: 'completed',
    })
    expect(r1.outcome.verifiedInstanceKey).toBeTruthy()
    expect(r1.events.some((e) => e.type === 'turn_accepted')).toBe(true)
    savedByInstance.set(r1.outcome.verifiedInstanceKey!, 'claude-new-1')

    // 2. Restart / next turn with fresh MCP launcher -> passes --resume claude-new-1!
    adapter.disposeAll()
    const r2 = await run('续接回合')
    expect(spawnedArgs[1]).toContain('--resume')
    expect(spawnedArgs[1]).toContain('claude-new-1')
    expect(r2.outcome).toMatchObject({
      conversationId: 'claude-new-1',
      resumeOutcome: { outcome: 'native_resumed' },
      providerAcceptance: 'accepted',
      providerTurnStatus: 'completed',
    })

    // 3. Case-sensitive accountId change (`Claude-Acc-a`) or unverified `oauth_token` alone -> NEVER passes --resume!
    authPayload = {
      loggedIn: true,
      authMethod: 'oauth_token',
      configDirectory: join(workspaceDir, '.claude-profile'),
    }
    const rUnverified = await run('未核验账号')
    expect(spawnedArgs[2]).not.toContain('--resume')
    expect(rUnverified.outcome).toMatchObject({
      verifiedInstanceKey: null,
      resumeOutcome: { outcome: 'new_session', reason: 'instance_unverified' },
    })

    // Restore verified account and test transient auth error during --resume -> NO silent retry!
    authPayload = {
      loggedIn: true,
      authMethod: 'claude.ai',
      email: 'director@cutroom.ai',
      accountId: 'Claude-Acc-A',
      configDirectory: join(workspaceDir, '.claude-profile'),
    }
    mode = 'auth_error'
    const spawnsBeforeAuthErr = spawnedArgs.length
    const rAuthErr = await run('鉴权失效', '带交接回退提示')
    expect(spawnedArgs.length).toBe(spawnsBeforeAuthErr + 1)
    expect(rAuthErr.outcome).toMatchObject({
      conversationId: 'claude-new-1',
      resumeOutcome: { outcome: 'uncertain', reason: 'unauthenticated' },
      providerAcceptance: 'rejected',
    })

    // 4. Definitive missing session -> retries ONCE without --resume using fallbackPrompt!
    mode = 'missing'
    const spawnsBeforeMissing = spawnedArgs.length
    const rMissing = await run('原提示', '缺失后交接提示')
    expect(spawnedArgs.length).toBe(spawnsBeforeMissing + 2)
    expect(spawnedArgs[spawnsBeforeMissing]).toContain('--resume')
    expect(spawnedArgs[spawnsBeforeMissing + 1]).not.toContain('--resume')
    expect(receivedPrompts.at(-1)).toBe('缺失后交接提示')
    expect(rMissing.outcome).toMatchObject({
      resumeOutcome: { outcome: 'handoff_fallback', reason: 'native_missing' },
      providerAcceptance: 'accepted',
      providerTurnStatus: 'completed',
    })

    // 5. Mismatched session_id returned on --resume -> never labeled native_resumed.
    mode = 'mismatch'
    const rMismatch = await run('不匹配测试')
    expect(rMismatch.outcome).toMatchObject({
      conversationId: 'claude-new-1',
      resumeOutcome: { outcome: 'uncertain', reason: 'ambiguous_delivery' },
      providerAcceptance: 'uncertain',
    })
    adapter.disposeAll()
  })
})
