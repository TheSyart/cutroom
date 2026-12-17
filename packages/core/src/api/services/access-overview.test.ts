import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { loadModelConfig } from '../../config/model-config'
import { ensureCutroomConfig } from '../../config/cutroom-config'
import { createSpillMiddleware } from '../../harness/tools/spill'
import { CoreModelService } from './model-service'

function tmpDir(): string {
  return mkdtempSync(join(tmpdir(), 'cutroom-access-'))
}

describe('CoreModelService ACP access overview caching & CLI model retention', () => {
  it('runs cli bridge detection, respects fast mode, and reports overview state', async () => {
    const root = tmpDir()
    await ensureCutroomConfig(root)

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
      cliBridge: { detectAllStatuses } as never,
    })

    const fast = await service.getAccessOverview({ mode: 'fast' })
    expect(fast.probingCatalog).toBe(true)
    expect(fast.checkedAt).toBeTruthy()
    expect(detectAllStatuses).toHaveBeenCalledWith({
      forceRefresh: false,
      mode: 'fast',
    })

    const full = await service.getAccessOverview({ mode: 'full' })
    expect(full.probingCatalog).toBe(false)
    expect(detectAllStatuses).toHaveBeenCalledWith({
      forceRefresh: false,
      mode: 'full',
    })
  })

  it('retains CLI aliases on restart and rejects saving a model removed on refresh', async () => {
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
    const config = await restarted.getConfig()
    expect(config.activeModelId).toBe(entryId)
    expect(config.models.find((m) => m.entryId === entryId)).toMatchObject({
      modelId: 'sonnet',
      cliBridge: { slug: 'sonnet', resolvedModel: 'backing-model' },
    })
    models = []
    await expect(
      restarted.saveCliModels({
        cli: 'claude_code',
        models: [{ slug: 'sonnet' }],
      }),
    ).rejects.toThrow('sonnet')
    expect((await loadModelConfig(root)).raw.activeModelId).toBe(entryId)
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
