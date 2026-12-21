import { execFileSync, spawnSync } from 'node:child_process'
import { createHash, createHmac, randomUUID } from 'node:crypto'
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import * as atomic from '../store/atomic-json'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { EditRunService, type EditRunOptions } from './edit-run'
import { applyDraftCommands, unreadSourceEdits } from './draft-observation'
import { VideoProjectService } from './project-store'
import { discoverWorkspaceMedia } from './workspace-inputs'
import type { VideoProjectSession } from './types'
import { projectOperation } from './mcp-operation'
import { active, decide, loadTasks, taskAction } from './review/tasks'

const folders: string[] = []
afterEach(async () => {
  await Promise.all(
    folders.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  )
})

const recipient = { scope: 'test-route', label: 'Test vision' }
const treatment = {
  summary: '保留演示步骤，剪掉重录',
  sections: ['演示'],
  mustKeep: ['关键操作'],
  pacing: '自然',
  picture: '展示实际录屏',
}

async function fixture(
  withVideo: boolean | 'empty' | ((source: string) => void) = false,
) {
  const root = await mkdtemp(join(tmpdir(), 'precision-edit-test-'))
  folders.push(root)
  const sessions = new Map<string, VideoProjectSession>()
  const resourceLibrary = new GeneratedResourceLibrary(
    join(root, 'private-state', 'resource-library'),
  )
  const projects = new VideoProjectService({
    resourceLibrary,
    stateRoot: join(root, 'private-state'),
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (path, title) => {
      const session = {
        id: 'session-1',
        project_path: path,
        title,
        mode: 'build',
      }
      sessions.set(session.id, session)
      return session
    },
  })
  const opened = await projects.open({ projectPath: root, initialize: true })
  const source = join(root, withVideo ? 'screen.mp4' : 'screen.png')
  let { project } = opened
  if (withVideo !== 'empty') {
    if (typeof withVideo === 'function') withVideo(source)
    else await writeFile(source, 'fixture image')
    ;({ project } = await projects.importAssets({
      sessionId: opened.sessionId,
      sourcePaths: [source],
    }))
  }
  if (withVideo === true)
    ({ project } = await projects.updateAssetMetadata({
      sessionId: opened.sessionId,
      assetId: project.assets[0]!.id,
      expectedRevision: project.revision,
      duration: 2,
      width: 160,
      height: 90,
    }))
  const options: EditRunOptions = {
    projects,
    stateRoot: join(root, 'private-state'),
    recipient: () => recipient,
    ready: async () => ({ ffmpegPath: '/ffmpeg' }),
    review: async (_, { destination }) => {
      await writeFile(destination, 'test review')
      return {
        duration: 2,
        expectedDuration: 2,
        completeDecode: true,
        peakDb: null,
        issues: [],
      }
    },
    turn: async () => ({ kind: 'completed', turnId: 'test', content: '' }),
    emit: () => undefined,
  }
  return {
    root,
    options,
    projects,
    resourceLibrary,
    sessionId: opened.sessionId,
    project,
    service: new EditRunService(options),
  }
}

async function importTestMotionProp(
  projects: VideoProjectService,
  sessionId: string,
  source: 'agent-edit' | 'user-ui' = 'agent-edit',
) {
  const project = await projects.inspect(sessionId)
  const binding = {
    projectPath: project.projectPath,
    projectId: project.project.projectId,
  }
  const id = randomUUID()
  const job = await projects.imageGenerationStaging(sessionId, binding)
  const file = join(job, 'prop.png')
  await writeFile(
    file,
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WBqkAAAAABJRU5ErkJggg==',
      'base64',
    ),
  )
  await projects.importAssets({
    sessionId,
    sourcePaths: [file],
    source,
    generated: {
      ...binding,
      id,
      metadata: {
        provider: 'gpt_subscription',
        source: 'codex_cli',
        prompt: 'isolated prop',
        quality: 'standard',
        aspectRatio: '1:1',
        transparentBackground: true,
        referenceImages: [],
        createdAt: new Date().toISOString(),
      },
    },
  })
  return id
}

it('registers the first generated sound in an approved non-managed draft with the same asset id and source receipt', async () => {
  const { root, service, projects, sessionId, project } = await fixture('empty')
  const run = await service.create(sessionId, '从主题制作一条有声短片')
  expect(run.state).toBe('analyzing')
  expect(run.permission).toBeUndefined()
  await service.propose(sessionId, recipient.scope, treatment)
  await expect(
    service.generationTarget(sessionId, recipient.scope, true),
  ).rejects.toMatchObject({ code: 'treatment_not_approved' })
  await service.decide(sessionId, run.runId, 'allowed-once')
  const target = await service.generationTarget(
    sessionId,
    recipient.scope,
    true,
  )
  const { projectPath } = await projects.inspect(sessionId)
  const wav = join(root, 'source.wav')
  const samples = Buffer.alloc(46)
  samples.write('RIFF')
  samples.writeUInt32LE(38, 4)
  samples.write('WAVEfmt ', 8)
  samples.writeUInt32LE(16, 16)
  samples.writeUInt16LE(1, 20)
  samples.writeUInt16LE(1, 22)
  samples.writeUInt32LE(48000, 24)
  samples.writeUInt32LE(96000, 28)
  samples.writeUInt16LE(2, 32)
  samples.writeUInt16LE(16, 34)
  samples.write('data', 36)
  samples.writeUInt32LE(2, 40)
  await writeFile(wav, samples)
  const id = randomUUID()
  const result = await service.commitGeneratedAsset(
    sessionId,
    target!,
    (expectedRevision) =>
      projects.importAssets({
        source: 'agent-edit',
        sessionId,
        expectedRevision,
        sourcePaths: [wav],
        generatedSound: {
          id,
          projectId: project.projectId,
          projectPath,
          displayName: '提示音',
          duration: 1 / 48000,
          origin: {
            kind: 'generated',
            provider: 'volcengine_seed_audio',
            operation: 'generateSound',
            receiptId: 'from-provider',
          },
        },
      }),
  )
  expect(result.project.lastMutation?.generatedAssetId).toBe(id)
  const draft = await service.source(sessionId, recipient.scope)
  expect(draft.project.assets.find((asset) => asset.id === id)).toMatchObject({
    kind: 'audio',
    displayName: '提示音',
    origin: {
      kind: 'generated',
      receiptId: 'from-provider',
      sha256: expect.stringMatching(/^[a-f0-9]{64}$/),
    },
  })
})

it('does not treat a project with only unavailable sources as a new topic', async () => {
  const { root, service, sessionId, project } = await fixture()
  await rm(resolve(root, project.assets[0]!.path))
  await expect(service.create(sessionId, '重新剪录屏')).rejects.toMatchObject({
    code: 'edit_run_no_media',
  })
})

it('preserves an explicit source requirement in an empty precision project', async () => {
  const { service, sessionId } = await fixture('empty')
  await expect(
    service.create(sessionId, '使用素材：missing.mov'),
  ).rejects.toMatchObject({
    code: 'workspace_source_unavailable',
  })
})

it('refuses stale and paused draft media requests before writing, while a live request on a paused project can append', async () => {
  const { service, projects, sessionId } = await fixture()
  const run = await service.create(sessionId, '生成宇宙素材', 'new', true)
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, run.runId, 'allowed-once')
  const target = await service.generationTarget(
    sessionId,
    recipient.scope,
    true,
  )
  expect(target?.generation).toBe(0)
  await expect(
    service.generationTarget(sessionId, recipient.scope, true, {
      runId: run.runId,
      generation: 3,
    }),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  await service.pauseForTranscription(sessionId, '恢复后请重新读取草稿')
  const register = vi.fn(() => projects.inspect(sessionId))
  await expect(
    service.generationTarget(sessionId, recipient.scope, true),
  ).rejects.toMatchObject({ code: 'edit_run_inactive' })
  await expect(
    service.generationTarget(sessionId, recipient.scope, false, target!),
  ).rejects.toMatchObject({ code: 'edit_run_inactive' })
  await expect(
    service.commitGeneratedAsset(sessionId, target!, register),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  expect(register).not.toHaveBeenCalled()
  expect(
    await service.generationTarget(sessionId, recipient.scope, false),
  ).toBeNull()
  await service.commitGeneratedAsset(sessionId, undefined, register)
  expect(register).toHaveBeenCalledTimes(1)
})

it('binds multiple generated images to an approved draft, including recovery before the image tool returned', async () => {
  const { service, projects, sessionId, project, options } = await fixture()
  const { runId } = await service.create(sessionId, '以道具做动效')
  await service.propose(sessionId, recipient.scope, {
    ...treatment,
    motionPlan: ['生成两件透明道具'],
  })
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const first = await importTestMotionProp(projects, sessionId)
  await service.registerGeneratedMotionAsset(sessionId, first)
  const second = await importTestMotionProp(projects, sessionId)
  const recovered = new EditRunService(options)
  const target = await recovered.motionTarget(sessionId, recipient.scope, true)
  expect(target?.project.assets.map((a) => a.id)).toEqual([
    project.assets[0]!.id,
    first,
    second,
  ])
  expect(target?.generation).toBe(1)
  const scene = {
    id: 'paired-props',
    name: '道具接力',
    mode: 'overlay' as const,
    startFrame: 0,
    sourceInFrame: 0,
    durationFrames: 60,
    version: 1,
    story: '道具交接',
    assets: [
      { key: 'first', assetId: first },
      { key: 'second', assetId: second },
    ],
    objects: [
      {
        id: 'pair',
        name: '交接',
        html: '<img/><img/>',
        draw: 'root.children[0].src=cm.asset("first");root.children[1].src=cm.asset("second")',
        bounds: { x: 0, y: 0, width: 200, height: 200 },
        markers: [],
      },
    ],
  }
  await recovered.stageMotion(
    sessionId,
    recipient.scope,
    runId,
    1,
    scene,
    new AbortController().signal,
  )
  expect(
    (await projects.inspect(sessionId)).project.motionScenes?.[0]?.assets,
  ).toEqual(scene.assets)
  // Later content changes still invalidate sampled, fingerprinted motion assets.
  const saved = await projects.inspect(sessionId)
  await writeFile(
    join(
      saved.projectPath,
      saved.project.assets.find((a) => a.id === first)!.path,
    ),
    'changed',
  )
  await expect(
    recovered.review(sessionId, recipient.scope),
  ).rejects.toMatchObject({ code: 'draft_asset_changed' })
})

it.each([
  'user-image',
  'user-edit-before-image',
  'user-edit-after-image',
] as const)(
  'preserves a concurrent %s as a normal precision conflict',
  async (change) => {
    const { service, projects, sessionId, project } = await fixture()
    const { runId } = await service.create(sessionId, '制作动效')
    await service.propose(sessionId, recipient.scope, treatment)
    await service.decide(sessionId, runId, 'allowed-once')
    const userEdit = async () =>
      projects.mutate({
        sessionId,
        expectedRevision: (await projects.inspect(sessionId)).project.revision,
        command: { type: 'updateCanvas', background: '#976438' },
      })
    if (change === 'user-edit-before-image') await userEdit()
    const id = await importTestMotionProp(
      projects,
      sessionId,
      change === 'user-image' ? 'user-ui' : 'agent-edit',
    )
    if (change === 'user-edit-after-image') await userEdit()
    await service.registerGeneratedMotionAsset(sessionId, id)
    const target = await service.motionTarget(sessionId, recipient.scope, true)
    expect(target?.project.assets.some((a) => a.id === id)).toBe(false)
    await expect(
      service.stage(sessionId, recipient.scope, 'rough_cut', [
        { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
      ]),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    expect((await service.status(sessionId))?.state).toBe('conflict')
    expect(
      (await projects.inspect(sessionId)).project.assets.some(
        (a) => a.id === id,
      ),
    ).toBe(true)
  },
)

it('previews batches without saving and publishes exactly one versioned draft update per successful batch', async () => {
  const { options, projects, sessionId, project } = await fixture()
  const events: Array<{ runId: string; generation: number }> = []
  const service = new EditRunService({
    ...options,
    emitDraft: (_sessionId, runId, generation) => {
      events.push({ runId, generation })
    },
  })
  const { runId } = await service.create(sessionId, '剪掉重复')
  await service.propose(sessionId, recipient.scope, {
    summary: '保留原顺序',
    mustKeep: [],
    pacing: '保留自然停顿',
    picture: '沿用原画面',
  })
  await service.decide(sessionId, runId, 'allowed-once')
  const commands = [
    { type: 'addClip' as const, assetId: project.assets[0]!.id, duration: 2 },
  ]
  const priorEvents = events.length
  expect(
    await service.preview(sessionId, recipient.scope, commands, 0),
  ).toMatchObject({
    generation: 0,
    duration: 2,
    previousDuration: 0,
  })
  expect(
    (await service.draftSnapshot(sessionId, runId))?.project.clips,
  ).toEqual([])
  expect(events).toHaveLength(priorEvents)
  await service.stage(
    sessionId,
    recipient.scope,
    'rough_cut',
    commands,
    undefined,
    0,
  )
  const after = await new EditRunService(options).draftSnapshot(
    sessionId,
    runId,
  )
  expect(after).toMatchObject({ runId, generation: 1, change: { time: 0 } })
  expect(after?.change?.clipIds).toEqual([after?.project.clips[0]?.id])
  expect(events.slice(priorEvents)).toEqual([{ runId, generation: 1 }])
  await expect(
    service.stage(
      sessionId,
      recipient.scope,
      'fine_cut',
      commands,
      undefined,
      0,
    ),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  await expect(
    service.stage(
      sessionId,
      recipient.scope,
      'fine_cut',
      [
        { type: 'updateCanvas', background: '#ff00ff' },
        { type: 'deleteClip', clipId: 'missing' },
      ],
      undefined,
      1,
    ),
  ).rejects.toThrow()
  expect(await service.draftSnapshot(sessionId, runId)).toEqual(after)
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
})

it('keeps the managed draft bound to one authorized wording change across subsequent edits', async () => {
  const { service, projects, sessionId, project } = await fixture()
  const scope = recipient.scope
  const seed = await projects.mutateBatch({
    sessionId,
    expectedRevision: project.revision,
    commands: [
      { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
      { type: 'addSubtitle', start: 0, end: 1, text: '14:23' },
    ],
  })
  const { runId } = await service.create(sessionId, '原话不变', 'new', true)
  await service.propose(sessionId, scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const op = <T>(fn: () => Promise<T>) =>
    projectOperation.run(
      {
        sessionId,
        source: 'external_mcp',
        projectPath: seed.projectPath,
        observedRevision: seed.project.revision,
        turn: 1,
        model: 'fixture',
        callId: randomUUID(),
        commits: [],
      },
      fn,
    )
  await op(() =>
    taskAction(seed, {
      kind: 'create',
      requestId: randomUUID(),
      mode: 'managed',
      policy: {
        direction: '锁定时间',
        input: 'lockedScript',
        allowSplice: false,
        allowReorder: false,
        protectedSections: [],
      },
    }),
  )
  const approve = () =>
    op(async () => {
      const t = active(await loadTasks(seed))!
      await decide(seed, {
        taskId: t.taskId,
        epoch: t.epoch,
        questionId: t.pending!.questionId,
        choice: 'approve',
        reply: '同意',
      })
    })
  await approve()
  const confirm = vi.fn()
  const change = (text: string, generation: number) =>
    op(async () => {
      const commands = [
        {
          type: 'updateSubtitle' as const,
          subtitleId: seed.project.subtitles[0]!.id,
          text,
        },
      ]
      const preview = await service.preview(
        sessionId,
        scope,
        commands,
        generation,
      )
      return service.stage(
        sessionId,
        scope,
        'fine_cut',
        commands,
        undefined,
        generation,
        { id: preview.narrativeReview!.proposalId, confirm },
      )
    })
  await expect(change('14:24', 0)).rejects.toMatchObject({
    code: 'direction_required',
  })
  await approve()
  await change('14:24', 0)
  await op(() =>
    service.stage(sessionId, scope, 'fine_cut', [
      { type: 'updateCanvas', background: '#123456' },
    ]),
  )
  await expect(change('14:25', 2)).rejects.toMatchObject({
    code: 'direction_required',
  })
  expect(
    (await service.draftSnapshot(sessionId, runId))!.project.subtitles[0]!.text,
  ).toBe('14:24')
  expect((await projects.inspect(sessionId)).project.subtitles[0]!.text).toBe(
    '14:23',
  )
  expect(confirm).not.toHaveBeenCalled()
})

it('retains fixed caption styles and requires fresh rendered evidence after repairing an occlusion', async () => {
  const { options, sessionId, project } = await fixture()
  const scope = recipient.scope
  const service = new EditRunService({
    ...options,
    review: async (snapshot, input) => ({
      ...(await options.review(snapshot, input)),
      captions: { total: 1, checked: 1, targets: [0.5], issues: [] },
    }),
  })
  const { runId } = await service.create(
    sessionId,
    '白色字幕，检查是否挡住画面',
  )
  await service.propose(sessionId, scope, {
    ...treatment,
    captionPolicy: 'auto',
    fixedCaptionStyle: { color: '#ffffff' },
  })
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
    { type: 'addSubtitle', start: 0.2, end: 0.8, text: '示例字幕' },
  ])
  await expect(
    service.preview(sessionId, scope, [
      {
        type: 'setCaptionStyle',
        style: { fontSize: 56, color: '#ff0000', position: 'top' },
      },
    ]),
  ).rejects.toMatchObject({ code: 'caption_style_locked' })
  const cueId = (await service.draftSnapshot(sessionId, runId))!.project
    .subtitles[0]!.id
  await expect(
    service.preview(sessionId, scope, [
      {
        type: 'updateSubtitle',
        subtitleId: cueId,
        style: { color: '#ff0000' },
      },
    ]),
  ).rejects.toMatchObject({ code: 'caption_style_locked' })
  const report = await service.review(sessionId, scope)
  await service.recordReviewFrames(sessionId, scope, report.targets)
  const delivery = {
    summary: '精剪完成',
    bookmarks: [],
    checkedTimes: report.targets,
  }
  await expect(
    service.finish(sessionId, scope, {
      ...delivery,
      captionChecks: [{ time: 0.5, result: 'clear' }],
    }),
  ).rejects.toMatchObject({ code: 'caption_frames_not_reviewed' })
  await service.recordReviewFrames(sessionId, scope, [0.5])
  await expect(
    service.finish(sessionId, scope, {
      ...delivery,
      captionChecks: [{ time: 0.5, result: 'blocked', note: '遮挡操作图标' }],
    }),
  ).rejects.toMatchObject({ code: 'caption_occlusion' })
  expect((await service.status(sessionId))?.issues).toContainEqual(
    expect.objectContaining({
      code: 'caption_occlusion',
      start: 0.5,
      message: '遮挡操作图标',
    }),
  )
  await service.stage(sessionId, scope, 'repairing', [
    {
      type: 'setCaptionStyle',
      style: { fontSize: 56, color: '#ffffff', position: 'top' },
    },
  ])
  const corrected = {
    ...delivery,
    captionChecks: [{ time: 0.5, result: 'clear' as const }],
  }
  await expect(
    service.finish(sessionId, scope, corrected),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
  const next = await service.review(sessionId, scope)
  await service.recordReviewFrames(sessionId, scope, [...next.targets, 0.5])
  expect(
    await service.finish(sessionId, scope, {
      ...corrected,
      checkedTimes: next.targets,
    }),
  ).toMatchObject({ state: 'delivered' })
})

it('requires continuous source and current rendered coverage, preserving pages across reopen', async () => {
  const { options, sessionId, project } = await fixture(true)
  const active = { ...options, requireVisualCoverage: true }
  const service = new EditRunService(active)
  const { runId } = await service.create(sessionId, '全片去重录')
  const assetId = project.assets[0]!.id
  const source = await service.visualTarget(sessionId, recipient.scope, {
    from: 'source',
    assetId,
  })
  await service.recordVisualCoverage(
    sessionId,
    recipient.scope,
    source,
    1,
    2,
    1,
    2,
  )
  await expect(
    service.propose(sessionId, recipient.scope, treatment),
  ).rejects.toMatchObject({
    code: 'source_visual_coverage_required',
  })
  const resumed = new EditRunService(active)
  expect(
    (await resumed.draftSnapshot(sessionId, runId))?.coverage?.source[0],
  ).toMatchObject({
    readSeconds: 1,
    unread: [{ start: 0, end: 1 }],
  })
  await resumed.recordVisualCoverage(
    sessionId,
    recipient.scope,
    source,
    0,
    1,
    0,
    2,
    { noFrames: true },
  )
  expect(
    (await resumed.draftSnapshot(sessionId, runId))?.coverage?.source[0],
  ).toMatchObject({
    readSeconds: 1,
    unread: [],
    noPicture: [{ start: 0, end: 1 }],
  })
  await resumed.propose(sessionId, recipient.scope, treatment)
  await resumed.decide(sessionId, runId, 'allowed-once')
  await resumed.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId },
  ])
  await resumed.review(sessionId, recipient.scope)
  const first = await resumed.visualTarget(sessionId, recipient.scope, {
    from: 'draft',
  })
  await resumed.recordReviewFrames(
    sessionId,
    recipient.scope,
    [0.5],
    first.generation,
  )
  await resumed.recordVisualCoverage(
    sessionId,
    recipient.scope,
    first,
    0,
    2,
    0,
    2,
  )
  await resumed.stage(sessionId, recipient.scope, 'repairing', [
    { type: 'updateCanvas', background: '#ff00ff' },
  ])
  expect(
    await resumed.compactionState(sessionId, recipient.scope),
  ).toMatchObject({
    generation: first.generation + 1,
    draftRead: [],
    checkedFrames: [],
    sourceCoverage: [{ assetId, read: [[1, 2]], noPicture: [[0, 1]] }],
  })
  expect((await service.status(sessionId))?.previewPath).toBeUndefined()
  const { targets } = await resumed.review(sessionId, recipient.scope)
  await resumed.recordReviewFrames(sessionId, recipient.scope, targets)
  expect(
    await resumed.compactionState(sessionId, recipient.scope),
  ).toMatchObject({
    checkedFrames: [...targets].sort((a, b) => a - b),
    targets,
  })
  await expect(
    resumed.recordVisualCoverage(sessionId, recipient.scope, first, 0, 2, 0, 2),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  const delivery = { summary: '精剪', bookmarks: [], checkedTimes: targets }
  await expect(
    resumed.finish(sessionId, recipient.scope, delivery),
  ).rejects.toMatchObject({ code: 'draft_visual_coverage_required' })
  const latest = await resumed.visualTarget(sessionId, recipient.scope, {
    from: 'draft',
  })
  await resumed.recordVisualCoverage(
    sessionId,
    recipient.scope,
    latest,
    0,
    2,
    0,
    2,
  )
  expect(
    await resumed.finish(sessionId, recipient.scope, delivery),
  ).toMatchObject({ state: 'delivered' })
})

it('reports subtitle re-timing in final coordinates after several linked cuts', async () => {
  const { project } = await fixture()
  const source = applyDraftCommands(project, [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 8 },
    { type: 'addSubtitle', start: 4, end: 6, text: '跨剪口的原声' },
  ]).project
  const result = applyDraftCommands(source, [
    { type: 'rippleDeleteRange', start: 4.5, end: 5.5 },
    { type: 'rippleDeleteRange', start: 1, end: 2 },
  ])
  expect(result.retimeSubtitles).toEqual([{ start: 3, end: 4 }])
  expect(result.project.subtitles).toEqual([])
})

it('requests the exact unviewed source removed by a scoped repair', async () => {
  const { project } = await fixture(true)
  const assetId = project.assets[0]!.id
  const before = applyDraftCommands(project, [
    { type: 'addClip', assetId },
  ]).project
  const after = applyDraftCommands(before, [
    {
      type: 'replaceClipRanges',
      clipId: before.clips[0]!.id,
      ranges: [
        { sourceIn: 0, sourceOut: 0.5 },
        { sourceIn: 1, sourceOut: 2 },
      ],
    },
  ]).project
  expect(
    unreadSourceEdits(before, after, {
      local: true,
      source: {
        [assetId]: {
          duration: 2,
          ranges: [{ start: 0, end: 0.25 }],
          scope: [{ start: 0, end: 0.25 }],
        },
      },
    }),
  ).toEqual([{ assetId, name: 'screen.mp4', start: 0.5, end: 1 }])
})

it('publishes only the reviewed managed revision, retries a failed export and preserves the adopted film during a later task', async () => {
  const { projects, sessionId, project, service, root, options } =
    await fixture()
  const run = await service.create(sessionId, '全托管短片', 'new', true)
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, run.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  expect((await projects.inspect(sessionId)).project).toEqual(project)
  const render = vi.spyOn(options, 'review')
  const [review, retryReview] = await Promise.all([
    service.review(sessionId, recipient.scope),
    service.review(sessionId, recipient.scope),
  ])
  expect(render).toHaveBeenCalledTimes(1)
  expect(retryReview).toEqual(review)
  await service.recordReviewFrames(sessionId, recipient.scope, review.targets)
  const delivery = {
    summary: '已审片',
    bookmarks: [],
    checkedTimes: review.targets,
  }
  const exports = join(root, 'exports')
  await rm(exports, { recursive: true, force: true })
  await writeFile(exports, 'unrelated user file')
  await expect(
    service.finish(sessionId, recipient.scope, delivery),
  ).rejects.toThrow()
  expect((await projects.inspect(sessionId)).project).toEqual(project)
  await rm(exports)
  const published = await service.finish(sessionId, recipient.scope, delivery)
  expect(published).toMatchObject({
    state: 'delivered',
    revision: project.revision + 1,
    permission: 'managed',
  })
  expect(await readFile(join(root, published.exportPath!), 'utf8')).toEqual(
    'test review',
  )
  expect(await service.finish(sessionId, recipient.scope, delivery)).toEqual(
    published,
  )
  const reopened = new EditRunService(options)
  expect((await reopened.status(sessionId))?.adoptedFilm).toEqual({
    runId: run.runId,
    revision: published.revision,
    path: published.exportPath,
  })
  const next = await reopened.create(sessionId, '新的草稿', 'new', true)
  await reopened.action(sessionId, 'cancel', next.runId)
  expect((await reopened.status(sessionId))?.adoptedFilm?.runId).toBe(run.runId)
  await reopened.restore(sessionId, run.runId)
  expect((await projects.inspect(sessionId)).project.clips).toEqual(
    project.clips,
  )
  expect((await reopened.status(sessionId))?.adoptedFilm).toBeUndefined()
})

it('keeps concurrent user edits when managed adoption conflicts and restores the user version after explicit resolution', async () => {
  const { projects, sessionId, project, service } = await fixture()
  const run = await service.create(sessionId, '托管', 'new', true)
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, run.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const review = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, review.targets)
  const { project: userVersion } = await projects.mutate({
    sessionId,
    expectedRevision: project.revision,
    command: { type: 'addSubtitle', start: 0, end: 1, text: '手动字幕' },
  })
  const status = await service.finish(sessionId, recipient.scope, {
    summary: '托管成片',
    bookmarks: [],
    checkedTimes: review.targets,
  })
  expect(status).toMatchObject({ state: 'conflict', canAdopt: true })
  expect((await projects.inspect(sessionId)).project).toEqual(userVersion)
  expect((await service.status(sessionId))?.adoptedFilm).toBeUndefined()
  await service.adopt(sessionId, run.runId, userVersion.revision)
  expect((await service.status(sessionId))?.adoptedFilm?.runId).toBe(run.runId)
  await service.restore(sessionId, run.runId)
  expect((await projects.inspect(sessionId)).project.subtitles).toEqual(
    userVersion.subtitles,
  )
})

it('requires one treatment approval and commits a reviewed batch as one undo step', async () => {
  const { projects, sessionId, project, service, options } = await fixture()
  await service.create(sessionId, '自然剪辑')
  const commands = [
    { type: 'addClip' as const, assetId: project.assets[0]!.id, duration: 2 },
  ]
  await expect(
    service.stage(sessionId, recipient.scope, 'fine_cut', commands),
  ).rejects.toMatchObject({ code: 'treatment_not_approved' })
  const proposal = await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, proposal.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', commands)
  await expect(
    service.finish(sessionId, recipient.scope, {
      summary: '演示',
      bookmarks: [],
      checkedTimes: [0.5],
    }),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
  const { targets } = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, targets)
  const result = await service.finish(sessionId, recipient.scope, {
    summary: '演示',
    bookmarks: [],
    checkedTimes: targets,
  })
  expect(result).toMatchObject({
    state: 'delivered',
    revision: project.revision + 1,
    canRestore: true,
  })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
  const reopened = new EditRunService(options)
  await reopened.restore(sessionId)
  expect((await projects.inspect(sessionId)).project.clips).toEqual([])
})

it('reuses and delivers a reviewed speech-free cut without requesting an opted out transcript', async () => {
  const { options, sessionId, project } = await fixture()
  let audits = 0
  const service = new EditRunService({
    ...options,
    reviewSpeech: async () => {
      audits++
      throw Error('unexpected speech request')
    },
  })
  const proposal = await service.create(
    sessionId,
    '无口播，不用转写。保留原有音效。',
  )
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, proposal.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'fine_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const review = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, review.targets)
  expect(
    (await service.review(sessionId, recipient.scope)).checkedFrames,
  ).toEqual(review.targets)
  expect(
    await service.finish(sessionId, recipient.scope, {
      summary: '全片复看',
      bookmarks: [],
      checkedTimes: review.targets,
    }),
  ).toMatchObject({ state: 'delivered' })
  expect(audits).toBe(0)
})

it('blocks delivery when the rendered voice repeats, then accepts a new checked draft without another approval', async () => {
  const { options, projects, sessionId, project } = await fixture()
  let audits = 0
  const service = new EditRunService({
    ...options,
    ready: async () => ({
      ffmpegPath: '/ffmpeg',
      transcriptionProvider: 'fun-asr',
    }),
    reviewSpeech: async ({ provider, relativePath }) => {
      expect(relativePath).toMatch(/review-[12]\.mp4$/)
      audits++
      return {
        status: 'checked',
        provider,
        sentenceCount: 1,
        wordCount: audits === 1 ? 8 : 4,
        issues:
          audits === 1
            ? [
                {
                  code: 'speech_repeat',
                  severity: 'error',
                  start: 0.2,
                  end: 0.9,
                  message: '两次起句',
                  remove: { start: 0.2, end: 0.5 },
                },
              ]
            : [],
      }
    },
  })
  const proposal = await service.create(sessionId, '清理真实原声')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, proposal.runId, 'allowed-once')
  expect(await service.source(sessionId, recipient.scope)).toMatchObject({
    transcriptionProvider: 'fun-asr',
  })
  await service.stage(sessionId, recipient.scope, 'fine_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const rejected = await service.review(sessionId, recipient.scope)
  expect(rejected.issues[0]).toMatchObject({
    code: 'speech_repeat',
    remove: { start: 0.2, end: 0.5 },
  })
  await service.recordReviewFrames(sessionId, recipient.scope, rejected.targets)
  await expect(
    service.finish(sessionId, recipient.scope, {
      summary: '精剪',
      bookmarks: [],
      checkedTimes: rejected.targets,
    }),
  ).rejects.toMatchObject({ code: 'draft_review_failed' })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
  await service.stage(sessionId, recipient.scope, 'repairing', [
    { type: 'updateCanvas', background: '#123456' },
  ])
  const accepted = await service.review(sessionId, recipient.scope)
  expect(accepted.audio).toMatchObject({
    provider: 'fun-asr',
    status: 'checked',
  })
  await service.recordReviewFrames(sessionId, recipient.scope, accepted.targets)
  expect(
    await service.finish(sessionId, recipient.scope, {
      summary: '精剪',
      bookmarks: [],
      checkedTimes: accepted.targets,
    }),
  ).toMatchObject({ state: 'delivered' })
  expect(audits).toBe(2)
})

it('syncs staged edits live onto the timeline and finishes directly without an adopt step', async () => {
  const { projects, sessionId, project, service } = await fixture()
  await service.create(sessionId, '精剪')
  const proposal = await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, proposal.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const afterStage = await projects.inspect(sessionId)
  expect(afterStage.project.clips).toHaveLength(1)
  const { targets } = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, targets)
  const result = await service.finish(sessionId, recipient.scope, {
    summary: '已实时写入时间线',
    bookmarks: [],
    checkedTimes: targets,
  })
  expect(result).toMatchObject({
    state: 'delivered',
    canAdopt: false,
    canRestore: true,
    previewPath: expect.stringMatching(/\.mp4$/),
  })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
  await service.restore(sessionId)
  expect((await projects.inspect(sessionId)).project.clips).toEqual([])
})

async function approvedRun() {
  const setup = await fixture()
  const { project, projects, sessionId, service } = setup
  const { runId } = await service.create(sessionId, '保留用户手改')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const subtitle = async (expectedRevision: number, text: string) =>
    (
      await projects.mutate({
        sessionId,
        expectedRevision,
        command: {
          type: 'replaceSubtitles',
          cues: [{ start: 0, end: 2, text }],
        },
      })
    ).project
  const stage = () =>
    service.stage(sessionId, recipient.scope, 'fine_cut', [
      { type: 'updateCanvas', background: '#123456' },
    ])
  return { ...setup, runId, baseRevision: project.revision, stage, subtitle }
}

it('keeps the live edit and first staged candidate, and adopts only against the revision actually reviewed', async () => {
  const { projects, options, sessionId, runId, baseRevision, stage, subtitle } =
    await approvedRun()
  const live = await subtitle(baseRevision, '用户改的第一句')
  await expect(stage()).rejects.toMatchObject({ code: 'revision_conflict' })
  expect((await projects.inspect(sessionId)).project).toEqual(live)
  const reopened = new EditRunService(options)
  expect(await reopened.status(sessionId)).toMatchObject({
    state: 'conflict',
    canAdopt: true,
  })
  expect(await reopened.draftSnapshot(sessionId, runId)).toMatchObject({
    generation: 1,
    state: 'conflict',
    currentProject: live,
    project: { subtitles: [], canvas: { background: '#123456' } },
  })
  await expect(
    reopened.action(sessionId, 'adopt', runId),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  const editedAgain = await subtitle(live.revision, '用户又改了一次')
  await expect(
    reopened.action(sessionId, 'adopt', runId, live.revision),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  expect((await projects.inspect(sessionId)).project).toEqual(editedAgain)
  expect(
    await reopened.action(sessionId, 'adopt', runId, editedAgain.revision),
  ).toMatchObject({
    state: 'paused',
    canResume: true,
    revision: editedAgain.revision + 1,
  })
  expect((await projects.inspect(sessionId)).project).toMatchObject({
    subtitles: [],
    canvas: { background: '#123456' },
  })
  const undo = await projects.undo({
    sessionId,
    expectedRevision: editedAgain.revision + 1,
  })
  expect(undo.project.subtitles).toEqual(editedAgain.subtitles)
})

it('preserves a motion candidate when a user edits after a successful stage', async () => {
  const { service, projects, sessionId, runId, baseRevision, stage, subtitle } =
    await approvedRun()
  await stage()
  const live = await subtitle(baseRevision + 1, '用户新字幕')
  await expect(
    service.stageMotion(
      sessionId,
      recipient.scope,
      runId,
      1,
      {
        id: 'title',
        name: '标题',
        startFrame: 0,
        durationFrames: 30,
        sourceInFrame: 0,
        version: 1,
        mode: 'overlay',
        story: '标题',
        objects: [
          {
            id: 'label',
            name: '标题',
            html: '<b>标题</b>',
            draw: 'root.style.opacity = 1',
            markers: [],
            bounds: { x: 0, y: 0, width: 100, height: 100 },
          },
        ],
      },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  expect((await projects.inspect(sessionId)).project).toEqual(live)
  expect(await service.draftSnapshot(sessionId, runId)).toMatchObject({
    generation: 2,
    state: 'conflict',
    project: { motionScenes: [{ id: 'title' }] },
  })
})

it('keeps a reviewed delivery on conflict and restores the pre-adoption user timeline', async () => {
  const {
    service,
    projects,
    sessionId,
    project,
    runId,
    baseRevision,
    subtitle,
  } = await approvedRun()
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const { targets } = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, targets)
  const live = await subtitle(baseRevision + 1, '保留这版')
  const delivery = await service.finish(sessionId, recipient.scope, {
    summary: '成片',
    bookmarks: [],
    checkedTimes: targets,
  })
  expect(delivery).toMatchObject({
    state: 'conflict',
    canAdopt: true,
    previewPath: expect.stringMatching(/mp4$/),
  })
  expect((await projects.inspect(sessionId)).project).toEqual(live)
  expect(
    await service.action(sessionId, 'adopt', runId, live.revision),
  ).toMatchObject({ state: 'delivered', canRestore: true })
  await service.restore(sessionId, runId)
  expect((await projects.inspect(sessionId)).project.subtitles).toEqual(
    live.subtitles,
  )
})

it('stops restart before launching a worker when a user has edited after an acknowledged stage', async () => {
  const {
    service,
    options,
    projects,
    sessionId,
    baseRevision,
    stage,
    subtitle,
  } = await approvedRun()
  await stage()
  const live = await subtitle(baseRevision + 1, '重启之前的手改')
  const turn = vi.fn(options.turn)
  const reopened = new EditRunService({ ...options, turn })
  expect(await reopened.status(sessionId)).toMatchObject({
    state: 'conflict',
    canAdopt: true,
  })
  expect(turn).not.toHaveBeenCalled()
  expect((await projects.inspect(sessionId)).project).toEqual(live)
  service.dispose()
})

it.each(['before', 'after', 'unrelated-identical'] as const)(
  'recovers the stage across a crash %s the timeline write using its commit identity and saved candidate',
  async (at) => {
    const {
      service,
      options,
      projects,
      sessionId,
      runId,
      baseRevision,
      stage,
    } = await approvedRun()
    const commit = projects.commitEditDraft.bind(projects)
    const crash = vi
      .spyOn(projects, 'commitEditDraft')
      .mockImplementationOnce(async (input) => {
        if (at === 'after') await commit(input)
        throw new Error('interrupted at timeline write')
      })
    try {
      await expect(stage()).rejects.toThrow('interrupted')
    } finally {
      crash.mockRestore()
    }
    if (at === 'unrelated-identical')
      await projects.mutate({
        sessionId,
        expectedRevision: baseRevision,
        command: { type: 'updateCanvas', background: '#123456' },
      })
    const reopened = new EditRunService({
      ...options,
      turn: async () => new Promise(() => {}),
    })
    try {
      expect(await reopened.status(sessionId)).toMatchObject(
        at === 'unrelated-identical'
          ? { state: 'conflict', canAdopt: true }
          : { state: 'fine_cut', revision: baseRevision + 1 },
      )
      expect(await reopened.draftSnapshot(sessionId, runId)).toMatchObject({
        generation: 1,
        project: { canvas: { background: '#123456' } },
      })
      expect((await projects.inspect(sessionId)).project).toMatchObject({
        revision: baseRevision + 1,
        canvas: { background: '#123456' },
      })
    } finally {
      reopened.dispose()
      service.dispose()
    }
  },
)

it('rejects adopting when the live revision changes between the review check and the locked write', async () => {
  const { service, projects, sessionId, runId, baseRevision, subtitle, stage } =
    await approvedRun()
  const reviewed = await subtitle(baseRevision, '比较时的字幕')
  await expect(stage()).rejects.toMatchObject({ code: 'revision_conflict' })
  const write = projects.commitEditDraft.bind(projects)
  const interleaved = vi
    .spyOn(projects, 'commitEditDraft')
    .mockImplementationOnce(async (input) => {
      await subtitle(reviewed.revision, '点击采用后的另一处手改')
      return write(input)
    })
  try {
    await expect(
      service.action(sessionId, 'adopt', runId, reviewed.revision),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
  } finally {
    interleaved.mockRestore()
  }
  expect((await projects.inspect(sessionId)).project).toMatchObject({
    revision: reviewed.revision + 1,
    subtitles: [{ text: '点击采用后的另一处手改' }],
  })
  expect(await service.status(sessionId)).toMatchObject({
    state: 'conflict',
    canAdopt: true,
  })
})

it('requires fresh review evidence when recovering a delivery interrupted before its timeline check', async () => {
  const { service, projects, options, sessionId, project, runId } =
    await approvedRun()
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const { targets } = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, targets)
  const media = await service.reviewedPath(sessionId, recipient.scope)
  const crash = vi
    .spyOn(projects, 'commitEditDraft')
    .mockRejectedValueOnce(new Error('crashed before confirming delivery'))
  try {
    await expect(
      service.finish(sessionId, recipient.scope, {
        summary: '已复检',
        bookmarks: [],
        checkedTimes: targets,
      }),
    ).rejects.toThrow('crashed')
  } finally {
    crash.mockRestore()
  }
  await writeFile(media.path, 'externally changed preview')
  const reopened = new EditRunService(options)
  expect(await reopened.status(sessionId)).toMatchObject({
    runId,
    state: 'paused',
    canResume: true,
  })
  expect((await projects.inspect(sessionId)).project.revision).toBe(
    project.revision + 1,
  )
})

it('allows revision of a declined treatment before any write approval', async () => {
  const { projects, sessionId, project, service } = await fixture()
  const briefPath = join(
    (await projects.inspect(sessionId)).projectPath,
    'editing-brief.md',
  )
  const started = await service.create(sessionId, '保留演示步骤')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, started.runId, 'rejected')
  await expect(readFile(briefPath, 'utf8')).rejects.toMatchObject({
    code: 'ENOENT',
  })
  await expect(
    service.propose(sessionId, recipient.scope, treatment),
  ).rejects.toMatchObject({ code: 'edit_run_wrong_stage' })
  expect(
    await service.create(sessionId, '加入一个安装前提', 'revise_treatment'),
  ).toMatchObject({ runId: started.runId, state: 'analyzing' })
  const revised = { ...treatment, mustKeep: ['安装前提', '关键操作'] }
  await service.propose(sessionId, recipient.scope, revised)
  await service.decide(sessionId, started.runId, 'allowed-once')
  expect(await service.status(sessionId)).toMatchObject({
    state: 'rough_cut',
    treatment: revised,
  })
  expect(await readFile(briefPath, 'utf8')).toContain('安装前提')
  await expect(
    service.source(sessionId, recipient.scope),
  ).resolves.toMatchObject({
    editingBrief: {
      revision: 1,
      markdown: expect.stringContaining('安装前提'),
    },
  })
  expect((await projects.inspect(sessionId)).project).toEqual(project)
})

it('recovers the unsigned proposal after an interrupted review or feedback turn', async () => {
  const { options, sessionId, service } = await fixture()
  const { runId } = await service.create(sessionId, '整理口播')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.reviseProposal(sessionId, runId, '节奏再快些')
  await service.pauseForTranscription(sessionId, '中断后恢复')
  const reopened = new EditRunService(options)
  expect(
    await reopened.create(sessionId, '采用反馈重提', 'revise_treatment'),
  ).toMatchObject({
    runId,
    state: 'analyzing',
    treatment,
  })
  await expect(
    reopened.stage(sessionId, recipient.scope, 'rough_cut', []),
  ).rejects.toMatchObject({ code: 'treatment_not_approved' })
})

it('requires observed project sources and keeps user corrections with their provenance on reopen', async () => {
  const { options, sessionId, project } = await fixture()
  const service = new EditRunService({ ...options, inventory: async () => [] })
  const { runId } = await service.create(sessionId, '这是安装界面')
  const assetId = project.assets[0]!.id
  const scope = recipient.scope
  await expect(
    service.propose(sessionId, scope, treatment),
  ).rejects.toMatchObject({
    code: 'source_notes_required',
  })
  const note = {
    assetId,
    start: 0,
    end: 0,
    provenance: 'observed' as const,
    observation: '画面中存在一个系统弹窗。',
  }
  await expect(
    service.saveSourceNotes(sessionId, scope, [
      {
        ...note,
        evidence: [{ id: 'invented', kind: 'frame' }],
      },
    ]),
  ).rejects.toMatchObject({ code: 'source_note_evidence_required' })
  const evidence = await service.recordSourceEvidence(
    sessionId,
    scope,
    runId,
    assetId,
    [{ kind: 'frame', start: 0, end: 0 }],
  )
  await service.saveSourceNotes(sessionId, scope, [{ ...note, evidence }])
  await service.propose(sessionId, scope, treatment)
  await service.decide(sessionId, runId, 'rejected')
  await service.create(sessionId, '弹窗是在检查权限', 'revise_treatment')
  await service.saveSourceNotes(sessionId, scope, [
    {
      assetId,
      start: 0,
      end: 0,
      provenance: 'user-provided',
      userQuote: '弹窗是在检查权限',
      observation: '此处为权限检查界面。',
    },
  ])
  await expect(
    new EditRunService(options).readSourceNotes(sessionId, scope, {
      assetId,
      provenance: 'user-provided',
    }),
  ).resolves.toMatchObject({
    notes: [
      { observation: '此处为权限检查界面。', userQuote: '弹窗是在检查权限' },
    ],
  })
})

it('reloads the project brief, and updates only confirmed durable guidance', async () => {
  const { options, projects, sessionId, service } = await fixture()
  const scope = recipient.scope
  const path = join(
    (await projects.inspect(sessionId)).projectPath,
    'editing-brief.md',
  )
  const first = await service.create(sessionId, '开始制作')
  await service.propose(sessionId, scope, treatment)
  await service.decide(sessionId, first.runId, 'allowed-once')
  const saved = await readFile(path, 'utf8')
  await service.action(sessionId, 'cancel')
  const restarted = new EditRunService(options)
  const temporary = await restarted.create(sessionId, '这次加快一点')
  await expect(restarted.source(sessionId, scope)).resolves.toMatchObject({
    editingBrief: {
      revision: 1,
      markdown: expect.stringContaining(treatment.pacing),
    },
  })
  await restarted.propose(sessionId, scope, {
    ...treatment,
    pacing: '这次加快一点',
  })
  await restarted.decide(sessionId, temporary.runId, 'allowed-once')
  expect(await readFile(path, 'utf8')).toBe(saved)
  await restarted.action(sessionId, 'cancel')
  const update = await restarted.create(
    sessionId,
    '以后都保留操作结果出现后的停顿',
  )
  const proposed = await restarted.propose(sessionId, scope, {
    ...treatment,
    projectBrief: {
      goal: '完整展示操作',
      mustKeep: ['操作结果'],
      cutRules: '剪掉重录，保留完整操作',
      pacing: '保留操作结果出现后的停顿',
      picture: '展示实际录屏',
      audio: '保留原声',
      captions: '沿用工程样式',
    },
  })
  expect(proposed.editingBriefChange).toMatchObject({ revision: 2 })
  expect(await readFile(path, 'utf8')).toBe(saved)
  await restarted.decide(sessionId, update.runId, 'allowed-once')
  expect(await readFile(path, 'utf8')).toContain('保留操作结果出现后的停顿')
})

it('selects an already imported source by path and blocks expanding the approved source scope', async () => {
  const { options, projects, sessionId, project, resourceLibrary } =
    await fixture()
  const scope = recipient.scope
  const root = (await projects.inspect(sessionId)).projectPath
  const another = join(root, 'b.png')
  await writeFile(another, 'second source')
  const { project: withBoth } = await projects.importAssets({
    sessionId,
    sourcePaths: [another],
  })
  const source = project.assets[0]!
  const other = withBoth.assets.find(({ id }) => id !== source.id)!
  const service = new EditRunService({
    ...options,
    inventory: discoverWorkspaceMedia,
  })
  const { runId } = await service.create(sessionId, `使用素材：${source.path}`)
  expect((await service.source(sessionId, scope)).sourceAssetIds).toEqual([
    source.id,
  ])
  const evidence = await service.recordSourceEvidence(
    sessionId,
    scope,
    runId,
    source.id,
    [{ kind: 'frame', start: 0, end: 0 }],
  )
  await service.saveSourceNotes(sessionId, scope, [
    {
      assetId: source.id,
      start: 0,
      end: 0,
      provenance: 'observed',
      observation: '选定的静态素材。',
      evidence,
    },
  ])
  await service.propose(sessionId, scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const command = { type: 'addClip' as const, assetId: other.id, duration: 2 }
  await expect(
    service.preview(sessionId, scope, [command], 0),
  ).rejects.toMatchObject({ code: 'source_outside_edit_scope' })
  await expect(
    service.stage(sessionId, scope, 'rough_cut', [command], undefined, 0),
  ).rejects.toMatchObject({ code: 'source_outside_edit_scope' })
  // An opted-in library original is an ingredient of this approved run, even with a limited initial source scope.
  const image = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/6X8AAAAASUVORK5CYII=',
    'base64',
  )
  const origin = join(root, 'ingredient.png')
  await writeFile(origin, image)
  const resource = await resourceLibrary.importOriginal({
    kind: 'image',
    name: '纹理部件',
    purpose: '叠加纹理',
    originalPath: origin,
    expectedSha256: createHash('sha256').update(image).digest('hex'),
    source: {
      assetId: 'generated-image',
      projectId: 'origin',
      projectName: '上一个工程',
    },
  })
  const target = await service.generationTarget(sessionId, scope, true)
  const registered = await service.commitGeneratedAsset(
    sessionId,
    target!,
    (revision) =>
      projects.addLibraryAsset({
        sessionId,
        expectedRevision: revision!,
        resourceId: resource.id,
        source: 'agent-edit',
      }),
  )
  const asset = registered.project.assets.find(
    (item) => item.libraryResourceId === resource.id,
  )!
  const staged = await service.stage(
    sessionId,
    scope,
    'rough_cut',
    [{ type: 'addClip', assetId: asset.id, duration: 1 }],
    undefined,
    0,
  )
  expect(staged.clips.some((item) => item.assetId === asset.id)).toBe(true)
})

it('recovers an authorized brief after interruption before final run state is written', async () => {
  const { options, projects, sessionId, service } = await fixture()
  const scope = recipient.scope
  const projectPath = (await projects.inspect(sessionId)).projectPath
  const { runId } = await service.create(sessionId, '开始制作')
  await service.propose(sessionId, scope, treatment)
  const save = atomic.writeJsonAtomic
  const intercepted = vi
    .spyOn(atomic, 'writeJsonAtomic')
    .mockImplementation(async (path, value, settings) => {
      if (
        path.endsWith('/run.json') &&
        (value as { body: string }).body.includes('"state":"rough_cut"')
      )
        throw new Error('interrupted after a confirmed brief was written')
      await save(path, value, settings)
    })
  try {
    await expect(
      service.decide(sessionId, runId, 'allowed-once'),
    ).rejects.toThrow('interrupted')
    expect(
      await readFile(join(projectPath, 'editing-brief.md'), 'utf8'),
    ).toContain(treatment.summary)
  } finally {
    intercepted.mockRestore()
  }
  const reopened = new EditRunService(options)
  await expect(reopened.status(sessionId)).resolves.toMatchObject({
    runId,
    editingBriefRevision: 1,
    state: 'rough_cut',
  })
})

it('rerenders a removed review artifact and requires reviewing new frames before delivery', async () => {
  const { projects, sessionId, project, service } = await fixture()
  const started = await service.create(sessionId, '复检草稿')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, started.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const first = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, first.targets)
  const { path } = await service.reviewedPath(sessionId, recipient.scope)
  await rm(path)
  const delivery = {
    summary: '草稿',
    bookmarks: [],
    checkedTimes: first.targets,
  }
  await expect(
    service.finish(sessionId, recipient.scope, delivery),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
  expect(await service.review(sessionId, recipient.scope)).toMatchObject({
    attempts: first.attempts,
    checkedFrames: [],
  })
  expect(await readFile(path, 'utf8')).toBe('test review')
  await expect(
    service.finish(sessionId, recipient.scope, delivery),
  ).rejects.toMatchObject({ code: 'draft_frames_not_reviewed' })
})

it('preserves an old job from another installation without recovering its authorization', async () => {
  const { sessionId, service, options } = await fixture()
  const original = await service.create(sessionId, '以前的任务')
  const { projectPath } = await options.projects.inspect(sessionId)
  const oldRecord = join(
    projectPath,
    '.cutroom',
    'precision',
    original.runId,
    'run.json',
  )
  const priorBytes = await readFile(oldRecord)
  const foreign = new EditRunService({
    ...options,
    stateRoot: join(projectPath, 'different-install'),
  })
  await expect(foreign.status(sessionId)).rejects.toMatchObject({
    code: 'edit_run_invalid',
  })
  expect(await foreign.motionTarget(sessionId, recipient.scope)).toBeNull()
  const write = vi.fn(async () => 'live')
  await expect(foreign.withLiveMotionTarget(sessionId, write)).resolves.toBe(
    'live',
  )
  await expect(
    foreign.motionTarget(sessionId, recipient.scope, true),
  ).rejects.toMatchObject({ code: 'edit_run_invalid' })
  await expect(
    foreign.draftSnapshot(sessionId, original.runId),
  ).rejects.toMatchObject({ code: 'edit_run_invalid' })
  const restarted = await foreign.create(sessionId, '新任务')
  await expect(
    foreign.withLiveMotionTarget(sessionId, write),
  ).rejects.toMatchObject({ code: 'motion_target_changed' })
  expect(write).toHaveBeenCalledTimes(1)
  expect(await readFile(oldRecord)).toEqual(priorBytes)
  expect(restarted.runId).not.toBe(original.runId)
  expect(await readFile(oldRecord, 'utf8')).toContain(original.runId)
  await expect(
    foreign.action(sessionId, 'cancel', original.runId),
  ).rejects.toMatchObject({ code: 'edit_run_wrong_stage' })
})

it('automatically resumes an approved, unfinished run from disk without another treatment', async () => {
  const { options, projects, sessionId, project, service } = await fixture()
  const initial = await service.create(sessionId, '续跑检查')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, initial.runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  let onCommit!: (revision: number) => void
  const committed = new Promise<number>((resolve) => {
    onCommit = resolve
  })
  const reopened = new EditRunService({
    ...options,
    turn: async (_id, prompt) => {
      expect(prompt).toContain('state=rough_cut; approved=true; generation=1')
      const { targets } = await reopened.review(sessionId, recipient.scope)
      await reopened.recordReviewFrames(sessionId, recipient.scope, targets)
      await reopened.finish(sessionId, recipient.scope, {
        summary: '完成续跑',
        bookmarks: [],
        checkedTimes: targets,
      })
      return { kind: 'completed', turnId: 'resumed', content: '' }
    },
    emit: (snapshot) => onCommit(snapshot.project.revision),
  })
  expect(await reopened.status(sessionId)).toMatchObject({
    runId: initial.runId,
    state: 'rough_cut',
  })
  expect(await committed).toBe(project.revision + 1)
  expect(await reopened.status(sessionId)).toMatchObject({
    state: 'delivered',
    runId: initial.runId,
  })
  expect((await projects.inspect(sessionId)).project.clips).toHaveLength(1)
})

it('reopens a signed review in a copied project and rejects changed source or review bytes', async () => {
  const { projects, sessionId, project, service, options } = await fixture()
  const { runId } = await service.create(sessionId, '复检已确认的素材')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  await service.review(sessionId, recipient.scope)
  const original = await service.reviewedPath(sessionId, recipient.scope)
  const copy = await mkdtemp(join(tmpdir(), 'precision-edit-copy-'))
  folders.push(copy)
  await cp(original.projectPath, copy, { recursive: true })
  await projects.open({ projectPath: copy })
  const reopened = new EditRunService(options)
  const moved = await reopened.reviewedPath(sessionId, recipient.scope)
  expect((await lstat(moved.path)).ino).not.toBe(
    (await lstat(original.path)).ino,
  )
  expect(moved.fingerprint).toMatch(/^sha256:[a-f0-9]{64}$/)
  const signed = await readFile(
    join(original.projectPath, '.cutroom/precision', runId, 'run.json'),
  )
  expect(
    await readFile(join(copy, '.cutroom/precision', runId, 'run.json')),
  ).toEqual(signed)
  expect((await reopened.source(sessionId, recipient.scope)).runId).toBe(runId)
  await writeFile(moved.path, 'fake review')
  await expect(
    reopened.reviewedPath(sessionId, recipient.scope),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
  await writeFile(join(copy, project.assets[0]!.path), 'changed media')
  await expect(
    reopened.source(sessionId, recipient.scope),
  ).rejects.toMatchObject({ code: 'draft_asset_changed' })
})

it('migrates an approved legacy run and its reviewed frames without changing the signed record or its authorization', async () => {
  const { projects, sessionId, project, service, options } = await fixture()
  const { runId } = await service.create(sessionId, '继续已批准的剪辑')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const reviewed = await service.review(sessionId, recipient.scope)
  await service.recordReviewFrames(sessionId, recipient.scope, reviewed.targets)
  const { projectPath } = await projects.inspect(sessionId)
  const old = join(projectPath, '.video-edit-agent')
  await rename(join(projectPath, '.cutroom'), old)
  const runDir = join(old, 'precision', runId)
  const file = join(runDir, 'run.json')
  const record = JSON.parse(await readFile(file, 'utf8'))
  const run = JSON.parse(record.body)
  const relative =
    '.video-edit-agent/precision/' +
    runId +
    '/review-' +
    run.generation +
    '.mp4'
  const info = await lstat(join(projectPath, relative), { bigint: true })
  run.review.fingerprint = JSON.stringify([
    relative,
    String(info.size),
    String(info.mtimeNs),
    String(info.ino),
  ])
  const key = Buffer.from(
    await readFile(join(options.stateRoot, 'precision-run.key'), 'utf8'),
    'hex',
  )
  const body = JSON.stringify(run)
  const bytes = JSON.stringify({
    body,
    signature: createHmac('sha256', key).update(body).digest('hex'),
  })
  await writeFile(file, bytes)
  await mkdir(join(projectPath, '.emperor/skills/cut'), { recursive: true })
  await writeFile(
    join(projectPath, '.emperor/skills/cut/SKILL.md'),
    'project skill',
  )
  await mkdir(join(old, 'preview-cache'))
  await writeFile(join(old, 'preview-cache/poster'), 'disposable')
  const foreign = 'precision/55555555-5555-4555-8555-555555555555'
  const foreignRecord = JSON.stringify({
    body,
    signature: 'from-another-profile',
  })
  await mkdir(join(old, foreign))
  await writeFile(join(old, foreign, 'run.json'), foreignRecord)
  const opened = await projects.open({ projectPath })
  expect(opened.readOnlyReason).toBeUndefined()
  expect(opened.editRunRecovery).toContain('1 条历史精剪记录')
  expect(await readFile(join(old, foreign, 'run.json'), 'utf8')).toBe(
    foreignRecord,
  )
  expect(
    await readFile(join(projectPath, '.cutroom', foreign, 'run.json'), 'utf8'),
  ).toBe(foreignRecord)
  expect(opened.sessionId).toBe(sessionId)
  expect(opened.project.clips).toHaveLength(1)
  expect(
    await readFile(join(projectPath, '.cutroom/skills/cut/SKILL.md'), 'utf8'),
  ).toBe('project skill')
  expect(await readFile(file, 'utf8')).toBe(bytes)
  expect(
    await readFile(
      join(projectPath, '.cutroom/precision', runId, 'run.json'),
      'utf8',
    ),
  ).toBe(bytes)
  await expect(
    lstat(join(projectPath, '.cutroom/preview-cache')),
  ).rejects.toMatchObject({ code: 'ENOENT' })
  const restored = new EditRunService(options)
  const media = await restored.reviewedPath(sessionId, recipient.scope)
  expect(media.relativePath).toBe(
    relative.replace('.video-edit-agent', '.cutroom'),
  )
  const contents = await readFile(media.path)
  await writeFile(media.path, 'changed review')
  await expect(
    restored.reviewedPath(sessionId, recipient.scope),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
  await writeFile(media.path, contents)
  expect(
    await restored.finish(sessionId, recipient.scope, {
      summary: '原审片',
      bookmarks: [],
      checkedTimes: reviewed.targets,
    }),
  ).toMatchObject({ state: 'delivered' })
  expect(await readFile(file, 'utf8')).toBe(bytes)
})

it('clamps minor duration rounding, pinpoints note errors, allows inference notes, and guides missing references', async () => {
  const { options, sessionId, project } = await fixture(true)
  const service = new EditRunService({
    ...options,
    requireVisualCoverage: true,
    inventory: async () => [],
  })
  const { runId } = await service.create(sessionId, '整片精剪')
  const assetId = project.assets[0]!.id
  const scope = recipient.scope

  await expect(
    service.reference(sessionId, scope, '.video-edit-agent/workspace.json'),
  ).rejects.toMatchObject({
    code: 'edit_reference_missing',
    message: expect.stringContaining('传 {}'),
  })

  await expect(
    service.saveSourceNotes(sessionId, scope, [
      {
        assetId,
        start: 0,
        end: 5,
        provenance: 'observed',
        observation: '超出时长太多',
      },
    ]),
  ).rejects.toMatchObject({
    code: 'source_note_range_invalid',
    message: expect.stringMatching(/notes\[0\].*2\.000s/),
  })

  await expect(
    service.saveSourceNotes(sessionId, scope, [
      {
        assetId,
        start: 0,
        end: 1.5,
        provenance: 'observed',
        observation: '错误回执',
        evidence: [{ id: 'missing-receipt-id', kind: 'frame' }],
      },
    ]),
  ).rejects.toMatchObject({
    code: 'source_note_evidence_required',
    message: expect.stringMatching(/notes\[0\].*missing-receipt-id/),
  })

  const evidence = await service.recordSourceEvidence(
    sessionId,
    scope,
    runId,
    assetId,
    [{ kind: 'frame', start: 0, end: 2 }],
  )
  // Minor rounding overshoot (2.2s vs actual 2.0s) is safely clamped to 2.0s;
  // inference notes do not require overlapping evidence.
  const saved = await service.saveSourceNotes(sessionId, scope, [
    {
      assetId,
      start: 0,
      end: 2.2,
      provenance: 'observed',
      observation: '完整镜头。',
      evidence,
    },
    {
      assetId,
      start: 0,
      end: 2,
      provenance: 'inference',
      observation: '镜头有轻度晃动，可作为备选。',
    },
  ])
  expect(saved[0]!.end).toBe(2)
  expect(saved[1]!.provenance).toBe('inference')
})

it('uses staged coverage on large multi-asset projects: proposes after sampling, blocks unviewed or excluded cuts at stage', async () => {
  const { options, projects, sessionId } = await fixture(true)
  const { projectPath: root } = await projects.inspect(sessionId)
  const extraPaths: string[] = []
  for (let index = 1; index <= 11; index++) {
    const file = join(root, `clip-${String(index).padStart(2, '0')}.mp4`)
    await writeFile(file, `fixture video ${index}`)
    extraPaths.push(file)
  }
  let { project } = await projects.importAssets({
    sessionId,
    sourcePaths: extraPaths,
  })
  for (const asset of project.assets.slice(1)) {
    ;({ project } = await projects.updateAssetMetadata({
      sessionId,
      assetId: asset.id,
      expectedRevision: project.revision,
      duration: 20,
      width: 160,
      height: 90,
    }))
  }
  const service = new EditRunService({
    ...options,
    requireVisualCoverage: true,
    inventory: async () => [],
  })
  const { runId } = await service.create(sessionId, '60秒精剪成片')
  const scope = recipient.scope
  const firstAsset = project.assets[0]!
  const secondAsset = project.assets[1]!
  const excludedAsset = project.assets[2]!

  const initialSource = await service.source(sessionId, scope)
  expect(initialSource.notesSummary).toMatchObject({
    totalRequired: 12,
    observedCount: 0,
    missingCount: 12,
    largeProject: true,
  })

  // Zero observed notes is still blocked and reports full missing count + asset IDs.
  await expect(
    service.propose(sessionId, scope, treatment),
  ).rejects.toMatchObject({
    code: 'source_notes_required',
    message: expect.stringMatching(new RegExp(`${firstAsset.id}.*共 12 项`)),
  })

  // Record one representative observed note — large project can now propose
  // without forcing 100% sequential 2fps reading of all 12 assets first.
  const firstEvidence = await service.recordSourceEvidence(
    sessionId,
    scope,
    runId,
    firstAsset.id,
    [{ kind: 'frame', start: 0, end: 2 }],
  )
  await service.saveSourceNotes(sessionId, scope, [
    {
      assetId: firstAsset.id,
      start: 0,
      end: 2,
      provenance: 'observed',
      observation: '开场代表镜头。',
      evidence: firstEvidence,
    },
  ])
  await service.propose(sessionId, scope, {
    ...treatment,
    excludedAssetIds: [excludedAsset.id],
  })
  await service.decide(sessionId, runId, 'allowed-once')

  // Staging an explicitly excluded asset is blocked.
  await expect(
    service.stage(sessionId, scope, 'rough_cut', [
      { type: 'addClip', assetId: excludedAsset.id, sourceIn: 0, sourceOut: 4 },
    ]),
  ).rejects.toMatchObject({
    code: 'source_outside_edit_scope',
    message: expect.stringContaining('被排除'),
  })

  // Staging an unviewed video interval is strictly blocked (never blind-cut).
  await expect(
    service.stage(sessionId, scope, 'rough_cut', [
      { type: 'addClip', assetId: secondAsset.id, sourceIn: 2, sourceOut: 6 },
    ]),
  ).rejects.toMatchObject({
    code: 'source_visual_coverage_required',
    message: expect.stringContaining(secondAsset.id),
  })

  // Once the staged interval is visually read and observed, staging succeeds.
  const target = await service.visualTarget(sessionId, scope, {
    from: 'source',
    assetId: secondAsset.id,
  })
  await service.recordVisualCoverage(sessionId, scope, target, 2, 6, 2, 6)
  const secondEvidence = await service.recordSourceEvidence(
    sessionId,
    scope,
    runId,
    secondAsset.id,
    [{ kind: 'frame', start: 2, end: 6 }],
  )
  await service.saveSourceNotes(sessionId, scope, [
    {
      assetId: secondAsset.id,
      start: 2,
      end: 6,
      provenance: 'observed',
      observation: '中段核心动作。',
      evidence: secondEvidence,
    },
  ])
  const staged = await service.stage(sessionId, scope, 'rough_cut', [
    { type: 'addClip', assetId: secondAsset.id, sourceIn: 2, sourceOut: 6 },
  ])
  expect(staged.generation).toBe(1)
  expect(staged.clipCount).toBe(1)
})

it('places an overlay through the precision preview, stage and workspace-read tools at the requested time', async () => {
  const { createPrecisionTools } = await import('./precision-tools')
  const { AttachmentStore } = await import('../attachments/store')
  const { VideoAnalysisService } = await import('./analysis/service')
  const { options, projects, service, sessionId, project } = await fixture()
  const assetId = project.assets[0]!.id
  await projects.mutate({
    sessionId,
    expectedRevision: project.revision,
    command: { type: 'addClip', assetId },
  })
  const { runId } = await service.create(
    sessionId,
    '在主画面第 1.5 秒叠加同一张图片，保留主轨原片。',
  )
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const tools = createPrecisionTools({
    runs: service,
    start: vi.fn(),
    reviewPlan: vi.fn(),
    attachments: new AttachmentStore(options.stateRoot),
    analysis: new VideoAnalysisService({ stateRoot: options.stateRoot }),
    recipient: () => recipient,
  })
  async function call(name: string, args: unknown) {
    const tool: import('../harness/tools/definition').ToolDefinition =
      tools.find((t) => t.name === name)!
    const input = tool.parse(args)
    return JSON.parse(
      String(
        await tool.execute(input, {
          callId: 'place',
          name,
          arguments: input,
          signal: new AbortController().signal,
          agent: {
            id: sessionId,
          } as import('../harness/session-handle').SessionHandle,
          deferContext: vi.fn(),
          concludeTurn: vi.fn(),
        }),
      ),
    )
  }
  const before = await call('video_analyze_workspace', {})
  const command = {
    type: 'addClip',
    placement: 'available',
    timelineStart: 1.5,
    duration: 1,
    assetId,
    trackId: before.clips[0].trackId,
  }
  const batch = { generation: before.generation, commands: [command] }
  const preview = await call('video_preview_edit', batch)
  expect(preview.tracks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ index: 1, kind: 'video' }),
    ]),
  )
  expect((await projects.inspect(sessionId)).project.tracks).toHaveLength(1)
  const staged = await call('video_stage_edit', {
    ...batch,
    phase: 'rough_cut',
  })
  const read = await call('video_analyze_workspace', {
    trackIds: [staged.tracks[1].id],
  })
  expect(read).toMatchObject({
    generation: before.generation + 1,
    clips: [{ trackName: '叠加 1', timelineRange: { start: 1.5, end: 2.5 } }],
  })
  expect((await projects.inspect(sessionId)).project.clips.at(-1)?.id).toBe(
    read.clips[0].id,
  )
})

it('coerces numeric strings in precision tool arguments while keeping pure number JSON Schema', async () => {
  const { createPrecisionTools } = await import('./precision-tools')
  const { VideoAnalysisService } = await import('./analysis/service')
  const { options } = await fixture(true)
  const tools = createPrecisionTools({
    runs: new EditRunService(options),
    analysis: new VideoAnalysisService({ stateRoot: options.stateRoot }),
    start: async () => {
      throw new Error('unused')
    },
    reviewPlan: async () => ({ kind: 'approved' }),
    attachments: {
      save: () => ({ id: 'a', mime: 'image/jpeg', size: 1 }),
    } as never,
    recipient: () => recipient,
  })
  const readVideo = tools.find((tool) => tool.name === 'video_read_video')!
  const readEvidence = tools.find(
    (tool) => tool.name === 'video_read_evidence',
  )!
  expect(
    (readVideo.parameters.properties as Record<string, { type?: string }>).end
      ?.type,
  ).toBe('number')
  expect(
    readVideo.parse({
      from: 'source',
      assetId: 'asset-1',
      start: '0',
      end: '8',
      fps: '4',
    }),
  ).toMatchObject({ start: 0, end: 8, fps: 4 })
  expect(
    readEvidence.parse({
      from: 'source',
      assetId: 'asset-1',
      times: ['0', '1.5'],
    }),
  ).toMatchObject({ times: [0, 1.5] })
})

it('auto-retires a stale unapproved paused run once the live timeline is directly edited while preserving revise_treatment when untouched', async () => {
  const { options, sessionId, projects } = await fixture()
  const service = new EditRunService(options)
  const created = await service.create(sessionId, '去掉口误')
  await service.propose(sessionId, recipient.scope, {
    summary: '保留主干',
    mustKeep: ['开头'],
    pacing: '紧凑',
    picture: '清晰',
  })
  // User rejects the proposal -> run enters paused, approved=false, generation=0
  const paused = await service.decide(sessionId, created.runId, 'denied')
  expect(paused.state).toBe('paused')
  expect(paused.furthestStage).toBe(2)

  // Before any live edit, status stays paused so revise_treatment still works
  const untouched = await service.status(sessionId)
  expect(untouched?.state).toBe('paused')
  expect(await service.draftSnapshot(sessionId)).not.toBeNull()

  // User edits the live project directly in chat (advances revision & changes timeline)
  const live = await projects.inspect(sessionId)
  await projects.mutate({
    sessionId,
    expectedRevision: live.project.revision,
    command: {
      type: 'replaceSubtitles',
      cues: [{ start: 0, end: 2, text: '直接对话剪辑生成的字幕' }],
    },
  })

  // Stale paused run auto-retires to cancelled and stops exposing stale draft coverage
  const retired = await service.status(sessionId)
  expect(retired?.state).toBe('cancelled')
  expect(await service.draftSnapshot(sessionId)).toBeNull()
  const restarted = new EditRunService(options)
  const revised = await restarted.create(
    sessionId,
    '加入新字幕并重提',
    'revise_treatment',
  )
  expect(revised).toMatchObject({
    state: 'analyzing',
    treatment: { summary: '保留主干' },
  })
  expect(revised.runId).not.toBe(created.runId)
  expect(
    (await restarted.source(sessionId, recipient.scope)).project.subtitles[0]
      ?.text,
  ).toBe('直接对话剪辑生成的字幕')
  await expect(
    restarted.stage(sessionId, recipient.scope, 'rough_cut', []),
  ).rejects.toMatchObject({ code: 'treatment_not_approved' })
})

it('audits a verified source retake on disk, invalidates the review, and rejects an old generation', async () => {
  const { service, sessionId, project, projects } = await fixture(true)
  const assetId = project.assets[0]!.id
  const { runId } = await service.create(sessionId, '保留完整原句')
  const before = { assetId, start: 0, end: 2, text: '那由于这个应用比较复杂' }
  await service.propose(sessionId, recipient.scope, {
    ...treatment,
    speechAnchors: [before],
  })
  const request = { runId, generation: 0, ...before, cleanStart: 0.8 }
  const words = [
    { start: 0, end: 0.7, text: '那由于这个硬要' },
    { start: 0.8, end: 2, text: before.text },
  ]
  await expect(
    service.adjustSpeechAnchor(sessionId, recipient.scope, request, words),
  ).rejects.toMatchObject({ code: 'treatment_not_approved' })
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId },
  ])
  const source = await service.source(sessionId, recipient.scope)
  const args = { ...request, generation: source.generation }
  await service.review(sessionId, recipient.scope)
  const { generation } = await service.adjustSpeechAnchor(
    sessionId,
    recipient.scope,
    args,
    words,
  )
  expect(generation).toBe(args.generation + 1)
  expect((await service.status(sessionId))?.previewPath).toBeUndefined()
  const receiptFile = join(
    (await projects.inspect(sessionId)).projectPath,
    '.cutroom/precision',
    runId,
    'run.json',
  )
  const receipt = JSON.parse(
    JSON.parse(await readFile(receiptFile, 'utf8')).body,
  )
  expect(receipt.anchorAdjustments).toMatchObject([
    { before, after: { ...before, start: 0.8 }, removedText: '那由于这个硬要' },
  ])
  await expect(
    service.adjustSpeechAnchor(sessionId, recipient.scope, args, words),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  await expect(
    service.finish(sessionId, recipient.scope, {
      summary: '复检',
      bookmarks: [],
      checkedTimes: [0],
    }),
  ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'skims a 32s source in one real contact sheet and resumes from the signed coverage on reopen',
  async () => {
    const { AttachmentStore } = await import('../attachments/store')
    const { VideoAnalysisService } = await import('./analysis/service')
    const { normalizeToolReturn } = await import('../harness/tools/definition')
    const { createPrecisionTools } = await import('./precision-tools')
    const { options, projects, sessionId, project } = await fixture(
      (source) => {
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'color=black:s=160x90:r=12:d=36,drawbox=c=white:t=fill:enable=between(t\\,13.9\\,14.1)',
          '-c:v',
          'libx264',
          source,
        ])
      },
    )
    const asset = project.assets[0]!
    const { project: current } = await projects.updateAssetMetadata({
      sessionId,
      assetId: asset.id,
      expectedRevision: project.revision,
      duration: 36,
      width: 160,
      height: 90,
    })
    const settings = {
      ...options,
      requireVisualCoverage: true,
      ready: async () => ({ ffmpegPath: 'ffmpeg' }),
    }
    const service = new EditRunService(settings)
    const { runId } = await service.create(sessionId, '粗看全片')
    const analysis = new VideoAnalysisService({ stateRoot: options.stateRoot })
    const attachments = new AttachmentStore(options.stateRoot)
    async function read(
      runs: EditRunService,
      mode: 'skim' | 'detail',
      range = {},
    ) {
      const tool: import('../harness/tools/definition').ToolDefinition =
        createPrecisionTools({
          runs,
          analysis,
          attachments,
          start: vi.fn(),
          reviewPlan: vi.fn(),
          recipient: () => recipient,
        }).find((item) => item.name === 'video_read_video')!
      const input = tool.parse({
        from: 'source',
        assetId: asset.id,
        mode,
        speech: false,
        ...range,
      })
      const { content } = normalizeToolReturn(
        await tool.execute(input, {
          callId: 'skim',
          name: tool.name,
          arguments: input,
          signal: new AbortController().signal,
          agent: {
            id: sessionId,
          } as import('../harness/session-handle').SessionHandle,
          deferContext: vi.fn(),
          concludeTurn: vi.fn(),
        }),
      )
      const metadata = content[0]!
      if (metadata.type !== 'text') throw new Error('missing video metadata')
      return {
        info: JSON.parse(metadata.text),
        images: content.filter((block) => block.type === 'image'),
      }
    }
    const first = await read(service, 'skim')
    expect(first.info).toMatchObject({
      mode: 'skim',
      fps: 0.25,
      nextStart: 32,
      page: { start: 0, end: 32 },
    })
    expect(first.images).toHaveLength(1)
    expect(first.images[0]?.recipientScope).toBe(recipient.scope)
    expect(
      first.info.sheets[0].times.some(
        (time: number) => time >= 13.9 && time <= 14.1,
      ),
    ).toBe(true)
    expect(first.info.sheets[0].times.length).toBeLessThanOrEqual(16)
    expect(
      await service.compactionState(sessionId, recipient.scope),
    ).toMatchObject({
      runId,
      generation: 0,
      revision: current.revision,
      sourceCoverage: [{ assetId: asset.id, read: [[0, 32]] }],
      checkedFrames: [],
    })
    expect(
      await service.compactionState(sessionId, 'changed-endpoint'),
    ).toBeUndefined()
    const reopened = new EditRunService(settings)
    const tail = await read(reopened, 'skim')
    expect(tail.info).toMatchObject({
      page: { start: 32, end: 36 },
      nextStart: null,
    })
    const done = await read(reopened, 'skim')
    expect(done.images).toHaveLength(0)
    expect(done.info).toMatchObject({ alreadyRead: true, nextStart: null })
    const detail = await read(reopened, 'detail', {
      start: 13,
      end: 15,
      fps: 4,
    })
    expect(detail.info).toMatchObject({
      mode: 'detail',
      fps: 4,
      page: { start: 13, end: 15 },
    })
    expect(detail.images.length).toBeGreaterThan(0)
    expect(
      await reopened.compactionState(sessionId, recipient.scope),
    ).toMatchObject({
      sourceCoverage: [{ assetId: asset.id, read: [[0, 36]] }],
    })
  },
  30_000,
)

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'stages master loudness in a precision run and reads the encoded loudness of its current mix',
  async () => {
    const { createPrecisionTools } = await import('./precision-tools')
    const { AttachmentStore } = await import('../attachments/store')
    const { VideoAnalysisService } = await import('./analysis/service')
    const { options, projects, service, sessionId, project } = await fixture(
      (source) => {
        execFileSync('ffmpeg', [
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'color=size=160x90:duration=2',
          '-f',
          'lavfi',
          '-i',
          'sine=f=500:d=2',
          '-c:v',
          'libx264',
          '-c:a',
          'aac',
          source,
        ])
      },
    )
    const asset = project.assets[0]!
    await projects.mutate({
      sessionId,
      expectedRevision: project.revision,
      command: { type: 'addClip', assetId: asset.id },
    })
    const { runId } = await service.create(
      sessionId,
      '请把整个工程设为 -21 LUFS、真峰值上限 -2 dBTP，回读成片测量。',
    )
    await service.propose(sessionId, recipient.scope, treatment)
    await service.decide(sessionId, runId, 'allowed-once')
    const tools = createPrecisionTools({
      runs: service,
      start: vi.fn(),
      reviewPlan: vi.fn(),
      attachments: new AttachmentStore(options.stateRoot),
      analysis: new VideoAnalysisService({ stateRoot: options.stateRoot }),
      recipient: () => recipient,
    })
    async function call(name: string, args: unknown) {
      const tool: import('../harness/tools/definition').ToolDefinition =
        tools.find((t) => t.name === name)!
      const input = tool.parse(args)
      return JSON.parse(
        String(
          await tool.execute(input, {
            callId: 'audio',
            name,
            arguments: input,
            signal: new AbortController().signal,
            agent: {
              id: sessionId,
            } as import('../harness/session-handle').SessionHandle,
            deferContext: vi.fn(),
            concludeTurn: vi.fn(),
          }),
        ),
      )
    }
    const before = await call('video_analyze_workspace', {})
    expect(before.masterLoudness.targetLufs).toBe(-18.1)
    const settings = { targetLufs: -21, truePeakDbtp: -2 }
    const batch = {
      generation: before.generation,
      commands: [{ type: 'setMasterLoudness', settings }],
    }
    expect((await call('video_preview_edit', batch)).masterLoudness).toEqual(
      settings,
    )
    const staged = await call('video_stage_edit', {
      ...batch,
      phase: 'rough_cut',
    })
    expect(staged.masterLoudness).toEqual(settings)
    expect(
      Math.abs(staged.masterAudio.encoded.integratedLufs + 21),
    ).toBeLessThan(0.5)
    expect(staged.masterAudio.encoded.truePeakDbtp).toBeLessThanOrEqual(-2)
    const read = await call('video_analyze_workspace', {
      measureMasterAudio: true,
    })
    expect(read.masterAudio).toEqual(staged.masterAudio)
    expect(read.masterLoudness).toEqual(settings)
  },
)

it('reuses the exact host-reviewed structural treatment after reopening a signed run and rejects a different draft', async () => {
  const { service, projects, options, project, sessionId } = await fixture(true)
  const assetId = project.assets[0]!.id
  const full = await projects.mutate({
    sessionId,
    expectedRevision: project.revision,
    command: { type: 'addClip', assetId },
  })
  const { runId } = await service.create(
    sessionId,
    '保留开场、步骤与结语，预演倒叙剪法',
  )
  const beats = [
    { assetId, sourceIn: 1, sourceOut: 2, summary: '结语前置' },
    { assetId, sourceIn: 0, sourceOut: 1, summary: '开场' },
  ]
  const proposed = { ...treatment, allowNonLinear: true, beats }
  const command = {
    type: 'assembleRoughCut' as const,
    allowNonLinear: true,
    beats: beats.map(({ assetId, sourceIn, sourceOut }) => ({
      assetId,
      sourceIn,
      sourceOut,
    })),
  }
  const report = await service.treatmentNarrative(
    sessionId,
    recipient.scope,
    proposed,
  )
  expect(report?.reasons).toContain('开场倒叙或段落调序')
  expect(report?.source).toMatchObject([
    {
      text: null,
      sourceStart: 0,
      sourceEnd: 2,
      audition: '#ve-source/' + assetId + '/0/2',
    },
  ])
  await service.propose(sessionId, recipient.scope, proposed)
  await service.decide(sessionId, runId, 'allowed-once', report!.proposalId)
  expect((await projects.inspect(sessionId)).project.revision).toBe(
    full.project.revision,
  )
  const reopened = new EditRunService(options)
  await expect(
    reopened.stage(
      sessionId,
      'another-recipient',
      'rough_cut',
      [command],
      undefined,
      0,
    ),
  ).rejects.toMatchObject({ code: 'edit_run_route_changed' })
  const altered = {
    ...command,
    beats: [{ ...command.beats[0]!, sourceIn: 1.15 }, command.beats[1]!],
  }
  await expect(
    reopened.stage(
      sessionId,
      recipient.scope,
      'rough_cut',
      [altered],
      undefined,
      0,
    ),
  ).rejects.toMatchObject({ code: 'narrative_preview_required' })
  expect(
    await reopened.stage(
      sessionId,
      recipient.scope,
      'rough_cut',
      [command],
      undefined,
      0,
    ),
  ).toMatchObject({ generation: 1 })
  await expect(
    reopened.stage(
      sessionId,
      recipient.scope,
      'rough_cut',
      [command],
      undefined,
      0,
    ),
  ).rejects.toMatchObject({ code: 'draft_generation_conflict' })
  expect(
    (await projects.inspect(sessionId)).project.clips.map((c) => c.sourceIn),
  ).toEqual([1, 0])
})

it('requires an actual precision preview and releases its session lock while the structural choice is pending', async () => {
  const { service, projects, project, sessionId } = await fixture(true)
  const assetId = project.assets[0]!.id
  await projects.mutate({
    sessionId,
    expectedRevision: project.revision,
    command: { type: 'addClip', assetId },
  })
  const { runId } = await service.create(sessionId, '重新编排实录')
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const command = {
    type: 'assembleRoughCut' as const,
    allowNonLinear: true,
    beats: [
      { assetId, sourceIn: 1, sourceOut: 2 },
      { assetId, sourceIn: 0, sourceOut: 1 },
    ],
  }
  const preview = await service.preview(
    sessionId,
    recipient.scope,
    [command],
    0,
  )
  const id = preview.narrativeReview!.proposalId
  await expect(
    service.stage(
      sessionId,
      recipient.scope,
      'rough_cut',
      [command],
      undefined,
      0,
      { id },
    ),
  ).rejects.toMatchObject({ code: 'narrative_confirmation_required' })
  const confirm = vi.fn(async () => {
    await service.stage(
      sessionId,
      recipient.scope,
      'fine_cut',
      [{ type: 'updateCanvas', background: '#123456' }],
      undefined,
      0,
    )
  })
  await expect(
    service.stage(
      sessionId,
      recipient.scope,
      'rough_cut',
      [command],
      undefined,
      0,
      { id, confirm },
    ),
  ).rejects.toMatchObject({ code: 'narrative_preview_required' })
  expect(confirm).toHaveBeenCalledTimes(1)
  expect((await projects.inspect(sessionId)).project.clips).toMatchObject([
    { sourceIn: 0, sourceOut: 2 },
  ])
})

it('records one-second coverage warnings for native footage in a full-coverage motion draft without claiming the film was static', async () => {
  const { projects, service, sessionId, project } = await fixture()
  await projects.setMotionEnabled({ sessionId, enabled: true })
  const { runId } = await service.create(sessionId, '解释流程，全片动效')
  await service.propose(sessionId, recipient.scope, {
    ...treatment,
    motionCoverage: 'full',
    motionPlan: ['从输入到结果'],
  })
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const report = await service.review(sessionId, recipient.scope)
  expect(report.motionContinuity).toMatchObject({
    checkedSeconds: 2,
    passed: false,
    failedSeconds: [0, 1],
    frameCounts: { uncovered: 60 },
  })
  expect(report.issues).toContainEqual(
    expect.objectContaining({
      code: 'high_motion_continuity',
      start: 0,
      end: 2,
      severity: 'warning',
    }),
  )
})

it('uses scoped scene inspection for highlight motion', async () => {
  const { projects, service, sessionId, project } = await fixture()
  await projects.setMotionEnabled({ sessionId, enabled: true })
  const { runId } = await service.create(
    sessionId,
    '只在指定位置制作高强度动效',
  )
  await service.propose(sessionId, recipient.scope, {
    ...treatment,
    motionCoverage: 'highlights',
    motionPlan: ['指定片头局部'],
  })
  await service.decide(sessionId, runId, 'allowed-once')
  await service.stage(sessionId, recipient.scope, 'rough_cut', [
    { type: 'addClip', assetId: project.assets[0]!.id, duration: 2 },
  ])
  const report = await service.review(sessionId, recipient.scope)
  expect(report.motionContinuity).toBeUndefined()
  expect(
    report.issues.some((issue) => issue.code === 'high_motion_continuity'),
  ).toBe(false)
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'keeps a proposed reference draft-scoped, verifies camera-only staging and rereads its ranges after reopen',
  async () => {
    const { createPrecisionTools } = await import('./precision-tools')
    const { AttachmentStore } = await import('../attachments/store')
    const { VideoAnalysisService } = await import('./analysis/service')
    const { options, projects, sessionId, project } = await fixture((file) =>
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=160x90:r=10:d=3',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        file,
      ]),
    )
    const { reviewEditDraft } = await import('./draft-review')
    const service = new EditRunService({
      ...options,
      ready: async () => ({ ffmpegPath: 'ffmpeg' }),
      review: reviewEditDraft,
    })
    const asset = project.assets[0]!
    const data = await projects.updateAssetMetadata({
      sessionId,
      assetId: asset.id,
      expectedRevision: project.revision,
      duration: 3,
      width: 160,
      height: 90,
    })
    await projects.mutate({
      sessionId,
      expectedRevision: data.project.revision,
      command: { type: 'addClip', assetId: asset.id },
    })
    const { runId } = await service.create(
      sessionId,
      '只借鉴参考片前半秒的推镜，保留字幕和原配色。',
      'new',
      true,
    )
    const plan = {
      referencePath: asset.path,
      timeRange: { start: 0, end: 0.5 },
      dimensions: ['camera'],
      targetScope: { start: 1, end: 2 },
      preservedElements: ['captions', 'palette'],
    }
    let approved = false
    const tools = createPrecisionTools({
      runs: service,
      start: vi.fn(),
      reviewPlan: async () => {
        const pending = await call('video_analyze_workspace', {})
        expect(pending.proposedReferencePlan).toEqual(plan)
        expect(pending.referencePlan).toBeNull()
        approved = true
        return { kind: 'approved' }
      },
      attachments: new AttachmentStore(options.stateRoot),
      analysis: new VideoAnalysisService({ stateRoot: options.stateRoot }),
      recipient: () => recipient,
    })
    async function call(name: string, args: unknown) {
      const tool: import('../harness/tools/definition').ToolDefinition =
        tools.find((t) => t.name === name)!
      const input = tool.parse(args)
      return JSON.parse(
        String(
          await tool.execute(input, {
            callId: 'reference',
            name,
            arguments: input,
            signal: new AbortController().signal,
            agent: {
              id: sessionId,
            } as import('../harness/session-handle').SessionHandle,
            deferContext: vi.fn(),
            concludeTurn: vi.fn(),
          }),
        ),
      )
    }
    const base = await call('video_analyze_workspace', {})
    expect(base.referenceVideos).toEqual([
      { assetId: asset.id, referencePath: asset.path, duration: 3 },
    ])
    await call('video_propose_treatment', { ...treatment, referencePlan: plan })
    expect(approved).toBe(true)
    const active = await call('video_analyze_workspace', {})
    expect(active.referencePlan).toEqual(plan)
    expect(active.generation).toBeGreaterThan(base.generation)
    const pose = {
      zoom: 1,
      focusX: 0.5,
      focusY: 0.5,
      tiltX: 0,
      tiltY: 0,
      rotation: 0,
    }
    const command = {
      type: 'addCameraClip',
      clip: {
        id: 'reference-push',
        target: { kind: 'main' },
        start: 1,
        end: 2,
        from: pose,
        to: { ...pose, zoom: 1.4 },
        enter: 1,
        exit: 0,
        easing: 'ease-in',
      },
    }
    const batch = {
      phase: 'fine_cut',
      generation: active.generation,
      commands: [command],
    }
    await expect(
      call('video_stage_edit', { ...batch, generation: base.generation }),
    ).rejects.toThrow()
    await expect(
      call('video_stage_edit', {
        ...batch,
        commands: [command, { type: 'updateCanvas', background: '#ffffff' }],
      }),
    ).rejects.toMatchObject({ code: 'edit_reference_scope' })
    await call('video_stage_edit', batch)
    const after = await call('video_analyze_workspace', {
      cameraIds: ['reference-push'],
      cameraTime: 1.5,
    })
    expect(after.referenceComparison).toEqual({
      reference: { assetId: asset.id, start: 0, end: 0.5 },
      target: { start: 1, end: 2 },
    })
    expect(after.captionStyle).toEqual(base.captionStyle)
    expect(after.canvas).toEqual(base.canvas)
    await expect(
      call('video_analyze_workspace', { compareReference: true }),
    ).rejects.toMatchObject({ code: 'draft_not_reviewed' })
    await service.review(sessionId, recipient.scope)
    const compare = tools.find((t) => t.name === 'video_analyze_workspace')!
    const args = compare.parse({ compareReference: true })
    const result = await compare.execute(args as never, {
      callId: 'compare',
      name: compare.name,
      arguments: args,
      signal: new AbortController().signal,
      agent: {
        id: sessionId,
      } as import('../harness/session-handle').SessionHandle,
      deferContext: vi.fn(),
      concludeTurn: vi.fn(),
    })
    expect(result).toMatchObject({
      content: [
        { type: 'text' },
        ...Array.from({ length: 6 }, () => ({ type: 'image' })),
      ],
    })
    const meta = JSON.parse(
      (result as { content: { text: string }[] }).content[0]!.text,
    )
    expect(meta.pairs).toEqual([
      { reference: 0, target: 1 },
      { reference: 0.25, target: 1.5 },
      { reference: 0.45, target: 1.9 },
    ])
    const restarted = await new EditRunService(options).source(
      sessionId,
      recipient.scope,
    )
    expect(restarted).toMatchObject({
      runId,
      generation: after.generation,
      project: { referencePlan: plan, cameraClips: [{ id: 'reference-push' }] },
    })
    const live = (await projects.inspect(sessionId)).project
    expect(live.referencePlan).toBeUndefined()
    expect(live.cameraClips ?? []).toEqual([])
  },
)

it.each([true, false])(
  'stages a production source with a guarded draft generation (managed=%s)',
  async (managed) => {
    const { service, projects, sessionId } = await fixture('empty')
    const run = await service.create(
      sessionId,
      '把制作源放入草稿，采用前不要改动原片',
      'new',
      managed,
    )
    await service.propose(sessionId, recipient.scope, treatment)
    await service.decide(sessionId, run.runId, 'allowed-once')
    const snapshot = await service.source(sessionId, recipient.scope)
    await mkdir(join(snapshot.projectPath, 'production'), { recursive: true })
    await writeFile(
      join(snapshot.projectPath, 'production', 'scene.html'),
      '<main>例子</main>',
    )
    const { runProduction } = await import('./production/service')
    const signal = new AbortController().signal
    const save = () =>
      runProduction(
        projects,
        snapshot,
        {
          kind: 'register',
          sourceId: 'demo',
          entry: 'scene.html',
          files: ['scene.html'],
          bindings: [],
          expectedRevision: snapshot.project.revision,
          engine: 'web',
          fps: 48,
          note: '演示稿',
        },
        signal,
        {
          preview: async () => {
            throw Error('Registration must not request a timeline review')
          },
          apply: (candidate) =>
            service.stageProduction(
              sessionId,
              recipient.scope,
              run.runId,
              snapshot.generation,
              candidate,
              signal,
            ),
        },
      )
    expect(await save()).toMatchObject({
      status: 'staged',
      generation: snapshot.generation + 1,
    })
    const next = await service.source(sessionId, recipient.scope)
    expect(next.project.production?.sources[0]?.entry).toBe('scene.html')
    expect(
      Boolean((await projects.inspect(sessionId)).project.production),
    ).toBe(!managed)
    await expect(save()).rejects.toMatchObject({
      code: 'draft_generation_conflict',
    })
  },
)

it('previews a structural production candidate and only stages the reviewed generation', async () => {
  const { service, projects, project, sessionId } = await fixture(true)
  const assetId = project.assets[0]!.id
  await projects.mutate({
    sessionId,
    expectedRevision: project.revision,
    command: { type: 'addClip', assetId },
  })
  const { runId } = await service.create(sessionId, '重新编排试片', 'new', true)
  await service.propose(sessionId, recipient.scope, treatment)
  await service.decide(sessionId, runId, 'allowed-once')
  const original = await service.source(sessionId, recipient.scope)
  const { emptyProduction } = await import('./production/schema')
  const candidate = (start: number) => ({
    ...applyDraftCommands(original.project, [
      {
        type: 'assembleRoughCut',
        allowNonLinear: true,
        beats: [
          { assetId, sourceIn: start, sourceOut: 2 },
          { assetId, sourceIn: 0, sourceOut: 1 },
        ],
      },
    ]).project,
    production: emptyProduction(),
  })
  const send = (
    draft: ReturnType<typeof candidate>,
    review?: import('./production/staging').ProductionReviewOptions,
  ) =>
    service.stageProduction(
      sessionId,
      recipient.scope,
      runId,
      original.generation,
      draft,
      new AbortController().signal,
      review,
    )
  const proposal = candidate(1)
  const preview = await send(proposal, { preview: true })
  const id = preview.narrativeReview!.proposalId
  expect(preview.narrativeReview?.reasons).toContain('开场倒叙或段落调序')
  expect((await service.source(sessionId, recipient.scope)).generation).toBe(
    original.generation,
  )
  const confirm = vi.fn(async () => {})
  await expect(send(proposal)).rejects.toMatchObject({
    code: 'narrative_preview_required',
  })
  await expect(send(candidate(1.2), { id, confirm })).rejects.toMatchObject({
    code: 'narrative_preview_required',
  })
  expect(confirm).not.toHaveBeenCalled()
  await expect(send(proposal, { id })).rejects.toMatchObject({
    code: 'narrative_confirmation_required',
  })
  expect((await send(proposal, { id, confirm })).generation).toBe(
    original.generation + 1,
  )
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(
    (await service.source(sessionId, recipient.scope)).project.clips.map(
      (c) => c.sourceIn,
    ),
  ).toEqual([1, 0])
  expect((await projects.inspect(sessionId)).project.clips).toMatchObject([
    { sourceIn: 0, sourceOut: 2 },
  ])
  await expect(send(proposal, { id, confirm })).rejects.toMatchObject({
    code: 'draft_generation_conflict',
  })
})
