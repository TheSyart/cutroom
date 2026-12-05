import { createHash } from 'node:crypto'
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import type { CoreApi } from '../api/core-api'
import { invokeCoreOperation } from '../api/operations'
import { VideoProjectService } from '../editing/project-store'
import type { VideoAsset, VideoProject } from '../editing/types'
import { GeneratedResourceLibrary } from './resource-library'
import { ResourceLibraryScan } from './resource-library-scan'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  )
})

it('resolves original and linked assets from saved projects, current scene intersections and actual object bindings', async () => {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-placements-')),
  )
  roots.push(root)
  const lib = new GeneratedResourceLibrary(join(root, 'resource-library'))
  const originalPath = join(root, 'original.png')
  const bytes = Buffer.from('generated image')
  await writeFile(originalPath, bytes)
  const input = {
    kind: 'image' as const,
    name: '地图',
    purpose: '标注背景',
    originalPath,
    expectedSha256: createHash('sha256').update(bytes).digest('hex'),
    source: {
      projectId: 'source',
      projectName: '已改名',
      assetId: 'plate',
      sceneId: 'old',
      sceneName: '已删除的一幕',
    },
  }
  const resource = await lib.importOriginal(input)
  await lib.importOriginal({
    ...input,
    source: { ...input.source, sceneId: 'duplicate-source' },
  })
  const asset: VideoAsset = {
    id: 'plate',
    kind: 'image',
    path: 'assets/plate.png',
    displayName: '地图',
    width: 1,
    height: 1,
    duration: null,
  }
  const source: VideoProject = {
    schemaVersion: 2,
    projectId: 'source',
    name: '地图原工程',
    revision: 1,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    tracks: [{ id: 'main', index: 0, kind: 'video', name: '主画面' }],
    assets: [asset],
    clips: [
      {
        id: 'shot',
        trackId: 'main',
        assetId: 'plate',
        timelineStart: 1,
        sourceIn: 0,
        sourceOut: 4,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [],
    canvas: { fit: 'contain', background: '#000000' },
    structure: {
      chapters: [
        {
          id: 'chapter',
          title: '地图',
          code: '1',
          scenes: [
            {
              id: 'first',
              title: '出发',
              code: '1',
              anchor: { kind: 'timeline_range', start: 0, end: 3 },
            },
            {
              id: 'second',
              title: '抵达',
              code: '2',
              anchor: { kind: 'timeline_range', start: 3, end: 5 },
            },
          ],
        },
      ],
    },
  }
  const linked: VideoAsset = {
    ...asset,
    id: 'shared',
    libraryResourceId: resource.id,
    path: 'assets/library-' + resource.id + '.png',
    linkedSource: {
      path: await lib.originalPath(resource.id),
      sha256: resource.id,
    },
  }
  const reused: VideoProject = {
    ...source,
    projectId: 'copy',
    name: '动效工程',
    assets: [linked],
    clips: [],
    structure: undefined,
    motionScenes: [
      {
        id: 'motion',
        name: '路线',
        startFrame: 30,
        durationFrames: 90,
        version: 1,
        mode: 'stage',
        story: '',
        sourceInFrame: 0,
        assets: [{ key: 'background', assetId: linked.id }],
        objects: [
          {
            id: 'map',
            name: '图层',
            html: '<img data-asset="background"/>',
            draw: '',
            bounds: { x: 0, y: 0, width: 32, height: 32 },
            markers: [],
          },
        ],
      },
    ],
  }
  const originalDir = join(root, 'original-project'),
    linkedDir = join(root, 'linked-project')
  const binDir = join(root, 'bin-copy')
  const save = (dir: string, project: VideoProject) =>
    writeFile(join(dir, 'timeline.json'), JSON.stringify(project))
  await Promise.all([originalDir, linkedDir, binDir].map((p) => mkdir(p)))
  await Promise.all([
    save(originalDir, source),
    save(linkedDir, reused),
    save(binDir, { ...reused, motionScenes: [] }),
  ])
  lib.registerProject(join(linkedDir, 'timeline.json'))
  lib.registerProject(join(binDir, 'timeline.json'))
  const scanPath = join(root, 'resource-library', 'initial-scan.v1.json')
  await writeFile(
    scanPath,
    JSON.stringify({
      version: 1,
      complete: true,
      projects: [
        { projectId: source.projectId, projectPath: originalDir, assets: [] },
      ],
    }),
  )
  const before = await Promise.all(
    [scanPath, join(originalDir, 'timeline.json')].map((path) =>
      readFile(path),
    ),
  )
  const service = new VideoProjectService({
    resourceLibrary: lib,
    getSession: () => null,
    createBuildSession: () => {
      throw new Error('Read-only navigation must not open a session')
    },
  })
  const resourceScan = new ResourceLibraryScan(
    root,
    lib,
    service,
    async () => [],
  )
  const api = { resourceScan } as CoreApi
  const read = () =>
    invokeCoreOperation(api, 'resourceLibrary.placements', [
      { resourceId: resource.id },
    ])
  const first = await read()
  expect(first).toHaveLength(4)
  const sourceRows = first.filter((p) => p.projectPath === originalDir)
  expect(
    sourceRows.map((r) => [
      r.projectName,
      r.sceneId,
      r.sceneName,
      r.sceneEntryStart,
      r.sceneEntryEnd,
      r.use?.id,
      r.use?.start,
    ]),
  ).toEqual([
    ['地图原工程', 'first', '出发', 1, 3, 'clip/shot', 1],
    ['地图原工程', 'second', '抵达', 3, 5, 'clip/shot', 1],
  ])
  expect(first.find((p) => p.projectPath === linkedDir)).toMatchObject({
    assetId: 'shared',
    use: {
      kind: 'motionObject',
      motionSceneId: 'motion',
      objectId: 'map',
      start: 1,
    },
  })
  expect(first.find((p) => p.projectPath === binDir)).toEqual({
    projectPath: binDir,
    projectId: reused.projectId,
    projectName: reused.name,
    assetId: linked.id,
  })
  expect(
    await Promise.all(
      [scanPath, join(originalDir, 'timeline.json')].map((path) =>
        readFile(path),
      ),
    ),
  ).toEqual(before)
  await save(originalDir, {
    ...source,
    assets: [],
    clips: [],
    structure: undefined,
  })
  reused.motionScenes![0]!.objects[0]!.html = '<div/>'
  await save(linkedDir, reused)
  await rm(binDir, { recursive: true })
  // A stale recorded path replaced by a symlink must never navigate into the new target.
  await symlink(linkedDir, binDir)
  expect(await read()).toEqual([
    {
      projectPath: linkedDir,
      projectId: reused.projectId,
      projectName: reused.name,
      assetId: linked.id,
    },
  ])
  await expect(
    invokeCoreOperation(api, 'resourceLibrary.placements', [
      { resourceId: resource.id, projectPath: root },
    ]),
  ).rejects.toMatchObject({ code: 'invalid_core_arguments' })
})
