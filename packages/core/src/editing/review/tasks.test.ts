import { seedReview } from './scenes-test-fixture'
import { actor } from './tasks'
import { recheckPlan } from './recheck'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  mkdir,
  mkdtemp,
  realpath,
  rm,
  writeFile,
  readFile,
  cp,
} from 'node:fs/promises'
import { describe, it, expect, afterEach } from 'vitest'
import { projectOperation } from '../mcp-operation'
import { portableDigest } from '../project-layout'
import { defaultProjectSettings } from '../project-manifest'
import type { VideoProjectResult } from '../types'
import {
  taskAction,
  view,
  decide,
  checkDirection,
  active,
  loadTasks,
  update,
  publishChecked,
  type Edition,
} from './tasks'
import {
  requireSelection,
  creativeProgress,
  rehearsalPermit,
  currentChoices,
} from './creative'
import { feedbackSnapshot } from './tasks'
import { deliver, sourceKey, recordAssessment } from './render'
import { submit, editionPath, ReviewServer } from './server'

const dirs: string[] = []
async function fixture() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-task-')))
  dirs.push(root)
  return {
    sessionId: 's',
    projectPath: root,
    project: {
      projectId: randomUUID(),
      name: 'A',
      revision: 2,
      assets: [],
      clips: [],
    },
  } as unknown as VideoProjectResult
}
afterEach(async () => {
  for (const p of dirs.splice(0)) await rm(p, { recursive: true, force: true })
})
function as<T>(s: VideoProjectResult, agent: string, fn: () => Promise<T>) {
  return projectOperation.run(
    {
      source: 'external_mcp',
      projectPath: s.projectPath,
      sessionId: 's',
      externalScope: agent,
      turn: 0,
      observedRevision: 2,
      callId: randomUUID(),
      model: '',
      commits: [],
    },
    fn,
  )
}
async function create(
  s: VideoProjectResult,
  mode: 'ordinary' | 'managed' = 'ordinary',
) {
  const t = await taskAction(s, {
    kind: 'create',
    mode,
    policy: {
      direction: '保留原声',
      protectedSections: [],
      allowReorder: true,
      allowSplice: false,
    },
    requestId: randomUUID(),
  })
  if (!('pending' in t)) throw Error('missing task')
  return {
    taskId: t.taskId,
    epoch: t.epoch,
    questionId: t.pending!.questionId,
    choice: 'approve' as const,
    reply: '好，保留原声',
  }
}
async function candidate(s: VideoProjectResult) {
  const versionId = randomUUID()
  const path = editionPath(s, { versionId })
  await mkdir(join(s.projectPath, '.cutroom', 'reviews'), { recursive: true })
  await writeFile(path, versionId + '-verified-by-previous-render')
  const { key } = await sourceKey(s, defaultProjectSettings())
  const v: Edition = {
    key,
    versionId,
    stage: 'final',
    revision: 2,
    duration: 4,
    sha256: (await portableDigest(path))!,
    createdAt: 1,
    qc: [],
    jobId: randomUUID(),
    anchors: [],
    chapters: [],
    feedbackIds: [],
  }
  await update(s, (db) => {
    Object.assign(v, feedbackSnapshot(active(db)!), {
      author: active(db)!.owner,
    })
    active(db)!.versions.push(v)
  })
  return v
}
async function checked(s: VideoProjectResult, v: Edition) {
  const base = {
    versionId: v.versionId,
    sha256: v.sha256,
    visual: 'full' as const,
    audio: 'listened' as const,
    summary: '已看完整版本',
    issues: [],
  }
  await recordAssessment(s, { ...base, role: 'director' })
  const reviewer = 'c'.repeat(64)
  await update(s, (db) => {
    const t = active(db)!
    seedReview(
      t,
      t.versions.find((e) => e.versionId === v.versionId)!,
      reviewer,
    )
  })
  await recordAssessment(s, { ...base, role: 'independent' }, reviewer, {
    source: 'host',
    hostSession: reviewer,
    recipientHash: 'host',
    start: 0,
    end: v.duration,
    media: [],
    observations: [
      { at: 1, kind: 'video', detail: '轮廓清晰' },
      { at: 1, kind: 'audio', detail: '原声清晰' },
    ],
  })
}
describe('task-scoped review protocol', () => {
  it('binds a proposed direction to the question and preserves the original when declined', async () => {
    const s = await fixture()
    const d = await create(s)
    await decide(s, d)
    const propose = async () =>
      taskAction(s, {
        kind: 'propose',
        epoch: 1,
        taskId: d.taskId,
        change: '改为倒叙',
        policy: {
          direction: '倒叙，保留原声',
          allowReorder: true,
          allowSplice: false,
          protectedSections: [],
        },
      })
    await propose()
    const current = active(await loadTasks(s))!
    expect(current.policy.direction).toBe('保留原声')
    await decide(s, {
      ...d,
      choice: 'revise',
      questionId: current.pending!.questionId,
      reply: '暂时不改',
    })
    await propose()
    await expect(
      decide(s, { ...d, questionId: current.pending!.questionId }),
    ).rejects.toMatchObject({ code: 'stale_question' })
    const next = active(await loadTasks(s))!
    await decide(s, {
      ...d,
      questionId: next.pending!.questionId,
      reply: '采用倒叙',
    })
    expect(active(await loadTasks(s))!.policy.direction).toBe('倒叙，保留原声')
  })
  it('keeps reads passive and rejects stale answers and commits after explicit transfer', async () => {
    const s = await fixture()
    const d = await as(s, 'a', () => create(s))
    await as(s, 'b', () => view(s, 'task'))
    await as(s, 'b', () =>
      taskAction(s, { taskId: d.taskId, epoch: 1, kind: 'takeover' }),
    )
    await expect(as(s, 'a', () => decide(s, d))).rejects.toMatchObject({
      code: 'task_transferred',
    })
    await expect(
      as(s, 'b', () => decide(s, { ...d, epoch: 2 })),
    ).rejects.toMatchObject({ code: 'stale_question' })
    const current = active(await loadTasks(s))!
    const valid = { ...d, epoch: 2, questionId: current.pending!.questionId }
    await as(s, 'b', () => decide(s, valid))
    await as(s, 'b', () => decide(s, valid))
    expect(active(await loadTasks(s))!.answers).toHaveLength(1)
    await as(s, 'b', async () => {
      await checkDirection(s)
      await as(s, 'a', () =>
        taskAction(s, { taskId: d.taskId, epoch: 2, kind: 'takeover' }),
      )
      await expect(
        publishChecked(s, s.project, async () => {
          throw Error('wrote')
        }),
      ).rejects.toMatchObject({ code: 'task_transferred' })
    })
    expect(active(await loadTasks(s))!.approved).toBe(true)
    const copy = await fixture()
    await cp(
      join(s.projectPath, '.cutroom'),
      join(copy.projectPath, '.cutroom'),
      { recursive: true },
    )
    await expect(
      loadTasks({ ...s, projectPath: copy.projectPath }),
    ).rejects.toMatchObject({ code: 'task_identity_mismatch' })
  })
  it('queues a batch exactly once and prevents stale answers or queue state from finalizing', async () => {
    const s = await fixture()
    const d = await create(s)
    await decide(s, d)
    const v = await candidate(s)
    const body = {
      batchId: randomUUID(),
      items: [0, 1, 2].map((at) => ({
        at,
        versionId: v.versionId,
        text: '检查动作',
      })),
    }
    const post = () => update(s, (db) => submit(active(db)!, body))
    const items = await Promise.all([post(), post()])
    expect(items[0]).toEqual(items[1])
    const state = active(await loadTasks(s))!
    expect(state.feedback).toHaveLength(3)
    const feedbackId = state.feedback[0]!.feedbackId
    const target = { taskId: d.taskId, epoch: 1, feedbackId }
    await taskAction(s, { kind: 'claim', ...target })
    const newer = await candidate(s)
    await expect(
      taskAction(s, {
        kind: 'result',
        ...target,
        versionId: v.versionId,
        at: 1,
        summary: '误用旧版',
      }),
    ).rejects.toMatchObject({ code: 'task_conflict' })
    await taskAction(s, {
      kind: 'result',
      ...target,
      versionId: newer.versionId,
      at: 1,
      summary: '复核了原画',
    })
    const settings = defaultProjectSettings()
    await expect(
      deliver(s, settings, v.versionId, '复检', '确认', async () => ({
        snapshot: s,
        settings,
      })),
    ).rejects.toMatchObject({ code: 'feedback_pending' })
  })
  it.each(['managed', 'ordinary'] as const)(
    'checks settings, approval and identity for %s',
    async (mode) => {
      const s = await fixture()
      await decide(s, await create(s, mode))
      const v = await candidate(s)
      const settings = defaultProjectSettings()
      const run = (confirm?: string) =>
        deliver(s, settings, v.versionId, '已核对音画', confirm, async () => ({
          snapshot: s,
          settings,
        }))
      if (mode === 'ordinary')
        await expect(run()).rejects.toMatchObject({
          code: 'confirmation_required',
        })
      settings.defaultExport.brandOutro = !settings.defaultExport.brandOutro
      await expect(run('确认')).rejects.toMatchObject({
        code: 'delivery_unverified',
      })
      settings.defaultExport.brandOutro = !settings.defaultExport.brandOutro
      if (mode === 'managed') {
        await expect(run()).rejects.toMatchObject({
          code: 'creative_review_required',
        })
        const r = {
          versionId: v.versionId,
          sha256: v.sha256,
          visual: 'full',
          audio: 'technical',
          role: 'independent',
          issues: [],
          summary: '全片已回看',
        } as const
        await expect(
          recordAssessment(s, { ...r, issues: [] }),
        ).rejects.toMatchObject({ code: 'reviewer_conflict' })
        const result = await recordAssessment(s, {
          ...r,
          issues: [],
          role: 'director',
          fallbackReason: '没有可用独立审片资源',
        })
        expect(result.gaps).toContain('未实际听音')
      }
      await expect(run('确认')).rejects.toMatchObject({
        code: 'creative_review_required',
      })
      await checked(s, v)
      const delivered = await run(mode === 'ordinary' ? '确认' : undefined)
      expect(await portableDigest(delivered.exportPath)).toBe(v.sha256)
      expect((await run()).replayed).toBe(true)
      await writeFile(delivered.exportPath, 'changed')
      await expect(run()).rejects.toMatchObject({ code: 'delivery_unverified' })
    },
  )
  it('serves only authorized media, refuses cross-site writes and expires on revocation', async () => {
    const s = await fixture()
    const d = await create(s)
    await decide(s, d)
    const v = await candidate(s)
    const server = new ReviewServer()
    try {
      const url = await server.link(s, s.projectPath, d.taskId)
      const file = url + v.versionId + '.mp4'
      const range = await fetch(file, { headers: { Range: 'bytes=-4' } })
      expect(range.status).toBe(206)
      expect(await range.text()).toBe('nder')
      expect(
        (await fetch(file, { headers: { Range: 'bytes=100-' } })).status,
      ).toBe(416)
      expect(
        (
          await fetch(url + 'batches', {
            method: 'POST',
            headers: { Origin: 'https://example.invalid' },
          })
        ).status,
      ).toBe(403)
      expect((await fetch(url + 'timeline.json')).status).toBe(404)
      await writeFile(editionPath(s, v), 'swapped')
      expect((await fetch(file)).status).toBe(410)
      const before = await readFile(
        join(s.projectPath, '.cutroom', 'review-tasks.json'),
      )
      server.revoke(s.projectPath)
      await expect(fetch(file)).rejects.toThrow()
      expect(
        await readFile(join(s.projectPath, '.cutroom', 'review-tasks.json')),
      ).toEqual(before)
    } finally {
      server.close()
    }
  })
})

it('ties a re-opened item to its newest claim and validates actual repair bytes', async () => {
  const s = await fixture()
  const d = await create(s)
  await decide(s, d)
  const v = await candidate(s)
  const rows = await update(s, (db) =>
    submit(active(db)!, {
      batchId: randomUUID(),
      items: [{ versionId: v.versionId, at: 1, text: '修线头' }],
    }),
  )
  const target = { taskId: d.taskId, epoch: 1, feedbackId: rows[0]!.feedbackId }
  const claim = () => taskAction(s, { kind: 'claim', ...target })
  const result = (v: Edition) =>
    taskAction(s, {
      kind: 'result',
      ...target,
      at: 1,
      versionId: v.versionId,
      summary: '已修复',
    })
  const beforeClaim = await candidate(s)
  await claim()
  await expect(result(beforeClaim)).rejects.toMatchObject({
    code: 'task_conflict',
  })
  const first = await candidate(s)
  await result(first)
  await update(s, (db) => {
    active(db)!.feedback[0]!.status = 'queued'
  })
  await claim()
  await expect(result(first)).rejects.toMatchObject({ code: 'task_conflict' })
  const swapped = await candidate(s)
  await writeFile(editionPath(s, swapped), 'changed')
  await expect(result(swapped)).rejects.toMatchObject({
    code: 'review_unavailable',
  })
  const final = await candidate(s)
  await result(final)
  await checked(s, final)
  const settings = defaultProjectSettings()
  await deliver(
    s,
    settings,
    final.versionId,
    '已复核',
    '确认本版',
    async () => ({ snapshot: s, settings }),
  )
  expect(active(await loadTasks(s))!.feedback[0]?.status).toBe('resolved')
  settings.defaultExport.brandOutro = !settings.defaultExport.brandOutro
  await expect(
    deliver(s, settings, final.versionId, '复用', '确认', async () => ({
      snapshot: s,
      settings,
    })),
  ).rejects.toMatchObject({ code: 'delivery_unverified' })
})

it('keeps independent repair requests unique and never overwrites them with a director pass', async () => {
  const s = await fixture()
  await decide(s, await create(s, 'managed'))
  const v = await candidate(s)
  const input = {
    versionId: v.versionId,
    sha256: v.sha256,
    role: 'independent' as const,
    visual: 'frames' as const,
    audio: 'none' as const,
    summary: '边缘断裂',
    issues: [
      {
        at: 1,
        severity: 'required' as const,
        observation: '卡片转动时线头断开',
      },
    ],
  }
  const report = () => as(s, 'independent', () => recordAssessment(s, input))
  expect((await report()).required.length).toBe(1)
  expect((await report()).replayed).toBe(true)
  expect(active(await loadTasks(s))!.feedback).toHaveLength(1)
  const self = await recordAssessment(s, {
    ...input,
    role: 'director',
    visual: 'full',
    fallbackReason: '未获得全片独立回看',
    issues: [],
  })
  const versions = active(await loadTasks(s))!.versions
  const brief = {
    goal: 'test',
    genres: ['original' as const],
    intent: [
      {
        window: { start: 11, end: 12 },
        focus: 'line',
        change: 'turn',
        misreading: 'gap',
      },
    ],
  }
  const prev = {
    ...versions.at(-1)!,
    locator: {
      start: 10,
      length: 4,
      base: 'x',
      events: [],
      motion: [],
      subjects: [],
    },
  }
  expect(recheckPlan([prev], brief)).toMatchObject({
    total: 1,
    items: [
      { at: 1, projectAt: 11, from: 0, to: 2, intent: { focus: 'line' } },
    ],
  })
  const other = {
    ...prev,
    versionId: randomUUID(),
    sha256: 'a'.repeat(64),
    assessments: [],
  }
  expect(recheckPlan([prev, other], brief)).toMatchObject({
    total: 0,
    compare: { versionId: v.versionId, total: 1 },
  })
  expect(recheckPlan([prev, { ...other, duration: 3 }], brief)).toBeUndefined()
  expect(self.required).toHaveLength(1)
})

it('edits a single creative version directly without clearing the independent review obligation', async () => {
  const s = await fixture()
  const t = await taskAction(s, {
    kind: 'create',
    mode: 'managed',
    requestId: randomUUID(),
    policy: {
      direction: '改进现有版本',
      input: 'topic',
      protectedSections: [],
      allowReorder: false,
      allowSplice: false,
    },
  })
  if (!('pending' in t)) throw Error('missing')
  await decide(s, {
    taskId: t.taskId,
    epoch: 1,
    questionId: t.pending!.questionId,
    reply: '确认',
    choice: 'approve',
  })
  const read = async () => active(await loadTasks(s))!
  expect(creativeProgress(await read())?.next).toBe('assemble')
  const v = await candidate(s)
  const state = await read()
  requireSelection(state, s)
  expect(creativeProgress(state)?.next).toBe('blind')
  const { verifyAssessment } = await import('./assessment')
  expect(() => verifyAssessment(state, v)).toThrow()
  delete state.creative!.brief.alternatives
  expect(() => requireSelection(state, s)).toThrow(/选择/)
})

it('freezes creative policy, rejects unseen or duplicate takes and shares one bounded retry history across owners', async () => {
  const s = await fixture()
  const requestId = randomUUID()
  const t = await taskAction(s, {
    kind: 'create',
    mode: 'managed',
    requestId,
    policy: {
      direction: '两个相反视角',
      input: 'topic',
      creative: {
        genres: ['emotion', 'documentary'],
        goal: '辨认关系变化',
        alternatives: true,
        requiredWindows: [{ start: 3.4, end: 3.8 }],
        limits: { maxCostUsd: 1, maxRevisions: 2 },
      },
      allowReorder: false,
      allowSplice: false,
      protectedSections: [],
    },
  })
  if (!('pending' in t)) throw Error('missing')
  const approved = await decide(s, {
    taskId: t.taskId,
    epoch: 1,
    questionId: t.pending!.questionId,
    reply: '确认',
    choice: 'approve',
  })
  expect(approved.creative?.standards.genres).toHaveLength(2)
  const v = await candidate(s),
    w = await candidate(s)
  const candidates = [v, w].map((x) => ({
    versionId: x.versionId,
    keyMoments: [{ start: 3.2, end: 3.9 }],
    observation: '落点没有遮挡',
  }))
  const action = {
    kind: 'direct' as const,
    requestId: randomUUID(),
    taskId: t.taskId,
    epoch: 1,
    decision: {
      kind: 'compare' as const,
      candidates,
      winner: v.versionId,
      reason: '关键变化完整',
    },
  }
  await expect(taskAction(s, action)).rejects.toMatchObject({
    code: 'creative_review_required',
  })
  for (const x of [v, w])
    await recordAssessment(s, {
      versionId: x.versionId,
      sha256: x.sha256,
      role: 'director',
      visual: 'full',
      audio: 'listened',
      summary: '完整复看关系变化',
      fallbackReason: '无独立通道',
      issues: [],
    })
  await expect(taskAction(s, action)).rejects.toMatchObject({
    code: 'creative_review_required',
  })
  for (const x of [v, w]) {
    await checked(s, x)
    await update(s, (db) => {
      const reports = active(db)!.versions.find(
        (y) => y.versionId === x.versionId,
      )!.assessments!
      const blind = reports.at(-1)!
      Object.assign(blind.evidence!, {
        protocol: 2,
        phase: 'blind',
        standardId: active(db)!.creative!.standardId,
      })
      const reviewer = 'd'.repeat(64)
      reports.push({
        ...blind,
        reviewer,
        evidence: {
          ...blind.evidence!,
          hostSession: reviewer,
          phase: 'informed',
          firstLook: blind.reviewer,
        },
      })
    })
  }
  await expect(
    taskAction(s, {
      ...action,
      decision: {
        ...action.decision,
        candidates: [candidates[0]!, candidates[0]!],
      },
    }),
  ).rejects.toThrow(/重复/)
  await expect(
    taskAction(s, {
      ...action,
      decision: {
        ...action.decision,
        candidates: candidates.map((c) => ({
          ...c,
          keyMoments: [{ start: 1, end: 5 }],
        })),
      },
    }),
  ).rejects.toThrow(/超出/)
  const state = async () => active(await loadTasks(s))!
  const before = await state()
  expect(() => requireSelection(before, s)).toThrow(/选择/)
  expect(creativeProgress(before)?.next).toBe('compare')
  await expect(
    taskAction(s, {
      ...action,
      decision: {
        ...action.decision,
        candidates: candidates.map((c) => ({
          ...c,
          keyMoments: [{ start: 0, end: 2 }],
        })),
      },
    }),
  ).rejects.toMatchObject({ code: 'creative_window_missing' })
  expect(await taskAction(s, action)).toMatchObject({ replayed: false })
  const chosen = await state()
  requireSelection(chosen, s)
  expect(creativeProgress(chosen)?.previousBest).toEqual([v.versionId])
  expect(() => rehearsalPermit(chosen, [], 0, 4, 1)).toThrow(/资源上限/)
  const local = structuredClone(chosen)
  local.creative!.history[0]!.decision = {
    kind: 'compare',
    candidates,
    reason: '两版均弃选',
  }
  expect(currentChoices(local)).toHaveLength(0)
  expect(() => requireSelection(local, s)).toThrow(/选择/)
  expect(await taskAction(s, action)).toMatchObject({ replayed: true })
  const revision = {
    ...action,
    requestId: randomUUID(),
    decision: {
      kind: 'revise' as const,
      versionId: v.versionId,
      scope: 'restage' as const,
      cause: '次要物体抢焦点',
      expectedGain: '看清交接',
      stopWhen: '能准确复述',
      upperCostUsd: 0.8,
    },
  }
  await taskAction(s, revision)
  await taskAction(s, revision)
  await as(s, 'second', async () => {
    await taskAction(s, { kind: 'takeover', taskId: t.taskId, epoch: 1 })
    await expect(
      taskAction(s, { ...revision, epoch: 2, requestId: randomUUID() }),
    ).rejects.toMatchObject({ code: 'creative_budget_exhausted' })
    const c = active(await loadTasks(s))!.creative!
    expect(c).toMatchObject({ reservedUsd: 0.8, revisionCount: 1 })
    expect(c.history).toHaveLength(2)
  })
})

it.each([true, false])(
  'requires a distinct host review connection and verifies sound coverage (hasAudio=%s)',
  async (hasAudio) => {
    const s = await fixture()
    const owner = <T>(fn: () => Promise<T>) => as(s, 'host/owner', fn)
    const v = await owner(async () => {
      await decide(s, await create(s, 'managed'))
      const v = await candidate(s)
      await update(s, (db) => {
        active(db)!.versions[0]!.hasAudio = hasAudio
      })
      return v
    })
    const base = {
      versionId: v.versionId,
      sha256: v.sha256,
      visual: 'full' as const,
      summary: '观察版本',
      issues: [],
    }
    const report = {
      ...base,
      role: 'independent' as const,
      audio: 'none' as const,
      hostReview: {
        subagent: true as const,
        freshContext: true as const,
        observations: [
          { kind: 'video' as const, at: 1, detail: '人物在画面中央' },
        ],
      },
    }
    const submit = (scope: string) =>
      as(s, scope, () => recordAssessment(s, report))
    await expect(submit('host/review/child')).rejects.toMatchObject({
      code: 'reviewer_conflict',
    })
    await owner(() =>
      recordAssessment(s, {
        ...base,
        role: 'director',
        audio: hasAudio ? 'listened' : 'none',
      }),
    )
    for (const scope of [
      'host/review/owner',
      'host/other',
      'other/review/child',
    ])
      await expect(submit(scope)).rejects.toMatchObject({
        code: 'reviewer_conflict',
      })
    await expect(submit('host/review/child')).rejects.toMatchObject({
      code: 'reviewer_conflict',
    })
    await as(s, 'host/review/child', () =>
      update(s, (db) => {
        const t = active(db)!
        seedReview(t, t.versions[0]!, actor(s))
      }),
    )
    expect((await submit('host/review/child')).independent).toBe(!hasAudio)
    const settings = defaultProjectSettings()
    const publish = () =>
      owner(() =>
        deliver(s, settings, v.versionId, '核对', undefined, async () => ({
          snapshot: s,
          settings,
        })),
      )
    if (hasAudio) {
      await expect(publish()).rejects.toMatchObject({
        code: 'creative_review_required',
      })
      await as(s, 'host/review/child', () =>
        recordAssessment(s, {
          ...report,
          audio: 'listened',
          hostReview: {
            ...report.hostReview,
            observations: [
              ...report.hostReview.observations,
              { kind: 'audio', at: 1, detail: '听到清晰台词' },
            ],
          },
        }),
      )
    }
    expect((await publish()).status).toBe('delivered')
  },
)

it('delivers an optional SRT for the exact reviewed version without replacing an existing file', async () => {
  const s = await fixture()
  s.project.subtitles = [
    { id: randomUUID(), start: 0.1, end: 1, text: '审片字幕' },
  ] as typeof s.project.subtitles
  await decide(s, await create(s, 'managed'))
  const v = await candidate(s)
  await checked(s, v)
  const settings = defaultProjectSettings()
  const publish = () =>
    deliver(
      s,
      settings,
      v.versionId,
      '复核',
      undefined,
      async () => ({ snapshot: s, settings }),
      true,
    )
  const base = join(s.projectPath, 'exports', 'Cutroom-' + v.versionId)
  await mkdir(join(s.projectPath, 'exports'), { recursive: true })
  await writeFile(base + '.srt', '原有字幕')
  await expect(publish()).rejects.toMatchObject({ code: 'delivery_unverified' })
  expect(active(await loadTasks(s))?.deliveries.at(-1)?.status).toBe(
    'preparing',
  )
  await expect(readFile(base + '.mp4')).rejects.toMatchObject({
    code: 'ENOENT',
  })
  expect(await readFile(base + '.srt', 'utf8')).toBe('原有字幕')
  await rm(base + '.srt')
  const first = await publish()
  if (!('srtPath' in first) || !first.srtPath) throw Error('Missing SRT')
  expect(await readFile(first.srtPath, 'utf8')).toContain(
    '00:00:00,100 --> 00:00:01,000\n审片字幕',
  )
  expect((await publish()).replayed).toBe(true)
  await writeFile(first.srtPath, '手改字幕')
  await expect(publish()).rejects.toMatchObject({ code: 'delivery_unverified' })
  expect(await readFile(first.srtPath, 'utf8')).toBe('手改字幕')
})

it('limits a child to reading exactly one edition without user feedback or other versions', async () => {
  const s = await fixture()
  const d = await create(s)
  await decide(s, d)
  const v = await candidate(s)
  const server = new ReviewServer()
  try {
    const page = await server.link(s, s.projectPath, d.taskId)
    const media = await server.mediaLink(s, v.versionId, v.sha256)
    expect(media).not.toContain(page)
    expect(
      (await fetch(media, { headers: { Range: 'bytes=0-7' } })).status,
    ).toBe(206)
    for (const route of ['state', 'batches', '', randomUUID() + '.mp4'])
      expect((await fetch(new URL(route || './', media))).status).toBe(410)
    expect((await fetch(media, { method: 'POST' })).status).toBe(410)
    await expect(server.mediaLink(s, v.versionId, 'other')).rejects.toThrow()
    expect((await fetch(page + 'state')).status).toBe(200)
    server.revoke(s.projectPath)
    await expect(fetch(media)).rejects.toThrow()
  } finally {
    server.close()
  }
})

it('keeps the original direction question and start link instead of asking for a second motion approval', async () => {
  const s = await fixture()
  const { taskId, questionId } = await create(s)
  const { createMotionTools } = await import('../motion-tools')
  const reviewUrl = 'http://127.0.0.1:1234/r/test/'
  const tool = createMotionTools(
    {
      inspect: async () => s,
    } as unknown as import('../project-store').VideoProjectService,
    () => 'test',
    {
      agentExport: {
        reviewSiteDirectory: s.projectPath,
        getReviewServer: async () =>
          ({ link: async () => reviewUrl }) as unknown as ReviewServer,
      },
      questions: {
        ask: async () => {
          throw Error('duplicate approval')
        },
      },
    },
  ).find((t) => t.name === 'video_motion_propose')!
  const args = tool.parse({
    summary: '泳池安全',
    scenes: [
      {
        name: '泳池',
        mode: 'overlay',
        startSeconds: 0,
        durationSeconds: 3,
        intent: '逐步呈现',
      },
    ],
  })
  const result = await tool.execute(args as never, {
    agent: {
      id: s.sessionId,
      position: { turn: 1 },
      session: { events: [] },
    } as unknown as import('../../harness/agent/agent').Agent,
    callId: 'call',
    name: tool.name,
    arguments: args,
    signal: new AbortController().signal,
    deferContext: () => {},
    concludeTurn: () => {},
  })
  expect(JSON.parse(String(result))).toMatchObject({
    status: 'pending_confirmation',
    taskId,
    questionId,
    reviewUrl,
  })
  expect(active(await loadTasks(s))?.approved).toBe(false)
})

it.each(['ordinary', 'managed'] as const)(
  'requires a current grant and both reviews for unattended %s',
  async (mode) => {
    const s = await fixture()
    const a = {
      kind: 'create' as const,
      mode,
      unattended: true,
      requestId: randomUUID(),
      policy: {
        direction: '保留原声',
        input: 'footage' as const,
        protectedSections: [],
        allowReorder: false,
        allowSplice: false,
      },
    }
    await expect(taskAction(s, a)).rejects.toMatchObject({
      code: 'managed_permission_required',
    })
    await taskAction(s, a, true)
    const t = active(await loadTasks(s))!
    expect(t.approved).toBe(true)
    expect(t.answers).toEqual([])
    const v = await candidate(s)
    const settings = defaultProjectSettings()
    const run = (grant: boolean) =>
      deliver(
        s,
        settings,
        v.versionId,
        '双审',
        undefined,
        async () => ({ snapshot: s, settings }),
        false,
        async () => grant,
      )
    await expect(run(true)).rejects.toMatchObject({
      code: 'creative_review_required',
    })
    await checked(s, v)
    await expect(run(false)).rejects.toMatchObject({
      code: 'confirmation_required',
    })
    await expect(run(true)).resolves.toMatchObject({ status: 'delivered' })
  },
)
