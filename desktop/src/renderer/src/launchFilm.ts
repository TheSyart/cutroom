export const filmKey = 'cutroom:welcome-film-v1'
export type FilmLocale = 'zh' | 'en'
export type FilmKind = FilmLocale | 'daily' | null

export const launchFilmLabels = {
  zh: { sound: '开启声音', mute: '静音', skip: '跳过' },
  en: { sound: 'Sound on', mute: 'Mute', skip: 'Skip' },
} as const

export function initialFilm(
  locale: FilmLocale | undefined,
  reduced: boolean,
  storage: Pick<Storage, 'getItem' | 'setItem'>,
): FilmKind {
  if (reduced) return null
  if (!locale) return 'daily'
  try {
    for (const key of [
      filmKey,
      'cutroom:onboarding-tour-v1',
      'video-edit-agent:recent-projects',
      'video-edit-agent:hidden-recent-projects',
    ]) {
      if (storage.getItem(key) !== null) return 'daily'
    }
    storage.setItem(filmKey, 'started')
    return locale
  } catch {
    return null
  }
}
