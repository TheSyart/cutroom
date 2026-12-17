import { approvedSpeech } from './screenplay'
import { randomUUID } from 'node:crypto'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { projectOperation } from '../mcp-operation'
import {
  projectStructureSceneSchema,
  type VideoProject,
  type VideoProjectResult,
} from '../types'
import { shotDirectionSchema } from '../shot-direction'
import { resolveFilmStructureTree } from '../structure-tree'
import {
  directionChanges,
  directionPolicySchema,
  mergeDirectionReview,
} from './direction'
import {
  active,
  checkDirection,
  decide,
  directionSnapshot,
  guardDraft,
  loadTasks,
  publishChecked,
  taskAction,
} from './tasks'
import { explicitApproval, latestReply } from './agent'
import { withPilotReference } from '../production/context'
import type { SessionEvent } from '../../session-log/types'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})
const policy = directionPolicySchema.parse({
  direction: '原话保留，不能更改时间。',
  input: 'lockedScript',
  protectedFacts: ['14:23'],
  protectedCases: [{ assetId: 'a', start: 2, end: 3, label: '快递案例' }],
  duration: { minSeconds: 4, maxSeconds: 4 },
})
function film(): VideoProject {
  return {
    projectId: randomUUID(),
    schemaVersion: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    name: '演示',
    revision: 2,
    tracks: [{ id: 'v', index: 0, name: '画面', kind: 'video' }],
    assets: [
      {
        id: 'a',
        kind: 'video',
        path: 'a.mp4',
        displayName: 'a',
        duration: 4,
        width: 100,
        height: 100,
      },
    ],
    clips: [0, 2].map((start, i) => ({
      id: 'c' + i,
      assetId: 'a',
      trackId: 'v',
      sourceIn: start,
      sourceOut: start + 2,
      timelineStart: start,
      speed: 1,
      muted: false,
      volume: 1,
      transform: { scale: 1, x: 0, y: 0 },
    })),
    subtitles: [{ id: 's', text: '14:23', start: 2, end: 3 }],
    canvas: { fit: 'contain', background: '#000000' },
    motionScenes: [
      {
        id: 'm',
        name: '门口',
        mode: 'overlay',
        startFrame: 0,
        durationFrames: 30,
        sourceInFrame: 0,
        version: 1,
        story: '快递',
        objects: [
          {
            id: 'o',
            name: '标签',
            html: '<svg><text>14:23</text></svg>',
            draw: '',
            bounds: { x: 0, y: 0, width: 10, height: 10 },
            markers: [],
          },
        ],
      },
    ],
  }
}
async function snapshot() {
  const projectPath = await realpath(
    await mkdtemp(join(tmpdir(), 'direction-')),
  )
  roots.push(projectPath)
  return { sessionId: 's', projectPath, project: film() } as VideoProjectResult
}
describe('task direction at preview, authoring and locked publication', () => {
  it('reads two distinct rehearsals and timecoded planning hints without treating them as playback', () => {
    const project = film()
    const shot = shotDirectionSchema.parse({
      question: '何时送到？',
      subject: '包裹',
      action: '回看门口',
      form: 'card',
      evidence: { kind: 'unverified', missing: '需核对原片时间' },
      alternatives: [
        { narrative: '先问问题', staging: '检索记录' },
        { narrative: '先看包裹', staging: '倒叙回放' },
      ],
    })
    expect(
      shotDirectionSchema.safeParse({
        ...shot,
        alternatives: Array(2).fill(shot.alternatives![0]),
      }).success,
    ).toBe(false)
    expect(
      shotDirectionSchema.safeParse({ ...shot, evidence: { kind: 'source' } })
        .success,
    ).toBe(false)
    project.structure = {
      chapters: [
        {
          id: 'ch',
          code: 'A',
          title: '快递',
          scenes: [0, 1, 2].map((i) =>
            projectStructureSceneSchema.parse({
              id: 's' + i,
              code: 'A' + i,
              title: '快递',
              anchor: { kind: 'timeline_range', start: i, end: i + 1 },
              shot:
                i === 2
                  ? {
                      ...shot,
                      form: 'hold',
                      target: '时间',
                      gestureTarget: '地址',
                    }
                  : shot,
            }),
          ),
        },
      ],
    }
    const tree = resolveFilmStructureTree(project)
    expect(tree.chapters[0]!.scenes[0]!.shot).toEqual(shot)
    expect(tree.reviewHints).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ issue: '连续说明卡', start: 1, end: 2 }),
        expect.objectContaining({ issue: '手势落点不符', start: 2, end: 3 }),
        expect.objectContaining({ issue: '停顿目的待核对', start: 2, end: 3 }),
        expect.objectContaining({ issue: '缺少可见答案', start: 0, end: 1 }),
      ]),
    )
  })
  it('protects wording, voice, case coverage, order and duration while allowing styling, documented trims and music', () => {
    const before = film()
    const changes = (edit: (next: VideoProject) => void, p = policy) => {
      const next = structuredClone(before)
      edit(next)
      return directionChanges(p, before, next).join('\n')
    }
    expect(
      changes((p) => {
        p.subtitles[0]!.text = '14:24'
      }),
    ).toMatch(/字幕.*14:23.*14:24/)
    expect(
      changes((p) => {
        p.motionScenes![0]!.objects[0]!.html = '<em>14:24</em>'
      }),
    ).toMatch(/动效文字.*14:24/)
    expect(
      changes((p) => {
        p.motionScenes![0]!.objects[0]!.draw = "root.textContent='14:24'"
      }),
    ).toMatch(/动效文字/)
    expect(
      changes((p) => {
        p.clips[1]!.muted = true
      }),
    ).toMatch(/快递案例/)
    expect(
      changes((p) => {
        p.clips[0]!.volume = 0
      }),
    ).toMatch(/原声/)
    expect(
      changes((p) => {
        p.clips[0]!.assetId = 'replacement'
      }),
    ).toMatch(/配音/)
    expect(
      changes((p) => {
        p.clips[0]!.timelineStart = 2
        p.clips[1]!.timelineStart = 0
      }),
    ).toMatch(/调序/)
    expect(
      changes((p) => {
        p.clips[1]!.timelineStart = 3
      }),
    ).toMatch(/超出 4 秒/)
    expect(
      changes((p) => {
        p.clips.pop()
      }),
    ).toMatch(/不足 4 秒/)
    expect(
      changes(
        (p) => {
          p.clips[0]!.sourceIn = 1
        },
        directionPolicySchema.parse({
          direction: '缩短片头',
          input: 'shorten',
        }),
      ),
    ).toBe('')
    expect(
      changes(
        (p) => {
          p.clips[0]!.assetId = 'replacement'
        },
        directionPolicySchema.parse({
          direction: '批准重配，不改字幕',
          input: 'lockedScript',
          allowRedub: true,
          allowSplice: true,
        }),
      ),
    ).toBe('')
    expect(
      changes(
        (p) => {
          p.subtitles.push({ id: 'next', start: 3, end: 4, text: '送达' })
        },
        { ...policy, originalWording: '14:23送达' },
      ),
    ).toBe('')
    expect(
      changes(
        (p) => {
          p.subtitles.push({ id: 'next', start: 3, end: 4, text: '取件' })
        },
        { ...policy, originalWording: '14:23送达' },
      ),
    ).toMatch(/字幕/)
    expect(
      changes((p) => {
        p.subtitles[0]!.style = { bold: true }
        p.motionScenes![0]!.objects[0]!.html = '<b>14:23</b>'
        p.clips.push({
          ...p.clips[0]!,
          id: 'music',
          trackId: 'bg',
          assetId: 'music',
          audioUsage: { role: 'music' },
        })
      }),
    ).toBe('')
  })
  it('restores an approved direction when the replacement is declined and cannot activate a review-only bypass', async () => {
    const ctx = await snapshot()
    const create = async () => {
      const task = await taskAction(ctx, {
        kind: 'create',
        mode: 'ordinary',
        requestId: randomUUID(),
        policy,
      })
      if (!('pending' in task)) throw Error('missing task')
      return {
        taskId: task.taskId,
        epoch: task.epoch,
        questionId: task.pending!.questionId,
      }
    }
    const first = await create()
    await decide(ctx, { ...first, choice: 'approve', reply: '同意' })
    const second = await create()
    await decide(ctx, { ...second, choice: 'cancel', reply: '取消' })
    expect(active(await loadTasks(ctx))?.taskId).toBe(first.taskId)
    await expect(
      taskAction(ctx, {
        kind: 'takeover',
        taskId: second.taskId,
        epoch: second.epoch,
      }),
    ).rejects.toMatchObject({ code: 'task_transferred' })
  })
  it('never treats a selected subject name as user consent', () => {
    for (const text of ['只要看一下', '先别改', '同意']) {
      const content = withPilotReference(
        { subject: { bindingId: '同意\n通过' } },
        text,
      )
      const msg = latestReply(
        [
          {
            type: 'user/message',
            time: 2,
            data: {
              source: { kind: 'user' },
              content: [{ type: 'text', text: content }],
            },
          } as SessionEvent,
        ],
        1,
      )
      expect(msg?.text).toBe(text)
      expect(explicitApproval(msg!.text)).toBe(text === '同意')
    }
  })
  it.each(['external_mcp', 'codex_cli', 'builtin_agent'])(
    'shares revision and question checks for %s',
    async (source) => {
      const ctx = await snapshot()
      const external = source === 'external_mcp'
      const events: SessionEvent[] = []
      const reply = '同意'
      const userAnswer = () =>
        events.push({
          type: 'user/message',
          time: Date.now(),
          seq: events.length,
          data: {
            source: { kind: 'user' },
            content: [{ type: 'text', text: reply }],
          },
        } as SessionEvent)
      await projectOperation.run(
        {
          source,
          sessionId: 's',
          projectPath: ctx.projectPath,
          callId: randomUUID(),
          turn: 1,
          observedRevision: 2,
          model: 'fixture',
          commits: [],
        },
        async () => {
          const task = await taskAction(ctx, {
            kind: 'create',
            mode: 'managed',
            requestId: randomUUID(),
            policy,
          })
          if (!('pending' in task)) throw Error('missing task')
          const op = {
            taskId: task.taskId,
            epoch: task.epoch,
            questionId: task.pending!.questionId,
            choice: 'approve' as const,
            reply,
          }
          if (!external)
            await expect(decide(ctx, op, events)).rejects.toMatchObject({
              code: 'user_reply_required',
            })
          await expect(
            decide(ctx, { ...op, reply: 'Agent 自动批准' }, events),
          ).rejects.toMatchObject({ code: 'user_reply_required' })
          userAnswer()
          const receipt = await decide(ctx, op, events)
          expect(receipt.lastDecision?.evidence).toBe(
            external ? 'host_relay' : 'user_message',
          )
          const next = structuredClone(ctx.project)
          next.subtitles[0]!.text = '14:24'
          const review = mergeDirectionReview(
            undefined,
            policy,
            ctx.project,
            next,
            ['s', 2],
          )!
          expect(review.sourceCaptions[0]!.text).toBe('14:23')
          expect(review.candidateCaptions[0]!.text).toBe('14:24')
          const waiting = await checkDirection(ctx, review, next)
          expect(waiting?.status).toBe('pending_confirmation')
          expect((await checkDirection(ctx, review, next))?.questionId).toBe(
            waiting?.questionId,
          )
          const write = vi.fn(async () => true)
          await expect(publishChecked(ctx, next, write)).rejects.toMatchObject({
            code: 'direction_required',
          })
          await expect(guardDraft(ctx, next, write)).rejects.toMatchObject({
            code: 'direction_required',
          })
          expect(write).not.toHaveBeenCalled()
          const style = structuredClone(ctx.project)
          style.subtitles[0]!.style = { bold: true }
          expect(await checkDirection(ctx)).toBeUndefined()
          expect(await publishChecked(ctx, style, write)).toBe(true)
          const answer = { ...op, questionId: waiting!.questionId! }
          await expect(decide(ctx, op, events)).rejects.toMatchObject({
            code: 'stale_question',
          })
          userAnswer()
          await decide(ctx, answer, events)
          await expect(publishChecked(ctx, next, write)).rejects.toMatchObject({
            code: 'revision_conflict',
          })
          await checkDirection(ctx, review, next)
          expect(await publishChecked(ctx, next, write)).toBe(true)
          const other = structuredClone(next)
          other.subtitles[0]!.text = '20:00'
          await expect(publishChecked(ctx, other, write)).rejects.toMatchObject(
            { code: 'direction_required' },
          )
          expect(await directionSnapshot(ctx)).toContain(task.taskId)
          expect(active(await loadTasks(ctx))?.answers).toHaveLength(2)
        },
      )
    },
  )
  it('refuses ambiguous and negative replies', () => {
    for (const reply of [
      '...',
      '不同意',
      '不可以',
      'Agent 已确认',
      '假设同意',
      '先别确认',
      'self-approved',
      '不确定，可以吗？',
      '尚未确认',
      '请等待用户确认',
    ])
      expect(explicitApproval(reply), reply).toBe(false)
  })
})

it('preserves native sound on first full footage placement with locked captions', () => {
  const before = film()
  const after = structuredClone(before)
  const p = {
    ...policy,
    input: 'footage' as const,
    lockWording: true,
    allowRedub: false,
  }
  before.clips = []
  const c = after.clips[0]!
  c.sourceOut = 4
  after.clips = [c]
  const check = () => directionChanges(p, before, after).join(' ')
  expect(check()).not.toContain('新增或替换配音')
  c.sourceOut = 3
  expect(check()).toContain('新增或替换配音')
  c.sourceOut = 4
  c.volume = 0.5
  expect(check()).toContain('新增或替换配音')
  c.volume = 1
  after.assets[0]!.path = 'replacement.mp4'
  expect(check()).toContain('新增或替换配音')
  after.assets[0]!.path = before.assets[0]!.path
  before.assets.push({ ...before.assets[0]!, id: 'other' })
  expect(check()).toContain('新增或替换配音')
})

it('only lets the exact first synthesis pass a locked script and keeps other speech protected', () => {
  const text = '桌角为什么没动？'
  const p = directionPolicySchema.parse({
    direction: '保留原文',
    input: 'lockedScript',
    originalWording: text,
    screenplay: {
      revision: 1,
      segments: [
        {
          id: 'a',
          speech: text,
          caption: text,
          motion: '跟踪',
          camera: '平移',
          bgm: '静默',
          sfx: '静默',
          shots: [
            { cue: '桌角', action: '平移', camera: '固定', sound: '静默' },
          ],
        },
      ],
    },
  })
  const before = film()
  const after = structuredClone(before)
  after.tracks.push({ id: 'audio', kind: 'audio', name: '旁白', index: 1 })
  after.assets.push({
    id: 'tts',
    kind: 'audio',
    duration: 2,
    width: null,
    height: null,
    path: 'speech.wav',
    displayName: '旁白',
  })
  after.clips.push({
    ...after.clips[0]!,
    trackId: 'audio',
    id: 'voice',
    assetId: 'tts',
  })
  const check = () => directionChanges(p, before, after).join(' ')
  expect(check()).toContain('新增或替换配音')
  expect(approvedSpeech.run({ assetId: 'tts', text, revision: 1 }, check)).toBe(
    '',
  )
  expect(
    approvedSpeech.run({ assetId: 'tts', text, revision: 2 }, check),
  ).toContain('新增或替换配音')
  expect(
    approvedSpeech.run({ assetId: 'tts', text: '另一版', revision: 1 }, check),
  ).toContain('新增或替换配音')
  after.clips.at(-1)!.trackId = 'v'
  expect(
    approvedSpeech.run({ assetId: 'tts', text, revision: 1 }, check),
  ).toContain('跨素材叙事拼接')
  after.clips.shift()
  expect(
    approvedSpeech.run({ assetId: 'tts', text, revision: 1 }, check),
  ).toContain('原声被删减')
})
