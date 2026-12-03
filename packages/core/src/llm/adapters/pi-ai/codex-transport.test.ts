import type { AssistantMessage } from '@earendil-works/pi-ai'
import { describe, expect, it } from 'vitest'
import { testRoute } from '../../../harness/testing'
import { PiAiAdapter } from './adapter'
import { mapStopReason } from './stream'

const message: AssistantMessage = {
  role: 'assistant',
  api: 'openai-completions',
  provider: 'openai',
  model: 'gpt-5',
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

describe('Direct API-key fallback transport & retired private OAuth guard', () => {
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

  it('rejects retired private openai-codex / oauth routes cleanly in PiAiAdapter', async () => {
    const adapter = new PiAiAdapter()
    const legacyRoute = {
      ...testRoute({ protocol: 'openai', modelId: 'gpt-5' }),
      protocol: 'openai-codex',
    } as never
    await expect(async () => {
      for await (const _chunk of adapter.stream(
        legacyRoute,
        {
          provider: 'openai_codex',
          model: 'gpt-5',
          sessionId: 's1',
          messages: [],
        },
        {},
      )) {
        // drain
      }
    }).rejects.toThrow(/CLI|Codex/i)
  })
})
