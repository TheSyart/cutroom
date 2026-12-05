import { describe, expect, it, vi } from 'vitest'
import { parseAntigravityModelsOutput } from './antigravity-adapter'
import { acpCatalog, acpModelState, selectAcpModel } from './antigravity-models'
import { cliModelSelection } from './types'
import { newestCodexExecutable } from './cli-executable'
import { parseModelConfig } from '../config/model-config'
import type { ModelConfigV2, ModelEntryV2 } from '../config/model-config'

const options = [
  ['neon-high', 'Neon (High)'],
  ['neon-xhigh', 'Neon (XHigh)'],
  ['neon-low', 'Neon (Low)'],
  ['carbon-medium', 'Carbon (Medium)'],
  ['orchestrator-neon', 'Orchestrator (Neon)'],
]
const legacy = {
  availableModels: options.map(([modelId, name]) => ({ modelId, name })),
  currentModelId: 'neon-high',
}
const model = {
  id: 'model',
  type: 'select',
  currentValue: 'neon',
  options: [
    { value: 'neon', name: 'Neon' },
    { value: 'carbon', name: 'Carbon' },
  ],
}
const level = {
  id: 'thought_level',
  type: 'select',
  currentValue: 'high',
  options: ['low', 'high', 'xhigh'].map((value) => ({ value, name: value })),
}

describe('Antigravity model families', () => {
  it('merges independent CLI and ACP catalogs without inventing a level or combining distinct orchestrators', () => {
    const rows = parseAntigravityModelsOutput(
      options.map((row) => row.join('\t')).join('\n'),
    )
    expect(rows.map((row) => [row.slug, row.name, row.efforts])).toEqual([
      ['neon', 'Neon', ['low', 'high', 'xhigh']],
      ['carbon', 'Carbon', ['medium']],
      ['orchestrator-neon', 'Orchestrator (Neon)', []],
    ])
    const session = acpModelState({
      models: legacy,
      configOptions: [model, level],
    })
    expect(acpCatalog(session, rows)).toEqual(rows)
  })
  it.each(['low', 'xhigh'])(
    'sets and reads back the requested level %s via the independent ACP controls',
    async (selected) => {
      const state = (value: string) => ({
        configOptions: [model, { ...level, currentValue: value }],
      })
      const request = vi.fn(
        async (_method: string, params: Record<string, unknown>) =>
          state(
            params.configId === 'thought_level' ? String(params.value) : 'high',
          ),
      )
      const receipt = cliModelSelection('neon')
      await selectAcpModel(
        acpModelState(state('high')),
        receipt,
        selected,
        request,
      )
      expect(request.mock.calls).toEqual([
        ['session/set_config_option', { configId: 'model', value: 'neon' }],
        [
          'session/set_config_option',
          { configId: 'thought_level', value: selected },
        ],
      ])
      expect(receipt).toMatchObject({
        selected: 'neon',
        sent: 'neon',
        confirmed: 'neon',
        confirmedEffort: selected,
      })
    },
  )
  it('uses the exact advertised legacy variant and rejects an unavailable level before sending', async () => {
    const session = acpModelState({ models: legacy })
    const receipt = cliModelSelection('neon')
    const request = vi.fn(async () => ({
      models: { ...legacy, currentModelId: 'neon-xhigh' },
    }))
    await selectAcpModel(session, receipt, 'xhigh', request)
    expect(request).toHaveBeenCalledWith('session/set_model', {
      modelId: 'neon-xhigh',
    })
    expect(receipt.confirmedEffort).toBe('xhigh')
    request.mockClear()
    await expect(
      selectAcpModel(session, cliModelSelection('carbon'), 'xhigh', request),
    ).rejects.toThrow('xhigh')
    expect(request).not.toHaveBeenCalled()
  })
  it('keeps the active entry, its chosen level and limits when saved variants collapse', () => {
    const entry = (id: string, slug: string, effort: string): ModelEntryV2 => ({
      entryId: id,
      modelId: slug,
      provider: 'antigravity_cli',
      protocol: 'cli-bridge',
      apiBase: 'cli://antigravity',
      apiKey: null,
      contextWindowTokens: 98765,
      maxTokens: 1000,
      reasoningEffort: effort,
      cliBridge: { cli: 'antigravity_cli', slug },
      displayName: 'Neon (' + slug.split('-')[1] + ')',
    })
    const config: ModelConfigV2 = {
      schemaVersion: 2,
      activeModelId: 'current',
      models: [
        entry('other', 'neon-low', 'low'),
        entry('current', 'neon-xhigh', 'low'),
      ],
      policy: {
        fallback: { enabled: true, entryId: 'other', triggerOn: ['transient'] },
        cost: { maxUsdPerAgentTurn: null },
      },
    }
    const migrated = parseModelConfig({ ...config }).raw
    expect(migrated.models).toHaveLength(1)
    expect(migrated.models[0]).toMatchObject({
      entryId: 'current',
      modelId: 'neon',
      reasoningEffort: 'low',
      displayName: 'Neon',
      contextWindowTokens: 98765,
      detected: { reasoningEfforts: ['low', 'xhigh'] },
    })
    expect(migrated.policy?.fallback).toMatchObject({
      enabled: false,
      entryId: null,
    })
    expect(parseModelConfig(migrated).raw).toEqual(migrated)
  })
})
describe('local Codex installation selection', () => {
  it('chooses the newest installed release and honors PATH on ties or failed probes', async () => {
    const choose = (versions: Record<string, string>) =>
      newestCodexExecutable(
        Object.keys(versions),
        async (path) => versions[path]!,
      )
    expect(
      await choose({
        shell: 'codex-cli 0.163.0',
        desktop: 'codex-cli 0.171.0-alpha.13.2',
      }),
    ).toBe('desktop')
    expect(
      await choose({
        shell: 'codex-cli 0.171.0',
        desktop: 'codex-cli 0.171.0-alpha.13.2',
      }),
    ).toBe('shell')
    expect(
      await choose({
        shell: 'codex-cli 0.173.0',
        desktop: 'codex-cli 0.173.0',
      }),
    ).toBe('shell')
    expect(
      await choose({ shell: 'unavailable', desktop: 'codex-cli 0.171.0' }),
    ).toBe('desktop')
  })
})
