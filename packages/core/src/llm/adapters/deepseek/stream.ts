import type { AdapterCallContext } from '../../adapter'
import { assertUsableApiKey, LlmError } from '../../error'
import type { RouteSpec } from '../../route'
import type { GenerateOptions, StreamChunk } from '../../types'
import { idleWatchdog, timeoutOf } from '../../../util/timeout'
const STREAM_IDLE_TIMEOUT_CODE = 'LLM_STREAM_IDLE_TIMEOUT'
export async function* streamDeepSeek(
  protocol: 'API' | 'Messages',
  route: RouteSpec,
  options: GenerateOptions,
  context: AdapterCallContext,
  request: (
    route: RouteSpec,
    options: GenerateOptions,
    signal: AbortSignal,
    apiKey: string,
    context: AdapterCallContext,
    onActivity: () => void,
  ) => AsyncIterable<StreamChunk>,
): AsyncIterable<StreamChunk> {
  const apiKey = assertUsableApiKey(route.apiKey ?? '', route.displayName)
  const consumer = new AbortController()
  const upstream =
    options.signal === undefined
      ? consumer.signal
      : AbortSignal.any([options.signal, consumer.signal])
  const watchdog = idleWatchdog(
    upstream,
    route.streamIdleTimeoutMs,
    STREAM_IDLE_TIMEOUT_CODE,
  )
  const iterator = request(
    route,
    options,
    watchdog.signal,
    apiKey,
    context,
    () => {
      watchdog.pulse()
    },
  )[Symbol.asyncIterator]()
  let exhausted = false
  try {
    while (true) {
      const result = await watchdog.next(iterator)
      if (result.done) {
        exhausted = true
        return
      }
      yield result.value
    }
  } catch (error: unknown) {
    if (timeoutOf(watchdog.signal, STREAM_IDLE_TIMEOUT_CODE) !== undefined) {
      throw new LlmError(
        `DeepSeek stream idle timeout after ${route.streamIdleTimeoutMs}ms`,
        'TIMEOUT',
        { cause: error },
      )
    }
    if (options.signal?.aborted)
      throw new LlmError('DeepSeek request aborted by caller', 'ABORTED', {
        cause: error,
      })
    if (error instanceof LlmError) throw error
    throw new LlmError(
      `DeepSeek ${protocol} stream from ${route.baseURL} failed`,
      'TRANSPORT',
      { cause: error },
    )
  } finally {
    watchdog.dispose()
    consumer.abort('DeepSeek stream consumer stopped')
    if (!exhausted && iterator.return !== undefined) {
      try {
        await iterator.return()
      } catch {
        // The consumer controller already owns termination.
      }
    }
  }
}
