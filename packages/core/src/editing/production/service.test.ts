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

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'previews and commits a variable length replacement once, ripples in both directions, and preserves a fixed music cue',
  async () => {
    const { root, service, sessionId, apply, current } = await setup()
    const { resolvePictureBoundaries, setPictureTransition } =
      await import('../picture-boundaries')
    const { pictureKey } = await import('./takes')
    await mkdir(join(root, 'production'))
    await writeFile(join(root, 'production', 'graph.js'), '// data comparison')
    await apply({
      kind: 'register',
      sourceId: 'evaluation',
      entry: 'graph.js',
      engine: 'custom',
      files: ['graph.js'],
      fps: 30,
      bindings: [],
      note: 'Adjustable score and frontier',
    })
    const version = (await current()).project.production!.sources[0]!.head
    const make = async (id: string, duration: number) => {
      const work = await apply({
        kind: 'checkout',
        sourceId: 'evaluation',
        version,
      })
      if (!('directory' in work) || !work.directory)
        throw Error('missing checkout')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=blue:s=160x90:r=30:d=' + duration,
        '-an',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        join(root, work.directory, id + '.mp4'),
      ])
      await apply({
        kind: 'pilot',
        id,
        sourceId: 'evaluation',
        version,
        base: work.base,
        output: work.directory + '/' + id + '.mp4',
        concept: 'A new price comparison',
        start: 0,
        end: duration,
      })
    }
    await make('long', 9.2)
    await apply({ kind: 'adopt', pilotId: 'long', reason: 'Price tie' })
    const still = join(root, 'pad.png')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=black:s=160x90',
      '-frames:v',
      '1',
      still,
    ])
    const music = join(root, 'music.wav')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=300:duration=0.35',
      music,
    ])
    await service.importAssets({
      sessionId,
      expectedRevision: (await current()).project.revision,
      sourcePaths: [still, music],
    })
    const draft = (await current()).project
    const first = draft.clips[0]!
    const tail = draft.assets.find((a) => a.kind === 'image')!
    draft.clips.push(
      {
        ...first,
        id: 'hold',
        assetId: tail.id,
        timelineStart: 9.2,
        sourceOut: 1,
      },
      { ...first, id: 'after', timelineStart: 10.2, sourceOut: 0.4 },
    )
    const audio = draft.assets.find((a) => a.kind === 'audio')!
    draft.tracks.push({
      kind: 'audio',
      id: 'music',
      index: draft.tracks.length,
      name: 'Music',
    })
    draft.clips.push({
      ...first,
      id: 'downbeat',
      assetId: audio.id,
      trackId: 'music',
      timelineStart: 10.2,
      sourceOut: 0.35,
      audioUsage: { role: 'music' },
    })
    draft.motionScenes = [
      {
        id: 'outro',
        name: 'tag',
        startFrame: 306,
        sourceInFrame: 0,
        durationFrames: 9,
        version: 1,
        mode: 'overlay',
        objects: [
          {
            id: 'tag',
            name: 'tag',
            html: '<div></div>',
            draw: '',
            markers: [],
            bounds: { x: 0, y: 0, width: 20, height: 20 },
          },
        ],
        story: 'end',
      },
    ]
    const captions = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        id: 'c' + count + '-' + i,
        text: 'value ' + i,
        start: i + 0.1,
        end: i + 0.8,
        highlight: {
          color: '#ffbb11',
          words: [{ from: 0, to: 2, start: 0, end: 0.2 }],
        },
      }))
    draft.subtitles = [
      ...captions(7),
      { id: 'out', text: 'unrelated', start: 10.2, end: 10.45 },
    ]
    draft.annotations = [
      {
        id: 'outline',
        start: 10.25,
        end: 10.45,
        x: 0,
        y: 0,
        width: 0.5,
        height: 0.5,
        kind: 'box',
        color: '#FFFFFF',
      },
    ]
    const stillState = {
      zoom: 1,
      focusX: 0.5,
      focusY: 0.5,
      tiltX: 0,
      tiltY: 0,
      rotation: 0,
    }
    draft.cameraClips = [
      {
        id: 'focus',
        target: { kind: 'clip', clipId: first.id },
        start: 0,
        end: 9.2,
        enter: 0.5,
        exit: 0.5,
        from: stillState,
        to: { ...stillState, zoom: 1.4 },
        easing: 'ease-in-out',
      },
    ]
    const cut = resolvePictureBoundaries(draft)[0]!
    setPictureTransition(draft, {
      type: 'setPictureTransition',
      boundaryId: cut.id,
      cutFrame: cut.frame,
      kind: 'dissolve',
      durationFrames: 6,
    })
    await service.commitEditDraft({
      sessionId,
      expectedRevision: draft.revision,
      draft,
    })
    await make('short', 6.8)
    const before = (await current()).project
    const plan = {
      mode: 'ripple',
      captions: { replaceIds: captions(7).map((c) => c.id), cues: captions(5) },
    }
    const change = {
      kind: 'adopt',
      pilotId: 'short',
      replaceClipId: first.id,
      reason: 'Updated data',
      retime: plan,
    }
    await expect(
      apply({
        ...change,
        retime: { ...plan, protectedIds: ['after', 'downbeat'] },
      }),
    ).rejects.toMatchObject({ code: 'retime_conflict' })
    await expect(
      apply({ ...change, retime: { ...plan, mode: 'fixed' } }),
    ).rejects.toMatchObject({ code: 'retime_conflict' })
    await expect(
      apply({
        ...change,
        retime: {
          ...plan,
          mode: 'fixed',
          elasticHoldId: 'hold',
          protectedIds: ['after', 'downbeat'],
        },
        preview: true,
      }),
    ).resolves.toMatchObject({
      detail: { timing: { delta: -2.4, downstreamShift: 0 } },
    })
    await expect(apply({ ...change, preview: true })).resolves.toMatchObject({
      detail: {
        timing: {
          delta: -2.4,
          downstreamShift: -2.4,
          captionIds: captions(5).map((c) => c.id),
        },
      },
    })
    expect((await current()).project).toEqual(before)
    await apply(change)
    const after = (await current()).project
    expect(after.revision).toBe(before.revision + 1)
    expect(after.clips.map((c) => c.timelineStart)).toEqual([0, 6.8, 7.8, 7.8])
    expect(after.subtitles.slice(0, 5)).toEqual(captions(5))
    expect(after.subtitles.at(-1)?.start).toBe(7.8)
    expect(after.motionScenes?.[0]).toMatchObject({
      startFrame: 234,
      version: 2,
    })
    expect(after.annotations?.[0]?.start).toBe(7.85)
    expect(after.cameraClips?.[0]?.end).toBe(6.8)
    expect(after.pictureTransitions?.[0]?.cutFrame).toBe(204)
    await expect(
      runProduction(service, await current(), {
        ...change,
        expectedRevision: before.revision,
      }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    await service.undo({ sessionId, expectedRevision: after.revision })
    const undone = (await current()).project
    expect(undone.production).toEqual(before.production)
    expect(pictureKey(undone)).toEqual(pictureKey(before))
    await service.redo({ sessionId, expectedRevision: undone.revision })
    expect(pictureKey((await current()).project)).toEqual(pictureKey(after))
    await make('expanded', 9.2)
    await apply({
      ...change,
      pilotId: 'expanded',
      retime: {
        mode: 'ripple',
        captions: {
          replaceIds: captions(5).map((c) => c.id),
          cues: captions(7),
        },
      },
    })
    const expanded = (await current()).project
    expect(expanded.clips.map((c) => c.timelineStart)).toEqual([
      0, 9.2, 10.2, 10.2,
    ])
    expect(expanded.subtitles).toEqual(before.subtitles)
    expect(expanded.pictureTransitions).toEqual(before.pictureTransitions)
    expect(expanded.annotations).toEqual(before.annotations)
    expect(expanded.motionScenes?.[0]?.startFrame).toBe(306)
  },
  30000,
)
