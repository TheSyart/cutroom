import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { compileExternalPluginBundle } from './external-plugin-compiler'
import {
  dismissExternalAgentPrompt,
  installExternalAgentPlugins,
  listExternalAgentPlugins,
  refreshAuthorizedExternalPlugins,
  uninstallExternalAgentPlugin,
} from './external-plugin-installer'

const temps: string[] = []

function makeSandbox() {
  const root = mkdtempSync(join(tmpdir(), 'cutroom-ext-plugin-'))
  temps.push(root)
  const homeDir = join(root, 'home')
  const stateRoot = join(root, 'state')
  mkdirSync(homeDir, { recursive: true })
  mkdirSync(stateRoot, { recursive: true })
  return { root, homeDir, stateRoot }
}

afterEach(() => {
  while (temps.length) {
    const dir = temps.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('external-plugin-compiler & installer', () => {
  it('compiles all 10 namespaced cutroom-* skills and valid manifests for marketplace mode', () => {
    const agy = compileExternalPluginBundle({
      target: 'antigravity',
      mode: 'marketplace',
    })
    expect(agy.skillNames).toHaveLength(10)
    expect(agy.skillNames).toContain('cutroom-motion-director')
    expect(agy.skillNames).toContain('cutroom-camera-and-transitions')
    const pluginJson = JSON.parse(
      agy.files.find((f) => f.relativePath === 'plugin.json')!.content,
    )
    expect(pluginJson.name).toBe('cutroom')
    expect(pluginJson.displayName).toBe('Cutroom')
    expect(pluginJson.logo).toBe('assets/logo.svg')
    expect(pluginJson.suggestedPrompts).toHaveLength(3)
    const logoSvg = agy.files.find(
      (f) => f.relativePath === 'assets/logo.svg',
    )!.content
    expect(logoSvg).toContain('fill="currentColor"')
    expect(logoSvg).toContain('prefers-color-scheme:dark')
    expect(logoSvg).not.toContain('#6E6BFF')
    expect(logoSvg).not.toContain('#C38A42')

    const mcpJson = JSON.parse(
      agy.files.find((f) => f.relativePath === 'mcp_config.json')!.content,
    )
    expect(mcpJson.mcpServers.cutroom.command).toBe('npx')
    expect(mcpJson.mcpServers.cutroom.args).toContain('--bootstrap')

    const motionMd = agy.files.find(
      (f) => f.relativePath === 'skills/cutroom-motion-director/SKILL.md',
    )!.content
    expect(motionMd).toContain('name: cutroom-motion-director')
    expect(motionMd).toContain('External MCP Execution Contract')
    expect(motionMd).toContain('cutroom_skill({ action: "read"')
    expect(motionMd).not.toMatch(/skill\("motion-director",\s*reference=/)
  })

  it('installs Antigravity plugin, migrates legacy mcp_config.json, preserves config.json, and skips marketplace duplicate', () => {
    const { homeDir, stateRoot } = makeSandbox()
    const geminiCfgDir = join(homeDir, '.gemini', 'config')
    mkdirSync(geminiCfgDir, { recursive: true })
    const legacyMcpPath = join(geminiCfgDir, 'mcp_config.json')
    writeFileSync(
      legacyMcpPath,
      JSON.stringify({
        mcpServers: {
          cutroom: { command: '/old/cutroom-mcp', args: [] },
          other: { command: '/usr/bin/other', args: [] },
        },
      }),
    )
    const privateCfgPath = join(geminiCfgDir, 'config.json')
    writeFileSync(
      privateCfgPath,
      JSON.stringify({ userSettings: { keep: true } }),
    )

    const opts = {
      homeDir,
      stateRoot,
      launcherPath: '/opt/cutroom/bin/cutroom-mcp',
      hasExecutable: () => false,
    }

    const before = listExternalAgentPlugins(opts)
    expect(before.shouldPromptFirstRunAuth).toBe(true)
    const agyBefore = before.hosts.find((h) => h.id === 'antigravity')!
    expect(agyBefore.clientDetected).toBe(true)
    expect(agyBefore.installState).toBe('legacy_mcp_only')

    const after = installExternalAgentPlugins(['antigravity'], opts)
    const agyAfter = after.hosts.find((h) => h.id === 'antigravity')!
    expect(agyAfter.installState).toBe('installed_local')
    expect(after.shouldPromptFirstRunAuth).toBe(false)

    // Legacy cutroom entry removed while sibling server preserved
    const migratedMcp = JSON.parse(readFileSync(legacyMcpPath, 'utf8'))
    expect(migratedMcp.mcpServers.cutroom).toBeUndefined()
    expect(migratedMcp.mcpServers.other.command).toBe('/usr/bin/other')
    // Private config.json never touched
    expect(JSON.parse(readFileSync(privateCfgPath, 'utf8'))).toEqual({
      userSettings: { keep: true },
    })

    // Uninstall leaves zero plugin residue
    const uninstalled = uninstallExternalAgentPlugin('antigravity', opts)
    expect(
      uninstalled.hosts.find((h) => h.id === 'antigravity')!.installState,
    ).toBe('not_installed')
    expect(existsSync(join(geminiCfgDir, 'plugins', 'cutroom'))).toBe(false)

    // Simulate marketplace-installed plugin (no .cutroom-manifest.json) -> deduplicated!
    const marketDir = join(geminiCfgDir, 'plugins', '-123456789')
    mkdirSync(marketDir, { recursive: true })
    writeFileSync(
      join(marketDir, 'plugin.json'),
      JSON.stringify({ name: 'cutroom', version: '0.9.0' }),
    )
    const withMarket = listExternalAgentPlugins(opts)
    expect(
      withMarket.hosts.find((h) => h.id === 'antigravity')!.installState,
    ).toBe('installed_marketplace')
    installExternalAgentPlugins(['antigravity'], opts)
    expect(existsSync(join(geminiCfgDir, 'plugins', 'cutroom'))).toBe(false)
  })

  it('installs Codex/Claude/Cursor/ClaudeDesktop safely without overwriting user video-cover skill, supports hot refresh and prompt dismiss', () => {
    const { homeDir, stateRoot } = makeSandbox()
    // Pre-existing user skill in ~/.codex/skills/video-cover MUST remain untouched!
    const userCoverDir = join(homeDir, '.codex', 'skills', 'video-cover')
    mkdirSync(userCoverDir, { recursive: true })
    writeFileSync(join(userCoverDir, 'SKILL.md'), '# My Custom Cover Skill\n')
    mkdirSync(join(homeDir, '.claude'), { recursive: true })
    mkdirSync(join(homeDir, '.cursor'), { recursive: true })
    mkdirSync(join(homeDir, 'Library', 'Application Support', 'Claude'), {
      recursive: true,
    })

    const opts = {
      homeDir,
      stateRoot,
      launcherPath: '/opt/cutroom/bin/cutroom-mcp',
      platform: 'darwin' as const,
      hasExecutable: () => false,
    }

    const dismissed = dismissExternalAgentPrompt(opts)
    expect(dismissed.shouldPromptFirstRunAuth).toBe(false)
    expect(dismissed.promptDismissedAt).not.toBeNull()

    const installed = installExternalAgentPlugins(
      ['claude_code', 'codex', 'cursor', 'claude_desktop'],
      opts,
    )
    for (const id of [
      'claude_code',
      'codex',
      'cursor',
      'claude_desktop',
    ] as const) {
      expect(installed.hosts.find((h) => h.id === id)!.installState).toBe(
        'installed_local',
      )
    }

    // User's own video-cover skill is completely preserved
    expect(readFileSync(join(userCoverDir, 'SKILL.md'), 'utf8')).toBe(
      '# My Custom Cover Skill\n',
    )
    expect(
      existsSync(
        join(homeDir, '.codex', 'skills', 'cutroom-video-cover', 'SKILL.md'),
      ),
    ).toBe(true)

    // Hot refresh triggers when launcherPath changes
    const updatedOpts = {
      ...opts,
      launcherPath: '/opt/cutroom-v2/bin/cutroom-mcp',
    }
    expect(
      listExternalAgentPlugins(updatedOpts).hosts.find((h) => h.id === 'codex')!
        .installState,
    ).toBe('update_available')
    const refreshed = refreshAuthorizedExternalPlugins(updatedOpts)
    expect(refreshed).toContain('codex')
    expect(
      listExternalAgentPlugins(updatedOpts).hosts.find((h) => h.id === 'codex')!
        .installState,
    ).toBe('installed_local')

    // Uninstall removes only cutroom-* managed skills, leaving user's video-cover intact
    uninstallExternalAgentPlugin('codex', updatedOpts)
    expect(
      existsSync(join(homeDir, '.codex', 'skills', 'cutroom-video-cover')),
    ).toBe(false)
    expect(readFileSync(join(userCoverDir, 'SKILL.md'), 'utf8')).toBe(
      '# My Custom Cover Skill\n',
    )
  })
})

it('upgrades authorized partial inventories and preserves unmanaged names on refresh and explicit install', () => {
  const { homeDir, stateRoot } = makeSandbox()
  const opts = {
    homeDir,
    stateRoot,
    launcherPath: '/opt/cutroom/bin/cutroom-mcp',
    platform: 'darwin' as const,
    hasExecutable: () => false,
  }
  const hosts = ['codex', 'claude_code', 'cursor'] as const
  installExternalAgentPlugins(hosts, opts)
  for (const root of ['.codex', '.claude', '.cursor']) {
    for (const name of ['cutroom-script-writer', 'cutroom-concept-explainer']) {
      rmSync(join(homeDir, root, 'skills', name), { recursive: true })
    }
  }
  const dir = join(homeDir, '.cursor', 'skills', 'cutroom-script-writer')
  mkdirSync(dir)
  writeFileSync(join(dir, 'SKILL.md'), 'my own skill')
  expect(refreshAuthorizedExternalPlugins(opts)).toEqual([
    'codex',
    'claude_code',
  ])
  expect(refreshAuthorizedExternalPlugins(opts)).toEqual([])
  expect(() => installExternalAgentPlugins(['cursor'], opts)).toThrow(/非托管/)
  expect(readFileSync(join(dir, 'SKILL.md'), 'utf8')).toEqual('my own skill')
  for (const id of ['codex', 'claude_code']) {
    expect(
      listExternalAgentPlugins(opts).hosts.find((h) => h.id === id)
        ?.installState,
    ).toBe('installed_local')
  }
})
