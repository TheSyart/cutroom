import { describe, expect, it } from 'vitest'
import {
  parseGrokInitializeResult,
  parseGrokModelsAuthOutput,
} from './grok-cli-adapter'

describe('grok-cli-adapter parsers', () => {
  it('parses per-model reasoning efforts from ACP initialize result', () => {
    const info = parseGrokInitializeResult({
      protocolVersion: 1,
      _meta: {
        agentVersion: '1.0.5',
        modelState: {
          availableModels: [
            {
              modelId: 'grok-4.6',
              name: 'Grok 4.6',
              description: 'Flagship reasoning model',
              _meta: {
                reasoningEffort: 'high',
                reasoningEfforts: [
                  { value: 'low' },
                  { value: 'medium' },
                  { value: 'high', isDefault: true },
                  { value: 'xhigh' },
                ],
              },
            },
            {
              modelId: 'grok-4.5',
              name: 'Grok 4.5',
              description: 'Balanced reasoning model',
              _meta: {
                reasoningEffort: 'high',
                reasoningEfforts: [
                  { value: 'low' },
                  { value: 'medium' },
                  { value: 'high', isDefault: true },
                ],
              },
            },
          ],
        },
      },
    })

    expect(info.version).toBe('1.0.5')
    expect(info.models).toHaveLength(2)
    expect(info.models[0]).toMatchObject({
      slug: 'grok-4.6',
      name: 'Grok 4.6',
      efforts: ['low', 'medium', 'high', 'xhigh'],
      defaultEffort: 'high',
    })
    expect(info.models[1]).toMatchObject({
      slug: 'grok-4.5',
      name: 'Grok 4.5',
      efforts: ['low', 'medium', 'high'],
      defaultEffort: 'high',
    })
  })

  it('distinguishes signed-out and signed-in outputs from grok models', () => {
    expect(
      parseGrokModelsAuthOutput(
        'Error: You are not authenticated. Run grok login',
      ),
    ).toEqual({ signedOut: true, models: [] })

    const parsed = parseGrokModelsAuthOutput('- grok-4.6\n- grok-4.5\n')
    expect(parsed.signedOut).toBe(false)
    expect(parsed.models.map((m) => m.slug)).toEqual(['grok-4.6', 'grok-4.5'])
    expect(parsed.models[0]?.efforts).toEqual([
      'low',
      'medium',
      'high',
      'xhigh',
    ])
    expect(parsed.models[1]?.efforts).toEqual(['low', 'medium', 'high'])
  })
})
