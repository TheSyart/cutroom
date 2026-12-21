import { intentRecord, holdSchema } from './intent-schema'
import { sceneSnapshotSchema, sceneStateSchema } from './scenes-schema'
import { receiptSchema } from './receipt-schema'
import { objectRecordSchema } from './objects-schema'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { EmperorError } from '../../errors'
import { creativeStateSchema, directAction } from './creative-schema'
import { directionPolicySchema as policy } from './direction'
import type { VideoProjectResult } from '../types'

export type Context = Pick<
  VideoProjectResult,
  'projectPath' | 'project' | 'sessionId' | 'readOnlyReason'
>
const text = z.string().trim().min(1).max(1600)
const mode = z.enum(['ordinary', 'managed'])
const id = z.uuid()
const number = z.number().int().nonnegative()
export const actionSchema = z.discriminatedUnion('kind', [
  directAction,
  z
    .object({
      kind: z.literal('create'),
      unattended: z
        .boolean()
        .optional()
        .describe(
          'Set true at ordinary or managed task creation only on an authorized project with an explicit request for unattended work. A direction alone does not enable it.',
        ),
      policy,
      mode: mode.default('ordinary'),
      requestId: id,
    })
    .strict(),
  z
    .object({
      kind: z.literal('propose'),
      taskId: id,
      epoch: number,
      policy,
      change: text,
    })
    .strict(),
  z.object({ kind: z.literal('takeover'), taskId: id, epoch: number }).strict(),
  z
    .object({
      kind: z.literal('claim'),
      taskId: id,
      feedbackId: id,
      epoch: number,
    })
    .strict(),
  z
    .object({
      kind: z.literal('result'),
      taskId: id,
      feedbackId: id,
      epoch: number,
      versionId: id,
      summary: text,
      at: z.number().nonnegative().optional(),
      deleted: z.boolean().optional(),
    })
    .strict(),
])
export const decisionSchema = z
  .object({
    taskId: id,
    questionId: id,
    epoch: number,
    choice: z.enum(['approve', 'revise', 'pause', 'cancel']),
    reply: text,
  })
  .strict()
const question = z.object({
  questionId: id,
  proposalId: text,
  reasons: z.array(text),
  nextPolicy: policy.optional(),
  revision: number,
  askedAt: number,
})
export const stageSchema = z.enum([
  'rough',
  'fine',
  'revision',
  'requested',
  'final',
])
const anchor = z.object({
  clipId: text,
  assetId: text,
  sourceIn: z.number(),
  sourceOut: z.number(),
  timelineStart: z.number(),
  speed: z.number().positive(),
  trackId: text,
  fingerprint: text,
  shot: text.optional(),
  repeated: z.boolean().optional(),
})
// The optional index belongs to the rendered bytes. Never resolve a historical
// annotation against a newer project snapshot or a mutable production head.
const subject = z.object({
  key: text,
  kind: z.enum([
    'frame',
    'asset',
    'clip',
    'audio',
    'subtitle',
    'scene',
    'object',
    'part',
    'binding',
    'pilot',
  ]),
  id: text,
  label: text,
  sceneId: text.optional(),
  objectId: text.optional(),
  sourceId: text.optional(),
  version: text.optional(),
  clipId: text.optional(),
})
const locator = z.object({
  base: text,
  start: z.number().nonnegative(),
  length: z.number().positive(),
  events: z.array(
    z.object({ key: text, label: text, at: z.number().nonnegative() }),
  ),
  motion: z.array(
    z.object({
      id: text,
      start: z.number().nonnegative(),
      end: z.number().positive(),
      offset: z.number().nonnegative(),
      rate: z.number().positive(),
    }),
  ),
  subjects: z.array(
    subject.extend({
      start: z.number().nonnegative(),
      end: z.number().positive(),
    }),
  ),
})
export type ReviewLocator = z.infer<typeof locator>
export type ReviewSubject = z.infer<typeof subject>
import { assessmentRecord } from './assessment-schema'
import { rehearsalSchema } from './rehearsal'
import { runtimeModelSchema } from '../review/runtime-models'
const edition = z.object({
  runtimeModels: runtimeModelSchema.optional(),
  speechHash: text.optional(),
  intents: z.array(intentRecord).optional(),
  holds: z.array(holdSchema).optional(),
  scenes: z.array(sceneSnapshotSchema).optional(),
  motionReview: z
    .array(
      z.object({
        start: z.number().nonnegative(),
        end: z.number().positive(),
        cue: text,
      }),
    )
    .optional(),
  pilotId: text.optional(),
  rehearsal: rehearsalSchema.optional(),
  viewedByUserAt: number.optional(),
  author: text.optional(),
  assessments: z.array(assessmentRecord).optional(),
  hasAudio: z.boolean().optional(),
  claims: z.record(z.uuid(), z.uuid()).optional(),
  directionVersion: number.optional(),
  rangeKey: text.optional(),
  reviewRange: z
    .object({
      startFrame: number,
      endFrame: number,
      fps: z.number().positive(),
    })
    .optional(),
  versionId: id,
  jobId: id,
  stage: stageSchema,
  key: text,
  revision: number,
  sha256: text,
  qc: z.array(z.string()),
  duration: z.number().positive(),
  createdAt: number,
  anchors: z.array(anchor),
  locator: locator.optional(),
  chapters: z.array(z.object({ title: text, at: z.number() })),
  feedbackIds: z.array(id),
})
const feedback = z.object({
  feedbackId: id,
  claimId: id.optional(),
  batchId: id,
  versionId: id,
  at: z.number().nonnegative(),
  projectAt: z.number().nonnegative().optional(),
  subject: subject.optional(),
  text,
  status: z.enum(['queued', 'working', 'review', 'resolved']),
  results: z.array(
    z.object({
      versionId: id,
      summary: text,
      at: z.number().optional(),
      deleted: z.boolean().optional(),
    }),
  ),
})
import { resourceReview, logoInfo } from '../../media/resource-review'
import { caseNote } from '../reuse/case-note'
export const archiveTarget = z.object({
  caseStudy: caseNote.optional(),
  objectId: text.optional(),
  assetId: text.optional(),
  resourceId: text.optional(),
  pilotId: text.optional(),
  candidateId: text.optional(),
  logo: logoInfo.optional(),
  name: text.optional(),
  purpose: text.optional(),
})
const taskSchema = z.object({
  intents: z.array(intentRecord).optional(),
  sceneState: sceneStateSchema.optional(),
  receipts: z.array(receiptSchema).optional(),
  pendingReviewCharges: z
    .array(
      z.object({
        key: z.string(),
        sessionId: z.string(),
        maxCostUsd: z.number().positive(),
      }),
    )
    .optional(),
  objects: z.array(objectRecordSchema).optional(),
  assetChecks: z
    .array(
      z.object({
        id,
        subject: text,
        standard: text.optional(),
        dependency: text.optional(),
        inherited: z.string().optional(),
        assetId: text.optional(),
        epoch: number,
        author: text,
        host: text.optional(),
        archive: archiveTarget.optional(),
        self: resourceReview,
        reviewer: text.optional(),
        other: resourceReview.optional(),
      }),
    )
    .optional(),
  creative: creativeStateSchema.optional(),
  priorTaskId: id.optional(),
  draftApproval: z
    .object({ revision: number, policyKey: text, contentKey: text })
    .optional(),
  historyOnly: z.boolean().optional(),
  previewOnly: z.boolean().optional(),
  delegation: z
    .object({ epoch: number, directionVersion: number, owner: text })
    .optional(),
  taskId: id,
  owner: text,
  epoch: number,
  mode,
  policy,
  approved: z.boolean(),
  directionVersion: number,
  pending: question.optional(),
  answers: z.array(
    z.object({
      question,
      choice: decisionSchema.shape.choice,
      reply: text,
      evidence: z.enum(['user_message', 'host_relay']).optional(),
      replyMessageId: text.optional(),
      epoch: number,
    }),
  ),
  versions: z.array(edition),
  feedback: z.array(feedback),
  deliveries: z.array(
    z.object({
      versionId: id,
      sha256: text,
      qa: text,
      confirmation: text.optional(),
      status: z.enum(['preparing', 'delivered']),
      batchCount: number,
    }),
  ),
})
export const reviewLedgerSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  frozen: z
    .object({
      reason: z.enum(['transferred', 'unverified']),
      archive: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .optional(),
  identity: text,
  sequence: number,
  active: id.optional(),
  tasks: z.array(taskSchema),
})
export type Ledger = z.infer<typeof reviewLedgerSchema>
export type Task = z.infer<typeof taskSchema>
export type Edition = z.infer<typeof edition>
export type Feedback = z.infer<typeof feedback>
export const digest = (input: unknown) =>
  createHash('sha256').update(JSON.stringify(input)).digest('hex')
export function fail(message: string, code = 'task_conflict'): never {
  throw new EmperorError(message, code)
}
