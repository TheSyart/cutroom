import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  mkdir,
  mkdtemp,
  realpath,
  rm,
  writeFile,
  symlink,
} from 'node:fs/promises'
import { afterEach, describe, expect, it } from 'vitest'
import { portableDigest } from '../project-layout'
import { seedReview } from './scenes-test-fixture'
import { editionPath } from './server'
import {
  active,
  actor,
  digest,
  loadTasks,
  taskAction,
  update,
  type Context,
  type Edition,
} from './tasks'
import {
  sceneSnapshot,
  sceneReview,
  sceneProgress,
  requireScenes,
  decideScene,
  scenesSelfReviewed,
} from './scenes'
import { MOTION_FPS } from '../motion-constants'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})
async function fixture() {
  const projectPath = await realpath(await mkdtemp(join(tmpdir(), 'scenes-')))
  roots.push(projectPath)
  await mkdir(join(projectPath, '.cutroom', 'reviews'), { recursive: true })
  const ids = ['a', 'b', 'c']
  const ctx = {
    sessionId: 'director',
    projectPath,
    project: {
      projectId: randomUUID(),
      name: 'pool',
      revision: 1,
      tracks: [],
      assets: [],
      clips: [],
      canvas: { width: 1080, height: 1920 },
      subtitles: ids.map((id, i) => ({
        id,
        text: '字幕' + id,
        start: i,
        end: i + 1,
      })),
      structure: {
        chapters: [
          {
            id: 'chapter',
            title: 'test',
            scenes: ids.map((id, i) => ({
              id,
              title: id,
              code: id,
              anchor: { kind: 'timeline_range', start: i, end: i + 1 },
            })),
          },
        ],
      },
    },
  } as unknown as Context
  const child = { ...ctx, sessionId: 'child' }
  const taskId = randomUUID()
  await taskAction(ctx, {
    kind: 'create',
    mode: 'ordinary',
    policy: {
      direction: '保留原声',
      protectedSections: [],
      allowReorder: true,
      allowSplice: false,
    },
    requestId: taskId,
  })
  const read = async () => active(await loadTasks(ctx))!
  const { epoch } = await read()
  async function render(count = 3, files = new Map<string, string>()) {
    const versionId = randomUUID()
    const path = editionPath(ctx, { versionId })
    await writeFile(path, versionId)
    const sha256 = (await portableDigest(path))!
    return update(ctx, (db) => {
      const t = active(db)!
      const v: Edition = {
        versionId,
        author: t.owner,
        key: versionId,
        jobId: randomUUID(),
        createdAt: Date.now(),
        sha256,
        stage: 'fine',
        duration: 3,
        hasAudio: true,
        revision: ctx.project.revision,
        qc: [],
        anchors: [],
        chapters: [],
        feedbackIds: [],
      }
      v.scenes = sceneSnapshot(ctx, t, v, files)
      t.versions.push(v)
      // Simulated transport only. No host capability is asserted here.
      ;(t.receipts ??= []).push({
        taskId,
        epoch,
        directionVersion: t.directionVersion,
        reviewer: actor(child),
        subjectId: versionId,
        jobId: randomUUID(),
        sha256,
        source: 'host',
        duration: 3,
        kinds: ['video', 'audio'],
        windows: ids.map((id, i) => ({
          start: i,
          end: i + 1,
          confirmedAt: i < count ? Date.now() : undefined,
          tracks: [
            { kind: 'video', first: i * 30, count: 30, sha256: digest(id) },
            {
              kind: 'audio',
              first: i * 16000,
              count: 16000,
              sha256: digest(id),
            },
          ],
        })),
      })
      return v
    })
  }
  async function review(
    v: Edition,
    self: boolean,
    reject = true,
    which = ids,
    rejected = ['b'],
    severity?: 'suggestion' | 'required',
  ) {
    return sceneReview(self ? ctx : child, {
      taskId,
      epoch,
      versionId: v.versionId,
      role: self ? 'director' : 'independent',
      items: v
        .scenes!.filter((s) => which.includes(s.sceneId))
        .map(({ sceneId, fingerprint, start }) => ({
          sceneId,
          fingerprint,
          at: start,
          observation:
            sceneId + (self ? ' 人物进入泳池' : ' 独立观察入水时的肢体接触'),
          impact: '入水前后位置清晰',
          audio: '环境音随镜头变化',
          issues:
            !self && reject && rejected.includes(sceneId)
              ? ['arm', 'head', 'leg'].map((id) => ({
                  id,
                  at: start,
                  ...(severity ? { severity } : {}),
                  problem:
                    severity === 'suggestion'
                      ? id + ' 可微调色彩'
                      : id + ' 接触时穿模',
                  fix: '调整动作和遮挡',
                }))
              : [],
        })),
    })
  }
  return { ctx, read, taskId, epoch, render, review }
}
describe('scene review ledger', () => {
  it('preserves explicit polish suggestions without spending a repair round', async () => {
    const { render, review } = await fixture()
    const v = await render()
    await review(v, true)
    const r = await review(v, false, true, undefined, ['b'], 'suggestion')
    const b = r.scenes.find((s) => s.sceneId === 'b')!
    expect(b.issues).toHaveLength(3)
    expect(b.status).toBe('complete')
    expect(b.rounds).toBe(0)
  })

  it('keeps partial results, rejects missing evidence, replay, stale and changed media', async () => {
    const { ctx, read, render, review } = await fixture()
    const v = await render(2)
    await expect(review(v, false)).rejects.toThrow('自检')
    await review(v, true)
    expect(scenesSelfReviewed(await read(), v)).toBe(true)
    const r = await review(v, false)
    expect(r.results.map((x) => x.ok)).toEqual([true, true, false])
    expect(r.scenes.map((x) => x.status)).toEqual([
      'complete',
      'repair',
      'independent',
    ])
    expect((await review(v, false)).results[0]?.replayed).toBe(true)
    expect((await read()).sceneState?.reports.length).toBe(5)
    await expect(review(v, false, false, ['b'])).rejects.toThrow('不同意见')
    const next = await render()
    expect(sceneProgress(await read(), next)[1]?.rounds).toBe(0)
    await expect(review(v, false)).rejects.toThrow('版本')
    await writeFile(editionPath(ctx, next), 'tampered')
    await expect(review(next, true)).rejects.toThrow('文件')
  })
  it.each([true, false])(
    'counts one round per material repair, final rejection=%s',
    async (reject) => {
      const { ctx, read, render, review, taskId, epoch } = await fixture()
      let v = await render()
      await review(v, true)
      await review(v, false)
      for (let n = 1; n <= 3; n++) {
        ctx.project.subtitles[1]!.text = '修订' + n
        ctx.project.revision++
        v = await render()
        expect(sceneProgress(await read(), v).map((s) => s.status)).toEqual([
          'complete',
          'self',
          'complete',
        ])
        v = await render()
        await review(v, true, false, ['b'])
        await review(v, false, n < 3 || reject, ['b'])
        const p = sceneProgress(await read(), v)[1]!
        expect(p.rounds).toBe(n)
        expect(p.status).toBe(
          n < 3 ? 'repair' : reject ? 'decision' : 'complete',
        )
      }
      if (!reject) {
        requireScenes(await read(), v)
        return
      }
      const s = v.scenes![1]!
      const input = {
        taskId,
        epoch,
        versionId: v.versionId,
        sceneId: 'b',
        fingerprint: s.fingerprint,
        choice: 'accept' as const,
        issueIds: ['arm'],
        reply: '我接受手臂瑕疵',
      }
      const proof = { source: 'user_message' as const, messageId: 'one' }
      await expect(
        decideScene(ctx, { ...input, issueIds: ['missing'] }, proof),
      ).rejects.toThrow()
      await decideScene(ctx, input, proof)
      await decideScene(ctx, input, proof)
      expect(
        sceneProgress(await read(), v)[1]?.issues.map((i) => i.accepted),
      ).toEqual([true, false, false])
      const partial = await read()
      expect(() => requireScenes(partial, v)).toThrow()
      await decideScene(
        ctx,
        { ...input, issueIds: ['head', 'leg'] },
        { ...proof, messageId: 'two' },
      )
      requireScenes(await read(), v)
      expect(sceneProgress(await read(), v)[1]?.status).toBe('accepted')
      ctx.project.subtitles[0]!.text = '仅改第一幕'
      ctx.project.revision++
      const revised = await render()
      expect(revised.scenes![1]!.fingerprint).toBe(s.fingerprint)
      expect(sceneProgress(await read(), revised)[1]).toMatchObject({
        rounds: 3,
        status: 'self',
      })
      await expect(
        decideScene(
          ctx,
          { ...input, versionId: revised.versionId },
          { ...proof, messageId: 'invalid' },
        ),
      ).rejects.toThrow()
      await review(revised, true, false, ['a', 'b'])
      expect(sceneProgress(await read(), revised)[1]?.status).toBe(
        'independent',
      )
      await review(revised, false, true, ['a', 'b'])
      const reopened = sceneProgress(await read(), revised)[1]!
      expect(reopened).toMatchObject({
        rounds: 3,
        status: 'decision',
        reviewVersionId: revised.versionId,
      })
      expect(reopened.issues.every((i) => !i.accepted)).toBe(true)
      await decideScene(
        ctx,
        {
          ...input,
          versionId: revised.versionId,
          issueIds: ['arm', 'head', 'leg'],
        },
        { ...proof, messageId: 'three' },
      )
      requireScenes(await read(), revised)
      expect((await read()).sceneState?.rounds.length).toBe(3)
      ctx.project.subtitles[1]!.text = '第四轮'
      const later = await render()
      expect(sceneProgress(await read(), later)[1]).toMatchObject({
        rounds: 3,
        status: 'decision',
      })
      await expect(review(later, true, false, ['b'])).rejects.toThrow()
    },
  )
  it.each(['extend', 'replace'] as const)(
    'preserves history on user-authorized %s',
    async (choice) => {
      const { ctx, read, render, review, taskId, epoch } = await fixture()
      let v = await render()
      await review(v, true)
      await review(v, false)
      for (let i = 1; i <= 3; i++) {
        ctx.project.subtitles[1]!.text = '修改' + i
        v = await render()
        await review(v, true, true, ['b'])
        await review(v, false, true, ['b'])
      }
      if (choice === 'replace') {
        ctx.project.subtitles[1]!.text = '未授权第四轮'
        const early = await render()
        expect(sceneProgress(await read(), early)[1]).toMatchObject({
          rounds: 3,
          status: 'decision',
        })
        await expect(review(early, true, true, ['b'])).rejects.toThrow()
        const blocked = await read()
        expect(() => requireScenes(blocked, early)).toThrow()
      }
      const input = {
        taskId,
        epoch,
        versionId: v.versionId,
        sceneId: 'b',
        fingerprint: v.scenes![1]!.fingerprint,
        choice,
        rounds: 1,
        reply: '仅再授权一次',
      }
      const proof = { source: 'host_relay' as const, messageId: randomUUID() }
      await decideScene(ctx, input, proof)
      await decideScene(ctx, input, proof)
      expect(sceneProgress(await read(), v)[1]).toMatchObject({
        rounds: 3,
        limit: 4,
        status: 'repair',
      })
      ctx.project.subtitles[1]!.text = '按用户要求再次调整'
      v = await render()
      await review(v, true, true, ['b'])
      await review(v, false, true, ['b'])
      expect(sceneProgress(await read(), v)[1]).toMatchObject({
        rounds: 4,
        limit: 4,
        status: 'decision',
      })
    },
  )
  it.each([true, false])(
    'consumes merged rejections once with distinct scene provenance, same edition=%s',
    async (same) => {
      const { ctx, read, render, review } = await fixture()
      const first = await render()
      await review(first, true, true, ['a'])
      await review(first, false, true, ['a'], ['a'])
      const second = same ? first : await render()
      await review(second, true, true, ['b'])
      await review(second, false, true, ['b'])
      const list = ctx.project.structure!.chapters[0]!.scenes
      list.splice(0, 2, {
        ...list[0]!,
        id: 'merged',
        anchor: { kind: 'timeline_range', start: 0, end: 2 },
      })
      ctx.project.revision++
      const merged = await render()
      const state = (await read()).sceneState!
      expect(state.rounds).toHaveLength(1)
      expect(state.rounds[0]!.sources).toEqual([
        {
          sceneId: 'b',
          versionId: second.versionId,
          issueIds: ['arm', 'head', 'leg'],
        },
        {
          sceneId: 'a',
          versionId: first.versionId,
          issueIds: ['arm', 'head', 'leg'],
        },
      ])
      expect(sceneProgress(await read(), merged)[0]).toMatchObject({
        rounds: 1,
        status: 'self',
      })
      const retry = await render()
      expect((await read()).sceneState!.rounds).toHaveLength(1)
      await review(retry, true, false, ['merged', 'c'])
      await review(retry, false, false, ['merged', 'c'])
      requireScenes(await read(), retry)
    },
  )
  it('preserves repair history through a split, merge, reorder and resumed generation', async () => {
    const { ctx, read, render, review } = await fixture()
    const v = await render()
    await review(v, true)
    await review(v, false)
    ctx.project.subtitles[1]!.text = '修改'
    await render()
    const list = ctx.project.structure!.chapters[0]!.scenes
    const b = list[1]!
    b.anchor = { kind: 'timeline_range', start: 1, end: 1.5 }
    list.push({
      ...b,
      id: 'b2',
      anchor: { kind: 'timeline_range', start: 1.5, end: 2 },
    })
    list.reverse()
    const split = await render()
    expect(sceneProgress(await read(), split).map((s) => s.rounds)).toEqual([
      0, 1, 1, 0,
    ])
    list.shift()
    b.id = 'merged'
    b.anchor = { kind: 'timeline_range', start: 1, end: 2 }
    const merged = await render()
    const t = await read()
    t.epoch++
    expect(sceneProgress(t, merged)[1]).toMatchObject({
      rounds: 1,
      sceneId: 'merged',
      status: 'self',
    })
  })
  it('checks linked originals at submission and only blocks impacted scenes', async () => {
    const { ctx, render, review } = await fixture()
    const source = join(ctx.projectPath, 'original')
    await writeFile(source, 'bytes')
    await symlink(source, join(ctx.projectPath, 'link'))
    ctx.project.assets = [
      {
        id: 'song',
        kind: 'audio',
        path: 'link',
        displayName: 'test',
        linkedSource: { path: source },
      },
    ] as typeof ctx.project.assets
    ctx.project.clips = [
      {
        id: 'track',
        assetId: 'song',
        sourceIn: 0,
        sourceOut: 1,
        timelineStart: 1,
        trackId: 'a',
        speed: 1,
      },
    ] as typeof ctx.project.clips
    const v = await render(
      3,
      new Map([['song', (await portableDigest(source))!]]),
    )
    await review(v, true)
    await writeFile(source, 'other')
    const r = await review(v, false)
    expect(r.results.map((x) => x.ok)).toEqual([true, false, true])
    expect(r.results[1]?.reason).toContain('幕素材')
    await writeFile(source, 'bytes')
    expect(
      (await review(v, false, false, ['b'])).scenes.map((s) => s.status),
    ).toEqual(['complete', 'complete', 'complete'])
  })
  it('requires current receipts for legacy delivery fixtures', async () => {
    const { read, render } = await fixture()
    await render()
    const t = await read(),
      v = t.versions[0]!
    delete v.scenes
    expect(() => requireScenes(t, v)).toThrow()
    seedReview(t, v, digest('host-fixture'))
    requireScenes(t, v)
    t.receipts = []
    expect(() => requireScenes(t, v)).toThrow()
  })
  it('binds automatically submitted opinions to both the full self-check and matching host receipt', async () => {
    const { ctx, read, render, review, taskId, epoch } = await fixture()
    const v = await render()
    await review(v, true)
    const reviewer = (await read()).receipts![0]!.reviewer
    const raw = {
      taskId,
      epoch,
      versionId: v.versionId,
      role: 'independent' as const,
      items: v.scenes!.map((s) => ({
        sceneId: s.sceneId,
        fingerprint: s.fingerprint,
        at: s.start,
        observation: s.name + ' 抬手入水的轮廓明显',
        impact: '观众能看清动作顺序',
        audio: '水声与人物位置同步',
        issues: [],
      })),
    }
    await expect(sceneReview(ctx, raw, reviewer)).rejects.toThrow('自检')
    await update(ctx, (db) => {
      const t = active(db)!
      t.versions[0]!.assessments = [
        {
          role: 'director',
          versionId: v.versionId,
          sha256: v.sha256,
          visual: 'full',
          audio: 'listened',
          summary: '全片自检',
          issues: [],
          reviewer: t.owner,
          submittedAt: Date.now(),
        },
      ]
    })
    await expect(sceneReview(ctx, raw, digest('other'))).rejects.toThrow('凭据')
    await sceneReview(ctx, raw, reviewer)
    requireScenes(await read(), v)
  })
  it('invalidates both sides of a dissolve, global audio and local source changes', async () => {
    const { ctx, read, render } = await fixture()
    const t = await read(),
      v = await render()
    function changed(files = new Map<string, string>()) {
      return sceneSnapshot(ctx, t, v, files)!
        .filter((s, i) => s.fingerprint !== v.scenes![i]!.fingerprint)
        .map((s) => s.sceneId)
    }
    ctx.project.pictureTransitions = [
      {
        kind: 'dissolve',
        id: 'cut',
        before: { kind: 'clip', id: 'a' },
        after: { kind: 'clip', id: 'b' },
        startFrame: MOTION_FPS - 4,
        cutFrame: MOTION_FPS,
        endFrame: MOTION_FPS + 4,
      },
    ]
    expect(changed()).toEqual(['a', 'b'])
    ctx.project.pictureTransitions = []
    ctx.project.clips = [
      {
        id: 'music',
        trackId: 'audio',
        assetId: 'song',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 3,
        speed: 1,
      },
    ] as typeof ctx.project.clips
    const files = new Map([['song', digest('song')]])
    expect(changed(files)).toEqual(['a', 'b', 'c'])
    ctx.project.clips[0]!.sourceOut = 1
    expect(changed(files)).toEqual(['a'])
  })
})
