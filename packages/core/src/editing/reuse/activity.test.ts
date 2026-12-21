import { afterEach, beforeEach, expect, it } from 'vitest'
import { mkdtempSync, rmSync, realpathSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalogEntries, refresh } from './index'
import { capture, delivered, ownerId, recordVisit, usage } from './jobs'
import { hash, resolveRecipe } from './recipe'
import { intent } from './contracts'
import { rank } from './rank'
import type { VideoProject } from '../types'
let root: string
beforeEach(() => {
  root = mkdtempSync(join(realpathSync(tmpdir()), 'activity-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('filters by purpose, technique, carrier and scope without turning studies into footage', () => {
  for (const [medium, purpose, id] of [
    ['截图', '强调细节', 'CAM16'],
    ['二维', '强调细节', 'CAM17'],
    ['转场', '建立联系', 'CAM18'],
    ['三维', '强调细节', 'CAM02'],
  ]) {
    const hits = rank(
      intent.parse({
        goal: '让观众看清 55 分',
        medium,
        purpose,
        scope: 'builtin',
        kinds: ['shot'],
      }),
      catalogEntries,
    )
    expect(hits.map((h) => h.ref.id)).toContain(id)
    expect(hits.every((h) => h.usageMode === 'reference_adapt')).toBe(true)
  }
  const byMethod = rank(
    intent.parse({ goal: '明白结构', technique: '环绕' }),
    catalogEntries,
  )
  expect(byMethod.map((h) => h.ref.id)).toEqual(['CAM08'])
  expect(
    rank(intent.parse({ goal: 'CAM08', medium: '截图' }), catalogEntries),
  ).toEqual([])
  expect(
    rank(intent.parse({ goal: 'CAM16', scope: 'personal' }), catalogEntries),
  ).toEqual([])
})

it('reconciles real uses, version-pinned adaptations, duplicate reads, removal and delivery independently', () => {
  const shot = catalogEntries.find((e) => e.ref.id === 'CAM08')!.ref
  const old = { ...shot, version: hash('old') }
  const other = catalogEntries.find((e) => e.ref.id === 'EV2')!.ref
  const scene = resolveRecipe('M1')
  scene.designBrief = {
    look: 'a',
    palette: ['#ffffff'],
    references: [old],
    referenceIds: ['CAM08', 'EV1'],
  }
  const original = {
    projectId: 'original',
    clips: [],
    assets: [],
  } as unknown as VideoProject
  const project = {
    ...original,
    motionScenes: [scene],
    clips: [{ id: 'c', assetId: 'take-123' }],
    production: {
      pilots: [{ clipId: 'c', sha256: '123', references: [other] }],
    },
  } as VideoProject
  const owner = ownerId(project)
  recordVisit(root, owner, [old, old], 'shown')
  recordVisit(root, owner, [old], 'inspected')
  expect(usage(root, owner, 'CAM08')).toMatchObject([
    { version: old.version, shown: 1, inspected: 1, applied: 0, adapted: 0 },
  ])
  // The UI worker may be delayed or absent in an embedded host. The tool
  // still reads the saved placements without converting a query into a vote.
  expect(usage(root, project, 'EV2')).toMatchObject([
    { applied: 1, adapted: 1, delivered: 0, inspected: 0, shown: 0 },
  ])
  expect(usage(root, owner, 'EV2')).toEqual([])
  capture(root, project)
  capture(root, project)
  expect(usage(root, original, 'CAM08')).toMatchObject([
    { shown: 1, inspected: 1, applied: 0, adapted: 0, delivered: 0 },
  ])
  for (const id of ['EV1', 'EV2', 'CAM08'])
    expect(usage(root, owner, id)).toMatchObject([
      { applied: 1, adapted: 1, delivered: 0 },
    ])
  expect(usage(root, owner, 'M1')).toMatchObject([{ applied: 1, adapted: 0 }])
  capture(root, original)
  delivered(root, project)
  expect(usage(root, project, 'EV2')).toMatchObject([
    { applied: 1, adapted: 1, delivered: 1 },
  ])
  expect(usage(root, owner, 'CAM08')).toMatchObject([
    { version: old.version, applied: 0, adapted: 0, delivered: 1 },
  ])
  expect(usage(root, owner, 'EV2')).toMatchObject([
    { applied: 0, delivered: 1 },
  ])
  capture(root, project)
  expect(usage(root, owner, 'CAM08')).toMatchObject([
    { applied: 1, adapted: 1, delivered: 1 },
  ])
  expect(usage(root, ownerId({ ...original, projectId: 'unrelated' }))).toEqual(
    [],
  )
})

it('leaves an unchanged projection alone and repairs a deleted projection', () => {
  const digest = refresh(root, catalogEntries)
  const file = join(root, 'index.sqlite'),
    before = statSync(file).ctimeMs
  expect(refresh(root, catalogEntries)).toBe(digest)
  expect(statSync(file).ctimeMs).toBe(before)
  rmSync(file)
  expect(refresh(root, catalogEntries)).toBe(digest)
  expect(statSync(file).size).toBeGreaterThan(100)
  expect(refresh(root, catalogEntries.slice(1))).not.toBe(digest)
})
