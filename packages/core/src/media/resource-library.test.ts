import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  GeneratedResourceLibrary,
  type ResourceOriginal,
} from './resource-library'

let root: string
let libraryRoot: string
let library: GeneratedResourceLibrary
let original: ResourceOriginal
const bytes = Buffer.from('original generation output for the file-store test')
const hash = createHash('sha256').update(bytes).digest('hex')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cutroom-resource-library-'))
  libraryRoot = join(root, 'library')
  const project = join(root, 'project')
  await mkdir(project)
  const originalPath = join(project, 'output.wav')
  await writeFile(originalPath, bytes)
  library = new GeneratedResourceLibrary(libraryRoot)
  original = {
    originalPath,
    kind: 'audio',
    expectedSha256: hash,
    name: '低频收拢声',
    purpose: '图标、标尺向中心聚拢',
    source: {
      projectId: 'origin-project',
      assetId: 'rewind',
      projectName: '宇宙起源一分钟',
      sceneId: 'first',
      sceneName: '把宇宙倒放',
      usage: '星图间距收拢',
      provider: 'volcengine',
      model: 'Seed Audio 1.5',
      generatedAt: '2026-12-04T01:00:00Z',
      prompt: '  particle accents\nno music  ',
      receiptId: 'generation-1',
    },
  }
})
afterEach(() => rm(root, { force: true, recursive: true }))

describe('GeneratedResourceLibrary', () => {
  it('reclaims a dead writer’s partial copy without touching live writers', async () => {
    const staging = join(libraryRoot, 'staging')
    await mkdir(staging, { recursive: true })
    const ended = spawnSync(process.execPath, ['-e', ''])
    expect(ended.status).toBe(0)
    const abandoned = ended.pid + '-' + randomUUID() + '.part'
    const live = process.pid + '-' + randomUUID() + '.part'
    await writeFile(join(staging, abandoned), 'incomplete')
    await writeFile(join(staging, live), 'in progress')
    await library.importOriginal(original)
    expect(await readdir(staging)).toEqual([live])
  })

  it('reopens and reads its original, seven-field snapshot and user edits without the source project', async () => {
    const resource = await library.importOriginal(original)
    expect(resource).toMatchObject({
      id: hash,
      bytes: bytes.length,
      extension: '.wav',
      sources: [original.source],
    })
    expect(library.search({ query: '聚拢 低频', kind: 'audio' })).toEqual([
      resource,
    ])
    expect(library.search({ query: '聚拢', kind: 'image' })).toEqual([])
    expect(
      library.search({ query: '聚拢 宇宙起源 倒放 seed particle' }),
    ).toEqual([resource])
    expect(library.search({ query: '星图间距 不存在' })).toEqual([])
    expect(library.search({ query: '%' })).toEqual([])
    library.update(hash, { name: '聚拢声', purpose: '组件合并' })
    await library.importOriginal(original)
    await rm(join(root, 'project'), { recursive: true })
    const reopened = new GeneratedResourceLibrary(libraryRoot)
    expect(reopened.search({ query: '组件合并' })[0]).toEqual({
      ...resource,
      name: '聚拢声',
      purpose: '组件合并',
    })
    expect(await readFile(await reopened.originalPath(hash))).toEqual(bytes)
  })

  it('concurrent imports merge provenance, keep one original and do not duplicate retry receipts', async () => {
    const secondPath = join(root, 'alias.WAVE')
    await writeFile(secondPath, bytes)
    const second = new GeneratedResourceLibrary(libraryRoot)
    const another = {
      ...original,
      originalPath: secondPath,
      source: {
        ...original.source,
        projectId: 'other',
        projectName: '另一工程',
      },
    }
    await Promise.all([
      second.importOriginal(another),
      library.importOriginal(original),
      library.importOriginal(original),
    ])
    const entries = library.search()
    expect(entries).toHaveLength(1)
    expect(entries[0]?.sources).toHaveLength(2)
    expect(entries[0]?.sources).toEqual(
      expect.arrayContaining([original.source, another.source]),
    )
    expect(
      await readdir(join(libraryRoot, 'originals', hash.slice(0, 2))),
    ).toHaveLength(1)
    expect(await readdir(join(libraryRoot, 'staging'))).toEqual([])
    expect(await readFile(await second.originalPath(hash))).toEqual(bytes)
    library.update(hash, { name: '自选' })
    second.update(hash, { purpose: '另一种动作' })
    expect(library.get(hash)).toMatchObject({
      name: '自选',
      purpose: '另一种动作',
    })
  })

  it('rejects a mismatched raw receipt and can retry without storing a dangling record', async () => {
    const withoutReceiptHash = { ...original }
    Reflect.deleteProperty(withoutReceiptHash, 'expectedSha256')
    await expect(library.importOriginal(withoutReceiptHash)).rejects.toThrow()
    await expect(
      library.importOriginal({ ...original, expectedSha256: 'f'.repeat(64) }),
    ).rejects.toMatchObject({ code: 'resource_original_mismatch' })
    expect(library.search()).toEqual([])
    await writeFile(join(libraryRoot, 'originals'), 'blocked')
    await expect(library.importOriginal(original)).rejects.toThrow()
    expect(library.search()).toEqual([])
    expect(await readdir(join(libraryRoot, 'staging'))).toEqual([])
    await unlink(join(libraryRoot, 'originals'))
    await library.importOriginal(original)
    const path = await library.originalPath(hash)
    await unlink(path)
    await expect(library.originalPath(hash)).rejects.toMatchObject({
      code: 'resource_original_unavailable',
    })
    await library.importOriginal(original)
    expect(await readFile(await library.originalPath(hash))).toEqual(bytes)
    expect(library.get(hash).sources).toHaveLength(1)
  })

  it('preserves original identity for different media, accepts unknown provenance fields as absent', async () => {
    for (const [kind, extension] of [
      ['image', '.png'],
      ['video', '.mp4'],
    ] as const) {
      const source = { projectId: 'p', projectName: 'p', assetId: kind }
      const originalPath = join(root, kind + extension)
      const media = Buffer.from(kind + ' input bytes')
      await writeFile(originalPath, media)
      const resource = await library.importOriginal({
        kind,
        originalPath,
        expectedSha256: createHash('sha256').update(media).digest('hex'),
        source,
        name: kind,
        purpose: '作画面',
      })
      expect(resource).toMatchObject({ kind, extension, sources: [source] })
      expect(await readFile(await library.originalPath(resource.id))).toEqual(
        media,
      )
      await expect(
        library.importOriginal({
          ...original,
          kind: 'audio',
          originalPath,
          expectedSha256: resource.id,
        }),
      ).rejects.toMatchObject({ code: 'resource_kind_conflict' })
      expect(library.get(resource.id).sources).toEqual([source])
    }
    expect(library.search({ query: '作画面' })).toHaveLength(2)
    expect(() => library.update('not-a-hash', { name: 'bad' })).toThrow()
    expect(() => library.get('0'.repeat(64))).toThrow()
    expect(() => library.update(hash, { name: ' ' })).toThrow()
  })
})
