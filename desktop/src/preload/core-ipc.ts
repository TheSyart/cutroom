import type { DesktopBridge } from '../shared/bridge-contract'
import type {
  CoreIpcErrorEnvelope,
  CoreOperationResult,
} from '@emperor/core/api'
import {
  channelForCoreOperation,
  coreCallEnvelope,
} from '../shared/ipc-contract'

export interface CoreIpcRendererLike {
  invoke(channel: string, ...args: unknown[]): Promise<unknown>
}

export type CoreBridge = Pick<DesktopBridge, 'invokeCore' | 'setViewingSession'>

export function createCoreBridge(ipcRenderer: CoreIpcRendererLike): CoreBridge {
  let viewing: string | null = null
  const invokeCore: CoreBridge['invokeCore'] = async (operationKey, ...args) =>
    (await ipcRenderer.invoke(
      channelForCoreOperation(operationKey),
      coreCallEnvelope(viewing),
      ...args,
    )) as CoreOperationResult<typeof operationKey> | CoreIpcErrorEnvelope

  return {
    invokeCore,
    setViewingSession: (sessionId) => {
      viewing =
        typeof sessionId === 'string' && sessionId.trim()
          ? sessionId.trim().slice(0, 256)
          : null
    },
  }
}
