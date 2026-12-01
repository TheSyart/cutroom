/**
 * `PiAiAdapter`: every non-DeepSeek local route, served by the pi-ai library's
 * protocol implementations (`openai-completions`, `anthropic-messages`,
 * `openai-codex-responses`, and `google-generative-ai`).
 *
 * OAuth subscription tokens (`openai-codex`) are resolved lazily per request
 * via `resolveOAuthToken` (with single-retry forced refresh on 401), keeping
 * subscription credentials strictly decoupled from `model_config.json`.
 */

import type {
  Api,
  Model,
  ProviderStreams,
  SimpleStreamOptions,
  ThinkingLevel,
} from '@earendil-works/pi-ai'
import { anthropicMessagesApi } from '@earendil-works/pi-ai/api/anthropic-messages.lazy'
import { googleGenerativeAIApi } from '@earendil-works/pi-ai/api/google-generative-ai.lazy'
import { openAICodexResponsesApi } from '@earendil-works/pi-ai/api/openai-codex-responses.lazy'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import type { SubscriptionProviderId } from '../../../config/model-config'
import type { AdapterCallContext, LlmAdapter } from '../../adapter'
import { assertUsableApiKey, LlmError } from '../../error'
import type { RouteSpec } from '../../route'
import type { GenerateOptions, StreamChunk } from '../../types'
import { idleWatchdog, timeoutOf } from '../../../util/timeout'
import { toPiContext } from './context'
import { toStreamChunks } from './stream'

export type OAuthTokenResolver = (
  provider: SubscriptionProviderId,
  options?: { forceRefresh?: boolean },
) => Promise<string>

const STREAM_IDLE_TIMEOUT_CODE = 'LLM_STREAM_IDLE_TIMEOUT'
const THINKING_LEVELS: ReadonlySet<string> = new Set([
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
])

let openAi: ProviderStreams | undefined
let anthropic: ProviderStreams | undefined
let openaiCodex: ProviderStreams | undefined
let googleGenAi: ProviderStreams | undefined

function streamsFor(route: RouteSpec): ProviderStreams {
  if (route.protocol === 'anthropic')
    return (anthropic ??= anthropicMessagesApi())
  if (route.protocol === 'openai-codex')
    return (openaiCodex ??= openAICodexResponsesApi())
  if (route.protocol === 'google-genai')
    return (googleGenAi ??= googleGenerativeAIApi())
  return (openAi ??= openAICompletionsApi())
}

/**
 * The key a keyless route sends (FIX-18). pi-ai makes no request without
 * a key. Ollama, LM Studio and other local OpenAI-compatible servers need
 * none and ignore it; an auth header the route configures still wins.
 */
const KEYLESS_API_KEY = 'unused'

function routeApiKey(route: RouteSpec): string {
  return route.apiKey === null || route.apiKey === ''
    ? KEYLESS_API_KEY
    : assertUsableApiKey(route.apiKey, route.displayName)
}

function piApiOf(route: RouteSpec): Api {
  switch (route.protocol) {
    case 'anthropic':
      return 'anthropic-messages'
    case 'openai-codex':
      return 'openai-codex-responses'
    case 'google-genai':
      return 'google-generative-ai'
    default:
      return 'openai-completions'
  }
}

function piProviderOf(route: RouteSpec): string {
  if (route.protocol === 'openai-codex') return 'openai-codex'
  if (route.protocol === 'google-genai') return 'google'
  return route.catalogProvider
}

/** Build the pi-ai model descriptor for one route. */
export function piModel(route: RouteSpec): Model<Api> {
  const thinkingLevelMap: Record<string, string> = {}
  if (route.reasoningEfforts.includes('xhigh')) thinkingLevelMap.xhigh = 'xhigh'
  if (route.reasoningEfforts.includes('max')) thinkingLevelMap.max = 'max'
  return {
    id: route.modelId,
    name: route.displayName,
    api: piApiOf(route),
    provider: piProviderOf(route),
    baseUrl:
      route.baseURL ||
      (route.protocol === 'openai-codex'
        ? 'https://chatgpt.com/backend-api'
        : route.protocol === 'google-genai'
          ? 'https://generativelanguage.googleapis.com/v1beta'
          : route.baseURL),
    reasoning: route.reasoning,
    input: route.vision ? ['text', 'image'] : ['text'],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: route.contextWindow,
    maxTokens: route.maxTokens,
    ...(Object.keys(thinkingLevelMap).length > 0 ? { thinkingLevelMap } : {}),
    ...(route.extraHeaders === undefined
      ? {}
      : { headers: { ...route.extraHeaders } }),
  } as Model<Api>
}

/**
 * The pi-ai thinking level of one request. Titles and compaction summaries
 * are sent without thinking, whatever effort the route materialized.
 */
export function piReasoningLevel(
  options: GenerateOptions,
): ThinkingLevel | undefined {
  if (options.purpose === 'session-title' || options.purpose === 'compaction')
    return undefined
  const effort = options.reasoningEffort
  return effort !== undefined && THINKING_LEVELS.has(effort)
    ? (effort as ThinkingLevel)
    : undefined
}

export interface PiAiAdapterOptions {
  onReplayDegrade?: (detail: { route: string; reason: string }) => void
  resolveOAuthToken?: OAuthTokenResolver
}

export class PiAiAdapter implements LlmAdapter {
  private readonly sseSessions = new Set<string>()
  private readonly onReplayDegrade?: (detail: {
    route: string
    reason: string
  }) => void
  private readonly resolveOAuthToken?: OAuthTokenResolver

  constructor(
    optionsOrCallback?:
      | PiAiAdapterOptions
      | ((detail: { route: string; reason: string }) => void),
  ) {
    if (typeof optionsOrCallback === 'function') {
      this.onReplayDegrade = optionsOrCallback
    } else if (optionsOrCallback) {
      this.onReplayDegrade = optionsOrCallback.onReplayDegrade
      this.resolveOAuthToken = optionsOrCallback.resolveOAuthToken
    }
  }

  private async resolveKey(
    route: RouteSpec,
    forceRefresh = false,
  ): Promise<string> {
    if (route.authMode === 'oauth' || route.protocol === 'openai-codex') {
      if (!this.resolveOAuthToken) {
        throw new LlmError(
          'GPT 订阅 OAuth 认证服务未初始化，请重新打开设置页或重启应用。',
          'AUTH',
        )
      }
      try {
        return await this.resolveOAuthToken(
          route.oauthProvider ?? 'openai_codex',
          { forceRefresh },
        )
      } catch (error) {
        throw new LlmError(
          error instanceof Error ? error.message : String(error),
          'AUTH',
          { cause: error },
        )
      }
    }
    return routeApiKey(route)
  }

  async *stream(
    route: RouteSpec,
    options: GenerateOptions,
    context: AdapterCallContext,
  ): AsyncIterable<StreamChunk> {
    if (options.stop !== undefined)
      throw new LlmError(
        'pi-ai routes do not support stop sequences',
        'UNSUPPORTED_OPTION',
      )
    const isOAuth =
      route.authMode === 'oauth' || route.protocol === 'openai-codex'
    const model = piModel(route)
    const transportKey =
      route.protocol === 'openai-codex' && options.sessionId
        ? JSON.stringify([route.id, route.baseURL, options.sessionId])
        : undefined
    const maxAttempts = isOAuth ? 2 : 1

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const apiKey = await this.resolveKey(route, attempt > 0)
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
      let yieldedContent = false
      let retryWithRefresh = false
      try {
        const piContext = await toPiContext(
          { ...options, signal: watchdog.signal },
          context.images,
          (reason) => {
            this.onReplayDegrade?.({ route: route.id, reason })
          },
        )
        const reasoning = piReasoningLevel(options)
        const extraBody = route.extraBody
        const streamOptions: SimpleStreamOptions = {
          apiKey,
          ...(transportKey && this.sseSessions.has(transportKey)
            ? { transport: 'sse' }
            : {}),
          ...(reasoning === undefined ? {} : { reasoning }),
          ...(options.temperature === undefined
            ? {}
            : { temperature: options.temperature }),
          ...(options.maxTokens === undefined
            ? {}
            : { maxTokens: options.maxTokens }),
          ...(options.sessionId === undefined
            ? {}
            : { sessionId: options.sessionId }),
          ...(extraBody === undefined
            ? {}
            : {
                onPayload: (payload: unknown) =>
                  typeof payload === 'object' && payload !== null
                    ? { ...payload, ...extraBody }
                    : payload,
              }),
          signal: watchdog.signal,
          // The agent loop owns visible retries; one adapter call is one SDK attempt.
          maxRetries: 0,
        } as SimpleStreamOptions
        const events = streamsFor(route).streamSimple(
          model,
          piContext,
          streamOptions,
        )
        const iterator = toStreamChunks(events, model.contextWindow)[
          Symbol.asyncIterator
        ]()
        let exhausted = false
        try {
          while (true) {
            const result = await watchdog.next(iterator)
            const timeout = timeoutOf(watchdog.signal, STREAM_IDLE_TIMEOUT_CODE)
            if (timeout !== undefined) throw timeout
            if (result.done) {
              exhausted = true
              return
            }
            const chunk = result.value
            if (
              isOAuth &&
              attempt === 0 &&
              !yieldedContent &&
              chunk.type === 'finish' &&
              chunk.reason.kind === 'error' &&
              chunk.reason.failure.code === 'AUTH'
            ) {
              retryWithRefresh = true
              exhausted = true
              break
            }
            if (
              transportKey &&
              chunk.type === 'finish' &&
              chunk.reason.kind === 'error' &&
              chunk.reason.failure.code === 'TRANSPORT'
            ) {
              // Agent.step discards this attempt before retrying or dispatching tools.
              this.sseSessions.add(transportKey)
              if (this.sseSessions.size > 512)
                this.sseSessions.delete(this.sseSessions.values().next().value!)
            }
            if (chunk.type !== 'finish') yieldedContent = true
            yield chunk
          }
        } finally {
          if (!exhausted) {
            consumer.abort('pi-ai stream consumer stopped')
            try {
              await iterator.return(undefined)
            } catch {
              // The stable signal already owns SDK termination.
            }
          }
        }
      } catch (error: unknown) {
        if (
          timeoutOf(watchdog.signal, STREAM_IDLE_TIMEOUT_CODE) !== undefined
        ) {
          throw new LlmError(
            `model stream idle timeout after ${route.streamIdleTimeoutMs}ms`,
            'TIMEOUT',
            { cause: error },
          )
        }
        if (options.signal?.aborted)
          throw new LlmError('model request aborted by caller', 'ABORTED', {
            cause: error,
          })
        throw error
      } finally {
        watchdog.dispose()
        consumer.abort('pi-ai stream consumer stopped')
      }
      if (!retryWithRefresh) return
    }
  }
}
