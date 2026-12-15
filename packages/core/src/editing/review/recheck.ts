import type { Edition } from './task-schema'
import type { CreativeBrief } from './creative-schema'

// Expose review evidence to the director only, never to a blind reviewer.
// Old issues are prompts for comparison, not failures of the new cut.
export function recheckPlan(versions: Edition[], brief: CreativeBrief) {
  const current = versions.at(-1)
  if (!current) return
  const offset = current.locator?.start ?? 0
  const previous = versions
    .slice(0, -1)
    .reverse()
    .find(
      (v) =>
        v.sha256 !== current.sha256 &&
        Boolean(v.pilotId) === Boolean(current.pilotId) &&
        v.stage === current.stage &&
        (v.locator?.start ?? 0) === offset &&
        v.duration === current.duration &&
        v.assessments?.some(
          (a) =>
            a.role === 'independent' &&
            a.issues.length &&
            !a.evidence?.conflicts?.length,
        ),
    )
  function notes(v: Edition, prior: boolean) {
    const seen = new Set<string>()
    return (v.assessments ?? [])
      .flatMap((a) => {
        if (
          a.role !== 'independent' ||
          a.evidence?.conflicts?.length ||
          a.sha256 !== v.sha256 ||
          a.versionId !== v.versionId
        )
          return []
        return a.issues.flatMap((issue) => {
          if (prior && issue.severity !== 'required') return []
          const key = JSON.stringify(issue)
          if (seen.has(key)) return []
          seen.add(key)
          const projectAt = offset + issue.at
          const intent = brief.intent?.find(
            (i) => i.window.start <= projectAt && i.window.end > projectAt,
          )
          return [
            {
              ...issue,
              projectAt,
              from: Math.max(0, issue.at - 1),
              to: Math.min(v.duration, issue.at + 1),
              ...(intent && { intent }),
            },
          ]
        })
      })
      .sort(
        (a, b) =>
          Number(b.severity === 'required') -
            Number(a.severity === 'required') || a.at - b.at,
      )
  }
  const items = notes(current, false)
  const compare = previous ? notes(previous, true) : []
  if (!items.length && !compare.length) return
  return {
    versionId: current.versionId,
    instruction:
      '先按原速连看问题前后，再对照创作意图核对原因、动作和结果。旧版时间仅供定位，节奏变化时按动作重找。复核需重新看完整新版。',
    items: items.slice(0, 6),
    total: items.length,
    ...(previous && compare.length
      ? {
          compare: {
            versionId: previous.versionId,
            items: compare.slice(0, 4),
            total: compare.length,
          },
        }
      : {}),
  }
}
