import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type { VideoAsset, VideoProject } from '../editing/types'
import { GeneratedResourceLibrary } from './resource-library'
import { ResourceLibraryScan } from './resource-library-scan'

it('scans adopted originals, recovers missing originals, and preserves collection and deletion choices across restarts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cutroom-resource-scan-'))
  try {
    const origin = (id: string): VideoAsset => ({
      id,
      kind: 'audio',
      duration: 1,
      width: null,
      height: null,
      path: id + '.wav',
      displayName: id,
      origin: {
        kind: 'generated',
        provider: 'test-generator',
        operation: 'generateSound',
        sha256: createHash('sha256').update(id).digest('hex'),
      },
    })
    const project: VideoProject = {
      schemaVersion: 2,
      projectId: 'one',
      name: '声音工程',
      revision: 1,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      tracks: [{ id: 'audio', kind: 'audio', index: 0, name: '声音' }],
      assets: [
        origin('used'),
        origin('missing'),
        origin('alternate'),
        { ...origin('imported'), origin: { kind: 'imported' } },
      ],
      clips: ['used', 'missing'].map((id, index) => ({
        id: 'clip-' + id,
        trackId: 'audio',
        assetId: id,
        timelineStart: index,
        sourceIn: 0,
        sourceOut: 1,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      })),
      subtitles: [],
      canvas: { fit: 'contain', background: '#000000' },
    }
    await writeFile(join(root, 'used.wav'), 'used')
    await writeFile(join(root, 'alternate.wav'), 'alternate')
    const library = new GeneratedResourceLibrary(join(root, 'resource-library'))
    const scanner = () =>
      new ResourceLibraryScan(
        root,
        library,
        {
          readForResourceScan: async () => ({
            project,
            manifestPath: join(root, 'timeline.json'),
          }),
        },
        async () => [root],
      )
    const first = scanner()
    const read = () => first.ensure().then((r) => r.projects[0]!.assets)
    expect((await read()).map((e) => e.status)).toEqual([
      'collected',
      'unverified',
      'unused',
      'imported',
    ])
    const alternateSha = createHash('sha256').update('alternate').digest('hex')
    expect((await read())[2]!.originalSha256).toEqual(alternateSha)
    const prior = library.search()[0]!
    expect(library.search()).toHaveLength(1)
    const alt = await first.collect({
      projectPath: root,
      assetId: 'alternate',
      name: '收藏的备选',
      review: {
        sha256: alternateSha,
        verdict: 'passed',
        reusable: true,
        evidence: '无专属口播，音效完整。',
      },
      purpose: '作为微弱声响',
    })
    expect((await read()).find((a) => a.assetId === 'alternate')).toMatchObject(
      { status: 'collected', resourceId: alt.id, reason: '已记录素材复核' },
    )
    expect(library.uses(alt.id)).toHaveLength(0)
    expect(alt.review?.verdict).toBe('passed')
    await writeFile(join(root, 'missing.wav'), 'missing')
    library.delete(prior.id)
    const second = scanner()
    const retry = await second.retry()
    expect(retry.projects[0]!.assets.map((e) => e.status)).toEqual([
      'collected',
      'collected',
      'collected',
      'imported',
    ])
    expect(
      library
        .search()
        .map((r) => r.name)
        .sort(),
    ).toEqual(['missing', '收藏的备选'].sort())
    await Promise.all([second.ensure(), second.retry()])
    expect(await scanner().ensure()).toEqual(retry)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

it('stores a downloaded logo and linked color variants without changing the original', async () => {
  const root = await mkdtemp(join(tmpdir(), 'logo-'))
  try {
    const sourceUrl = 'https://example.com/brand'
    const assets = ['base', 'clear', 'blue'].map((id) => ({
      id,
      displayName: id,
      path: id + '.png',
      kind: 'image',
      origin: { kind: 'imported' },
    }))
    for (const a of assets) await writeFile(join(root, a.path), a.id)
    const project = {
      projectId: 'brand',
      name: '品牌',
      assets,
    } as unknown as VideoProject
    const library = new GeneratedResourceLibrary(join(root, 'library'))
    const scanner = new ResourceLibraryScan(
      root,
      library,
      {
        readForResourceScan: async () => ({
          project,
          manifestPath: join(root, 'timeline.json'),
        }),
      },
      async () => [],
    )
    const original = await scanner.collect({
      projectPath: root,
      assetId: 'base',
      logo: { sourceUrl, variant: 'original' },
    })
    const clear = await scanner.collect({
      projectPath: root,
      assetId: 'clear',
      logo: {
        sourceUrl,
        variant: 'transparent',
        originalResourceId: original.id,
      },
    })
    const blue = await scanner.collect({
      projectPath: root,
      assetId: 'blue',
      logo: {
        sourceUrl,
        variant: 'palette',
        originalResourceId: original.id,
        colors: ['#0000ff'],
      },
    })
    expect(library.search({ query: 'example.com' })).toHaveLength(3)
    expect(
      library
        .search({ query: original.id })
        .map((x) => x.id)
        .sort(),
    ).toEqual([clear.id, blue.id].sort())
    expect(() => library.delete(original.id)).toThrow()
    expect(
      await readFile(await library.originalPath(original.id), 'utf8'),
    ).toBe('base')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
