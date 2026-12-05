import { z } from 'zod'
import type { CoreApi } from '../core-api'
import { SessionRequiredError, type ViewScope } from '../../harness/host/scope'

export const idSchema = z.string().trim().min(1)

export const sessionLogIdSchema = idSchema
  .max(256)
  .refine(
    (value) =>
      /^[A-Za-z0-9_-][A-Za-z0-9_.:-]*$/.test(value) && !value.includes('..'),
    'invalid session id',
  )

export const sessionRefSchema = z
  .object({ sessionId: sessionLogIdSchema })
  .strict()

export const libraryId = z.string().regex(/^[a-f0-9]{64}$/)

export const nullableStringSchema = z.string().nullable().optional()

type AnyArgsSchema = z.ZodType<unknown[]>

/**
 * What travels with a call besides its arguments (KRN-01): the session the
 * calling UI shows. The desktop passes it with every call; an operation
 * whose input names no session uses it, and one that needs a session gets
 * `SESSION_REQUIRED` when there is neither.
 */
export interface CoreOperationContext {
  readonly view?: ViewScope
}

export interface CoreOperationSpec<Schema extends AnyArgsSchema, Result> {
  readonly args: Schema
  readonly audience: 'main_renderer'
  readonly classification: 'application_operation'
  readonly invoke: (
    api: CoreApi,
    args: z.output<Schema>,
    context: CoreOperationContext,
  ) => Result
  readonly parseAndInvoke: (
    api: CoreApi,
    input: unknown,
    context: CoreOperationContext,
  ) => Result
}

export function operation<Schema extends AnyArgsSchema, Result>(
  args: Schema,
  invoke: (
    api: CoreApi,
    args: z.output<Schema>,
    context: CoreOperationContext,
  ) => Result,
): CoreOperationSpec<Schema, Result> {
  return {
    args,
    audience: 'main_renderer',
    classification: 'application_operation',
    invoke,
    parseAndInvoke: (api, input, context) =>
      invoke(api, args.parse(input), context),
  }
}

/** The session an input names, else the one the caller shows (KRN-01). */
export function sessionOf(
  sessionId: string | null | undefined,
  context: CoreOperationContext,
): string | null | undefined {
  return sessionId !== undefined ? sessionId : context.view?.sessionId
}

/** The caller's view; `SESSION_REQUIRED` when the call carries none. */
export function viewOf(
  context: CoreOperationContext,
  operation: string,
): ViewScope {
  if (context.view === undefined) throw new SessionRequiredError(operation)
  return context.view
}

/** An input with its session filled in from the caller's view when it names none. */
export function withSession<T extends { sessionId?: string | null }>(
  input: T,
  context: CoreOperationContext,
  operation: string,
): T & { sessionId: string | null } {
  const sessionId = sessionOf(input.sessionId, context)
  if (sessionId === undefined) throw new SessionRequiredError(operation)
  return { ...input, sessionId }
}
