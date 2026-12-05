import { z } from 'zod'
import { timelineSnapshotSchema } from '../../editing/timeline-reference'
import { SessionRequiredError } from '../../harness/host/scope'
import {
  MAX_MESSAGE_REFERENCES,
  referencesFit,
} from '../../harness/host/message-references'
import { isDraftSessionId } from '../../sessions/constants'
import {
  idSchema,
  sessionLogIdSchema,
  sessionRefSchema,
  nullableStringSchema,
  type CoreOperationContext,
  operation,
  sessionOf,
  viewOf,
  withSession,
} from './definition'

const dictSchema = z.record(z.string(), z.unknown())

const sessionHistorySchema = z
  .object({
    sessionId: sessionLogIdSchema,
    beforeSeq: z.number().int().nonnegative().optional(),
    maxMessages: z.number().int().min(1).max(500).optional(),
  })
  .strict()

const sessionEventSchema = z
  .object({
    sessionId: sessionLogIdSchema,
    seq: z.number().int().nonnegative(),
  })
  .strict()

const sessionWatchSchema = z
  .object({ sessionIds: z.array(sessionLogIdSchema).max(64) })
  .strict()

const skillNameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_.-]+$/, 'invalid skill name')

const numberLikeSchema = z.union([z.number(), z.string()]).nullable().optional()

const booleanLikeSchema = z
  .union([z.boolean(), z.string()])
  .nullable()
  .optional()

// The old renderer assembles a generic dictionary. Keep its TS call signature while
// checking the actual wire fields at the IPC boundary.
const controlAnswersSchema = z
  .record(
    z.string(),
    z.union([
      z.string(),
      z
        .object({
          selected_option_ids: z.array(z.string()).optional(),
          custom: z.string().optional(),
          option_id: z.string().optional(),
          selected: z.array(z.string()).optional(),
          choice: z.string().optional(),
          freeform: z.string().optional(),
          background: z.boolean().optional(),
        })
        .strict(),
    ]),
  )
  .transform((answers): Record<string, unknown> => answers)

const controlResumeSchema = z
  .object({
    sessionId: sessionLogIdSchema.optional(),
    clientMessageId: nullableStringSchema,
    turnId: nullableStringSchema,
    displayContent: nullableStringSchema,
    uiHidden: z.boolean().nullable().optional(),
    delivery: z.enum(['queue', 'interject']).nullable().optional(),
  })
  .strict()

const queuedPromptSessionSchema = z
  .object({ sessionId: z.string().trim().min(1) })
  .strict()

const manageQueuedPromptSchema = z
  .object({
    sessionId: z.string().trim().min(1),
    promptId: z.string().trim().min(1),
    action: z.enum(['cancel', 'interject', 'send']),
  })
  .strict()

const commandInvocationSourceSchema = z.enum(['desktop', 'automation', 'acp'])

/** Chips in a message's text (E-track contract §2). */
const referenceFields = {
  id: z.string().min(1).max(160),
  label: z.string().max(80),
  start: z.number().int().min(0),
  end: z.number().int().min(0),
}

const messageReferencesSchema = z
  .array(
    z.discriminatedUnion('kind', [
      z.object({ ...referenceFields, kind: z.literal('skill') }).strict(),
      z
        .object({
          ...referenceFields,
          kind: z.literal('timeline'),
          timeline: timelineSnapshotSchema,
        })
        .strict(),
    ]),
  )
  .max(MAX_MESSAGE_REFERENCES)

const commandInvokeSchema = z
  .object({
    sessionId: idSchema,
    commandId: idSchema,
    rawInput: z.string().trim().min(1).max(16_384),
    invocationId: idSchema,
    invocationSource: commandInvocationSourceSchema,
    attachments: z.array(idSchema).max(64).optional(),
    references: messageReferencesSchema.optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.references === undefined ||
      referencesFit(value.rawInput, value.references),
    { message: 'references do not match the input', path: ['references'] },
  )

/** The three permission presets (`control.setPermissionMode`). */
const permissionPresetSchema = z.enum([
  'read-only',
  'workspace-write',
  'danger-full-access',
])

const draftSessionSchema = z
  .object({
    mode: nullableStringSchema,
    project: z
      .object({
        project_id: nullableStringSchema,
        project_path: nullableStringSchema,
        project_name: nullableStringSchema,
      })
      .strict()
      .nullable()
      .optional(),
    // FIX-13: the draft's own plan mode and preset, set before its first turn.
    plan: z.boolean().optional(),
    preset: permissionPresetSchema.optional(),
  })
  .strict()

const chatSubmitSchema = z
  .object({
    content: z.string(),
    turnId: nullableStringSchema,
    displayContent: nullableStringSchema,
    clientMessageId: nullableStringSchema,
    sessionId: nullableStringSchema,
    uiHidden: z.boolean().nullable().optional(),
    clientDraftId: nullableStringSchema,
    draftSession: draftSessionSchema.nullable().optional(),
    attachments: z.array(z.string()).optional(),
    requestedSkills: z
      .array(
        z
          .object({
            name: skillNameSchema,
            source: z.string().optional(),
          })
          .strict(),
      )
      .max(16)
      .optional(),
    references: messageReferencesSchema.optional(),
  })
  .passthrough()
  .refine(
    (value) =>
      value.references === undefined ||
      referencesFit(value.displayContent ?? value.content, value.references),
    { message: 'references do not match the content', path: ['references'] },
  )

/**
 * `commands.list` / `commands.complete` name a session, or a start-page draft
 * by its id (`draft:<uuid>`) with the mode and project its session will get,
 * as `chat.submit` carries them (FIX-14). The draft context
 * goes with a draft id only.
 */
const commandOwnerFits = (value: {
  sessionId: string
  draftSession?: unknown
}): boolean => value.draftSession == null || isDraftSessionId(value.sessionId)

const commandOwnerIssue = {
  message: 'draftSession goes with a draft session id',
  path: ['draftSession'],
}

const commandListSchema = z
  .object({
    sessionId: idSchema,
    draftSession: draftSessionSchema.nullable().optional(),
    includeUnavailable: z.boolean().optional(),
    invocationSource: commandInvocationSourceSchema.optional(),
  })
  .strict()
  .refine(commandOwnerFits, commandOwnerIssue)

const commandCompleteSchema = z
  .object({
    sessionId: idSchema,
    draftSession: draftSessionSchema.nullable().optional(),
    commandId: idSchema,
    rawArgs: z.string().max(8_192),
    cursor: z.number().int().min(0).max(8_192),
    invocationSource: commandInvocationSourceSchema,
  })
  .strict()
  .refine(commandOwnerFits, commandOwnerIssue)

const runtimeReplayOptionsSchema = z
  .object({
    sessionId: nullableStringSchema,
    afterSeq: numberLikeSchema,
    after_seq: numberLikeSchema,
    limit: numberLikeSchema,
    includeArchive: booleanLikeSchema,
    include_archive: booleanLikeSchema,
    compact: booleanLikeSchema,
    format: z.literal('projection').optional(),
  })
  .strict()

const sessionPatchSchema = z.union([
  z.string(),
  z
    .object({
      title: nullableStringSchema,
      archived: z.boolean().nullable().optional(),
    })
    .strict(),
])

/** A named session, else the caller's (null: none in view); `SESSION_REQUIRED` with neither. */
function requiredSession(
  sessionId: string | null | undefined,
  context: CoreOperationContext,
  operation: string,
): string | null {
  const resolved = sessionOf(sessionId, context)
  if (resolved === undefined) throw new SessionRequiredError(operation)
  return resolved
}

export const sessionOperations = {
  bootstrap: operation(
    z.tuple([
      z.object({ sessionId: nullableStringSchema }).strict().optional(),
    ]),
    (api, [options]) => api.bootstrap(options),
  ),
  'chat.stopRuntime': operation(
    z.tuple([
      z
        .object({
          taskId: nullableStringSchema,
          kind: z
            .enum(['turn', 'scheduler', 'watchlist', 'job', 'subagent'])
            .nullable()
            .optional(),
          sessionId: nullableStringSchema,
        })
        .strict()
        .optional(),
    ]),
    (api, [options]) => api.chat.stopRuntime(options),
  ),
  'chat.submit': operation(z.tuple([chatSubmitSchema]), (api, [input]) =>
    api.chat.submit(input),
  ),
  'chat.listQueuedPrompts': operation(
    z.tuple([queuedPromptSessionSchema]),
    (api, [input]) => api.chat.listQueuedPrompts(input),
  ),
  'chat.manageQueuedPrompt': operation(
    z.tuple([manageQueuedPromptSchema]),
    (api, [input]) => api.chat.manageQueuedPrompt(input),
  ),
  'commands.complete': operation(
    z.tuple([commandCompleteSchema]),
    (api, [input]) => api.commands.complete(input),
  ),
  'commands.invoke': operation(z.tuple([commandInvokeSchema]), (api, [input]) =>
    api.commands.invoke(input),
  ),
  'commands.list': operation(z.tuple([commandListSchema]), (api, [input]) =>
    api.commands.list(input),
  ),
  'control.answerInteraction': operation(
    z.tuple([idSchema, controlAnswersSchema, controlResumeSchema.optional()]),
    (api, [id, answers, options], ctx) =>
      api.control.answerInteraction(
        id,
        answers,
        options,
        viewOf(ctx, 'control.answerInteraction'),
      ),
  ),
  'control.approvePlan': operation(
    z.tuple([idSchema, controlResumeSchema.optional()]),
    (api, [id, options], ctx) =>
      api.control.approvePlan(id, options, viewOf(ctx, 'control.approvePlan')),
  ),
  'control.cancelInteraction': operation(
    z.tuple([idSchema, controlResumeSchema.optional()]),
    (api, [id, options], ctx) =>
      api.control.cancelInteraction(
        id,
        options,
        viewOf(ctx, 'control.cancelInteraction'),
      ),
  ),
  'control.commentPlan': operation(
    z.tuple([idSchema, z.string(), controlResumeSchema.optional()]),
    (api, [id, comment, options], ctx) =>
      api.control.commentPlan(
        id,
        comment,
        options,
        viewOf(ctx, 'control.commentPlan'),
      ),
  ),
  'control.get': operation(
    z.tuple([nullableStringSchema]),
    (api, [sessionId], ctx) =>
      api.control.get(requiredSession(sessionId, ctx, 'control.get')),
  ),
  'control.setPermissionMode': operation(
    z.tuple([permissionPresetSchema, nullableStringSchema]),
    (api, [preset, sessionId], ctx) =>
      api.control.setPermissionMode(
        preset,
        requiredSession(sessionId, ctx, 'control.setPermissionMode') ?? '',
      ),
  ),
  'control.setMode': operation(
    z.tuple([z.enum(['plan', 'default']), nullableStringSchema]),
    (api, [mode, sessionId], ctx) =>
      api.control.setMode(
        mode,
        requiredSession(sessionId, ctx, 'control.setMode') ?? '',
      ),
  ),
  'runtime.replay': operation(
    z.tuple([runtimeReplayOptionsSchema.optional()]),
    (api, [options], ctx) =>
      api.runtime.replay(withSession(options ?? {}, ctx, 'runtime.replay')),
  ),
  'sessions.activate': operation(z.tuple([idSchema]), (api, [id]) =>
    api.sessions.activate(id),
  ),
  'sessions.contextBreakdown': operation(
    z.tuple([sessionRefSchema]),
    (api, [input], ctx) =>
      api.sessions.contextBreakdown(
        withSession(input, ctx, 'sessions.contextBreakdown'),
      ),
  ),
  'sessions.children': operation(z.tuple([sessionRefSchema]), (api, [input]) =>
    api.sessions.children(input),
  ),
  'sessions.create': operation(
    z.tuple([
      z
        .object({
          title: z.string().optional(),
          mode: z.string().optional(),
          project: dictSchema.nullable().optional(),
          project_path: nullableStringSchema,
          plan: z.boolean().optional(),
          preset: permissionPresetSchema.optional(),
        })
        .strict()
        .optional(),
    ]),
    (api, [options]) => api.sessions.create(options),
  ),
  'sessions.delete': operation(z.tuple([idSchema]), (api, [id]) =>
    api.sessions.delete(id),
  ),
  'sessions.listDeleted': operation(z.tuple([]), (api) =>
    api.sessions.listDeleted(),
  ),
  'sessions.defaults': operation(z.tuple([]), (api) => api.sessions.defaults()),
  'sessions.setDefaults': operation(
    z.tuple([
      z
        .object({
          permission: z.enum([
            'read-only',
            'workspace-write',
            'danger-full-access',
          ]),
        })
        .strict(),
    ]),
    (api, [change], ctx) =>
      api.sessions.setDefaults(change, viewOf(ctx, 'sessions.setDefaults')),
  ),
  'sessions.restoreDeleted': operation(z.tuple([idSchema]), (api, [id]) =>
    api.sessions.restoreDeleted(id),
  ),
  'sessions.purgeDeleted': operation(z.tuple([idSchema]), (api, [id]) =>
    api.sessions.purgeDeleted(id),
  ),
  'sessions.event': operation(z.tuple([sessionEventSchema]), (api, [input]) =>
    api.sessions.event(input),
  ),
  'sessions.history': operation(
    z.tuple([sessionHistorySchema]),
    (api, [input]) => api.sessions.history(input),
  ),
  'sessions.lineage': operation(z.tuple([sessionRefSchema]), (api, [input]) =>
    api.sessions.lineage(input),
  ),
  'sessions.list': operation(
    z.tuple([
      z.object({ includeArchived: z.boolean().optional() }).strict().optional(),
    ]),
    (api, [options]) => api.sessions.list(options),
  ),
  'sessions.rename': operation(
    z.tuple([idSchema, sessionPatchSchema]),
    (api, [id, patch]) => api.sessions.rename(id, patch),
  ),
  'sessions.search': operation(
    z.tuple([
      z
        .object({
          query: z.string().max(200),
          limit: z.number().int().min(1).max(50).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.sessions.search(input),
  ),
  'sessions.watch': operation(z.tuple([sessionWatchSchema]), (api, [input]) =>
    api.sessions.watch(input),
  ),
} as const
