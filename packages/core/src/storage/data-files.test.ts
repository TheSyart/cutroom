// REL-03 card test 1: every persistent file of the inventory carries a
// version — written by the stores themselves on a new home, and stamped by
// migration 0-1 on a home an older Emperor left behind. FIX-08 (PL-10): the
// user's own mcp_config.json and hooks.json are not in the inventory and
// never carry an Emperor version.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { CoreApi } from '../api/core-api'
import { makeApi } from '../api/test-helpers'
import { saveModelEntry } from '../config/model-config'
import { runDataMigrations } from '../migrations/runner'
import { declaredVersion } from '../store/persistence'

import { DATA_FILES, USER_OWNED_FILES, inspectDataFiles } from './data-files'

const VIEW = { sessionId: null }
const apis: CoreApi[] = []
afterEach(async () => {
  await Promise.all(apis.splice(0).map((api) => api.close()))
})

/** The inventory files Core writes (vault and browser files are main's). */
const CORE_FILES = DATA_FILES.filter((file) => file.owner === 'core')

function byPathOf(home: string) {
  return Object.fromEntries(
    inspectDataFiles(home).map((state) => [state.path, state]),
  )
}

describe('the data file inventory', () => {
  it('names every file of the card, each with its version key', () => {
    expect(DATA_FILES.map((file) => file.path)).toEqual(
      expect.arrayContaining([
        'installation.json',
        'settings.json',
        'model_config.json',
        'scheduler/jobs.json',
        'computer-use/vault.json',
        'sessions/index.json',
        'browser/profiles.json',
        'browser/site-permissions.json',
        'browser/restorable.json',
        'browser/user-downloads.json',
        'browser/downloads/.index.json',
        'delegations/config.json',
        'delegations/consent.json',
      ]),
    )
    // The user's own files: Emperor neither versions nor migrates them.
    expect([...USER_OWNED_FILES].sort()).toEqual([
      'hooks.json',
      'mcp_config.json',
    ])
    for (const path of USER_OWNED_FILES)
      expect(DATA_FILES.map((file) => file.path)).not.toContain(path)
    for (const file of DATA_FILES) {
      expect(['version', 'schemaVersion']).toContain(file.key)
      expect(file.supported).toBeGreaterThanOrEqual(1)
      expect(file.label.length).toBeGreaterThan(0)
    }
  })

  it('every file the stores write on a new home carries a version (1)', async () => {
    const fixture = await makeApi()
    apis.push(fixture.api)
    const { api, stateRoot } = fixture

    await api.sessions.setDefaults({ permission: 'read-only' }, VIEW)
    await saveModelEntry(stateRoot, {
      provider: 'codex_cli',
      protocol: 'cli-bridge',
      authMode: 'external_cli',
      modelId: 'gpt-5.4',
      displayName: 'Scan',
      apiKey: null,
      apiBase: 'cli://codex',
      maxTokens: 65536,
      reasoningEffort: 'high',
      contextWindowTokens: 1_000_000,
    })
    api.sessions.create({ title: 'scan' })
    api.sessions.list()
    const states = inspectDataFiles(stateRoot)
    for (const file of CORE_FILES.filter((file) =>
      [
        'installation.json',
        'cutroom.config.json',
        'sessions/index.json',
      ].includes(file.path),
    )) {
      const path = join(stateRoot, file.path)
      expect(existsSync(path), file.path).toBe(true)
      const value = JSON.parse(readFileSync(path, 'utf8')) as unknown
      expect(declaredVersion(value, file.key), file.path).toBe(file.supported)
      expect(
        states.find((state) => state.path === file.path),
        file.path,
      ).toMatchObject({ state: 'ok', version: file.supported })
    }
  })

  it('migration 0-1 versions what an older Emperor left (1)', () => {
    const home = join(mkdtempSync(join(tmpdir(), 'emperor-scan-old-')), 'home')
    mkdirSync(join(home, 'scheduler'), { recursive: true })
    writeFileSync(join(home, 'settings.json'), '{}')
    writeFileSync(join(home, 'mcp_config.json'), '{"servers": {}}')
    writeFileSync(join(home, 'hooks.json'), '{"Stop": []}')
    writeFileSync(
      join(home, 'scheduler', 'jobs.json'),
      '{"version": 1, "jobs": []}',
    )
    expect(
      inspectDataFiles(home)
        .filter((state) => state.state === 'unversioned')
        .map((state) => state.path)
        .sort(),
    ).toEqual(['settings.json'])

    runDataMigrations({ home })

    const states = inspectDataFiles(home)
    expect(states.filter((state) => state.state !== 'ok')).toEqual([])
    expect(states.map((state) => state.path).sort()).toEqual([
      'scheduler/jobs.json',
      'settings.json',
    ])
    expect(readFileSync(join(home, 'mcp_config.json'), 'utf8')).toBe(
      '{"servers": {}}',
    )
    expect(readFileSync(join(home, 'hooks.json'), 'utf8')).toBe('{"Stop": []}')
  })

  it('tells a newer, an unreadable and an unversioned file apart', () => {
    const home = mkdtempSync(join(tmpdir(), 'emperor-scan-states-'))
    writeFileSync(join(home, 'settings.json'), '{"version": 4}')
    writeFileSync(join(home, 'model_config.json'), '{"schemaVersion": 2,')
    writeFileSync(join(home, 'mcp_config.json'), '{"servers": {}}')
    const byPath = byPathOf(home)
    expect(byPath['settings.json']).toMatchObject({
      state: 'newer',
      version: 4,
      supported: 1,
    })
    expect(byPath['model_config.json']).toMatchObject({ state: 'unreadable' })
    mkdirSync(join(home, 'scheduler'))
    writeFileSync(join(home, 'scheduler', 'jobs.json'), '{"jobs": []}')
    expect(byPathOf(home)['scheduler/jobs.json']).toMatchObject({
      state: 'unversioned',
      version: null,
    })
    // The user's own files are never reported, whatever they say.
    writeFileSync(join(home, 'hooks.json'), '{"version": 7, "hooks": {}}')
    expect(byPathOf(home)['mcp_config.json']).toBeUndefined()
    expect(byPathOf(home)['hooks.json']).toBeUndefined()
  })
})
