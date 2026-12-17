// KRN-07: DeepSeek has no medium effort; the composer says so under High.
import { describe, expect, it } from 'vitest'
import type { CurrentModelConfig } from '../../types'
import { useComposerModelControl } from './composerModelControl'

function control(current: Partial<CurrentModelConfig>) {
  return useComposerModelControl(
    {
      busy: false,
      control: null,
      currentModel: {
        entryId: 'main',
        provider: 'deepseek',
        reasoningEffort: null,
        reasoningEfforts: ['low', 'high', 'max'],
        ...current,
      } as CurrentModelConfig,
      modelEntries: [],
    },
    () => {},
    () => {},
  )
}

describe('composer effort options', () => {
  it('lists configured reasoning efforts cleanly with default first', () => {
    const options = control({
      provider: 'codex_cli',
      reasoningEfforts: ['low', 'medium', 'high'],
    }).reasoningOptions.value
    expect(options.map((option) => option.value)).toEqual([
      null,
      'low',
      'medium',
      'high',
    ])
    expect(options.some((option) => 'description' in option)).toBe(false)
  })
})
