import { createHash } from 'node:crypto'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { VideoGenService } from './video-gen-service'
import { importedFileOrigin } from './video-receipts'

it('links a completed generation to its exact downloaded file and rejects a same-name copy or changed bytes', async () => {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-gen-receipt-')),
  )
  const bytes = '\x00\x00\x00\x18ftypisom\x00\x00\x02\x00isomiso2'
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  try {
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      const route = String(url)
      if (route.endsWith('/tasks')) return Response.json({ id: 'job-001' })
      if (route.endsWith('/tasks/job-001'))
        return Response.json({
          status: 'succeeded',
          content: { video_url: 'https://media.example/first.mp4' },
        })
      return new Response(bytes)
    })
    const generator = new VideoGenService(root, null, fetcher)
    generator.saveConfig({ seedance: { apiKey: 'test' } })
    const result = await generator.testInvoke({
      provider: 'volcengine_seedance',
    })
    expect(result.receiptId).toMatch(/^[0-9a-f-]{36}$/)
    const path = result.savedPath!
    expect(await readFile(path, 'utf8')).toEqual(bytes)
    const origin = await importedFileOrigin(root, { path, sha256 })
    expect(origin).toMatchObject({
      kind: 'generated',
      operation: 'generateVideo',
      receiptId: result.receiptId,
      provider: 'volcengine_seedance',
      taskId: 'job-001',
      sha256,
    })
    const copy = join(root, basename(path))
    await writeFile(copy, bytes)
    expect(await importedFileOrigin(root, { path: copy, sha256 })).toEqual({
      kind: 'imported',
    })
    expect(
      await importedFileOrigin(root, { path, sha256: '1'.repeat(64) }),
    ).toEqual({ kind: 'imported' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
