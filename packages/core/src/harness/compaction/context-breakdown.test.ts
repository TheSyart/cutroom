import { describe, expect, it } from 'vitest'
import { compatibilityEntryForTest } from '../../config/model-config'
import { LlmClient } from '../../llm/client'
import {
  createAssistantMessage,
  createToolResultMessage,
  createUserMessage,
} from '../../llm/message'
import { routeFromEntry } from '../../llm/route'
import { Session } from '../../session-log/session'
import { ScriptedAdapter } from '../testing'
import { CompactionEngine, DEFAULT_COMPACTION_CONFIG } from './engine'

function makeSession(): Session {
  return new Session({ id: 'sess-breakdown', version: 0, createdAt: Date.now() })
}

function makeEngine(contextWindow = 1_000_000, maxTokens = 32_768) {
  const llm = new LlmClient({
    adapterFor: () => new ScriptedAdapter([]),
  })
  const route = routeFromEntry(
    compatibilityEntryForTest({
      entryId: 'route-main',
      provider: 'openai_codex',
      protocol: 'openai-codex',
      authMode: 'oauth',
      oauthProvider: 'openai_codex',
      modelId: 'gpt-6-sol',
      apiBase: 'https://chatgpt.com/backend-api',
      apiKey: null,
      contextWindowTokens: contextWindow,
      maxTokens,
      reasoningEffort: 'high',
    }),
  )
  llm.setRoutes([route], 'route-main')
  const engine = new CompactionEngine(llm, undefined, {
    ...DEFAULT_COMPACTION_CONFIG,
    thresholdRatio: 0.85,
  })
  return { llm, engine }
}

describe('CompactionEngine.breakdown & live route budget', () => {
  it('returns clean empty/idle breakdown and external_cli guard', () => {
    const { engine } = makeEngine()
    const idle = engine.breakdown(undefined, {
      sessionId: 's1',
      fallbackContextWindow: 1_000_000,
      isBusy: false,
      isExternalCli: false,
      model: 'gpt-6-sol',
      provider: 'route-main',
    })
    expect(idle.source).toBe('idle')
    expect(idle.usedTokens).toBe(0)
    expect(idle.contextWindow).toBe(1_000_000)
    expect(idle.canCompact).toBe(false)
    expect(idle.compactDisabledReason).toBe('empty')

    const cli = engine.breakdown(makeSession(), {
      sessionId: 's2',
      fallbackContextWindow: 1_000_000,
      isBusy: false,
      isExternalCli: true,
      model: 'gemini-4',
      provider: 'antigravity_cli',
    })
    expect(cli.source).toBe('external_cli')
    expect(cli.canCompact).toBe(false)
    expect(cli.compactDisabledReason).toBe('external_cli')
  })

  it('splits context into 6 calibrated categories whose sum equals usedTokens and excludes stripped recipient video frames', () => {
    const { engine } = makeEngine(1_000_000, 32_768)
    const session = makeSession()

    session.append('request/header', {
      reason: 'initial',
      header: {
        system: 'You are Cutroom video editor. '.repeat(40),
        tools: [
          {
            name: 'video_edit_apply',
            description: 'Apply editing commands to project',
            parameters: {
              type: 'object',
              properties: { commands: { type: 'array' } },
            },
          },
          {
            name: 'video_inspect_frames',
            description: 'Inspect contact sheet frames',
            parameters: { type: 'object', properties: {} },
          },
        ],
        config: {
          provider: 'route-main',
          model: 'gpt-6-sol',
          maxTokens: 32_768,
        },
      },
    })
    session.append('request/context', {
      provider: 'route-main',
      model: 'gpt-6-sol',
      contextWindow: 1_000_000,
    })

    // Injected skill/runtime context
    session.append(
      'user/message',
      createUserMessage({
        content: [
          {
            type: 'text',
            text: '<skill>precision-editing rules</skill>'.repeat(20),
          },
        ],
        source: {
          kind: 'context',
          producer: 'runtime-context',
        },
      }),
      { surfaceOp: 'append' },
    )
    // Prior compaction summary
    session.append(
      'user/message',
      createUserMessage({
        content: [
          {
            type: 'text',
            text: '<compacted-summary>Earlier timeline summary</compacted-summary>',
          },
        ],
        source: { kind: 'context', producer: 'compaction', form: 'recall' },
      }),
      { surfaceOp: 'append' },
    )
    // User message
    session.append(
      'user/message',
      createUserMessage({
        content: [{ type: 'text', text: '帮我精剪这条口播视频' }],
        source: { kind: 'user' },
      }),
      { surfaceOp: 'append' },
    )

    // 5 consecutive tool steps, where step 1 has a large recipient-scoped video frame.
    // By step 5, step 1's scoped image falls outside the latest 4 tool steps!
    for (let step = 1; step <= 5; step += 1) {
      const callId = `call-${step}`
      session.append(
        'assistant/message',
        {
          turn: 1,
          step,
          message: createAssistantMessage({
            content: [
              {
                type: 'tool-call',
                id: callId,
                name: 'video_inspect_frames',
                arguments: '{}',
              },
            ],
            source: { provider: 'route-main', model: 'gpt-6-sol' },
          }),
        },
        { surfaceOp: 'append' },
      )
      session.append(
        'tool/result',
        {
          turn: 1,
          step,
          message: createToolResultMessage({
            callId,
            isError: false,
            content:
              step === 1 || step === 5
                ? [
                    { type: 'text', text: `step ${step} frame info` },
                    {
                      type: 'image',
                      recipientScope: 'route-main',
                      attachment: {
                        attachmentId: `img-${step}`,
                        mediaType: 'image/jpeg',
                        bytes: 120_000,
                        width: 1920,
                        height: 1080,
                      },
                    },
                  ]
                : [{ type: 'text', text: `step ${step} ok` }],
          }),
        },
        { surfaceOp: 'append' },
      )
    }

    // Final assistant reply with provider usage (including cache hits)
    session.append(
      'assistant/message',
      {
        turn: 1,
        step: 6,
        message: createAssistantMessage({
          content: [{ type: 'text', text: '已完成粗剪与抽帧检查。' }],
          source: { provider: 'route-main', model: 'gpt-6-sol' },
        }),
        usage: {
          inputTokens: 800,
          cacheReadTokens: 2_400,
          cacheWriteTokens: 200,
          outputTokens: 120,
        },
      },
      { surfaceOp: 'append' },
    )

    const result = engine.breakdown(session, {
      sessionId: 'sess-breakdown',
      routeId: 'route-main',
      fallbackContextWindow: 1_000_000,
      isBusy: false,
      isExternalCli: false,
    })

    expect(result.source).toBe('api_calibrated')
    expect(result.usedTokens).toBe(3_520)
    expect(result.contextWindow).toBe(1_000_000)
    expect(result.autoCompactAtTokens).toBe(850_000)
    expect(result.canCompact).toBe(true)
    expect(result.lastUsage?.cacheHitRate).toBeCloseTo(2400 / 3400, 4)

    // Sum of all categories matches usedTokens exactly
    const sum = result.categories.reduce((acc, c) => acc + c.tokens, 0)
    expect(sum).toBe(result.usedTokens)

    // All 6 categories present
    expect(result.categories.map((c) => c.key)).toEqual([
      'system',
      'tools',
      'instructions',
      'compactionSummary',
      'conversation',
      'toolResults',
    ])

    // Only step 5's image is still live (step 1 fell outside the latest 4 tool steps)
    const toolRes = result.categories.find((c) => c.key === 'toolResults')!
    expect(toolRes.detail).toContain('1 帧')
  })

  it('uses live updated route contextWindow immediately in budgetFor on an open session', () => {
    const { llm, engine } = makeEngine(272_000, 128_000)
    const session = makeSession()
    session.append('request/context', {
      provider: 'route-main',
      model: 'gpt-6-sol',
      contextWindow: 272_000,
    })
    expect(engine.budgetFor(session, 'route-main')?.contextWindow).toBe(272_000)

    // User upgrades route to 1M while session is open
    llm.setRoutes(
      [
        {
          ...llm.route('route-main'),
          contextWindow: 1_000_000,
          maxTokens: 32_768,
        },
      ],
      'route-main',
    )
    const updated = engine.budgetFor(session, 'route-main')
    expect(updated?.contextWindow).toBe(1_000_000)
    expect(updated?.triggerTokens).toBe(850_000)
  })
})
