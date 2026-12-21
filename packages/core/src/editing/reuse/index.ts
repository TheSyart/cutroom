import { MOTION_FPS } from '../motion-constants'
import { portFor } from './ports'
import { recipes, hash, recipeFrames } from './recipe'
import type { Entry } from './contracts'
import { createRequire } from 'node:module'
import { shotEntries } from './shots'
import { mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
export const SCENE_PRESETS = [
  '开场钩子',
  '概念讲解',
  '数据对比',
  '代码与界面',
  '流程与时间线',
  '字效与金句',
  '转场与镜头',
  '情绪与氛围',
  '东方国风',
  '机械与3D',
  '角色与叙事',
] as const
export function craftTierOf(
  r: {
    id: string
    crafted?: boolean
    body?: string
  },
  hasLocalPort: boolean,
): 'full_port' | 'full_source' | 'crafted' | 'style_guide' {
  if (hasLocalPort) return 'full_port'
  if (r.crafted) return 'crafted'
  if ((r.body?.length ?? 0) >= 3500) return 'full_source'
  return 'style_guide'
}
export const builtin: Entry[] = [...recipes.values()].map((r) => {
  const scenes = Array.isArray(r.scenes) ? r.scenes : []
  const useHint = typeof r.useHint === 'string' ? r.useHint : undefined
  const hasLocalPort = Boolean(portFor(r.id))
  const sourceFile =
    typeof (r as { sourceFile?: string }).sourceFile === 'string'
      ? (r as { sourceFile?: string }).sourceFile!
      : 'references/draw.md'
  const craftTier = craftTierOf(
    r as { id: string; crafted?: boolean; body?: string },
    hasLocalPort,
  )
  return {
    ref: { id: r.id, kind: 'recipe', scope: 'builtin', version: r.version },
    familyId: r.familyId,
    label: r.name,
    category: r.category,
    desc: r.desc,
    fit: r.fit,
    tags: r.tags,
    scenes,
    ...(useHint ? { useHint } : {}),
    reference: r.ref,
    sourceRef: sourceFile + '#' + r.id,
    hasLocalPort,
    craftTier,
    terms: [
      r.category,
      r.desc,
      r.fit,
      r.familyName,
      r.variant,
      ...r.tags,
      ...scenes,
      useHint ?? '',
    ].join(' '),
    actions: r.events.join(' '),
    durationMs: Math.round((recipeFrames(r.id) * 1000) / MOTION_FPS),
    engine: r.gl ? 'webgl' : 'canvas',
    editable: true,
    ...(r.id === 'EV1'
      ? { purpose: '强调细节', medium: '三维 / 实拍' }
      : r.id === 'EV2'
        ? { purpose: '建立联系', medium: '分层二维' }
        : {}),
    access: r.referenceOnly ? 'reference_only' : 'ready',
  }
})
export const catalogEntries = [...builtin, ...shotEntries]
export function database<T>(
  root: string,
  name: 'index' | 'ledger',
  fn: (db: DatabaseSync) => T,
) {
  mkdirSync(root, { recursive: true, mode: 0o700 })
  const sqlite = createRequire(join(root, 'host.cjs'))(
    'node:sqlite',
  ) as typeof import('node:sqlite')
  const db = new sqlite.DatabaseSync(join(root, name + '.sqlite'))
  try {
    db.exec('PRAGMA busy_timeout=1500; PRAGMA journal_mode=WAL;')
    return fn(db)
  } finally {
    db.close()
  }
}
// Derived data is replaceable. No project objects, private terms or review proofs here.
const compiled = new Map(catalogEntries.map((e) => [e, JSON.stringify(e)]))
const projected = new Map<
  string,
  { signature: string; stamp: string; revision: string }
>()
function stamp(root: string) {
  const info = statSync(join(root, 'index.sqlite'), { throwIfNoEntry: false })
  return info ? [info.ino, info.size, info.mtimeMs, info.ctimeMs].join(':') : ''
}
const staticDigest = hash(JSON.stringify([...compiled.values()]))
export function refresh(root: string, changes: Entry[]) {
  const included = changes.filter(
    (e) =>
      e.ref.scope === 'builtin' ||
      (e.ref.scope === 'personal' && e.access === 'ready'),
  )
  const stable =
    included.length >= catalogEntries.length &&
    catalogEntries.every((e, i) => included[i] === e)
  const signature = hash(
    JSON.stringify(
      stable
        ? [staticDigest, ...included.slice(catalogEntries.length)]
        : included,
    ),
  )
  const cached = projected.get(root)
  if (
    cached?.signature === signature &&
    cached.stamp &&
    stamp(root) === cached.stamp
  )
    return cached.revision
  const rows = included.map(
    (e) =>
      [
        e.ref.kind + ':' + e.ref.id,
        compiled.get(e) ?? JSON.stringify(e),
      ] as const,
  )
  const revision = hash(JSON.stringify(rows))
  database(root, 'index', (db) => {
    db.exec(
      'CREATE TABLE IF NOT EXISTS projection (k TEXT PRIMARY KEY,data TEXT); BEGIN IMMEDIATE',
    )
    const prior = new Map(
      db
        .prepare('SELECT k,data FROM projection')
        .all()
        .map((x) => [x.k, x.data]),
    )
    const write = db.prepare('INSERT OR REPLACE INTO projection VALUES (?,?)')
    for (const [k, data] of rows) {
      if (prior.get(k) !== data) write.run(k, data)
      prior.delete(k)
    }
    for (const k of prior.keys())
      db.prepare('DELETE FROM projection WHERE k=?').run(k!)
    db.exec('COMMIT')
  })
  if (projected.size >= 32) projected.delete(projected.keys().next().value!)
  projected.set(root, { signature, stamp: stamp(root), revision })
  return revision
}
