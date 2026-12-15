import { z } from 'zod'

const line = z.string().trim().min(1).max(400)
const time = z.number().min(0).max(86400)
const cost = z.number().nonnegative().finite().max(1000000)
const sha = z.string().regex(/^[a-f0-9]{64}$/)
const unique = (a: string[]) => new Set(a).size === a.length
export const interval = z
  .strictObject({ start: time, end: time })
  .refine((v) => v.end > v.start, '区间必须非空。')
export const foundations = [
  '核心问题和可见答案相符，事实、主体身份与授权内容无误',
  '构图、焦点和景别让观众知道此刻看谁，切换时能接得上',
  '关键动作有前因和反馈，物体、空间和时间关系可信',
  '快慢、停顿和文字出现时机服务理解或情绪，留足观察时间',
  '声音、环境和留白服务动作与叙事，无意外遮蔽和断点',
  '让目标观众能独立复述，关键表达有独特且可辨认的设计',
]
export const genreCriteria = {
  product: '操作能否让人看到使用前后的差别，交互与结果可否追溯',
  knowledge: '隐去答案后能否推断因果，单位、比例、条件是否可信',
  emotion: '铺垫、视点、表演和停顿是否带来有依据的情绪变化',
  documentary: '现场素材、时序和来源能否支撑结论，重现是否标清',
  commercial: '观众能否记住独特的主张、品牌和支撑它的具体情境',
  original: '说明本次作品独有的观看体验和可辨认的成功信号',
}
const genre = z.enum([
  'product',
  'knowledge',
  'emotion',
  'documentary',
  'commercial',
  'original',
])
const reference = z
  .strictObject({
    source: line,
    genre,
    viewed: interval,
    technique: line,
    boundary: line,
    // Only content-addressed, project-bound video can serve as a verified reference.
    assetId: z.string().trim().min(1).max(128).optional(),
    sha256: sha.optional(),
  })
  .refine(
    (r) => Boolean(r.assetId) === Boolean(r.sha256),
    '工程参考需同时提供资产 ID 和指纹。',
  )
export const creativeBriefSchema = z.strictObject({
  genres: z.array(genre).min(1).max(6).refine(unique),
  goal: line,
  acceptance: z.literal('panel').optional(),
  alternatives: z.boolean().optional(),
  intent: z
    .array(
      z.strictObject({
        window: interval,
        focus: line,
        change: line,
        misreading: line,
      }),
    )
    .min(1)
    .max(48)
    .optional(),
  requiredWindows: z.array(interval).min(1).max(12).optional(),
  references: z.array(reference).max(12).optional(),
  criteria: z.array(line).min(1).max(8).optional(),
  limits: z
    .strictObject({
      maxRevisions: z.number().int().min(0).max(20).optional(),
      maxCostUsd: cost.optional(),
      deadlineMs: z.number().int().positive().optional(),
    })
    .optional(),
})
export type CreativeBrief = z.infer<typeof creativeBriefSchema>
export function standards(b: CreativeBrief) {
  return {
    common: foundations,
    genres: b.genres.map((g) => ({ genre: g, criterion: genreCriteria[g] })),
    goal: b.goal,
    ...(b.intent && { intent: b.intent }),
    ...(b.acceptance && { acceptance: b.acceptance }),
    requiredWindows: b.requiredWindows ?? [],
    criteria: b.criteria ?? [],
    references: b.references ?? [],
  }
}

const candidate = z.strictObject({
  versionId: z.uuid(),
  keyMoments: z.array(interval).min(1).max(12),
  observation: line,
})
const choice = z.strictObject({
  kind: z.literal('compare'),
  shotId: line.optional(),
  candidates: z.array(candidate).min(2).max(6),
  // Omitting winner explicitly rejects the whole group.
  winner: z.uuid().optional(),
  reason: line,
})
const revise = z.strictObject({
  kind: z.literal('revise'),
  versionId: z.uuid(),
  scope: z.enum(['detail', 'restage', 'reshoot', 'rethink']),
  cause: line,
  expectedGain: line,
  stopWhen: line,
  upperCostUsd: cost,
})
export const directAction = z.strictObject({
  kind: z.literal('direct'),
  taskId: z.uuid(),
  epoch: z.number().int().nonnegative(),
  requestId: z.uuid(),
  decision: z.discriminatedUnion('kind', [choice, revise]),
})
export type DirectAction = z.infer<typeof directAction>
export const creativeStateSchema = z.strictObject({
  brief: creativeBriefSchema,
  standardId: sha,
  verifiedAssets: z.array(z.string()),
  reservedUsd: cost,
  revisionCount: z.number().int().nonnegative(),
  history: z
    .array(
      z.strictObject({
        requestId: z.uuid(),
        fingerprint: sha,
        at: z.number(),
        directionVersion: z.number().int(),
        decision: directAction.shape.decision,
        versions: z.array(
          z.strictObject({
            versionId: z.uuid(),
            sha256: sha,
            pilotId: z.string().optional(),
            sourceVersion: sha.optional(),
          }),
        ),
      }),
    )
    .max(200),
})
export type CreativeState = z.infer<typeof creativeStateSchema>
