import { createHash } from 'node:crypto'
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5'
import { z } from 'zod'
import { creativeBriefSchema } from './creative-schema'
import {
  protectedSectionSchema,
  narrativeOrderChanges,
  timelineCaptions,
  type NarrativeReview,
} from '../narrative-review'
import { programDuration } from '../timeline-layout'
import type { MotionScene, VideoClip, VideoProject } from '../types'

import { approvedSpeech, screenplaySchema, spoken } from './screenplay'
const text = z.string().trim().min(1).max(1600)
const seconds = z.number().positive().max(86400)
export const directionPolicySchema = z
  .object({
    direction: text,
    screenplay: screenplaySchema.optional(),
    creative: creativeBriefSchema.optional(),
    audience: text.optional(),
    input: z.enum(['topic', 'lockedScript', 'footage', 'shorten']).optional(),
    originalWording: z.string().min(1).max(100000).optional(),
    lockWording: z.boolean().optional(),
    allowRedub: z.boolean().optional(),
    protectedFacts: z.array(text).max(100).optional(),
    protectedCases: z.array(protectedSectionSchema).max(100).optional(),
    protectedSections: z.array(protectedSectionSchema).max(200).default([]),
    allowReorder: z.boolean().default(false),
    allowSplice: z.boolean().default(false),
    duration: z
      .object({
        minSeconds: seconds.optional(),
        maxSeconds: seconds.optional(),
      })
      .strict()
      .refine(
        (d) =>
          (d.minSeconds !== undefined || d.maxSeconds !== undefined) &&
          (d.minSeconds ?? 0) <= (d.maxSeconds ?? 86400),
        '至少指定一个有效的时长边界。',
      )
      .optional(),
  })
  .strict()
  .superRefine((p, ctx) => {
    const s = p.screenplay
    if (!s) return
    if (!p.input || (p.input === 'topic') !== !!s.opening)
      ctx.addIssue({ code: 'custom', message: '只有选题新稿需要提供开头比选' })
    if (
      (p.input === 'lockedScript' || p.lockWording) &&
      p.originalWording !== spoken(s)
    )
      ctx.addIssue({ code: 'custom', message: '文稿须与锁定原文逐字一致' })
  })
export type DirectionPolicy = z.infer<typeof directionPolicySchema>

const audible = (c: VideoClip) =>
  !c.muted &&
  c.volume > 0 &&
  (!c.gainKeyframes?.length || c.gainKeyframes.some((k) => k.gain > 0))
const isSpeech = (clip: VideoClip) =>
  !['music', 'ambience', 'soundEffect'].includes(clip.audioUsage?.role ?? '')
function covers(clips: VideoClip[], from: number, to: number, sound: boolean) {
  let cursor = from
  for (const c of clips) {
    if (c.sourceIn > cursor + 0.0001) break
    if (!sound || audible(c)) cursor = Math.max(cursor, c.sourceOut)
    if (cursor >= to - 0.0001) return true
  }
  return false
}
function bySource(project: VideoProject) {
  const groups = new Map<string, VideoClip[]>()
  for (const clip of project.clips) {
    const clips = groups.get(clip.assetId) ?? []
    clips.push(clip)
    groups.set(clip.assetId, clips)
  }
  for (const clips of groups.values())
    clips.sort((a, b) => a.sourceIn - b.sourceIn)
  return groups
}

function motionCopy(scene: MotionScene) {
  const texts: string[] = []
  function collect(node: DefaultTreeAdapterTypes.ChildNode) {
    if (node.nodeName === '#text' && 'value' in node) texts.push(node.value)
    if ('childNodes' in node && node.nodeName !== 'style')
      node.childNodes.forEach(collect)
  }
  for (const object of scene.objects) {
    parseFragment(object.html).childNodes.forEach(collect)
    // Dynamic text cannot be reconstructed by executing arbitrary author code here.
    if (
      /textContent|innerText|innerHTML|fillText|strokeText|createTextNode|insertAdjacentHTML|\.text\s*\(/i.test(
        object.draw,
      )
    )
      texts.push(object.draw)
  }
  for (const match of [
    scene.style,
    scene.defs,
    ...scene.objects.map((o) => o.html),
  ]
    .join('\n')
    .matchAll(/\bcontent\s*:\s*(['"])(.*?)\1/gi))
    texts.push(match[2]!)
  return texts.join('').trim()
}
const excerpt = (value: string) => value.slice(0, 80) || '（无）'
function compareCopy(
  policy: DirectionPolicy,
  before: VideoProject,
  after: VideoProject,
  locked: boolean,
  reasons: Set<string>,
) {
  const facts = policy.protectedFacts ?? []
  if (!locked && !facts.length) return
  const changed = (label: string, previous: string, next: string) => {
    if (previous === next) return
    const fact = facts.find(
      (value) => previous.includes(value) && !next.includes(value),
    )
    if (locked || fact)
      reasons.add(
        label +
          (fact ? '，受保护事实「' + excerpt(fact) + '」' : '') +
          '：' +
          excerpt(previous) +
          ' → ' +
          excerpt(next),
      )
  }
  const ordered = (project: VideoProject) =>
    [...project.subtitles]
      .sort((a, b) => a.start - b.start)
      .map((c) => c.text)
      .join('')
  const original = ordered(before)
  const next = ordered(after)
  const verbatimAppend =
    policy.originalWording &&
    next.startsWith(original) &&
    policy.originalWording.startsWith(next)
  if (original !== next && !verbatimAppend) {
    const byId = new Map(after.subtitles.map((c) => [c.id, c]))
    const modified = before.subtitles.filter(
      (c) => byId.has(c.id) && byId.get(c.id)!.text !== c.text,
    )
    const trimmed =
      policy.input === 'shorten' &&
      before.subtitles
        .filter((c) => byId.has(c.id))
        .map((c) => c.text)
        .join('') === next
    for (const c of modified)
      changed('字幕原话 ' + c.start + ' 秒', c.text, byId.get(c.id)!.text)
    if (
      !trimmed ||
      facts.some((f) => original.includes(f) && !next.includes(f))
    )
      changed('字幕原话', original, next)
  }
  const scenes = new Map((after.motionScenes ?? []).map((s) => [s.id, s]))
  for (const old of before.motionScenes ?? []) {
    const candidate = scenes.get(old.id)
    if (
      candidate &&
      candidate.version === old.version &&
      candidate.objects === old.objects &&
      candidate.style === old.style &&
      candidate.defs === old.defs &&
      candidate.hideProjectCaptions === old.hideProjectCaptions
    )
      continue
    changed(
      '动效文字「' + old.name + '」',
      motionCopy(old),
      candidate ? motionCopy(candidate) : '',
    )
    if (candidate?.hideProjectCaptions && !old.hideProjectCaptions)
      reasons.add('动效遮蔽原字幕：' + old.name)
  }
  for (const added of after.motionScenes ?? []) {
    if (before.motionScenes?.some((scene) => scene.id === added.id)) continue
    if (added.hideProjectCaptions) reasons.add('动效遮蔽原字幕：' + added.name)
    const copy = motionCopy(added)
    if (
      copy &&
      /\p{N}/u.test(copy) &&
      !original.includes(copy) &&
      !facts.includes(copy)
    )
      reasons.add('新增需核对的动效数字：' + excerpt(copy))
  }
}

export function durationViolation(policy: DirectionPolicy, duration: number) {
  const limits = policy.duration
  if (!limits) return
  if (limits.minSeconds && duration < limits.minSeconds - 0.0001)
    return '时长不足 ' + limits.minSeconds + ' 秒'
  if (limits.maxSeconds && duration > limits.maxSeconds + 0.0001)
    return '时长超出 ' + limits.maxSeconds + ' 秒'
}

/** Bind an authorization to the actual cut and words. IDs minted by preview
 * and commit may differ. Display excerpts and style-only changes are not a key. */
export function directionKey(project: VideoProject) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        project.clips.map((c) => [
          c.assetId,
          c.sourceIn,
          c.sourceOut,
          c.timelineStart,
          c.speed,
          c.muted,
          c.volume,
          c.gainKeyframes?.map((k) => [k.sourceTime, k.gain]),
          c.audioUsage?.role,
        ]),
        project.subtitles.map((c) => [c.start, c.end, c.text]),
        project.motionScenes?.map((s) => [
          s.startFrame,
          s.sourceInFrame,
          s.durationFrames,
          s.hideProjectCaptions,
          motionCopy(s),
        ]),
        project.narrationBindings?.map((b) => [
          b.segmentId,
          b.scriptText,
          b.assetId,
          b.voiceParams,
        ]),
        project.structure?.chapters.map((c) => c.scenes.map((s) => s.id)),
      ]),
    )
    .digest('hex')
}

/** Compare rendered semantics, not a caller-supplied command label. Used by both preview and the locked write. */
export function directionChanges(
  policy: DirectionPolicy,
  before: VideoProject,
  after: VideoProject,
) {
  if (before === after) return []
  const reasons = new Set<string>()
  const original = bySource(before)
  const candidate = bySource(after)
  for (const s of [
    ...policy.protectedSections,
    ...(policy.protectedCases ?? []),
  ]) {
    const required = (original.get(s.assetId) ?? []).filter(
      (c) => c.sourceIn < s.end && c.sourceOut > s.start,
    )
    const clips = candidate.get(s.assetId) ?? []
    if (
      required.some(
        (c) =>
          !covers(
            clips,
            Math.max(c.sourceIn, s.start),
            Math.min(c.sourceOut, s.end),
            audible(c),
          ),
      )
    )
      reasons.add('必留内容发生变化：' + s.label)
  }
  const locked =
    !!policy.lockWording ||
    policy.input === 'lockedScript' ||
    policy.input === 'shorten'
  compareCopy(policy, before, after, locked, reasons)
  const grant = approvedSpeech.getStore()
  const script = policy.screenplay
  const narration =
    grant &&
    script &&
    grant.revision === script.revision &&
    (policy.input === 'topic' || policy.input === 'lockedScript') &&
    (spoken(script).trim() === grant.text ||
      script.segments.some((s) => s.speech.trim() === grant.text))
      ? grant
      : undefined
  if (locked || policy.allowRedub === false || policy.input === 'footage') {
    const stills = new Set(
      [...before.assets, ...after.assets]
        .filter((a) => a.kind === 'image')
        .map((a) => a.id),
    )
    const oldClips = new Map(before.clips.map((c) => [c.id, c]))
    const sourceFootage = new Set(
      before.assets
        .filter((a) => a.origin?.kind !== 'generated' && a.kind === 'video')
        .map((a) => a.id),
    )
    if (!policy.allowRedub)
      for (const c of before.clips) {
        if (!audible(c) || !isSpeech(c) || stills.has(c.assetId)) continue
        const clips = candidate.get(c.assetId) ?? []
        const sameSource = clips.filter(isSpeech)
        if (
          policy.input !== 'shorten' &&
          !covers(sameSource, c.sourceIn, c.sourceOut, true)
        )
          reasons.add(
            '原声被删减、静音或替换：' +
              c.assetId +
              ' ' +
              c.sourceIn +
              '–' +
              c.sourceOut +
              ' 秒',
          )
        if (
          sameSource.some(
            (n) =>
              n.sourceIn < c.sourceOut &&
              n.sourceOut > c.sourceIn &&
              (!audible(n) ||
                (n.gainKeyframes?.some((k) => k.gain === 0) &&
                  JSON.stringify(n.gainKeyframes) !==
                    JSON.stringify(c.gainKeyframes))),
          )
        )
          reasons.add('原声静音：' + c.assetId)
      }
    if (!policy.allowRedub) {
      for (const c of after.clips) {
        if (
          !audible(c) ||
          (narration?.assetId === c.assetId && !oldClips.has(c.id)) ||
          stills.has(c.assetId) ||
          (!isSpeech(c) && !oldClips.has(c.id))
        )
          continue
        if (
          (!locked ||
            (policy.input === 'footage' &&
              before.clips.length === 0 &&
              before.assets.length === 1 &&
              after.assets.some(
                (a) =>
                  a.id === c.assetId &&
                  a.path === before.assets[0]?.path &&
                  a.duration === before.assets[0]?.duration &&
                  a.kind === 'video' &&
                  a.origin?.kind !== 'generated',
              ) &&
              after.clips.length === 1 &&
              after.tracks.some(
                (t) => t.kind === 'video' && t.id === c.trackId,
              ) &&
              c.sourceIn === 0 &&
              c.sourceOut === before.assets[0]?.duration &&
              c.timelineStart === 0 &&
              c.speed === 1 &&
              c.volume === 1 &&
              !c.gainKeyframes?.length)) &&
          sourceFootage.has(c.assetId) &&
          c.audioUsage?.role !== 'narration'
        )
          continue
        if (
          !covers(original.get(c.assetId) ?? [], c.sourceIn, c.sourceOut, true)
        )
          reasons.add(
            '新增或替换配音：' +
              c.assetId +
              ' ' +
              c.sourceIn +
              '–' +
              c.sourceOut +
              ' 秒',
          )
      }
    }
    const scripts = (project: VideoProject) =>
      (project.narrationBindings ?? []).map((b) => [
        b.segmentId,
        b.scriptText,
        ...(!policy.allowRedub ? [b.assetId, b.voiceParams] : []),
      ])
    const previous = scripts(before)
    const next = scripts(after)
    const added = after.narrationBindings?.at(-1)
    const firstBinding =
      narration &&
      added &&
      added.assetId === narration.assetId &&
      added.scriptText === narration.text &&
      next.length === previous.length + 1 &&
      JSON.stringify(previous) === JSON.stringify(next.slice(0, -1))
    if (!firstBinding && JSON.stringify(previous) !== JSON.stringify(next))
      reasons.add('配音原稿或声源发生变化')
  }
  if (policy.duration) {
    const prior = programDuration(before)
    const next = programDuration(after)
    const violation = durationViolation(policy, next)
    if (
      violation &&
      (next > (policy.duration.maxSeconds ?? Infinity)
        ? next > prior + 0.0001
        : next < prior - 0.0001)
    )
      reasons.add(violation + '（' + prior + ' → ' + next + ' 秒）')
  }
  if (!policy.allowReorder || !policy.allowSplice) {
    for (const reason of narrativeOrderChanges(before, after))
      if (
        !(reason === '跨素材叙事拼接'
          ? policy.allowSplice
          : policy.allowReorder)
      )
        reasons.add(reason)
  }
  return [...reasons]
}

export function mergeDirectionReview(
  review: NarrativeReview | undefined,
  policy: DirectionPolicy,
  before: VideoProject,
  after: VideoProject,
  scope: unknown,
): NarrativeReview | undefined {
  const risks = directionChanges(policy, before, after)
  if (!risks.length) return review
  const proposalId = createHash('sha256')
    .update(
      JSON.stringify([
        scope,
        policy,
        review?.proposalId,
        risks,
        directionKey(after),
      ]),
    )
    .digest('hex')
  return {
    ...(review ?? {
      source: [],
      candidate: [],
      removed: [],
      sourceCaptions: timelineCaptions(before),
      candidateCaptions: timelineCaptions(after),
      protectedSections: [],
      repair: [],
    }),
    proposalId,
    reasons: [...new Set([...risks, ...(review?.reasons ?? [])])],
  }
}
