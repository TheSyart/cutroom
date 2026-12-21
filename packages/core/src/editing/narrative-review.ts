import type {
  NarrativeReview,
  NarrativePassage,
  NarrativeCaption,
} from './narrative-review-types'
export type { NarrativeReview } from './narrative-review-types'
import { narrationSourceSpans } from './narration-bindings'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { EmperorError } from '../errors'
import type { ToolRunContext } from '../harness/tools/definition'
import type { UserQuestionService } from '../harness/questions/service'
import type { TranscriptSegment } from './analysis/captions'
import type { VideoProject } from './types'

export const protectedSectionSchema = z
  .object({
    assetId: z.string().min(1).max(128),
    start: z.number().finite().nonnegative().max(86400),
    end: z.number().finite().positive().max(86400),
    label: z.string().trim().min(1).max(500),
  })
  .strict()
  .refine((section) => section.end > section.start)
export type ProtectedSection = z.infer<typeof protectedSectionSchema>
export const narrativePreviewFields = {
  protectedSections: z.array(protectedSectionSchema).max(200).optional(),
}
export const narrativeWriteFields = {
  ...narrativePreviewFields,
  narrativeReviewId: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
}

export const narrativePageSchema = z
  .object({
    proposalId: z.string().regex(/^[a-f0-9]{64}$/),
    section: z.enum([
      'source',
      'candidate',
      'removed',
      'protectedSections',
      'sourceCaptions',
      'candidateCaptions',
    ]),
    offset: z.number().int().nonnegative().default(0),
  })
  .strict()
export type NarrativePageRequest = z.infer<typeof narrativePageSchema>
interface Range {
  assetId: string
  start: number
  end: number
}
interface Span extends Range {
  muted?: true
  timelineStart: number
  speed: number
}
interface SourceTranscript {
  segments: readonly TranscriptSegment[]
  tokens?: readonly TranscriptSegment[]
}

const epsilon = 0.001
const clean = (text: string) =>
  text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
const meaningful = (text: string) =>
  Boolean(clean(text).replace(/^[啊呃额嗯哦哎诶唉]+$/u, ''))
const intersects = (a: Range, b: Range) =>
  a.assetId === b.assetId &&
  a.start < b.end - epsilon &&
  b.start < a.end - epsilon

/** A primary picture cut or a standalone voice recording can carry the narrative.
 * Picture-in-picture, still overlays and music mixed over the picture do not reorder it. */
function sequence(project: VideoProject, previous?: VideoProject): Span[] {
  const assets = new Map(project.assets.map((a) => [a.id, a]))
  const main = project.tracks.find((t) => t.index === 0)?.id
  const spoken = project.clips.filter(
    (c) => assets.get(c.assetId)?.kind !== 'image',
  )
  const track = spoken.filter((c) => c.trackId === main)
  if (
    !previous ||
    !track.some((c) => assets.get(c.assetId)?.narrationTake?.edit)
  )
    return spansInOrder(track)
  // Preserve the original source coordinates, including the real holes, so protection
  // of a named passage still works. Never classify a whole new performance as silence.
  const priorClips = new Map(previous.clips.map((c) => [c.id, c]))
  const priorAssets = new Map(previous.assets.map((a) => [a.id, a]))
  return spansInOrder(
    track.flatMap((c) => {
      const old = priorClips.get(c.id),
        take = assets.get(c.assetId)
      if (
        !old ||
        old.assetId === c.assetId ||
        old.sourceIn !== 0 ||
        old.speed !== 1 ||
        c.speed !== 1 ||
        c.sourceIn !== 0 ||
        take?.duration !== c.sourceOut ||
        old.sourceOut !== priorAssets.get(old.assetId)?.duration
      )
        return [c]
      const spans = narrationSourceSpans(priorAssets.get(old.assetId), take)
      if (!spans) return [c]
      let cursor = c.timelineStart
      return spans.map(({ start, end }) => {
        const part = {
          ...c,
          assetId: old.assetId,
          sourceIn: start,
          sourceOut: end,
          timelineStart: cursor,
        }
        cursor += end - start
        return part
      })
    }),
  )
}

function spansInOrder(clips: VideoProject['clips']): Span[] {
  const spans: Span[] = []
  for (const clip of clips
    .slice()
    .sort((a, b) => a.timelineStart - b.timelineStart)) {
    const last = spans.at(-1)
    if (
      last &&
      last.assetId === clip.assetId &&
      last.speed === clip.speed &&
      Boolean(last.muted) === (clip.muted || clip.volume === 0) &&
      Math.abs(last.end - clip.sourceIn) < epsilon &&
      Math.abs(
        last.timelineStart +
          (last.end - last.start) / last.speed -
          clip.timelineStart,
      ) < epsilon
    ) {
      last.end = clip.sourceOut
    } else {
      spans.push({
        assetId: clip.assetId,
        ...(clip.muted || clip.volume === 0 ? { muted: true as const } : {}),
        start: clip.sourceIn,
        end: clip.sourceOut,
        timelineStart: clip.timelineStart,
        speed: clip.speed,
      })
    }
  }
  return spans
}

function signature(spans: Span[]) {
  return JSON.stringify(
    spans.map((span) => [span.assetId, span.start, span.end]),
  )
}

function subtract(span: Span, coverage: Span[]): Span[] {
  const result: Span[] = []
  let cursor = span.start
  function append(start: number, end: number) {
    if (end > start + epsilon)
      result.push({
        ...span,
        start,
        end,
        timelineStart: span.timelineStart + (start - span.start) / span.speed,
      })
  }
  for (const c of coverage
    .filter((c) => intersects(span, c))
    .sort((a, b) => a.start - b.start)) {
    append(cursor, Math.min(c.start, span.end))
    cursor = Math.max(cursor, c.end)
    if (cursor >= span.end) break
  }
  append(cursor, span.end)
  return result
}

/** Map intersections back to primary ASR evidence, never to authored subtitles.
 * Segment-only evidence cannot establish the words on either side of an internal cut. */
function passages(
  spans: Span[],
  project: VideoProject,
  transcripts: ReadonlyMap<string, SourceTranscript>,
): NarrativePassage[] {
  const names = new Map(project.assets.map((a) => [a.id, a.displayName]))
  return spans.flatMap((span) => {
    const source = span.muted ? undefined : transcripts.get(span.assetId)
    function passage(
      start: number,
      end: number,
      text: string | null,
    ): NarrativePassage {
      return {
        assetId: span.assetId,
        ...(span.muted ? { muted: true as const } : {}),
        assetName: names.get(span.assetId) ?? span.assetId,
        sourceStart: start,
        sourceEnd: end,
        timelineStart: span.timelineStart + (start - span.start) / span.speed,
        timelineEnd: span.timelineStart + (end - span.start) / span.speed,
        text: text?.trim() || null,
        audition:
          '#ve-source/' +
          encodeURIComponent(span.assetId) +
          '/' +
          start +
          '/' +
          end,
      }
    }
    const rows: NarrativePassage[] = []
    let cursor = span.start
    for (const seg of source?.segments ?? []) {
      const start = Math.max(span.start, seg.start)
      const end = Math.min(span.end, seg.end)
      if (end <= start + epsilon) continue
      if (start > cursor + epsilon) rows.push(passage(cursor, start, null))
      const full = start <= seg.start + epsilon && end >= seg.end - epsilon
      const tokens = full
        ? []
        : (source?.tokens ?? []).filter(
            (t) =>
              t.start >= start - epsilon &&
              t.end <= end + epsilon &&
              t.end > t.start,
          )
      if (!full && tokens.length) {
        const first = Math.max(start, tokens[0]!.start)
        const last = Math.min(end, tokens.at(-1)!.end)
        if (first > start + epsilon) rows.push(passage(start, first, null))
        const text = tokens
          .map((t) => t.text)
          .join(' ')
          .replace(/(?<=[\p{Script=Han}])\s+(?=[\p{Script=Han}])/gu, '')
        rows.push(passage(first, last, text))
        if (end > last + epsilon) rows.push(passage(last, end, null))
      } else {
        rows.push(passage(start, end, full ? seg.text : null))
      }
      cursor = Math.max(cursor, end)
    }
    if (cursor < span.end - epsilon) rows.push(passage(cursor, span.end, null))
    return rows
  })
}

function structureChanges(before: Span[], after: Span[]): string[] {
  const reasons = new Set<string>()
  // A second A→B edit can join entirely different sentences from the same two files.
  const originalCut = (left: Span, right: Span) =>
    before.some(
      (span, i) =>
        i > 0 &&
        span.assetId === right.assetId &&
        before[i - 1]!.assetId === left.assetId &&
        Math.abs(span.start - right.start) <= 0.05 &&
        Math.abs(before[i - 1]!.end - left.end) <= 0.05,
    )
  // Compare original timeline positions, including existing deliberate non-linear edits.
  let previousPosition: number | undefined
  let previousIndex = -1
  for (const [i, span] of after.entries()) {
    const prev = after[i - 1]
    const matches = before
      .map((b, index) => ({ b, index }))
      .filter(({ b }) => intersects(b, span))
    const match =
      matches.find(({ index }) => index >= previousIndex) ?? matches[0]
    if (match) {
      const position =
        match.b.timelineStart +
        (Math.max(match.b.start, span.start) - match.b.start) / match.b.speed
      if (
        previousPosition !== undefined &&
        position < previousPosition - epsilon
      )
        reasons.add(i === 1 ? '开场倒叙或段落调序' : '段落调序')
      previousPosition = position
      previousIndex = match.index
    }
    if (!prev) continue
    if (prev.assetId !== span.assetId && !originalCut(prev, span))
      reasons.add('跨素材叙事拼接')
    if (prev.assetId === span.assetId && prev.end > span.start + epsilon) {
      const existing = before.some(
        (b, j) =>
          j > 0 &&
          intersects(b, span) &&
          intersects(before[j - 1]!, prev) &&
          before[j - 1]!.end > b.start + epsilon,
      )
      if (!existing) reasons.add(i === 1 ? '开场倒叙或段落调序' : '段落调序')
    }
  }
  return [...reasons]
}

/** The write guard must also see silent picture and still-image ordering, even without ASR. */
export function narrativeOrderChanges(
  before: VideoProject,
  after: VideoProject,
) {
  const reasons = new Set<string>()
  const tracks = new Set([...before.tracks, ...after.tracks].map((t) => t.id))
  const story = (p: VideoProject) =>
    p.clips.filter(
      (c) =>
        !['music', 'ambience', 'soundEffect'].includes(
          c.audioUsage?.role ?? '',
        ),
    )
  const old = story(before)
  const current = story(after)
  for (const id of tracks) {
    const earlier = spansInOrder(old.filter((c) => c.trackId === id))
    const next = spansInOrder(current.filter((c) => c.trackId === id))
    if (!earlier.length || signature(earlier) === signature(next)) continue
    for (const reason of structureChanges(earlier, next)) reasons.add(reason)
  }
  // Detect a shot crossing another track. Tied starts have no precedence.
  const positions = new Map(old.map((c) => [c.id, c.timelineStart]))
  let latest = -Infinity,
    group = -Infinity,
    at = -Infinity
  for (const c of current.sort((a, b) => a.timelineStart - b.timelineStart)) {
    const prior = positions.get(c.id)
    if (prior === undefined) continue
    if (c.timelineStart > at + epsilon) {
      latest = Math.max(latest, group)
      group = -Infinity
      at = c.timelineStart
    }
    if (prior < latest - epsilon) reasons.add('段落调序')
    group = Math.max(prior, group)
  }
  const reordered = (a: string[], b: string[]) => {
    const ranks = new Map(a.map((id, i) => [id, i]))
    let prev = -1
    for (const id of b) {
      const rank = ranks.get(id)
      if (rank === undefined) continue
      if (rank < prev) return true
      prev = rank
    }
    return false
  }
  const scenes = (p: VideoProject) =>
    p.structure?.chapters.flatMap((c) => c.scenes.map((s) => s.id)) ?? []
  const motion = (p: VideoProject) =>
    [...(p.motionScenes ?? [])]
      .sort((a, b) => a.startFrame - b.startFrame)
      .map((s) => s.id)
  if (
    reordered(scenes(before), scenes(after)) ||
    reordered(motion(before), motion(after))
  )
    reasons.add('段落调序')
  return [...reasons]
}

export interface NarrativeContext {
  captionWarnings?: string[]
  scope: readonly (string | number)[]
  before: VideoProject
  after: VideoProject
  assemble?: boolean
  protectedSections?: readonly ProtectedSection[]
  mustKeep?: readonly string[]
  brief?(): Promise<string | undefined>
  transcripts(ids: string[]): Promise<ReadonlyMap<string, SourceTranscript>>
}

export async function compareNarrative(
  context: NarrativeContext,
): Promise<NarrativeReview | undefined> {
  const tracks = new Set(
    [...context.before.tracks, ...context.after.tracks]
      .filter((t) => t.index === 0 || t.kind === 'audio')
      .map((t) => t.id),
  )
  // Pure mix edits on an explicitly marked background track do not remove a
  // passage. Use the same candidate IDs on both sides so adding a role by
  // itself cannot manufacture a removal. Explicitly protected ranges still count.
  const speechCandidateIds = new Set(
    [...context.before.clips, ...context.after.clips]
      .filter(
        (clip) =>
          !['music', 'soundEffect', 'ambience'].includes(
            clip.audioUsage?.role ?? '',
          ) ||
          context.protectedSections?.some((section) =>
            intersects(section, {
              assetId: clip.assetId,
              start: clip.sourceIn,
              end: clip.sourceOut,
            }),
          ),
      )
      .map((clip) => clip.id),
  )
  const forTrack = (project: VideoProject, id: string): VideoProject => ({
    ...project,
    tracks: project.tracks
      .filter((t) => t.id === id)
      .map((t) => ({ ...t, index: 0 })),
    clips: project.clips.filter(
      (c) =>
        c.trackId === id &&
        (project.tracks.find((t) => t.id === id)?.kind !== 'audio' ||
          (speechCandidateIds.has(c.id) && !c.muted && c.volume > 0)),
    ),
  })
  const reviews: NarrativeReview[] = []
  for (const id of tracks) {
    const before = forTrack(context.before, id),
      after = forTrack(context.after, id)
    if (!before.clips.length && !after.clips.length) continue
    const review = await compareTrack({
      ...context,
      before,
      after,
      scope: [...context.scope, id],
    })
    if (review) reviews.push(review)
  }
  const first = reviews[0]
  if (reviews.length < 2 || !first) return first
  const order = (rows: NarrativePassage[]) =>
    rows.sort((a, b) => (a.timelineStart ?? 0) - (b.timelineStart ?? 0))
  return {
    ...first,
    proposalId: createHash('sha256')
      .update(JSON.stringify(reviews.map((r) => r.proposalId)))
      .digest('hex'),
    reasons: [...new Set(reviews.flatMap((r) => r.reasons))],
    repair: reviews.flatMap((r) => r.repair),
    source: order(reviews.flatMap((r) => r.source)),
    candidate: order(reviews.flatMap((r) => r.candidate)),
    removed: order(reviews.flatMap((r) => r.removed)),
    protectedSections: order(reviews.flatMap((r) => r.protectedSections)),
  }
}
export function timelineCaptions(project: VideoProject): NarrativeCaption[] {
  return project.subtitles
    .slice()
    .sort((a, b) => a.start - b.start)
    .map((cue) => ({
      timelineStart: cue.start,
      timelineEnd: cue.end,
      text: cue.text,
      placeholder:
        /^(?:字幕|字幕文本|请输入字幕|待补字幕|待转写|待填写|占位|placeholder|caption)(?:\s*\d+)?[。.！!]?$/iu.test(
          cue.text.trim(),
        ),
    }))
}
async function compareTrack(
  context: NarrativeContext,
): Promise<NarrativeReview | undefined> {
  const before = sequence(context.before)
  const after = sequence(context.after, context.before)
  if (signature(before) === signature(after)) return
  const reasons = structureChanges(before, after)
  const reference = before.slice()
  // A first rough assembly has no former timeline. Compare against the actual source
  // extent of the assets used, in library order, without claiming unused assets were cut.
  if (!before.length || context.assemble || reasons.length) {
    const previous = before.at(-1)
    let timelineStart = previous
      ? previous.timelineStart +
        (previous.end - previous.start) / previous.speed
      : 0
    const ids = new Set(after.map((s) => s.assetId))
    for (const a of context.after.assets) {
      if (
        !ids.has(a.id) ||
        !a.duration ||
        before.some((span) => span.assetId === a.id)
      )
        continue
      reference.push({
        assetId: a.id,
        start: 0,
        end: a.duration,
        timelineStart,
        speed: 1,
      })
      timelineStart += a.duration
    }
  }
  const deleted = reference.flatMap((span) => subtract(span, after))
  if (!reasons.length && !deleted.length) return
  const transcripts = await context.transcripts([
    ...new Set([...reference, ...after].map((s) => s.assetId)),
  ])
  const source = passages(reference, context.before, transcripts)
  const candidate = passages(after, context.after, transcripts)
  const removed = passages(deleted, context.before, transcripts)
  const options: ProtectedSection[] = [...(context.protectedSections ?? [])]
  const fromPassage = (row: NarrativePassage, label: string) => ({
    assetId: row.assetId,
    start: row.sourceStart,
    end: row.sourceEnd,
    label,
  })
  const spoken = source.filter((row) => row.text && meaningful(row.text))
  const opening = spoken[0]
  const closing = spoken.at(-1)
  if (opening) options.push(fromPassage(opening, '引入'))
  if (closing) options.push(fromPassage(closing, '结语'))
  // For footage without text, use whole real first/last clips as auditionable units.
  if (!opening && before.length > 0)
    options.push({ ...before[0]!, label: '开场片段' })
  if (!closing && before.length > 0)
    options.push({ ...before.at(-1)!, label: '收尾片段' })
  const brief = await context.brief?.()
  const keep = [
    ...(context.mustKeep ?? []),
    ...(brief
      ?.split(/^## 必留内容\s*$/m)[1]
      ?.split(/^## /m)[0]
      ?.split('\n')
      .map((line) => line.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean) ?? []),
  ]
  for (const row of spoken) {
    const text = clean(row.text!)
    for (const label of keep) {
      const needle = clean(label)
      if (
        needle &&
        (text.includes(needle) ||
          (text.length >= 5 && needle.includes(text)) ||
          (/步骤|[一二三四五六七八九十\d]步/.test(label) &&
            /第[一二三四五六七八九十\d]+步/.test(row.text!)))
      )
        options.push(fromPassage(row, label))
    }
  }
  const protectedSections: NarrativePassage[] = []
  const counted = new Set<string>()
  for (const section of options) {
    const original = reference.filter((s) => intersects(s, section))
    if (!original.length) continue
    const key = JSON.stringify([
      section.assetId,
      section.start,
      section.end,
      section.label,
    ])
    if (counted.has(key)) continue
    counted.add(key)
    const originalSpans = original.map((s) => {
      const start = Math.max(s.start, section.start)
      return {
        ...s,
        start,
        end: Math.min(s.end, section.end),
        timelineStart: s.timelineStart + (start - s.start) / s.speed,
      }
    })
    const rows = passages(originalSpans, context.before, transcripts).map(
      (r) => ({ ...r, label: section.label }),
    )
    protectedSections.push(...rows)
    const requiredSeconds = originalSpans.reduce(
      (sum, o) => sum + o.end - o.start,
      0,
    )
    const retained = originalSpans
      .flatMap((o) =>
        after
          .filter((s) => intersects(s, o))
          .map((s) => Math.min(s.end, o.end) - Math.max(s.start, o.start)),
      )
      .reduce((a, b) => a + b, 0)
    // Breath guards can leave a few milliseconds on each side of an excised sentence.
    if (retained >= Math.min(requiredSeconds * 0.12, 0.15)) continue
    // An equivalent clean retake keeps the spoken opening/conclusion during speech cleanup.
    const quote = clean(rows.map((r) => r.text ?? '').join(''))
    if (
      quote &&
      ['引入', '结语'].includes(section.label) &&
      candidate.some(
        (row) =>
          row.assetId === section.assetId &&
          row.text &&
          clean(row.text) === quote,
      )
    )
      continue
    reasons.push('整段移除：' + section.label)
  }
  if (!reasons.length) return
  const repair: string[] = []
  for (const [i, span] of after.entries()) {
    if (
      span.end - span.start < 0.55 &&
      !before.some(
        (b) =>
          Math.abs(b.start - span.start) < epsilon &&
          Math.abs(b.end - span.end) < epsilon &&
          b.assetId === span.assetId,
      )
    )
      repair.push(
        '核对或修复新出现的孤立短片段：' +
          span.assetId +
          ' ' +
          span.start +
          '–' +
          span.end +
          ' 秒',
      )
    const duplicate = (b: Span) =>
      b.assetId === span.assetId &&
      Math.min(b.end, span.end) - Math.max(b.start, span.start) > 0.25
    if (
      after.slice(0, i).some(duplicate) &&
      before.filter(duplicate).length < 2
    )
      repair.push(
        '核对重复使用的同源区间：' +
          span.assetId +
          ' ' +
          span.start +
          '–' +
          span.end +
          ' 秒',
      )
  }
  const data = {
    captionWarnings: context.captionWarnings ?? [],
    sourceCaptions: timelineCaptions(context.before),
    candidateCaptions: timelineCaptions(context.after),
    reasons: [...new Set(reasons)],
    source,
    candidate,
    removed,
    protectedSections,
    repair,
  }
  const proposalId = createHash('sha256')
    .update(JSON.stringify([context.scope, reference, after, data]))
    .digest('hex')
  return {
    proposalId,
    readMore:
      'Long result: use video_project_read (ordinary) or video_analyze_workspace (precision) with narrativePage {proposalId,section,offset}. Read source, candidate, removed, protectedSections, sourceCaptions, candidateCaptions through nextOffset.',
    ...data,
  }
}

export const narrativeQuestionId = 'narrative-structure'
function timecode(t: number) {
  const ms = Math.round(t * 1000)
  return (
    Math.floor(ms / 60000) +
    ':' +
    ((ms % 60000) / 1000).toFixed(3).padStart(6, '0')
  )
}
function markdown(review: NarrativeReview) {
  const escape = (s: string) =>
    s.replace(/[\r\n]+/g, ' ').replace(/[\\`*_[\]<>!#~&|]/g, '\\$&')
  function list(title: string, rows: NarrativePassage[]) {
    return (
      '## ' +
      title +
      '\n\n' +
      (rows
        .map(
          (row) =>
            '- ' +
            (row.label ? escape(row.label) + ' · ' : '') +
            escape(row.assetName) +
            ' [' +
            timecode(row.sourceStart) +
            '–' +
            timecode(row.sourceEnd) +
            '](' +
            row.audition +
            ') ' +
            (row.text
              ? escape(row.text)
              : row.muted
                ? '该片段已静音，可试听原文件。'
                : '该区间没有可靠文字，可试听原片。'),
        )
        .join('\n') || '无')
    )
  }
  function captions(title: string, cues: NarrativeCaption[]) {
    return (
      '## ' +
      title +
      '\n\n' +
      (cues
        .map(
          (cue) =>
            '- ' +
            timecode(cue.timelineStart) +
            '–' +
            timecode(cue.timelineEnd) +
            ' ' +
            (cue.placeholder ? '〔占位字幕〕' : '') +
            escape(cue.text),
        )
        .join('\n') || '时间线上没有字幕。')
    )
  }
  return [
    '# 结构剪辑确认',
    ...review.reasons.map(escape),
    ...(review.captionWarnings ?? []).map(escape),
    captions('候选成片字幕 · 时间线时间', review.candidateCaptions),
    list('删去的原声', review.removed),
    list('受保护段落', review.protectedSections),
    captions('改动前字幕 · 时间线时间', review.sourceCaptions),
    list('源片段原声全文', review.source),
    list('候选成片原声全文', review.candidate),
  ].join('\n\n')
}

export function requireReviewedSplices(review: NarrativeReview) {
  if (review.repair.length)
    throw new EmperorError(
      '先修复候选成片，再重新预演：' + review.repair.join('；'),
      'narrative_repair_required',
    )
}

export type ConfirmNarrative = (review: NarrativeReview) => Promise<void>
export async function askNarrative(
  questions: Pick<UserQuestionService, 'ask'> | undefined,
  ctx: Pick<ToolRunContext, 'agent' | 'callId' | 'signal'>,
  review: NarrativeReview,
  treatment?: string,
) {
  requireReviewedSplices(review)
  if (!questions || !ctx.agent)
    throw new EmperorError(
      '无法展示结构确认卡，工程尚未写入。',
      'narrative_confirmation_unavailable',
    )
  const response = await questions.ask({
    agent: ctx.agent,
    callId: ctx.callId,
    signal: ctx.signal,
    questions: [
      {
        id: narrativeQuestionId,
        header: '结构剪辑',
        question: '是否采用这版叙事顺序和删减？',
        detail: [markdown(review), treatment].filter(Boolean).join('\n\n'),
        narrativeReview: treatment
          ? { ...review, treatmentMarkdown: treatment }
          : review,
        options: [
          { id: 'approve', label: '采用这个剪法' },
          { id: 'revise', label: '退回修改' },
        ],
      },
    ],
  })
  if (response.outcome !== 'answered') return { kind: response.outcome }
  const answer = response.answers[narrativeQuestionId]
  if (
    answer?.selectedOptionIds?.length !== 1 ||
    answer.selectedOptionIds[0] !== 'approve' ||
    answer.custom
  )
    return {
      kind: 'keep-planning' as const,
      feedback: answer?.custom || '用户要求修改这个剪法。',
    }
  ctx.signal.throwIfAborted()
  return { kind: 'approved' as const }
}
export function narrativeAnswerer(
  questions: Pick<UserQuestionService, 'ask'> | undefined,
  ctx: ToolRunContext,
): ConfirmNarrative {
  return async (review) => {
    const outcome = await askNarrative(questions, ctx, review)
    if (outcome.kind !== 'approved')
      throw new EmperorError(
        outcome.feedback || '结构确认未完成。',
        'narrative_review_declined',
      )
  }
}

export interface NarrativePendingState {
  status: 'none' | 'pending_confirmation' | 'approved'
  proposalId?: string
  reasons?: string[]
  startedAt?: string
  expiresAt?: string
}

/** One actual preview per session. An ID alone cannot sign a candidate. */
export class NarrativeReviewGate {
  private readonly protectedBySession = new Map<
    string,
    { binding: string; sections: ProtectedSection[] }
  >()
  sections(
    sessionId: string,
    binding: string,
    given: readonly ProtectedSection[] = [],
  ) {
    const prior = this.protectedBySession.get(sessionId)
    const sections = new Map<string, ProtectedSection>()
    for (const s of [
      ...(prior?.binding === binding ? prior.sections : []),
      ...given,
    ]) {
      sections.set(JSON.stringify([s.assetId, s.start, s.end, s.label]), s)
    }
    const result = [...sections.values()]
    if (result.length)
      this.protectedBySession.set(sessionId, { binding, sections: result })
    else this.protectedBySession.delete(sessionId)
    return result
  }
  private readonly previews = new Map<
    string,
    {
      review: NarrativeReview
      approved: boolean
      pending?: Promise<void>
      pendingAbort?: AbortController
      startedAt?: string
      expiresAt?: string
    }
  >()

  pendingStatus(sessionId: string): NarrativePendingState {
    const saved = this.previews.get(sessionId)
    if (!saved) return { status: 'none' }
    if (saved.approved) {
      return {
        status: 'approved',
        proposalId: saved.review.proposalId,
        reasons: saved.review.reasons,
      }
    }
    if (saved.pending) {
      return {
        status: 'pending_confirmation',
        proposalId: saved.review.proposalId,
        reasons: saved.review.reasons,
        startedAt: saved.startedAt,
        expiresAt: saved.expiresAt,
      }
    }
    return {
      status: 'none',
      proposalId: saved.review.proposalId,
      reasons: saved.review.reasons,
    }
  }

  cancelPending(sessionId: string): {
    cancelled: boolean
    proposalId?: string
  } {
    const saved = this.previews.get(sessionId)
    if (!saved) return { cancelled: false }
    const proposalId = saved.review.proposalId
    saved.pendingAbort?.abort()
    this.previews.delete(sessionId)
    return { cancelled: true, proposalId }
  }
  read(sessionId: string, request: NarrativePageRequest) {
    const review = this.previews.get(sessionId)?.review
    if (!review || request.proposalId !== review.proposalId)
      throw new EmperorError(
        '这版候选稿已替换，请重新预演。',
        'narrative_preview_required',
      )
    const items = review[request.section]
    const rows: Array<(typeof items)[number]> = []
    let size = 0
    for (let i = request.offset; i < items.length; i++) {
      const row = items[i]!
      const bytes = Buffer.byteLength(JSON.stringify(row), 'utf8')
      if (rows.length && size + bytes > 24000) break
      rows.push(row)
      size += bytes
    }
    const end = request.offset + rows.length
    return {
      proposalId: review.proposalId,
      section: request.section,
      offset: request.offset,
      total: items.length,
      nextOffset: end < items.length ? end : null,
      rows,
    }
  }
  preview(sessionId: string, review?: NarrativeReview) {
    if (!review) this.previews.delete(sessionId)
    else if (
      this.previews.get(sessionId)?.review.proposalId !== review.proposalId
    )
      this.previews.set(sessionId, { review, approved: false })
    return review
  }
  async confirm(
    sessionId: string,
    review: NarrativeReview | undefined,
    id: string | undefined,
    ask?: ConfirmNarrative,
    options?: { timeoutMs?: number },
  ) {
    if (!id && !review) return
    const saved = this.previews.get(sessionId)
    if (
      !id ||
      !review ||
      review.proposalId !== id ||
      !saved ||
      saved.review.proposalId !== id
    )
      throw new EmperorError(
        '请先预演当前结构，通读源稿和候选稿，修复衔接，再携带本次 narrativeReviewId 提交。',
        'narrative_preview_required',
      )
    requireReviewedSplices(review)
    if (!saved.approved) {
      if (!saved.pending && !ask)
        throw new EmperorError(
          '这版结构尚未获得确认。',
          'narrative_confirmation_required',
        )
      const timeoutMs = options?.timeoutMs
      if (!saved.pending) {
        const now = Date.now()
        saved.startedAt = new Date(now).toISOString()
        saved.expiresAt = timeoutMs
          ? new Date(now + timeoutMs).toISOString()
          : undefined
        saved.pendingAbort = new AbortController()
        saved.pending = Promise.resolve()
          .then(() => ask!(review))
          .then(() => {
            if (this.previews.get(sessionId) === saved) {
              saved.approved = true
              delete saved.pending
              delete saved.pendingAbort
            }
          })
          .catch((error) => {
            if (this.previews.get(sessionId) === saved) {
              this.previews.delete(sessionId)
            }
            throw error
          })
      }
      if (timeoutMs && timeoutMs > 0) {
        let timer: ReturnType<typeof setTimeout> | undefined
        const timedOut = Symbol('narrative_timeout')
        const outcome = await Promise.race([
          saved.pending,
          new Promise<typeof timedOut>((resolve) => {
            timer = setTimeout(() => resolve(timedOut), timeoutMs)
            timer.unref?.()
          }),
        ]).finally(() => {
          if (timer) clearTimeout(timer)
        })
        if (outcome === timedOut) {
          throw new EmperorError(
            JSON.stringify({
              status: 'pending_confirmation',
              narrativeReviewId: review.proposalId,
              reasons: review.reasons,
              startedAt: saved.startedAt,
              expiresAt: saved.expiresAt,
              message:
                '结构剪辑等待桌面端确认已超过本次等待时限；可调用 video_edit_preview({ pendingNarrativeAction: "status" }) 查询状态，或传 "cancel" 取消待确认卡片。',
            }),
            'narrative_confirmation_pending',
          )
        }
      } else {
        await saved.pending
      }
      if (this.previews.get(sessionId) !== saved)
        throw new EmperorError(
          '候选结构已变化，请重新预演。',
          'narrative_preview_required',
        )
      saved.approved = true
    }
  }
  clear(sessionId: string) {
    const saved = this.previews.get(sessionId)
    saved?.pendingAbort?.abort()
    this.previews.delete(sessionId)
    this.protectedBySession.delete(sessionId)
  }
}
