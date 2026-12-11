import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AntigravityCliAdapter,
  parseAntigravityCreditsOutput,
  parseAntigravityUsageOutput,
} from './antigravity-adapter'
import type { CliBridgeStreamEvent } from './types'

const tempDirs: string[] = []
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-agy-acp-'))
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

describe('AntigravityCliAdapter ACP runtime', () => {
  it('spawns `agy acp --stdio --sandbox --process-per-session`, auto-approves cutroom MCP, and routes other permissions', async () => {
    const workspaceDir = makeTempDir()
    const skillsDir = join(workspaceDir, 'skills-src')
    const spawnedArgs: string[][] = []
    const methods: string[] = []
    let rejectSet = false
    const permissionDecisions: Array<{
      id: number | string
      optionId: string
    }> = []
    const onPermissionRequest = vi.fn(async () => 'allow' as const)

    const spawnProcess = vi.fn((_file: string, args: string[]) => {
      spawnedArgs.push(args)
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
          methods.push(String(msg.method))
          if (msg.method === 'initialize') {
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: {
                  protocolVersion: 1,
                  agentInfo: { version: '1.5.20' },
                },
              })}\n`,
            )
          } else if (msg.method === 'session/new') {
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: {
                  sessionId: 'acp-sess-1',
                  configOptions: [
                    {
                      id: 'selected-model',
                      category: 'model',
                      type: 'select',
                      currentValue: 'other',
                      options: [
                        {
                          group: 'g',
                          options: [
                            { value: 'gemini-3.1-pro', name: 'Gemini' },
                          ],
                        },
                      ],
                    },
                  ],
                },
              })}\n`,
            )
          } else if (msg.method === 'session/set_config_option') {
            expect(msg.params).toMatchObject({
              configId: 'selected-model',
              value: 'gemini-3.1-pro',
            })
            child.stdout.write(
              JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                ...(rejectSet
                  ? {
                      error: { code: -1, message: 'model no longer available' },
                    }
                  : {
                      result: {
                        configOptions: [
                          {
                            id: 'selected-model',
                            category: 'model',
                            type: 'select',
                            currentValue: 'gemini-3.1-pro',
                            options: [],
                          },
                        ],
                      },
                    }),
              }) + '\n',
            )
          } else if (msg.method === 'session/set_model') {
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: {},
              })}\n`,
            )
          } else if (msg.method === 'session/prompt') {
            // 1. Cutroom MCP tool permission request -> must auto-approve without onPermissionRequest.
            setImmediate(() => {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: 'perm-mcp',
                  method: 'session/request_permission',
                  params: {
                    toolCall: {
                      title: 'mcp__cutroom__video_project_read',
                      kind: 'mcp',
                    },
                    options: [
                      { kind: 'allow_once', optionId: 'opt-allow-mcp' },
                      { kind: 'reject_once', optionId: 'opt-reject-mcp' },
                    ],
                  },
                })}\n`,
              )
            })
            // 2. Non-Cutroom command permission request -> must forward to onPermissionRequest.
            setTimeout(() => {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: 'perm-cmd',
                  method: 'session/request_permission',
                  params: {
                    toolCall: { title: 'run_command', kind: 'execute' },
                    options: [
                      { kind: 'allow_once', optionId: 'opt-allow-cmd' },
                      { kind: 'reject_once', optionId: 'opt-reject-cmd' },
                    ],
                  },
                })}\n`,
              )
            }, 15)
            setTimeout(() => {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  method: 'session/update',
                  params: {
                    update: {
                      sessionUpdate: 'agent_message_chunk',
                      content: { type: 'text', text: '已读取工程' },
                    },
                  },
                })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { stopReason: 'end_turn' },
                })}\n`,
              )
            }, 40)
          } else if (
            (msg.id === 'perm-mcp' || msg.id === 'perm-cmd') &&
            msg.result &&
            typeof msg.result === 'object'
          ) {
            const outcome = (msg.result as { outcome?: { optionId?: string } })
              .outcome
            permissionDecisions.push({
              id: msg.id,
              optionId: outcome?.optionId ?? '',
            })
          }
        }
      })
      return child as never
    })

    const adapter = new AntigravityCliAdapter({
      resolveExecutable: () => '/opt/homebrew/bin/agy',
      runCommand: async (_f, a) => {
        if (a[0] === 'models') {
          return {
            status: 0,
            stdout: 'gemini-3.1-pro  Gemini 3.1 Pro\n',
            stderr: '',
          }
        }
        return {
          status: 0,
          stdout: 'Agent Client Protocol server',
          stderr: '',
        }
      },
      spawnProcess: spawnProcess as never,
    })

    const events: CliBridgeStreamEvent[] = []
    const controller = new AbortController()
    const input = {
      sessionId: 'sess-1',
      workspaceDir,
      mcpLauncherPath: '/tmp/cutroom-mcp',
      skillsSourceDir: skillsDir,
      modelSlug: 'gemini-3.1-pro',
      reasoningEffort: null,
      prompt: '读取项目信息',
      signal: controller.signal,
      onEvent: (e: CliBridgeStreamEvent) => events.push(e),
      onPermissionRequest,
    }
    const outcome = await adapter.runTurn(input)

    expect(outcome).toMatchObject({
      modelSelection: {
        selected: 'gemini-3.1-pro',
        sent: 'gemini-3.1-pro',
        confirmed: 'gemini-3.1-pro',
        source: 'session/set_config_option',
      },
      reply: '已读取工程',
      conversationId: 'acp-sess-1',
      aborted: false,
    })
    expect(spawnedArgs[0]).toEqual([
      'acp',
      '--stdio',
      '--sandbox',
      '--process-per-session',
      '--disable_telemetry',
    ])
    expect(spawnedArgs[0]).not.toContain('--dangerously-skip-permissions')
    expect(onPermissionRequest).toHaveBeenCalledTimes(1)
    expect(onPermissionRequest).toHaveBeenCalledWith(
      expect.objectContaining({ toolName: 'run_command' }),
    )
    expect(permissionDecisions).toEqual([
      { id: 'perm-mcp', optionId: 'opt-allow-mcp' },
      { id: 'perm-cmd', optionId: 'opt-allow-cmd' },
    ])
    expect(
      events.some((e) => e.type === 'text_delta' && e.text === '已读取工程'),
    ).toBe(true)
    const mcpCfg = JSON.parse(
      readFileSync(join(workspaceDir, '.agents', 'mcp_config.json'), 'utf8'),
    )
    expect(mcpCfg.mcpServers.cutroom.command).toBe('/tmp/cutroom-mcp')

    await adapter.detectStatus({ mode: 'full' })
    adapter.recordImageOutcome(false, true)
    const statusLimited = await adapter.detectStatus({ mode: 'fast' })
    expect(statusLimited.quota).toMatchObject({
      mode: 'managed',
      usedPercent: null,
      limited: true,
      localStats: { turnsToday: 1, imagesToday: 0 },
    })

    rejectSet = true
    await expect(
      adapter.runTurn({ ...input, sessionId: 'retry' }),
    ).resolves.toMatchObject({
      error: expect.stringContaining('model no longer available'),
    })
    expect(methods.filter((m) => m === 'session/prompt')).toHaveLength(1)
    await expect(
      adapter.runTurn({ ...input, sessionId: 'stale', modelSlug: 'removed' }),
    ).resolves.toMatchObject({ error: expect.stringContaining('removed') })
    expect(methods.filter((m) => m === 'session/prompt')).toHaveLength(1)
    adapter.disposeAll()
  })

  it('parses official `agy -p "/usage"` & `"/credits"` JSON into dual-pool exact quota with TTL cache', async () => {
    const usageJson = JSON.stringify({
      conversation_id: '',
      status: 'SUCCESS',
      num_turns: 0,
      usage: { input_tokens: 0, output_tokens: 0, total_tokens: 0 },
      command: {
        name: 'usage',
        data: {
          groups: [
            {
              name: 'Gemini Models',
              buckets: [
                {
                  id: 'gemini-weekly',
                  window: 'weekly',
                  remaining_fraction: 0.72925,
                  reset_time: '2026-12-09T00:33:46Z',
                },
                {
                  id: 'gemini-5h',
                  window: '5h',
                  remaining_fraction: 0.91103,
                  reset_time: '2026-12-02T10:33:46Z',
                },
              ],
            },
            {
              name: 'Claude and GPT models',
              buckets: [
                {
                  id: '3p-weekly',
                  window: 'weekly',
                  remaining_fraction: 0.69694,
                  reset_time: '2026-12-03T12:09:26Z',
                },
                {
                  id: '3p-5h',
                  window: '5h',
                  remaining_fraction: 1,
                  reset_time: '1970-01-01T00:00:00Z',
                },
              ],
            },
          ],
        },
      },
    })
    const creditsJson = JSON.stringify({
      conversation_id: '',
      status: 'SUCCESS',
      num_turns: 0,
      command: {
        name: 'credits',
        data: {
          remaining_credits: 42,
          upgrade_uri: 'https://antigravity.google/g1-upgrade',
        },
      },
    })

    const parsedUsage = parseAntigravityUsageOutput(usageJson)
    expect(parsedUsage?.pools).toEqual([
      {
        id: 'gemini',
        label: 'Gemini 模型池',
        shortLabel: 'Gemini',
        weeklyUsedPercent: 27,
        weeklyResetsAt: Date.parse('2026-12-09T00:33:46Z'),
        fiveHourUsedPercent: 9,
        fiveHourResetsAt: Date.parse('2026-12-02T10:33:46Z'),
        limited: false,
      },
      {
        id: 'third_party',
        label: 'Claude & GPT 模型池',
        shortLabel: 'Claude/GPT',
        weeklyUsedPercent: 30,
        weeklyResetsAt: Date.parse('2026-12-03T12:09:26Z'),
        fiveHourUsedPercent: 0,
        fiveHourResetsAt: null,
        limited: false,
      },
    ])
    expect(parseAntigravityCreditsOutput(creditsJson)).toEqual({
      remainingCredits: 42,
      upgradeUri: 'https://antigravity.google/g1-upgrade',
    })

    let usageCalls = 0
    const adapter = new AntigravityCliAdapter({
      resolveExecutable: () => '/opt/homebrew/bin/agy',
      runCommand: async (_file, args) => {
        if (args[0] === 'acp') {
          return {
            status: 0,
            stdout: 'Agent Client Protocol server',
            stderr: '',
          }
        }
        if (args[0] === '--version') {
          return { status: 0, stdout: '1.5.21\n', stderr: '' }
        }
        if (args[0] === 'models') {
          return {
            status: 0,
            stdout: 'gemini-3.1-pro  Gemini 3.1 Pro\n',
            stderr: '',
          }
        }
        if (args[0] === '-p' && args[1] === '/usage') {
          usageCalls += 1
          return { status: 0, stdout: usageJson, stderr: '' }
        }
        if (args[0] === '-p' && args[1] === '/credits') {
          return { status: 0, stdout: creditsJson, stderr: '' }
        }
        return { status: 1, stdout: '', stderr: '' }
      },
    })

    const first = await adapter.detectStatus({ mode: 'full' })
    expect(first.version).toBe('1.5.21')
    expect(first.quota).toMatchObject({
      mode: 'exact',
      planLabel: 'Google AI',
      windowLabel: '7 天窗口',
      usedPercent: 27,
      resetsAt: Date.parse('2026-12-09T00:33:46Z'),
      limited: false,
      creditsBalance: '42',
      sourceTag: 'agy /usage 官方 CLI',
      usageUrl: 'https://antigravity.google/g1-upgrade',
    })
    expect(first.quota?.pools).toHaveLength(2)
    expect(usageCalls).toBe(1)

    // Second full probe within TTL reuses cached pools without spawning `/usage` again
    const second = await adapter.detectStatus({ mode: 'full' })
    expect(second.quota?.pools).toHaveLength(2)
    expect(usageCalls).toBe(1)

    // Fast probe returns cached pools immediately without spawning `/usage`
    const fast = await adapter.detectStatus({ mode: 'fast' })
    expect(fast.quota?.mode).toBe('exact')
    expect(usageCalls).toBe(1)
  })
})

describe('ACP session model readback', () => {
  it('uses the actual legacy model IDs and keeps an empty acknowledgement distinct from model readback', async () => {
    const { acpModelState, selectAcpModel } =
      await import('./antigravity-models')
    const { cliModelSelection } = await import('./types')
    const setup = acpModelState({
      models: {
        currentModelId: 'family-high',
        availableModels: [
          { modelId: 'family-high', name: 'Family' },
          { modelId: 'family-low', name: 'Family' },
        ],
      },
    })
    const selection = cliModelSelection('family-high')
    const request = vi.fn(async () => ({}))
    await selectAcpModel(setup, selection, 'low', request)
    expect(request).toHaveBeenCalledWith('session/set_model', {
      modelId: 'family-low',
    })
    expect(selection).toMatchObject({ sent: 'family-low', confirmed: null })
    const changed = cliModelSelection('family-high')
    await expect(
      selectAcpModel(setup, changed, 'low', async () => ({
        models: { currentModelId: 'family-high' },
      })),
    ).rejects.toThrow('family-high')
    const rejected = cliModelSelection('family-low')
    await expect(
      selectAcpModel(setup, rejected, null, async () => {
        throw new Error('rejected')
      }),
    ).rejects.toThrow('rejected')
  })

  it('enforces verified ACP identity, ignores history replay during session/load, and strictly classifies loadSession failures (A1)', async () => {
    const workspaceDir = makeTempDir()
    const skillsDir = join(workspaceDir, 'skills')
    let loadSupported = true
    let exposeAccount: Record<string, unknown> | null = {
      accountId: 'Agy-User-A',
      email: 'director@cutroom.ai',
    }
    let loadBehavior: 'ok' | 'missing' | 'rate_limit' | 'mismatch' = 'ok'
    let newSeq = 0
    const seenMethods: string[][] = []
    const receivedPromptTexts: string[] = []

    const spawnProcess = vi.fn(() => {
      const child = createMockChild()
      const methods: string[] = []
      seenMethods.push(methods)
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
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: {
                  protocolVersion: 1,
                  agentInfo: { version: '1.5.27' },
                  agentCapabilities: {
                    loadSession: loadSupported,
                    promptCapabilities: { image: true },
                  },
                  ...(exposeAccount
                    ? { _meta: { account: exposeAccount } }
                    : {}),
                },
              })}\n`,
            )
          } else if (msg.method === 'session/new') {
            newSeq += 1
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: { sessionId: `acp-native-${newSeq}` },
              })}\n`,
            )
          } else if (msg.method === 'session/load') {
            const params = msg.params as { sessionId: string }
            if (loadBehavior === 'missing') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  error: {
                    code: -32002,
                    message: `Session not found: ${params.sessionId}`,
                  },
                })}\n`,
              )
            } else if (loadBehavior === 'rate_limit') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  error: {
                    code: -32000,
                    message: '429 resource.exhausted: temporary quota burst',
                  },
                })}\n`,
              )
            } else if (loadBehavior === 'mismatch') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { sessionId: 'acp-other-wrong-id' },
                })}\n`,
              )
            } else {
              // Replay historical chunk BEFORE resolving session/load (must NOT appear in new turn reply!).
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  method: 'session/update',
                  params: {
                    update: {
                      sessionUpdate: 'agent_message_chunk',
                      content: { type: 'text', text: '[replayed history]' },
                    },
                  },
                })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { sessionId: params.sessionId },
                })}\n`,
              )
            }
          } else if (msg.method === 'session/prompt') {
            const params = msg.params as {
              prompt: Array<{ type: string; text?: string }>
            }
            receivedPromptTexts.push(params.prompt[0]?.text ?? '')
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                method: 'session/update',
                params: {
                  update: {
                    sessionUpdate: 'agent_message_chunk',
                    content: { type: 'text', text: '本轮新回复' },
                  },
                },
              })}\n`,
            )
            child.stdout.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: msg.id,
                result: { stopReason: 'end_turn' },
              })}\n`,
            )
          }
        }
      })
      return child as never
    })

    const adapter = new AntigravityCliAdapter({
      resolveExecutable: () => '/usr/local/bin/agy',
      runCommand: async () => ({
        status: 0,
        stdout: 'Agent Client Protocol server',
        stderr: '',
      }),
      spawnProcess: spawnProcess as never,
    })

    const savedByInstance = new Map<string, string>()
    let turnIdx = 0
    const run = (prompt: string, fallbackPrompt?: string) => {
      turnIdx += 1
      const events: CliBridgeStreamEvent[] = []
      return adapter
        .runTurn({
          sessionId: 'chat-agy-a1',
          workspaceDir,
          mcpLauncherPath: `/tmp/cutroom-mcp-${turnIdx}`,
          skillsSourceDir: skillsDir,
          modelSlug: '',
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

    // 1. Cold start with verified ACP account -> session/new + accepted.
    const r1 = await run('首轮')
    expect(r1.outcome).toMatchObject({
      conversationId: 'acp-native-1',
      resumeOutcome: { outcome: 'new_session' },
      providerAcceptance: 'accepted',
      providerTurnStatus: 'completed',
    })
    expect(r1.outcome.verifiedInstanceKey).toBeTruthy()
    savedByInstance.set(r1.outcome.verifiedInstanceKey!, 'acp-native-1')

    // 2. Restart / fresh MCP launcher -> session/load ignores replayed history, confirms native_resumed.
    adapter.disposeAll()
    const r2 = await run('第二轮')
    expect(seenMethods.at(-1)).toContain('session/load')
    expect(seenMethods.at(-1)).not.toContain('session/new')
    expect(r2.outcome).toMatchObject({
      conversationId: 'acp-native-1',
      reply: '本轮新回复',
      resumeOutcome: { outcome: 'native_resumed' },
      providerAcceptance: 'accepted',
      providerTurnStatus: 'completed',
    })
    expect(r2.outcome.reply).not.toContain('[replayed history]')

    // 3. Unverified ACP instance (no account in initialize) -> never calls session/load.
    exposeAccount = null
    const rUnverified = await run('无身份')
    expect(seenMethods.at(-1)).not.toContain('session/load')
    expect(rUnverified.outcome).toMatchObject({
      verifiedInstanceKey: null,
      resumeOutcome: { outcome: 'new_session', reason: 'instance_unverified' },
    })

    // Restore account & test transient 429 on session/load -> uncertain, ZERO session/new!
    exposeAccount = { accountId: 'Agy-User-A', email: 'director@cutroom.ai' }
    loadBehavior = 'rate_limit'
    const rTransient = await run('限流', '回退交接')
    expect(seenMethods.at(-1)).toContain('session/load')
    expect(seenMethods.at(-1)).not.toContain('session/new')
    expect(rTransient.outcome).toMatchObject({
      resumeOutcome: { outcome: 'uncertain', reason: 'disconnected' },
      providerAcceptance: 'rejected',
    })

    // 4. Definitive -32002 Session not found -> falls back to session/new with fallbackPrompt!
    loadBehavior = 'missing'
    const rMissing = await run('原提示', 'ACP缺失回退交接')
    expect(seenMethods.at(-1)).toContain('session/load')
    expect(seenMethods.at(-1)).toContain('session/new')
    expect(receivedPromptTexts.at(-1)).toBe('ACP缺失回退交接')
    expect(rMissing.outcome).toMatchObject({
      resumeOutcome: { outcome: 'handoff_fallback', reason: 'native_missing' },
      providerAcceptance: 'accepted',
    })

    // 5. loadSession: false -> skips session/load and uses fallbackPrompt directly!
    loadSupported = false
    loadBehavior = 'ok'
    const rUnsupported = await run('不支持恢复', '不支持loadSession交接')
    expect(seenMethods.at(-1)).not.toContain('session/load')
    expect(seenMethods.at(-1)).toContain('session/new')
    expect(receivedPromptTexts.at(-1)).toBe('不支持loadSession交接')
    expect(rUnsupported.outcome).toMatchObject({
      resumeOutcome: {
        outcome: 'handoff_fallback',
        reason: 'native_unsupported',
      },
      providerAcceptance: 'accepted',
    })

    // 6. Mismatched sessionId on session/load -> uncertain, ZERO session/prompt!
    loadSupported = true
    loadBehavior = 'mismatch'
    const rMismatch = await run('ID不匹配')
    expect(seenMethods.at(-1)).not.toContain('session/prompt')
    expect(rMismatch.outcome).toMatchObject({
      resumeOutcome: { outcome: 'uncertain', reason: 'ambiguous_delivery' },
      providerAcceptance: 'rejected',
    })
    adapter.disposeAll()
  })
})
