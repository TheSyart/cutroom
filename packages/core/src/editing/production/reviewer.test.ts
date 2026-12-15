import { acpHostRoute } from './host-acp'
import { findReferences } from '../review/references'
import { initializeCreative } from '../review/creative'
import { creativeReview } from '../review/assessment'
import { audioTimeline, uncertainAudio, conflicts } from './review-checks'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProjectMediaGrants } from '../../harness/approval/project-media'
import { replyChunks, testRoute } from '../../harness/testing'
import type { LlmAdapter } from '../../llm/adapter'
import { LlmClient } from '../../llm/client'
import { routeRecipientScope } from '../../llm/route'
import type { GenerateOptions } from '../../llm/types'
import { portableDigest } from '../project-layout'
import { recordAssessment } from '../review/render'
import { editionPath } from '../review/server'
import { active, loadTasks, previewTask, update } from '../review/tasks'
import type { VideoProjectResult } from '../types'
import { createReviewer, type IndependentMediaRoute } from './reviewer'

const roots: string[] = []
afterEach(async () => {
  for (const r of roots.splice(0)) await rm(r, { recursive: true, force: true })
})
const signal = new AbortController().signal
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

async function setup(sound = true) {
  const projectPath = await realpath(await mkdtemp(join(tmpdir(), 'reviewer-')))
  roots.push(projectPath)
  const projectId = randomUUID()
  const ctx = {
    projectPath,
    project: { projectId, revision: 4 },
    sessionId: 'director_session',
  } as VideoProjectResult
  await previewTask(ctx)
  const versionId = randomUUID()
  const path = editionPath(ctx, { versionId })
  await mkdir(dirname(path), { recursive: true })
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=128x72:rate=24:duration=1',
    ...(sound ? ['-f', 'lavfi', '-i', 'sine=frequency=500:duration=1'] : []),
    '-c:v',
    'libx264',
    path,
  ])
  const sha256 = (await portableDigest(path))!
  await update(ctx, (db) => {
    const task = active(db)!
    task.policy.direction = '观察图样'
    task.versions.push({
      versionId,
      sha256,
      revision: 4,
      duration: 1,
      stage: 'fine',
      author: task.owner,
      hasAudio: sound,
      assessments: [
        {
          versionId,
          sha256,
          role: 'director',
          reviewer: task.owner,
          submittedAt: Date.now(),
          visual: 'full',
          audio: sound ? 'listened' : 'none',
          summary: '观察测试图样和原声',
          issues: [],
        },
      ],
      key: 'secret_prefers_A',
      createdAt: Date.now(),
      jobId: randomUUID(),
      qc: [],
      feedbackIds: [],
      anchors: [],
      chapters: [],
    })
  })
  const grants = new ProjectMediaGrants(projectPath)
  const grant = (
    recipient: string,
    kind: 'video' | 'audio' | 'frames' | 'reference',
  ) =>
    grants.remember(
      { recipient, projectPath, projectId },
      kind === 'frames'
        ? 'video_inspect_frames'
        : 'video_handoff_note:review-' + kind,
    )
  return {
    grants,
    grant,
    ctx,
    path,
    request: { versionId, sha256 },
    ffmpegPath: async () => 'ffmpeg',
  }
}
const response = (kinds: string[]) =>
  JSON.stringify({
    summary: '彩条图案随时间变化。',
    issues: [],
    observations: kinds.map((kind) => ({
      at: 0,
      kind,
      detail: kind === 'audio' ? '持续单音' : '画面有彩条',
    })),
  })
function transport(
  override: Partial<IndependentMediaRoute> = {},
): IndependentMediaRoute {
  return {
    source: 'host',
    recipient: 'dedicated-host',
    independent: true,
    audio: true,
    video: true,
    maxCostUsd: 0.1,
    async send({ media, brief, sessionId }) {
      expect(sessionId).not.toBe('director_session')
      expect(brief).not.toMatch(/secret_prefers_A|director_session/)
      const consumed = media.map(({ data }) => {
        execFileSync(
          'ffmpeg',
          ['-v', 'error', '-xerror', '-i', 'pipe:0', '-f', 'null', '-'],
          { input: data },
        )
        const streams = execFileSync(
          'ffprobe',
          [
            '-v',
            'error',
            '-show_entries',
            'stream=codec_type',
            '-of',
            'csv=p=0',
            'pipe:0',
          ],
          { input: data, encoding: 'utf8' },
        )
        return {
          sha256: createHash('sha256').update(data).digest('hex'),
          seconds: 1,
          kind: streams.trim(),
        }
      })
      return {
        child: { sessionId, subagent: true, freshContext: true },
        consumed,
        text: response(consumed.map((r) => r.kind)),
      }
    },
    ...override,
  }
}
function client(receive = true, continuous = false) {
  const requests: GenerateOptions[] = []
  const decoded: Uint8Array[] = []
  const adapter: LlmAdapter = {
    async *stream(_route, options, context) {
      requests.push(options)
      for (const block of options.messages[0]!.content) {
        if (receive && block.type === 'image')
          decoded.push((await context.images!(block.attachment)).data)
      }
      yield* replyChunks({
        text: continuous
          ? options.messages[0]!.content.some((b) => b.type === 'image')
            ? JSON.stringify({ video: 'moving', start: 0, end: 1 })
            : response(['video'])
          : response(['frames']),
        usage: { inputTokens: 100, outputTokens: 100 },
      })
    },
  }
  const llm = new LlmClient({
    adapterFor: () => adapter,
    imageAvailable: () => false,
  })
  const route = testRoute({
    vision: true,
    ...(continuous
      ? {
          catalogProvider: 'deepseek' as const,
          modelId: 'deepseek-flash',
          baseURL: 'https://api.deepseek.com',
        }
      : {}),
  })
  llm.setRoutes([route], route.id)
  return {
    llm,
    route,
    requests,
    decoded,
    recipient: routeRecipientScope(route),
  }
}

describe.runIf(hasFfmpeg)(
  'independent reviews on synthetic render bytes',
  () => {
    it.each(['host'] as const)(
      'allows continuous playback time for %s even on a partial review',
      async (source) => {
        const x = await setup()
        const route = transport({ source })
        await x.grant(route.recipient, 'video')
        const review = createReviewer({
          ...x,
          ...client(),
          mediaRoutes: () => [route],
        })
        const timeout = vi.spyOn(AbortSignal, 'timeout')
        try {
          const r = await review(x.ctx, { ...x.request, end: 0.5 }, signal)
          expect(r.attempts[0]?.status).toBe('reviewed')
          expect(timeout).toHaveBeenCalledWith(900000)
        } finally {
          timeout.mockRestore()
        }
      },
    )
    it('requires a host-issued child receipt matching the requested fresh session', async () => {
      const x = await setup()
      const route = transport()
      await x.grant(route.recipient, 'video')
      const send = route.send
      route.send = async (call) => ({
        ...(await send(call)),
        child: {
          sessionId: 'director_session',
          freshContext: true,
          subagent: true,
        },
      })
      const review = createReviewer({
        ...x,
        ...client(),
        mediaRoutes: () => [route],
      })
      const result = await review(x.ctx, x.request, signal)
      expect(result.unavailable).toBe(true)
      expect(result.report).toBeUndefined()
    })
    it('diagnoses a frames response to a continuous video without promoting it', async () => {
      const x = await setup()
      let system = ''
      const route = transport({
        audio: false,
        async send(call) {
          system = call.system
          return {
            child: {
              sessionId: call.sessionId,
              subagent: true,
              freshContext: true,
            },
            consumed: call.media.map(({ sha256 }) => ({ sha256, seconds: 1 })),
            text: response(['frames']),
          }
        },
      })
      await x.grant(route.recipient, 'video')
      const review = createReviewer({
        ...x,
        ...client(),
        mediaRoutes: () => [route],
      })
      const result = await review(x.ctx, { ...x.request, maxCalls: 1 }, signal)
      expect(result.unavailable).toBe(true)
      expect(result.attempts[0]).toMatchObject({
        status: 'failed',
        reason: 'observation_kind_mismatch',
      })
      expect(system).toContain('media[].kind')
      expect(result.evidence).toBeUndefined()
    })
    it.each(['local', 'configured'] as const)(
      'never falls back to an authorized %s model, CLI or media analyzer',
      async (source) => {
        const x = await setup()
        const model = client(true, true)
        const route = transport({ source })
        const send = vi.spyOn(route, 'send')
        await x.grant(route.recipient, 'video')
        await x.grant(model.recipient, 'frames')
        await x.grant(model.recipient, 'video')
        const review = createReviewer({
          ...x,
          ...model,
          mediaRoutes: () => [route],
          prices: () => ({ input: 1, output: 2 }),
          visualReview: {
            model: model.route.modelId,
            windowLimit: 2,
            stateRoot: x.ctx.projectPath,
          },
        })
        expect(await review(x.ctx, x.request, signal)).toMatchObject({
          unavailable: true,
          attempts: [],
        })
        expect(send).not.toHaveBeenCalled()
        expect(model.requests).toHaveLength(0)
      },
    )
    it.each([
      [true, true, 'listened'],
      [true, false, 'none'],
      [false, true, 'none'],
    ] as const)(
      'decodes actual streams sound=%s audioGrant=%s, with independent authorizations',
      async (sound, audioGrant, expected) => {
        const x = await setup(sound)
        const route = transport()
        const send = vi.spyOn(route, 'send')
        await x.grant(route.recipient, 'video')
        if (audioGrant) await x.grant(route.recipient, 'audio')
        const result = await createReviewer({
          ...x,
          ...client(),
          mediaRoutes: () => [route],
        })(x.ctx, x.request, signal)
        expect(result.report).toMatchObject({ visual: 'full', audio: expected })
        const brief = JSON.parse(send.mock.calls[0]![0].brief)
        const tracks = brief.media.filter(
          (m: { audioTimeline?: unknown }) => m.audioTimeline,
        )
        if (expected === 'listened') {
          expect(tracks).toHaveLength(1)
          expect(tracks[0]).toMatchObject({
            kind: 'audio',
            audioTimeline: { start: 0, stepSeconds: 0.1 },
          })
          expect(tracks[0].audioTimeline.rmsDbFS).toHaveLength(10)
        } else expect(tracks).toEqual([])
        expect(result.evidence?.media.map((m) => m.mime)).toEqual(
          expected === 'listened' ? ['video/mp4', 'audio/wav'] : ['video/mp4'],
        )
      },
    )
    it('cannot promote audio-only, partial or non-received bytes to a full viewing', async () => {
      const x = await setup()
      const route = transport()
      const options = { ...x, ...client(), mediaRoutes: () => [route] }
      await x.grant(route.recipient, 'audio')
      const review = createReviewer(options)
      expect((await review(x.ctx, x.request, signal)).report).toMatchObject({
        visual: 'none',
        audio: 'listened',
      })
      await x.grant(route.recipient, 'video')
      const partial = await review(x.ctx, { ...x.request, end: 0.5 }, signal)
      expect(partial.report).toMatchObject({ visual: 'none', audio: 'none' })
      expect(partial.evidence?.end).toBe(0.5)
      route.send = async () => ({
        text: response(['audio', 'video']),
        consumed: [],
      })
      expect(await review(x.ctx, x.request, signal)).toMatchObject({
        unavailable: true,
      })
    })
    it('rejects mismatched recipients, text models, text-only completions and unknown costs without sending private media', async () => {
      const x = await setup()
      const model = client(false)
      const route = transport({ independent: false })
      const review = createReviewer({
        ...x,
        ...model,
        mediaRoutes: () => [route],
      })
      await x.grant(route.recipient, 'video')
      await x.grant(
        routeRecipientScope({
          ...model.route,
          baseURL: 'http://localhost:8888',
        }),
        'frames',
      )
      expect(await review(x.ctx, x.request, signal)).toMatchObject({
        unavailable: true,
      })
      await x.grant(model.recipient, 'frames')
      expect(
        await review(x.ctx, { ...x.request, maxCostUsd: 0.5 }, signal),
      ).toMatchObject({ unavailable: true })
      expect(model.requests).toHaveLength(0)
      expect(await review(x.ctx, x.request, signal)).toMatchObject({
        unavailable: true,
      })
      expect(model.requests).toHaveLength(0)
      model.llm.setRoutes([testRoute({ vision: false })], null)
      expect(await review(x.ctx, x.request, signal)).toMatchObject({
        unavailable: true,
      })
      expect(model.requests).toHaveLength(0)
    })
    it('does not resend a paid window after losing the host reply and recreating the reviewer', async () => {
      const x = await setup()
      const send = vi.fn(async () => {
        throw Error('reply lost after dispatch')
      })
      const route = transport({ send })
      await x.grant(route.recipient, 'video')
      const run = () =>
        createReviewer({ ...x, ...client(), mediaRoutes: () => [route] })(
          x.ctx,
          x.request,
          signal,
        )
      expect(await run()).toMatchObject({ unavailable: true })
      expect(await run()).toMatchObject({
        unavailable: true,
        attempts: [{ reason: 'review_charge_pending' }],
      })
      expect(send).toHaveBeenCalledTimes(1)
    })
    it('stops after a failed host review even with remaining budget', async () => {
      const x = await setup()
      const model = client()
      const route = transport({
        send: vi.fn(async () => ({ text: 'OK', consumed: [] })),
      })
      await x.grant(route.recipient, 'video')
      await x.grant(model.recipient, 'frames')
      const review = createReviewer({
        ...x,
        ...model,
        mediaRoutes: () => [route],
        prices: () => ({ input: 1, output: 1 }),
      })
      expect(
        await review(x.ctx, { ...x.request, maxCostUsd: 0.15 }, signal),
      ).toMatchObject({ unavailable: true })
      expect(
        await review(x.ctx, { ...x.request, maxCalls: 1 }, signal),
      ).toMatchObject({ unavailable: true })
      expect(model.requests).toHaveLength(0)
      const result = await review(
        x.ctx,
        { ...x.request, maxCostUsd: 0.21 },
        signal,
      )
      expect(result.attempts.map((a) => a.status)).toEqual(['failed'])
      expect(result.unavailable).toBe(true)
      expect(model.requests).toHaveLength(0)
    })
    it('detects stale, rejected, replaced and aborted editions before sending anything', async () => {
      const x = await setup()
      const model = client()
      await x.grant(model.recipient, 'frames')
      const review = createReviewer({ ...x, ...model })
      await expect(
        review(x.ctx, { ...x.request, end: 2 }, signal),
      ).rejects.toMatchObject({ code: 'analysis_range_invalid' })
      await expect(
        review(x.ctx, x.request, AbortSignal.abort()),
      ).rejects.toThrow()
      await writeFile(x.path, 'different content')
      await expect(review(x.ctx, x.request, signal)).rejects.toMatchObject({
        code: 'review_unavailable',
      })
      expect(model.requests).toHaveLength(0)
    })
  },
)

it.runIf(hasFfmpeg)(
  'keeps first sight blind and cannot reuse its verdict for informed critique',
  async () => {
    const x = await setup()
    const route = transport()
    const briefs: string[] = []
    const send = route.send
    route.send = async (c) => {
      briefs.push(c.brief)
      return send(c)
    }
    for (const k of ['video', 'audio'] as const)
      await x.grant(route.recipient, k)
    const review = createReviewer({
      ...x,
      ...client(),
      mediaRoutes: () => [route],
    })
    const req = { ...x.request, phase: 'informed' as const }
    await expect(review(x.ctx, req, signal)).rejects.toMatchObject({
      code: 'creative_blind_required',
    })
    const first = await review(x.ctx, x.request, signal)
    expect(briefs[0]).not.toMatch(
      /观察图样|direction|protectedFacts|audience|standards/,
    )
    await recordAssessment(
      x.ctx,
      first.report!,
      first.reviewer!,
      first.evidence,
    )
    const second = await review(x.ctx, req, signal)
    expect(briefs).toHaveLength(2)
    expect(briefs[1]).toContain('观察图样')
    expect(second.evidence?.firstLook).toBe(first.reviewer)
    expect(second.evidence?.scopeKey).not.toBe(first.evidence?.scopeKey)
  },
)
it.runIf(hasFfmpeg)(
  'preserves contradictions without granting silent, static or wrong-unit claims full coverage',
  async () => {
    const x = await setup()
    await update(x.ctx, (db) => {
      active(db)!.policy.protectedFacts = ['路程 13 米']
    })
    const route = transport()
    for (const k of ['video', 'audio'] as const)
      await x.grant(route.recipient, k)
    const send = route.send
    route.send = async (c) => ({
      ...(await send(c)),
      text: response(['video', 'audio']).replace(
        '彩条图案随时间变化。',
        '画面完全静止。全程静音。13厘米。',
      ),
    })
    const review = createReviewer({
      ...x,
      ...client(),
      mediaRoutes: () => [route],
    })
    const bad = await review(x.ctx, x.request, signal)
    expect(bad.evidence?.conflicts).toHaveLength(3)
    expect(bad.report).toMatchObject({ visual: 'none', audio: 'none' })
    const saved = await recordAssessment(
      x.ctx,
      bad.report!,
      bad.reviewer!,
      bad.evidence,
    )
    expect(saved).toMatchObject({
      watched: true,
      heard: true,
      independent: false,
    })
    expect(
      (await review(x.ctx, { ...x.request, maxCalls: 0 }, signal)).unavailable,
    ).toBe(true)
  },
)

it('does not equate uncertainty or a quoted silence claim with heard silence', () => {
  const pcm = Buffer.alloc(224)
  pcm.write('data', 12)
  pcm.writeUInt32LE(204, 16)
  pcm.fill(32, 20)
  const text = '前级称没有声音，但无法确认是否静音。'
  expect(uncertainAudio(text)).toBe(true)
  expect(
    uncertainAudio(
      '无法确认原因。声音先弱后强。无法确认声音与动作的对应关系。',
    ),
  ).toBe(false)
  expect(uncertainAudio('无人声音乐，具体频率及声源身份无法确认。')).toBe(false)
  expect(uncertainAudio('音频未提供，无法确认声音。')).toBe(true)
  expect(uncertainAudio('无法确认静音属于刻意留白还是音轨空白。')).toBe(false)
  expect(
    uncertainAudio('无法确认静音、色块切换及电子单音的声源身份与实际表意。'),
  ).toBe(false)
  expect(uncertainAudio('无法确认静音是否为刻意留白，音轨未提供。')).toBe(true)
  expect(uncertainAudio('听不到原声，无法判断声音的来源。')).toBe(true)
  expect(uncertainAudio('无法确认静音还是没有收到音轨。')).toBe(true)
  expect(uncertainAudio('无法确认静音是有意留白还是音频缺失。')).toBe(false)
  expect(uncertainAudio('音频缺失，无法确认静音是有意留白还是音频缺失。')).toBe(
    true,
  )
  expect(uncertainAudio('无法判断是否收到音频。')).toBe(true)
  expect(
    uncertainAudio(
      '无法确认静帧、静音及电子蜂鸣是否为有意设计、故障报错或测试信号。',
    ),
  ).toBe(false)
  expect(uncertainAudio('无法确认属于刻意静音还是漏配音轨。')).toBe(false)
  expect(uncertainAudio('没有收到同步音频。')).toBe(true)
  expect(uncertainAudio('不确定有无音轨。')).toBe(true)
  expect(conflicts([{ kind: 'audio', data: pcm }], text, [], [])).toEqual([])
  expect(
    conflicts([{ kind: 'audio', data: pcm }], '全片无声。', [], []),
  ).toHaveLength(1)
})

it.runIf(hasFfmpeg)(
  'requires explicit comparison, real reference playback and a timecoded verdict for a genre claim',
  async () => {
    const x = await setup()
    const path = join(x.ctx.projectPath, 'ref.mp4')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc=size=128x72:rate=24:duration=1',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      path,
    ])
    x.ctx.project.assets = [
      {
        kind: 'video',
        id: 'private-source',
        displayName: '示例片',
        path: 'ref.mp4',
        duration: 1,
        width: 128,
        height: 72,
        hasAudio: false,
      } as (typeof x.ctx.project.assets)[number],
    ]
    const [found] = (await findReferences(x.ctx, '示例')).candidates
    expect(found).toMatchObject({
      viewed: false,
      matched: ['示例'],
      available: true,
    })
    const task = active(await loadTasks(x.ctx))!
    const creative = await initializeCreative(x.ctx, {
      ...task.policy,
      creative: {
        genres: ['emotion'],
        goal: '辨认主体',
        references: [
          {
            source: 'secret-source-name',
            assetId: 'private-source',
            sha256: found!.sha256!,
            genre: 'emotion',
            viewed: { start: 0, end: 1 },
            technique: '渐变',
            boundary: '只参考节奏',
          },
        ],
      },
    })
    await update(x.ctx, (db) => {
      active(db)!.creative = creative
    })
    const route = transport()
    await x.grant(route.recipient, 'reference')
    const send = route.send
    route.send = async (call) => {
      expect(call.brief).not.toMatch(/secret-source-name|private-source/)
      const res = await send(call)
      const data = JSON.parse(res.text)
      data.judgment = 'meets'
      data.understanding = {
        result: 'understood',
        at: 0.5,
        detail: '首看识别了图样变化',
      }
      if (call.media.some((m) => m.reference !== undefined)) {
        expect(JSON.parse(call.brief).phase).toBe('informed')
        data.comparisons = [
          {
            index: 0,
            at: 0.5,
            detail: '主体变化与参照均清晰',
            result: 'meets',
          },
        ]
      }
      return { ...res, text: JSON.stringify(data) }
    }
    for (const k of ['video', 'audio'] as const)
      await x.grant(route.recipient, k)
    const review = createReviewer({
      ...x,
      ...client(),
      mediaRoutes: () => [route],
    })
    await expect(
      review(x.ctx, { ...x.request, includeReferences: true }, signal),
    ).rejects.toMatchObject({ code: 'creative_reference_invalid' })
    for (const [phase, includeReferences] of [
      ['blind', false],
      ['informed', false],
      ['informed', true],
    ] as const) {
      const r = await review(
        x.ctx,
        { ...x.request, phase, includeReferences },
        signal,
      )
      expect(r.evidence?.media.length).toBe(includeReferences ? 3 : 2)
      await recordAssessment(x.ctx, r.report!, r.reviewer!, r.evidence)
      const fresh = active(await loadTasks(x.ctx))!
      expect(creativeReview(fresh, fresh.versions[0]!).qualified).toBe(
        includeReferences,
      )
    }
    await writeFile(path, 'tampered')
    await expect(
      review(
        x.ctx,
        { ...x.request, phase: 'informed', includeReferences: true },
        signal,
      ),
    ).rejects.toMatchObject({ code: 'creative_reference_invalid' })
  },
)

it.runIf(hasFfmpeg).each(['host'] as const)(
  'runs isolated first looks via %s and uses a blind third vote only on disagreement',
  async (source) => {
    const { dimensions, panelDecision } = await import('../review/panel')
    const { verifyAssessment } = await import('../review/assessment')
    const x = await setup()
    const path = join(x.ctx.projectPath, 'reference-sound.mp4')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=red:s=128x72:r=24:d=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=300:duration=1',
      // First half 12 fps, second half 24 fps. A nominal-rate
      // reconstruction would place the sixth boundary at the wrong time.
      '-vf',
      "select='gte(n,12)+not(mod(n,2))'",
      '-fps_mode',
      'passthrough',
      '-c:v',
      'libx264',
      path,
    ])
    x.ctx.project.assets = [
      {
        kind: 'video',
        id: 'ref',
        displayName: '参考',
        path: 'reference-sound.mp4',
        duration: 1,
        width: 128,
        height: 72,
        hasAudio: true,
      } as (typeof x.ctx.project.assets)[number],
    ]
    const task = active(await loadTasks(x.ctx))!
    const creative = await initializeCreative(x.ctx, {
      ...task.policy,
      creative: {
        acceptance: 'panel',
        genres: ['original'],
        goal: 'secret-goal',
        intent: [
          {
            window: { start: 0, end: 1 },
            focus: '彩条',
            change: '产生运动',
            misreading: '静止',
          },
        ],
        references: [
          {
            source: 'private',
            assetId: 'ref',
            sha256: (await portableDigest(path))!,
            genre: 'original',
            viewed: { start: 0, end: 1 },
            technique: '色彩',
            boundary: '色彩',
          },
        ],
      },
    })
    await update(x.ctx, (db) => {
      const t = active(db)!
      t.creative = creative
      t.versions[0]!.stage = 'final'
    })
    const calibration = '4'.repeat(64)
    const route = transport({
      source,
      calibrations: [{ model: 'fixture', calibration }],
    })
    const original = route.send
    const log: string[] = []
    let omit = true
    route.send = async (call) => {
      const { seat, viewer, phase } = call.panel!
      const result = await original(call)
      if (omit) return result
      log.push(seat + phase)
      if (phase === 'blind') {
        expect(call.brief).not.toMatch(/secret-goal|firstLook|earlier|色彩/)
        expect(call.media).toHaveLength(2)
      } else
        expect(JSON.parse(call.brief).firstLook).toBe('彩条图案随时间变化。')
      const data = JSON.parse(result.text)
      if (phase === 'informed')
        Object.assign(data, {
          findings: dimensions.map((dimension) => ({
            dimension,
            detail: '真实时间证据',
            at: 0.5,
            result: 'meets',
          })),
          judgment: seat === 2 ? 'revise' : 'meets',
          understanding: { result: 'understood', at: 0.4, detail: '彩条移动' },
          comparisons: [
            { index: 0, at: 0.5, detail: '与参照相比', result: 'meets' },
          ],
        })
      return {
        ...result,
        text: JSON.stringify(data),
        receipt: {
          viewer,
          sessionId: call.sessionId,
          model: 'fixture',
          calibration,
          streams: call.media.map((m) => {
            const units =
              m.kind === 'audio' ? 16000 : m.reference === 0 ? 18 : 24
            return {
              sha256: m.sha256,
              reference: m.reference,
              kind: m.kind as 'audio' | 'video',
              units,
              portions: [
                {
                  first: 0,
                  start: 0,
                  end: 1,
                  count: units,
                  context: calibration,
                },
              ],
            }
          }),
        },
      }
    }
    for (const k of ['video', 'audio'] as const)
      await x.grant(route.recipient, k)
    const review = createReviewer({
      ...x,
      ...client(),
      mediaRoutes: () => [route],
    })
    {
      const originalSend = route.send
      const send = vi.fn(originalSend)
      route.send = send
      const incomplete = await review(x.ctx, x.request, signal)
      expect(incomplete.unavailable).toBe(true)
      expect(incomplete.attempts[0]?.reason).toBe('reference_grant_missing')
      expect(send).not.toHaveBeenCalled()
      await x.grant(route.recipient, 'reference')
      route.send = originalSend
    }
    const pins = route.calibrations
    route.calibrations = []
    const notCalibrated = await review(x.ctx, x.request, signal)
    expect(notCalibrated.attempts[0]?.reason).toBe('model_not_calibrated')
    route.calibrations = pins
    expect((await review(x.ctx, x.request, signal)).unavailable).toBe(true)
    omit = false
    for (let i = 0; i < 6; i++) {
      const phase = i % 2 ? 'informed' : 'blind'
      const r = await review(
        x.ctx,
        { ...x.request, phase, includeReferences: phase === 'informed' },
        signal,
      )
      expect(r.evidence?.source).toBe(source)
      expect(r.evidence?.panel?.seat).toBe(1 + Math.floor(i / 2))
      await recordAssessment(x.ctx, r.report!, r.reviewer!, r.evidence)
      const t = active(await loadTasks(x.ctx))!
      const v = t.versions[0]!
      if (i < 5) expect(() => verifyAssessment(t, v)).toThrow()
      else expect(creativeReview(t, v).qualified).toBe(true)
    }
    expect(log).toEqual([
      '1blind',
      '1informed',
      '2blind',
      '2informed',
      '3blind',
      '3informed',
    ])
    const t = active(await loadTasks(x.ctx))!,
      v = t.versions[0]!,
      all = v.assessments!.filter((r) => r.role === 'independent')
    const decide = (assessments: typeof all) =>
      panelDecision(creative, { ...v, assessments })
    expect(decide([...all].reverse()).outcome).toBe('meets')
    expect(decide(all.slice(0, 4))).toMatchObject({
      outcome: 'waiting',
      seat: 3,
    })
    const agree = structuredClone(all.slice(0, 4))
    agree[3]!.evidence!.judgment = 'meets'
    expect(decide(agree)).toMatchObject({
      outcome: 'meets',
      votes: ['meets', 'meets'],
    })
    expect(decide([...agree, agree[1]!]).outcome).toBe('waiting')
    agree[1]!.evidence!.panel!.findings![0]!.result = 'below'
    expect(decide(agree).outcome).toBe('revise')
    const bad = structuredClone(all)
    bad[0]!.evidence!.panel!.receipt.streams[0]!.portions[0]!.first = 1
    expect(decide(bad).outcome).toBe('waiting')
    const shifted = structuredClone(all)
    const look = shifted[0]!.evidence!
    const ref = shifted[1]!.evidence!.media.find(
      (m) => m.reference === 0 && m.mime === 'video/mp4',
    )!
    expect(ref.picturePtsUs).toHaveLength(18)
    expect(ref.picturePtsUs?.slice(5, 8)).toEqual([416667, 500000, 541667])
    expect(
      look.media.find((m) => m.mime === 'video/mp4')!.picturePtsUs,
    ).toEqual(Array.from({ length: 24 }, (_, i) => Math.round((i * 1e6) / 24)))
    for (const stream of look.panel!.receipt.streams) {
      const head = stream.portions[0]!
      const count = stream.units / 2
      // Even when both totals and intervals match, the boundary must
      // correspond to the actual source timestamp of the next unit.
      stream.portions = [
        { ...head, count, end: 0.25 },
        { ...head, count, start: 0.25, first: count },
      ]
      expect(decide(shifted).outcome).toBe('waiting')
      stream.portions[0]!.end = 0.5
      stream.portions[1]!.start = 0.5
      expect(decide(shifted).outcome).toBe('meets')
    }
    const moved = structuredClone(all)
    moved[1]!.evidence!.source = 'local'
    expect(decide(moved).outcome).toBe('waiting')
    const swap = structuredClone(all)
    swap[2]!.evidence!.panel!.receipt.viewer =
      swap[0]!.evidence!.panel!.receipt.viewer
    expect(decide(swap).outcome).toBe('waiting')
    expect(panelDecision(creative, { ...v, sha256: 'changed' }).outcome).toBe(
      'waiting',
    )
  },
)

it('finds brief sounds even in a long quiet track', () => {
  const pcm = Buffer.alloc(44 + 16000 * 2 * 150)
  pcm.write('data', 12)
  pcm.writeUInt32LE(pcm.length - 20, 16)
  for (let off = 20 + 110 * 32000; off < 20 + 110 * 32000 + 3200; off += 2)
    pcm.writeInt16LE(800, off)
  const check = (text: string) =>
    conflicts([{ kind: 'audio', data: pcm }], text, [], [], false, 5)
  expect(check('0.00–1.50秒，音轨全程静音。')).toHaveLength(1)
  expect(
    check('5.00–115.00秒，音轨全程静音，115秒有声。115.1–116秒，音轨静音。'),
  ).toHaveLength(0)
  expect(check('5–115.10秒，音轨静音。')).toHaveLength(1)
  expect(
    check('5–9秒，画面为全屏均匀纯红色静止且音轨全程静音；随后起音。'),
  ).toHaveLength(0)
  expect(check('5–9秒，画面静止，整条音轨全程静音。')).toHaveLength(1)
  expect(check('5–9秒，画面静止；音轨全程静音。')).toHaveLength(1)
  expect(check('5–9秒，画面静止，115秒音轨静音。')).toHaveLength(1)
  expect(check('5–6秒音轨静音。全片无声。')).toHaveLength(1)
  const timeline = audioTimeline(pcm, 5)!
  expect(timeline.start).toBe(5)
  expect(timeline.rmsDbFS.slice(1099, 1102)).toEqual([-100, -32, -100])
  expect(audioTimeline(Buffer.alloc(0), 0)).toBeUndefined()
  expect(
    conflicts([{ kind: 'audio', data: pcm }], '全片无声。', [], []),
  ).toHaveLength(1)
  expect(
    conflicts([{ kind: 'audio', data: pcm }], '开场很安静。', [], []),
  ).toHaveLength(0)
})
it.runIf(hasFfmpeg)(
  'detects a single frame movement between coarse samples',
  async () => {
    const { hasPictureChange } = await import('./review-checks')
    const x = await setup()
    const file = join(x.ctx.projectPath, 'pulse.mp4')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=80x48:r=24:d=2',
      '-vf',
      "drawbox=color=white:t=fill:enable='eq(n,43)'",
      file,
    ])
    expect(await hasPictureChange('ffmpeg', file, 0, 1, signal)).toBe(false)
    expect(await hasPictureChange('ffmpeg', file, 0, 2, signal)).toBe(true)
  },
)

it('normalizes bilingual units without accepting a different dimension', () => {
  const facts = ['0.3 至 9秒', '1.2米', '5千克', '18毫米', '2升']
  expect(conflicts([], '9s 1.2m 5kg 18mm 2L', [], facts)).toEqual([])
  expect(conflicts([], '9米', [], facts)).toHaveLength(1)
})

it('quotes the host child before scheduling a zero-budget review', () => {
  expect(acpHostRoute('fixture')?.maxCostUsd).toBe(0)
  expect(acpHostRoute('')).toBeUndefined()
})
