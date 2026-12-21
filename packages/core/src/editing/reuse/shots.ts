import records from './shots.json'
import type { Entry } from './contracts'

// Shared with the renderer and both skill hosts. The studies are explanatory,
// not insertable media or camera curves that happen to fit every source.
export const shotEntries: Entry[] = records.map((s) => ({
  ref: { id: s.id, scope: 'builtin', version: s.version, kind: 'shot' },
  familyId: s.id,
  label: s.name,
  category: s.category,
  purpose: s.purpose,
  technique: s.technique,
  medium: s.medium,
  terms: [
    s.english,
    s.guide,
    s.move,
    s.use,
    s.check,
    s.category,
    s.technique,
    s.purpose,
    s.medium,
  ].join(' '),
  tags: [s.english, s.purpose, s.technique, s.medium],
  desc: s.move,
  fit: s.use,
  actions: s.guide,
  useHint: s.check,
  reference: 'references/shot-library.md#' + s.id,
  engine: s.spatial ? 'camera' : 'composition',
  editable: false,
  access: 'reference_only',
}))
