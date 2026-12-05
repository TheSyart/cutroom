/**
 * REL-03 in main/index.ts, held by its source (the e2e drives the real
 * thing): a scheduled restore is applied before the Emperor Home is
 * bootstrapped and Core starts; pending data migrations run after the
 * bootstrap; 备份与恢复 is registered behind the trusted-window check and
 * loads its code only when asked.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const entry = readFileSync(resolve(__dirname, 'index.ts'), 'utf8')

function indexOf(source: string, snippet: string, from = 0): number {
  const at = source.indexOf(snippet, from)
  if (at < 0) throw new Error(`desktop entry or startup lacks ${snippet}`)
  return at
}

describe('备份与恢复 and data versions in main (REL-03)', () => {
  it('restores, bootstraps, migrates, then starts Core — in that order', () => {
    const startup = readFileSync(
      resolve(__dirname, 'desktop-startup.ts'),
      'utf8',
    )
    const lock = indexOf(
      entry,
      'stateDirectoryLock = acquireStateDirectoryLock(',
    )
    const wired = indexOf(entry, 'const startup = createDesktopStartup(', lock)
    const ready = indexOf(entry, 'app.whenReady()', wired)
    indexOf(entry, 'return startup.startRuntime()', ready)
    const restore = indexOf(startup, 'await applyPendingHomeRestore(')
    const prepare = indexOf(startup, 'prepareMainRuntime(runtime', restore)
    const migrate = indexOf(startup, 'await runPendingDataMigrations(', prepare)
    const core = indexOf(startup, 'coreApi = await createCoreHost(', migrate)
    expect(restore).toBeLessThan(prepare)
    expect(prepare).toBeLessThan(migrate)
    expect(migrate).toBeLessThan(core)
  })

  it('publishes the profile before Chromium, logs, and Core can create data', () => {
    const lock = indexOf(
      entry,
      'stateDirectoryLock = acquireStateDirectoryLock(',
    )
    const migrate = indexOf(
      entry,
      'migrateCutroomProfile(config.stateRoot, previousProfile)',
      lock,
    )
    for (const writer of [
      "app.setPath('userData'",
      "app.setPath('sessionData'",
      'claimSingleInstance(',
      'app.setAppLogsPath(',
      'startCrashReporting(',
      'app.whenReady()',
    ])
      expect(migrate).toBeLessThan(indexOf(entry, writer))
  })
})
