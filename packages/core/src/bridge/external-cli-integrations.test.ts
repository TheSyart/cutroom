import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import {
  inspectExternalCliMcp,
  updateCodexToml,
} from './external-cli-integrations'

it('round-trips escaped Codex launcher paths without rewriting other server entries', () => {
  const home = mkdtempSync(join(tmpdir(), 'cutroom-codex-'))
  try {
    const launcher = 'C:\\folder "test"\\cutroom'
    const { configPath } = inspectExternalCliMcp('codex_cli', launcher, home)
    updateCodexToml(configPath, true, launcher)
    const other = '[mcp_servers.other]\ncommand = "other"\n'
    writeFileSync(configPath, readFileSync(configPath, 'utf8') + other)
    for (let i = 0; i < 2; i++) updateCodexToml(configPath, true, launcher)
    expect(inspectExternalCliMcp('codex_cli', launcher, home)).toMatchObject({
      connected: true,
      outdated: false,
    })
    expect(inspectExternalCliMcp('codex_cli', 'changed', home).outdated).toBe(
      true,
    )
    expect(
      readFileSync(configPath, 'utf8').match(/\[mcp_servers\.cutroom\]/g),
    ).toHaveLength(1)
    updateCodexToml(configPath, false, launcher)
    expect(readFileSync(configPath, 'utf8')).toBe(other)
    expect(inspectExternalCliMcp('codex_cli', launcher, home).connected).toBe(
      false,
    )
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
