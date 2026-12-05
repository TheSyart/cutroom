import { describe, expect, it } from 'vitest'
import type { SessionEvent } from '../session-log/types'
import { EditingProcessProjection } from './process-tree'

function replay() {
  const p = new EditingProcessProjection('project')
  let seq = 0
  function event(type: string, data: unknown) {
    p.apply({ type, data, seq: seq++, time: seq } as SessionEvent)
  }
  function call(
    callId: string,
    name: string,
    args: unknown,
    projectId = 'project',
  ) {
    event('tool/call', {
      turn: 2,
      step: 1,
      callId,
      name,
      projectId,
      arguments: JSON.stringify(args),
    })
  }
  function result(callId: string, output: unknown, error = false) {
    const content = [
      {
        type: 'text',
        text: typeof output === 'string' ? output : JSON.stringify(output),
      },
    ]
    event('tool/result', {
      turn: 2,
      message: {
        content: [
          { type: 'tool-result', toolCallId: callId, content, isError: error },
        ],
      },
    })
  }
  return { p, event, call, result }
}

describe('editing process tree receipts', () => {
  it('publishes the whole approved board together, scopes concurrent work, keeps checks, and replaces a saved scene in place', () => {
    const { p, call, result } = replay()
    const scenes = Array.from({ length: 6 }, (_, i) => ({
      name: '分镜' + i,
      startSeconds: i * 10,
      durationSeconds: 10,
      intent: '制作意图',
    }))
    call('plan', 'video_motion_propose', { scenes })
    expect(p.snapshot().boards).toHaveLength(0)
    result('plan', { approved: true })
    expect(p.snapshot().boards).toHaveLength(6)
    for (const id of ['a', 'b']) {
      call(id, 'video_motion_begin', {
        sceneId: id,
        name: id,
        startFrame: id === 'a' ? 0 : 300,
      })
      result(id, { workId: id + '-work' })
    }
    call('inspect', 'video_motion_inspect', {
      workId: 'b-work',
      frames: [0, 20],
    })
    result('inspect', { audit: { issues: [] } })
    call('finish', 'video_motion_finish', { workId: 'b-work' })
    result('finish', { status: 'committed', target: 'draft' })
    expect(p.snapshot().nodes.find((n) => n.sceneId === 'b')).toMatchObject({
      state: 'done',
      check: '已抽查 2 帧',
      body: '已写入草稿',
    })
    expect(p.snapshot().nodes.filter((n) => n.sceneId === 'b')).toHaveLength(1)
    expect(p.snapshot().nodes.find((n) => n.sceneId === 'a')?.state).toBe(
      'working',
    )
  })
  it('separates errors, successful fallback, read coverage, cancellation and foreign calls', () => {
    const { p, event, call, result } = replay()
    call('foreign', 'video_motion_begin', { sceneId: 'leak' }, 'other')
    call('tts', 'video_synthesize_speech', {})
    result('tts', '下载失败', true)
    call('retry', 'video_synthesize_speech', {})
    result('retry', {
      provider: 'local',
      voice: 'Tingting',
      assetId: 'narration',
      revision: 2,
    })
    call('read', 'video_read_video', { from: 'source', assetId: 'clip' })
    result('read', { coverage: { readSeconds: 8, duration: 60 } })
    call('unfinished', 'video_render_draft', {})
    event('turn/end', { turn: 2, reason: 'cancelled' })
    const nodes = p.snapshot().nodes
    expect(nodes).toHaveLength(3)
    expect(nodes.find((n) => n.media?.callId === 'retry')).toMatchObject({
      state: 'waiting',
      media: { assetId: 'narration', materialized: false },
      history: ['下载失败'],
    })
    expect(nodes.find((n) => n.assetId === 'clip')).toMatchObject({
      scope: 'sources',
      check: '已读 8 / 60 秒',
      checkOnly: true,
    })
    expect(nodes.find((n) => n.id === '渲染')?.state).toBe('stopped')
  })
  it('uses standalone MCP receipts and ignores superseded results', () => {
    const { p, event } = replay()
    for (const cid of ['one', 'two'])
      event('mcp/request', {
        callId: cid,
        name: 'video_motion_propose',
        arguments: '{}',
        projectId: 'project',
      })
    event('mcp/receipt', {
      callId: 'two',
      result: { content: [{ type: 'text', text: '{"approved":true}' }] },
    })
    event('mcp/receipt', {
      callId: 'one',
      result: { isError: true, content: [{ type: 'text', text: '旧调用' }] },
    })
    expect(p.snapshot().nodes).toMatchObject([{ state: 'done', history: [] }])
  })
})
