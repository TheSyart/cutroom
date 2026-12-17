import { z } from 'zod'
import { idSchema, operation, viewOf } from './definition'

const cliBridgeProviderSchema = z.enum([
  'claude_code',
  'antigravity_cli',
  'codex_cli',
  'grok_cli',
])

const externalAgentPluginIdSchema = z.enum([
  'antigravity',
  'claude_code',
  'codex',
  'cursor',
  'claude_desktop',
])

const modelEntryIdSchema = z.object({ entryId: idSchema }).strict()

const modelReasoningEffortSchema = z
  .object({
    entryId: idSchema,
    reasoningEffort: z.string().trim().min(1).nullable(),
  })
  .strict()

const cliContextWindowSchema = z
  .object({
    entryId: idSchema,
    contextWindowTokens: z.number().int().min(8_192).max(10_000_000),
  })
  .strict()

export const modelOperations = {
  'model.activate': operation(
    z.tuple([modelEntryIdSchema]),
    (api, [input], ctx) =>
      api.model.activate(input, viewOf(ctx, 'model.activate')),
  ),
  'model.deleteEntry': operation(
    z.tuple([modelEntryIdSchema]),
    (api, [input], ctx) =>
      api.model.deleteEntry(input, viewOf(ctx, 'model.deleteEntry')),
  ),
  'model.getConfig': operation(z.tuple([]), (api) => api.model.getConfig()),
  'model.setReasoningEffort': operation(
    z.tuple([modelReasoningEffortSchema]),
    (api, [input], ctx) =>
      api.model.setReasoningEffort(
        input,
        viewOf(ctx, 'model.setReasoningEffort'),
      ),
  ),
  'model.updateCliContextWindow': operation(
    z.tuple([cliContextWindowSchema]),
    (api, [input], ctx) =>
      api.model.updateCliContextWindow(
        input,
        viewOf(ctx, 'model.updateCliContextWindow'),
      ),
  ),
  'model.getAccessOverview': operation(
    z.tuple([
      z
        .object({
          forceRefresh: z.boolean().optional(),
          mode: z.enum(['fast', 'full']).optional(),
        })
        .strict()
        .optional(),
    ]),
    (api, [options]) => api.model.getAccessOverview(options),
  ),
  'model.refreshCliBridges': operation(z.tuple([]), (api) =>
    api.model.refreshCliBridges(),
  ),
  'model.startCliSignIn': operation(
    z.tuple([z.object({ id: cliBridgeProviderSchema }).strict()]),
    (api, [input]) => api.model.startCliSignIn(input),
  ),
  'model.saveCliModels': operation(
    z.tuple([
      z
        .object({
          cli: cliBridgeProviderSchema,
          models: z
            .array(
              z
                .object({
                  slug: z.string().trim().max(256),
                  name: z.string().trim().max(256).optional(),
                  reasoningEffort: z.string().trim().nullable().optional(),
                  reasoningEfforts: z
                    .array(z.string().trim().min(1))
                    .max(16)
                    .optional(),
                })
                .strict(),
            )
            .max(32),
          activateSlug: z.string().trim().max(256).nullable().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.model.saveCliModels(input),
  ),
  'model.setExternalCliMcp': operation(
    z.tuple([
      z
        .object({
          id: cliBridgeProviderSchema,
          enabled: z.boolean(),
        })
        .strict(),
    ]),
    (api, [input]) => api.model.setExternalCliMcp(input),
  ),
  'model.listExternalAgentPlugins': operation(z.tuple([]), (api) =>
    api.model.listExternalAgentPlugins(),
  ),
  'model.installExternalAgentPlugins': operation(
    z.tuple([
      z
        .object({
          ids: z.array(externalAgentPluginIdSchema).min(1).max(10),
        })
        .strict(),
    ]),
    (api, [input]) => api.model.installExternalAgentPlugins(input),
  ),
  'model.uninstallExternalAgentPlugin': operation(
    z.tuple([
      z
        .object({
          id: externalAgentPluginIdSchema,
        })
        .strict(),
    ]),
    (api, [input]) => api.model.uninstallExternalAgentPlugin(input),
  ),
  'model.dismissExternalAgentPrompt': operation(z.tuple([]), (api) =>
    api.model.dismissExternalAgentPrompt(),
  ),
} as const
