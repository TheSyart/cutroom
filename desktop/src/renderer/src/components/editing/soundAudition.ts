import { shallowRef } from 'vue'

// Only one isolated file or clip audition may own the editor's audio output.
export const activeSoundAudition = shallowRef<symbol | null>(null)
