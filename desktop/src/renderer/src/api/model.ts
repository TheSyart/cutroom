import type {
  ModelAccessOverviewPayload,
  ModelConfigPayload,
  ModelDiscoveryResult,
  ModelEntrySaveInput,
  ModelExecutionPolicy,
  ModelProfilePreviewInput,
  ModelProtocol,
  ModelTestResult,
  ResolvedModelProfile,
} from '../types'
import type {
  CoreOperationArgs,
  CoreOperationResult,
  ModelConnectionInput,
  ModelDefaultsInput,
  ModelDiscoveryPayload,
  ModelFacts,
  ModelFactsSource,
  ProbeResult,
} from '@emperor/core/api'
import { invokeCore } from './backend'

export async function saveModelEntry(
  entry: ModelEntrySaveInput,
): Promise<ModelConfigPayload> {
  return invokeCore('model.saveEntry', entry)
}

export async function saveModelPolicy(
  policy: ModelExecutionPolicy,
): Promise<ModelConfigPayload> {
  return invokeCore('model.savePolicy', policy)
}

export async function deleteModelEntry(
  entryId: string,
): Promise<ModelConfigPayload> {
  return invokeCore('model.deleteEntry', { entryId })
}

export async function activateModelEntry(
  entryId: string,
): Promise<ModelConfigPayload> {
  return invokeCore('model.activate', { entryId })
}

export async function setModelReasoningEffort(
  entryId: string,
  reasoningEffort: string | null,
): Promise<ModelConfigPayload> {
  return invokeCore('model.setReasoningEffort', {
    entryId,
    reasoningEffort,
  })
}

export async function resolveModelProfilePreview(
  input: ModelProfilePreviewInput,
): Promise<ResolvedModelProfile> {
  return invokeCore('model.resolveProfile', input)
}

export async function testModelEntry(
  entryId: string,
  kind: 'text' | 'vision',
): Promise<ModelTestResult> {
  const result = await invokeCore('model.test', { entryId, kind })
  return {
    ok: Boolean(result.ok),
    kind,
    ...(typeof result.entryId === 'string' ? { entryId: result.entryId } : {}),
    ...(typeof result.latencyMs === 'number'
      ? { latencyMs: result.latencyMs }
      : {}),
    ...(typeof result.model === 'string' ? { model: result.model } : {}),
    ...(typeof result.provider === 'string'
      ? { provider: result.provider }
      : {}),
    ...(typeof result.sample === 'string' ? { sample: result.sample } : {}),
    ...(typeof result.finishReason === 'string'
      ? { finishReason: result.finishReason }
      : {}),
    ...(typeof result.error === 'string' ? { error: result.error } : {}),
  }
}

export async function discoverProviderModels(settings: {
  entryId?: string
  provider?: string
  protocol?: ModelProtocol
  apiBase?: string
  apiKey?: string | null
  extraHeaders?: Record<string, unknown> | null
}): Promise<ModelDiscoveryResult> {
  const { extraHeaders, ...typed } = settings
  return invokeCore('model.discoverModels', {
    ...typed,
    ...(extraHeaders
      ? {
          extraHeaders: Object.fromEntries(
            Object.entries(extraHeaders).map(([key, value]) => [
              key,
              String(value),
            ]),
          ),
        }
      : {}),
  })
}

/** One cheap request with the draft connection (MOD-02). */
export async function probeModelConnection(
  connection: ModelConnectionInput,
): Promise<ProbeResult> {
  return invokeCore('model.probeConnection', connection)
}

/** The connection's models, merged with the bundled catalog (MOD-02). */
export async function listConnectionModels(
  connection: ModelConnectionInput & { refresh?: boolean },
): Promise<ModelDiscoveryPayload> {
  return invokeCore('model.discoverModels', connection)
}

/** Several models of one connection, one write (MOD-03). */
export type ModelEntriesSaveRequest = CoreOperationArgs<'model.saveEntries'>[0]

export async function saveModelEntries(
  input: ModelEntriesSaveRequest,
): Promise<ModelConfigPayload & { savedEntryIds: string[] }> {
  return invokeCore('model.saveEntries', input)
}

/** Catalog defaults for a model id typed in by hand (MOD-03). */
export async function lookupModelDefaults(
  input: ModelDefaultsInput,
): Promise<{ facts: ModelFacts; source: ModelFactsSource }> {
  return invokeCore('model.lookupDefaults', input)
}

/** Fast synchronous GPT Codex subscription status (used for OAuth login polling). */
export async function getCodexStatus(): Promise<
  CoreOperationResult<'model.getCodexStatus'>
> {
  return invokeCore('model.getCodexStatus')
}

/** Tri-mode access overview: GPT Codex subscription + official CLI bridges. */
export async function getModelAccessOverview(
  options?: CoreOperationArgs<'model.getAccessOverview'>[0],
): Promise<ModelAccessOverviewPayload> {
  return options
    ? invokeCore('model.getAccessOverview', options)
    : invokeCore('model.getAccessOverview')
}

export async function getCutroomConfig(): Promise<
  CoreOperationResult<'cutroomConfig.get'>
> {
  return invokeCore('cutroomConfig.get')
}

export async function updateCutroomConfig(
  patch: CoreOperationArgs<'cutroomConfig.update'>[0],
): Promise<CoreOperationResult<'cutroomConfig.update'>> {
  return invokeCore('cutroomConfig.update', patch)
}

export async function startCodexLogin(
  input?: CoreOperationArgs<'model.startCodexLogin'>[0],
): Promise<CoreOperationResult<'model.startCodexLogin'>> {
  return invokeCore('model.startCodexLogin', input)
}

export async function cancelCodexLogin(): Promise<
  CoreOperationResult<'model.cancelCodexLogin'>
> {
  return invokeCore('model.cancelCodexLogin')
}

export async function useLocalCodex(): Promise<
  CoreOperationResult<'model.useLocalCodex'>
> {
  return invokeCore('model.useLocalCodex')
}

export async function disconnectCodex(): Promise<
  CoreOperationResult<'model.disconnectCodex'>
> {
  return invokeCore('model.disconnectCodex')
}

export async function syncCodexModels(
  input: CoreOperationArgs<'model.syncCodexModels'>[0] = {},
): Promise<CoreOperationResult<'model.syncCodexModels'>> {
  return invokeCore('model.syncCodexModels', input)
}

export async function refreshCliBridges(): Promise<
  CoreOperationResult<'model.refreshCliBridges'>
> {
  return invokeCore('model.refreshCliBridges')
}

export async function startCliSignIn(
  input: CoreOperationArgs<'model.startCliSignIn'>[0],
): Promise<CoreOperationResult<'model.startCliSignIn'>> {
  return invokeCore('model.startCliSignIn', input)
}

export async function saveCliModels(
  input: CoreOperationArgs<'model.saveCliModels'>[0],
): Promise<CoreOperationResult<'model.saveCliModels'>> {
  return invokeCore('model.saveCliModels', input)
}

export async function setExternalCliMcp(
  input: CoreOperationArgs<'model.setExternalCliMcp'>[0],
): Promise<CoreOperationResult<'model.setExternalCliMcp'>> {
  return invokeCore('model.setExternalCliMcp', input)
}

export async function listExternalAgentPlugins(): Promise<
  CoreOperationResult<'model.listExternalAgentPlugins'>
> {
  return invokeCore('model.listExternalAgentPlugins')
}

export async function installExternalAgentPlugins(
  input: CoreOperationArgs<'model.installExternalAgentPlugins'>[0],
): Promise<CoreOperationResult<'model.installExternalAgentPlugins'>> {
  return invokeCore('model.installExternalAgentPlugins', input)
}

export async function uninstallExternalAgentPlugin(
  input: CoreOperationArgs<'model.uninstallExternalAgentPlugin'>[0],
): Promise<CoreOperationResult<'model.uninstallExternalAgentPlugin'>> {
  return invokeCore('model.uninstallExternalAgentPlugin', input)
}

export async function dismissExternalAgentPrompt(): Promise<
  CoreOperationResult<'model.dismissExternalAgentPrompt'>
> {
  return invokeCore('model.dismissExternalAgentPrompt')
}

export async function getProviderQuotas(options?: {
  forceRefresh?: boolean
}): Promise<CoreOperationResult<'model.getProviderQuotas'>> {
  return options
    ? invokeCore('model.getProviderQuotas', options)
    : invokeCore('model.getProviderQuotas')
}

export async function getVideoGenConfig(): Promise<
  CoreOperationResult<'videoGen.getConfig'>
> {
  return invokeCore('videoGen.getConfig')
}

export async function saveVideoGenConfig(
  patch: CoreOperationArgs<'videoGen.saveConfig'>[0],
): Promise<CoreOperationResult<'videoGen.saveConfig'>> {
  return invokeCore('videoGen.saveConfig', patch)
}

export async function testVideoGen(
  req: CoreOperationArgs<'videoGen.test'>[0],
): Promise<CoreOperationResult<'videoGen.test'>> {
  return invokeCore('videoGen.test', req)
}

export async function getAudioGenConfig(): Promise<
  CoreOperationResult<'audioGen.getConfig'>
> {
  return invokeCore('audioGen.getConfig')
}

export async function saveAudioGenConfig(
  patch: CoreOperationArgs<'audioGen.saveConfig'>[0],
): Promise<CoreOperationResult<'audioGen.saveConfig'>> {
  return invokeCore('audioGen.saveConfig', patch)
}

export async function testAudioGen(
  req: CoreOperationArgs<'audioGen.test'>[0],
): Promise<CoreOperationResult<'audioGen.test'>> {
  return invokeCore('audioGen.test', req)
}
