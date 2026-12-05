import { z } from 'zod'
import { SKILL_NAME, SKILL_NAME_MAX_LENGTH } from '../../skills/name'
import {
  idSchema,
  sessionLogIdSchema,
  nullableStringSchema,
  operation,
  viewOf,
  withSession,
} from './definition'

const creatorSkillNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(SKILL_NAME_MAX_LENGTH)
  .regex(SKILL_NAME, 'invalid skill name')

/** Skill names of read/write ops; the service reports rule violations with reasons. */
const skillOpNameSchema = z.string().trim().min(1).max(128)

const skillScopeSchema = z.enum(['user', 'project'])

const skillSessionOptionsSchema = z
  .object({ sessionId: sessionLogIdSchema.nullable().optional() })
  .strict()

const skillContentSchema = z.string().max(1_048_576)

const skillCreateSchema = z
  .object({
    name: creatorSkillNameSchema,
    description: z.string().trim().min(1).max(1_024),
    resources: z
      .array(z.enum(['scripts', 'references', 'assets']))
      .max(3)
      .optional(),
  })
  .strict()

const skillValidateSchema = z
  .object({
    name: skillOpNameSchema.optional(),
    content: skillContentSchema.optional(),
    sessionId: sessionLogIdSchema.nullable().optional(),
  })
  .strict()
  .refine(
    (value) => value.name !== undefined || value.content !== undefined,
    'name or content is required',
  )

const skillDeleteOptionsSchema = z
  .object({
    sessionId: sessionLogIdSchema.nullable().optional(),
    scope: skillScopeSchema.nullable().optional(),
  })
  .strict()

const skillImportSourceSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('content'),
      content: skillContentSchema.min(1),
      name: z.string().trim().max(128).nullable().optional(),
    })
    .strict(),
  z
    .object({ kind: z.literal('folder'), path: z.string().min(1).max(4_096) })
    .strict(),
  z
    .object({ kind: z.literal('zip'), path: z.string().min(1).max(4_096) })
    .strict(),
  z
    .object({
      kind: z.literal('url'),
      url: z.string().url().startsWith('https://').max(2_048),
    })
    .strict(),
])

const skillImportSchema = z
  .object({
    source: skillImportSourceSchema,
    scope: skillScopeSchema,
    sessionId: sessionLogIdSchema.nullable().optional(),
    overwrite: z.boolean().optional(),
  })
  .strict()

const skillCopyToUserSchema = z
  .object({
    name: skillOpNameSchema,
    sessionId: sessionLogIdSchema.nullable().optional(),
    overwrite: z.boolean().optional(),
  })
  .strict()

const workspaceRelativePathSchema = z
  .string()
  .max(4_096)
  .refine((value) => !value.includes('\0'), 'invalid workspace path')

const workspaceFileReadSchema = z
  .object({
    sessionId: idSchema,
    relativePath: workspaceRelativePathSchema,
    turn: z.number().int().nonnegative().optional(),
  })
  .strict()

const filePreviewSchema = z.discriminatedUnion('source', [
  z
    .object({
      source: z.literal('project'),
      sessionId: idSchema,
      path: workspaceRelativePathSchema,
    })
    .strict(),
  z
    .object({
      source: z.literal('turn'),
      sessionId: idSchema,
      path: workspaceRelativePathSchema,
      turn: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      source: z.literal('reference'),
      sessionId: idSchema,
      referenceId: idSchema,
    })
    .strict(),
  z
    .object({ source: z.literal('attachment'), attachmentId: idSchema })
    .strict(),
])

const fileStatSchema = z.discriminatedUnion('source', [
  z
    .object({
      source: z.literal('project'),
      sessionId: idSchema,
      path: workspaceRelativePathSchema,
    })
    .strict(),
  z
    .object({
      source: z.literal('reference'),
      sessionId: idSchema,
      referenceId: idSchema,
    })
    .strict(),
])

const referenceResolveSchema = z
  .object({
    sessionId: idSchema,
    delegationId: z
      .string()
      .regex(/^dlg-[a-zA-Z0-9-]+$/)
      .optional(),
    sourceMessageId: idSchema,
    href: z.string().trim().min(1).max(4_096),
    label: z.string().max(500),
  })
  .strict()

export const workspaceOperations = {
  'attachments.rawPath': operation(z.tuple([idSchema]), (api, [id]) =>
    api.attachments.rawPath(id),
  ),
  'attachments.save': operation(
    z.tuple([
      z
        .object({
          raw: z.instanceof(Uint8Array),
          name: z.string(),
          mime: z.string(),
        })
        .strict(),
    ]),
    (api, [input]) => api.attachments.save(input),
  ),
  'files.read': operation(z.tuple([workspaceFileReadSchema]), (api, [input]) =>
    api.files.read(input),
  ),
  'files.preview': operation(z.tuple([filePreviewSchema]), (api, [input]) =>
    api.files.preview(input),
  ),
  'files.mediaUrl': operation(z.tuple([filePreviewSchema]), (api, [input]) =>
    api.files.mediaUrl(input),
  ),
  'files.stat': operation(z.tuple([fileStatSchema]), (api, [input]) =>
    api.files.stat(input),
  ),
  'memory.compact': operation(
    z.tuple([
      z
        .object({
          force: z.boolean().optional(),
          sessionId: nullableStringSchema,
        })
        .strict()
        .optional(),
    ]),
    (api, [options], ctx) =>
      api.memory.compact(withSession(options ?? {}, ctx, 'memory.compact')),
  ),
  'memory.explainContext': operation(
    z.tuple([
      z
        .object({
          sessionId: nullableStringSchema,
          turnId: nullableStringSchema,
        })
        .strict()
        .optional(),
    ]),
    (api, [options], ctx) =>
      api.memory.explainContext(
        withSession(options ?? {}, ctx, 'memory.explainContext'),
      ),
  ),
  'memory.get': operation(z.tuple([]), (api, _args, ctx) =>
    api.memory.get(viewOf(ctx, 'memory.get')),
  ),
  'memory.getEpisode': operation(
    z.tuple([nullableStringSchema]),
    (api, [date]) => api.memory.getEpisode(date),
  ),
  'memory.getVersion': operation(z.tuple([idSchema]), (api, [id]) =>
    api.memory.getVersion(id),
  ),
  'memory.listVersions': operation(
    z.tuple([
      z
        .object({
          limit: z.number().int().nonnegative().optional(),
          target: nullableStringSchema,
        })
        .strict()
        .optional(),
    ]),
    (api, [options]) => api.memory.listVersions(options),
  ),
  'memory.restoreVersion': operation(z.tuple([idSchema]), (api, [id], ctx) =>
    api.memory.restoreVersion(id, viewOf(ctx, 'memory.restoreVersion')),
  ),
  'memory.save': operation(z.tuple([z.string()]), (api, [content]) =>
    api.memory.save(content),
  ),
  'memory.saveEpisode': operation(
    z.tuple([z.string(), nullableStringSchema]),
    (api, [content, date]) => api.memory.saveEpisode(content, date),
  ),
  'memory.tokens': operation(z.tuple([]), (api, _args, ctx) =>
    api.memory.tokens(viewOf(ctx, 'memory.tokens')),
  ),
  'skills.copyToUser': operation(
    z.tuple([skillCopyToUserSchema]),
    (api, [input], ctx) =>
      api.skills.copyToUser(
        withSession(input, ctx, 'skills.copyToUser'),
        viewOf(ctx, 'skills.copyToUser'),
      ),
  ),
  'skills.create': operation(
    z.tuple([skillCreateSchema]),
    (api, [input], ctx) =>
      api.skills.create(input, viewOf(ctx, 'skills.create')),
  ),
  'skills.delete': operation(
    z.tuple([skillOpNameSchema, skillDeleteOptionsSchema.optional()]),
    (api, [name, options], ctx) =>
      api.skills.delete(
        name,
        withSession(options ?? {}, ctx, 'skills.delete'),
        viewOf(ctx, 'skills.delete'),
      ),
  ),
  'skills.get': operation(
    z.tuple([skillOpNameSchema, skillSessionOptionsSchema.optional()]),
    (api, [name, options], ctx) =>
      api.skills.get(name, withSession(options ?? {}, ctx, 'skills.get')),
  ),
  'skills.import': operation(
    z.tuple([skillImportSchema]),
    (api, [input], ctx) =>
      api.skills.import(
        withSession(input, ctx, 'skills.import'),
        viewOf(ctx, 'skills.import'),
      ),
  ),
  'skills.list': operation(
    z.tuple([skillSessionOptionsSchema.optional()]),
    (api, [options], ctx) =>
      api.skills.list(withSession(options ?? {}, ctx, 'skills.list')),
  ),
  'skills.save': operation(
    z.tuple([
      skillOpNameSchema,
      skillContentSchema,
      skillSessionOptionsSchema.optional(),
    ]),
    (api, [name, content, options], ctx) =>
      api.skills.save(
        name,
        content,
        withSession(options ?? {}, ctx, 'skills.save'),
        viewOf(ctx, 'skills.save'),
      ),
  ),
  'skills.tools': operation(z.tuple([]), (api, _args, ctx) =>
    api.skills.tools(viewOf(ctx, 'skills.tools')),
  ),
  'skills.validate': operation(
    z.tuple([skillValidateSchema]),
    (api, [input], ctx) =>
      api.skills.validate(withSession(input, ctx, 'skills.validate')),
  ),
  'storage.versions': operation(z.tuple([]), (api) => api.storage.versions()),
  'references.preview': operation(
    z.tuple([
      z.object({ sessionId: idSchema, referenceId: idSchema }).strict(),
    ]),
    (api, [input]) => api.references.preview(input),
  ),
  'references.siteIcon': operation(
    z.tuple([
      z.object({ sessionId: idSchema, referenceId: idSchema }).strict(),
    ]),
    (api, [input]) => api.references.siteIcon(input),
  ),
  'references.resolve': operation(
    z.tuple([referenceResolveSchema]),
    (api, [input]) => api.references.resolve(input),
  ),
  'references.image': operation(
    z.tuple([
      z
        .object({ sessionId: sessionLogIdSchema, referenceId: idSchema })
        .strict(),
    ]),
    (api, [input]) => api.references.image(input),
  ),
  'tools.readResult': operation(
    z.tuple([
      z
        .object({
          ref: idSchema,
          page: z.number().int().min(1).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.tools.readResult(input),
  ),
} as const
