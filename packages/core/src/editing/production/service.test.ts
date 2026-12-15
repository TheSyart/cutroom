import { afterEach, it, expect } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  mkdtemp,
  readFile,
  readdir,
  realpath,
  mkdir,
  rm,
  writeFile,
  symlink,
} from 'node:fs/promises'
import { VideoAnalysisService } from '../analysis/service'
import { VideoProjectService } from '../project-store'
import type { VideoProjectSession } from '../types'
import { MOTION_FPS } from '../motion'
import { createPartSampler } from '../motion-part-animation'
import { blob } from './files'
import { readProduction, runProduction } from './service'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})
async function setup() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-production-')),
  )
  roots.push(root)
  let session: VideoProjectSession | null = null
  const service = new VideoProjectService({
    getSession: () => session,
    analysis: new VideoAnalysisService({ stateRoot: root }),
    createBuildSession: (projectPath, title) =>
      (session = {
        id: 'build',
        mode: 'build',
        project_path: projectPath,
        title,
      }),
  })
  const opened = await service.open({ projectPath: root, initialize: true })
  const sessionId = opened.sessionId
  const current = () => service.inspect(sessionId)
  const apply = async (a: object) => {
    const ctx = await current()
    return runProduction(service, ctx, {
      expectedRevision: ctx.project.revision,
      ...a,
    })
  }
  return { service, root, sessionId, current, apply, opened }
}
it('inspects a pinned composition without changing the cut or leaving copies', async () => {
  const { root, current, apply } = await setup()
  const folder = join(root, 'production')
  await mkdir(folder)
  const entry = 'sequence.json'
  const layer = {
    id: 'shop',
    x: 0,
    y: 0,
    width: 128,
    height: 96,
    from: 1,
    durationFrames: 23,
  }
  const model = {
    schemaVersion: 1,
    remotionVersion: '4.0.520',
    composition: 'Demo',
    width: 128,
    height: 96,
    fps: 24,
    durationFrames: 24,
    background: '#111111',
    layers: [
      layer,
      {
        ...layer,
        id: 'counter',
        from: 3,
        durationFrames: 8,
        parent: 'shop',
        text: '19',
      },
    ],
  }
  await writeFile(join(folder, entry), JSON.stringify(model))
  await apply({
    kind: 'register',
    sourceId: 'demo',
    engine: 'remotion',
    fps: 24,
    entry,
    files: [entry],
    bindings: [],
    note: '保留嵌套时序',
  })
  const film = await current()
  const version = film.project.production!.sources[0]!.head
  const action = { kind: 'inspect', sourceId: 'demo', version }
  await writeFile(join(folder, entry), 'invalid live copy')
  expect(await apply(action)).toMatchObject({
    version,
    detail: {
      composition: 'Demo',
      total: 2,
      items: [
        { id: 'shop' },
        {
          id: 'counter',
          parent: 'shop',
          localStart: 3,
          startFrame: 4,
          endFrame: 12,
          text: '19',
        },
      ],
    },
  })
  expect(await apply({ ...action, offset: 1 })).toMatchObject({
    detail: { items: [{ id: 'counter' }], nextOffset: null },
  })
  await expect(
    apply({ ...action, version: 'f'.repeat(64) }),
  ).rejects.toMatchObject({ code: 'production_target_lost' })
  expect((await current()).project).toEqual(film.project)
  expect(await readdir(folder)).toEqual([entry])
})

it('continues a subject through a cut, retains its exception, detects cycles, and restores history', async () => {
  const { service, sessionId, current, apply, opened } = await setup()
  const scenes = ['a', 'b'].map((id, i) => ({
    id,
    name: id,
    mode: 'overlay' as const,
    story: '',
    startFrame: i * MOTION_FPS,
    durationFrames: MOTION_FPS,
    sourceInFrame: 0,
    version: 1,
    objects: [
      {
        id: 'card',
        name: 'card',
        html: '<div id="dot"></div>',
        draw: '',
        markers: [],
        bounds: { x: 0, y: 0, width: 20, height: 20 },
        parts: [
          {
            id: 'ball',
            name: 'ball',
            selector: '#dot',
            originX: 0,
            originY: 0,
            rotationDegrees: 0,
            durationFrames: MOTION_FPS * 2,
          },
        ],
      },
    ],
  }))
  await service.commitEditDraft({
    sessionId,
    expectedRevision: 0,
    draft: { ...opened.project, motionScenes: scenes },
  })
  const group = {
    id: 'lead',
    name: '同一主体',
    members: scenes.map((s) => ({
      id: s.id,
      sceneId: s.id,
      objectId: 'card',
      partId: 'ball',
    })),
    motion: { translation: { x: 100, y: 0 }, easing: 'quintic' },
    overrides: [],
  }
  await apply({ kind: 'group', group })
  await apply({
    kind: 'override',
    groupId: 'lead',
    memberId: 'b',
    motion: { rotationDegrees: 10 },
  })
  await apply({
    kind: 'animate',
    groupId: 'lead',
    motion: { rotationDegrees: 30 },
  })
  await apply({
    kind: 'events',
    events: [
      {
        id: 'start',
        at: 0,
        actions: scenes.map((s) => ({ kind: 'motion', memberId: s.id })),
      },
    ],
  })
  const ctx = await current()
  const [a, b] = ctx.project.motionScenes!
  const sample = (scene: typeof a, t: number) =>
    Object.values(createPartSampler(scene!.objects)!(t))[0]!
  expect(sample(a, MOTION_FPS).x).toBeCloseTo(50)
  expect(sample(b, 0).x).toBeCloseTo(50)
  expect(sample(b, 0).rotationDegrees).toBeCloseTo(5)
  expect(sample(a, MOTION_FPS).rotationDegrees).toBeCloseTo(15)
  await expect(
    apply({ kind: 'events', events: [{ id: 'c', after: 'c', actions: [] }] }),
  ).rejects.toThrow(/循环/)
  await expect(
    apply({ kind: 'sync', expectedRevision: 0 }),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  const undone = await service.undo({
    sessionId,
    expectedRevision: ctx.project.revision,
  })
  expect(undone.project.production?.events).toHaveLength(0)
  expect(sample(undone.project.motionScenes![1], 0).x).toBe(0)
  expect(
    (
      await service.redo({
        sessionId,
        expectedRevision: undone.project.revision,
      })
    ).project.production,
  ).toEqual(ctx.project.production)
})
it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'branches a real source, validates an audible isolated take, adopts and undoes without overwriting',
  async () => {
    const { root, service, sessionId, current, apply } = await setup()
    await mkdir(join(root, 'production'))
    const entry = 'shot.swift'
    await writeFile(join(root, 'production', entry), 'let orbit = 166')
    const register = {
      kind: 'register',
      engine: 'swift-metal',
      fps: 48,
      sourceId: 's',
      entry,
      files: [entry],
      note: '初稿',
      bindings: [
        { id: 'orbit', path: entry, kind: 'parameter', needle: '166' },
      ],
    }
    await symlink(
      join(root, 'production', entry),
      join(root, 'production', 'link'),
    )
    await expect(
      apply({ ...register, entry: 'link', files: ['link'], bindings: [] }),
    ).rejects.toThrow(/链接/)
    await apply({ ...register, preview: true })
    expect((await current()).project.production).toBeUndefined()
    await apply(register)
    const read = async () => (await current()).project.production!
    const from = (await read()).sources[0]!.head
    const change = {
      kind: 'variant',
      sourceId: 's',
      from,
      note: '让开中间',
      changes: [{ id: 'orbit', before: '166', after: '210' }],
    }
    const saved = blob(
      root,
      (await read()).sources[0]!.versions[0]!.files[0]!.sha256,
    )
    await rm(saved)
    await apply({
      kind: 'checkout',
      sourceId: 's',
      version: from,
      preview: true,
    })
    await expect(readFile(saved)).rejects.toMatchObject({ code: 'ENOENT' })
    await writeFile(saved, 'different')
    await expect(apply(change)).rejects.toThrow(/相同内容/)
    expect(await readFile(saved, 'utf8')).toBe('different')
    await rm(saved)
    await apply(change)
    expect(await readFile(saved, 'utf8')).toBe('let orbit = 166')
    const source = (await read()).sources[0]!
    const version = source.versions[1]!.id
    expect(source.head).toBe(from)
    const work = await apply({ kind: 'checkout', sourceId: 's', version })
    if (!('directory' in work) || !work.directory)
      throw Error('missing checkout')
    const dir = join(root, work.directory)
    expect(await readFile(join(dir, entry), 'utf8')).toBe('let orbit = 210')
    expect(await readFile(join(root, 'production', entry), 'utf8')).toBe(
      'let orbit = 166',
    )
    const out = join(dir, 'take.mp4')
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=s=320x180:r=48:d=1',
      '-f',
      'lavfi',
      '-i',
      'sine=d=1',
      '-c:v',
      'libx264',
      '-c:a',
      'aac',
      out,
    ])
    const pilot = {
      kind: 'pilot',
      id: 'p',
      sourceId: 's',
      version,
      base: work.base,
      concept: '先让位再相交',
      start: 0,
      end: 1,
      output: work.directory + '/take.mp4',
    }
    await expect(apply({ ...pilot, end: 2 })).rejects.toMatchObject({
      code: 'production_clock_mismatch',
    })
    await apply(pilot)
    expect((await current()).project.clips).toHaveLength(0)
    expect((await read()).pilots[0]?.hasAudio).toBe(true)
    const adoption = {
      kind: 'adopt',
      pilotId: 'p',
      reason: '让位后两张卡都可辨认',
    }
    const beforeAssets = (await current()).project.assets
    await apply(adoption)
    expect((await current()).project.clips).toHaveLength(1)
    expect((await read()).sources[0]!.head).toBe(version)
    await expect(apply(adoption)).rejects.toMatchObject({
      code: 'revision_conflict',
    })
    const undone = await service.undo({
      sessionId,
      expectedRevision: (await current()).project.revision,
    })
    expect(undone.project.clips).toHaveLength(0)
    expect(undone.project.assets).toEqual(beforeAssets)
    expect(await readProduction(await current())).toMatchObject({
      pilots: [{ id: 'p', stale: false }],
    })
    expect(undone.project.production?.sources[0]?.head).toBe(from)
    expect(await readProduction(undone, 's', version)).toMatchObject({
      version,
    })
    const redone = await service.redo({
      sessionId,
      expectedRevision: undone.project.revision,
    })
    expect(redone.project.clips).toHaveLength(1)
    expect(redone.project.assets.map((a) => a.id)).toContain(
      redone.project.clips[0]!.assetId,
    )
    expect(
      (await service.open({ projectPath: root })).project.production,
    ).toEqual(redone.project.production)
  },
  30000,
)

it('collects 5400 native parts, updates the group but preserves an exception and restores its original values', async () => {
  const { opened, service, sessionId, apply, current } = await setup()
  const count = 5400
  const scene = {
    id: 'spiral',
    name: '星系',
    mode: 'overlay' as const,
    story: '',
    startFrame: 0,
    durationFrames: 90,
    sourceInFrame: 0,
    version: 1,
    objects: Array.from({ length: 54 }, (_, o) => {
      const parts = Array.from({ length: 100 }, (_, i) => ({
        id: 'cell' + i,
        name: '画格' + i,
        selector: '#c' + i,
        originX: 0,
        originY: 0,
        rotationDegrees: 0,
        durationFrames: 30,
        translation: { x: 13, y: 0 },
      }))
      return {
        id: 'tile' + o,
        name: '画格组',
        html: parts
          .map((p) => '<div id="' + p.selector.slice(1) + '"></div>')
          .join(''),
        draw: '',
        markers: [],
        bounds: { x: 0, y: 0, width: 20, height: 20 },
        parts,
      }
    }),
  }
  await service.commitEditDraft({
    sessionId,
    expectedRevision: 0,
    draft: { ...opened.project, motionScenes: [scene] },
  })
  await apply({
    kind: 'collect',
    sceneId: 'spiral',
    name: '外圈',
    groupId: 'cells',
    motion: { rotationDegrees: 360 },
  })
  const after = await current()
  const group = after.project.production!.groups[0]!
  expect(group.members.length).toBe(count)
  const memberId = group.members[0]!.id
  const lock = { kind: 'override', groupId: 'cells', memberId }
  await apply({
    ...lock,
    motion: { rotationDegrees: 0, translation: { x: 0, y: 0 } },
  })
  await apply({
    kind: 'animate',
    groupId: 'cells',
    motion: { rotationDegrees: 166 },
  })
  const parts = (await current()).project.motionScenes![0]!.objects.flatMap(
    (o) => o.parts!,
  )
  expect(parts.filter((p) => p.rotationDegrees === 166)).toHaveLength(count - 1)
  expect(parts[0]).toMatchObject({
    rotationDegrees: 0,
    translation: { x: 0, y: 0 },
  })
  await apply({ ...lock, motion: null })
  expect(
    (await current()).project.motionScenes![0]!.objects[0]!.parts![0],
  ).toMatchObject({ rotationDegrees: 166, translation: { x: 13, y: 0 } })
}, 30000)

it('retimes an open source sound cue from the same event clock without editing the parent', async () => {
  const { root, apply, current } = await setup()
  await mkdir(join(root, 'production'))
  await writeFile(join(root, 'production', 'score.json'), '{"impact":0}')
  await apply({
    kind: 'register',
    engine: 'web',
    fps: 48,
    sourceId: 'score',
    entry: 'score.json',
    files: ['score.json'],
    bindings: [
      { id: 'impact', path: 'score.json', kind: 'sound', needle: '"impact":0' },
    ],
    note: 'original',
  })
  const parent = (await current()).project.production!.sources[0]!.head
  await apply({
    kind: 'events',
    events: [
      { id: 'move', at: 7, actions: [] },
      { id: 'land', after: 'move', offset: 0.75, actions: [] },
    ],
  })
  const action = {
    kind: 'cueVariant',
    sourceId: 'score',
    from: parent,
    note: 'sound follows contact',
    cues: [
      {
        id: 'impact',
        eventId: 'land',
        before: '"impact":0',
        template: '"impact":{time}',
        unit: 'frames',
        origin: 6,
      },
    ],
  }
  await apply(action)
  const source = (await current()).project.production!.sources[0]!
  expect(source.versions[1]!.bindings[0]!.needle).toBe('"impact":84')
  expect(source.versions[0]!.bindings[0]!.needle).toBe('"impact":0')
  expect(source.head).toBe(parent)
})
