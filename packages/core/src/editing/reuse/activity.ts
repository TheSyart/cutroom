import type { DatabaseSync } from 'node:sqlite'
import type { VideoProject } from '../types'
import type { Ref } from './contracts'
import { catalogEntries } from './index'
import { recordOutcome } from './history'
import { extract } from './extract'

const catalog = new Map(catalogEntries.map((item) => [item.ref.id, item.ref]))
export function ensureActivity(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS activity(
    owner TEXT, kind TEXT, scope TEXT, id TEXT, version TEXT,
    shown INTEGER DEFAULT 0, inspected INTEGER DEFAULT 0,
    adapted INTEGER DEFAULT 0, applied INTEGER DEFAULT 0,
    delivered INTEGER DEFAULT 0, collected INTEGER DEFAULT 0,
    PRIMARY KEY(owner,kind,scope,id,version))`)
}

export function mark(
  db: DatabaseSync,
  owner: string,
  ref: Ref,
  event:
    'shown' | 'inspected' | 'adapted' | 'applied' | 'delivered' | 'collected',
) {
  db.prepare(
    `INSERT INTO activity(owner,kind,scope,id,version,${event}) VALUES (?,?,?,?,?,1)
    ON CONFLICT(owner,kind,scope,id,version) DO UPDATE SET ${event}=1`,
  ).run(owner, ref.kind, ref.scope, ref.id, ref.version)
}
// The durable ledger remembers visits and exports. Read active placements
// from the accepted snapshot even when the background library worker has
// not caught up (or the host has no worker). A read never changes rankings.
export function readActivity(
  db: DatabaseSync,
  owner: string,
  id?: string,
  accepted?: VideoProject,
) {
  const recent = db
    .prepare(
      'SELECT kind,scope,id,version,shown,inspected,adapted,applied,delivered,collected FROM activity WHERE owner=? AND (? IS NULL OR id=?) ORDER BY rowid DESC LIMIT 100',
    )
    .all(owner, id ?? null, id ?? null)
  if (!accepted) return recent
  const live = placements(accepted)
  const current = db.prepare(
    'SELECT shown,inspected,delivered,collected FROM activity WHERE owner=? AND kind=? AND scope=? AND id=? AND version=?',
  )
  const active = []
  for (const { ref, adapted } of live.values()) {
    if (id !== undefined && ref.id !== id) continue
    const history = current.get(owner, ref.kind, ref.scope, ref.id, ref.version)
    active.push({
      ...ref,
      ...(history ?? { shown: 0, inspected: 0, delivered: 0, collected: 0 }),
      applied: 1,
      adapted: Number(adapted),
    })
    if (active.length >= 100) return active
  }
  for (const row of recent) {
    if (live.has(identity(row))) continue
    active.push({ ...row, applied: 0, adapted: 0 })
    if (active.length >= 100) break
  }
  return active
}

function identity(ref: {
  kind?: unknown
  scope?: unknown
  id?: unknown
  version?: unknown
}) {
  return JSON.stringify([ref.kind, ref.scope, ref.id, ref.version])
}

// A single reference can be used both directly and as a design input.
function placements(project: VideoProject) {
  const used = new Map<string, { ref: Ref; adapted: boolean }>()
  function record(ref: Ref | undefined, adapted: boolean) {
    if (!ref || ref.scope === 'online') return
    const key = identity(ref)
    if (adapted || !used.has(key)) used.set(key, { ref, adapted })
  }
  const clips = new Map((project.clips ?? []).map((c) => [c.id, c.assetId]))
  const assets = new Set(clips.values())
  for (const s of project.motionScenes ?? []) {
    const extracted = extract(s)
    if (extracted.status === 'preset' || extracted.status === 'adopted')
      record(catalog.get(extracted.id), false)
    for (const ref of s.designBrief?.references ?? []) record(ref, true)
    for (const id of s.designBrief?.referenceIds ?? []) {
      // Older projects only carry IDs. Never relabel a pinned old version.
      if (!s.designBrief?.references?.some((r) => r.id === id))
        record(catalog.get(id), true)
    }
    for (const a of s.assets ?? []) assets.add(a.assetId)
  }
  for (const pilot of project.production?.pilots ?? []) {
    if (!pilot.clipId || clips.get(pilot.clipId) !== 'take-' + pilot.sha256)
      continue
    for (const ref of pilot.references ?? []) record(ref, true)
  }
  for (const a of project.assets ?? []) {
    if (!a.libraryResourceId || !assets.has(a.id)) continue
    record(
      {
        kind: a.kind,
        scope: 'personal',
        id: a.libraryResourceId,
        version: a.libraryResourceId,
      },
      false,
    )
  }
  return used
}

// Current placement follows undo. A past delivery remains a historical fact.
export function reconcileActivity(
  db: DatabaseSync,
  owner: string,
  project: VideoProject,
  exported = false,
) {
  if (!exported)
    db.prepare(
      'UPDATE activity SET adapted=0,applied=0 WHERE owner=? AND (adapted=1 OR applied=1)',
    ).run(owner)
  const used = placements(project)
  for (const { ref, adapted } of used.values()) {
    if (exported) mark(db, owner, ref, 'delivered')
    else {
      mark(db, owner, ref, 'applied')
      if (adapted) mark(db, owner, ref, 'adapted')
      if (
        ref.scope === 'builtin' &&
        catalog.get(ref.id)?.version === ref.version
      )
        recordOutcome(db, owner, ref.version, true)
    }
  }
  return Array.from(used.values(), (e) => e.ref)
}
