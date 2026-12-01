import { randomUUID } from 'node:crypto'
import {
  coreOperationKeys,
  invokeCoreOperation,
  type CoreApi,
  type CoreIpcErrorEnvelope,
  type CoreOperationContext,
  type CoreOperationKey,
  type CoreOperationResult,
} from '@emperor/core/api'
import {
  channelForCoreOperation,
  splitCoreCallEnvelope,
} from '../shared/ipc-contract'

export interface IpcMainLike {
  handle(
    channel: string,
    listener: (event: unknown, ...args: unknown[]) => unknown,
  ): void
}

export type CoreApiLike = CoreApi

export type IpcAuthorizer = (event: unknown) => void

type ProjectView = { sessionId: string | null; opening?: symbol }
const trackedProjectViews = new WeakMap<
  CoreApiLike,
  WeakMap<object, ProjectView>
>()

export function isProjectOpenOrOpening(
  coreApi: CoreApiLike,
  sender: object | undefined,
  projectPath: string,
): boolean {
  if (!sender) return false
  const view = trackedProjectViews.get(coreApi)?.get(sender)
  return Boolean(
    view?.opening ||
    (view?.sessionId &&
      coreApi.host.projectRootForSession(view.sessionId) === projectPath),
  )
}

export function registerCoreIpc(
  ipcMain: IpcMainLike,
  coreApi: CoreApiLike,
  operationKeys: readonly CoreOperationKey[] = coreOperationKeys(),
  opts: { authorize?: IpcAuthorizer } = {},
): void {
  // Older editors send the global chat view in the IPC envelope. The project
  // actually displayed in each window supplies the owner for its control cards.
  const projectViews = new WeakMap<object, ProjectView>()
  trackedProjectViews.set(coreApi, projectViews)
  for (const key of [...operationKeys].sort()) {
    ipcMain.handle(channelForCoreOperation(key), async (event, ...args) => {
      try {
        opts.authorize?.(event)
        // The session the renderer shows travels with the call (KRN-01).
        const call = splitCoreCallEnvelope(args)
        const sender =
          event &&
          typeof event === 'object' &&
          'sender' in event &&
          event.sender &&
          typeof event.sender === 'object'
            ? event.sender
            : undefined
        const projectView = sender ? projectViews.get(sender) : undefined
        const opensProject =
          key === 'videoProject.open' || key === 'videoProject.create'
        const settling =
          key === 'control.answerInteraction' ||
          key === 'control.cancelInteraction' ||
          key === 'control.approvePlan' ||
          key === 'control.commentPlan'
        const view =
          settling && projectView
            ? { sessionId: projectView.opening ? null : projectView.sessionId }
            : call.view
        const input = call.args[0]
        if (
          key === 'videoProject.leaveMotionWorkspace' &&
          projectView &&
          input &&
          typeof input === 'object' &&
          'sessionId' in input &&
          input.sessionId === projectView.sessionId
        ) {
          projectView.sessionId = null
          delete projectView.opening
        }
        const invoke = () =>
          invokeOperation(
            coreApi,
            key,
            call.args,
            view === undefined ? {} : { view },
          )
        if (!opensProject || !sender) return await invoke()
        const owner = projectView ?? { sessionId: null }
        const opening = Symbol()
        owner.opening = opening
        projectViews.set(sender, owner)
        try {
          const result = await invoke()
          if (owner.opening === opening) {
            owner.sessionId =
              result &&
              typeof result === 'object' &&
              'sessionId' in result &&
              typeof result.sessionId === 'string' &&
              !('readOnlyReason' in result && result.readOnlyReason)
                ? result.sessionId
                : null
          }
          return result
        } finally {
          if (owner.opening === opening) delete owner.opening
        }
      } catch (error) {
        return safeIpcError(error, key)
      }
    })
  }
}

export async function invokeOperation(
  coreApi: CoreApiLike,
  operationKey: CoreOperationKey,
  args: unknown[],
  context: CoreOperationContext = {},
): Promise<CoreOperationResult<typeof operationKey>> {
  return invokeCoreOperation(coreApi, operationKey, args, context)
}

function safeIpcError(
  error: unknown,
  operationKey: string,
): CoreIpcErrorEnvelope {
  try {
    const interruption = benignTurnInterruption(error)
    if (interruption) return { ok: false, error: interruption }

    const domain = safeDomainError(error)
    if (domain) return { ok: false, error: domain }
  } catch {
    // Error normalization is a trust boundary and must never reject the IPC call.
  }

  const errorId = `ipc_${randomUUID().replace(/-/g, '').slice(0, 12)}`
  if (process.env.NODE_ENV !== 'production') {
    try {
      console.error(`[core-ipc] ${operationKey} failed (${errorId})`, error)
    } catch {
      // Hostile Proxy/getter values can also fail during console inspection.
    }
  }
  return {
    ok: false,
    error: {
      message: 'Internal error',
      errorId,
    },
  }
}

function safeDomainError(
  error: unknown,
): { message: string; code: string; action?: string } | null {
  try {
    if (!error || typeof error !== 'object') return null
    const toSafe = (error as { toSafe?: unknown }).toSafe
    if (typeof toSafe !== 'function') return null
    const payload = toSafe.call(error)
    if (!payload || typeof payload !== 'object' || Array.isArray(payload))
      return null
    const record = payload as Record<string, unknown>
    const message =
      typeof record.message === 'string' && record.message ? record.message : ''
    const code =
      typeof record.code === 'string' && record.code ? record.code : ''
    if (!message || !code) return null
    return {
      message,
      code,
      ...(typeof record.action === 'string' && record.action
        ? { action: record.action }
        : {}),
    }
  } catch {
    return null
  }
}

function benignTurnInterruption(
  error: unknown,
): { message: string; code: string } | null {
  let name = ''
  try {
    name =
      error && typeof error === 'object' && 'name' in error
        ? String((error as { name?: unknown }).name || '')
        : ''
  } catch {
    return null
  }
  if (name === 'TurnPaused')
    return { message: 'Turn paused', code: 'turn_paused' }
  if (name === 'CancelledTaskError')
    return { message: 'Task cancelled', code: 'cancelled' }
  if (name === 'TurnBusyError')
    return {
      message: 'Another agent turn is already running',
      code: 'turn_busy',
    }
  return null
}
