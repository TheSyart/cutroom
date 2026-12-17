import type { ModelAccessOverviewPayload, ModelConfigPayload } from '../types'
import type { CoreOperationArgs, CoreOperationResult } from '@emperor/core/api'
import { invokeCore } from './backend'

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

export async function updateCliContextWindow(
  entryId: string,
  contextWindowTokens: number,
): Promise<ModelConfigPayload> {
  return invokeCore('model.updateCliContextWindow', {
    entryId,
    contextWindowTokens,
  })
}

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
