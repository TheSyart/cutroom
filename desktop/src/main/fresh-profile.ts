import { readdirSync } from 'node:fs'

// Take the snapshot after migration but before Electron creates its user data.
// Even a partial profile is enough reason to avoid a new-user movie.
export function isFreshProfile(root: string): boolean {
  try {
    return readdirSync(root).every((entry) => entry === '.DS_Store')
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT'
  }
}
