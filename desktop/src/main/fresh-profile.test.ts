import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isFreshProfile } from './fresh-profile'
describe('first launch, before Chromium initializes', () => {
  it('distinguishes missing and empty roots from previous, migrated and unreadable roots', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-fresh-test-'))
    try {
      const root = join(dir, 'data')
      expect(isFreshProfile(root)).toBe(true)
      mkdirSync(root)
      expect(isFreshProfile(root)).toBe(true)
      for (const name of [
        'electron-user-data',
        'memory',
        'projects',
        'installation.json',
        '.cutroom-profile-v1.json',
      ]) {
        const file = join(root, name)
        writeFileSync(file, '')
        expect(isFreshProfile(root)).toBe(false)
        expect(isFreshProfile(file)).toBe(false)
        rmSync(file)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
