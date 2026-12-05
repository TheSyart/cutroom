import { createHash } from 'node:crypto'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { VideoAsset } from '../editing/types'
import {
  importedFileOrigin,
  persistGeneratedVideo,
} from '../media-gen/video-receipts'
import { GeneratedResourceLibrary } from './resource-library'
import {
  resolveGeneratedVisualOriginal,
  resolveProjectVideoOriginal,
} from './project-visual-original'

let root: string
let library: GeneratedResourceLibrary
beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'original-visual-')))
  library = new GeneratedResourceLibrary(join(root, 'library'))
})
afterEach(() => rm(root, { recursive: true, force: true }))

it('checks the independent provider image digest at ingest, refusing a normalized project rendition', async () => {
  const bytes = Buffer.from('provider image')
  const originalPath = join(root, 'provider-original.png'),
    canvas = join(root, 'normalized-project.png')
  await writeFile(originalPath, bytes)
  await writeFile(canvas, 'normalized project canvas')
  const media = await resolveGeneratedVisualOriginal({
    originalPath,
    kind: 'image',
    name: '深空',
    purpose: '星图背景',
    receipt: {
      provider: 'gpt_subscription',
      sha256: createHash('sha256').update(bytes).digest('hex'),
      prompt: 'Draw a deep-sky field',
    },
    source: {
      projectId: 'p',
      projectName: 'p',
      assetId: 'original',
      usage: '开场背景',
    },
  })
  await expect(
    library.importOriginal({ ...media, originalPath: canvas }),
  ).rejects.toMatchObject({ code: 'resource_original_mismatch' })
  const entry = await library.importOriginal(media)
  expect(entry.sources[0]).toMatchObject({
    provider: 'gpt_subscription',
    usage: '开场背景',
  })
  expect(await readFile(await library.originalPath(entry.id))).toEqual(bytes)
})

it('joins a generated project video to the native ledger, original prompt and downloaded media', async () => {
  const bytes = Buffer.from('video output for receipt handling')
  const { path, receipt } = await persistGeneratedVideo(
    root,
    'scene.mp4',
    bytes,
    {
      provider: 'seedance',
      operation: 'generateVideo',
      model: 'seedance-2',
      taskId: 't',
      prompt: 'a moving star field',
    },
  )
  const linkedSource = { path, sha256: receipt.sha256 }
  const asset: VideoAsset = {
    id: 'video',
    path,
    displayName: '星云',
    kind: 'video',
    duration: 1,
    width: 64,
    height: 64,
    linkedSource,
    origin: await importedFileOrigin(root, linkedSource),
  }
  const input = {
    stateRoot: root,
    project: { projectId: 'p', name: '小实验', assets: [asset] },
    assetId: asset.id,
    name: '星云',
    purpose: '宇宙背景',
    usage: '开场',
  }
  const result = await library.importOriginal(
    await resolveProjectVideoOriginal(input),
  )
  expect(result.sources[0]).toMatchObject({
    provider: 'seedance',
    model: 'seedance-2',
    generatedAt: receipt.createdAt,
    prompt: 'a moving star field',
    receiptId: receipt.receiptId,
  })
  expect(await readFile(await library.originalPath(result.id))).toEqual(bytes)

  await writeFile(path, 'different movie')
  const stale = await resolveProjectVideoOriginal(input)
  await expect(library.importOriginal(stale)).rejects.toMatchObject({
    code: 'resource_original_mismatch',
  })
  asset.origin = { kind: 'imported' }
  await expect(resolveProjectVideoOriginal(input)).rejects.toMatchObject({
    code: 'resource_original_mismatch',
  })
})
