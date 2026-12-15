import { describe, it, expect } from 'vitest'
import { initialFilm, filmKey } from './launchFilm'
function memory() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v)
    },
  }
}
describe('only new users play the welcome film', () => {
  it.each(['zh', 'en'] as const)('once in %s', (locale) => {
    const s = memory()
    expect(initialFilm(locale, false, s)).toBe(locale)
    expect(s.getItem(filmKey)).toBe('started')
    expect(initialFilm(locale, false, s)).toBe('daily')
  })
  it.each([
    'cutroom:onboarding-tour-v1',
    'video-edit-agent:recent-projects',
    'video-edit-agent:hidden-recent-projects',
    filmKey,
  ])('preserves %s', (key) => {
    const s = memory()
    s.setItem(key, 'done')
    expect(initialFilm('zh', false, s)).toBe('daily')
    expect(s.getItem(key)).toBe('done')
  })
  it('honours old profiles without storage, reduced motion and storage failures', () => {
    const s = memory()
    expect(initialFilm(undefined, false, s)).toBe('daily')
    expect(initialFilm('en', true, s)).toBeNull()
    expect(
      initialFilm('en', false, {
        ...s,
        getItem: () => {
          throw Error()
        },
      }),
    ).toBeNull()
  })
})
