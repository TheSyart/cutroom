import type { Task, Edition } from './tasks'

interface Round {
  number: number
  previous?: string
  latest: Edition
}

// Preserve every media URL for pinned comments and host evidence. Only complete
// user editions take part in before/after navigation. A reopened comment has a
// new claim, and its previous result is the starting point for the next pass.
export function editionHistory(task: Pick<Task, 'versions' | 'feedback'>) {
  const byId = new Map<string, Round>()
  const byClaim = new Map<string, Round>()
  const sources = new Map<string, string>()
  const feedback = new Map(task.feedback.map((f) => [f.feedbackId, f]))
  for (const f of task.feedback) {
    let source = f.versionId
    for (const result of f.results) {
      sources.set(result.versionId, source)
      source = result.versionId
    }
  }
  const rounds: Round[] = []
  for (const v of task.versions) {
    if (v.pilotId || v.reviewRange || v.qc.length) continue
    const last = rounds.at(-1)
    const claims = Object.entries(v.claims ?? {}).filter(([id]) =>
      feedback.has(id),
    )
    const newClaims = claims.filter(([, id]) => !byClaim.has(id))
    let source = sources.get(v.versionId)
    if (!source) {
      for (const [id] of newClaims) {
        const f = feedback.get(id)!
        const result = [...f.results]
          .reverse()
          .find((r) => byId.has(r.versionId))
        source = result?.versionId ?? f.versionId
        if (byId.has(source)) break
      }
    }
    const same =
      last &&
      (last.latest.sha256 === v.sha256 ||
        last.latest.key === v.key ||
        (last.latest.revision === v.revision && !newClaims.length))
    const continuing =
      claims.length &&
      !newClaims.length &&
      claims.some(([, id]) => byClaim.get(id) === last) &&
      v.stage === 'revision' &&
      !source
    let round: Round
    if (last && (same || continuing)) {
      round = last
      round.latest = v
    } else {
      round = {
        number: rounds.length + 1,
        previous: source
          ? byId.has(source)
            ? source
            : undefined
          : last?.latest.versionId,
        latest: v,
      }
      rounds.push(round)
    }
    byId.set(v.versionId, round)
    for (const [, id] of newClaims) byClaim.set(id, round)
  }
  return task.versions.map((v) => {
    const round = byId.get(v.versionId)
    return round
      ? {
          round: round.number,
          previous: round.previous,
          representative: v === round.latest,
        }
      : {}
  })
}
