import { createHash } from 'node:crypto'
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  GeneratedResourceLibrary,
  type ResourceOriginal,
} from './resource-library'

const { DatabaseSync } = createRequire(import.meta.url)(
  'node:sqlite',
) as typeof import('node:sqlite')
const bytes = Buffer.from('generated audio bytes')
const id = createHash('sha256').update(bytes).digest('hex')
let root: string
let libraryRoot: string
let lib: GeneratedResourceLibrary
let input: ResourceOriginal
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cutroom-library-ref-'))
  libraryRoot = join(root, 'library')
  lib = new GeneratedResourceLibrary(libraryRoot)
  const original = join(root, 'input.wav')
  await writeFile(original, bytes)
  input = {
    originalPath: original,
    expectedSha256: id,
    kind: 'audio',
    name: '收拢',
    purpose: '动作收拢',
    source: {
      projectId: 'source',
      projectName: '原片',
      assetId: 'source-sound',
    },
  }
})
afterEach(() => rm(root, { recursive: true, force: true }))

function use(path: string) {
  return {
    projectId: 'same-id',
    projectName: '科普片',
    projectPath: dirname(path),
    manifestPath: path,
  }
}
async function save(path: string, refs: string[]) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(
    path,
    JSON.stringify({
      projectId: 'same-id',
      name: '科普片',
      assets: refs.map((libraryResourceId) => ({ libraryResourceId })),
    }),
  )
}

it('tracks closed projects with the same project id through unlist, undo and removal', async () => {
  await lib.importOriginal(input)
  const a = join(root, 'a/timeline.json'),
    b = join(root, 'b/timeline.json')
  await save(a, [id, id])
  lib.registerProject(a)
  await lib.withProjectReferences({ ...use(b), before: [], after: [id] }, () =>
    save(b, [id]),
  )
  const reader = new GeneratedResourceLibrary(libraryRoot)
  expect(reader.uses(id)).toEqual(
    [use(a), use(b)].map(({ manifestPath: _, ...project }) => project),
  )
  reader.setListed(id, false)
  expect((await lib.importOriginal(input)).listed).toBe(false)
  expect(reader.search()).toEqual([])
  expect(reader.search({ availability: 'unlisted' }).map((r) => r.id)).toEqual([
    id,
  ])
  expect(await readFile(await reader.originalPath(id))).toEqual(bytes)
  expect(() => reader.delete(id)).toThrow('已有工程')
  await lib.withProjectReferences({ ...use(a), before: [id], after: [] }, () =>
    save(a, []),
  )
  await expect(
    lib.withProjectReferences({ ...use(a), before: [], after: [id] }, () =>
      save(a, [id]),
    ),
  ).rejects.toThrow('下架')
  await lib.withProjectReferences(
    { ...use(a), before: [], after: [id], restore: true },
    () => save(a, [id]),
  )
  expect(reader.uses(id)).toHaveLength(2)
  await rm(dirname(a), { recursive: true })
  expect(reader.uses(id)).toHaveLength(1)
  // Removing a timeline use leaves the project-level reference in place.
  await save(b, [id])
  expect(() => reader.delete(id)).toThrow('已有工程')
  await lib.withProjectReferences({ ...use(b), before: [id], after: [] }, () =>
    save(b, []),
  )
  const path = await reader.originalPath(id)
  reader.delete(id)
  expect(() => lib.get(id)).toThrow('未找到')
  await expect(access(path)).rejects.toMatchObject({ code: 'ENOENT' })
  await expect(
    lib.withProjectReferences(
      { ...use(b), before: [], after: [id], restore: true },
      () => save(b, [id]),
    ),
  ).rejects.toThrow('未找到')
})

it('reserves the original until atomic project publication, including a failed write', async () => {
  await lib.importOriginal(input)
  const path = join(root, 'a/timeline.json')
  await save(path, [])
  const other = new GeneratedResourceLibrary(libraryRoot)
  let release!: () => void
  const held = new Promise<void>((r) => {
    release = r
  })
  const write = lib.withProjectReferences(
    { ...use(path), before: [], after: [id] },
    async () => {
      await held
      throw new Error('disk full')
    },
  )
  other.registerProject(path)
  expect(other.uses(id)).toEqual([])
  expect(() => other.delete(id)).toThrow('正在写入')
  release()
  await expect(write).rejects.toThrow('disk full')
  expect(other.uses(id)).toEqual([])
  other.delete(id)
  expect(other.search()).toEqual([])
})

it('migrates the v1 catalog and resumes physical cleanup after logical deletion', async () => {
  await mkdir(libraryRoot)
  const file = join(libraryRoot, 'catalog.sqlite')
  const db = new DatabaseSync(file)
  db.exec(`
    CREATE TABLE resources(id TEXT PRIMARY KEY,kind TEXT NOT NULL,name TEXT NOT NULL,purpose TEXT NOT NULL,extension TEXT NOT NULL,bytes INTEGER NOT NULL);
    CREATE TABLE sources(resourceId TEXT NOT NULL REFERENCES resources(id),sourceKey TEXT NOT NULL,snapshot TEXT NOT NULL,PRIMARY KEY(resourceId,sourceKey));
    PRAGMA user_version=1;
  `)
  db.prepare('INSERT INTO resources VALUES (?,?,?,?,?,?)').run(
    id,
    'audio',
    '收拢',
    '变换',
    '.wav',
    bytes.length,
  )
  db.close()
  expect(lib.search()[0]).toMatchObject({ id, listed: true })
  await lib.importOriginal(input)
  const path = await lib.originalPath(id)
  const interrupted = new DatabaseSync(file)
  interrupted
    .prepare('INSERT INTO removed_originals VALUES (?,?)')
    .run(id, '.wav')
  interrupted.prepare('DELETE FROM sources WHERE resourceId=?').run(id)
  interrupted.prepare('DELETE FROM resources WHERE id=?').run(id)
  interrupted.close()
  expect(new GeneratedResourceLibrary(libraryRoot).search()).toEqual([])
  await expect(access(path)).rejects.toMatchObject({ code: 'ENOENT' })
})
