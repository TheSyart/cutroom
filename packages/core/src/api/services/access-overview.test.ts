import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { CodexSubscriptionAuth } from '../../auth/codex-subscription-auth'
import { loadModelConfig } from '../../config/model-config'
import { ensureCutroomConfig } from '../../config/cutroom-config'
import { createSpillMiddleware } from '../../harness/tools/spill'
import { CoreModelService } from './model-service'

function tmpDir(): string {
  return mkdtempSync(join(tmpdir(), 'cutroom-access-'))
}

describe('CoreModelService access overview caching, fast mode & Codex 1M sync', () => {
  it('runs codex & cli bridge detection in parallel, respects cache, and skips remote probes in fast mode', async () => {
    const root = tmpDir()
    await ensureCutroomConfig(root)

    const fetchCodexModels = vi.fn(async () => null)
    const runCodexModels = vi.fn(async () => null)
    const codexAuth = new CodexSubscriptionAuth(root, {
      externalAuthPath: join(root, 'missing-codex-auth.json'),
      fetchCodexModels,
      runCodexModels,
    })

    const detectAllStatuses = vi.fn(
      async (opts?: { mode?: 'fast' | 'full'; forceRefresh?: boolean }) => [
        {
          id: 'antigravity_cli' as const,
          title: 'Antigravity (agy)',
          executable: 'agy',
          executablePath: '/opt/homebrew/bin/agy',
          protocol: 'acp' as const,
          version: '1.5.20',
          installed: true,
          accountState: 'signed_in' as const,
          accountLabel: 'Antigravity 已连接',
          supportsNativeImageGen: true,
          models: [],
          externalMcp: { connected: false, outdated: false, configPath: '' },
          error: opts?.mode === 'fast' ? null : null,
        },
      ],
    )

    const service = new CoreModelService(root, {
      codexAuth,
      cliBridge: { detectAllStatuses } as never,
    })

    const fast = await service.getAccessOverview({ mode: 'fast' })
    expect(fast.probingCatalog).toBe(true)
    expect(fast.checkedAt).toBeTruthy()
    expect(runCodexModels).not.toHaveBeenCalled()
    expect(detectAllStatuses).toHaveBeenCalledWith({
      forceRefresh: false,
      mode: 'fast',
    })

    const full = await service.getAccessOverview({ mode: 'full' })
    expect(full.probingCatalog).toBe(false)
    // Signed-out users shouldn't pay subprocess cost unless forceRefresh is true.
    expect(runCodexModels).not.toHaveBeenCalled()
    expect(detectAllStatuses).toHaveBeenCalledWith({
      forceRefresh: false,
      mode: 'full',
    })
  })

  it('retains CLI aliases on restart and reports a selected model removed on refresh', async () => {
    const root = tmpDir()
    await ensureCutroomConfig(root)
    let models = [
      {
        slug: 'sonnet',
        name: 'Custom',
        resolvedModel: 'backing-model',
        efforts: ['low'],
        defaultEffort: null,
      },
    ]
    const status = () => ({
      id: 'claude_code',
      title: 'Claude',
      installed: true,
      accountState: 'signed_in',
      models,
      error: null,
    })
    const deps = {
      cliBridge: {
        detectStatus: async () => status(),
        detectAllStatuses: async () => [status()],
      } as never,
    }
    const first = await new CoreModelService(root, deps).saveCliModels({
      cli: 'claude_code',
      models: [{ slug: 'sonnet' }, { slug: 'sonnet' }],
      activateSlug: 'sonnet',
    })
    expect(first.savedEntryIds).toHaveLength(1)
    const [entryId] = first.savedEntryIds
    const saved = (await loadModelConfig(root)).raw.models.find(
      (m) => m.entryId === entryId,
    )
    expect(saved).toMatchObject({
      modelId: 'sonnet',
      cliBridge: { slug: 'sonnet', resolvedModel: 'backing-model' },
    })
    const restarted = new CoreModelService(root, deps)
    expect(await restarted.test({ entryId })).toMatchObject({
      ok: true,
      model: 'sonnet',
    })
    models = []
    expect(await restarted.test({ entryId })).toMatchObject({
      ok: false,
      error: expect.stringContaining('sonnet'),
    })
    await expect(
      restarted.saveCliModels({
        cli: 'claude_code',
        models: [{ slug: 'sonnet' }],
      }),
    ).rejects.toThrow('sonnet')
    expect((await loadModelConfig(root)).raw.activeModelId).toBe(entryId)
  })

  it('defaults synced Codex models to 1M context and preserves userLocked overrides', async () => {
    const root = tmpDir()
    await ensureCutroomConfig(root)

    const codexAuth = new CodexSubscriptionAuth(root, {
      externalAuthPath: join(root, 'missing-codex-auth.json'),
      runCodexModels: vi.fn(async () => null),
    })

    const service = new CoreModelService(root, { codexAuth })
    const first = await service.syncCodexModels({
      modelIds: ['gpt-5.6-sol'],
      activateModelId: 'gpt-5.6-sol',
    })
    const entry = first.models.find((m) => m.modelId === 'gpt-5.6-sol')!
    expect(entry.contextWindowTokens).toBe(1_000_000)

    // User manually locks a custom context window (e.g. 2_000_000)
    await service.saveEntry({
      entryId: entry.entryId,
      provider: 'codex_cli',
      protocol: 'cli-bridge',
      modelId: 'gpt-5.6-sol',
      apiBase: 'cli://codex',
      contextWindowTokens: 2_000_000,
      maxTokens: 65_536,
      reasoningEffort: 'high',
      lockFields: ['contextWindowTokens', 'maxTokens'],
    })

    // Re-syncing Codex must preserve the user's locked values.
    const second = await service.syncCodexModels({ modelIds: ['gpt-5.6-sol'] })
    const after = second.models.find((m) => m.modelId === 'gpt-5.6-sol')!
    expect(after.contextWindowTokens).toBe(2_000_000)
    expect(after.maxTokens).toBe(65_536)
  })
})

describe('createSpillMiddleware mixed text + image handling', () => {
  it('spills oversized text blocks inside mixed video-frame tool results while keeping images intact', async () => {
    const root = tmpDir()
    const mw = createSpillMiddleware({ root, maxInlineBytes: 512 })
    const imageBlock = {
      type: 'image' as const,
      recipientScope: 'route-main',
      attachment: {
        attachmentId: 'frame-1',
        mediaType: 'image/jpeg',
        bytes: 40_000,
        width: 1280,
        height: 720,
      },
    }
    const hugeTranscript = '口播台词内容 '.repeat(300)
    const outcome = await mw(
      { name: 'video_read_video', callId: 'c1', args: {} } as never,
      {
        isError: false,
        content: [imageBlock, { type: 'text', text: hugeTranscript }],
      },
    )
    expect(outcome).toBeDefined()
    expect(outcome?.kind).toBe('accept')
    const blocks = (
      outcome as {
        kind: 'accept'
        content: Array<{ type: string; text?: string }>
      }
    ).content
    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toEqual(imageBlock)
    expect(blocks[1]?.type).toBe('text')
    expect(
      Buffer.byteLength(blocks[1]?.text ?? '', 'utf8'),
    ).toBeLessThanOrEqual(512)
  })
})
