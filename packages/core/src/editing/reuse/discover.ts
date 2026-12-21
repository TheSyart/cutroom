import { listCases } from './cases'
import { randomUUID } from 'node:crypto'
import { ToolError } from '../../harness/tools/definition'
import { resolveAccess } from './access'
import { catalogEntries, refresh, SCENE_PRESETS } from './index'
import { hash } from './recipe'
import { rank, type Hit } from './rank'
import type { Ref, Request } from './contracts'
import type { VideoProjectResult } from '../types'
import type { GeneratedResourceLibrary } from '../../media/resource-library'
import { planReview } from './backfill'
import { onlineEntries } from './freesound'
import { published, history } from './jobs'
const catalogRevision = hash(
  JSON.stringify(catalogEntries.map((e) => [e.ref, e.label, e.terms])),
)
export type Scope = {
  snap: VideoProjectResult
  library: GeneratedResourceLibrary
  owner: string
  signal: AbortSignal
}
export const same = (a: Ref, b: Ref) =>
  a.kind === b.kind &&
  a.id === b.id &&
  a.scope === b.scope &&
  a.version === b.version
type Search = Extract<Request, { mode: 'discover' }>
type Snapshot = {
  owner: string
  until: number
  queryId: string
  hits: Hit[]
  pending: Hit[]
  degradedSources: string[]
  indexRevision: string
  intent: Search['intent']
  seen: Set<string>
}
const queries = new Map<string, Snapshot>()
const pages = new Map<string, { id: string; offset: number }>()
export function bounded<T>(
  map: Map<string, T>,
  id: string,
  value: T,
  limit = 128,
) {
  if (map.size >= limit) map.delete(map.keys().next().value!)
  map.set(id, value)
}
export function lookup(owner: string, id: string, refs: Ref[]) {
  const q = queries.get(id)
  if (!q || q.owner !== owner || Date.now() > q.until)
    throw new ToolError('检索快照已失效，请重新查询。', 'stale_revision')
  const hits = refs.map((ref) => {
    const h = [...q.hits, ...q.pending].find((x) => same(x.ref, ref))
    if (!h || !q.seen.has(JSON.stringify(h.ref)))
      throw new ToolError('候选不属于当前查询。', 'rights_blocked')
    return h
  })
  return { q, hits }
}
export async function discover(ctx: Scope, args: Search) {
  const { owner, snap, library } = ctx
  const { project } = snap
  const { intent, limit } = args
  function page(q: Snapshot, start: number) {
    const hits = q.hits.slice(start, start + limit),
      pending = q.pending.slice(0, 2)
    const cursor = start + limit < q.hits.length ? randomUUID() : null
    if (cursor)
      bounded(pages, cursor, { id: q.queryId, offset: start + limit }, 512)
    for (const h of [...hits, ...pending]) q.seen.add(JSON.stringify(h.ref))
    return {
      queryId: q.queryId,
      indexRevision: q.indexRevision,
      hits,
      pending,
      cursor,
      degradedSources: q.degradedSources,
      reviewJobs: planReview(pending),
      ...(hits.length === 0 && q.intent.kinds.includes('recipe')
        ? {
            availableScenePresets: SCENE_PRESETS,
            searchTip:
              '未直接命中动效条目，可改用标准场景预设词（如 开场钩子/概念讲解/数据对比/代码与界面/机械与3D）或中英视觉风格词（如 工业硬件/白板/柱状图/终端/赛博/水墨）重试。',
          }
        : {}),
    }
  }
  if (args.cursor) {
    const p = pages.get(args.cursor)
    if (!p) throw new ToolError('分页已失效。', 'stale_revision')
    const { q } = lookup(owner, p.id, [])
    if (JSON.stringify(intent) !== JSON.stringify(q.intent))
      throw new ToolError('查询已变化。', 'stale_revision')
    return page(q, p.offset)
  }
  const { entries, media, degradedSources } = await creativeInventory(
    library,
    snap,
  )
  const root = library.reuseRoot
  const indexRevision = hash(
    JSON.stringify([
      catalogRevision,
      entries
        .slice(catalogEntries.length)
        .map((e) => [e.ref, e.label, e.terms]),
    ]),
  )
  try {
    refresh(
      root,
      entries.filter((e) => e.engine !== 'media'),
    )
  } catch {
    degradedSources.push('index:source_fallback')
  }
  const hits: Hit[] = [],
    pending: Hit[] = []
  const mediaById = new Map(media.map((m) => [m.id, m]))
  for (const item of rank(intent, entries, history(root))) {
    ctx.signal.throwIfAborted()
    const m = mediaById.get(item.ref.id)
    if (m && item.ref.scope === 'personal' && item.engine === 'media') {
      item.access = await resolveAccess(library, project.projectId, m)
      item.reasonCodes = ['keyword', item.access]
    }
    if (item.access === 'blocked') continue
    if (item.access === 'needs_review') pending.push(item)
    else hits.push(item)
  }
  if (
    intent.kinds.includes('audio') &&
    !intent.localOnly &&
    !hits.some((h) => h.ref.kind === 'audio')
  ) {
    const online = await onlineEntries(intent, ctx.signal)
    if (online.reason) degradedSources.push(online.reason)
    hits.push(...online.hits)
  }
  const q = {
    queryId: randomUUID(),
    intent,
    owner,
    until: Date.now() + 900000,
    hits,
    pending,
    indexRevision,
    degradedSources,
    seen: new Set<string>(),
  }
  bounded(queries, q.queryId, q)
  return page(q, 0)
}

// Both the local catalog and the Agent use this inventory. Project-only data
// bypasses the persistent projection. Playback still requests a scoped grant.
export async function creativeInventory(
  library: GeneratedResourceLibrary,
  snap?: VideoProjectResult,
) {
  const project = snap?.project
  const degradedSources: string[] = []
  const entries = [...catalogEntries]
  const root = library.reuseRoot
  try {
    for (const c of await library.components.search())
      if (c.verified)
        entries.push({
          ref: {
            scope: 'personal',
            id: c.componentId,
            kind: 'component',
            version: c.version,
          },
          label: c.name,
          terms: c.engine,
          actions: '',
          familyId: c.componentId,
          editable: true,
          engine: c.engine,
          access: 'ready',
        })
  } catch {
    degradedSources.push('component')
  }
  try {
    entries.push(...published(root), ...listCases(root, project))
  } catch {
    degradedSources.push('archive')
  }
  const assets = project?.assets ?? []
  const indexed = new Set(assets.map((x) => x.libraryResourceId))
  const media = library.search({ availability: 'listed' })
  for (const item of media) {
    if (indexed.has(item.id)) continue
    entries.push({
      ref: {
        scope: 'personal',
        kind: item.kind,
        id: item.id,
        version: item.id,
      },
      label: item.name,
      desc: item.purpose,
      terms: item.purpose,
      actions: '',
      familyId: item.id,
      editable: false,
      engine: 'media',
      access: 'ready',
    })
  }
  for (const a of assets)
    if (!snap?.missingAssetIds?.includes(a.id))
      entries.push({
        ref: {
          kind: a.kind,
          scope: 'project',
          id: a.id,
          version: hash(JSON.stringify(a)),
        },
        label: a.displayName,
        terms: '',
        actions: '',
        engine: 'media',
        familyId: a.libraryResourceId ?? a.id,
        editable: false,
        access: 'project_only',
      })
  for (const scene of project?.motionScenes ?? [])
    entries.push({
      ref: {
        kind: 'native',
        scope: 'project',
        id: scene.id,
        version: hash(JSON.stringify(scene)),
      },
      label: scene.name,
      desc: scene.story,
      terms: scene.story,
      actions: scene.objects.map((o) => o.name).join(' '),
      familyId: scene.id,
      engine: 'native',
      editable: true,
      access: 'project_only',
    })
  return { entries, media, degradedSources }
}
