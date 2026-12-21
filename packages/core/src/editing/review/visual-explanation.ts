import { z } from 'zod'
import { EmperorError } from '../../errors'

// The screenplay imports experiment below. Read only the fields used for
// visual verification, without depending on the containing script schema.
type Script = {
  concepts: readonly {
    id: string
    term: string
    depth: string
    experiment?: z.infer<typeof experiment>
  }[]
  segments: readonly {
    id: string
    concepts: readonly string[]
    shots: readonly unknown[]
  }[]
}
const detail = z.string().trim().min(2).max(400)
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)
const normalize = (value: string) =>
  value.normalize('NFKC').replace(/[\s\p{P}]/gu, '')
const different = (a: string, b: string) =>
  !!normalize(a) && !!normalize(b) && normalize(a) !== normalize(b)

export const experiment = z
  .strictObject({
    anchor: detail,
    variable: detail,
    before: detail,
    after: detail,
    misreading: detail,
    payoff: key,
  })
  .refine((x) => different(x.before, x.after), '示范前后的可见状态要有区别')

export function explanationPlan(script?: Script) {
  return (script?.concepts ?? []).flatMap((c) =>
    c.depth === 'deep' && c.experiment
      ? [{ conceptId: c.id, term: c.term, ...c.experiment }]
      : [],
  )
}

// Enforce at creation/proposal only. Existing ledgers and old projects still parse.
export function checkPlan(script?: Script) {
  if (!script) return
  for (const c of script.concepts) {
    if (c.depth !== 'deep') continue
    const payoff = script.segments.find((s) => s.id === c.experiment?.payoff)
    if (!payoff?.concepts.includes(c.id) || !payoff.shots.length)
      throw new EmperorError(
        '深度概念 ' +
          c.id +
          ' 需要 experiment {anchor,variable,before,after,misreading,payoff}，兑现段须引用该概念并给出镜头。',
        'invalid_edit',
      )
  }
}

const repair = {
  textOnly: '遮去解释文字后重做主体前后变化，在结果出现后再命名。',
  decoration: '保留同一参照物，仅改变关键条件，让动作产生可见结果。',
  discontinuous: '补回相邻镜头的主体对应关系，保留位置、运动方向或形态线索。',
  unclear: '分开原因和结果，减去争夺视线的动作，留出辨认结果的时间。',
}
export const explanationReview = z
  .strictObject({
    conceptId: key,
    start: z.number().nonnegative(),
    end: z.number().positive(),
    before: detail,
    after: detail,
    inference: detail,
    result: z.enum([
      'visible',
      'textOnly',
      'decoration',
      'discontinuous',
      'unclear',
    ]),
  })
  .refine((x) => x.end > x.start, '请按原片时间先后标注两次观察')
type Review = z.infer<typeof explanationReview>
export function assessExplanations(
  script: Script | undefined,
  duration: number,
  evidence: Review[] = [],
) {
  const plan = explanationPlan(script)
  const seen = new Set<string>()
  const pairs = new Set<string>()
  const issues = []
  for (const e of evidence) {
    const c = plan.find((x) => x.conceptId === e.conceptId)
    if (!c || seen.has(e.conceptId) || e.end >= duration)
      throw new EmperorError(
        '动效观察需使用本稿概念编号，每项一次，时间必须落在片内。',
        'invalid_edit',
      )
    seen.add(c.conceptId)
    if (e.result === 'visible') {
      const pair = JSON.stringify([normalize(e.before), normalize(e.after)])
      if (
        !different(e.before, e.after) ||
        pairs.has(pair) ||
        !different(e.inference, e.after) ||
        !different(e.inference, e.before)
      )
        throw new EmperorError(
          '请逐项给出不同的前后画面和观众能推断的关系，不能复用同一对观察。',
          'invalid_edit',
        )
      pairs.add(pair)
    } else {
      issues.push({
        at: e.end,
        severity: 'required' as const,
        observation: (
          '【' +
          c.term +
          ' / ' +
          c.payoff +
          '】' +
          e.before +
          ' → ' +
          e.after +
          '。' +
          e.inference
        ).slice(0, 1600),
        change: repair[e.result],
      })
    }
  }
  const missing = plan.filter((c) => !seen.has(c.conceptId))
  if (missing.length)
    throw new EmperorError(
      '完整自检缺少 assessment.explanations 的实看片段：' +
        missing.map((c) => c.conceptId).join('、'),
      'invalid_edit',
    )
  return issues
}
