import { expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import {
  mkdtemp,
  realpath,
  rm,
  mkdir,
  writeFile,
  symlink,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ReviewServer } from './server'
import { createDirectorNoteTool } from '../handoff-tool'
import type { VideoProjectResult } from '../types'

it('returns the local page at creation and updates the pre-render storyboard without leaking paths', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'review-live-')))
  const s = {
    projectPath: root,
    sessionId: 's',
    project: {
      projectId: randomUUID(),
      name: '预览',
      revision: 1,
      assets: [
        { id: 'a', kind: 'image', displayName: '标志', path: 'private.png' },
      ],
      clips: [
        {
          id: 'shot',
          assetId: 'b',
          trackId: 'main',
          timelineStart: 2,
          sourceIn: 0,
          sourceOut: 3,
          speed: 1,
        },
      ],
    },
  } as unknown as VideoProjectResult
  await mkdir(join(root, 'assets'))
  await writeFile(join(root, 'assets', 'a.png'), 'sample')
  await symlink(
    join(root, 'assets', 'a.png'),
    join(root, 'assets', 'alias.png'),
  )
  s.project.assets.push(
    { ...s.project.assets[0]!, path: 'assets/a.png', id: 'b' },
    { ...s.project.assets[0]!, path: 'assets/alias.png', id: 'c' },
  )
  const server = new ReviewServer(async () => s)
  try {
    const tool = createDirectorNoteTool({
      service: { inspect: async () => s },
      agentExport: {
        getReviewServer: async () => server,
        reviewSiteDirectory: root,
      },
    } as never)
    const result = await tool.execute(
      {
        taskAction: {
          kind: 'create',
          requestId: randomUUID(),
          mode: 'managed',
          policy: {
            direction: '演示订单',
            protectedSections: [],
            allowReorder: true,
            allowSplice: false,
          },
        },
      } as never,
      { agent: { session: { id: 's' } } } as never,
    )
    const { reviewUrl, taskId } = JSON.parse(String(result))
    expect(reviewUrl).toMatch(/^http:\/\/127\.0\.0\.1:/)
    const state = async () => await (await fetch(reviewUrl + 'state')).json()
    const initial = await state()
    expect(initial.versions).toEqual([])
    expect(initial.progress.awaitingDirection).toBe(true)
    expect(initial.progress.assets[0].name).toBe('标志')
    expect(JSON.stringify(initial)).not.toContain('private.png')
    expect(initial.progress.assets[0].preview).toBeUndefined()
    expect(initial.progress.assets[1].usage).toEqual({ count: 1, first: 2 })
    expect(initial.progress.assets[0].usage).toBeUndefined()
    const media = initial.progress.assets[1].preview
    expect(media).toMatch(/^asset-/)
    expect(await (await fetch(reviewUrl + media)).text()).toBe('sample')
    expect(
      (await fetch(reviewUrl + initial.progress.assets[2].preview)).status,
    ).toBe(410)
    const start = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(start + 11 * 3600000)
    s.project = {
      ...s.project,
      revision: 2,
      motionScenes: [{ id: 'b', name: '订单', objects: [] }] as never,
    }
    expect((await state()).progress.scenes[0].name).toBe('订单')
    clock.mockReturnValue(start + 13 * 3600000)
    expect(await server.link(s, root, taskId)).toBe(reviewUrl)
  } finally {
    vi.restoreAllMocks()
    server.close()
    await rm(root, { recursive: true, force: true })
  }
})

it('serves a live page outside the opening MCP call after disconnect', async () => {
  const { projectOperation } = await import('../mcp-operation')
  const { previewTask } = await import('./tasks')
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'review-disconnect-')),
  )
  const s = {
    projectPath: root,
    sessionId: 'dedicated',
    project: { projectId: randomUUID(), revision: 1, assets: [], clips: [] },
  } as unknown as VideoProjectResult
  let connected = true
  const server = new ReviewServer(async () => {
    if (projectOperation.getStore()?.externalCurrent?.() === false)
      throw Error('stale connection')
    return s
  })
  try {
    const url = await projectOperation.run(
      {
        source: 'external_mcp',
        externalScope: 'host/editor',
        externalCurrent: () => connected,
      } as never,
      async () => server.link(s, root, await previewTask(s)),
    )
    connected = false
    expect((await fetch(url + 'state')).status).toBe(200)
  } finally {
    server.close()
    await rm(root, { recursive: true, force: true })
  }
})
