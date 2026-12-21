import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CreatorMemory } from './creator'
import { catalogEntries } from '../editing/reuse'

let root: string, memory: CreatorMemory
const project = {
  projectId: 'p',
  name: '模型评测',
  request: '制作下一期模型评测',
}
const example = catalogEntries.find((e) => e.ref.id === 'EV1')!
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'cutroom-pref-'))
  memory = new CreatorMemory(root)
})
afterEach(() => rmSync(root, { force: true, recursive: true }))
it('filters to the current task and authorized project, never storing names, credentials or historic figures', () => {
  memory.observe({
    ...project,
    request:
      '同类评测以后优先参考原版动效。配音语调自然。张三得分 56 分。sk-private-data',
  })
  const next = { ...project, projectId: 'next' }
  const fresh = new CreatorMemory(root)
  expect(
    fresh
      .context(next)
      ?.preferences.map((p) => p.topic)
      .sort(),
  ).toEqual(['motion', 'voice'])
  expect(fresh.context({ ...next, request: '制作一个新教程' })).toBeUndefined()
  expect(
    fresh.context({ ...next, request: '这次不要参考以前的镜头' }),
  ).toBeUndefined()
  expect(fresh.context({ ...next, request: '修正一个错别字' })).toBeUndefined()
  expect(fresh.context({ ...next, request: '独立审片' })).toBeUndefined()
  expect(
    fresh.context({ ...next, request: '重录口播' })?.preferences,
  ).toHaveLength(1)
  expect(
    readFileSync(join(root, 'creator-memory', 'creator.sqlite'), 'utf8'),
  ).not.toMatch(/张三|sk-private-data|56 分/)
})
it('keeps a one-off choice scoped and resolves project before series before global', () => {
  memory.observe({ ...project, request: '所有视频的口播都用自然的语调。' })
  memory.observe({ ...project, request: '以后配音语调活泼一些' })
  memory.observe({ ...project, request: '这段旁白沉稳些' })
  expect(memory.context(project)?.preferences).toMatchObject([
    { scope: 'project', preference: expect.stringContaining('沉稳') },
  ])
  expect(
    memory.context({ ...project, projectId: 'other' })?.preferences,
  ).toMatchObject([
    { scope: 'series', preference: expect.stringContaining('活力') },
  ])
  expect(
    memory.context({ ...project, projectId: 'other', request: '访谈配音' })
      ?.preferences,
  ).toMatchObject([{ scope: 'global' }])
  expect(
    memory.context({ ...project, request: '这次换成正式的配音' }),
  ).toBeUndefined()
})
it('supports pause, correction, stale edit rejection and forget with an expiring local undo', () => {
  memory.observe({ ...project, request: '我喜欢口播自然' })
  const first = memory.state().items[0]!
  memory.change({ action: 'pause', paused: true })
  memory.observe({ ...project, request: '我喜欢动效克制' })
  expect(memory.state().items).toHaveLength(1)
  expect(memory.context(project)?.preferences).toHaveLength(1)
  const corrected = memory.change({
    action: 'correct',
    id: first.id,
    revision: first.revision,
    text: '问句后稍停。',
  }).items[0]!
  expect(() =>
    memory.change({ action: 'forget', id: first.id, revision: first.revision }),
  ).toThrow()
  memory.change({ action: 'pause', paused: false })
  memory.observe({ ...project, request: '我喜欢配音自然' })
  expect(memory.context(project)?.preferences).toMatchObject([
    { preference: '问句后稍停。' },
  ])
  const token = memory.change({
    action: 'forget',
    id: first.id,
    revision: corrected.revision,
  }).undoToken!
  const other = new CreatorMemory(root)
  other.observe({ ...project, request: '我喜欢配音自然' })
  expect(other.state().items).toHaveLength(0)
  expect(other.context(project)).toBeUndefined()
  expect(() => other.change({ action: 'restore', undoToken: token })).toThrow()
  const restored = memory.change({ action: 'restore', undoToken: token })
    .items[0]!
  expect(restored.text).toBe('问句后稍停。')
  expect(() =>
    memory.change({
      action: 'correct',
      id: restored.id,
      revision: restored.revision,
      text: 'see /Users/private/folder',
    }),
  ).toThrow()
})
it('requires separate projects for a derived pattern, and never learns from an example or a pause alone', () => {
  const other = { ...project, projectId: 'other' }
  memory.learnUse(project, [example])
  memory.learnUse(project, [example])
  expect(memory.state().items).toHaveLength(0)
  memory.change({ action: 'pause', paused: true })
  memory.learnUse(other, [example])
  expect(memory.state().items).toHaveLength(0)
  memory.change({ action: 'pause', paused: false })
  memory.learnUse(other, [example])
  expect(memory.state().items).toMatchObject([
    { source: 'pattern', example: 'EV1' },
  ])
  memory.observe({ ...project, request: '我喜欢平面动效' })
  memory.learnUse(project, [example])
  expect(memory.state().items).toMatchObject([{ source: 'preference' }])
})
it('limits feedback to the applicable series and skips the library on unrelated tasks', () => {
  memory.observe({ ...project, request: '这次语调不太自然' })
  expect(memory.state().items).toHaveLength(0)
  memory.observe({
    ...project,
    request: '以后同类评测优先参考原版，配音语调自然',
  })
  expect(memory.state().items).toHaveLength(2)
  const next = { ...project, projectId: 'new' }
  const visible = [
    {
      ...example,
      ref: {
        ...example.ref,
        kind: 'case' as const,
        scope: 'personal' as const,
      },
      caseStudy: {
        approval: 'creator' as const,
        sourceVersion: 'v16',
        references: [example.ref],
      },
    },
  ]
  expect(memory.context(next, () => visible)).toMatchObject({
    cases: [{ approval: 'creator', sourceVersion: 'v16' }],
  })
  expect(
    memory.context({ ...next, request: '制作课程讲解' }, visible),
  ).toBeUndefined()
  const skipped = (): never => {
    throw Error('unnecessary case scan')
  }
  expect(
    memory.context({ ...next, request: '只改一个错别字' }, skipped),
  ).toBeUndefined()
  expect(
    memory
      .context({ ...next, request: '调整配音' }, skipped)
      ?.preferences.map((p) => p.topic),
  ).toEqual(['voice'])
})

it('learns an explicit rejection without turning it into a positive vote or inventing a replacement', () => {
  const next = { ...project, projectId: 'next' }
  memory.observe({ ...project, request: '以后评测我喜欢用三维。' })
  memory.observe({
    ...project,
    request: '以后评测别再用三维，配音还是自然一点。',
  })
  expect(memory.context(next)?.preferences).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        topic: 'motion',
        preference: expect.stringContaining('避免三维'),
      }),
      expect.objectContaining({
        topic: 'voice',
        preference: expect.stringContaining('自然'),
      }),
    ]),
  )
  memory.observe({ ...project, request: '这次不要用平面，试试其他做法。' })
  expect(
    memory.context(next)?.preferences.find((p) => p.topic === 'motion')
      ?.preference,
  ).toContain('避免三维')
  memory.observe({ ...project, request: '我不喜欢用三维，改用平面。' })
  expect(
    memory.context(next)?.preferences.find((p) => p.topic === 'motion')
      ?.preference,
  ).toContain('优先采用平面')
  memory.observe({ ...project, request: '以后我不喜欢这种念稿腔。' })
  expect(
    memory.context(next)?.preferences.find((p) => p.topic === 'voice')
      ?.preference,
  ).toContain('避免念稿')
})

it('does not carry a one-off decision to a different topic or keep a superseded example after a correction', () => {
  memory.observe({ ...project, request: '这段配音用沉稳的语调。' })
  expect(
    memory.context({ ...project, request: '开始新教程的配音。' }),
  ).toBeUndefined()
  memory.learnUse(project, [example])
  memory.learnUse({ ...project, projectId: 'next' }, [example])
  const picked = memory.state().items.find((i) => i.topic === 'motion')!
  expect(picked.example).toBe('EV1')
  const updated = memory.change({
    action: 'correct',
    id: picked.id,
    revision: picked.revision,
    text: '后续直接比较文字表格。',
  })
  expect(updated.items.find((i) => i.id === picked.id)?.example).toBeUndefined()
})

it('counts a repeated delivery once and favors a consistent direction over input order', () => {
  const other = catalogEntries.find((e) => e.ref.id === 'EV2')!
  memory.learnUse(project, [example, other])
  memory.learnUse({ ...project, projectId: 'other' }, [other, example])
  const record = memory.state().items[0]!
  memory.learnUse(project, [example, other])
  expect(memory.state().items[0]).toEqual(record)
  const lead = record.example === example.ref.id ? other : example
  memory.learnUse({ ...project, projectId: 'third' }, [lead])
  expect(memory.state().items[0]?.example).toEqual(lead.ref.id)
  memory.learnUse(project, [lead, lead === example ? other : example])
  expect(memory.state().items[0]?.example).toEqual(lead.ref.id)
})

it('keeps ignored or purely administrative tasks out of preference recall', () => {
  memory.observe({ ...project, request: '以后评测优先参考原版动效。' })
  for (const request of [
    '按全新风格来',
    '只看文件路径',
    '仅检查导出进度',
    'do not use history',
    '不要参考历史风格',
    '比对文件校验和',
  ]) {
    expect(memory.context({ ...project, request }), request).toBeUndefined()
  }
})
