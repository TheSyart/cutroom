import { experiment, explanationPlan } from './visual-explanation'
import { AsyncLocalStorage } from 'node:async_hooks'
import { z } from 'zod'
// Restricted to the newly synthesized asset during placement and caption binding.
export const approvedSpeech = new AsyncLocalStorage<
  { assetId: string; text: string; revision: number } | undefined
>()
const note = z.string().trim().min(1).max(1200)
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)
const hook = z
  .object({
    line: note,
    frame: note,
    change: note,
    sound: note,
    comparison: note,
  })
  .strict()
const shot = z
  .object({ cue: note, action: note, camera: note, sound: note })
  .strict()
const paragraph = z
  .object({
    id: key,
    speech: z
      .string()
      .min(1)
      .max(8000)
      .refine((s) => !!s.trim()),
    caption: note,
    motion: note,
    camera: note,
    bgm: note,
    sfx: note,
    focus: z.boolean().default(false),
    shots: z.array(shot).max(30).default([]),
    concepts: z.array(key).max(30).default([]),
  })
  .strict()
const concept = z
  .object({
    id: key,
    term: note,
    question: note,
    depth: z.enum(['deep', 'short', 'label', 'none']),
    reason: note,
    demonstration: note,
    experiment: experiment.optional(),
    limit: note,
  })
  .strict()
export const screenplaySchema = z
  .object({
    revision: z.number().int().positive(),
    segments: z.array(paragraph).min(1).max(300),
    concepts: z.array(concept).max(100).default([]),
    opening: z
      .object({
        candidates: z.array(hook).min(3).max(8),
        selected: z.number().int().nonnegative(),
        reason: note,
        payoff: key,
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine(({ segments, concepts, opening }, ctx) => {
    const invalid = (message: string) =>
      ctx.addIssue({ code: 'custom', message })
    const ids = new Set(segments.map((s) => s.id)),
      terms = new Map(concepts.map((c) => [c.id, c]))
    if (ids.size !== segments.length || terms.size !== concepts.length)
      invalid('段落或概念编号重复')
    if (segments.map((s) => s.speech).join('').length > 100000)
      invalid('口播超长')
    if (opening) {
      const chosen = opening.candidates[opening.selected]
      if (
        !chosen ||
        !segments[0]!.speech.startsWith(chosen.line) ||
        !ids.has(opening.payoff)
      )
        invalid('请核对选中首句和兑现段落')
      if (
        new Set(
          opening.candidates.map((c) =>
            JSON.stringify([c.line, c.frame, c.change]),
          ),
        ).size !== opening.candidates.length
      )
        invalid('开头备选重复')
    }
    for (const [i, s] of segments.entries()) {
      if (s.concepts.some((id) => !terms.has(id)))
        invalid('概念引用不存在 ' + s.id)
      if (
        (!i ||
          s.focus ||
          s.concepts.some((id) => terms.get(id)?.depth === 'deep')) &&
        !s.shots.length
      )
        invalid('重点段缺少逐镜设计 ' + s.id)
    }
  })
type Script = z.infer<typeof screenplaySchema>
export function spoken(s: Script) {
  return s.segments.map((p) => p.speech).join('')
}
export function scriptViews(s: Script, prior?: Script) {
  const prev = new Map(prior?.segments.map((p) => [p.id, p]))
  const oldTerms = new Map(prior?.concepts.map((c) => [c.id, c]))
  const changedTerms = new Set(
    s.concepts
      .filter((c) => JSON.stringify(c) !== JSON.stringify(oldTerms.get(c.id)))
      .map((c) => c.id),
  )
  const affected = new Set<string>()
  if (prior) {
    const mark = (list: Script['segments'], i: number) =>
      list.slice(Math.max(0, i - 1), i + 2).forEach((p) => affected.add(p.id))
    const indices = new Set(s.segments.map((p) => p.id))
    const predecessor = new Map(
      prior.segments.map((p, i) => [p.id, prior.segments[i - 1]?.id]),
    )
    for (const [i, p] of s.segments.entries()) {
      if (
        JSON.stringify(p) !== JSON.stringify(prev.get(p.id)) ||
        p.concepts.some((id) => changedTerms.has(id)) ||
        s.segments[i - 1]?.id !== predecessor.get(p.id)
      )
        mark(s.segments, i)
    }
    prior.segments.forEach((p, i) => {
      if (!indices.has(p.id)) mark(prior.segments, i)
    })
    if (
      JSON.stringify(s.opening) !== JSON.stringify(prior.opening) ||
      [s.opening, prior.opening].some((o) => o && affected.has(o.payoff))
    )
      affected.add(s.segments[0]!.id)
  }
  const plan = explanationPlan(s)
  return {
    revision: s.revision,
    spoken: spoken(s),
    ...(plan.length && { explanationPlan: plan }),
    checkSegments: [...affected],
  }
}
