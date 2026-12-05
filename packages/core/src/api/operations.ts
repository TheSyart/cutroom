import { z } from 'zod'
import type { CoreApi } from './core-api'
import type { CoreOperationContext } from './operations/definition'
export type {
  CoreOperationContext,
  CoreOperationSpec,
} from './operations/definition'
import { workspaceOperations } from './operations/workspace'
import { sessionOperations } from './operations/session'
import { settingsOperations } from './operations/settings'
import { modelOperations } from './operations/model'
import { projectOperations } from './operations/project'
import { mediaOperations } from './operations/media'
import { douyinOperations } from './operations/douyin'
import { platformOperations } from './operations/platform'

export const CORE_OPERATION_REGISTRY = {
  ...workspaceOperations,
  ...sessionOperations,
  ...settingsOperations,
  ...modelOperations,
  ...projectOperations,
  ...mediaOperations,
  ...douyinOperations,
  ...platformOperations,
} as const

export type CoreOperationKey = keyof typeof CORE_OPERATION_REGISTRY

export type CoreOperationArgs<Key extends CoreOperationKey> = z.output<
  (typeof CORE_OPERATION_REGISTRY)[Key]['args']
>

export type CoreOperationResult<Key extends CoreOperationKey> = Awaited<
  ReturnType<(typeof CORE_OPERATION_REGISTRY)[Key]['invoke']>
>

export type CoreOperationMap = {
  [Key in CoreOperationKey]: {
    args: CoreOperationArgs<Key>
    result: CoreOperationResult<Key>
  }
}

const CORE_OPERATION_KEY_SET = new Set<string>(
  Object.keys(CORE_OPERATION_REGISTRY),
)

export function isCoreOperationKey(value: string): value is CoreOperationKey {
  return CORE_OPERATION_KEY_SET.has(value)
}

export function coreOperationKeys(): CoreOperationKey[] {
  return Object.keys(CORE_OPERATION_REGISTRY).sort() as CoreOperationKey[]
}

export interface CoreOperationDescriptor<Key extends CoreOperationKey> {
  readonly key: Key
  readonly handlerKey: Key
  readonly audience: 'main_renderer'
  readonly classification: 'application_operation'
  readonly inputSchema: (typeof CORE_OPERATION_REGISTRY)[Key]['args']
}

/**
 * Canonical IPC descriptors. Electron and renderer consumers derive their
 * allowlists from these registry-owned keys instead of a retired HTTP route
 * table.
 */
export function coreOperationDescriptors(): Array<
  CoreOperationDescriptor<CoreOperationKey>
> {
  return coreOperationKeys().map((key) => {
    const spec = CORE_OPERATION_REGISTRY[key]
    return Object.freeze({
      key,
      handlerKey: key,
      audience: spec.audience,
      classification: spec.classification,
      inputSchema: spec.args,
    }) as CoreOperationDescriptor<CoreOperationKey>
  })
}

export class CoreOperationArgumentsError extends Error {
  readonly code = 'invalid_core_arguments'
  readonly operation: CoreOperationKey

  constructor(operation: CoreOperationKey, cause?: unknown) {
    super(`Invalid arguments for ${operation}`, { cause })
    this.name = 'CoreOperationArgumentsError'
    this.operation = operation
  }

  toSafe(): { message: string; code: string } {
    return { message: this.message, code: this.code }
  }
}

export async function invokeCoreOperation<Key extends CoreOperationKey>(
  api: CoreApi,
  key: Key,
  input: unknown,
  context: CoreOperationContext = {},
): Promise<CoreOperationResult<Key>> {
  if (!isCoreOperationKey(key))
    throw new Error('Unknown Cutroom operation: ' + key)
  const spec = CORE_OPERATION_REGISTRY[key]
  try {
    return (await spec.parseAndInvoke(
      api,
      input,
      context,
    )) as CoreOperationResult<Key>
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new CoreOperationArgumentsError(key, error)
    }
    throw error
  }
}

export interface CoreIpcSafeError {
  message: string
  code?: string
  action?: string
  errorId?: string
}

export interface CoreIpcErrorEnvelope {
  ok: false
  error: CoreIpcSafeError
}
