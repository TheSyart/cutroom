import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import * as atomic from '../store/atomic-json'
import {
  VideoProjectService,
  type VideoProjectServiceOptions,
} from './project-store'
import type { VideoProjectSession } from './types'
import type { MotionObject } from './motion'
import { motionFrameAt } from './motion-time'
import { evaluateGradedTextAudit } from './motion-authoring'
import { EditRunService } from './edit-run'

const folders: string[] = []
afterEach(async () => {
  await Promise.all(
    folders.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  )
})
const object: MotionObject = {
  id: 'line',
  name: '请求路径',
  html: '<svg><path/></svg>',
  draw: 'root.style.opacity=String(t);',
  bounds: { x: 0, y: 0, width: 48, height: 24 },
  markers: [{ frame: 12, label: '到达' }],
}
async function fixture(
  inspectMotionScene?: VideoProjectServiceOptions['inspectMotionScene'],
) {
  const root = await mkdtemp(join(tmpdir(), 've-motion-work-'))
  folders.push(root)
  const sessions = new Map<string, VideoProjectSession>()
  const validate = vi.fn<
    NonNullable<VideoProjectServiceOptions['validateMotionFrame']>
  >(async () => {})
  const emit = vi.fn()
  const commit = vi.fn()
  const options: VideoProjectServiceOptions = {
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (project_path, title) => {
      const session = { id: 'test-session', mode: 'build', project_path, title }
      sessions.set(session.id, session)
      return session
    },
    editRuns: async () => runs,
    onMotionWork: emit,
    onMotionCommit: commit,
    validateMotionFrame: validate,
    inspectMotionScene,
  }
  const service = new VideoProjectService(options)
  const scope = 'test-route'
  const runs = new EditRunService({
    projects: service,
    stateRoot: join(root, 'state'),
    recipient: () => ({ scope, label: 'test model' }),
    ready: async () => ({ ffmpegPath: '/ffmpeg' }),
    review: async () => {
      throw new Error('unused')
    },
    turn: async () => ({ kind: 'completed', turnId: 'test', content: '' }),
    emit: () => {},
  })
  const { sessionId, project } = await service.open({
    projectPath: root,
    initialize: true,
  })
  const input = {
    sceneId: 'scene',
    name: '请求与响应',
    story: '请求发出时一条路径出现。',
    mode: 'overlay' as const,
    startFrame: 30,
    sourceInFrame: 3,
    durationFrames: 30,
    expectedVersion: 0,
    expectedRevision: project.revision,
  }
  const ctx = {
    sessionId,
    scope,
    turn: 1,
    signal: new AbortController().signal,
  }
  return {
    root,
    sessionId,
    options,
    service,
    validate,
    project,
    input,
    ctx,
    runs,
    emit,
    commit,
  }
}

it.each([
  [true, 33],
  [false, 32],
] as const)(
  'authors the exclusive end of the final stage only when requested (extend=%s)',
  async (extendToProjectEnd, endFrame) => {
    const { service, root, sessionId, project, input, ctx, validate } =
      await fixture()
    const path = join(root, 'timeline.json')
    const source = {
      ...project,
      assets: [
        {
          id: 'video',
          kind: 'video',
          path: 'assets/v.mov',
          displayName: 'source',
          duration: 8,
          width: 1920,
          height: 1080,
        },
      ],
      clips: [
        {
          id: 'take',
          assetId: 'video',
          trackId: 'main',
          timelineStart: 0,
          sourceIn: 3,
          sourceOut: 5.18,
          speed: 2,
          muted: false,
          volume: 1,
          transform: { x: 0, y: 0, scale: 1 },
        },
      ],
    }
    await writeFile(path, JSON.stringify(source))
    await service.setMotionEnabled({ sessionId, enabled: true })
    const started = await service.motion.begin(ctx, {
      ...input,
      mode: 'stage',
      startFrame: 10,
      durationFrames: 22,
      extendToProjectEnd,
    })
    const added = await service.motion.object(ctx, {
      workId: started.workId,
      expectedSeq: started.seq,
      object,
    })
    await service.motion.finish(ctx, {
      workId: added.workId,
      expectedSeq: added.seq,
    })
    const scene = (await service.inspect(sessionId)).project.motionScenes![0]!
    expect(scene.startFrame + scene.durationFrames).toBe(endFrame)
    expect(motionFrameAt(scene, 9 / 30)).toBeNull()
    expect(motionFrameAt(scene, 32 / 30)).toBe(extendToProjectEnd ? 25 : null)
    expect(validate.mock.calls.at(-1)?.[1]).toBe(endFrame - 10 - 1 + 3)
  },
)

it('publishes validated named objects at project frames, commits once and preserves project permission across undo and reopen', async () => {
  const {
    root,
    service,
    options,
    ctx,
    input,
    project,
    emit,
    validate,
    commit,
  } = await fixture()
  const { sessionId } = ctx
  const timelinePath = join(root, 'timeline.json')
  const before = await readFile(timelinePath, 'utf8')
  await expect(service.motion.begin(ctx, input)).rejects.toMatchObject({
    code: 'motion_disabled',
  })
  await service.setMotionEnabled({ sessionId, enabled: true })
  const started = await service.motion.begin(ctx, input)
  expect(emit.mock.lastCall?.[1]).toMatchObject({
    scene: null,
    sceneId: input.sceneId,
    status: 'preparing',
    seq: started.seq,
    frame: 30,
    endFrame: 60,
  })
  await expect(
    service.mutate({
      sessionId,
      expectedRevision: project.revision,
      command: { type: 'deleteMotionScene', sceneId: input.sceneId },
    }),
  ).rejects.toMatchObject({ code: 'motion_work_active' })
  let validatedPoster: number | undefined
  validate.mockImplementationOnce(async (scene) => {
    validatedPoster = scene.posterFrame
  })
  const a = await service.motion.object(ctx, {
    workId: started.workId,
    expectedSeq: started.seq,
    object,
    endFrame: 46,
  })
  expect(a.frame).toBe(39)
  expect(emit.mock.lastCall?.[1]).toMatchObject({
    endFrame: 46,
    scene: { posterFrame: 12 },
  })
  expect(validate.mock.calls[0]?.[1]).toBe(12)
  expect(validatedPoster).toBe(12)
  expect(validate.mock.calls[0]?.[3]).toMatchObject({
    validatedWorkId: started.workId,
  })
  await expect(
    service.motion.finish(ctx, { workId: a.workId, expectedSeq: started.seq }),
  ).rejects.toMatchObject({ code: 'motion_work_stale' })
  const b = await service.motion.object(ctx, {
    workId: a.workId,
    expectedSeq: a.seq,
    object: { ...object, id: 'result', name: '结果' },
    frame: 53,
  })
  expect(await readFile(timelinePath, 'utf8')).toBe(before)
  const finished = await service.motion.finish(ctx, {
    workId: b.workId,
    expectedSeq: b.seq,
  })
  expect(finished.revision).toBe(project.revision + 1)
  expect(commit).toHaveBeenCalledTimes(1)
  expect(validate.mock.calls.slice(-3).map((c) => c[1])).toEqual([3, 17, 32])
  expect(emit.mock.calls.map((c) => [c[1].seq, c[1].status])).toEqual([
    [1, 'preparing'],
    [2, 'drawing'],
    [3, 'drawing'],
    [4, 'committed'],
  ])
  const current = await service.inspect(sessionId)
  const scene = current.project.motionScenes![0]!
  expect(scene.posterFrame).toBe(12)
  expect(scene.objects.map((o) => o.id)).toEqual(['line', 'result'])
  await expect(
    service.mutate({
      sessionId,
      expectedRevision: current.project.revision,
      command: { type: 'upsertMotionScene', scene },
    }),
  ).rejects.toMatchObject({ code: 'motion_authoring_required' })
  expect(
    (
      await service.undo({
        sessionId,
        expectedRevision: current.project.revision,
      })
    ).project.motionScenes ?? [],
  ).toEqual([])
  const reopened = new VideoProjectService(options)
  await reopened.open({ sessionId })
  expect(await reopened.motionSettings({ sessionId })).toEqual({
    enabled: true,
  })
  expect(await reopened.motionWork({ sessionId })).toBeNull()
})

it('cancels rendering in flight on disable and suppresses late publication', async () => {
  const { ctx, service, validate, input, project, emit } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const work = await service.motion.begin(ctx, input)
  let unblock!: () => void
  const fence = new Promise<void>((resolve) => {
    unblock = resolve
  })
  validate.mockImplementationOnce(() => fence)
  const inflight = service.motion.object(ctx, {
    workId: work.workId,
    expectedSeq: work.seq,
    object,
  })
  await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1))
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: false })
  unblock()
  await expect(inflight).rejects.toThrow()
  expect(emit.mock.calls.map((c) => c[1].status)).toEqual([
    'preparing',
    'cancelled',
  ])
  expect((await service.inspect(ctx.sessionId)).project).toEqual(project)
})

it('returns terminal cancellation receipts without affecting a later work or another session', async () => {
  const { ctx, service, input, project, emit } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  let started = await service.motion.begin(ctx, input)
  const step = () => ({ workId: started.workId, expectedSeq: started.seq })
  await expect(
    service.motion.object(
      { ...ctx, scope: 'other-model' },
      { ...step(), object },
    ),
  ).rejects.toMatchObject({ code: 'motion_work_stale' })
  expect(service.motion.latest(ctx.sessionId)?.status).toBe('cancelled')
  started = await service.motion.begin(ctx, input)
  const cancelledStep = step()
  const cancelled = await service.motion.cancel(ctx, cancelledStep)
  expect(cancelled.status).toBe('cancelled')
  await expect(service.motion.cancel(ctx, cancelledStep)).resolves.toEqual(
    cancelled,
  )
  started = await service.motion.begin(ctx, input)
  await service.mutate({
    sessionId: ctx.sessionId,
    expectedRevision: project.revision,
    command: { type: 'updateCanvas', background: '#204060' },
  })
  await expect(
    service.motion.object(ctx, { ...step(), object }),
  ).rejects.toMatchObject({ code: 'motion_target_changed' })
  expect(service.motion.latest(ctx.sessionId)?.message).toContain(
    'lastMutation.source=user-ui',
  )
  const failed = await service.motion.cancel(ctx, step())
  expect(failed.status).toBe('failed')
  expect(
    (await service.inspect(ctx.sessionId)).project.motionScenes,
  ).toBeUndefined()

  started = await service.motion.begin(ctx, {
    ...input,
    expectedRevision: project.revision + 1,
  })
  const events = emit.mock.calls.length
  await expect(service.motion.cancel(ctx, cancelledStep)).resolves.toEqual(
    cancelled,
  )
  await expect(
    service.motion.cancel({ ...ctx, sessionId: 'another' }, cancelledStep),
  ).rejects.toMatchObject({ code: 'motion_work_stale' })
  expect(emit.mock.calls).toHaveLength(events)
  const drawn = await service.motion.object(ctx, { ...step(), object })
  const finishStep = { workId: drawn.workId, expectedSeq: drawn.seq }
  const finished = await service.motion.finish(ctx, finishStep)
  await expect(service.motion.cancel(ctx, finishStep)).resolves.toMatchObject({
    status: 'committed',
    seq: finished.seq,
    workId: finished.workId,
  })
  service.motion.forget(ctx.sessionId)
  await expect(service.motion.cancel(ctx, cancelledStep)).rejects.toMatchObject(
    { code: 'motion_work_stale' },
  )
})

it('keeps the previous drawing and sequence through rejected replacements, then commits a retry', async () => {
  const { ctx, service, validate, input, project, emit } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const start = await service.motion.begin(ctx, input)
  const drawn = await service.motion.object(ctx, {
    workId: start.workId,
    expectedSeq: start.seq,
    object,
  })
  const step = { workId: drawn.workId, expectedSeq: drawn.seq }
  const previous = service.motion.latest(ctx.sessionId)
  await expect(
    service.motion.object(ctx, { ...step, frame: 45, endFrame: 44, object }),
  ).rejects.toMatchObject({
    code: 'motion_frame_invalid',
    message: expect.stringContaining('video_motion_object'),
  })
  validate.mockRejectedValueOnce(new Error('draw: unknown node'))
  await expect(
    service.motion.object(ctx, {
      ...step,
      object: { ...object, name: 'broken replacement' },
    }),
  ).rejects.toMatchObject({
    message: expect.stringContaining('draw: unknown node'),
    code: 'motion_object_invalid',
  })
  expect(service.motion.latest(ctx.sessionId)).toBe(previous)
  expect(emit.mock.calls).toHaveLength(2)
  expect((await service.inspect(ctx.sessionId)).project).toEqual(project)
  const retry = await service.motion.object(ctx, {
    ...step,
    object: { ...object, id: 'second' },
  })
  expect(retry.seq).toBe(drawn.seq + 1)
  await service.motion.finish(ctx, {
    workId: retry.workId,
    expectedSeq: retry.seq,
  })
  expect(
    (
      await service.inspect(ctx.sessionId)
    ).project.motionScenes?.[0]?.objects.map((o) => [o.id, o.name]),
  ).toEqual([
    ['line', object.name],
    ['second', object.name],
  ])
})

it('supports batch objects upsert in one video_motion_object call and rolls back cleanly on failure', async () => {
  const { ctx, service, validate, input } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const start = await service.motion.begin(ctx, input)
  const batch = await service.motion.object(ctx, {
    workId: start.workId,
    expectedSeq: start.seq,
    objects: [
      { ...object, id: 'bg', layer: 'backdrop' },
      {
        id: 'card-1',
        name: '渐进卡片',
        html: '<div>Card</div>',
        draw: '',
        bounds: { x: 100, y: 120, width: 400, height: 220 },
        enter: { kind: 'fade-up', at: 0.4, duration: 0.35 },
        markers: [{ frame: 12, label: 'card' }],
      },
    ],
  })
  expect(batch.seq).toBe(start.seq + 1)
  validate.mockRejectedValueOnce(new Error('batch failed'))
  await expect(
    service.motion.object(ctx, {
      workId: batch.workId,
      expectedSeq: batch.seq,
      objects: [{ ...object, id: 'bad' }],
    }),
  ).rejects.toMatchObject({ code: 'motion_object_invalid' })
  await service.motion.finish(ctx, {
    workId: batch.workId,
    expectedSeq: batch.seq,
  })
  const saved = (await service.inspect(ctx.sessionId)).project.motionScenes?.[0]
  expect(saved?.objects.map((o) => o.id)).toEqual(['bg', 'card-1'])
})

it('requires approval, checks the actual draft run and generation and stages one complete scene without touching live history', async () => {
  const { ctx, service, input, runs, root } = await fixture()
  const sourcePath = join(root, 'screen.png')
  await writeFile(sourcePath, 'fixture image')
  const { project } = await service.importAssets({
    sessionId: ctx.sessionId,
    sourcePaths: [sourcePath],
  })
  input.expectedRevision = project.revision
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const { runId } = await runs.create(ctx.sessionId, '解释请求路径')
  await expect(service.motion.begin(ctx, input)).rejects.toMatchObject({
    code: 'treatment_not_approved',
  })
  await runs.propose(ctx.sessionId, ctx.scope, {
    summary: '图示请求的方向',
    picture: '动效叠加',
    mustKeep: [],
    pacing: '跟随口播',
  })
  await runs.decide(ctx.sessionId, runId, 'allowed-once')
  await expect(service.motion.begin(ctx, input)).rejects.toMatchObject({
    code: 'motion_target_changed',
  })
  const start = await service.motion.begin(ctx, {
    ...input,
    expectedRevision: undefined,
    runId,
    expectedGeneration: 0,
  })
  const step = await service.motion.object(ctx, {
    workId: start.workId,
    expectedSeq: start.seq,
    object,
  })
  expect(service.motion.latest(ctx.sessionId)).toMatchObject({
    runId,
    generation: 0,
    target: 'draft',
  })
  expect(
    (await runs.draftSnapshot(ctx.sessionId))?.project.motionScenes,
  ).toBeUndefined()
  const done = await service.motion.finish(ctx, {
    workId: step.workId,
    expectedSeq: step.seq,
  })
  expect(done.generation).toBe(1)
  expect(
    (await service.inspect(ctx.sessionId)).project.lastMutation,
  ).toMatchObject({
    source: 'agent-motion',
    summary: expect.stringContaining('scene'),
  })
  const draft = await runs.draftSnapshot(ctx.sessionId, runId)
  expect(draft).toMatchObject({
    generation: 1,
    change: { motionSceneIds: ['scene'], time: 1 },
    project: { motionScenes: [{ id: 'scene' }] },
  })
  await expect(
    runs.stage(
      ctx.sessionId,
      ctx.scope,
      'fine_cut',
      [{ type: 'upsertMotionScene', scene: draft!.project.motionScenes![0]! }],
      undefined,
      1,
    ),
  ).rejects.toMatchObject({ code: 'motion_authoring_required' })
  expect(
    (await service.inspect(ctx.sessionId)).project.motionScenes?.map(
      (scene) => scene.id,
    ),
  ).toEqual(['scene'])
})

it('rejects a staged live scene when a precision run takes over and rejects a draft scene after its run stops', async () => {
  const { service, ctx, runs, root, input } = await fixture()
  const { sessionId, scope } = ctx
  const source = join(root, 'image.png')
  await writeFile(source, 'fixture')
  const { project } = await service.importAssets({
    sessionId,
    sourcePaths: [source],
  })
  await service.setMotionEnabled({ sessionId, enabled: true })
  const live = await service.motion.begin(ctx, {
    ...input,
    expectedRevision: project.revision,
  })
  const drawing = await service.motion.object(ctx, {
    workId: live.workId,
    expectedSeq: live.seq,
    object,
  })
  const { runId } = await runs.create(sessionId, '重新剪辑')
  await runs.propose(sessionId, scope, {
    summary: '展示演示',
    mustKeep: [],
    pacing: '自然',
    picture: '叠加',
  })
  await runs.decide(sessionId, runId, 'allowed-once')
  await expect(
    service.motion.finish(ctx, {
      workId: live.workId,
      expectedSeq: drawing.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_target_changed' })
  const draft = await service.motion.begin(ctx, {
    ...input,
    expectedRevision: undefined,
    runId,
    expectedGeneration: 0,
  })
  const drawn = await service.motion.object(ctx, {
    workId: draft.workId,
    expectedSeq: draft.seq,
    object,
  })
  await runs.action(sessionId, 'cancel', runId)
  await expect(
    service.motion.finish(ctx, {
      workId: draft.workId,
      expectedSeq: drawn.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_target_changed' })
  expect((await service.inspect(sessionId)).project).toEqual(project)
})

it('fences a pending begin on workspace switch, including rapid reopen and subsequent calls in the same turn', async () => {
  const { ctx, service, input } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  let release!: () => void
  const fence = new Promise<void>((resolve) => {
    release = resolve
  })
  const target = service.motionTarget.bind(service)
  const spy = vi
    .spyOn(service, 'motionTarget')
    .mockImplementationOnce(async (caller) => {
      await fence
      return target(caller)
    })
  const begin = service.motion.begin(ctx, input)
  await vi.waitFor(() => expect(spy).toHaveBeenCalledOnce())
  const leaving = service.leaveMotionWorkspace({ sessionId: ctx.sessionId })
  await service.open({ sessionId: ctx.sessionId })
  const rejected = expect(begin).rejects.toMatchObject({
    code: 'motion_workspace_left',
  })
  release()
  await Promise.all([leaving, rejected])
  await expect(service.motion.begin(ctx, input)).rejects.toMatchObject({
    code: 'motion_workspace_left',
  })
  expect(service.motion.latest(ctx.sessionId)).toBeNull()
  expect(
    (await service.motion.begin({ ...ctx, turn: ctx.turn + 1 }, input)).status,
  ).toBe('preparing')
})

it.each([
  ['live', 'before'],
  ['live', 'after'],
  ['draft', 'before'],
  ['draft', 'after'],
] as const)(
  'reports a single durable outcome for %s cancellation %s atomic replacement',
  async (target, when) => {
    const { service, ctx, runs, root, input, emit } = await fixture()
    const { sessionId, scope } = ctx
    await service.setMotionEnabled({ sessionId, enabled: true })
    let runId: string | undefined
    if (target === 'draft') {
      const source = join(root, 'screen.png')
      await writeFile(source, 'fixture image')
      await service.importAssets({ sessionId, sourcePaths: [source] })
      runId = (await runs.create(sessionId, '绘制解释图')).runId
      await runs.propose(sessionId, scope, {
        summary: '解释请求',
        picture: '保留原片',
        mustKeep: [],
        pacing: '跟随口播',
      })
      await runs.decide(sessionId, runId, 'allowed-once')
    }
    const original = (await service.inspect(sessionId)).project
    const start = await service.motion.begin(ctx, {
      ...input,
      runId,
      expectedRevision: runId ? undefined : original.revision,
      expectedGeneration: runId ? 0 : undefined,
    })
    const step = await service.motion.object(ctx, {
      workId: start.workId,
      expectedSeq: start.seq,
      object,
    })
    const write = atomic.writeJsonAtomic
    let cancellation: ReturnType<typeof service.motion.cancel> | undefined
    const stop = () => {
      cancellation = service.motion.cancel(ctx, {
        workId: step.workId,
        expectedSeq: step.seq,
      })
    }
    const spy = vi
      .spyOn(atomic, 'writeJsonAtomic')
      .mockImplementation(async (path, data, opts) => {
        if (!path.endsWith(runId ? '/run.json' : '/timeline.json'))
          return write(path, data, opts)
        if (when === 'before')
          return atomic.writeTextAtomic(path, JSON.stringify(data), {
            ...opts,
            beforeCommit: async () => stop(),
          })
        await write(path, data, opts)
        stop()
      })
    try {
      const finish = service.motion.finish(ctx, {
        workId: step.workId,
        expectedSeq: step.seq,
      })
      if (when === 'before') await expect(finish).rejects.toThrow()
      else await expect(finish).resolves.toMatchObject({ status: 'committed' })
    } finally {
      spy.mockRestore()
    }
    await expect(cancellation).resolves.toMatchObject({
      status: when === 'before' ? 'cancelled' : 'committed',
    })
    expect(emit.mock.calls.map((call) => call[1].status)).toEqual([
      'preparing',
      'drawing',
      when === 'before' ? 'cancelled' : 'committed',
    ])
    const live = (await service.inspect(sessionId)).project
    if (runId) {
      expect(live.revision).toBe(
        original.revision + (when === 'before' ? 0 : 1),
      )
      expect(live.motionScenes?.length ?? 0).toBe(when === 'before' ? 0 : 1)
      const draft = await runs.draftSnapshot(sessionId, runId)
      expect(draft?.generation).toBe(when === 'before' ? 0 : 1)
      expect(draft?.project.motionScenes?.length ?? 0).toBe(
        when === 'before' ? 0 : 1,
      )
    } else {
      expect(live.revision).toBe(
        original.revision + (when === 'before' ? 0 : 1),
      )
      expect(live.motionScenes?.length ?? 0).toBe(when === 'before' ? 0 : 1)
    }
  },
)

it('unlocks motion via user consent without manual toggle, rejects static/empty/pip-intrusion scenes, and supports inspectWork + updateMotionPip', async () => {
  const { ctx, service, validate, input } = await fixture()
  const { sessionId } = ctx
  // Without consent, beginning fails closed.
  await expect(service.motion.begin(ctx, input)).rejects.toMatchObject({
    code: 'motion_disabled',
  })
  // Session-level consent unlocks without flipping persistent motionEnabled.
  await service.grantMotionConsent(sessionId, { persistent: false })
  expect(service.motionEnabled(sessionId)).toBe(false)
  expect(service.hasMotionConsent(sessionId)).toBe(true)

  // Reject a completely static scene across start/mid/last frames.
  validate.mockResolvedValue({
    pixelHash: 'same-hash',
    nonEmptyPixels: 42,
    issues: [],
  })
  const staticStart = await service.motion.begin(ctx, input)
  const staticStep = await service.motion.object(ctx, {
    workId: staticStart.workId,
    expectedSeq: staticStart.seq,
    object,
  })
  const inspected = await service.motion.inspectWork(ctx, {
    workId: staticStep.workId,
    expectedSeq: staticStep.seq,
  })
  expect(inspected.inspection.staticDetected).toBe(true)
  await expect(
    service.motion.finish(ctx, {
      workId: staticStep.workId,
      expectedSeq: staticStep.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_static_scene' })

  // Reject a stage_pip scene whose element intrudes on the speaker PiP window.
  let intrudeSeq = 0
  validate.mockImplementation(async () => ({
    pixelHash: `intrude-${++intrudeSeq}`,
    nonEmptyPixels: 20,
    issues: [
      {
        code: 'pip_intrusion',
        severity: 'error',
        frame: 0,
        message: '侵入人像小窗禁区',
      },
    ],
  }))
  const pipStart = await service.motion.begin(ctx, {
    ...input,
    sceneId: 'pip-scene',
    mode: 'stage_pip',
  })
  const pipStep = await service.motion.object(ctx, {
    workId: pipStart.workId,
    expectedSeq: pipStart.seq,
    object: { ...object, layer: 'stage' },
  })
  await expect(
    service.motion.finish(ctx, {
      workId: pipStep.workId,
      expectedSeq: pipStep.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_craft_violation' })

  // Succeed once frames animate cleanly without PiP intrusion, then tweak PiP preset via updateMotionPip.
  let counter = 0
  validate.mockImplementation(async () => ({
    pixelHash: `frame-${++counter}`,
    nonEmptyPixels: 100,
    issues: [],
  }))
  const okStart = await service.motion.begin(ctx, {
    ...input,
    sceneId: 'pip-scene',
    mode: 'stage_pip',
  })
  const okStep = await service.motion.object(ctx, {
    workId: okStart.workId,
    expectedSeq: okStart.seq,
    object: { ...object, layer: 'stage' },
  })
  const committed = await service.motion.finish(ctx, {
    workId: okStep.workId,
    expectedSeq: okStep.seq,
  })
  expect(committed.status).toBe('committed')

  const afterCommit = await service.inspect(sessionId)
  const tweaked = await service.mutate({
    sessionId,
    expectedRevision: afterCommit.project.revision,
    command: {
      type: 'updateMotionPip',
      sceneId: 'pip-scene',
      expectedVersion: 1,
      pip: {
        preset: 'circle',
        placement: 'bottom-right',
        sourceCrop: { top: 0.14, bottom: 0.24, left: 0, right: 0 },
      },
    },
  })
  expect(tweaked.project.motionScenes?.[0]).toMatchObject({
    id: 'pip-scene',
    version: 2,
    mode: 'stage_pip',
    pip: { preset: 'circle' },
  })
})

it('enforces mandatory inspect gate, accepts scene-local inspect frames, and blocks monolithic text-only PPT slabs', async () => {
  const root = await mkdtemp(join(tmpdir(), 've-motion-gates-'))
  folders.push(root)
  const sessions = new Map<string, VideoProjectSession>()
  let hashCounter = 0
  const validate = vi.fn(async () => ({
    pixelHash: `h-${++hashCounter}`,
    nonEmptyPixels: 200,
    issues: [],
  }))
  const inspectScene = vi.fn(async (_scene, opts) => ({
    frames: opts.frames,
    issues: [],
    staticDetected: false,
    emptyDetected: false,
    minRenderedFontPx: 36,
  }))
  const service = new VideoProjectService({
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (project_path, title) => {
      const session = { id: 'gate-session', mode: 'build', project_path, title }
      sessions.set(session.id, session)
      return session
    },
    validateMotionFrame: validate,
    inspectMotionScene: inspectScene,
  })
  const { sessionId, project } = await service.open({
    projectPath: root,
    initialize: true,
  })
  await service.setMotionEnabled({ sessionId, enabled: true })
  const ctx = {
    sessionId,
    scope: 'gate-model',
    turn: 1,
    signal: new AbortController().signal,
  }

  // 1. Long stage scene (>= 5s = 150 frames) with only a single full-canvas text-only slab -> blocked!
  const started = await service.motion.begin(ctx, {
    sceneId: 'ppt-slab',
    name: '整屏文字卡',
    story: '测试反单块 PPT 拦截',
    mode: 'stage',
    background: '#F5F5F7',
    startFrame: 600,
    durationFrames: 240,
    expectedVersion: 0,
    expectedRevision: project.revision,
  })
  const bgStep = await service.motion.object(ctx, {
    workId: started.workId,
    expectedSeq: started.seq,
    object: {
      id: 'bg',
      name: '底色',
      layer: 'backdrop',
      html: '<div style="inset:0;background:#F5F5F7"></div>',
      draw: 'root.style.opacity="1";',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      markers: [],
    },
  })
  const slabStep = await service.motion.object(ctx, {
    workId: bgStep.workId,
    expectedSeq: bgStep.seq,
    object: {
      id: 'slab',
      name: '整屏文字',
      layer: 'stage',
      html: '<div><h1>大标题</h1><p>一堆纯文字</p></div>',
      draw: 'root.style.opacity=String(cm.segment(cm.localTime,0,0.5));',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      markers: [],
    },
  })

  // Calling finish without video_motion_inspect must fail with motion_inspect_required!
  await expect(
    service.motion.finish(ctx, {
      workId: slabStep.workId,
      expectedSeq: slabStep.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_inspect_required' })

  // Re-open, pass scene-local frame offsets [10, 80, 180] to inspectWork -> accepted cleanly and flags monolithic_ppt_slab!
  const retry = await service.motion.begin(ctx, {
    sceneId: 'ppt-slab',
    name: '整屏文字卡',
    story: '测试反单块 PPT 拦截',
    mode: 'stage',
    background: '#F5F5F7',
    startFrame: 600,
    durationFrames: 240,
    expectedVersion: 0,
    expectedRevision: project.revision,
  })
  const retryBg = await service.motion.object(ctx, {
    workId: retry.workId,
    expectedSeq: retry.seq,
    object: {
      id: 'bg',
      name: '底色',
      layer: 'backdrop',
      html: '<div style="inset:0;background:#F5F5F7"></div>',
      draw: 'root.style.opacity="1";',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      markers: [],
    },
  })
  const retrySlab = await service.motion.object(ctx, {
    workId: retryBg.workId,
    expectedSeq: retryBg.seq,
    object: {
      id: 'slab',
      name: '整屏文字',
      layer: 'stage',
      html: '<div><h1>大标题</h1><p>一堆纯文字</p></div>',
      draw: 'root.style.opacity=String(cm.segment(cm.localTime,0,0.5));',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      markers: [],
    },
  })
  const inspectedBad = await service.motion.inspectWork(ctx, {
    workId: retrySlab.workId,
    expectedSeq: retrySlab.seq,
    frames: [10, 80, 180],
  })
  expect(inspectedBad.inspection.frames).toEqual([10, 80, 180])
  expect(
    inspectedBad.inspection.issues.some(
      (i) => i.code === 'monolithic_ppt_slab',
    ),
  ).toBe(true)

  // Adding a second layered SVG object clears monolithic_ppt_slab, and after re-inspecting finish succeeds!
  const chartStep = await service.motion.object(ctx, {
    workId: retrySlab.workId,
    expectedSeq: retrySlab.seq,
    object: {
      id: 'chart',
      name: '矢量折线',
      layer: 'stage',
      html: '<svg viewBox="0 0 800 400"><path d="M0 300 L800 100"/></svg>',
      draw: 'cm.drawPath(root.querySelector("path"), cm.segment(cm.localTime,0,1));',
      bounds: { x: 120, y: 260, width: 800, height: 400 },
      markers: [],
    },
  })
  const inspectedGood = await service.motion.inspectWork(ctx, {
    workId: chartStep.workId,
    expectedSeq: chartStep.seq,
    frames: [10, 80, 180],
  })
  expect(
    inspectedGood.inspection.issues.some(
      (i) => i.code === 'monolithic_ppt_slab',
    ),
  ).toBe(false)
  const done = await service.motion.finish(ctx, {
    workId: chartStep.workId,
    expectedSeq: chartStep.seq,
  })
  expect(done.status).toBe('committed')
})

it('selects captions using half-open project times with source offsets and hides captions on request', async () => {
  const inspect = vi.fn<
    NonNullable<VideoProjectServiceOptions['inspectMotionScene']>
  >(async (_scene, { frames }) => ({ frames, issues: [] }))
  const { service, ctx, input } = await fixture(inspect)
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const annotated = await service.mutate({
    sessionId: ctx.sessionId,
    expectedRevision: input.expectedRevision,
    command: {
      type: 'addSubtitle',
      start: 1.1,
      end: 1.4,
      text: '实际工程字幕',
    },
  })
  for (const hideProjectCaptions of [false, true]) {
    const work = await service.motion.begin(ctx, {
      ...input,
      hideProjectCaptions,
      designBrief: {
        look: '字幕联检',
        palette: ['#222222'],
        holds: [{ startFrame: 6, endFrame: 15, reason: '读字' }],
      },
      expectedRevision: annotated.project.revision,
    })
    const step = await service.motion.object(ctx, {
      workId: work.workId,
      expectedSeq: work.seq,
      object,
    })
    await service.motion.inspectWork(ctx, {
      workId: step.workId,
      expectedSeq: step.seq,
      frames: [32, 33, 41, 42],
    })
    const options = [...inspect.mock.calls]
      .reverse()
      .find((call) => call[1].frames.length === 4)![1]
    expect(options.frames).toEqual([5, 6, 14, 15])
    expect(options.readingCaptions?.[10]?.layout.lines.join('') ?? null).toBe(
      hideProjectCaptions ? null : '实际工程字幕',
    )
    expect(
      options.captions?.map((cue) => cue?.layout.lines.join('') ?? null),
    ).toEqual(
      hideProjectCaptions
        ? [null, null, null, null]
        : [null, '实际工程字幕', '实际工程字幕', null],
    )
    await service.motion.cancel(ctx, {
      workId: step.workId,
      expectedSeq: step.seq,
    })
  }
})

it('rejects a contact sheet when the project subtitles change during inspection and reports the revision source', async () => {
  const inspect =
    vi.fn<NonNullable<VideoProjectServiceOptions['inspectMotionScene']>>()
  const { service, ctx, input } = await fixture(inspect)
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  const start = await service.motion.begin(ctx, input)
  const drawn = await service.motion.object(ctx, {
    workId: start.workId,
    expectedSeq: start.seq,
    object,
  })
  inspect.mockImplementationOnce(async (_scene, { frames }) => {
    await service.mutate({
      sessionId: ctx.sessionId,
      expectedRevision: input.expectedRevision,
      command: {
        type: 'addSubtitle',
        start: 1,
        end: 1.5,
        text: '审片期间新增',
      },
    })
    return { frames, issues: [] }
  })
  await expect(
    service.motion.inspectWork(ctx, {
      workId: drawn.workId,
      expectedSeq: drawn.seq,
    }),
  ).rejects.toMatchObject({
    code: 'motion_target_changed',
    message: expect.stringContaining('lastMutation.source=user-ui'),
  })
  expect(service.motion.latest(ctx.sessionId)?.status).toBe('failed')
})

it('checks the authored cue before rejecting a transient stroke that has disappeared from the first, middle and last frames', async () => {
  const { service, ctx, input, validate } = await fixture()
  await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
  validate.mockImplementation(async (_scene, f) => ({
    pixelHash: f === 12 ? 'stroke' : 'blank',
    nonEmptyPixels: f === 12 ? 40 : 0,
  }))
  const start = await service.motion.begin(ctx, {
    ...input,
    designBrief: {
      look: '线稿',
      palette: ['#fffaaa'],
      subject: 'line',
      beats: [{ frame: 12, cue: '触发', action: '闪现路径' }],
      holds: [{ startFrame: 17, endFrame: 33, reason: '阅读结果' }],
    },
  })
  const step = await service.motion.object(ctx, {
    workId: start.workId,
    expectedSeq: start.seq,
    object,
  })
  expect(
    (
      await service.motion.finish(ctx, {
        workId: step.workId,
        expectedSeq: step.seq,
      })
    ).status,
  ).toBe('committed')
})

it.each([
  [true, true, 'motion_empty_scene'],
  [false, true, 'motion_static_scene'],
] as const)(
  'retains inspected empty/static blockers when legacy frame validators provide no pixel evidence',
  async (emptyDetected, staticDetected, code) => {
    const { service, ctx, input } = await fixture(
      async (_scene, { frames }) => ({
        frames,
        issues: [],
        emptyDetected,
        staticDetected,
      }),
    )
    await service.setMotionEnabled({ sessionId: ctx.sessionId, enabled: true })
    const scene = await service.motion.begin(ctx, input)
    const step = await service.motion.object(ctx, {
      workId: scene.workId,
      expectedSeq: scene.seq,
      object,
    })
    const args = { workId: step.workId, expectedSeq: step.seq }
    await service.motion.inspectWork(ctx, args)
    await expect(service.motion.finish(ctx, args)).rejects.toMatchObject({
      code,
    })
  },
)

it('persists boolean motion consent, preserves historical scenes, and migrates legacy disk intensity cleanly', async () => {
  const { root, ctx, service, sessionId, input, options } = await fixture()
  const timeline = join(root, 'timeline.json')
  const initial = await readFile(timeline, 'utf8')
  expect(await service.motionSettings({ sessionId })).toEqual({
    enabled: false,
  })
  await service.setMotionEnabled({ sessionId, enabled: true })
  const begin = await service.motion.begin(ctx, input)
  expect(await readFile(timeline, 'utf8')).toBe(initial)
  const drawn = await service.motion.object(ctx, {
    workId: begin.workId,
    expectedSeq: begin.seq,
    object,
  })
  await service.motion.finish(ctx, {
    workId: drawn.workId,
    expectedSeq: drawn.seq,
  })
  const first = await service.inspect(sessionId)
  expect(first.project.motionScenes).toHaveLength(1)
  const stored = await readFile(timeline, 'utf8')
  await service.setMotionEnabled({ sessionId, enabled: true })
  expect(await readFile(timeline, 'utf8')).toBe(stored)
  const reopened = new VideoProjectService(options)
  await reopened.open({ sessionId })
  expect((await reopened.getProjectManifest(sessionId)).settings).toMatchObject(
    { motionEnabled: true },
  )
  await reopened.setMotionEnabled({ sessionId, enabled: false })
  await reopened.grantMotionConsent(sessionId, {
    persistent: false,
  })
  expect((await reopened.motionTarget(ctx)).motionAuthorized).toBe(true)
  expect((await reopened.motionSettings({ sessionId })).enabled).toBe(false)
  await reopened.setMotionEnabled({ sessionId, enabled: false })
  expect((await reopened.motionTarget(ctx, true)).motionAuthorized).toBe(false)
})

it.each([
  ['high', true],
  ['medium', true],
  ['low', true],
  ['none', false],
] as const)(
  'migrates legacy workspace and manifest motionIntensity=%s to motionEnabled=%s without touching timeline bytes',
  async (legacyIntensity, expectedEnabled) => {
    const { root, sessionId, options } = await fixture()
    const timeline = await readFile(join(root, 'timeline.json'), 'utf8')
    for (const file of ['workspace.json', 'project.json']) {
      const path = join(root, '.cutroom', file)
      const data = JSON.parse(await readFile(path, 'utf8'))
      const settings = file === 'workspace.json' ? data : data.settings
      delete settings.motionEnabled
      settings.motionIntensity = legacyIntensity
      await writeFile(path, JSON.stringify(data))
    }
    const reopened = new VideoProjectService(options)
    await reopened.open({ sessionId })
    expect(await reopened.motionSettings({ sessionId })).toEqual({
      enabled: expectedEnabled,
    })
    const manifest = await reopened.getProjectManifest(sessionId)
    expect(manifest.settings.motionEnabled).toBe(expectedEnabled)
    expect('motionIntensity' in manifest.settings).toBe(false)
    expect(await readFile(join(root, 'timeline.json'), 'utf8')).toBe(timeline)
  },
)

it('toggles motionEnabled without editing existing subtitle text, style, timing, clips or raw sound', async () => {
  const { root, sessionId, project, service } = await fixture()
  const original = {
    ...project,
    assets: [
      {
        id: 'speech',
        kind: 'video',
        path: 'assets/speech.mp4',
        displayName: '原声录屏',
        duration: 8,
        width: 640,
        height: 360,
      },
    ],
    clips: [
      {
        id: 'cut',
        trackId: 'main',
        assetId: 'speech',
        timelineStart: 0,
        sourceIn: 1.2,
        sourceOut: 4.8,
        speed: 1,
        volume: 0.75,
        fadeIn: 0.08,
        fadeOut: 0.12,
        muted: false,
        transform: { x: 0, y: 0, scale: 1 },
      },
    ],
    captionStyle: {
      fontFamily: 'Songti SC',
      fontSize: 36,
      color: '#fef0d6',
      position: 'bottom',
    },
    subtitles: [
      {
        id: 'words',
        start: 0.25,
        end: 2.75,
        text: '保留这段原话。',
        style: { bold: true },
      },
    ],
  }
  const path = join(root, 'timeline.json')
  const disk = JSON.stringify(original)
  await writeFile(path, disk)
  for (const enabled of [true, false] as const) {
    await service.setMotionEnabled({ sessionId, enabled })
    const { project: saved } = await service.inspect(sessionId)
    expect({
      subtitles: saved.subtitles,
      captionStyle: saved.captionStyle,
      clips: saved.clips,
    }).toEqual({
      subtitles: original.subtitles,
      captionStyle: original.captionStyle,
      clips: original.clips,
    })
    expect(await readFile(path, 'utf8')).toBe(disk)
  }
})

it('reads boolean motion consent through ordinary and precision tools without exposing video_motion_set_intensity', async () => {
  const { service, sessionId, runs, ctx, root } = await fixture()
  await writeFile(join(root, 'card.png'), 'fixture')
  await service.importAssets({
    sessionId,
    sourcePaths: [join(root, 'card.png')],
  })
  const { createMotionTools } = await import('./motion-tools')
  const tools = createMotionTools(service, () => ctx.scope)
  expect(tools.some((t) => t.name === 'video_motion_set_intensity')).toBe(false)
  async function call(
    source: string,
    name: string,
    args: Record<string, unknown>,
  ) {
    const tool = tools.find((t) => t.name === name)!
    const agent = {
      id: sessionId,
      position: { turn: 1 },
      session: {
        events: [
          { type: 'host/user-meta', data: { messageId: 'a', source } },
          { type: 'turn/start', data: { turn: 1 } },
          { type: 'user/message', data: { id: 'a' } },
        ],
      },
    } as unknown as import('../harness/session-handle').SessionHandle
    return JSON.parse(
      (await tool.execute(tool.parse(args) as never, {
        agent,
        callId: 'consent',
        name,
        arguments: args,
        signal: ctx.signal,
        deferContext: () => {},
        concludeTurn: () => {},
      })) as string,
    )
  }
  const initial = await call('user', 'video_motion_read', {})
  expect(initial).toMatchObject({
    motionEnabled: false,
    motionAuthorized: false,
  })
  await service.setMotionEnabled({ sessionId, enabled: true })
  const { runId } = await runs.create(sessionId, '按口播做路径动效')
  expect(
    await call('video-precision-edit', 'video_motion_read', {}),
  ).toMatchObject({ runId, motionEnabled: true, motionAuthorized: false })
  await runs.propose(sessionId, ctx.scope, {
    summary: '演示路由',
    picture: '图示',
    pacing: '跟随原声',
    mustKeep: [],
    motionPlan: ['从入口分流到执行器'],
    motionCoverage: 'full',
  })
  await runs.decide(sessionId, runId, 'allowed-once')
  expect(
    await call('video-precision-edit', 'video_motion_read', {}),
  ).toMatchObject({
    runId,
    motionEnabled: true,
    motionAuthorized: true,
  })
})

it('creates a 3D-only composition through the standard begin, inspect and finish transaction', async () => {
  const { service, ctx, input, sessionId, validate } = await fixture()
  await service.setMotionEnabled({ sessionId, enabled: true })
  validate.mockImplementation(async (_scene, frame) => ({
    pixelHash: 'frame-' + frame,
    nonEmptyPixels: 100,
  }))
  const scene3d = {
    parts: [
      {
        id: 'valve',
        name: '阀片',
        geometry: {
          kind: 'box' as const,
          size: [1, 1, 1] as [number, number, number],
        },
        keyframes: [
          { frame: 30, rotation: [0, 0, 52] as [number, number, number] },
        ],
      },
    ],
    camera: {
      kind: 'perspective' as const,
      keyframes: [
        {
          frame: 0,
          position: [0, 0, 5] as [number, number, number],
          lookAt: [0, 0, 0] as [number, number, number],
          fov: 32,
        },
      ],
    },
    lights: [{ kind: 'ambient' as const, color: '#ffffff', intensity: 1 }],
  }
  const begun = await service.motion.begin(ctx, {
    ...input,
    mode: 'stage',
    scene3d,
  })
  const audited = await service.motion.inspectWork(ctx, {
    workId: begun.workId,
    expectedSeq: begun.seq,
  })
  await service.motion.finish(ctx, {
    workId: begun.workId,
    expectedSeq: audited.seq,
  })
  const project = (await service.inspect(sessionId)).project
  expect(project.motionScenes?.[0]?.scene3d).toEqual(scene3d)
  expect(project.motionScenes?.[0]?.objects).toEqual([])
})

it.each([
  ['16:9', 1920, 1080],
  ['9:16', 1080, 1920],
  ['4:3', 1440, 1080],
] as const)(
  'Batch 3C: grades bounds_overflow and text_below_floor across %s (%dx%d) and blocks finish only on severe errors',
  async (_ratio, canvasWidth, canvasHeight) => {
    // 1. Clean layout inside safe bounds with readable 32px text -> 0 issues
    expect(
      evaluateGradedTextAudit({
        canvasWidth,
        canvasHeight,
        layer: 'stage',
        fontSizePx: 32,
        rect: { left: 80, top: 80, right: 520, bottom: 160 },
        frame: 12,
        objectId: 'headline',
      }),
    ).toEqual([])

    // 2. Mild edge graze (10px <= 16px, < 15% clipped) & slightly small font (24px in [21, 28)) -> warnings only
    const mild = evaluateGradedTextAudit({
      canvasWidth,
      canvasHeight,
      layer: 'stage',
      fontSizePx: 24,
      rect: {
        left: canvasWidth - 390,
        top: 100,
        right: canvasWidth + 10,
        bottom: 160,
      },
      frame: 12,
      objectId: 'footnote',
    })
    expect(mild.map((i) => [i.code, i.severity])).toEqual([
      ['text_below_floor', 'warning'],
      ['bounds_overflow', 'warning'],
    ])

    // 3. Severe clipping (> 16px or >= 15% clipped) & unreadable font (< 21px) -> blocking errors
    const severe = evaluateGradedTextAudit({
      canvasWidth,
      canvasHeight,
      layer: 'stage',
      fontSizePx: 16,
      rect: {
        left: canvasWidth - 100,
        top: 100,
        right: canvasWidth + 80,
        bottom: 160,
      },
      frame: 24,
      objectId: 'clipped_title',
    })
    expect(severe.map((i) => [i.code, i.severity])).toEqual([
      ['text_below_floor', 'error'],
      ['bounds_overflow', 'error'],
    ])

    // 4. Backdrop decorative text never triggers blocking errors
    const backdrop = evaluateGradedTextAudit({
      canvasWidth,
      canvasHeight,
      layer: 'backdrop',
      fontSizePx: 14,
      rect: { left: -40, top: 0, right: 120, bottom: 50 },
      frame: 0,
      objectId: 'bg_watermark',
    })
    expect(backdrop.every((i) => i.severity === 'warning')).toBe(true)

    // 5. Completely offscreen pan-track stop (0 visible area) does not false-trigger bounds_overflow
    expect(
      evaluateGradedTextAudit({
        canvasWidth,
        canvasHeight,
        layer: 'stage',
        fontSizePx: 36,
        rect: {
          left: canvasWidth + 400,
          top: 120,
          right: canvasWidth + 900,
          bottom: 200,
        },
        frame: 36,
        objectId: 'offscreen_pan_stop',
      }),
    ).toEqual([])
  },
)

it('Batch 3C: blocks video_motion_finish when inspectWork reports a severe bounds_overflow or text_below_floor error', async () => {
  const inspectMotionScene = vi.fn(async () => ({
    frames: [0, 30],
    issues: [
      {
        code: 'bounds_overflow' as const,
        severity: 'error' as 'error' | 'warning',
        frame: 30,
        objectId: 'line',
        message:
          '对象「line」文字严重超出画布边界 60px（裁切 35%），请收进画幅安全区。',
      },
    ],
    minRenderedFontPx: 32,
    staticDetected: false,
    motionChanged: true,
    emptyDetected: false,
  }))
  const { service, sessionId, ctx, input, validate } =
    await fixture(inspectMotionScene)
  await service.setMotionEnabled({ sessionId, enabled: true })
  validate.mockImplementation(async (_scene, frame) => ({
    pixelHash: 'frame-' + frame,
    nonEmptyPixels: 100,
    issues: [],
  }))
  const begun = await service.motion.begin(ctx, input)
  const drawn = await service.motion.object(ctx, {
    workId: begun.workId,
    expectedSeq: begun.seq,
    object,
  })
  const audited = await service.motion.inspectWork(ctx, {
    workId: begun.workId,
    expectedSeq: drawn.seq,
  })
  await expect(
    service.motion.finish(ctx, {
      workId: begun.workId,
      expectedSeq: audited.seq,
    }),
  ).rejects.toMatchObject({ code: 'motion_craft_violation' })

  // Once fixed and re-inspected with only mild warnings, finish succeeds cleanly
  inspectMotionScene.mockResolvedValueOnce({
    frames: [0, 30],
    issues: [
      {
        code: 'bounds_overflow' as const,
        severity: 'warning' as const,
        frame: 30,
        objectId: 'line',
        message: '对象「line」文字轻微超出画布边界 8px（可能被裁切）。',
      },
    ],
    minRenderedFontPx: 32,
    staticDetected: false,
    motionChanged: true,
    emptyDetected: false,
  })
  const begun2 = await service.motion.begin(ctx, input)
  const fixedDraw = await service.motion.object(ctx, {
    workId: begun2.workId,
    expectedSeq: begun2.seq,
    object,
  })
  const reAudited = await service.motion.inspectWork(ctx, {
    workId: begun2.workId,
    expectedSeq: fixedDraw.seq,
  })
  const committed = await service.motion.finish(ctx, {
    workId: begun2.workId,
    expectedSeq: reAudited.seq,
  })
  expect(committed.status).toBe('committed')
})

it('Phase D: inspectTimelineFrames passes project timelineFrame (not scene-local relFrame) to captionAt for Act 2+', async () => {
  const capturedCaptions: Array<{
    sceneId: string
    frames: number[]
    cueIds: Array<string | null>
  }> = []
  const inspectMotionScene = vi.fn(async (scene, opts) => {
    capturedCaptions.push({
      sceneId: scene.id,
      frames: opts.frames,
      cueIds: (opts.captions ?? []).map(
        (c: { cueId?: string } | null) => c?.cueId ?? null,
      ),
    })
    return {
      frames: opts.frames,
      issues: [],
      minRenderedFontPx: 32,
      staticDetected: false,
      motionChanged: true,
      emptyDetected: false,
      contactSheetJpeg: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
    }
  })
  const { service, sessionId, ctx, input, validate } =
    await fixture(inspectMotionScene)
  await service.setMotionEnabled({ sessionId, enabled: true })
  validate.mockImplementation(async (_scene, frame) => ({
    pixelHash: 'frame-' + frame,
    nonEmptyPixels: 100,
    issues: [],
  }))
  const proj0 = await service.inspect(sessionId)
  await service.mutateBatch({
    sessionId,
    expectedRevision: proj0.project.revision,
    commands: [
      {
        type: 'replaceSubtitles',
        cues: [
          { start: 0.2, end: 2.8, text: 'Act 1 caption' },
          { start: 2.9, end: 5.8, text: 'Act 2 caption' },
        ],
      },
    ],
  })
  const proj1 = await service.inspect(sessionId)
  const act2Begin = await service.motion.begin(ctx, {
    ...input,
    sceneId: 'act2_scene',
    startFrame: 90,
    durationFrames: 90,
    expectedRevision: proj1.project.revision,
    expectedVersion: 0,
  })
  const act2Draw = await service.motion.object(ctx, {
    workId: act2Begin.workId,
    expectedSeq: act2Begin.seq,
    object,
  })
  const act2Audit = await service.motion.inspectWork(ctx, {
    workId: act2Begin.workId,
    expectedSeq: act2Draw.seq,
  })
  await service.motion.finish(ctx, {
    workId: act2Begin.workId,
    expectedSeq: act2Audit.seq,
  })

  capturedCaptions.length = 0
  const result = await service.inspectTimelineFrames({
    sessionId,
    times: [4.5],
  })
  expect(result.frames).toHaveLength(1)
  expect(result.frames[0]?.captionText).toBe('Act 2 caption')
  expect(capturedCaptions).toHaveLength(1)
  // 45 elapsed author frames plus the source trim. Captions stay at 4.5 project seconds.
  expect(capturedCaptions[0]?.frames).toEqual([45 + input.sourceInFrame])
  const afterProj = await service.inspect(sessionId)
  const act2CueId = afterProj.project.subtitles.find(
    (s) => s.text === 'Act 2 caption',
  )?.id
  expect(act2CueId).toBeDefined()
  expect(capturedCaptions[0]?.cueIds).toEqual([act2CueId])
})

it.each('IH1 IH2 M3D2 C2 L21 V4 M1 X29 M25 Z5 K20 H6 R1 O45 O47 V6'.split(' '))(
  'restores editable library instance %s through undo/redo and reopen',
  async (id) => {
    const { ctx, sessionId, service, options, project } = await fixture()
    await service.setMotionEnabled({ sessionId, enabled: true })
    const { issueInstance, ownerKey } = await import('./reuse/commit')
    const { resolveRecipe } = await import('./reuse/recipe')
    const scene = { ...resolveRecipe(id), mode: 'stage' as const }
    const token = issueInstance(ownerKey(sessionId, project), scene, () => true)
    const opened = await service.motion.begin(ctx, {
      ...token.begin,
      expectedRevision: project.revision,
    })
    const drawn = await service.motion.object(ctx, {
      workId: opened.workId,
      expectedSeq: opened.seq,
      instanceId: token.instanceId,
    })
    await service.motion.finish(ctx, {
      workId: opened.workId,
      expectedSeq: drawn.seq,
    })
    const saved = await service.inspect(sessionId)
    expect(saved.project.motionScenes?.[0]?.objects).toEqual(scene.objects)
    const undone = await service.undo({
      sessionId,
      expectedRevision: saved.project.revision,
    })
    expect(undone.project.motionScenes ?? []).toEqual([])
    await service.redo({ sessionId, expectedRevision: undone.project.revision })
    const reopened = await new VideoProjectService(options).open({ sessionId })
    expect(reopened.project.motionScenes?.[0]?.objects).toEqual(scene.objects)
  },
)
it.each(['M1', 'M3D2', 'V4', 'O47'])(
  'scopes %s to a single approved draft generation',
  async (id) => {
    const { ctx, sessionId, service, runs, root } = await fixture()
    const sourcePath = join(root, 'base.png')
    await writeFile(sourcePath, 'image fixture')
    await service.importAssets({ sessionId, sourcePaths: [sourcePath] })
    await service.setMotionEnabled({ sessionId, enabled: true })
    const { runId } = await runs.create(sessionId, '试演')
    await runs.propose(sessionId, ctx.scope, {
      summary: '动效',
      picture: '解释图',
      mustKeep: [],
      pacing: '按口播',
    })
    await runs.decide(sessionId, runId, 'allowed-once')
    const { issueInstance, ownerKey } = await import('./reuse/commit')
    const { resolveRecipe } = await import('./reuse/recipe')
    const scene = { ...resolveRecipe(id), mode: 'stage' as const }
    const project = (await runs.draftSnapshot(sessionId, runId))!.project
    const make = (n: number) =>
      issueInstance(ownerKey(sessionId, project), scene, () => true, runId, n)
    const token = make(0)
    const opened = await service.motion.begin(ctx, {
      ...token.begin,
      runId,
      expectedGeneration: 0,
    })
    const step = { workId: opened.workId, expectedSeq: opened.seq }
    await expect(
      service.motion.object(ctx, { ...step, instanceId: make(3).instanceId }),
    ).rejects.toMatchObject({ code: 'stale_revision' })
    const drawn = await service.motion.object(ctx, {
      ...step,
      instanceId: token.instanceId,
    })
    const result = await service.motion.finish(ctx, {
      workId: opened.workId,
      expectedSeq: drawn.seq,
    })
    expect(result.generation).toBe(1)
    expect(
      (await runs.draftSnapshot(sessionId, runId))?.project.motionScenes?.[0]
        ?.objects,
    ).toEqual(scene.objects)
    expect((await service.inspect(sessionId)).project).toMatchObject({
      revision: project.revision + 1,
      motionScenes: [{ id: scene.id, objects: scene.objects }],
    })
  },
)
