/**
 * Optional one-click registration of Cutroom's local `cutroom-mcp` launcher
 * into external official CLI user configs (`~/.gemini/config/mcp_config.json`
 * for `agy` and `~/.gemini/settings.json` for `gemini`), strictly preserving
 * every other entry the user configured.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { durableReplaceSync } from '../store/persistence'
import type { CliBridgeId, ExternalCliMcpState } from './types'

function configPathFor(id: CliBridgeId, homeDir: string): string {
  return id === 'antigravity_cli'
    ? join(homeDir, '.gemini', 'config', 'mcp_config.json')
    : join(homeDir, '.gemini', 'settings.json')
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

export function inspectExternalCliMcp(
  id: CliBridgeId,
  expectedLauncherPath: string,
  homeDir = homedir(),
): ExternalCliMcpState {
  const configPath = configPathFor(id, homeDir)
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
        : { command: launcherPath, args: [], timeout: 900_000, trust: true }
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
