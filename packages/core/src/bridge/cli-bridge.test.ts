import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  decodeAcpSessionUpdate,
  parseAntigravityModelsOutput,
} from './antigravity-adapter'
import { CUTROOM_MCP_ALLOWED_TOOLS, CutroomMcpHost } from './cutroom-mcp-host'
import {
  inspectExternalCliMcp,
  setExternalCliMcpRegistration,
} from './external-cli-integrations'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { compatibilityEntryForTest } from '../config/model-config'
import type { CliBridgeAdapter } from './types'

const tempDirs: string[] = []
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-cli-bridge-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length)
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('Official CLI bridge adapters & MCP host', () => {
  it('parses Antigravity `agy models` output and ACP session/update notifications', () => {
    const models = parseAntigravityModelsOutput(
      'gemini-3.1-pro    Gemini 3.1 Pro\ngemini-3.5-flash\tGemini 3.5 Flash\n',
    )
    expect(models.map((m) => m.slug)).toEqual([
      'gemini-3.1-pro',
      'gemini-3.5-flash',
    ])

    expect(
      decodeAcpSessionUpdate({
        update: {
          sessionUpdate: 'agent_message_chunk',
          content: { type: 'text', text: '已清理口误' },
        },
      }),
    ).toEqual([{ type: 'text_delta', text: '已清理口误' }])

    expect(
      decodeAcpSessionUpdate({
        update: {
          sessionUpdate: 'agent_thought_chunk',
          content: { type: 'text', text: '先检查停顿位置' },
        },
      }),
    ).toEqual([{ type: 'thinking_delta', text: '先检查停顿位置' }])

    expect(
      decodeAcpSessionUpdate({
        update: {
          sessionUpdate: 'tool_call',
          toolCallId: 'tc-1',
          title: 'mcp__cutroom__video_speech_audit',
          rawInput: { clipId: 'c1' },
        },
      }),
    ).toMatchObject([
      {
        type: 'tool_start',
        callId: 'tc-1',
        name: 'mcp__cutroom__video_speech_audit',
      },
    ])

    expect(
      decodeAcpSessionUpdate({
        update: {
          sessionUpdate: 'tool_call_update',
          toolCallId: 'tc-1',
          title: 'mcp__cutroom__video_speech_audit',
          status: 'completed',
        },
      }),
    ).toEqual([
      {
        type: 'tool_end',
        callId: 'tc-1',
        name: 'mcp__cutroom__video_speech_audit',
        isError: false,
      },
    ])
  })

  it('enforces Bearer token auth, safe tool allowlist, and inline MCP image blocks in CutroomMcpHost', async () => {
    const dir = makeTempDir()
    const pngBytes = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')
    const executeTool = vi.fn(async (_sid: string, name: string) => {
      if (name === 'video_inspect_frames') {
        return {
          isError: false,
          content: [
            { type: 'text' as const, text: '抽帧完成' },
            {
              type: 'image' as const,
              recipientScope: 'external_cli:antigravity_cli',
              attachment: {
                attachmentId: 'frame-1',
                mediaType: 'image/png' as const,
                bytes: pngBytes.length,
                width: 1280,
                height: 720,
              },
            },
          ],
        }
      }
      return {
        content: [{ type: 'text' as const, text: '{"revision":5}' }],
        isError: false,
      }
    })
    const host = new CutroomMcpHost(dir, {
      resolveSessionId: () => 'sess-1',
      listToolSchemas: (_sid, allow) =>
        [...allow].slice(0, 2).map((name) => ({
          name,
          description: name,
          parameters: { type: 'object', properties: {} },
        })),
      executeTool,
      readImageAttachment: (attachmentId) =>
        attachmentId === 'frame-1'
          ? { bytes: pngBytes, mime: 'image/png' }
          : null,
    })

    const { url, token } = await host.ensureStarted()
    try {
      // Missing auth fails with 401.
      const unauth = await fetch(`${url}/mcp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method: 'tools/list' }),
      })
      expect(unauth.status).toBe(401)

      // Allowlist opens media tools while blocking EditRun draft tools.
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_generate_image')).toBe(true)
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_cover')).toBe(true)
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_motion_set_intensity')).toBe(
        true,
      )
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_start_precision_edit')).toBe(
        false,
      )
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_inspect_draft')).toBe(false)
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('ask_user_question')).toBe(true)
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('todo_write')).toBe(true)

      const blockedRes = await fetch(`${url}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: { name: 'video_start_precision_edit', arguments: {} },
        }),
      })
      const blockedJson = (await blockedRes.json()) as {
        result: { isError: boolean }
      }
      expect(blockedJson.result.isError).toBe(true)
      expect(executeTool).not.toHaveBeenCalled()

      // Allowlisted project read tool forwards directly.
      const okRes = await fetch(`${url}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: { name: 'video_project_read', arguments: {} },
        }),
      })
      const okJson = (await okRes.json()) as {
        result: { isError: boolean; content: Array<{ text: string }> }
      }
      expect(okJson.result.isError).toBe(false)
      expect(okJson.result.content[0]?.text).toContain('"revision":5')

      // Image tool results return base64 MCP image blocks for external CLI vision.
      const frameRes = await fetch(`${url}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: { name: 'video_inspect_frames', arguments: {} },
        }),
      })
      const frameJson = (await frameRes.json()) as {
        result: {
          isError: boolean
          content: Array<{ type: string; data?: string; mimeType?: string }>
        }
      }
      expect(frameJson.result.isError).toBe(false)
      expect(frameJson.result.content[1]).toEqual({
        type: 'image',
        data: pngBytes.toString('base64'),
        mimeType: 'image/png',
      })
    } finally {
      await host.close()
    }
  })

  it('registers and unregisters external CLI MCP cleanly across antigravity_cli, claude_code, and codex_cli TOML', () => {
    const home = makeTempDir()

    // 1. Antigravity JSON config preserves other MCP servers.
    const agyCfgPath = join(home, '.gemini', 'config', 'mcp_config.json')
    setExternalCliMcpRegistration(
      'antigravity_cli',
      true,
      '/bin/cutroom-mcp',
      home,
    )
    const agyParsed = JSON.parse(readFileSync(agyCfgPath, 'utf8'))
    agyParsed.mcpServers.otherTool = { command: '/usr/local/bin/other' }
    writeFileSync(agyCfgPath, JSON.stringify(agyParsed, null, 2))
    expect(
      inspectExternalCliMcp('antigravity_cli', '/bin/cutroom-mcp', home),
    ).toMatchObject({
      connected: true,
      outdated: false,
    })
    expect(
      setExternalCliMcpRegistration(
        'antigravity_cli',
        false,
        '/bin/cutroom-mcp',
        home,
      ).connected,
    ).toBe(false)
    expect(
      JSON.parse(readFileSync(agyCfgPath, 'utf8')).mcpServers.otherTool,
    ).toEqual({
      command: '/usr/local/bin/other',
    })

    // 2. Claude Code ~/.claude.json preserves user keys and other servers.
    const claudeCfgPath = join(home, '.claude.json')
    writeFileSync(
      claudeCfgPath,
      JSON.stringify({
        numStartups: 3,
        mcpServers: { github: { command: 'gh' } },
      }),
      'utf8',
    )
    setExternalCliMcpRegistration('claude_code', true, '/bin/cutroom-mcp', home)
    expect(
      inspectExternalCliMcp('claude_code', '/bin/cutroom-mcp', home),
    ).toMatchObject({
      connected: true,
      outdated: false,
    })
    setExternalCliMcpRegistration(
      'claude_code',
      false,
      '/bin/cutroom-mcp',
      home,
    )
    const claudeAfter = JSON.parse(readFileSync(claudeCfgPath, 'utf8'))
    expect(claudeAfter.numStartups).toBe(3)
    expect(claudeAfter.mcpServers.github).toEqual({ command: 'gh' })
    expect(claudeAfter.mcpServers.cutroom).toBeUndefined()

    // 3. Codex ~/.codex/config.toml preserves unrelated TOML sections.
    const codexDir = join(home, '.codex')
    setExternalCliMcpRegistration('codex_cli', true, '/bin/cutroom-mcp', home)
    const codexCfgPath = join(codexDir, 'config.toml')
    const currentToml = readFileSync(codexCfgPath, 'utf8')
    writeFileSync(
      codexCfgPath,
      `model = "gpt-5.4"\n\n[mcp_servers.other]\ncommand = "other-bin"\n\n${currentToml}`,
      'utf8',
    )
    expect(
      inspectExternalCliMcp('codex_cli', '/bin/cutroom-mcp', home),
    ).toMatchObject({
      connected: true,
      outdated: false,
    })
    expect(
      inspectExternalCliMcp('codex_cli', '/bin/new-cutroom-mcp', home),
    ).toMatchObject({
      connected: true,
      outdated: true,
    })
    setExternalCliMcpRegistration('codex_cli', false, '/bin/cutroom-mcp', home)
    const remainingToml = readFileSync(codexCfgPath, 'utf8')
    expect(remainingToml).toContain('model = "gpt-5.4"')
    expect(remainingToml).toContain('[mcp_servers.other]')
    expect(remainingToml).not.toContain('[mcp_servers.cutroom]')
  })

  it('blocks CLI bridge turn when an EditRun precision task is active in the same session', async () => {
    const dir = makeTempDir()
    const fakeAdapter: CliBridgeAdapter = {
      id: 'antigravity_cli',
      title: 'Antigravity (agy)',
      executable: 'agy',
      protocol: 'acp',
      detectStatus: vi.fn(),
      runTurn: vi.fn(),
      disposeSession: vi.fn(),
      disposeAll: vi.fn(),
    }
    const coordinator = new CliBridgeCoordinator({
      stateRoot: dir,
      host: {} as never,
      hasActiveEditRun: async () => true,
      adapters: { antigravity_cli: fakeAdapter },
    })

    const entry = compatibilityEntryForTest({
      entryId: 'agy-1',
      provider: 'antigravity_cli',
      protocol: 'cli-bridge',
      authMode: 'external_cli',
      cliBridge: { cli: 'antigravity_cli', slug: 'gemini-3.1-pro' },
      modelId: 'gemini-3.1-pro',
      apiBase: 'cli://antigravity',
      apiKey: null,
      contextWindowTokens: 1_000_000,
      maxTokens: 65_536,
      reasoningEffort: null,
    })

    await expect(
      coordinator.submitTurn({ sessionId: 's-1', content: '剪掉口误' }, entry),
    ).rejects.toThrow(/EditRun/)
    expect(fakeAdapter.runTurn).not.toHaveBeenCalled()
    await coordinator.close()
  })
})
