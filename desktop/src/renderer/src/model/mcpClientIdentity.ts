/**
 * Maps external MCP client metadata (`clientInfo.name` / `agentLabel`) onto
 * Cutroom's four built-in official ACP bridge standards (`antigravity_cli`,
 * `claude_code`, `codex_cli`, `grok_cli`) so official ACP clients display
 * consistently across Activity Island, Spatial Cursor, and ModelPicker.
 * Unknown third-party external MCP clients are distinguished explicitly.
 */

export type OfficialAcpBridgeId =
  'antigravity_cli' | 'claude_code' | 'codex_cli' | 'grok_cli'

export type ExternalMcpIdentity =
  | {
      readonly kind: 'acp'
      readonly bridgeId: OfficialAcpBridgeId
      readonly displayName: string
      readonly iconId: string
    }
  | {
      readonly kind: 'unknown_external'
      readonly displayName: string
    }

const OFFICIAL_ACP_RULES: ReadonlyArray<{
  readonly pattern: RegExp
  readonly bridgeId: OfficialAcpBridgeId
  readonly displayName: string
  readonly iconId: string
}> = [
  {
    pattern: /antigravity|(?:^|[\s_-])agy(?:$|[\s_-])/i,
    bridgeId: 'antigravity_cli',
    displayName: 'Antigravity',
    iconId: 'antigravity',
  },
  {
    pattern: /claude/i,
    bridgeId: 'claude_code',
    displayName: 'Claude Code',
    iconId: 'claude',
  },
  {
    pattern: /codex/i,
    bridgeId: 'codex_cli',
    displayName: 'Codex',
    iconId: 'codex',
  },
  {
    pattern: /grok/i,
    bridgeId: 'grok_cli',
    displayName: 'Grok',
    iconId: 'xai',
  },
]

const SEMVER_SUFFIX = /\s+v?\d+\.\d+(?:\.\d+)?(?:-[\w.-]+)?$/i

export function resolveExternalMcpIdentity(input: {
  clientName?: string | null
  agentLabel?: string | null
}): ExternalMcpIdentity | null {
  const raw = (input.clientName || input.agentLabel || '').trim()
  if (!raw) return null
  for (const rule of OFFICIAL_ACP_RULES) {
    if (rule.pattern.test(raw)) {
      return {
        kind: 'acp',
        bridgeId: rule.bridgeId,
        displayName: rule.displayName,
        iconId: rule.iconId,
      }
    }
  }
  const cleaned = raw.replace(SEMVER_SUFFIX, '').trim() || raw
  return {
    kind: 'unknown_external',
    displayName: cleaned,
  }
}
