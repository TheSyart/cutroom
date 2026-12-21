import type { CoreOperationResult } from '@emperor/core/api'
import { rank } from '../../../../../../packages/core/src/editing/reuse/rank'
import { sameReference } from './shotSelection'
export type Inventory = CoreOperationResult<'resourceLibrary.creativeCatalog'>
export type Entry = Inventory['entries'][number]
export type Category = '全部' | '素材' | '动效' | '镜头' | '案例'
export const kinds: Category[] = ['全部', '素材', '动效', '镜头', '案例']
const categories = {
  case: '案例',
  shot: '镜头',
  native: '动效',
  component: '动效',
  recipe: '动效',
  audio: '素材',
  image: '素材',
  video: '素材',
  voice: '素材',
} as const
const sources = {
  builtin: '内置',
  personal: '个人',
  project: '当前工程',
  online: '在线',
}
const media = {
  audio: '音频',
  image: '图片',
  video: '视频',
  voice: '音色',
  native: '分层二维',
  component: '组件',
  recipe: '动效设计',
  case: '案例',
  shot: '镜头',
}
export const kindOf = (e: Entry) => categories[e.ref.kind]
export const sourceOf = (e: Entry) => sources[e.ref.scope]
export const mediumOf = (e: Entry) => e.medium || media[e.ref.kind]
export const keyOf = (e: Pick<Entry, 'ref'>) =>
  [e.ref.kind, e.ref.scope, e.ref.id, e.ref.version].join('/')
export const blankFilters = (kind: Category = '全部') => ({
  kind,
  cat: '全部来源',
  goal: '全部目的',
  method: '全部手法',
  media: '全部载体',
})
export function creativeResults(
  entries: Entry[],
  filters: ReturnType<typeof blankFilters>,
  query: string,
) {
  const visible = entries.filter(
    (e) =>
      e.access !== 'blocked' &&
      (filters.kind === '全部' || kindOf(e) === filters.kind) &&
      (filters.cat === '全部来源' || sourceOf(e) === filters.cat) &&
      (filters.media === '全部载体' || mediumOf(e) === filters.media) &&
      (filters.method === '全部手法' || e.technique === filters.method) &&
      (filters.goal === '全部目的' || e.purpose === filters.goal),
  )
  const goal = query.trim()
  if (goal) {
    const hits = rank(
      {
        goal,
        kinds: [...new Set(visible.map((e) => e.ref.kind))],
        preferredIds: [],
        events: [],
        avoid: [],
        mode: 'stage',
        localOnly: true,
      },
      visible,
      undefined,
      'all',
    )
    const index = new Map(visible.map((e) => [keyOf(e), e]))
    return hits.map((h) => index.get(keyOf(h))!)
  }
  // Put approved examples ahead of sketches. Preserve the catalogue order inside each group.
  const priority = (e: Entry) =>
    e.caseStudy?.approval === 'creator'
      ? 0
      : e.ref.kind === 'recipe' && e.access === 'reference_only'
        ? 1
        : e.ref.scope === 'project'
          ? 2
          : e.ref.kind === 'shot'
            ? 3
            : e.ref.scope === 'personal'
              ? 4
              : 5
  return visible.sort((a, b) => priority(a) - priority(b))
}
export function relatedItems(entries: Entry[], s: Entry) {
  if (s.caseStudy)
    return entries.filter((e) =>
      s.caseStudy!.references.some((r) => sameReference(r, e.ref)),
    )
  return entries.filter((e) =>
    e.caseStudy?.references.some((r) => sameReference(r, s.ref)),
  )
}
