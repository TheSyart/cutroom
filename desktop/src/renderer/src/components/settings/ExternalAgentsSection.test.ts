// @vitest-environment jsdom
import { createApp, h, nextTick, ref, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExternalAgentPluginsOverview } from '@emperor/core/api'
import { APP_CONTEXT_KEY } from '../../composables/useAppContext'
import ExternalAgentAuthModal from '../editing/ExternalAgentAuthModal.vue'
import ExternalAgentsSection from './ExternalAgentsSection.vue'
import { provideSettingsHeader } from './settingsHeader'

const {
  listExternalAgentPlugins,
  installExternalAgentPlugins,
  uninstallExternalAgentPlugin,
  dismissExternalAgentPrompt,
} = vi.hoisted(() => ({
  listExternalAgentPlugins: vi.fn(),
  installExternalAgentPlugins: vi.fn(),
  uninstallExternalAgentPlugin: vi.fn(),
  dismissExternalAgentPrompt: vi.fn(),
}))

vi.mock('../../api/model', () => ({
  listExternalAgentPlugins,
  installExternalAgentPlugins,
  uninstallExternalAgentPlugin,
  dismissExternalAgentPrompt,
}))

function makeOverview(
  override?: Partial<ExternalAgentPluginsOverview>,
): ExternalAgentPluginsOverview {
  return {
    pluginVersion: '0.2.1',
    skillsSha256: 'abc123',
    shouldPromptFirstRunAuth: true,
    promptDismissedAt: null,
    genericMcpConfigJson:
      '{\n  "mcpServers": {\n    "cutroom": {\n      "command": "npx"\n    }\n  }\n}\n',
    hosts: [
      {
        id: 'antigravity',
        title: 'Antigravity',
        clientDetected: true,
        installState: 'legacy_mcp_only',
        version: null,
        skillsCount: 8,
        supportsBundledSkills: true,
        targetPaths: ['~/.gemini/config/plugins/cutroom/'],
        components: ['plugin.json', '10 项 cutroom-* 技能'],
      },
      {
        id: 'claude_code',
        title: 'Claude Code',
        clientDetected: true,
        installState: 'update_available',
        version: '0.2.0',
        skillsCount: 8,
        supportsBundledSkills: true,
        targetPaths: ['~/.claude.json', '~/.claude/skills/cutroom-*'],
        components: ['mcpServers.cutroom', '10 项 cutroom-* 技能'],
      },
      {
        id: 'codex',
        title: 'Codex',
        clientDetected: true,
        installState: 'installed_marketplace',
        version: '0.2.1',
        skillsCount: 8,
        supportsBundledSkills: true,
        targetPaths: ['~/.codex/config.toml'],
        components: ['[mcp_servers.cutroom]'],
      },
      {
        id: 'cursor',
        title: 'Cursor',
        clientDetected: true,
        installState: 'installed_local',
        version: '0.2.1',
        skillsCount: 8,
        supportsBundledSkills: true,
        targetPaths: ['~/.cursor/mcp.json'],
        components: ['mcpServers.cutroom'],
      },
      {
        id: 'claude_desktop',
        title: 'Claude Desktop',
        clientDetected: false,
        installState: 'not_installed',
        version: null,
        skillsCount: 8,
        supportsBundledSkills: false,
        targetPaths: [
          '~/Library/Application Support/Claude/claude_desktop_config.json',
        ],
        components: ['mcpServers.cutroom'],
      },
    ],
    ...override,
  }
}

async function flush(): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

let container: HTMLDivElement | null = null
let app: App | null = null

beforeEach(() => {
  listExternalAgentPlugins.mockReset()
  installExternalAgentPlugins.mockReset()
  uninstallExternalAgentPlugin.mockReset()
  dismissExternalAgentPrompt.mockReset()
})

afterEach(() => {
  app?.unmount()
  app = null
  container?.remove()
  container = null
})

describe('ExternalAgentsSection & ExternalAgentAuthModal', () => {
  it('renders 5 hosts, expands disclosure without <details>, and triggers install/uninstall', async () => {
    const base = makeOverview()
    listExternalAgentPlugins.mockResolvedValue(base)
    installExternalAgentPlugins.mockResolvedValue(base)
    uninstallExternalAgentPlugin.mockResolvedValue(base)
    const showToast = vi.fn()

    container = document.createElement('div')
    document.body.append(container)
    app = createApp({
      setup() {
        provideSettingsHeader({ page: () => null, go: () => {} })
        return () => h(ExternalAgentsSection)
      },
    })
    app.provide(APP_CONTEXT_KEY, {
      boot: ref(null),
      showToast,
    } as never)
    app.mount(container)
    await flush()

    expect(container.querySelectorAll('[data-external-host]').length).toBe(5)
    expect(container.querySelector('details')).toBeNull()

    container
      .querySelector<HTMLButtonElement>(
        '[data-testid="expand-host-antigravity"]',
      )!
      .click()
    await flush()
    expect(
      container.querySelector('[data-testid="host-detail-antigravity"]')!
        .textContent,
    ).toContain('~/.gemini/config/plugins/cutroom/')

    container
      .querySelector<HTMLButtonElement>(
        '[data-testid="install-host-claude_code"]',
      )!
      .click()
    await flush()
    expect(installExternalAgentPlugins).toHaveBeenCalledWith({
      ids: ['claude_code'],
    })

    container
      .querySelector<HTMLButtonElement>(
        '[data-testid="uninstall-host-cursor"]',
      )!
      .click()
    await flush()
    expect(uninstallExternalAgentPlugin).toHaveBeenCalledWith({ id: 'cursor' })
  })

  it('pre-selects detected uninstalled hosts in auth modal, skips marketplace host, and supports batch install & dismiss', async () => {
    const base = makeOverview()
    installExternalAgentPlugins.mockResolvedValue(base)
    dismissExternalAgentPrompt.mockResolvedValue({
      ...base,
      shouldPromptFirstRunAuth: false,
      promptDismissedAt: '2026-12-11T00:00:00.000Z',
    })

    const open = ref(true)
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(() =>
      h(ExternalAgentAuthModal, {
        open: open.value,
        'onUpdate:open': (v: boolean) => {
          open.value = v
        },
        overview: base,
      }),
    )
    app.mount(container)
    await flush()

    // Marketplace-installed codex checkbox must be disabled
    const codexToggle = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="auth-toggle-codex"]',
    )!
    expect(codexToggle.disabled).toBe(true)

    // Batch install submits antigravity & claude_code (the two selectable detected hosts)
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-testid="external-auth-install"]',
      )!
      .click()
    await flush()
    expect(installExternalAgentPlugins).toHaveBeenCalledWith({
      ids: ['antigravity', 'claude_code'],
    })

    // Re-open and test dismiss
    open.value = true
    await flush()
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-testid="external-auth-dismiss"]',
      )!
      .click()
    await flush()
    expect(dismissExternalAgentPrompt).toHaveBeenCalledTimes(1)
  })
})
