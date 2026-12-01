import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  decodeAntigravityEvent,
  parseAntigravityModelsOutput,
} from './antigravity-adapter'
import { decodeGeminiCliEvent } from './gemini-cli-adapter'
import {
  CUTROOM_MCP_ALLOWED_TOOLS,
  CutroomMcpHost,
} from './cutroom-mcp-host'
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
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('Official CLI bridge adapters & MCP host', () => {
  it('parses Antigravity `agy models` output and NDJSON stream events', () => {
    const models = parseAntigravityModelsOutput(
      'gemini-3.1-pro    Gemini 3.1 Pro\ngemini-3.5-flash\tGemini 3.5 Flash\n',
    )
    expect(models.map((m) => m.slug)).toEqual([
      'gemini-3.1-pro',
      'gemini-3.5-flash',
    ])

    expect(
      decodeAntigravityEvent({
        event: 'step_update',
        conversation_id: 'conv-1',
        step_update: {
          step_type: 'agent_response',
          text_delta: '已清理口误',
        },
      }),
    ).toMatchObject({
      conversationId: 'conv-1',
      textDelta: '已清理口误',
    })

    expect(
      decodeAntigravityEvent({
        event: 'step_update',
        step_update: {
          step_type: 'tool',
          tool_name: 'mcp__cutroom__video_speech_audit',
          state: 'RUNNING',
        },
      }),
    ).toMatchObject({
      toolName: 'mcp__cutroom__video_speech_audit',
    })
  })

  it('decodes Gemini CLI NDJSON events cleanly', () => {
    expect(
      decodeGeminiCliEvent({
        type: 'message',
        role: 'assistant',
        content: '正在查看时间线',
        session_id: 'gem-s1',
      }),
    ).toMatchObject({
      sessionId: 'gem-s1',
      textDelta: '正在查看时间线',
    })
    expect(
      decodeGeminiCliEvent({ type: 'result', status: 'success' }),
    ).toMatchObject({ done: true })
  })

  it('enforces Bearer token auth and safe tool allowlist in CutroomMcpHost (blocks EditRun tools)', async () => {
    const dir = makeTempDir()
    const executeTool = vi.fn(async () => ({
      content: [{ type: 'text' as const, text: '{"revision":5}' }],
      isError: false,
    }))
    const host = new CutroomMcpHost(dir, {
      resolveSessionId: () => 'sess-1',
      listToolSchemas: (_sid, allow) =>
        [...allow].slice(0, 2).map((name) => ({
          name,
          description: name,
          parameters: { type: 'object', properties: {} },
        })),
      executeTool,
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

      // EditRun state-machine tools are strictly blocked from CLI MCP.
      expect(CUTROOM_MCP_ALLOWED_TOOLS.has('video_start_precision_edit')).toBe(false)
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

      // Allowlisted tool forwards directly to Cutroom ToolRegistry.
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
      expect(executeTool).toHaveBeenCalledTimes(1)
    } finally {
      await host.close()
    }
  })

  it('registers and unregisters external CLI MCP without touching other user MCP servers', () => {
    const home = makeTempDir()
    const cfgPath = join(home, '.gemini', 'config', 'mcp_config.json')
    setExternalCliMcpRegistration('antigravity_cli', true, '/bin/cutroom-mcp', home)
    // Inject another user server and verify uninstall preserves it.
    const parsed = JSON.parse(readFileSync(cfgPath, 'utf8'))
    parsed.mcpServers.otherTool = { command: '/usr/local/bin/other' }
    writeFileSync(cfgPath, JSON.stringify(parsed, null, 2))

    expect(
      inspectExternalCliMcp('antigravity_cli', '/bin/cutroom-mcp', home),
    ).toMatchObject({ connected: true, outdated: false })

    const afterRemove = setExternalCliMcpRegistration(
      'antigravity_cli',
      false,
      '/bin/cutroom-mcp',
      home,
    )
    expect(afterRemove.connected).toBe(false)
    const remaining = JSON.parse(readFileSync(cfgPath, 'utf8'))
    expect(remaining.mcpServers.otherTool).toEqual({
      command: '/usr/local/bin/other',
    })
    expect(remaining.mcpServers.cutroom).toBeUndefined()
  })

  it('blocks CLI bridge turn when an EditRun precision task is active in the same session', async () => {
    const dir = makeTempDir()
    const fakeAdapter: CliBridgeAdapter = {
      id: 'antigravity_cli',
      title: 'Antigravity CLI (agy)',
      executable: 'agy',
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
