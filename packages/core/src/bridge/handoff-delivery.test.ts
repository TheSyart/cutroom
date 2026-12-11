import { EventEmitter } from 'node:events'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { createAssistantMessage, createUserMessage } from '../llm/message'
import { HarnessHost } from '../harness/host/host'
import { AntigravityCliAdapter } from './antigravity-adapter'
import { ClaudeCodeAdapter } from './claude-code-adapter'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { CodexAppServerHost } from './codex-app-server-host'
import { CodexCliAdapter } from './codex-cli-adapter'
import { projectHandoffDeliveries } from './handoff-delivery'
import {
  isSlashCommandMessage,
  quoteSlashCommands,
  truncateHeadSafe,
  truncateTailSafe,
} from './text-utils'
import { recordToolOutcome } from './tool-outcomes'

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

describe('A4 Unicode-safe text utils & delivery-confirmed incremental handoff', () => {
  it('truncates UTF-16 surrogate pairs cleanly and quotes history slash commands without altering file paths', () => {
    const hasLoneSurrogate = (s: string): boolean => {
      for (let i = 0; i < s.length; i += 1) {
        const c = s.charCodeAt(i)
        if (c >= 0xd800 && c <= 0xdbff) {
          const next = i + 1 < s.length ? s.charCodeAt(i + 1) : 0
          if (next < 0xdc00 || next > 0xdfff) return true
          i += 1
        } else if (c >= 0xdc00 && c <= 0xdfff) {
          return true
        }
      }
      return false
    }
    // 🎬 is a surrogate pair (2 UTF-16 units). Cutting at unit 3 would split it without surrogate safety.
    const emojiText = '中文🎬🔥剪辑'
    const head = truncateHeadSafe(emojiText, 3, '…')
    // Must be well-formed UTF-16 (zero lone/unpaired surrogates).
    expect(hasLoneSurrogate(head)).toBe(false)
    expect(head).toBe('中文…')

    const tail = truncateTailSafe(emojiText, 5, '…')
    expect(hasLoneSurrogate(tail)).toBe(false)
    expect(tail).toBe('…🔥剪辑')

    // Slash commands in history are quoted with U+2060, while file paths stay untouched.
    const raw =
      '之前输入 /compact 和 /help，但路径 /Users/anhuike/timeline.json 不变'
    const quoted = quoteSlashCommands(raw)
    expect(quoted).toContain('/\u2060compact')
    expect(quoted).toContain('/\u2060help')
    expect(quoted).toContain('/Users/anhuike/timeline.json')
    expect(quoted).not.toContain('/\u2060Users')

    expect(isSlashCommandMessage('/compact')).toBe(true)
    expect(isSlashCommandMessage('/Users/anhuike/timeline.json')).toBe(false)
  })

  it('sends zero history on clean native resume, hands off only incremental delta across Codex -> Built-in -> Claude -> Antigravity -> Codex, and keeps cursor frozen on uncertain delivery', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-a4-handoff-'))
    const stateRoot = join(root, 'home')
    mkdirSync(stateRoot, { recursive: true })

    const host = await HarnessHost.create({
      root,
      eventSink: () => {},
      stateRoot,
      stateRootSource: 'explicit',
      emperorHomePrepared: false,
    })
    const entry = host.kept.sessionStore.create('A4 Cross-Agent Handoff', {
      mode: 'chat',
    })

    const codexPrompts: string[] = []
    const claudePrompts: string[] = []
    const agyPrompts: string[] = []
    let codexDisconnectBeforeAccept = false

    const codexHost = new CodexAppServerHost({
      resolveExecutable: () => '/opt/codex/codex',
      spawnProcess: (() => {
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
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { userAgent: 'codex/0.174.0' } })}\n`,
              )
            } else if (msg.method === 'account/read') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { account: { type: 'chatgpt', accountId: 'A4-Codex', email: 'a4@cutroom.ai' } } })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'codex-a4-thread' } } })}\n`,
              )
            } else if (msg.method === 'thread/resume') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'codex-a4-thread' } } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const params = msg.params as {
                input: Array<{ type: string; text?: string }>
              }
              codexPrompts.push(params.input[0]?.text ?? '')
              if (codexDisconnectBeforeAccept) {
                codexDisconnectBeforeAccept = false
                child.kill()
                return
              }
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { turn: { id: `codex-t-${codexPrompts.length}` } } })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({
                  method: 'turn/completed',
                  params: {
                    threadId: 'codex-a4-thread',
                    turn: {
                      id: `codex-t-${codexPrompts.length}`,
                      status: 'completed',
                      items: [
                        {
                          type: 'agentMessage',
                          text: `Codex 回复 #${codexPrompts.length}`,
                        },
                      ],
                    },
                  },
                })}\n`,
              )
            }
          }
        })
        return child
      }) as never,
    })

    const claudeAdapter = new ClaudeCodeAdapter({
      resolveExecutable: () => '/usr/local/bin/claude',
      runCommand: async (_file, args) =>
        args[0] === 'auth'
          ? {
              status: 0,
              stdout: JSON.stringify({
                loggedIn: true,
                accountId: 'A4-Claude',
                email: 'a4@cutroom.ai',
              }),
              stderr: '',
            }
          : { status: 0, stdout: '2.1.308', stderr: '' },
      spawnProcess: (() => {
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
              const content =
                (msg.message as { content?: string })?.content ?? ''
              claudePrompts.push(content)
              child.stdout.write(
                `${JSON.stringify({
                  type: 'result',
                  session_id: 'claude-a4-sess',
                  is_error: false,
                  result: 'Claude 已核对首条字幕约束',
                })}\n`,
              )
            }
          }
        })
        return child
      }) as never,
    })

    const agyAdapter = new AntigravityCliAdapter({
      resolveExecutable: () => '/usr/local/bin/agy',
      runCommand: async () => ({
        status: 0,
        stdout: 'Agent Client Protocol server',
        stderr: '',
      }),
      spawnProcess: (() => {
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
            if (msg.method === 'initialize') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: {
                    protocolVersion: 1,
                    agentInfo: { version: '1.5.27' },
                    agentCapabilities: { loadSession: true },
                    _meta: { account: { accountId: 'A4-Agy' } },
                  },
                })}\n`,
              )
            } else if (msg.method === 'session/new') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { sessionId: 'agy-a4-sess' },
                })}\n`,
              )
            } else if (msg.method === 'session/prompt') {
              const params = msg.params as {
                prompt: Array<{ type: string; text?: string }>
              }
              agyPrompts.push(params.prompt[0]?.text ?? '')
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  method: 'session/update',
                  params: {
                    update: {
                      sessionUpdate: 'agent_message_chunk',
                      content: {
                        type: 'text',
                        text: 'Antigravity 画面验收通过',
                      },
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
        return child
      }) as never,
    })

    const coordinator = new CliBridgeCoordinator({
      stateRoot: join(root, 'bridge'),
      homeDir: stateRoot,
      codexHost,
      host,
      adapters: {
        codex_cli: new CodexCliAdapter(codexHost),
        claude_code: claudeAdapter,
        antigravity_cli: agyAdapter,
      },
    })

    const codexEntry = {
      provider: 'codex_cli',
      modelId: 'gpt-5.4',
      cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
    } as never
    const claudeEntry = {
      provider: 'claude_code',
      modelId: 'sonnet',
      cliBridge: { cli: 'claude_code', slug: 'sonnet' },
    } as never
    const agyEntry = {
      provider: 'antigravity_cli',
      modelId: 'gemini',
      cliBridge: { cli: 'antigravity_cli', slug: '' },
    } as never

    try {
      // 1. Codex Turn 1 (cold start) with a slash command token in user input (must stay unquoted in current turn!).
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '首条字幕只放大 8 个字号单位，别跑 /compact',
        },
        codexEntry,
      )
      expect(codexPrompts[0]).toContain(
        '首条字幕只放大 8 个字号单位，别跑 /compact',
      )

      // 2. Codex Turn 2 (clean native_resumed, ZERO intervening events) -> ZERO history resent!
      await coordinator.submitTurn(
        { sessionId: entry.id, content: '继续确认' },
        codexEntry,
      )
      expect(codexPrompts[1]).toContain('继续确认')
      expect(codexPrompts[1]).not.toContain('首条字幕只放大 8 个字号单位')
      expect(codexPrompts[1]).not.toContain('Incremental Cutroom handoff')
      expect(codexPrompts[1]).not.toContain(
        'Cutroom conversation across providers',
      )

      // 3. Simulate a committed external/CLI tool outcome + Built-in Agent turn in between!
      const agent = host.openSessionForBridge(entry.id)
      const session = agent.session
      recordToolOutcome(session, {
        operationId: 'mcp-op-cue-style-1',
        projectId: 'proj-a4',
        origin: 'managed_cli_mcp',
        source: 'codex_cli',
        turnId: `${entry.id}:2`,
        toolName: 'video_edit_apply',
        argumentsHash: 'hash-cue-1',
        argumentsSummary: '{"subtitleId":"cue-1","fontSize":"+8"}',
        status: 'applied',
        mutated: true,
        revisionBefore: 18,
        revisionAfter: 19,
        targets: [{ kind: 'subtitle', id: 'cue-1' }],
      })

      // Verify built-in Agent's dynamic runtime context includes the committed external receipt!
      const assembled = host.prompt.assemble({ agent })
      const receiptCtx = assembled.contexts.find(
        (c) => c.name === 'external-project-receipts',
      )
      expect(receiptCtx?.text).toContain('mcp-op-cue-style-1')
      expect(receiptCtx?.text).toContain('r18->r19')
      expect(receiptCtx?.text).toContain('subtitle:cue-1')

      // Built-in Agent adds a conversation turn to the same SessionLog.
      session.append(
        'user/message',
        createUserMessage({
          content: [{ type: 'text', text: '内置 Agent 核对说明' }],
          source: { kind: 'user' },
        }),
        { surfaceOp: 'append' },
      )
      session.append(
        'assistant/message',
        {
          turn: 3,
          step: 1,
          message: createAssistantMessage({
            content: [{ type: 'text', text: '内置已确认 r19 仅改 cue-1' }],
            source: { provider: 'builtin', model: 'gemini' },
          }),
        },
        { surfaceOp: 'append' },
      )

      // 4. Switch to Claude (first time -> full bounded history with slash command quoted in history!).
      await coordinator.submitTurn(
        { sessionId: entry.id, content: '刚才修改了哪条字幕？' },
        claudeEntry,
      )
      expect(claudePrompts[0]).toContain('首条字幕只放大 8 个字号单位')
      expect(claudePrompts[0]).toContain('/\u2060compact')
      expect(claudePrompts[0]).toContain('mcp-op-cue-style-1')
      expect(claudePrompts[0]).toContain('内置已确认 r19 仅改 cue-1')

      // 5. Switch to Antigravity (first time -> receives Claude's reply too, with slash commands safely quoted!).
      await coordinator.submitTurn(
        { sessionId: entry.id, content: '请验收最新画面' },
        agyEntry,
      )
      expect(agyPrompts[0]).toContain('Claude 已核对首条字幕约束')
      expect(agyPrompts[0]).toContain('/\u2060compact')

      // 6. Switch BACK to Codex, but first inject disconnect BEFORE acceptance (`uncertain`) ->
      //    cursor MUST NOT advance!
      const cursorBeforeUncertain = [
        ...projectHandoffDeliveries(session).byBindingId.values(),
      ].find((c) => c.lastRecord?.driver === 'codex_cli')?.acceptedToSeq
      expect(cursorBeforeUncertain).toBeTypeOf('number')

      codexDisconnectBeforeAccept = true
      await coordinator.submitTurn(
        { sessionId: entry.id, content: '断线那轮' },
        codexEntry,
      )
      const codexDeliveriesAfterDisconnect = projectHandoffDeliveries(
        session,
      ).records.filter((r) => r.driver === 'codex_cli')
      expect(codexDeliveriesAfterDisconnect.at(-1)?.state).toBe('uncertain')
      const cursorAfterUncertain = [
        ...projectHandoffDeliveries(session).byBindingId.values(),
      ].find((c) => c.lastRecord?.driver === 'codex_cli')?.acceptedToSeq
      expect(cursorAfterUncertain).toBe(cursorBeforeUncertain)

      // 7. Retry Codex cleanly (`native_resumed`) -> receives ONLY the incremental delta since Codex's accepted cursor
      //    (Built-in + Claude + Antigravity), NOT Codex's own original Turn 1!
      await coordinator.submitTurn(
        { sessionId: entry.id, content: '回切 Codex 汇总' },
        codexEntry,
      )
      const finalCodexPrompt = codexPrompts.at(-1)!
      expect(finalCodexPrompt).toContain('Incremental Cutroom handoff since #')
      expect(finalCodexPrompt).toContain('内置已确认 r19 仅改 cue-1')
      expect(finalCodexPrompt).toContain('Claude 已核对首条字幕约束')
      expect(finalCodexPrompt).toContain('Antigravity 画面验收通过')
      // Codex's own Turn 1 was BEFORE Codex's accepted cursor, so it is NOT re-sent!
      expect(finalCodexPrompt).not.toContain('首条字幕只放大 8 个字号单位')
    } finally {
      await coordinator.close()
      await host.close()
      rmSync(root, { recursive: true, force: true })
    }
  }, 30_000)
})
