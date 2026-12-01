import type { AssistantMessage } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { testRoute } from '../../../harness/testing'
import { PiAiAdapter } from './adapter'
import { mapStopReason } from './stream'

const { streamSimple } = vi.hoisted(() => ({ streamSimple: vi.fn() }))
vi.mock('@earendil-works/pi-ai/api/openai-codex-responses.lazy', () => ({
  openAICodexResponsesApi: () => ({ streamSimple }),
}))

const route = testRoute({ protocol: 'openai-codex', modelId: 'codex-test' })
const message: AssistantMessage = {
  role: 'assistant',
  api: 'openai-codex-responses',
  provider: 'openai-codex',
  model: route.modelId,
  content: [{ type: 'text', text: '|' }],
  usage: {
    input: 1,
    output: 1,
    cacheRead: 0,
    cacheWrite: 0,
    totalTokens: 2,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
  },
  timestamp: 0,
  stopReason: 'stop',
}

describe('Codex subscription transport', () => {
  it.each([
    'WebSocket error',
    '503 upstream connect error',
    'reset before headers',
  ])('classifies %s as a transport failure', (errorMessage) => {
    expect(
      mapStopReason({ ...message, stopReason: 'error', errorMessage }),
    ).toMatchObject({ kind: 'error', failure: { code: 'TRANSPORT' } })
  })

  it('recognizes the SDK post-start diagnostic when the gateway lost the error text', () => {
    expect(
      mapStopReason({
        ...message,
        stopReason: 'error',
        errorMessage: 'endpoint disappeared',
        diagnostics: [
          {
            type: 'provider_transport_failure',
            timestamp: 0,
            details: { phase: 'after_message_stream_start' },
          },
        ],
      }),
    ).toMatchObject({ kind: 'error', failure: { code: 'TRANSPORT' } })
  })

  it('downgrades the failed session after partial output and isolates the next session', async () => {
    streamSimple
      .mockImplementationOnce(async function* () {
        yield {
          type: 'text_delta',
          contentIndex: 0,
          delta: '|',
          partial: message,
        }
        yield {
          type: 'error',
          reason: 'error',
          error: {
            ...message,
            stopReason: 'error',
            errorMessage: 'WebSocket error',
          },
        }
      })
      .mockImplementation(async function* () {
        yield { type: 'done', reason: 'stop', message }
      })
    const adapter = new PiAiAdapter({ resolveOAuthToken: async () => 'test' })
    for (const sessionId of ['first', 'first', 'second']) {
      const chunks = []
      for await (const chunk of adapter.stream(
        route,
        {
          provider: route.id,
          model: route.modelId,
          sessionId,
          messages: [],
        },
        {},
      ))
        chunks.push(chunk)
      expect(chunks.at(-1)?.type).toBe('finish')
    }
    expect(
      streamSimple.mock.calls.map((call) => call[2].transport ?? 'auto'),
    ).toEqual(['auto', 'sse', 'auto'])
  })
})
