import { describe, expect, it } from 'vitest'
import { resolveExternalMcpIdentity } from './mcpClientIdentity'

describe('resolveExternalMcpIdentity', () => {
  it('maps Antigravity MCP clients onto the official antigravity_cli ACP standard', () => {
    expect(
      resolveExternalMcpIdentity({ agentLabel: 'antigravity-client v1.0.0' }),
    ).toEqual({
      kind: 'acp',
      bridgeId: 'antigravity_cli',
      displayName: 'Antigravity',
      iconId: 'antigravity',
    })
    expect(resolveExternalMcpIdentity({ clientName: 'agy-mcp' })).toEqual({
      kind: 'acp',
      bridgeId: 'antigravity_cli',
      displayName: 'Antigravity',
      iconId: 'antigravity',
    })
  })

  it('maps Codex, Claude Code, and Grok MCP clients onto their official ACP standards', () => {
    expect(resolveExternalMcpIdentity({ agentLabel: 'codex_cli' })).toEqual({
      kind: 'acp',
      bridgeId: 'codex_cli',
      displayName: 'Codex',
      iconId: 'codex',
    })
    expect(
      resolveExternalMcpIdentity({ agentLabel: 'claude-code 1.2.3' }),
    ).toEqual({
      kind: 'acp',
      bridgeId: 'claude_code',
      displayName: 'Claude Code',
      iconId: 'claude',
    })
    expect(resolveExternalMcpIdentity({ agentLabel: 'grok-mcp v0.4' })).toEqual(
      {
        kind: 'acp',
        bridgeId: 'grok_cli',
        displayName: 'Grok',
        iconId: 'xai',
      },
    )
  })

  it('keeps unknown third-party external MCP clients distinct and strips trailing version noise', () => {
    expect(resolveExternalMcpIdentity({ agentLabel: 'Cursor 0.49.2' })).toEqual(
      {
        kind: 'unknown_external',
        displayName: 'Cursor',
      },
    )
    expect(resolveExternalMcpIdentity({ agentLabel: 'MCP Agent' })).toEqual({
      kind: 'unknown_external',
      displayName: 'MCP Agent',
    })
    expect(resolveExternalMcpIdentity({ agentLabel: '' })).toBeNull()
  })
})
