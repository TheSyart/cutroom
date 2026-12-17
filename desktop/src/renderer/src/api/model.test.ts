import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activateModelEntry,
  deleteModelEntry,
  getModelAccessOverview,
  refreshCliBridges,
  saveCliModels,
  setModelReasoningEffort,
} from './model'

const g = globalThis as unknown as { window?: any; fetch?: unknown }

afterEach(() => {
  delete g.window
  vi.restoreAllMocks()
})

describe('model API Core IPC (ACP-only)', () => {
  it('uses typed ACP model and bridge operations through Core IPC', async () => {
    const calls: unknown[][] = []
    g.window = {
      emperor: {
        invokeCore: async (...args: unknown[]) => {
          calls.push(args)
          return { ok: true, cliBridges: [] }
        },
      },
    }
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    await getModelAccessOverview({ mode: 'fast' })
    await refreshCliBridges()
    await saveCliModels({
      cli: 'codex_cli',
      models: [{ slug: 'gpt-5.4', name: 'GPT-5.4' }],
      activateSlug: 'gpt-5.4',
    })
    await activateModelEntry('entry-1')
    await setModelReasoningEffort('entry-1', 'xhigh')
    await deleteModelEntry('entry-1')

    expect(calls).toEqual([
      ['model.getAccessOverview', { mode: 'fast' }],
      ['model.refreshCliBridges'],
      [
        'model.saveCliModels',
        {
          cli: 'codex_cli',
          models: [{ slug: 'gpt-5.4', name: 'GPT-5.4' }],
          activateSlug: 'gpt-5.4',
        },
      ],
      ['model.activate', { entryId: 'entry-1' }],
      [
        'model.setReasoningEffort',
        { entryId: 'entry-1', reasoningEffort: 'xhigh' },
      ],
      ['model.deleteEntry', { entryId: 'entry-1' }],
    ])
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('throws when the Core IPC bridge is unavailable', async () => {
    g.window = { emperor: {} }
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    await expect(activateModelEntry('entry-1')).rejects.toThrow(
      '无法连接 Cutroom 核心：请在 Cutroom 桌面窗口中打开。',
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
