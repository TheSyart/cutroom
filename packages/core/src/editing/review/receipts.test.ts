import { readReceiptMedia } from './receipts-read'
import { verifiedReviewHost } from '../../bridge/verified-review-host'
import { afterEach, expect, it } from 'vitest'
import { randomUUID, createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, realpath, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { findExecutable } from '../analysis/paths'
import { projectOperation } from '../mcp-operation'
import { portableDigest } from '../project-layout'
import {
  active,
  actor,
  previewTask,
  loadTasks,
  update,
  type Context,
} from './tasks'
import { editionPath } from './server'
import { recordAssessment } from './render'
import {
  bindReviewChild,
  inviteReviewChild,
  childDelivery,
  requireReceipt,
  type ReviewBlock,
} from './receipts'
import { createReviewer } from '../production/reviewer'
import type { VideoProjectResult } from '../types'
import type { LlmClient } from '../../llm/client'
const ffmpeg = findExecutable('ffmpeg')
const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})
const signal = new AbortController().signal
function as<T>(ctx: Context, scope: string, call: () => T) {
  return projectOperation.run(
    {
      externalScope: scope,
      externalCurrent: () => true,
      observedRevision: 1,
      turn: 0,
      source: 'external_mcp',
      model: '',
      sessionId: ctx.sessionId,
      callId: randomUUID(),
      projectPath: ctx.projectPath,
      commits: [],
    },
    call,
  )
}
async function fixture(internal = false) {
  const projectPath = await realpath(
    await mkdtemp(join(tmpdir(), 'av-receipt-')),
  )
  roots.push(projectPath)
  const ctx = {
    projectPath,
    project: { projectId: randomUUID(), revision: 1, assets: [] },
    sessionId: 'director',
  } as unknown as VideoProjectResult
  const subjectId = randomUUID()
  const path = editionPath(ctx, { versionId: subjectId })
  await mkdir(dirname(path), { recursive: true })
  execFileSync(ffmpeg!, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=red:size=160x90:r=3:d=9,drawbox=color=blue:t=fill:enable=gte(t\\,4)',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=700:duration=9,volume=enable=lt(t\\,4):volume=0',
    '-c:v',
    'libx264',
    '-c:a',
    'aac',
    path,
  ])
  const sha256 = (await portableDigest(path))!
  const setup = async () => {
    await previewTask(ctx)
    await update(ctx, (db) => {
      const t = active(db)!
      t.versions.push({
        versionId: subjectId,
        sha256,
        author: t.owner,
        revision: 1,
        stage: 'fine',
        hasAudio: true,
        duration: 9,
        key: 'test',
        jobId: randomUUID(),
        createdAt: Date.now(),
        anchors: [],
        chapters: [],
        qc: [],
        feedbackIds: [],
      })
    })
    await recordAssessment(ctx, {
      versionId: subjectId,
      sha256,
      role: 'director',
      summary: '红色变成蓝色，伴随持续单音。',
      visual: 'full',
      audio: 'listened',
      issues: [],
    })
    return active(await loadTasks(ctx))!
  }
  const task = await (internal ? setup() : as(ctx, 'host/director', setup))
  return { ctx, subjectId, sha256, task }
}
it.runIf(ffmpeg)(
  'requires every real frame and WAV portion from the same authorized child, epoch and subject',
  async () => {
    const { ctx, subjectId, sha256, task } = await fixture()
    const scope = 'host/review/child'
    const { token, revoke } = inviteReviewChild({
      childSession: randomUUID(),
      current: () => true,
      subjectId,
      sha256,
      taskId: task.taskId,
      epoch: task.epoch,
      projectId: ctx.project.projectId,
    })
    const grant = bindReviewChild(token)!
    expect(bindReviewChild(token)).toBeUndefined()
    const blocks: ReviewBlock[] = []
    const invoke = (
      action: 'claim' | 'read' | 'confirm',
      window?: number,
      received?: string[],
    ) =>
      as(ctx, scope, () =>
        readReceiptMedia(ctx, { action, subjectId, sha256, window, received }),
      )
    await expect(invoke('claim')).rejects.toThrow()
    await childDelivery.run({ grant, blocks }, async () => {
      await invoke('claim')
      const reviewer = as(ctx, scope, () => actor(ctx))
      const receipt = async () => {
        const t = active(await loadTasks(ctx))!
        return requireReceipt(t, reviewer, subjectId, sha256)
      }
      await expect(receipt()).rejects.toThrow()
      for (const i of [0, 2, 1]) {
        blocks.length = 0
        const response = await invoke('read', i)
        const { challenge } = JSON.parse(
          (response.content[0] as { text: string }).text,
        )
        expect(blocks.filter((b) => b.type === 'image')).toHaveLength(9)
        expect(blocks.at(-1)?.type).toBe('audio')
        const received = blocks.map((b) =>
          createHash('sha256')
            .update(challenge)
            .update(Buffer.from(b.data, 'base64'))
            .digest('hex'),
        )
        await expect(
          invoke('confirm', i, received.slice(0, -1)),
        ).rejects.toThrow()
        await invoke('confirm', i, received)
        if (i !== 1) await expect(receipt()).rejects.toThrow()
      }
      const r = await receipt()
      expect(r.windows).toHaveLength(3)
      const t = active(await loadTasks(ctx))!
      expect(() => requireReceipt(t, 'someone', subjectId, sha256)).toThrow()
      expect(() => requireReceipt(t, reviewer, randomUUID(), sha256)).toThrow()
      expect(() =>
        requireReceipt(t, reviewer, subjectId, 'a'.repeat(64)),
      ).toThrow()
      expect(() =>
        requireReceipt(
          { ...t, epoch: t.epoch + 1 },
          reviewer,
          subjectId,
          sha256,
        ),
      ).toThrow()
      expect(t.versions[0]?.assessments).toHaveLength(1)
      revoke()
      await expect(invoke('read', 0)).rejects.toThrow()
    })
  },
  30000,
)
it.runIf(
  ffmpeg &&
    process.env.CUTROOM_LIVE_RECEIPT_TEST === '1' &&
    process.env.CUTROOM_HOST_ACP_MODEL,
)(
  'opt-in isolated host AV review of synthetic color and sound change',
  async () => {
    const { ctx, subjectId, sha256 } = await fixture(true)
    const { ProjectMediaGrants } =
      await import('../../harness/approval/project-media')
    const grants = new ProjectMediaGrants(ctx.projectPath)
    const recipient = 'antigravity-acp:' + process.env.CUTROOM_HOST_ACP_MODEL
    for (const kind of ['video', 'audio'])
      await grants.remember(
        {
          projectPath: ctx.projectPath,
          projectId: ctx.project.projectId,
          recipient,
        },
        'video_handoff_note:review-' + kind,
      )
    const result = await createReviewer({
      llm: {} as LlmClient,
      grants,
      ffmpegPath: async () => ffmpeg,
    })(ctx, { versionId: subjectId, sha256, maxCostUsd: 0 }, signal)
    console.log(JSON.stringify(result))
    expect(result.report).toBeDefined()
    const status = await recordAssessment(
      ctx,
      result.report!,
      result.reviewer!,
      result.evidence!,
    )
    const t = active(await loadTasks(ctx))!
    console.log(
      JSON.stringify({
        receipt: requireReceipt(t, result.reviewer!, subjectId, sha256),
        status,
      }),
    )
    expect(result.report?.audio).toBe('listened')
    expect(result.report?.visual).toBe('full')
    expect(result.report?.hostReview?.playback).toBeDefined()
    expect(status.independent).toBe(true)
  },
  600000,
)

it.runIf(ffmpeg)(
  'routes the assigned media and report through distinct MCP sessions with a test ACP receiver',
  async () => {
    const { vi } = await import('vitest')
    const { ExternalMcpSession } =
      await import('../../bridge/external-mcp-session')
    const acp = await import('../production/review-acp')
    const { ctx, subjectId, sha256 } = await fixture()
    const binding = {
      sessionId: ctx.sessionId,
      name: 'receipt-test',
      projectId: ctx.project.projectId,
      path: ctx.projectPath,
      key: 'sample',
      identity: randomUUID(),
    }
    const precision = vi.fn(async () => ({ runId: 'qa', state: 'analyzing' }))
    const session = new ExternalMcpSession(
      {
        resolveSessionId: () => ctx.sessionId,
        listToolSchemas: () =>
          ['video_handoff_read', 'video_handoff_note'].map((name) => ({
            name,
            description: '',
            parameters: {},
          })),
        resolveSkills: () => [],
        executeTool: async (_id, name, raw, _signal, execution) => {
          const args = raw as {
            media: Parameters<typeof readReceiptMedia>[1]
            assessment: Parameters<typeof recordAssessment>[1]
          }
          return as(ctx, execution!.externalScope!, async () => {
            if (name === 'video_handoff_read')
              return readReceiptMedia(ctx, args.media)
            const report = await recordAssessment(ctx, args.assessment)
            return {
              isError: false,
              content: [
                { type: 'text' as const, text: JSON.stringify(report) },
              ],
            }
          })
        },
      },
      {
        precision,
        list: async () => [binding],
        inspect: async () => binding,
        open: async () => binding,
        create: async () => binding,
        createRoot: async () => ctx.projectPath,
        transcripts: async () => [],
      },
      'host',
      () => ({ name: 'test', version: '1' }),
    )
    const connect = await session.call(
      'cutroom_project',
      { action: 'open', key: 'sample' },
      signal,
    )
    expect(connect).not.toHaveProperty('isError', true)
    const start = () =>
      session.call(
        'cutroom_project',
        { action: 'precision_start', brief: '保留原声' },
        signal,
      )
    expect(await start()).toHaveProperty('isError', true)
    expect(
      await verifiedReviewHost.run(
        { model: 'fixture', allowed: async () => false },
        start,
      ),
    ).toHaveProperty('isError', true)
    expect(precision).not.toHaveBeenCalled()
    expect(
      await verifiedReviewHost.run(
        { model: 'fixture', allowed: async () => true },
        start,
      ),
    ).not.toHaveProperty('isError', true)
    expect(precision).toHaveBeenCalledWith(binding, {
      model: 'fixture',
      brief: '保留原声',
    })

    await update(ctx, (db) => {
      const task = active(db)!
      task.owner = as(ctx, 'host/' + session.ownerHash, () => actor(ctx))
      const v = task.versions[0]!
      v.author = task.owner
      v.assessments![0]!.reviewer = task.owner
    })
    const windows: number[] = []
    const mock = vi
      .spyOn(acp, 'withReviewChild')
      .mockImplementation(async (_options, use) =>
        use(
          randomUUID(),
          async ({ frames, sound }) => {
            if (frames.length) {
              expect(sound?.toString('ascii', 0, 4)).toBe('RIFF')
              expect(frames.every((f) => f[0] === 255 && f[1] === 216)).toBe(
                true,
              )
              windows.push(frames.length)
              return JSON.stringify({
                visibleFrames: frames.length,
                audioReceived: true,
                video: '测试画面',
                audio: '本窗声轨',
              })
            }
            return JSON.stringify({
              assessment: {
                summary: '第四秒由红切到蓝，蜂鸣响起。',
                visual: 'full',
                audio: 'listened',
                issues: [],
                hostReview: {
                  observations: [
                    { kind: 'audio', at: 4, detail: '蜂鸣开始' },
                    { kind: 'video', at: 4, detail: '红色切成蓝色' },
                  ],
                  playback: [
                    { start: 0, end: 4, rate: 1, sync: '红色静音' },
                    { start: 4, end: 9, rate: 1, sync: '蓝色蜂鸣' },
                  ],
                },
              },
            })
          },
          'fixture',
        ),
      )
    try {
      vi.stubEnv('CUTROOM_HOST_ACP_MODEL', 'fixture')
      const dispatch = () =>
        session.call(
          'cutroom_project',
          { action: 'dispatch_review', subjectId, sha256 },
          signal,
        )
      expect(await dispatch()).toHaveProperty('isError', true)
      expect(
        await verifiedReviewHost.run(
          { model: 'fixture', allowed: async () => false },
          dispatch,
        ),
      ).toHaveProperty('isError', true)
      const response = await verifiedReviewHost.run(
        { model: 'fixture', allowed: async () => true },
        dispatch,
      )
      expect(response).not.toHaveProperty('isError', true)
      const poll = () =>
        session.call(
          'cutroom_project',
          { action: 'review_status', subjectId, sha256 },
          signal,
        )
      expect(JSON.stringify(response)).toContain('running')
      expect(
        await session.call(
          'cutroom_project',
          { action: 'review_status', subjectId, sha256: '0'.repeat(64) },
          signal,
        ),
      ).toHaveProperty('isError', true)
      await vi.waitFor(
        async () => expect(JSON.stringify(await poll())).toContain('submitted'),
        { timeout: 20000 },
      )
      expect(windows).toEqual([9, 9, 9])
      const t = active(await loadTasks(ctx))!
      const reviewed = t.versions[0]!.assessments!.at(-1)!
      expect(reviewed.role).toBe('independent')
      const { previewAssessment } = await import('./review-status')
      const edition = t.versions[0]!
      expect(previewAssessment(t, edition).independent).toBe(true)
      const noReceipt = { ...t, receipts: [] }
      expect(previewAssessment(noReceipt, edition)).toMatchObject({
        independent: false,
        gaps: [expect.stringContaining('凭据')],
      })
      for (const field of ['audio', 'visual'] as const) {
        const copy = structuredClone(edition)
        copy.assessments!.at(-1)![field] = 'none'
        const result = previewAssessment(t, copy)
        expect(result.independent).toBe(false)
        expect(result.gaps.join()).toContain(
          field === 'audio' ? '听取原声' : '读取画面',
        )
      }
      expect(previewAssessment(t, edition).independent).toBe(true)

      expect(
        requireReceipt(t, reviewed.reviewer, subjectId, sha256).windows,
      ).toHaveLength(3)
    } finally {
      session.closed.abort()
      mock.mockRestore()
      vi.unstubAllEnvs()
    }
  },
  30000,
)
it.runIf(ffmpeg)(
  'only exposes windows inside the assigned self-reviewed scene',
  async () => {
    const { ctx, subjectId, sha256, task } = await fixture()
    const { digest } = await import('./task-schema')
    const sceneId = 'first',
      fingerprint = 'f'.repeat(64)
    await update(ctx, (db) => {
      const t = active(db)!,
        v = t.versions[0]!
      v.assessments = []
      v.scenes = [
        {
          sceneId,
          name: 'first',
          fingerprint,
          content: fingerprint,
          registrationHash: fingerprint,
          start: 0,
          end: 2,
          reviewStart: 0,
          reviewEnd: 2,
          clipIds: [],
          motionIds: [],
          assetIds: [],
          sources: [],
          parents: [],
        },
      ]
      t.sceneState = {
        reports: [
          {
            taskId: t.taskId,
            epoch: t.epoch,
            sceneId,
            fingerprint,
            at: 1,
            observation: '整幕为红色',
            impact: '色彩清晰',
            audio: '没有响声',
            issues: [],
            versionId: subjectId,
            role: 'director',
            reviewer: t.owner,
            hostPrincipal: digest('host'),
            submittedAt: Date.now(),
            sha256,
          },
        ],
        rounds: [],
        decisions: [],
      }
    })
    const { token, revoke } = inviteReviewChild({
      childSession: randomUUID(),
      current: () => true,
      subjectId,
      sha256,
      taskId: task.taskId,
      epoch: task.epoch,
      projectId: ctx.project.projectId,
      sceneIds: [sceneId],
    })
    const grant = bindReviewChild(token)!
    const blocks: ReviewBlock[] = []
    const invoke = (
      action: 'claim' | 'read' | 'confirm',
      window?: number,
      received?: string[],
    ) =>
      as(ctx, 'host/review/child', () =>
        readReceiptMedia(ctx, { action, subjectId, sha256, window, received }),
      )
    await childDelivery.run({ grant, blocks }, async () => {
      const claim = await invoke('claim')
      expect(
        JSON.parse((claim.content[0] as { text: string }).text).windows,
      ).toEqual([{ window: 0, start: 0, end: 2, confirmed: false }])
      await expect(invoke('read', 1)).rejects.toThrow()
      const response = await invoke('read', 0)
      const { challenge } = JSON.parse(
        (response.content[0] as { text: string }).text,
      )
      expect(blocks.filter((b) => b.type === 'image')).toHaveLength(6)
      const received = blocks.map((b) =>
        createHash('sha256')
          .update(challenge)
          .update(Buffer.from(b.data, 'base64'))
          .digest('hex'),
      )
      await invoke('confirm', 0, received)
      const t = active(await loadTasks(ctx))!,
        reviewer = as(ctx, 'host/review/child', () => actor(ctx))
      expect(() =>
        requireReceipt(t, reviewer, subjectId, sha256, {
          sceneId,
          start: 0,
          end: 2,
        }),
      ).not.toThrow()
      expect(() => requireReceipt(t, reviewer, subjectId, sha256)).toThrow()
    })
    revoke()
  },
  30000,
)
it.runIf(ffmpeg)(
  'decodes the actual standalone image and audio asset without inventing the other track',
  async () => {
    const { decodeSubject } = await import('./receipts-media')
    const dir = await mkdtemp(join(tmpdir(), 'still-audio-'))
    roots.push(dir)
    const png = join(dir, 'view.png'),
      wav = join(dir, 'sound.wav')
    execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=red:size=128x72',
      '-frames:v',
      '1',
      png,
    ])
    execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=700:duration=4',
      wav,
    ])
    const image = await decodeSubject(png, undefined, signal, 0)
    expect(image.plan.kinds).toEqual(['image'])
    expect(image.blocks).toMatchObject([
      { type: 'image', mimeType: 'image/png' },
    ])
    const audio = await decodeSubject(wav, undefined, signal, 1)
    expect(audio.plan.kinds).toEqual(['audio'])
    expect(audio.plan.windows[1]?.tracks[0]).toMatchObject({
      first: 48000,
      count: 16000,
    })
    expect(audio.blocks).toMatchObject([
      { type: 'audio', mimeType: 'audio/wav' },
    ])
  },
  30000,
)
