import { z } from 'zod'

const key = z.string().trim().min(1).max(512)
const hash = z.string().regex(/^[0-9a-f]{64}$/)
const note = z.string().trim().min(4).max(1600)
const at = z.number().nonnegative()
const target = {
  taskId: z.uuid(),
  epoch: z.number().int().nonnegative(),
  versionId: z.uuid(),
}
const identity = { sceneId: key, fingerprint: hash }
const issue = z.strictObject({
  id: key,
  at,
  problem: note,
  fix: note,
  severity: z.enum(['required', 'suggestion']).optional(),
})
const item = z.strictObject({
  ...identity,
  at,
  observation: note,
  impact: note,
  audio: note.optional(),
  issues: z.array(issue).max(100),
})
const role = z.enum(['director', 'independent'])
export const sceneReviewSchema = z.strictObject({
  ...target,
  role,
  items: z.array(item).min(1).max(256),
})
export const sceneDecisionSchema = z.strictObject({
  ...target,
  ...identity,
  choice: z.enum(['accept', 'extend', 'replace']),
  issueIds: z.array(key).min(1).max(100).optional(),
  rounds: z.number().int().min(1).max(20).optional(),
  reply: note,
})
export const sceneEvidenceSchema = z.strictObject({
  source: z.enum(['user_message', 'host_relay']),
  messageId: key,
})
export const sceneSnapshotSchema = z.strictObject({
  ...identity,
  name: key,
  start: at,
  end: at,
  reviewStart: at,
  reviewEnd: at,
  clipIds: z.array(key),
  motionIds: z.array(key),
  modelGaps: z.array(z.string()).optional(),
  assetIds: z.array(key),
  sources: z.array(z.tuple([key, hash])),
  parents: z.array(key),
  content: hash,
  registrationHash: hash,
})
export const sceneStateSchema = z.strictObject({
  reports: z.array(
    item.extend({
      ...target,
      role,
      reviewer: key,
      hostPrincipal: hash.optional(),
      sha256: hash,
      submittedAt: at,
    }),
  ),
  rounds: z.array(
    z.strictObject({
      sceneId: key,
      from: z.uuid(),
      // Older records only knew the single source version in 'from'.
      sources: z
        .array(
          z.strictObject({
            sceneId: key,
            versionId: z.uuid(),
            issueIds: z.array(key).min(1),
          }),
        )
        .min(1)
        .optional(),
      versionId: z.uuid(),
      jobId: z.uuid(),
      issueIds: z.array(key),
      fingerprint: hash,
      createdAt: at,
      number: z.number().int().positive(),
    }),
  ),
  decisions: z.array(
    sceneDecisionSchema.extend({
      evidence: sceneEvidenceSchema,
      decidedAt: at,
    }),
  ),
})
export type SceneSnapshot = z.infer<typeof sceneSnapshotSchema>
export type SceneState = z.infer<typeof sceneStateSchema>
export type SceneReport = SceneState['reports'][number]
