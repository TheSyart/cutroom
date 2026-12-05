import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'

const desktopRoot = resolve(__dirname, '..', '..')
const budgetScript = join(desktopRoot, 'scripts/check-renderer-budgets.mjs')
const temporaryRoots: string[] = []

afterEach(() => {
  for (const root of temporaryRoots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

describe('renderer bundle budget', () => {
  it('is part of the Desktop build contract', () => {
    const packageJson = JSON.parse(
      readFileSync(join(desktopRoot, 'package.json'), 'utf8'),
    ) as { scripts?: Record<string, string> }

    expect(packageJson.scripts?.['bundle:budget']).toBe(
      'node scripts/check-renderer-budgets.mjs',
    )
    expect(packageJson.scripts?.build).toContain('npm run bundle:budget')
  })

  it('reports the baseline metrics for a built fixture', () => {
    const fixture = createFixture({ editorPageBytes: 18 })
    const result = runBudget(fixture.root, fixture.config)

    expect(result.status).toBe(0)
    expect(result.stdout).toContain('"mainJsBytes": 12')
    expect(result.stdout).toContain('"initialJsBytes": 14')
    expect(result.stdout).toContain('"editorPageJsBytes": 18')
    expect(result.stdout).toContain('"globalCssBytes": 16')
    expect(result.stdout).toContain('"largestImageBytes": 20')
  })

  it('fails the build when a metric exceeds its configured limit', () => {
    const fixture = createFixture({ editorPageBytes: 21 })
    const result = runBudget(fixture.root, fixture.config)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('editorPageJsBytes')
    expect(result.stderr).toContain('21 > 20')
  })
  it('identifies the independent dock chunk and rejects a missing or oversized artifact', () => {
    const fixture = createFixture({ editorPageBytes: 18 })
    const dock = 'renderer/assets/EditorAgentDock-hash.js'
    const path = join(fixture.root, dock)
    const report = JSON.parse(runBudget(fixture.root, fixture.config).stdout)
    expect(report.artifacts.editorAgentDockJsBytes).toEqual([
      { path: dock, bytes: 17 },
    ])
    writeBytes(path, 21)
    const oversized = runBudget(fixture.root, fixture.config)
    expect(oversized.status).toBe(1)
    expect(oversized.stderr).toContain('editorAgentDockJsBytes: 21 > 20')
    rmSync(path)
    const missing = runBudget(fixture.root, fixture.config)
    expect(missing.status).toBe(1)
    expect(missing.stderr).toContain(
      'expected one EditorAgentDock JavaScript chunk, found 0',
    )
  })

  it('requires a new budget when the statically owned tree is split out of EditorPage', () => {
    const fixture = createFixture({ editorPageBytes: 18 })
    writeBytes(
      join(fixture.root, 'renderer/assets/FilmStructureTree-hash.js'),
      8,
    )
    const result = runBudget(fixture.root, fixture.config)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(
      'FilmStructureTree now has a separate chunk',
    )
  })
})

function createFixture({ editorPageBytes }: { editorPageBytes: number }): {
  root: string
  config: string
} {
  const root = mkdtempSync(join(tmpdir(), 'emperor-renderer-budget-'))
  temporaryRoots.push(root)
  const main = join(root, 'main')
  const renderer = join(root, 'renderer')
  const assets = join(renderer, 'assets')
  mkdirSync(main, { recursive: true })
  mkdirSync(assets, { recursive: true })
  writeBytes(join(main, 'index.js'), 12)
  writeBytes(join(assets, 'index-entry.js'), 14)
  writeBytes(join(assets, 'EditorPage-hash.js'), editorPageBytes)
  writeBytes(join(assets, 'EditorAgentDock-hash.js'), 17)
  writeBytes(join(assets, 'index-style.css'), 16)
  writeBytes(join(assets, 'hero.png'), 20)
  writeFileSync(
    join(renderer, 'index.html'),
    '<script type="module" src="./assets/index-entry.js"></script>\n' +
      '<link rel="stylesheet" href="./assets/index-style.css">',
  )
  const config = join(root, 'renderer-budgets.json')
  writeFileSync(
    config,
    JSON.stringify({
      schemaVersion: 2,
      baseline: {
        mainJsBytes: 12,
        initialJsBytes: 14,
        editorPageJsBytes: 18,
        editorAgentDockJsBytes: 17,
        globalCssBytes: 16,
        largestImageBytes: 20,
      },
      limits: {
        mainJsBytes: 20,
        initialJsBytes: 20,
        editorPageJsBytes: 20,
        editorAgentDockJsBytes: 20,
        globalCssBytes: 20,
        largestImageBytes: 20,
      },
    }),
  )
  return { root, config }
}

function runBudget(root: string, config: string) {
  return spawnSync(
    process.execPath,
    [budgetScript, '--out-dir', root, '--config', config],
    { encoding: 'utf8' },
  )
}

function writeBytes(path: string, count: number): void {
  writeFileSync(path, 'x'.repeat(count))
}
