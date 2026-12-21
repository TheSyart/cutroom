import type { Intent, Entry } from './contracts'
import groups from './terms.zh-en.json'
const norm = (x: string) => x.normalize('NFKC').toLowerCase()
const words = (x: string) =>
  Array.from(
    new Set(
      (norm(x).match(/[a-z0-9]+|[\p{Script=Han}]+/gu) ?? []).flatMap((w) =>
        /^[a-z0-9]/.test(w) || w.length <= 2
          ? [w]
          : Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)),
      ),
    ),
  )
export type Hit = Omit<Entry, 'terms' | 'actions'> & {
  score: number
  scoreParts: Record<string, number>
  evidence: string[]
  reasonCodes: string[]
  usageMode?: 'direct_or_reference' | 'reference_adapt'
}
export function rank(
  intent: Intent,
  entries: Entry[],
  history = new Map<string, { used: number; shown: number }>(),
  variants: 'best' | 'all' = 'best',
) {
  const qRaw = intent.query ? `${intent.query} ${intent.goal}` : intent.goal
  const q = norm(qRaw)
  const knownIds = new Set(entries.map((e) => e.ref.id.toUpperCase()))
  const matchedKnownIds = (q.match(/\b[a-z]+\d[a-z0-9]*\b/g) ?? [])
    .map((x) => x.toUpperCase())
    .filter((x) => knownIds.has(x))
  const ids = new Set([
    ...intent.preferredIds.map((x) => x.toUpperCase()),
    ...matchedKnownIds,
  ])
  const avoid = intent.avoid.map(norm)
  const terms = words(q)
  const actions = words(intent.events.map((x) => x.action).join(' '))
  const concepts = groups.filter((g) => g.some((t) => q.includes(t)))
  const nonStandardStage =
    intent.mode !== 'stage' ||
    (intent.width !== undefined &&
      intent.height !== undefined &&
      intent.width * 9 !== intent.height * 16)
  const filters = (['purpose', 'medium', 'technique'] as const).filter(
    (k) => intent[k],
  )
  const results: Hit[] = []
  for (const x of entries) {
    if (x.access === 'blocked' || !intent.kinds.includes(x.ref.kind)) continue
    if (intent.scope && intent.scope !== x.ref.scope) continue
    if (filters.some((k) => !norm(x[k] ?? '').includes(norm(intent[k]!))))
      continue
    const exact = ids.has(x.ref.id.toUpperCase())
    if (ids.size && !exact) continue
    const title = norm(x.label),
      meta = norm(
        [
          x.category ?? '',
          ...(x.scenes ?? []),
          ...(x.tags ?? []),
          x.fit ?? '',
        ].join(' '),
      ),
      data = norm(x.label + ' ' + x.actions + ' ' + x.terms)
    if (avoid.some((t) => data.includes(t))) continue
    const matches = terms.filter((t) => data.includes(t))
    const metaMatches = matches.filter(
      (t) => title.includes(t) || meta.includes(t),
    )
    const synonyms = concepts
      .map(
        (g) =>
          g.find((t) => title.includes(t)) ??
          g.find((t) => meta.includes(t)) ??
          g.find((t) => data.includes(t)),
      )
      .filter((t): t is string => !!t)
    const metaSynonyms = concepts
      .map(
        (g) =>
          g.find((t) => title.includes(t)) ?? g.find((t) => meta.includes(t)),
      )
      .filter((t): t is string => !!t)
    if (!exact && !matches.length && !synonyms.length && !filters.length)
      continue
    // Weight direct term & concept coverage smoothly so multi-keyword matches always outrank single-keyword ties.
    const termCoverage = terms.length
      ? (matches.length * 0.65 + metaMatches.length * 0.35) /
        Math.min(terms.length, 10)
      : 0
    const conceptCoverage = concepts.length
      ? (synonyms.length * 0.6 + metaSynonyms.length * 0.4) /
        Math.min(concepts.length, 6)
      : 0
    const rawTask =
      concepts.length > 0
        ? termCoverage * 0.55 + conceptCoverage * 0.65
        : termCoverage * 1.1
    const task = exact ? 1 : Math.min(1, rawTask)
    const action = actions.length
      ? actions.filter((t) => data.includes(t)).length / actions.length
      : Math.min(
          1,
          (metaSynonyms.length * 1.2 +
            synonyms.length * 0.6 +
            matches.filter(
              (t) =>
                title.includes(t) || meta.includes(t) || x.actions.includes(t),
            ).length *
              0.7) /
            (Math.min(concepts.length, 6) * 1.6 +
              Math.min(terms.length, 8) * 0.4 +
              1),
        )
    const fit =
      intent.durationMs && x.durationMs
        ? Math.min(
            intent.durationMs / x.durationMs,
            x.durationMs / intent.durationMs,
          )
        : 1
    const prior = history.get(x.ref.version)
    const scoreParts = {
      task: 30 * task,
      action: 25 * action,
      fit: 15 * fit,
      edit: x.editable ? 15 : 0,
      quality:
        x.access === 'ready' ||
        (x.ref.scope === 'builtin' && x.access === 'reference_only')
          ? 10
          : 0,
      history: (5 * ((prior?.used ?? 0) + 2)) / ((prior?.shown ?? 0) + 4),
    }
    const { terms: _terms, actions: _actions, ...summary } = x
    const evidenceList = exact
      ? [x.ref.id]
      : [
          ...new Set([
            ...metaSynonyms,
            ...synonyms,
            ...metaMatches,
            ...matches,
          ]),
        ].slice(0, 8)
    results.push({
      ...summary,
      ...(['recipe', 'shot', 'case'].includes(x.ref.kind)
        ? {
            usageMode:
              nonStandardStage || x.access === 'reference_only'
                ? 'reference_adapt'
                : 'direct_or_reference',
          }
        : {}),
      scoreParts,
      score:
        Math.round(Object.values(scoreParts).reduce((a, b) => a + b, 0) * 100) /
        100,
      evidence: evidenceList,
      reasonCodes: [
        exact ? 'exact_id' : filters.length ? 'facet' : 'keyword',
        x.access,
        ...(x.reason ? [x.reason] : []),
      ],
    })
  }
  const seen = new Set<string>()
  return results
    .sort((a, b) => b.score - a.score || a.ref.id.localeCompare(b.ref.id, 'en'))
    .filter((h) => {
      if (variants === 'all') return true
      if (seen.has(h.familyId)) return false
      seen.add(h.familyId)
      return true
    })
}
