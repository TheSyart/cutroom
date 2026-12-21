import { EventEmitter } from 'node:events'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { HarnessHost } from '../harness/host/host'
import { AntigravityCliAdapter } from './antigravity-adapter'
import { projectAttachmentDeliveries } from './attachment-delivery'
import { ClaudeCodeAdapter } from './claude-code-adapter'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { CodexAppServerHost } from './codex-app-server-host'
import { CodexCliAdapter } from './codex-cli-adapter'

// Minimal valid 1x1 PNG bytes.
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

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

describe('A3 structured CLI attachment delivery', () => {
  it('delivers persisted images to Codex, Claude Code, and Antigravity, handles unsupported/missing states, and survives host restart', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-a3-attach-'))
    const stateRoot = join(root, 'home')
    mkdirSync(stateRoot, { recursive: true })

    const host = await HarnessHost.create({
      root,
      eventSink: () => {},
      stateRoot,
      stateRootSource: 'explicit',
      emperorHomePrepared: false,
    })
    const entry = host.kept.sessionStore.create('A3 Attachment Test', {
      mode: 'chat',
    })
    const savedImage = host.attachments.save({
      name: 'ref-code.png',
      mime: 'image/png',
      raw: TINY_PNG,
    })
    const savedDoc = host.attachments.save({
      name: 'notes.txt',
      mime: 'text/plain',
      raw: Buffer.from('短码说明：只改样式', 'utf8'),
    })

    // Captured wire payloads per CLI
    const codexTurnInputs: Array<Array<Record<string, unknown>>> = []
    const claudeUserMessages: Array<unknown> = []
    const agyPrompts: Array<Array<Record<string, unknown>>> = []
    let agyImageCapability = true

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
                `${JSON.stringify({ id: msg.id, result: { account: { type: 'chatgpt', accountId: 'A3-Codex', email: 'a3@cutroom.ai' } } })}\n`,
              )
            } else if (msg.method === 'thread/start') {
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { thread: { id: 'codex-a3-thread' } } })}\n`,
              )
            } else if (msg.method === 'turn/start') {
              const params = msg.params as {
                input: Array<Record<string, unknown>>
              }
              codexTurnInputs.push(params.input)
              child.stdout.write(
                `${JSON.stringify({ id: msg.id, result: { turn: { id: 'codex-a3-turn' } } })}\n`,
              )
              child.stdout.write(
                `${JSON.stringify({
                  method: 'turn/completed',
                  params: {
                    threadId: 'codex-a3-thread',
                    turn: {
                      id: 'codex-a3-turn',
                      status: 'completed',
                      items: [{ type: 'agentMessage', text: 'Codex 已收到图' }],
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
                accountId: 'A3-Claude',
                email: 'a3@cutroom.ai',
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
              claudeUserMessages.push(
                (msg.message as { content?: unknown })?.content,
              )
              child.stdout.write(
                `${JSON.stringify({
                  type: 'result',
                  session_id: 'claude-a3-sess',
                  is_error: false,
                  result: 'Claude 已收到图',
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
                    agentCapabilities: {
                      loadSession: true,
                      promptCapabilities: { image: agyImageCapability },
                    },
                    _meta: { account: { accountId: 'A3-Agy' } },
                  },
                })}\n`,
              )
            } else if (msg.method === 'session/new') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { sessionId: 'agy-a3-sess' },
                })}\n`,
              )
            } else if (msg.method === 'session/load') {
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: { sessionId: 'agy-a3-sess' },
                })}\n`,
              )
            } else if (msg.method === 'session/prompt') {
              const params = msg.params as {
                prompt: Array<Record<string, unknown>>
              }
              agyPrompts.push(params.prompt)
              child.stdout.write(
                `${JSON.stringify({
                  jsonrpc: '2.0',
                  method: 'session/update',
                  params: {
                    update: {
                      sessionUpdate: 'agent_message_chunk',
                      content: { type: 'text', text: 'Agy 已处理' },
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

    try {
      // 1. Codex receives `localImage` path + extracted document text.
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '请报出图中短码',
          attachmentIds: [savedImage.id, savedDoc.id],
        },
        {
          provider: 'codex_cli',
          modelId: 'gpt-5.4',
          cliBridge: { cli: 'codex_cli', slug: 'gpt-5.4' },
        } as never,
      )
      expect(codexTurnInputs).toHaveLength(1)
      expect(
        codexTurnInputs[0]!.some(
          (item) => item.type === 'localImage' && typeof item.path === 'string',
        ),
      ).toBe(true)
      expect(
        String((codexTurnInputs[0]![0] as { text?: string }).text),
      ).toContain('短码说明：只改样式')

      // 2. Claude Code receives structured base64 image block in `stream-json`.
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '请报出图中短码',
          attachmentIds: [savedImage.id],
        },
        {
          provider: 'claude_code',
          modelId: 'sonnet',
          cliBridge: { cli: 'claude_code', slug: 'sonnet' },
        } as never,
      )
      expect(Array.isArray(claudeUserMessages[0])).toBe(true)
      const claudeBlocks = claudeUserMessages[0] as Array<
        Record<string, unknown>
      >
      expect(claudeBlocks).toContainEqual({
        type: 'image',
        source: {
          type: 'base64',
          media_type: 'image/png',
          data: TINY_PNG.toString('base64'),
        },
      })

      // 3. Antigravity ACP receives ACP `image` block when promptCapabilities.image=true.
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '请报出图中短码',
          attachmentIds: [savedImage.id],
        },
        {
          provider: 'antigravity_cli',
          modelId: 'gemini',
          cliBridge: { cli: 'antigravity_cli', slug: '' },
        } as never,
      )
      expect(agyPrompts[0]).toContainEqual({
        type: 'image',
        mimeType: 'image/png',
        data: TINY_PNG.toString('base64'),
      })

      // 4. Antigravity ACP with promptCapabilities.image=false -> unsupported receipt + prompt notice.
      agyImageCapability = false
      agyAdapter.disposeAll()
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '按参考图修改',
          attachmentIds: [savedImage.id],
        },
        {
          provider: 'antigravity_cli',
          modelId: 'gemini',
          cliBridge: { cli: 'antigravity_cli', slug: '' },
        } as never,
      )
      expect(agyPrompts[1]!.some((b) => b.type === 'image')).toBe(false)
      expect(String((agyPrompts[1]![0] as { text?: string }).text)).toContain(
        '[Attachment status]',
      )

      // 5. Missing attachment ID -> missing receipt + prompt notice.
      await coordinator.submitTurn(
        {
          sessionId: entry.id,
          content: '读缺失附件',
          attachmentIds: ['att-does-not-exist'],
        },
        {
          provider: 'claude_code',
          modelId: 'sonnet',
          cliBridge: { cli: 'claude_code', slug: 'sonnet' },
        } as never,
      )
      expect(String(claudeUserMessages[1])).toContain('[Attachment status]')

      const session = host.openSessionForBridge(entry.id).session
      const receipts = projectAttachmentDeliveries(session)
      expect(receipts).toHaveLength(5)
      expect(receipts[0]!.items).toEqual([
        expect.objectContaining({
          attachmentId: savedImage.id,
          status: 'sent',
          deliveryMethod: 'local_image_path',
        }),
        expect.objectContaining({
          attachmentId: savedDoc.id,
          status: 'extracted_text',
          deliveryMethod: 'extracted_text',
        }),
      ])
      expect(receipts[1]!.items[0]).toMatchObject({
        attachmentId: savedImage.id,
        status: 'sent',
        deliveryMethod: 'stream_json_image_block',
      })
      expect(receipts[2]!.items[0]).toMatchObject({
        attachmentId: savedImage.id,
        status: 'sent',
        deliveryMethod: 'acp_image_block',
      })
      expect(receipts[3]!.items[0]).toMatchObject({
        attachmentId: savedImage.id,
        status: 'unsupported',
        reason: 'acp_image_capability_unsupported',
      })
      expect(receipts[4]!.items[0]).toMatchObject({
        attachmentId: 'att-does-not-exist',
        status: 'missing',
        reason: 'attachment_not_found',
      })
    } finally {
      await coordinator.close()
      await host.close()
    }

    // 6. Restart HarnessHost on the same stateRoot -> persistent attachment handle STILL resolves!
    const restartedHost = await HarnessHost.create({
      root,
      eventSink: () => {},
      stateRoot,
      stateRootSource: 'explicit',
      emperorHomePrepared: false,
    })
    try {
      const resolvedAfterRestart = restartedHost.resolveBridgeAttachment(
        savedImage.id,
      )
      expect(resolvedAfterRestart.missingReason).toBeUndefined()
      expect(resolvedAfterRestart.kind).toBe('image')
      expect(resolvedAfterRestart.bytes?.equals(TINY_PNG)).toBe(true)
    } finally {
      await restartedHost.close()
      rmSync(root, { recursive: true, force: true })
    }
  }, 30_000)
})
