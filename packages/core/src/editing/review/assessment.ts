import { coversMotionEvidence, coversPlayback } from './coverage'
import { panelDecision, requiresPanel } from './panel'
import type { Assessment } from './assessment-schema'
export {
  assessmentInput,
  assessmentRecord,
  comprehension,
  referenceComparison,
  type Assessment,
} from './assessment-schema'
import { EmperorError } from '../../errors'
import type { CreativeState } from './creative-schema'
interface Edition {
  intents?: import('./task-schema').Edition['intents']
  holds?: import('./task-schema').Edition['holds']
  versionId?: string
  sha256?: string
  stage?: string
  duration?: number
  hasAudio?: boolean
  assessments?: Assessment[]
  motionReview?: { start: number; end: number; cue: string }[]
}
interface Task {
  creative?: CreativeState
  mode: 'ordinary' | 'managed'
}

export function statusOf(edition: Edition) {
  const all = edition.assessments ?? []
  const reports = all.filter(
    (r) =>
      r.versionId === edition.versionId &&
      r.sha256 === edition.sha256 &&
      !r.evidence?.conflicts?.length,
  )
  const complete = (r: Assessment) =>
    r.visual === 'full' &&
    (edition.hasAudio === false || r.audio === 'listened')
  const self = reports.filter((r) => r.role === 'director' && complete(r))
  const needsRestaging = self.some((r) =>
    r.explanations?.some((e) => e.result !== 'visible'),
  )
  const selfChecked = self.length > 0 && !needsRestaging
  const conflicts = [
    ...new Set(all.flatMap((r) => r.evidence?.conflicts ?? [])),
  ]
  const watched = reports.some((r) => r.visual === 'full')
  const heard = reports.some((r) => r.audio === 'listened')
  const coversMotion = (report: Assessment) =>
    coversMotionEvidence(report, edition)
  const independent = reports.some(
    (r) =>
      r.role === 'independent' &&
      r.receiptEpoch !== undefined &&
      complete(r) &&
      coversMotion(r) &&
      coversPlayback(r, edition.duration ?? 0, edition.hasAudio !== false) &&
      r.evidence?.source === 'host' &&
      r.evidence.hostSession === r.reviewer &&
      r.evidence.start === 0 &&
      r.evidence.end === edition.duration &&
      r.evidence.observations.some((o) => o.kind === 'video') &&
      (edition.hasAudio === false ||
        r.evidence.observations.some((o) => o.kind === 'audio')) &&
      self.some(
        (d) => d.reviewer !== r.reviewer && d.submittedAt <= r.submittedAt,
      ),
  )
  const required = all.flatMap((r) =>
    r.issues.filter((i) => i.severity === 'required'),
  )
  return {
    selfChecked,
    watched,
    heard,
    independent,
    required,
    gaps: [
      ...(needsRestaging
        ? ['概念动效须返修，重渲染后再自检']
        : !selfChecked
          ? ['制作 Agent 尚未完成自检']
          : []),
      ...(!watched ? ['未完整观看成片'] : []),
      ...(!independent ? ['未经过独立完整审片'] : []),
      ...(!independent &&
      edition.hasAudio !== false &&
      (edition.duration ?? 0) > 8 &&
      !reports.some(
        (r) =>
          r.role === 'independent' &&
          coversPlayback(r, edition.duration!, true),
      )
        ? ['缺少按原速同步听看的连续分段记录，每段最多 8 秒']
        : []),
      ...(!heard && edition.hasAudio !== false ? ['未实际听音'] : []),
      ...(!independent &&
      edition.motionReview?.length &&
      !reports.some((r) => r.role === 'independent' && coversMotion(r))
        ? ['动效口播区间缺少逐段画面观察']
        : []),
      ...(!independent && edition.holds?.length
        ? edition.holds.map((h) => h.message)
        : []),
      ...conflicts,
    ],
  }
}

// A transport receipt alone proves coverage, never creative merit.
export function creativeReview(t: Task, v: Edition) {
  const reports = v.assessments ?? []
  if (t.creative && requiresPanel(t, v)) {
    const panel = panelDecision(t.creative, v)
    const qualified = panel.outcome === 'meets'
    return {
      panel,
      qualified,
      reviewed: panel.outcome !== 'waiting',
      independent: panel.votes.length > 0,
      benchmarkMatched: qualified,
      understanding: qualified
        ? ('understood' as const)
        : ('uncertain' as const),
      basis: panel.votes.length
        ? ('independent' as const)
        : ('missing' as const),
      judgment:
        panel.outcome === 'waiting' ? ('uncertain' as const) : panel.outcome,
      gaps: qualified ? [] : [panel.reason],
    }
  }
  const external =
    statusOf(v).independent &&
    reports.some(
      (r) =>
        r.hostReview &&
        r.evidence?.hostSession === r.reviewer &&
        r.evidence.source === 'host' &&
        r.visual === 'full' &&
        r.sha256 === v.sha256 &&
        r.versionId === v.versionId,
    )
  const current = reports.filter(
    (r) =>
      r.role === 'independent' &&
      r.visual === 'full' &&
      r.evidence?.source === 'host' &&
      r.evidence.hostSession === r.reviewer &&
      r.evidence.protocol === 2 &&
      r.evidence.standardId === t.creative?.standardId &&
      !r.evidence.conflicts?.length,
  )
  const paired = current.filter(
    (r) =>
      r.evidence?.phase === 'informed' &&
      current.some(
        (b) =>
          b.evidence?.phase === 'blind' && b.reviewer === r.evidence?.firstLook,
      ),
  )
  // A supplemental reference viewing may add evidence. A contrary opinion
  // cannot disappear just because a different reviewer submitted last.
  const informed = paired
    .slice()
    .sort(
      (a, b) =>
        Number(!!b.evidence?.comparisons?.length) -
          Number(!!a.evidence?.comparisons?.length) ||
        Number(b.audio === 'listened') - Number(a.audio === 'listened') ||
        a.reviewer.localeCompare(b.reviewer),
    )[0]
  const contrary = paired.some(
    (r) =>
      r.evidence?.judgment === 'revise' ||
      r.evidence?.understanding?.result === 'missed' ||
      r.evidence?.comparisons?.some((c) => c.result === 'below'),
  )
  const conflicts =
    reports.some((r) => r.evidence?.conflicts?.length) ||
    (contrary && paired.some((r) => r.evidence?.judgment === 'meets'))
  const judgment = contrary ? ('revise' as const) : informed?.evidence?.judgment
  const hasReference = t.creative?.brief.genres.every((g) =>
    t.creative?.brief.references?.some(
      (r) =>
        r.genre === g &&
        r.assetId &&
        t.creative?.verifiedAssets.includes(r.assetId),
    ),
  )
  const benchmarkMatched = !!(
    hasReference &&
    t.creative?.brief.genres.every((g) =>
      informed?.evidence?.comparisons?.some((c) => {
        const ref = t.creative?.brief.references?.[c.index]
        return (
          ref?.genre === g &&
          ref.assetId &&
          t.creative?.verifiedAssets.includes(ref.assetId) &&
          c.at >= ref.viewed.start &&
          c.at < ref.viewed.end &&
          c.result === 'meets' &&
          informed.evidence?.media.some(
            (m) => m.reference === c.index && m.mime === 'video/mp4',
          )
        )
      }),
    )
  )
  const understanding = informed?.evidence?.understanding?.result ?? 'uncertain'
  const qualified = !!(
    informed &&
    informed.audio === 'listened' &&
    understanding === 'understood' &&
    judgment === 'meets' &&
    benchmarkMatched &&
    !conflicts &&
    !statusOf(v).required.length
  )
  return {
    panel: undefined,
    reviewed: !!informed || external,
    independent: !!informed || external,
    qualified,
    benchmarkMatched,
    understanding,
    basis: informed || external ? 'independent' : 'missing',
    judgment: judgment ?? 'uncertain',
    gaps: [
      ...(!informed ? ['缺少无题首看和知题复核的完整配对'] : []),
      ...(understanding === 'understood'
        ? []
        : [
            understanding === 'missed'
              ? '首看未理解核心表达'
              : '首看理解尚未核实',
          ]),
      ...(!hasReference ? ['缺少可核验的同类型参照'] : []),
      ...(hasReference && !benchmarkMatched
        ? ['参考片段尚未实看对比或未达标']
        : []),
      ...(conflicts ? ['评审证据有分歧'] : []),
      ...(judgment !== 'meets' ? ['创作水准未获确认'] : []),
    ],
  }
}

export function verifyAssessment(t: Task, v: Edition) {
  const status = statusOf(v)
  if (status.required.length)
    throw new EmperorError(
      '本版仍有必须返修的问题，请修改并复检。',
      'creative_repair_required',
    )
  if (!status.selfChecked || !status.independent) {
    throw new EmperorError(
      '仅可待审预览。制作 Agent 需完整自检，再由宿主另开全新上下文子 Agent 复审同一版本。有音轨时双方必须实际听音。' +
        status.gaps.join('，'),
      'creative_review_required',
    )
  }
  if (t.creative) {
    const creative = creativeReview(t, v)
    if (creative.panel && !creative.qualified)
      throw new EmperorError(
        creative.panel.reason,
        creative.panel.outcome === 'revise'
          ? 'creative_repair_required'
          : 'creative_review_required',
      )
    if (!creative.reviewed)
      throw new EmperorError(
        '请由宿主子 Agent 完成创作复审。',
        'creative_review_required',
      )
    return {
      ...status,
      creative,
      gaps: [...new Set([...status.gaps, ...creative.gaps])],
    }
  }
  return status
}
