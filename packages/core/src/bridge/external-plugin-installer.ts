/**
 * Local detection, one-click authorized installation, hash-based silent refresh,
 * marketplace deduplication, legacy bare-config migration, and zero-residue
 * uninstall of Cutroom plugins across 5 external Agent hosts:
 *   - antigravity   (~/.gemini/config/plugins/cutroom/)
 *   - claude_code   (~/.claude.json + ~/.claude/skills/cutroom-*)
 *   - codex         (~/.codex/config.toml + ~/.codex/skills/cutroom-*)
 *   - cursor        (~/.cursor/mcp.json + ~/.cursor/skills/cutroom-*)
 *   - claude_desktop (~/Library/Application Support/Claude/claude_desktop_config.json)
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { durableReplaceSync } from '../store/persistence'
import { resolveCliExecutable } from './cli-executable'
import {
  buildMcpServerEntry,
  compileExternalPluginBundle,
  compileExternalSkillsFiles,
  CUTROOM_PLUGIN_VERSION,
} from './external-plugin-compiler'

export const EXTERNAL_AGENT_PLUGIN_IDS = [
  'antigravity',
  'claude_code',
  'codex',
  'cursor',
  'claude_desktop',
] as const

export type ExternalAgentPluginId = (typeof EXTERNAL_AGENT_PLUGIN_IDS)[number]

export type ExternalAgentPluginInstallState =
  | 'not_installed'
  | 'installed_local'
  | 'installed_marketplace'
  | 'update_available'
  | 'legacy_mcp_only'

export interface ExternalAgentPluginStatus {
  id: ExternalAgentPluginId
  title: string
  clientDetected: boolean
  installState: ExternalAgentPluginInstallState
  version: string | null
  skillsCount: number
  supportsBundledSkills: boolean
  targetPaths: string[]
  components: string[]
  marketplaceDir?: string | null
}

export interface ExternalAgentPluginsOverview {
  hosts: ExternalAgentPluginStatus[]
  shouldPromptFirstRunAuth: boolean
  promptDismissedAt: string | null
  genericMcpConfigJson: string
  pluginVersion: string
  skillsSha256: string
}

export interface ExternalPluginInstallerOptions {
  homeDir?: string
  stateRoot: string
  launcherPath: string
  skillsSourceDir?: string | null
  platform?: NodeJS.Platform
  /** Override executable probe for deterministic tests. */
  hasExecutable?: (name: string) => boolean
}

interface ManagedManifest {
  managedBy: 'cutroom-desktop'
  version: string
  skillsSha256: string
  launcherPath: string
  installedAt: string
}

interface PersistedAuthState {
  promptDismissedAt: string | null
  authorizedHosts: Partial<
    Record<
      ExternalAgentPluginId,
      {
        installedAt: string
        skillsSha256: string
        launcherPath: string
      }
    >
  >
}

const MANIFEST_FILE = '.cutroom-manifest.json'
const AUTH_STATE_FILE = 'external-agent-plugins.json'

function readJsonObj(filePath: string): Record<string, unknown> {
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

function writeJsonObj(filePath: string, obj: Record<string, unknown>): void {
  mkdirSync(dirname(filePath), { recursive: true })
  durableReplaceSync(filePath, `${JSON.stringify(obj, null, 2)}\n`)
}

function readManifest(dir: string): ManagedManifest | null {
  const file = join(dir, MANIFEST_FILE)
  if (!existsSync(file)) return null
  try {
    const parsed = JSON.parse(
      readFileSync(file, 'utf8'),
    ) as Partial<ManagedManifest>
    if (parsed.managedBy !== 'cutroom-desktop') return null
    return {
      managedBy: 'cutroom-desktop',
      version:
        typeof parsed.version === 'string'
          ? parsed.version
          : CUTROOM_PLUGIN_VERSION,
      skillsSha256:
        typeof parsed.skillsSha256 === 'string' ? parsed.skillsSha256 : '',
      launcherPath:
        typeof parsed.launcherPath === 'string' ? parsed.launcherPath : '',
      installedAt:
        typeof parsed.installedAt === 'string' ? parsed.installedAt : '',
    }
  } catch {
    return null
  }
}

function writeManifest(dir: string, manifest: ManagedManifest): void {
  mkdirSync(dir, { recursive: true })
  durableReplaceSync(
    join(dir, MANIFEST_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
  )
}

function readAuthState(stateRoot: string): PersistedAuthState {
  const raw = readJsonObj(join(stateRoot, AUTH_STATE_FILE))
  const authorizedHosts =
    raw.authorizedHosts &&
    typeof raw.authorizedHosts === 'object' &&
    !Array.isArray(raw.authorizedHosts)
      ? (raw.authorizedHosts as PersistedAuthState['authorizedHosts'])
      : {}
  return {
    promptDismissedAt:
      typeof raw.promptDismissedAt === 'string' ? raw.promptDismissedAt : null,
    authorizedHosts,
  }
}

function saveAuthState(stateRoot: string, state: PersistedAuthState): void {
  writeJsonObj(
    join(stateRoot, AUTH_STATE_FILE),
    state as unknown as Record<string, unknown>,
  )
}

function claudeDesktopConfigPath(
  homeDir: string,
  platform: NodeJS.Platform,
): string {
  if (platform === 'darwin') {
    return join(
      homeDir,
      'Library',
      'Application Support',
      'Claude',
      'claude_desktop_config.json',
    )
  }
  if (platform === 'win32') {
    return join(
      homeDir,
      'AppData',
      'Roaming',
      'Claude',
      'claude_desktop_config.json',
    )
  }
  return join(homeDir, '.config', 'Claude', 'claude_desktop_config.json')
}

interface HostPathsMap {
  antigravity: {
    title: string
    pluginsRoot: string
    pluginDir: string
    legacyMcpConfig: string
    detectDirs: string[]
    executable: string
    supportsBundledSkills: true
  }
  claude_code: {
    title: string
    mcpConfig: string
    skillsDir: string
    detectDirs: string[]
    executable: string
    supportsBundledSkills: true
  }
  codex: {
    title: string
    mcpConfig: string
    skillsDir: string
    detectDirs: string[]
    executable: string
    supportsBundledSkills: true
  }
  cursor: {
    title: string
    mcpConfig: string
    skillsDir: string
    detectDirs: string[]
    executable: string
    supportsBundledSkills: true
  }
  claude_desktop: {
    title: string
    mcpConfig: string
    detectDirs: string[]
    executable: null
    supportsBundledSkills: false
  }
}

function hostPaths<K extends ExternalAgentPluginId>(
  id: K,
  homeDir: string,
  platform: NodeJS.Platform,
): HostPathsMap[K] {
  switch (id) {
    case 'antigravity':
      return {
        title: 'Antigravity',
        pluginsRoot: join(homeDir, '.gemini', 'config', 'plugins'),
        pluginDir: join(homeDir, '.gemini', 'config', 'plugins', 'cutroom'),
        legacyMcpConfig: join(homeDir, '.gemini', 'config', 'mcp_config.json'),
        detectDirs: [join(homeDir, '.gemini')],
        executable: 'agy',
        supportsBundledSkills: true,
      } as HostPathsMap[K]
    case 'claude_code':
      return {
        title: 'Claude Code',
        mcpConfig: join(homeDir, '.claude.json'),
        skillsDir: join(homeDir, '.claude', 'skills'),
        detectDirs: [join(homeDir, '.claude')],
        executable: 'claude',
        supportsBundledSkills: true,
      } as HostPathsMap[K]
    case 'codex':
      return {
        title: 'Codex',
        mcpConfig: join(homeDir, '.codex', 'config.toml'),
        skillsDir: join(homeDir, '.codex', 'skills'),
        detectDirs: [join(homeDir, '.codex')],
        executable: 'codex',
        supportsBundledSkills: true,
      } as HostPathsMap[K]
    case 'cursor':
      return {
        title: 'Cursor',
        mcpConfig: join(homeDir, '.cursor', 'mcp.json'),
        skillsDir: join(homeDir, '.cursor', 'skills'),
        detectDirs: [
          join(homeDir, '.cursor'),
          ...(platform === 'darwin' ? ['/Applications/Cursor.app'] : []),
        ],
        executable: 'cursor',
        supportsBundledSkills: true,
      } as HostPathsMap[K]
    case 'claude_desktop': {
      const cfg = claudeDesktopConfigPath(homeDir, platform)
      return {
        title: 'Claude Desktop',
        mcpConfig: cfg,
        detectDirs: [
          dirname(cfg),
          ...(platform === 'darwin' ? ['/Applications/Claude.app'] : []),
        ],
        executable: null,
        supportsBundledSkills: false,
      } as HostPathsMap[K]
    }
  }
}

function hasJsonMcpServer(configPath: string): {
  present: boolean
  command: string | null
} {
  const root = readJsonObj(configPath)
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
  return { present: Boolean(command), command }
}

function setJsonMcpServer(
  configPath: string,
  enabled: boolean,
  entry?: Record<string, unknown>,
): void {
  const root = readJsonObj(configPath)
  const servers =
    root.mcpServers &&
    typeof root.mcpServers === 'object' &&
    !Array.isArray(root.mcpServers)
      ? { ...(root.mcpServers as Record<string, unknown>) }
      : {}
  if (enabled && entry) {
    servers.cutroom = entry
    root.mcpServers = servers
  } else {
    delete servers.cutroom
    if (Object.keys(servers).length > 0) root.mcpServers = servers
    else delete root.mcpServers
  }
  writeJsonObj(configPath, root)
}

function inspectCodexTomlEntry(configPath: string): {
  present: boolean
  command: string | null
} {
  if (!existsSync(configPath)) return { present: false, command: null }
  const raw = readFileSync(configPath, 'utf8')
  const sectionMatch =
    /^\[mcp_servers\.cutroom\]\s*([\s\S]*?)(?=^\[|$(?![\r\n]))/m.exec(raw)
  if (!sectionMatch) return { present: false, command: null }
  const cmdMatch = /^\s*command\s*=\s*"([^"]*)"/m.exec(sectionMatch[1] ?? '')
  const command = cmdMatch?.[1] ?? null
  return { present: Boolean(command), command }
}

function setCodexTomlEntry(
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

function findAntigravityMarketplacePlugin(pluginsRoot: string): string | null {
  if (!existsSync(pluginsRoot)) return null
  for (const entry of readdirSync(pluginsRoot)) {
    const full = join(pluginsRoot, entry)
    try {
      if (!statSync(full).isDirectory()) continue
    } catch {
      continue
    }
    const pluginJsonPath = join(full, 'plugin.json')
    if (!existsSync(pluginJsonPath)) continue
    const parsed = readJsonObj(pluginJsonPath)
    if (parsed.name === 'cutroom' && !readManifest(full)) {
      return full
    }
  }
  return null
}

function inspectManagedSkillsDir(
  skillsDir: string,
  expectedSkillNames: readonly string[],
  expectedSha: string,
  expectedLauncher: string,
): { installedCount: number; allCurrent: boolean; version: string | null } {
  if (!existsSync(skillsDir)) {
    return { installedCount: 0, allCurrent: false, version: null }
  }
  let installedCount = 0
  let allCurrent = true
  let version: string | null = null
  for (const name of expectedSkillNames) {
    const dir = join(skillsDir, name)
    const manifest = readManifest(dir)
    if (!manifest || !existsSync(join(dir, 'SKILL.md'))) {
      allCurrent = false
      continue
    }
    installedCount += 1
    version = manifest.version
    if (
      manifest.skillsSha256 !== expectedSha ||
      manifest.launcherPath !== expectedLauncher
    ) {
      allCurrent = false
    }
  }
  return {
    installedCount,
    allCurrent: installedCount === expectedSkillNames.length && allCurrent,
    version,
  }
}

function writeManagedSkillsDir(
  skillsDir: string,
  skillsSourceDir: string | null | undefined,
  manifest: ManagedManifest,
): void {
  const { files, skillNames } = compileExternalSkillsFiles(skillsSourceDir, '')
  mkdirSync(skillsDir, { recursive: true })
  for (const name of skillNames) {
    const destDir = join(skillsDir, name)
    if (existsSync(destDir) && readManifest(destDir)) {
      rmSync(destDir, { recursive: true, force: true })
    }
    mkdirSync(destDir, { recursive: true })
  }
  for (const file of files) {
    const out = join(skillsDir, file.relativePath)
    mkdirSync(dirname(out), { recursive: true })
    durableReplaceSync(out, file.content)
  }
  for (const name of skillNames) {
    writeManifest(join(skillsDir, name), manifest)
  }
}

function removeManagedSkillsDir(skillsDir: string): void {
  if (!existsSync(skillsDir)) return
  for (const entry of readdirSync(skillsDir)) {
    if (!entry.startsWith('cutroom-')) continue
    const full = join(skillsDir, entry)
    if (readManifest(full)) {
      rmSync(full, { recursive: true, force: true })
    }
  }
}

export function buildGenericMcpConfigJson(): string {
  return `${JSON.stringify(
    {
      mcpServers: {
        cutroom: buildMcpServerEntry('marketplace', undefined, false),
      },
    },
    null,
    2,
  )}\n`
}

export function inspectExternalAgentPlugin(
  id: ExternalAgentPluginId,
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginStatus {
  const homeDir = opts.homeDir ?? homedir()
  const platform = opts.platform ?? process.platform
  const hasExe =
    opts.hasExecutable ??
    ((name: string) => Boolean(resolveCliExecutable(name)))
  const { skillNames, skillsSha256 } = compileExternalSkillsFiles(
    opts.skillsSourceDir,
    '',
  )
  const expectedSkillsCount = skillNames.length

  if (id === 'antigravity') {
    const p = hostPaths('antigravity', homeDir, platform)
    const clientDetected =
      p.detectDirs.some((d) => existsSync(d)) || hasExe('agy')
    const marketplaceDir = findAntigravityMarketplacePlugin(p.pluginsRoot)
    const localManifest = readManifest(p.pluginDir)
    const legacy = hasJsonMcpServer(p.legacyMcpConfig)

    let installState: ExternalAgentPluginInstallState = 'not_installed'
    let version: string | null = null
    if (marketplaceDir) {
      installState = 'installed_marketplace'
      const pj = readJsonObj(join(marketplaceDir, 'plugin.json'))
      version =
        typeof pj.version === 'string' ? pj.version : CUTROOM_PLUGIN_VERSION
    } else if (localManifest && existsSync(join(p.pluginDir, 'plugin.json'))) {
      version = localManifest.version
      installState =
        localManifest.skillsSha256 === skillsSha256 &&
        localManifest.launcherPath === opts.launcherPath
          ? 'installed_local'
          : 'update_available'
    } else if (legacy.present) {
      installState = 'legacy_mcp_only'
    }
    return {
      id,
      title: p.title,
      clientDetected,
      installState,
      version,
      skillsCount: expectedSkillsCount,
      supportsBundledSkills: true,
      targetPaths: [p.pluginDir],
      components: [
        'plugin.json & Cutroom 品牌图标',
        'cutroom-mcp 本地桥接服务（35 个剪辑/动效/封面工具）',
        `rules/AGENTS.md 路由规则`,
        `${expectedSkillsCount} 项 cutroom-* 专业创作技能`,
      ],
      marketplaceDir,
    }
  }

  if (id === 'claude_code') {
    const p = hostPaths('claude_code', homeDir, platform)
    const clientDetected =
      p.detectDirs.some((d) => existsSync(d)) ||
      existsSync(p.mcpConfig) ||
      hasExe('claude')
    const mcp = hasJsonMcpServer(p.mcpConfig)
    const sk = inspectManagedSkillsDir(
      p.skillsDir,
      skillNames,
      skillsSha256,
      opts.launcherPath,
    )
    let installState: ExternalAgentPluginInstallState = 'not_installed'
    if (mcp.present && sk.installedCount === expectedSkillsCount) {
      installState =
        sk.allCurrent && mcp.command === opts.launcherPath
          ? 'installed_local'
          : 'update_available'
    } else if (mcp.present) {
      installState = 'legacy_mcp_only'
    }
    return {
      id,
      title: p.title,
      clientDetected,
      installState,
      version: sk.version,
      skillsCount: expectedSkillsCount,
      supportsBundledSkills: true,
      targetPaths: [p.mcpConfig, join(p.skillsDir, 'cutroom-*')],
      components: [
        '~/.claude.json 中的 cutroom MCP 服务',
        `${expectedSkillsCount} 项托管命名空间技能（cutroom-*）`,
      ],
    }
  }

  if (id === 'codex') {
    const p = hostPaths('codex', homeDir, platform)
    const clientDetected =
      p.detectDirs.some((d) => existsSync(d)) || hasExe('codex')
    const mcp = inspectCodexTomlEntry(p.mcpConfig)
    const sk = inspectManagedSkillsDir(
      p.skillsDir,
      skillNames,
      skillsSha256,
      opts.launcherPath,
    )
    let installState: ExternalAgentPluginInstallState = 'not_installed'
    if (mcp.present && sk.installedCount === expectedSkillsCount) {
      installState =
        sk.allCurrent && mcp.command === opts.launcherPath
          ? 'installed_local'
          : 'update_available'
    } else if (mcp.present) {
      installState = 'legacy_mcp_only'
    }
    return {
      id,
      title: p.title,
      clientDetected,
      installState,
      version: sk.version,
      skillsCount: expectedSkillsCount,
      supportsBundledSkills: true,
      targetPaths: [p.mcpConfig, join(p.skillsDir, 'cutroom-*')],
      components: [
        '~/.codex/config.toml 中的 [mcp_servers.cutroom]',
        `${expectedSkillsCount} 项命名空间技能（cutroom-*，不覆盖自有技能）`,
      ],
    }
  }

  if (id === 'cursor') {
    const p = hostPaths('cursor', homeDir, platform)
    const clientDetected =
      p.detectDirs.some((d) => existsSync(d)) || hasExe('cursor')
    const mcp = hasJsonMcpServer(p.mcpConfig)
    const sk = inspectManagedSkillsDir(
      p.skillsDir,
      skillNames,
      skillsSha256,
      opts.launcherPath,
    )
    let installState: ExternalAgentPluginInstallState = 'not_installed'
    if (mcp.present && sk.installedCount === expectedSkillsCount) {
      installState =
        sk.allCurrent && mcp.command === opts.launcherPath
          ? 'installed_local'
          : 'update_available'
    } else if (mcp.present) {
      installState = 'legacy_mcp_only'
    }
    return {
      id,
      title: p.title,
      clientDetected,
      installState,
      version: sk.version,
      skillsCount: expectedSkillsCount,
      supportsBundledSkills: true,
      targetPaths: [p.mcpConfig, join(p.skillsDir, 'cutroom-*')],
      components: [
        '~/.cursor/mcp.json 中的 cutroom MCP 服务',
        `${expectedSkillsCount} 项命名空间技能（cutroom-*）`,
      ],
    }
  }

  // claude_desktop
  const p = hostPaths('claude_desktop', homeDir, platform)
  const clientDetected = p.detectDirs.some((d) => existsSync(d))
  const mcp = hasJsonMcpServer(p.mcpConfig)
  const installState: ExternalAgentPluginInstallState = !mcp.present
    ? 'not_installed'
    : mcp.command === opts.launcherPath
      ? 'installed_local'
      : 'update_available'
  return {
    id,
    title: p.title,
    clientDetected,
    installState,
    version: mcp.present ? CUTROOM_PLUGIN_VERSION : null,
    skillsCount: expectedSkillsCount,
    supportsBundledSkills: false,
    targetPaths: [p.mcpConfig],
    components: [
      'claude_desktop_config.json 中的 cutroom MCP 服务',
      '通过 initialize.instructions + cutroom_skill 工具动态获取全部 8 项技能',
    ],
  }
}

export function listExternalAgentPlugins(
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginsOverview {
  const { skillsSha256 } = compileExternalSkillsFiles(opts.skillsSourceDir, '')
  const auth = readAuthState(opts.stateRoot)
  const hosts = EXTERNAL_AGENT_PLUGIN_IDS.map((id) =>
    inspectExternalAgentPlugin(id, opts),
  )
  const hasUninstalledDetected = hosts.some(
    (h) =>
      h.clientDetected &&
      (h.installState === 'not_installed' ||
        h.installState === 'legacy_mcp_only'),
  )
  const anyAlreadyInstalled = hosts.some(
    (h) =>
      h.installState === 'installed_local' ||
      h.installState === 'installed_marketplace' ||
      h.installState === 'update_available',
  )
  const shouldPromptFirstRunAuth =
    auth.promptDismissedAt === null &&
    hasUninstalledDetected &&
    !anyAlreadyInstalled &&
    Object.keys(auth.authorizedHosts).length === 0

  return {
    hosts,
    shouldPromptFirstRunAuth,
    promptDismissedAt: auth.promptDismissedAt,
    genericMcpConfigJson: buildGenericMcpConfigJson(),
    pluginVersion: CUTROOM_PLUGIN_VERSION,
    skillsSha256,
  }
}

export function installExternalAgentPlugins(
  ids: readonly ExternalAgentPluginId[],
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginsOverview {
  const homeDir = opts.homeDir ?? homedir()
  const platform = opts.platform ?? process.platform
  const auth = readAuthState(opts.stateRoot)
  const now = new Date().toISOString()

  for (const id of ids) {
    const current = inspectExternalAgentPlugin(id, opts)
    if (current.installState === 'installed_marketplace') {
      continue
    }
    if (id === 'antigravity') {
      const p = hostPaths('antigravity', homeDir, platform)
      const compiled = compileExternalPluginBundle({
        target: 'antigravity',
        mode: 'local',
        launcherPath: opts.launcherPath,
        skillsSourceDir: opts.skillsSourceDir,
      })
      if (existsSync(p.pluginDir) && readManifest(p.pluginDir)) {
        rmSync(p.pluginDir, { recursive: true, force: true })
      }
      for (const file of compiled.files) {
        const dest = join(p.pluginDir, file.relativePath)
        mkdirSync(dirname(dest), { recursive: true })
        durableReplaceSync(dest, file.content)
      }
      const manifest: ManagedManifest = {
        managedBy: 'cutroom-desktop',
        version: compiled.version,
        skillsSha256: compiled.skillsSha256,
        launcherPath: opts.launcherPath,
        installedAt: now,
      }
      writeManifest(p.pluginDir, manifest)
      // Migrate legacy bare mcp_config.json entry to avoid duplicate server name collision.
      if (hasJsonMcpServer(p.legacyMcpConfig).present) {
        setJsonMcpServer(p.legacyMcpConfig, false)
      }
      auth.authorizedHosts[id] = {
        installedAt: now,
        skillsSha256: compiled.skillsSha256,
        launcherPath: opts.launcherPath,
      }
    } else if (id === 'claude_code') {
      const p = hostPaths('claude_code', homeDir, platform)
      const { skillsSha256 } = compileExternalSkillsFiles(
        opts.skillsSourceDir,
        '',
      )
      setJsonMcpServer(
        p.mcpConfig,
        true,
        buildMcpServerEntry('local', opts.launcherPath, false),
      )
      writeManagedSkillsDir(p.skillsDir, opts.skillsSourceDir, {
        managedBy: 'cutroom-desktop',
        version: CUTROOM_PLUGIN_VERSION,
        skillsSha256,
        launcherPath: opts.launcherPath,
        installedAt: now,
      })
      auth.authorizedHosts[id] = {
        installedAt: now,
        skillsSha256,
        launcherPath: opts.launcherPath,
      }
    } else if (id === 'codex') {
      const p = hostPaths('codex', homeDir, platform)
      const { skillsSha256 } = compileExternalSkillsFiles(
        opts.skillsSourceDir,
        '',
      )
      setCodexTomlEntry(p.mcpConfig, true, opts.launcherPath)
      writeManagedSkillsDir(p.skillsDir, opts.skillsSourceDir, {
        managedBy: 'cutroom-desktop',
        version: CUTROOM_PLUGIN_VERSION,
        skillsSha256,
        launcherPath: opts.launcherPath,
        installedAt: now,
      })
      auth.authorizedHosts[id] = {
        installedAt: now,
        skillsSha256,
        launcherPath: opts.launcherPath,
      }
    } else if (id === 'cursor') {
      const p = hostPaths('cursor', homeDir, platform)
      const { skillsSha256 } = compileExternalSkillsFiles(
        opts.skillsSourceDir,
        '',
      )
      setJsonMcpServer(
        p.mcpConfig,
        true,
        buildMcpServerEntry('local', opts.launcherPath, false),
      )
      writeManagedSkillsDir(p.skillsDir, opts.skillsSourceDir, {
        managedBy: 'cutroom-desktop',
        version: CUTROOM_PLUGIN_VERSION,
        skillsSha256,
        launcherPath: opts.launcherPath,
        installedAt: now,
      })
      auth.authorizedHosts[id] = {
        installedAt: now,
        skillsSha256,
        launcherPath: opts.launcherPath,
      }
    } else if (id === 'claude_desktop') {
      const p = hostPaths('claude_desktop', homeDir, platform)
      const { skillsSha256 } = compileExternalSkillsFiles(
        opts.skillsSourceDir,
        '',
      )
      setJsonMcpServer(
        p.mcpConfig,
        true,
        buildMcpServerEntry('local', opts.launcherPath, false),
      )
      auth.authorizedHosts[id] = {
        installedAt: now,
        skillsSha256,
        launcherPath: opts.launcherPath,
      }
    }
  }

  saveAuthState(opts.stateRoot, auth)
  return listExternalAgentPlugins(opts)
}

export function uninstallExternalAgentPlugin(
  id: ExternalAgentPluginId,
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginsOverview {
  const homeDir = opts.homeDir ?? homedir()
  const platform = opts.platform ?? process.platform
  const auth = readAuthState(opts.stateRoot)

  if (id === 'antigravity') {
    const p = hostPaths('antigravity', homeDir, platform)
    if (existsSync(p.pluginDir) && readManifest(p.pluginDir)) {
      rmSync(p.pluginDir, { recursive: true, force: true })
    }
    if (hasJsonMcpServer(p.legacyMcpConfig).present) {
      setJsonMcpServer(p.legacyMcpConfig, false)
    }
  } else if (id === 'claude_code') {
    const p = hostPaths('claude_code', homeDir, platform)
    if (hasJsonMcpServer(p.mcpConfig).present) {
      setJsonMcpServer(p.mcpConfig, false)
    }
    removeManagedSkillsDir(p.skillsDir)
  } else if (id === 'codex') {
    const p = hostPaths('codex', homeDir, platform)
    if (inspectCodexTomlEntry(p.mcpConfig).present) {
      setCodexTomlEntry(p.mcpConfig, false, opts.launcherPath)
    }
    removeManagedSkillsDir(p.skillsDir)
  } else if (id === 'cursor') {
    const p = hostPaths('cursor', homeDir, platform)
    if (hasJsonMcpServer(p.mcpConfig).present) {
      setJsonMcpServer(p.mcpConfig, false)
    }
    removeManagedSkillsDir(p.skillsDir)
  } else if (id === 'claude_desktop') {
    const p = hostPaths('claude_desktop', homeDir, platform)
    if (hasJsonMcpServer(p.mcpConfig).present) {
      setJsonMcpServer(p.mcpConfig, false)
    }
  }

  delete auth.authorizedHosts[id]
  saveAuthState(opts.stateRoot, auth)
  return listExternalAgentPlugins(opts)
}

export function dismissExternalAgentPrompt(
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginsOverview {
  const auth = readAuthState(opts.stateRoot)
  auth.promptDismissedAt = new Date().toISOString()
  saveAuthState(opts.stateRoot, auth)
  return listExternalAgentPlugins(opts)
}

export function refreshAuthorizedExternalPlugins(
  opts: ExternalPluginInstallerOptions,
): ExternalAgentPluginId[] {
  const auth = readAuthState(opts.stateRoot)
  const authorizedIds = Object.keys(
    auth.authorizedHosts,
  ) as ExternalAgentPluginId[]
  const stale: ExternalAgentPluginId[] = []
  for (const id of authorizedIds) {
    const status = inspectExternalAgentPlugin(id, opts)
    if (status.installState === 'update_available') {
      stale.push(id)
    }
  }
  if (stale.length > 0) {
    installExternalAgentPlugins(stale, opts)
  }
  return stale
}
