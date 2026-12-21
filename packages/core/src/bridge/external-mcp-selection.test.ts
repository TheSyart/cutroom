import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ExternalMcpOwners } from './external-mcp-owners'
import { afterEach, expect, it, vi } from 'vitest'
import { ExternalMcpSession } from './external-mcp-session'
import type { ProjectBinding } from './cutroom-mcp-contract'

afterEach(() => {
  vi.useRealTimers()
})

async function stalledSwitch() {
  const project = (name: string) => ({
    name,
    key: name,
    path: '/' + name,
    sessionId: name,
    identity: name,
    projectId: name,
  })
  const original = project('original')
  const ref = project('reference')
  const next = project('next')
  let release!: (v: ProjectBinding) => void
  const pending = new Promise<ProjectBinding>((r) => {
    release = r
  })
  let enter!: () => void
  const entered = new Promise<void>((r) => {
    enter = r
  })
  const session = new ExternalMcpSession(
    {
      resolveSessionId: () => original.sessionId,
      listToolSchemas: () => [],
      executeTool: async () => ({ content: [], isError: false }),
      resolveSkills: () => [],
    },
    {
      list: async () => [original, ref, next],
      inspect: async (id) => {
        if (id === ref.sessionId) {
          enter()
          return pending
        }
        return id === next.sessionId ? next : original
      },
      createRoot: async () => '/',
      create: async () => {
        throw new Error('unexpected create')
      },
      open: async () => {
        throw new Error('unexpected initialization')
      },
      transcripts: async () => [],
    },
    'test',
    () => ({ name: 'test', version: '1' }),
  )
  await session.call(
    'cutroom_project',
    { action: 'open', key: original.key },
    new AbortController().signal,
  )
  const controller = new AbortController()
  const switching = session.call(
    'cutroom_project',
    { action: 'open', key: ref.key },
    controller.signal,
  )
  await entered
  const call = (name: string, args = {}) =>
    session.call(name, args, new AbortController().signal)
  const current = async () => {
    const status = await call('cutroom_project', { action: 'status' })
    return JSON.parse(String(status.content[0]!.text)).name
  }
  return { call, current, controller, switching, complete: () => release(ref) }
}

it('distinguishes a pending selection from a missing binding', async () => {
  const s = await stalledSwitch()
  try {
    expect(await s.call('video_motion_read')).toMatchObject({
      _meta: { code: 'busy' },
    })
  } finally {
    s.complete()
    await s.switching
  }
})

it.each(['disconnect', 'timeout'])(
  'releases selection on %s and ignores late resolution',
  async (mode) => {
    vi.useFakeTimers()
    const s = await stalledSwitch()
    try {
      const settled = s.switching.catch((e: Error) => e.name)
      if (mode === 'disconnect') s.controller.abort()
      await vi.advanceTimersByTimeAsync(31000)
      const result = await Promise.race([
        settled,
        Promise.resolve('still waiting'),
      ])
      if (mode === 'disconnect') expect(result).toBe('AbortError')
      else expect(result).toMatchObject({ _meta: { code: 'project_timeout' } })
      expect(await s.current()).toBe('original')
      for (let i = 0; i < 5; i++)
        expect(await s.call('video_import_assets')).toMatchObject({
          _meta: { code: 'project_rebind_required' },
        })
      await s.call('cutroom_project', { action: 'open', key: 'next' })
      expect(await s.current()).toBe('next')
      s.complete()
      await vi.advanceTimersByTimeAsync(0)
      expect(await s.current()).toBe('next')
    } finally {
      s.complete()
    }
  },
)

it('protects disconnected owners and rejects stale or unconfirmed takeovers', async () => {
  const project = {
    key: 'a',
    sessionId: 'a',
    projectId: 'a',
    identity: '1:2',
    name: 'a',
    path: '/a',
  }
  const delegate = {
    resolveSessionId: () => 'a',
    listToolSchemas: () => [],
    executeTool: async () => ({ content: [], isError: false }),
    resolveSkills: () => [],
  }
  const projects = {
    list: async () => [project],
    inspect: async () => project,
    createRoot: async () => '/',
    create: async () => project,
    open: async () => project,
    transcripts: async () => [],
  }
  const connect = (token: string) =>
    new ExternalMcpSession(
      delegate,
      projects,
      'shared',
      () => ({ name: 'same', version: '1' }),
      owners,
      token.repeat(64),
    )
  const open = (session: ExternalMcpSession, args = {}) =>
    session.call(
      'cutroom_project',
      { action: 'open', key: 'a', ...args },
      new AbortController().signal,
    )
  const root = mkdtempSync(join(tmpdir(), 'mcp-owners-'))
  let owners = new ExternalMcpOwners(root)
  try {
    const multi = connect('3')
    const status = (host: { conversation?: string; shared?: boolean }) =>
      multi.call(
        'cutroom_project',
        { action: 'status' },
        new AbortController().signal,
        undefined,
        host,
      )
    expect(await status({ shared: true })).toMatchObject({
      _meta: { code: 'dedicated_session_required' },
    })
    expect(await status({ conversation: 'a' })).not.toHaveProperty('isError')
    for (const other of [{ conversation: 'b' }, {}])
      expect(await status(other)).toMatchObject({
        _meta: { code: 'dedicated_session_required' },
      })
    const first = connect('a')
    await open(first)
    expect(await open(first, { reviewOnly: true })).toMatchObject({
      _meta: { code: 'separate_connection_required' },
    })
    first.closed.abort()
    expect(
      readFileSync(join(root, readdirSync(root)[0]!), 'utf8'),
    ).not.toContain('a'.repeat(64))
    owners = new ExternalMcpOwners(root)
    const reviewer = connect('f')
    expect(await open(reviewer, { reviewOnly: true })).not.toHaveProperty(
      'isError',
    )
    expect(reviewer.listResources().resources).toHaveLength(0)
    for (const [name, args] of [
      ['video_handoff_read', { view: 'history' }],
      [
        'video_handoff_note',
        { assessment: { role: 'independent' }, summary: 'mutate' },
      ],
      ['video_edit_apply', {}],
    ] as const) {
      expect(
        await reviewer.call(name, args, new AbortController().signal),
      ).toMatchObject({ _meta: { code: 'assessment_only' } })
    }
    const other = connect('b')
    const conflict = await open(other)
    expect(conflict).toMatchObject({ _meta: { code: 'project_in_use' } })
    const { takeoverId } = JSON.parse(String(conflict.content[0]!.text))
    expect(
      await open(other, { takeoverId, userReply: '不同意' }),
    ).toMatchObject({
      isError: true,
    })
    const resumed = connect('a')
    expect(await open(resumed)).not.toHaveProperty('isError')
    expect(
      await open(other, { takeoverId, userReply: '确认接管' }),
    ).toMatchObject({ isError: true })
    const next = JSON.parse(String((await open(other)).content[0]!.text))
    expect(
      await open(other, { takeoverId: next.takeoverId, userReply: '确认接管' }),
    ).toMatchObject({ _meta: { code: 'user_consent_required' } })
    expect(
      await other.call(
        'cutroom_project',
        {
          action: 'open',
          key: 'a',
          takeoverId: next.takeoverId,
          userReply: '确认接管',
        },
        new AbortController().signal,
        undefined,
        { approvedTakeover: next.takeoverId },
      ),
    ).not.toHaveProperty('isError')
    expect(
      await resumed.call('video_edit_apply', {}, new AbortController().signal),
    ).toMatchObject({ _meta: { code: 'project_required' } })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('refreshes a bounded creator context only for the active editor, never for reviewers or after release', async () => {
  const projects = ['one', 'two'].map((name) => ({
    name,
    key: name,
    sessionId: name,
    projectId: name,
    path: '/' + name,
    identity: name,
  }))
  const recall = vi.fn(async (binding: ProjectBinding, brief: string) => ({
    references: [],
    cases: [],
    preferences: [],
    rule: binding.name + '-' + brief,
  }))
  const make = () =>
    new ExternalMcpSession(
      {
        resolveSessionId: () => null,
        listToolSchemas: () => [],
        executeTool: async () => ({ content: [], isError: false }),
        resolveSkills: () => [],
      },
      {
        list: async () => projects,
        inspect: async (id) => projects.find((p) => p.sessionId === id)!,
        open: async (path) => projects.find((p) => p.path === path)!,
        createRoot: async () => '/',
        create: async () => projects[0]!,
        creatorContext: recall,
        transcripts: async () => [],
      },
      'credential',
      () => ({ name: 'test', version: '1' }),
    )
  const edit = make(),
    review = make()
  const request = async (
    session: ExternalMcpSession,
    action: string,
    extra = {},
  ) =>
    JSON.stringify(
      (
        await session.call(
          'cutroom_project',
          { action, ...extra },
          new AbortController().signal,
        )
      ).content,
    )
  expect(await request(edit, 'status')).not.toContain('creatorContext')
  expect(await request(edit, 'list')).not.toContain('creatorContext')
  expect(
    await request(edit, 'open', { key: 'one', brief: 'benchmark' }),
  ).toContain('one-benchmark')
  expect(await request(edit, 'status', { brief: 'latest' })).toContain(
    'one-latest',
  )
  expect(
    await request(edit, 'open', { key: 'two', brief: 'tutorial' }),
  ).toContain('two-tutorial')
  expect(await request(edit, 'release')).not.toContain('creatorContext')
  expect(await request(edit, 'status')).not.toContain('creatorContext')
  expect(
    await request(review, 'open', { key: 'one', reviewOnly: true }),
  ).not.toContain('creatorContext')
  expect(await request(review, 'status')).not.toContain('creatorContext')
  expect(recall).toHaveBeenCalledTimes(3)
})
