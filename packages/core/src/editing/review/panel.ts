import type { Assessment, ViewingReceipt } from './assessment-schema'
import type { CreativeState } from './creative-schema'
export {
  dimensions,
  findingsSchema,
  viewingReceipt,
  type ViewingReceipt,
} from './assessment-schema'
type Stream = {
  sha256: string
  kind: string
  reference?: number
  referenceDuration?: number
  units?: number
  picturePtsUs?: number[]
}
export function validateViewing(
  receipt: ViewingReceipt,
  sessionId: string,
  media: Stream[],
  seconds: number,
) {
  const invalid = () => {
    throw Error('incomplete continuous review')
  }
  if (
    receipt.sessionId !== sessionId ||
    media.length !== receipt.streams.length
  )
    invalid()
  const streams = [...receipt.streams]
  for (const m of media) {
    const j = streams.findIndex(
      (s) =>
        s.kind === m.kind &&
        s.sha256 === m.sha256 &&
        s.reference === m.reference,
    )
    if (j < 0) invalid()
    const s = streams.splice(j, 1)[0]!
    const length = m.referenceDuration ?? seconds
    if (
      (m.kind === 'audio' && Math.abs(s.units / 16000 - length) > 0.001) ||
      (m.kind === 'video' &&
        (!m.picturePtsUs ||
          m.picturePtsUs.length !== s.units ||
          m.picturePtsUs.some((t, i, pts) =>
            i === 0 ? t !== 0 : t <= pts[i - 1]! || t >= length * 1e6,
          )))
    )
      invalid()
    let time = 0,
      units = 0
    for (const w of s.portions) {
      const expected =
        m.kind === 'audio'
          ? w.first / 16000
          : (m.picturePtsUs?.[w.first] ?? -1e6) / 1e6
      if (
        Math.abs(time - w.start) > 1e-6 ||
        Math.abs(expected - w.start) > 1e-6 ||
        w.end <= w.start ||
        w.first !== units
      )
        invalid()
      time = w.end
      units += w.count
    }
    if (
      s.units !== units ||
      (m.units !== undefined && units !== m.units) ||
      Math.abs(time - (m.referenceDuration ?? seconds)) > 0.001
    )
      invalid()
  }
  for (const index of new Set([undefined, ...media.map((m) => m.reference)])) {
    for (const kind of ['video', 'audio'])
      if (
        media.filter((m) => m.reference === index && m.kind === kind).length !==
        1
      )
        invalid()
  }
}
type Edition = {
  stage?: string
  versionId?: string
  sha256?: string
  duration?: number
  assessments?: Assessment[]
}
type Seat = 1 | 2 | 3
type Result = {
  outcome: 'waiting' | 'meets' | 'revise'
  seat?: Seat
  phase?: 'blind' | 'informed'
  reason: string
  votes: ('meets' | 'revise')[]
}
export function requiresPanel(t: { creative?: CreativeState }, v: Edition) {
  return t.creative?.brief.acceptance === 'panel' && v.stage === 'final'
}
// Never select the last response as a tie breaker. Mandatory repairs apply
// across all reports, including the losing minority and earlier retries.
export function panelDecision(state: CreativeState, v: Edition): Result {
  const reports = v.assessments ?? []
  const votes: Result['votes'] = []
  const wait = (
    reason: string,
    seat?: Seat,
    phase?: Result['phase'],
  ): Result => ({ outcome: 'waiting', reason, votes, seat, phase })
  const fail = (reason: string): Result => ({
    outcome: 'revise',
    reason,
    votes,
  })
  if (
    !state.brief.intent?.length ||
    !v.duration ||
    state.brief.intent.some((i) => i.window.end > v.duration! + 0.001)
  )
    return wait('创作意图缺失或超出成片')
  if (reports.some((r) => r.issues.some((i) => i.severity === 'required')))
    return fail('存在必须返修的问题')
  const panel = reports.filter(
    (r) =>
      r.evidence?.panel &&
      r.evidence.standardId === state.standardId &&
      r.versionId === v.versionId &&
      r.sha256 === v.sha256,
  )
  if (
    panel.some(
      (r) =>
        r.evidence!.panel!.findings?.some((f) => f.result === 'below') ||
        r.evidence?.understanding?.result === 'missed',
    )
  )
    return fail('未守住单项底线或核心表达被误解')
  if (
    panel.some(
      (r) =>
        r.role !== 'independent' ||
        r.evidence?.source !== 'host' ||
        r.evidence.hostSession !== r.reviewer ||
        r.visual !== 'full' ||
        r.audio !== 'listened' ||
        r.evidence!.conflicts?.length ||
        r.evidence!.start !== 0 ||
        r.evidence!.end !== v.duration,
    )
  )
    return wait('全片音画证据缺失或冲突')
  const viewers = new Set<string>(),
    sessions = new Set<string>()
  for (const seat of [1, 2, 3] as const) {
    const rows = panel.filter((r) => r.evidence!.panel!.seat === seat)
    const first = rows.filter((r) => r.evidence!.phase === 'blind')
    const second = rows.filter((r) => r.evidence!.phase === 'informed')
    if (!first.length && !second.length)
      return wait('需独立无题首看', seat, 'blind')
    if (first.length !== 1 || second.length > 1)
      return wait('重复或失配的审片记录')
    const a = first[0]!.evidence!,
      p = a.panel!.receipt
    if (viewers.has(p.viewer) || sessions.has(p.sessionId))
      return wait('审片会话重复')
    viewers.add(p.viewer)
    sessions.add(p.sessionId)
    if (!second.length) return wait('需独立知题复核', seat, 'informed')
    const b = second[0]!.evidence!,
      q = b.panel!.receipt
    if (
      b.firstLook !== first[0]!.reviewer ||
      a.recipientHash !== b.recipientHash ||
      a.source !== b.source ||
      p.viewer !== q.viewer ||
      p.model !== q.model ||
      p.calibration !== q.calibration ||
      sessions.has(q.sessionId)
    )
      return wait('复核与首看不匹配')
    sessions.add(q.sessionId)
    if (
      a.media.some((m) => m.reference !== undefined) ||
      !state.brief.intent.every((i) =>
        b.observations.some(
          (o) =>
            o.kind === 'video' && o.at >= i.window.start && o.at < i.window.end,
        ),
      )
    )
      return wait('首看含提示或复核缺少关键时段观察')
    for (const r of [a, b]) {
      if (!r.media.every((m) => m.units && m.units > 0))
        return wait('音画样本数量无法核验')
      if (
        !['audio', 'video'].every((k) =>
          r.observations.some((o) => o.kind === k),
        )
      )
        return wait('缺少实际画面或声音观察')
      try {
        validateViewing(
          r.panel!.receipt,
          r.panel!.receipt.sessionId,
          r.media.map((m) => {
            const ref =
              m.reference === undefined
                ? undefined
                : state.brief.references?.[m.reference]
            return {
              ...m,
              kind:
                m.mime === 'video/mp4'
                  ? 'video'
                  : m.mime === 'audio/wav'
                    ? 'audio'
                    : 'invalid',
              referenceDuration: ref && ref.viewed.end - ref.viewed.start,
            }
          }),
          r.end,
        )
      } catch {
        return wait('音画区间不连续')
      }
    }
    if (
      !a.media.every((m) =>
        b.media.some(
          (n) =>
            !Number.isInteger(n.reference) &&
            m.mime === n.mime &&
            m.sha256 === n.sha256,
        ),
      )
    )
      return wait('两次观看媒体不一致')
    if (
      !b.panel!.findings ||
      b.panel!.findings.some((f) => f.result !== 'meets' || f.at >= b.end) ||
      b.understanding?.result !== 'understood' ||
      !b.judgment ||
      b.judgment === 'uncertain'
    )
      return wait('缺少完整的六项判断或理解证据')
    const refs = state.brief.references ?? []
    if (
      !state.brief.genres.every((g) =>
        refs.some(
          (r) =>
            r.genre === g &&
            r.assetId &&
            state.verifiedAssets.includes(r.assetId),
        ),
      )
    )
      return wait('缺少已核验题材标杆')
    for (const [index, ref] of refs.entries()) {
      if (!ref.assetId) continue
      const comp = b.comparisons?.filter(
        (c) =>
          c.index === index &&
          c.at >= ref.viewed.start &&
          c.at < ref.viewed.end,
      )
      if (
        comp?.length !== 1 ||
        comp[0]!.result === 'uncertain' ||
        !b.media.some((m) => m.reference === index)
      )
        return wait('缺少实际参考对看')
    }
    votes.push(
      b.judgment === 'meets' &&
        !b.comparisons?.some((c) => c.result === 'below')
        ? 'meets'
        : 'revise',
    )
    if (seat === 2 && votes[0] === votes[1]) {
      if (panel.some((r) => r.evidence!.panel!.seat === 3))
        return wait('首评一致，无需第三票')
      break
    }
  }
  return votes.filter((x) => x === 'meets').length >= 2
    ? { outcome: 'meets', reason: '独立全片盲审多数通过', votes }
    : fail('多数意见要求重做')
}
