import { z } from 'zod'
import { idSchema, operation, viewOf } from './definition'

const modelProtocolSchema = z.enum([
  'openai',
  'anthropic',
  'openai-codex',
  'google-genai',
  'cli-bridge',
])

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

const modelCapabilityOverridesSchema = z
  .object({
    toolCall: z.boolean().optional(),
    vision: z.boolean().optional(),
    reasoning: z.boolean().optional(),
  })
  .strict()

const modelPricingSchema = z
  .object({
    inputUsdPerMillionTokens: z.number().finite().nonnegative(),
    outputUsdPerMillionTokens: z.number().finite().nonnegative(),
    cacheReadUsdPerMillionTokens: z.number().finite().nonnegative(),
    cacheWriteUsdPerMillionTokens: z.number().finite().nonnegative(),
  })
  .strict()

const modelExecutionPolicySchema = z
  .object({
    fallback: z
      .object({
        enabled: z.boolean(),
        entryId: idSchema.nullable(),
        triggerOn: z
          .array(z.enum(['rate_limit', 'transient']))
          .min(1)
          .max(2),
      })
      .strict(),
    cost: z
      .object({
        maxUsdPerAgentTurn: z.number().finite().positive().nullable(),
      })
      .strict(),
  })
  .strict()

/** Fields a user can lock against metadata refreshes (MOD-03). */
const modelMetadataFieldSchema = z.enum([
  'contextWindowTokens',
  'maxTokens',
  'pricing',
  'capabilities',
  'reasoningEffort',
  'displayName',
])

const modelEntrySaveSchema = z
  .object({
    entryId: idSchema.optional(),
    provider: z.string().trim().min(1).optional(),
    protocol: modelProtocolSchema.optional(),
    modelId: z.string().trim().min(1).optional(),
    displayName: z.string().trim().optional(),
    apiBase: z.string().trim().min(1).optional(),
    apiKey: z.string().nullable().optional(),
    capabilityOverrides: modelCapabilityOverridesSchema.optional(),
    pricing: modelPricingSchema.nullable().optional(),
    contextWindowTokens: z.number().int().positive().optional(),
    maxTokens: z.number().int().positive().optional(),
    reasoningEffort: z.string().trim().nullable().optional(),
    // KRN-07: keep a DeepSeek entry on chat-completions; null clears it.
    transport: z.enum(['chat-completions']).nullable().optional(),
    credentialsFrom: idSchema.optional(),
    // MOD-05: the editor's temperature (null removes it) and the fields the
    // user changed, which metadata refreshes then leave alone.
    sampling: z
      .object({ temperature: z.number().min(0).max(2).nullable().optional() })
      .strict()
      .optional(),
    lockFields: z.array(modelMetadataFieldSchema).max(6).optional(),
  })
  .strict()

const modelEntryReplaceSchema = z
  .object({ entryId: idSchema, modelId: z.string().trim().min(1).max(200) })
  .strict()

const modelEntryIdSchema = z.object({ entryId: idSchema }).strict()

const modelReasoningEffortSchema = z
  .object({
    entryId: idSchema,
    reasoningEffort: z.string().trim().min(1).nullable(),
  })
  .strict()

// A draft connection from the add-model form (MOD-02, UI-29): the typed
// key wins; entryId / connectionId only lend a saved key to the same
// provider, protocol and API base.
const modelConnectionShape = {
  entryId: idSchema.optional(),
  connectionId: idSchema.optional(),
  provider: z.string().trim().min(1).optional(),
  protocol: modelProtocolSchema.optional(),
  apiBase: z.string().trim().optional(),
  apiKey: z.string().nullable().optional(),
  extraHeaders: z.record(z.string(), z.string()).optional(),
  workspaceId: z.string().trim().max(63).optional(),
}

const modelDiscoverySchema = z
  .object({ ...modelConnectionShape, refresh: z.boolean().optional() })
  .strict()

const modelProbeSchema = z.object(modelConnectionShape).strict()

// MOD-03: the optional facts an entry carries (validated leniently again
// when the entry is normalized; unknown keys are refused here).
const modelEntryFactsShape = {
  limits: z
    .object({
      maxInputTokens: z.number().int().positive().optional(),
      maxOutputTokens: z.number().int().positive().optional(),
    })
    .strict()
    .optional(),
  detected: z
    .object({
      toolCall: z.boolean().optional(),
      vision: z.boolean().optional(),
      reasoning: z.boolean().optional(),
      reasoningEfforts: z.array(z.string().trim().min(1)).optional(),
      defaultReasoningEffort: z.string().trim().min(1).optional(),
      reasoningControl: z
        .enum(['effort', 'toggle', 'budget', 'always'])
        .optional(),
      acceptsTemperature: z.boolean().optional(),
      modalities: z.array(z.string().trim().min(1)).optional(),
      kind: z
        .enum(['chat', 'embedding', 'rerank', 'image', 'audio', 'other'])
        .optional(),
    })
    .strict()
    .optional(),
  metadata: z
    .object({
      name: z.string().trim().optional(),
      source: z.enum([
        'vendor_api',
        'catalog',
        'family_rule',
        'fallback',
        'manual',
      ]),
      catalogKey: z.string().optional(),
      catalogVersion: z.string().optional(),
      checkedAt: z.string().optional(),
      userLocked: z.array(modelMetadataFieldSchema).optional(),
      pricingSource: z.enum(['catalog', 'vendor_api', 'manual']).optional(),
      lifecycle: z
        .object({
          status: z.enum(['active', 'deprecated', 'retired']).optional(),
          retiresAt: z.string().optional(),
          replacement: z.string().optional(),
        })
        .strict()
        .optional(),
    })
    .strict()
    .optional(),
  sampling: z
    .object({
      temperature: z.number().min(0).max(2).nullable().optional(),
      topP: z.number().min(0).max(1).nullable().optional(),
    })
    .strict()
    .optional(),
}

const modelEntriesSaveSchema = z
  .object({
    connection: z
      .object({
        provider: z.string().trim().min(1),
        protocol: modelProtocolSchema,
        apiBase: z.string().trim().min(1),
        apiKey: z.string().nullable().optional(),
      })
      .strict(),
    entries: z
      .array(
        z
          .object({
            entryId: idSchema.optional(),
            modelId: z.string().trim().min(1),
            displayName: z.string().trim().optional(),
            capabilityOverrides: modelCapabilityOverridesSchema.optional(),
            pricing: modelPricingSchema.nullable().optional(),
            contextWindowTokens: z.number().int().positive(),
            maxTokens: z.number().int().positive(),
            reasoningEffort: z.string().trim().nullable().optional(),
            ...modelEntryFactsShape,
          })
          .strict(),
      )
      .min(1)
      .max(200),
    activateEntryId: idSchema.nullable().optional(),
  })
  .strict()

const modelConnectionUpdateSchema = z
  .object({
    connectionId: idSchema.optional(),
    entryId: idSchema.optional(),
    apiKey: z.string().nullable().optional(),
    apiBase: z.string().trim().min(1).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.connectionId || value.entryId), {
    message: 'connectionId 或 entryId 必须提供一个',
  })

const modelMetadataRefreshSchema = z
  .object({
    entryIds: z.array(idSchema).min(1).max(200).optional(),
    connectionId: idSchema.optional(),
    apply: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Boolean(value.entryIds?.length || value.connectionId), {
    message: 'entryIds 或 connectionId 必须提供一个',
  })

const modelDefaultsSchema = z
  .object({
    provider: z.string().trim().min(1),
    protocol: modelProtocolSchema,
    apiBase: z.string().trim().optional(),
    modelId: z.string().trim().min(1),
  })
  .strict()

const modelRejectedKeySchema = z
  .object({ key: z.string().trim().min(1).max(200) })
  .strict()

const modelProfilePreviewSchema = z
  .object({
    provider: z.string().trim().min(1),
    protocol: modelProtocolSchema,
    modelId: z.string().trim().min(1),
    capabilityOverrides: modelCapabilityOverridesSchema.optional(),
    contextWindowTokens: z.number().int().positive().optional(),
    maxTokens: z.number().int().positive().optional(),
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
  'model.discoverModels': operation(
    z.tuple([modelDiscoverySchema]),
    (api, [input]) => api.model.discoverModels(input),
  ),
  'model.getConfig': operation(z.tuple([]), (api) => api.model.getConfig()),
  'model.probeConnection': operation(
    z.tuple([modelProbeSchema]),
    (api, [input]) => api.model.probeConnection(input),
  ),
  'model.resolveProfile': operation(
    z.tuple([modelProfilePreviewSchema]),
    (api, [input]) => api.model.resolveProfile(input),
  ),
  'model.saveEntry': operation(
    z.tuple([modelEntrySaveSchema]),
    (api, [input], ctx) =>
      api.model.saveEntry(input, viewOf(ctx, 'model.saveEntry')),
  ),
  'model.saveEntries': operation(
    z.tuple([modelEntriesSaveSchema]),
    (api, [input], ctx) =>
      api.model.saveEntries(input, viewOf(ctx, 'model.saveEntries')),
  ),
  'model.updateConnection': operation(
    z.tuple([modelConnectionUpdateSchema]),
    (api, [input], ctx) =>
      api.model.updateConnection(input, viewOf(ctx, 'model.updateConnection')),
  ),
  'model.refreshMetadata': operation(
    z.tuple([modelMetadataRefreshSchema]),
    (api, [input], ctx) =>
      api.model.refreshMetadata(input, viewOf(ctx, 'model.refreshMetadata')),
  ),
  'model.replaceEntry': operation(
    z.tuple([modelEntryReplaceSchema]),
    (api, [input], ctx) =>
      api.model.replaceEntry(input, viewOf(ctx, 'model.replaceEntry')),
  ),
  'model.lookupDefaults': operation(
    z.tuple([modelDefaultsSchema]),
    (api, [input]) => api.model.lookupDefaults(input),
  ),
  'model.discardRejected': operation(
    z.tuple([modelRejectedKeySchema]),
    (api, [input], ctx) =>
      api.model.discardRejected(input, viewOf(ctx, 'model.discardRejected')),
  ),
  'model.savePolicy': operation(
    z.tuple([modelExecutionPolicySchema]),
    (api, [input], ctx) =>
      api.model.savePolicy(input, viewOf(ctx, 'model.savePolicy')),
  ),
  'model.setReasoningEffort': operation(
    z.tuple([modelReasoningEffortSchema]),
    (api, [input], ctx) =>
      api.model.setReasoningEffort(
        input,
        viewOf(ctx, 'model.setReasoningEffort'),
      ),
  ),
  'model.test': operation(
    z.tuple([
      z
        .object({
          entryId: idSchema,
          kind: z.enum(['text', 'vision']).optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.model.test(input),
  ),
  'model.getCodexStatus': operation(z.tuple([]), (api) =>
    api.model.getCodexStatus(),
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
  'model.startCodexLogin': operation(
    z.tuple([
      z
        .object({
          method: z.enum(['browser', 'device_code']).optional(),
        })
        .strict()
        .optional(),
    ]),
    (api, [input]) => api.model.startCodexLogin(input ?? {}),
  ),
  'model.cancelCodexLogin': operation(z.tuple([]), (api) =>
    api.model.cancelCodexLogin(),
  ),
  'model.useLocalCodex': operation(z.tuple([]), (api) =>
    api.model.useLocalCodex(),
  ),
  'model.disconnectCodex': operation(z.tuple([]), (api) =>
    api.model.disconnectCodex(),
  ),
  'model.syncCodexModels': operation(
    z.tuple([
      z
        .object({
          modelIds: z.array(z.string().trim().min(1)).max(32).optional(),
          activateModelId: z.string().trim().min(1).nullable().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.model.syncCodexModels(input),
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
  'model.getProviderQuotas': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({
            forceRefresh: z.boolean().optional(),
          })
          .strict(),
      ]),
    ]),
    (api, args) => api.model.getProviderQuotas(args[0]),
  ),
} as const
