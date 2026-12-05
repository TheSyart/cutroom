import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import type { CoreApi } from '../api/core-api'
import { invokeCoreOperation } from '../api/operations'
import { findExecutable } from '../editing/analysis/paths'
import { VideoAnalysisService } from '../editing/analysis/service'
import { EditingMediaCache } from '../editing/media-cache'
import { contentDigest } from '../editing/project-layout'
import { GeneratedResourceLibrary } from './resource-library'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'cutroom-original-waveform-'))
  roots.push(root)
  const mediaCache = new EditingMediaCache(root, join(root, 'cache'))
  const resourceLibrary = new GeneratedResourceLibrary(join(root, 'library'))
  const videoAnalysis = new VideoAnalysisService({
    stateRoot: root,
    mediaCache,
  })
  const api = { resourceLibrary, videoAnalysis } as CoreApi
  const originalPath = join(root, 'original.wav')
  async function register() {
    return resourceLibrary.importOriginal({
      originalPath,
      expectedSha256: await contentDigest(originalPath),
      name: '原声',
      purpose: '原件试听',
      kind: 'audio',
      source: { projectId: 'old', projectName: '来源工程', assetId: 'sound' },
    })
  }
  const waveform = (resourceId: string) =>
    invokeCoreOperation(api, 'resourceLibrary.waveform', [{ resourceId }])
  return { mediaCache, originalPath, register, waveform }
}

const ffmpeg = findExecutable('ffmpeg')
it.skipIf(!ffmpeg || !findExecutable('ffprobe'))(
  'streams the entire original beyond 32 MiB and shares its cached peaks without opening a project',
  async () => {
    const { originalPath, register, waveform, mediaCache } = await fixture()
    execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:sample_rate=48000:duration=180',
      '-af',
      "volume=0:enable='lt(t,179)'",
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      originalPath,
    ])
    expect((await stat(originalPath)).size).toBeGreaterThan(32 * 1024 * 1024)
    const { id } = await register()
    await rm(originalPath)
    const [first, concurrent] = await Promise.all([waveform(id), waveform(id)])
    expect(first).toHaveLength(400)
    expect(first.slice(0, 350).every((peak) => peak === 0)).toBe(true)
    expect(first.at(-1)).toBeGreaterThan(0.04)
    expect(concurrent).toEqual(first)
    expect(await waveform(id)).toEqual(first)
    expect(await mediaCache.usage()).toMatchObject({ files: 1 })
  },
)
it('returns no peaks for an undecodable original', async () => {
  const { originalPath, register, waveform } = await fixture()
  await writeFile(originalPath, 'not decodable audio')
  const { id } = await register()
  expect(await waveform(id)).toEqual([])
})
