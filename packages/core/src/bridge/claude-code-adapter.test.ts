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
})
