/**
 * Optional one-click registration of Cutroom's local `cutroom-mcp` launcher
 * into external official CLI user configs (`~/.claude.json` for `claude`,
 * `~/.gemini/config/mcp_config.json` for `agy`, and `~/.codex/config.toml`
 * for `codex`), strictly preserving every other entry the user configured.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { durableReplaceSync } from '../store/persistence'
import type { CliBridgeId, ExternalCliMcpState } from './types'

function configPathFor(id: CliBridgeId, homeDir: string): string {
  if (id === 'claude_code') return join(homeDir, '.claude.json')
  if (id === 'codex_cli') return join(homeDir, '.codex', 'config.toml')
  if (id === 'grok_cli') return join(homeDir, '.grok', 'mcp.json')
  return join(homeDir, '.gemini', 'config', 'mcp_config.json')
}

function readJsonObject(filePath: string): Record<string, unknown> {
  if (!existsSync(filePath)) return {}
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function inspectCodexToml(
  configPath: string,
  expectedLauncherPath: string,
): ExternalCliMcpState {
  if (!existsSync(configPath)) {
    return { connected: false, outdated: false, configPath }
  }
  const raw = readFileSync(configPath, 'utf8')
  const sectionMatch =
    /^\[mcp_servers\.cutroom\]\s*([\s\S]*?)(?=^\[|$(?![\r\n]))/m.exec(raw)
  if (!sectionMatch) {
    return { connected: false, outdated: false, configPath }
  }
  const body = sectionMatch[1] ?? ''
  const cmdMatch = /^\s*command\s*=\s*"([^"]*)"/m.exec(body)
  const command = cmdMatch?.[1] ?? null
  if (!command) {
    return { connected: false, outdated: false, configPath }
  }
  return {
    connected: true,
    outdated: command !== expectedLauncherPath,
    configPath,
  }
}

function updateCodexToml(
  configPath: string,
  enabled: boolean,
  launcherPath: string,
): void {
  const raw = existsSync(configPath) ? readFileSync(configPath, 'utf8') : ''
  const stripped = raw
    .replace(/^\[mcp_servers\.cutroom\]\s*[\s\S]*?(?=^\[|$(?![\r\n]))/m, '')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()

  let next = stripped
  if (enabled) {
    const escaped = launcherPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    const block = [
      '[mcp_servers.cutroom]',
      `command = "${escaped}"`,
      'args = []',
      'startup_timeout_sec = 30',
      'tool_timeout_sec = 900',
    ].join('\n')
    next = stripped ? `${stripped}\n\n${block}\n` : `${block}\n`
  } else {
    next = stripped ? `${stripped}\n` : ''
  }

  mkdirSync(dirname(configPath), { recursive: true })
  durableReplaceSync(configPath, next)
}

export function inspectExternalCliMcp(
  id: CliBridgeId,
  expectedLauncherPath: string,
  homeDir = homedir(),
): ExternalCliMcpState {
  const configPath = configPathFor(id, homeDir)
  if (id === 'codex_cli') {
    return inspectCodexToml(configPath, expectedLauncherPath)
  }
  const root = readJsonObject(configPath)
  const servers =
    root.mcpServers &&
    typeof root.mcpServers === 'object' &&
    !Array.isArray(root.mcpServers)
      ? (root.mcpServers as Record<string, unknown>)
      : null
  const entry =
    servers?.cutroom &&
    typeof servers.cutroom === 'object' &&
    !Array.isArray(servers.cutroom)
      ? (servers.cutroom as Record<string, unknown>)
      : null
  const command = typeof entry?.command === 'string' ? entry.command : null
  if (!command) {
    return { connected: false, outdated: false, configPath }
  }
  return {
    connected: true,
    outdated: command !== expectedLauncherPath,
    configPath,
  }
}

export function setExternalCliMcpRegistration(
  id: CliBridgeId,
  enabled: boolean,
  launcherPath: string,
  homeDir = homedir(),
): ExternalCliMcpState {
  const configPath = configPathFor(id, homeDir)
  if (id === 'codex_cli') {
    updateCodexToml(configPath, enabled, launcherPath)
    return inspectExternalCliMcp(id, launcherPath, homeDir)
  }

  const root = readJsonObject(configPath)
  const servers =
    root.mcpServers &&
    typeof root.mcpServers === 'object' &&
    !Array.isArray(root.mcpServers)
      ? { ...(root.mcpServers as Record<string, unknown>) }
      : {}

  if (enabled) {
    servers.cutroom =
      id === 'antigravity_cli'
        ? { command: launcherPath, args: [], timeoutSeconds: 900 }
        : { command: launcherPath, args: [] }
    root.mcpServers = servers
  } else {
    delete servers.cutroom
    if (Object.keys(servers).length > 0) root.mcpServers = servers
    else delete root.mcpServers
  }

  mkdirSync(dirname(configPath), { recursive: true })
  durableReplaceSync(configPath, `${JSON.stringify(root, null, 2)}\n`)
  return inspectExternalCliMcp(id, launcherPath, homeDir)
}
