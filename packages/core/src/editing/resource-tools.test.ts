import { projectOperation } from './mcp-operation'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, realpath, rm, lstat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { ResourceLibraryScan } from '../media/resource-library-scan'
import { ResourceCandidates } from '../media/resource-candidates'
import { readReceiptMedia } from './review/receipts-read'
import { childDelivery } from './review/receipts'
import { active, loadTasks } from './review/tasks'
import { checkObjects } from './review/objects'
import { createResourceTools, reviewOriginalPath } from './resource-tools'
import { VideoProjectService, type VideoProjectSession } from './index'
import type { VideoProjectToolDeps } from './project-tool-types'
import type { ToolRunContext } from '../harness/tools/definition'
import { findExecutable } from './analysis/paths'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  )
})
async function setup() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-resource-agent-')),
  )
  roots.push(root)
  const lib = new GeneratedResourceLibrary(join(root, 'library'))
  const candidates = new ResourceCandidates(root, lib)
  const sessions = new Map<string, VideoProjectSession>()
  const service = new VideoProjectService({
    resourceLibrary: lib,
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (project_path, title) => {
      const session = {
        id: 's' + sessions.size,
        mode: 'build',
        project_path,
        title,
      }
      sessions.set(session.id, session)
      return session
    },
    grantPreview: ({ file }) => file,
  })
  const projects = []
  for (const path of ['alpha', 'beta']) {
    await mkdir(join(root, path))
    projects.push(
      await service.open({ projectPath: join(root, path), initialize: true }),
    )
  }
  let round = 0
  const sound = vi.fn(async () => {
    const file = join(root, 'provider-' + round + '.wav')
    execFileSync(findExecutable('ffmpeg')!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=f=' + String(260 + round++ * 100) + ':d=0.8',
      file,
    ])
    return {
      ok: true,
      savedPath: file,
      provider: 'volcengine_seed_audio',
      model: 'test',
      requestId: 'request-' + round,
      duration: 0.8,
    }
  })
  const approval = vi.fn(async () => 'allowed-once')
  const deps = {
    resourceLibrary: lib,
    resourceScan: new ResourceLibraryScan(root, lib, service, async () => []),
    resourceCandidates: candidates,
    service,
    soundGenerator: { testSynthesize: sound },
    approval: { request: approval },
    emit: () => {},
  } as unknown as VideoProjectToolDeps
  const tools = createResourceTools(deps)
  async function run(
    name: string,
    sessionId: string,
    args: Record<string, unknown>,
  ) {
    const tool = tools.find((t) => t.name === 'video_resource_' + name)!
    const ctx = {
      agent: { session: { id: sessionId } },
      callId: 'call',
      name: tool.name,
      signal: new AbortController().signal,
    } as ToolRunContext
    const execute = (params: Record<string, unknown>, externalScope: string) =>
      projectOperation.run(
        { source: 'external_mcp', externalScope, sessionId } as never,
        () => tool.execute(params, ctx),
      )
    let result = await execute(args, 'host/main')
    if (
      typeof result === 'string' &&
      JSON.parse(result).status === 'awaiting_independent'
    ) {
      const { checkId, sha256 } = JSON.parse(result)
      const review = {
        sha256,
        verdict: 'passed',
        evidence: '子会话独立检查原件',
        reusable: true,
      }
      const input = { independentCheck: { checkId, review } }
      await expect(execute(input, 'host/main')).rejects.toThrow()
      await expect(execute(input, 'host/review/main')).rejects.toThrow()
      await expect(execute(input, 'other/review/child')).rejects.toThrow()
      await expect(
        execute(
          {
            independentCheck: {
              checkId,
              review: { ...review, sha256: 'f'.repeat(64) },
            },
          },
          'host/review/child',
        ),
      ).rejects.toThrow()
      await expect(execute(input, 'host/review/child')).rejects.toThrow(/凭据/)
      const snapshot = await service.inspect(sessionId)
      const task = active(await loadTasks(snapshot))!
      const grant = {
        taskId: task.taskId,
        epoch: task.epoch,
        projectId: snapshot.project.projectId,
        subjectId: checkId,
        sha256,
        childSession: 'child',
        current: () => true,
      }
      await projectOperation.run(
        {
          source: 'external_mcp',
          externalScope: 'host/review/child',
          externalCurrent: () => true,
          sessionId,
        } as never,
        async () => {
          const blocks: import('./review/receipts').ReviewBlock[] = []
          await childDelivery.run({ grant, blocks }, async () => {
            const read = async (
              action: 'claim' | 'read' | 'confirm',
              received?: string[],
            ) => {
              const result = await readReceiptMedia(
                snapshot,
                { subjectId: checkId, sha256, action, window: 0, received },
                ctx.signal,
                (a) => reviewOriginalPath(deps, snapshot.project.projectId, a),
              )
              return JSON.parse((result.content[0] as { text: string }).text)
            }
            await read('claim')
            const { challenge } = await read('read')
            expect(blocks.length).toBeGreaterThan(0)
            await read(
              'confirm',
              blocks.map((b) =>
                createHash('sha256')
                  .update(challenge)
                  .update(Buffer.from(b.data, 'base64'))
                  .digest('hex'),
              ),
            )
          })
        },
      )
      const receipt = JSON.parse(
        String(await execute(input, 'host/review/child')),
      )
      expect(receipt).toEqual({ status: 'passed', checkId, archived: true })
      // A case is automatically published from the original request. The
      // reviewer receives only a receipt and can't expose the pilot as stock.
      if (args.caseStudy) {
        const { listCases } = await import('./reuse/cases')
        expect(listCases(lib.reuseRoot)).toHaveLength(1)
      }
      expect(lib.search().some((item) => item.id === sha256)).toBe(
        !args.caseStudy,
      )
      result = await execute(args, 'host/main')
    }
    if (typeof result !== 'string') throw new Error('expected JSON')
    return JSON.parse(result)
  }
  return {
    root,
    lib,
    candidates,
    projects,
    sound,
    approval,
    run,
    service,
    deps,
  }
}
it.skipIf(!findExecutable('ffmpeg'))(
  'keeps alternatives private, adopts one, reuses without a provider and protects other projects from edits or deletion',
  async () => {
    const { root, lib, projects, sound, approval, run, service } = await setup()
    const [a, b] = projects.map((p) => p.sessionId) as [string, string]
    const args = {
      kind: 'audio',
      name: '木门轻敲',
      prompt: 'two wooden knocks',
      purpose: '门窗动作',
      libraryQuery: '木门轻敲',
      candidateOnly: true,
    }
    const one = await run('generate', a, { ...args, candidateKey: 'one' })
    const two = await run('generate', a, { ...args, candidateKey: 'two' })
    expect(await run('generate', a, { ...args, candidateKey: 'one' })).toEqual(
      one,
    )
    expect(sound).toHaveBeenCalledTimes(2)
    expect(lib.search()).toHaveLength(0)
    const selected = await run('use', a, { candidateId: one.candidateId })
    expect(lib.search()).toHaveLength(1)
    const lookup = {
      mode: 'discover',
      intent: { goal: '木门轻敲', kinds: ['audio'] },
    }
    const blocked = await run('search', b, lookup)
    expect(blocked.pending[0].access).toBe('needs_review')
    expect(blocked.hits).toEqual([])
    expect(blocked.reviewJobs[0].action).toBe('review_original')
    await expect(
      run('use', b, {
        mode: 'audition',
        queryId: blocked.queryId,
        refs: [blocked.pending[0].ref],
        expectedRevision: projects[1]!.project.revision,
        requestId: 'denied',
      }),
    ).rejects.toMatchObject({ code: 'resource_review_required' })
    expect(
      (await run('generate', b, { ...args, candidateOnly: false })).status,
    ).toBe('review_matches')
    await run('collect', a, {
      resourceId: selected.resourceId,
      review: {
        sha256: selected.resourceId,
        verdict: 'passed',
        reusable: true,
        evidence: '两声敲门清楚，尾音完整，无人声',
      },
    })
    const ok = await run('search', b, lookup)
    expect(ok.hits[0].access).toBe('ready')
    await rm(join(lib.reuseRoot, 'index.sqlite'))
    const rebuilt = await run('search', b, lookup)
    expect(rebuilt.hits).toEqual(ok.hits)
    expect(rebuilt.indexRevision).toEqual(ok.indexRevision)
    const hit = await run('generate', b, { ...args, candidateOnly: false })
    expect(hit.reused).toBe(true)
    expect(hit.resourceId).toBe(selected.resourceId)
    expect(hit.assetId).not.toBe(selected.assetId)
    expect(sound).toHaveBeenCalledTimes(2)
    expect(approval).toHaveBeenCalledTimes(2)
    const report = await run('read', a, { resourceId: selected.resourceId })
    expect(report.uses).toHaveLength(2)
    expect(report.placementTotal).toBe(2)
    expect(
      report.placements.map((p: { assetId: string }) => p.assetId),
    ).toEqual([selected.assetId, hit.assetId])
    expect(report.sources[0].prompt).toBe(args.prompt)
    const project = await service.inspect(a)
    const asset = project.project.assets[0]!
    const original = await lib.originalPath(selected.resourceId)
    expect(
      (await lstat(join(root, 'alpha', asset.path))).isSymbolicLink(),
    ).toBe(true)
    expect(await service.linkedVideoMediaUrl(a, asset.path)).toBe(original)
    const before = createHash('sha256')
      .update(await readFile(original))
      .digest('hex')
    const edited = await service.mutate({
      sessionId: a,
      expectedRevision: project.project.revision,
      command: {
        type: 'addClip',
        assetId: asset.id,
        sourceIn: 0.12,
        sourceOut: 0.53,
      },
    })
    expect(edited.project.clips[0]!.sourceIn).toBe(0.12)
    expect((await service.inspect(b)).project.clips).toHaveLength(0)
    expect(
      createHash('sha256')
        .update(await readFile(original))
        .digest('hex'),
    ).toBe(before)
    await expect(
      run('remove', a, {
        assetId: selected.assetId,
        expectedRevision: edited.project.revision,
      }),
    ).rejects.toMatchObject({ code: 'asset_in_use' })
    const saved = await run('collect', a, {
      candidateId: two.candidateId,
      name: '第二种轻敲',
    })
    expect(saved.name).toBe('第二种轻敲')
    const removed = await run('remove', b, {
      assetId: hit.assetId,
      expectedRevision: hit.revision,
    })
    lib.setListed(hit.resourceId, false)
    expect(
      (await service.undo({ sessionId: b, expectedRevision: removed.revision }))
        .project.assets[0]?.libraryResourceId,
    ).toBe(hit.resourceId)
    expect(lib.uses(hit.resourceId)).toHaveLength(2)
    expect(() => lib.delete(hit.resourceId)).toThrow()

    const more = await service.mutateBatch({
      sessionId: a,
      expectedRevision: edited.project.revision,
      commands: Array.from({ length: 25 }, () => ({
        type: 'addClip' as const,
        assetId: asset.id,
        trackId: edited.project.clips[0]!.trackId,
      })),
    })
    const firstPage = await run('read', a, { resourceId: selected.resourceId })
    expect(firstPage).toMatchObject({
      placementTotal: 27,
      nextPlacementOffset: 25,
    })
    expect(firstPage.placements).toHaveLength(25)
    const lastPage = await run('read', a, {
      resourceId: selected.resourceId,
      placementOffset: firstPage.nextPlacementOffset,
    })
    expect(lastPage).toMatchObject({
      placementTotal: 27,
      nextPlacementOffset: null,
    })
    expect(lastPage.placements).toHaveLength(2)
    const rows = [...firstPage.placements, ...lastPage.placements]
    expect(rows.filter((p) => p.use).map((p) => p.use.clipId)).toEqual(
      more.project.clips.map((clip) => clip.id),
    )
  },
)

it.skipIf(!findExecutable('ffmpeg'))(
  'captures the provider image before canvas normalization and resumes an existing video submission',
  async () => {
    const { root, deps, run, projects, lib } = await setup()
    const sessionId = projects[0]!.sessionId
    const frame = join(root, 'provider-frame.png')
    execFileSync(findExecutable('ffmpeg')!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=blue:s=100x60',
      '-frames:v',
      '1',
      frame,
    ])
    const original = await readFile(frame)
    const { ImageGenerationService } =
      await import('../media/image-gen/service')
    const imageGenerator = new ImageGenerationService({
      projects: deps.service as VideoProjectService,
      config: async () => ({
        enabled: true,
        preferredProvider: 'gpt_subscription',
        defaultQuality: 'standard',
        providers: {
          gpt_subscription: {
            ready: true,
            source: 'codex_cli',
            label: 'test',
            error: null,
          },
        },
      }),
      backends: {
        gpt_subscription: {
          provider: 'gpt_subscription',
          getStatus: async () => ({
            ready: true,
            source: 'codex_cli',
            label: 'test',
            error: null,
          }),
          generate: async () => ({ bytes: original, source: 'codex_cli' }),
        },
      },
    })
    deps.imageGenerator = {
      service: imageGenerator,
      currentProvider: () => undefined,
    }
    const image = await run('generate', sessionId, {
      kind: 'image',
      prompt: 'source image',
      name: '蓝底图',
      purpose: '场景背景',
      image: { aspectRatio: '1:1' },
    })
    expect(await readFile(await lib.originalPath(image.resourceId))).toEqual(
      original,
    )
    expect(
      (await deps.service.inspect(sessionId)).project.assets[0],
    ).toMatchObject({
      id: image.assetId,
      width: 100,
      height: 60,
      generation: {
        prompt: 'source image',
        outputSize: { width: 100, height: 60 },
        canvasAdjustment: 'none',
      },
    })
    const videoPath = join(root, 'provider-video.mp4')
    execFileSync(findExecutable('ffmpeg')!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=red:s=64x48:d=0.5',
      '-c:v',
      'libx264',
      videoPath,
    ])
    const submit = vi.fn(async () => ({
      ok: true,
      provider: 'volcengine_seedance',
      taskId: 'task-1',
      status: 'queued',
      videoUrl: null,
      savedPath: null,
      message: '',
    }))
    const collect = vi
      .fn()
      .mockRejectedValueOnce(new Error('poll interrupted'))
      .mockResolvedValue({
        ok: true,
        savedPath: videoPath,
        receiptId: 'receipt-1',
      })
    deps.videoGenerator = {
      getPublicConfig: () => ({
        seedance: { hasApiKey: true, model: 'seedance-test' },
      }),
      testInvoke: submit,
      awaitResult: collect,
    } as unknown as VideoProjectToolDeps['videoGenerator']
    const request = {
      kind: 'video',
      name: '红底片段',
      purpose: '调试镜头',
      prompt: 'source video',
    }
    await expect(run('generate', sessionId, request)).rejects.toThrow(
      'poll interrupted',
    )
    const video = await run('generate', sessionId, request)
    expect(submit).toHaveBeenCalledTimes(1)
    expect(collect.mock.calls.map((x) => x[0].taskId)).toEqual([
      'task-1',
      'task-1',
    ])
    expect(await readFile(await lib.originalPath(video.resourceId))).toEqual(
      await readFile(videoPath),
    )
  },
)

it.skipIf(!findExecutable('ffmpeg'))(
  'regenerates after permanent deletion, while a retry cannot relist a shelved original',
  async () => {
    const { projects, run, lib, sound } = await setup()
    const sessionId = projects[0]!.sessionId
    const request = {
      kind: 'audio',
      name: '门把转动',
      purpose: '门把手动作',
      prompt: 'metallic latch turn',
    }
    const first = await run('generate', sessionId, request)
    await run('remove', sessionId, {
      assetId: first.assetId,
      expectedRevision: first.revision,
    })
    lib.setListed(first.resourceId, false)
    await expect(run('generate', sessionId, request)).rejects.toMatchObject({
      code: 'resource_unlisted',
    })
    expect(lib.get(first.resourceId).listed).toBe(false)
    expect(sound).toHaveBeenCalledTimes(1)
    lib.delete(first.resourceId)
    const fresh = await run('generate', sessionId, request)
    expect(fresh.resourceId).not.toBe(first.resourceId)
    expect(fresh.candidateId).toBe(first.candidateId)
    expect(sound).toHaveBeenCalledTimes(2)
    expect(lib.get(fresh.resourceId).listed).toBe(true)
  },
)

it('archives reviewed unused alternatives once and rejects stale review evidence', async () => {
  const { candidates, projects, run, lib, service } = await setup()
  const { sessionId, project } = projects[0]!
  const { candidateId, resourceId } = await candidates.generate(
    {
      kind: 'image',
      name: '云',
      purpose: '背景',
      source: {
        projectId: project.projectId,
        projectName: project.name,
        assetId: 'initial',
      },
    },
    'cloud',
    async () => ({
      bytes: execFileSync(findExecutable('ffmpeg')!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=32x32',
        '-frames:v',
        '1',
        '-c:v',
        'png',
        '-f',
        'image2pipe',
        'pipe:1',
      ]),
      extension: '.png',
      provider: 'test',
    }),
  )
  const review = {
    sha256: resourceId,
    verdict: 'passed',
    reusable: true,
    evidence: '已核对云层边缘，无文字，无专属内容',
  }
  await expect(
    run('collect', sessionId, {
      candidateId,
      review: { ...review, sha256: '0'.repeat(64) },
    }),
  ).rejects.toThrow()
  expect(lib.search()).toHaveLength(0)
  await run('collect', sessionId, {
    candidateId,
    review: { ...review, verdict: 'rejected' },
  })
  expect(lib.search()).toHaveLength(0)
  expect(
    await readFile(
      await candidates.originalPath(project.projectId, candidateId),
    ).then((bytes) => createHash('sha256').update(bytes).digest('hex')),
  ).toBe(resourceId)
  await run('collect', sessionId, { candidateId, review })
  await run('collect', sessionId, { candidateId, review })
  expect(
    (await run('search', projects[1]!.sessionId, {})).resources,
  ).toMatchObject([{ resourceId, reviewStatus: 'passed' }])
  expect((await service.inspect(sessionId)).project.assets).toHaveLength(0)
  expect(lib.uses(resourceId)).toHaveLength(0)
  const target = projects[1]!.sessionId
  const hit = await run('use', target, { resourceId })
  const edited = await service.mutate({
    sessionId: target,
    expectedRevision: hit.revision,
    command: {
      type: 'addClip',
      assetId: hit.assetId,
      sourceIn: 0,
      sourceOut: 1,
    },
  })
  const owner = active(await loadTasks(await service.inspect(sessionId)))!
  const empty = { ...owner, assetChecks: [], receipts: [] }
  await checkObjects(edited, empty)
  await rm((await lib.originalPath(resourceId)) + '.review.json')
  await expect(checkObjects(edited, empty)).rejects.toThrow(/双审/)
})

it('scopes discovery snapshots, preserves legacy results and rejects forged refs and stale requests', async () => {
  const { run, projects, deps } = await setup()
  const [a, b] = projects as [
    (typeof projects)[number],
    (typeof projects)[number],
  ]
  const search = { mode: 'discover', intent: { goal: 'M1', kinds: ['recipe'] } }
  const q = await run('search', a.sessionId, search)
  expect(q.hits.map((h: { ref: { id: string } }) => h.ref.id)).toEqual(['M1'])
  const detail = { mode: 'detail', queryId: q.queryId, refs: [q.hits[0].ref] }
  expect((await run('read', a.sessionId, detail))[0].variants).toContain('X29')
  await expect(run('read', b.sessionId, detail)).rejects.toMatchObject({
    code: 'stale_revision',
  })
  await expect(
    run('read', a.sessionId, {
      ...detail,
      refs: [{ ...detail.refs[0], id: 'M2' }],
    }),
  ).rejects.toMatchObject({ code: 'rights_blocked' })
  await expect(
    run('use', a.sessionId, {
      ...detail,
      mode: 'audition',
      requestId: 'stale',
      expectedRevision: 500,
    }),
  ).rejects.toMatchObject({ code: 'stale_revision' })
  const tool = createResourceTools(deps).find(
    (t) => t.name === 'video_resource_search',
  )!
  expect(() => tool.parse({ ...search, kind: 'audio' })).toThrow()
  expect(() =>
    tool.parse({
      ...search,
      intent: {
        goal: 'intro',
        durationMs: 1,
        events: [{ key: 'intro', action: 'appear', localMs: 1 }],
      },
    }),
  ).toThrow()
  expect((await run('search', a.sessionId, { kind: 'audio' })).total).toBe(0)
})

it.skipIf(!findExecutable('ffmpeg') || !findExecutable('ffprobe'))(
  'publishes one reference from a reviewed unused pilot, with no shared recording, source pointers or duplicated entry on retry',
  async () => {
    const { service, projects, run, lib, root } = await setup()
    vi.stubEnv('CUTROOM_DATA_DIR', root)
    try {
      const { storeFile } = await import('./production/files')
      const { listCases, casePreview } = await import('./reuse/cases')
      const { digest } = await import('./review/tasks')
      const { catalogEntries } = await import('./reuse')
      const { sessionId, projectPath, project } = projects[0]!
      const filmed = join(root, 'candidate.mp4')
      execFileSync(findExecutable('ffmpeg')!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=160x90:r=30:d=0.8',
        '-f',
        'lavfi',
        '-i',
        'sine=f=350:d=0.8:r=48000',
        '-c:v',
        'libx264',
        '-c:a',
        'aac',
        filmed,
      ])
      const bytes = await readFile(filmed)
      const src = Buffer.from('private chart code')
      const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')
      const sha256 = sha(bytes)
      await storeFile(projectPath, src, sha(src))
      await storeFile(projectPath, bytes, sha256, true)
      const files = [
        { path: 'private.js', sha256: sha(src), bytes: src.length },
      ]
      const version = digest([files, []])
      const draft = structuredClone(project)
      draft.production = {
        schemaVersion: 1,
        events: [],
        groups: [],
        sources: [
          {
            id: 'private-src',
            engine: 'custom',
            fps: 30,
            entry: 'private.js',
            head: version,
            versions: [{ id: version, files, bindings: [], note: 'private' }],
          },
        ],
        pilots: [
          {
            id: 'private-pilot',
            sourceId: 'private-src',
            concept: 'blue chart',
            version,
            sha256,
            start: 0,
            end: 0.8,
            width: 160,
            height: 90,
            duration: 0.8,
            hasAudio: true,
            bytes: bytes.length,
            base: sha(src),
            references: [catalogEntries.find((e) => e.ref.id === 'EV1')!.ref],
          },
        ],
      }
      await service.commitEditDraft({
        sessionId,
        expectedRevision: project.revision,
        draft,
        mutation: { source: 'agent-edit', summary: 'Store a candidate only' },
      })
      const review = {
        sha256,
        verdict: 'passed',
        evidence: 'Fixture of an untitled blue frame',
        reusable: true,
      }
      const example = {
        pilotId: 'private-pilot',
        review,
        caseStudy: {
          title: '评分柱备选',
          purpose: '对比',
          medium: '分层二维',
          lesson: '按同一标尺读数',
        },
      }
      await expect(
        run('collect', sessionId, {
          ...example,
          review: { ...review, verdict: 'rejected' },
        }),
      ).rejects.toThrow()
      await expect(
        run('collect', sessionId, {
          ...example,
          review: { ...review, sha256: 'f'.repeat(64) },
        }),
      ).rejects.toThrow()
      expect(listCases(lib.reuseRoot)).toEqual([])
      const result = await run('collect', sessionId, example)
      expect(result.ref).toMatchObject({ kind: 'case', scope: 'personal' })
      expect(await run('collect', sessionId, example)).toEqual(result)
      const owner = await service.inspect(sessionId)
      expect(owner.project.clips).toEqual([])
      const items = listCases(lib.reuseRoot, owner.project)
      expect(items).toHaveLength(1)
      expect(items[0]?.caseStudy).toMatchObject({
        pilotId: example.pilotId,
        currentlyPlaced: false,
        approval: 'independent',
      })
      const next = await run('search', projects[1]!.sessionId, {
        mode: 'discover',
        intent: { goal: '评分柱', kinds: ['case'] },
      })
      expect(next.hits[0].ref).toEqual(result.ref)
      expect(JSON.stringify(next.hits)).not.toContain('private-')
      const file = await casePreview(lib.reuseRoot, result.ref)
      expect(
        execFileSync(
          findExecutable('ffprobe')!,
          [
            '-v',
            'error',
            '-show_entries',
            'stream=codec_type',
            '-of',
            'csv=p=0',
            file,
          ],
          { encoding: 'utf8' },
        ).trim(),
      ).toBe('video')
    } finally {
      vi.unstubAllEnvs()
    }
  },
  20000,
)
