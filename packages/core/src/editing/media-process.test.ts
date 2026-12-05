import { describe, it, expect } from 'vitest'
import { EditingProcessProjection } from './process-tree'
import type { SessionEvent } from '../session-log/types'
import type { VideoProject } from './types'

function fixture() {
  const p = new EditingProcessProjection('p', 's')
  let seq = 0
  function event(type: string, data: unknown) {
    p.apply({ type, data, seq: seq++, time: seq } as SessionEvent)
  }
  function call(callId: string, name: string, args: unknown = {}, turn = 2) {
    event('tool/call', {
      callId,
      turn,
      name,
      arguments: JSON.stringify(args),
      projectId: 'p',
    })
  }
  function result(callId: string, out: unknown, error?: string, turn = 2) {
    event('tool/result', {
      turn,
      message: {
        content: [
          {
            type: 'tool-result',
            toolCallId: callId,
            isError: !!error,
            content: [{ type: 'text', text: JSON.stringify(out) }],
          },
        ],
      },
      ...(error && { error: { code: error } }),
    })
  }
  return { p, event, call, result }
}
function project(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p',
    revision: 8,
    name: '演示',
    createdAt: '',
    updatedAt: '',
    tracks: [{ id: 'a', kind: 'audio', index: 0, name: '旁白' }],
    assets: [
      {
        id: 'voice',
        kind: 'audio',
        displayName: '星云.wav',
        duration: 8,
        width: null,
        height: null,
        path: 'assets/a.wav',
      },
    ],
    clips: [
      {
        id: 'clip',
        assetId: 'voice',
        trackId: 'a',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 8,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [],
    canvas: { fit: 'contain', background: '#000000' },
  }
}

describe('media process projection', () => {
  it('separates concurrent generation, cancellation, late and repeated receipts, and generation from placement', () => {
    const { p, call, result, event } = fixture()
    call('a', 'video_synthesize_speech', {
      text: '独立请求一',
      insertAtTime: 0,
    })
    call('b', 'video_synthesize_speech', { text: '独立请求二' })
    expect(p.snapshot().nodes.map((n) => n.state)).toEqual([
      'working',
      'waiting',
      'working',
    ])
    result('b', '停止', 'TOOL_ABORTED')
    result('a', { assetId: 'voice', clipId: 'clip', revision: 8 })
    result('b', { assetId: 'voice', revision: 8 })
    call('a', 'video_synthesize_speech', { text: '重复事件', insertAtTime: 0 })
    event('turn/end', { turn: 2, reason: { kind: 'completed' } })
    const view = { target: 'live' as const, project: project() }
    const nodes = p.snapshot(view).nodes
    expect(
      nodes.map((n) => [
        n.media?.callId,
        n.media?.phase,
        n.state,
        n.media?.materialized,
      ]),
    ).toEqual([
      ['a', 'generate', 'done', true],
      ['a', 'place', 'done', true],
      ['b', 'generate', 'stopped', false],
    ])
    expect(nodes[1]?.media?.useId).toBe('clip/clip')
    expect(
      p.snapshot({ ...view, project: { ...view.project, clips: [] } }).nodes[1]
        ?.state,
    ).toBe('stopped')
    expect(
      p.snapshot({ ...view, project: { ...view.project, revision: 7 } })
        .nodes[0]?.state,
    ).toBe('waiting')
  })
  it('keeps an active draft call isolated by run and generation, checks every actual clip and removes an orphaned standalone spinner', () => {
    const { p, event, call, result } = fixture()
    const args = {
      commands: [
        { type: 'addClip', assetId: 'voice', timelineStart: 0 },
        { type: 'addClip', assetId: 'voice', timelineStart: 9 },
      ],
      generation: 2,
    }
    call('d', 'video_stage_edit', args)
    event('editing/media-progress', {
      phase: 'start',
      callId: 'd',
      sessionId: 's',
      projectId: 'p',
      name: 'video_stage_edit',
      turn: 2,
      target: 'draft',
      runId: 'r',
      generation: 2,
      revision: 7,
      arguments: JSON.stringify(args),
    })
    result('d', {
      generation: 3,
      runId: 'r',
      placements: [
        { assetId: 'voice', clipId: 'clip', timelineStart: 0 },
        { assetId: 'voice', clipId: 'second', timelineStart: 9 },
      ],
    })
    const view = {
      target: 'draft' as const,
      runId: 'r',
      generation: 3,
      project: project(),
    }
    expect(
      p.snapshot(view).nodes.map((n) => [n.state, n.media?.useId]),
    ).toEqual([
      ['done', 'clip/clip'],
      ['stopped', 'clip/second'],
    ])
    expect(p.snapshot({ ...view, target: 'live' }).nodes).toHaveLength(0)
    expect(p.snapshot({ ...view, runId: 'another' }).nodes).toHaveLength(0)
    event('mcp/request', {
      callId: 'lost',
      name: 'video_generate_image',
      projectId: 'p',
      arguments: '{}',
    })
    expect(
      p.snapshot({
        target: 'live',
        project: project(),
        activeExternalCalls: new Set(),
      }).nodes,
    ).toMatchObject([{ state: 'stopped' }])
  })
  it('keeps failed attempts and scopes progress and later identical call IDs to their own turn/project', () => {
    const { p, event, call, result } = fixture()
    const args = {
      prompt: '图一',
      location: { sceneId: 'scene', objectId: 'object' },
    }
    call('same', 'video_generate_image', args, 1)
    result('same', '提供方未能输出图片', 'failed', 1)
    call('same', 'video_generate_image', args, 2)
    for (const [projectId, sessionId, progress] of [
      ['p', 's', 24],
      ['other', 's', 50],
      ['p', 'foreign', 83],
    ] as const)
      event('editing/media-progress', {
        phase: 'progress',
        callId: 'same',
        turn: 2,
        projectId,
        sessionId,
        progress,
      })
    result('same', { assetId: 'late', revision: 7 }, undefined, 1)
    const nodes = p.snapshot().nodes
    expect(nodes).toHaveLength(1)
    expect(nodes[0]).toMatchObject({
      state: 'working',
      history: [expect.stringContaining('提供方')],
      media: { progress: 24, sceneId: 'scene', objectId: 'object' },
    })
    event('turn/end', { turn: 2, reason: { kind: 'interrupted' } })
    result('same', { assetId: 'late', revision: 7 })
    expect(p.snapshot().nodes[0]?.state).toBe('stopped')
  })
})

it('allows explicit retry with corrected voice only for the original failed tool and location', () => {
  const { p, event, call, result } = fixture()
  const name = 'video_synthesize_speech',
    location = { sceneId: 'science', objectId: 'dot' },
    input = { text: '你好', voice: 'unknown', location }
  call('first', name, input)
  const firstNodeId = p.snapshot().nodes[0]!.id
  result('first', '音色无效', 'bad_voice')
  call('other', name, {
    ...input,
    location: { sceneId: 'other' },
    retryOf: 'first',
  })
  result('other', '其他错误', 'bad_voice')
  call('fixed', name, { ...input, voice: 'Tingting' })
  event('editing/media-progress', {
    phase: 'start',
    name,
    turn: 2,
    projectId: 'p',
    sessionId: 's',
    callId: 'fixed',
    target: 'live',
    revision: 7,
    arguments: JSON.stringify({ ...input, voice: 'Tingting' }),
    retryOf: 'first',
  })
  event('editing/media-progress', {
    phase: 'progress',
    stage: 'generating',
    turn: 2,
    projectId: 'p',
    sessionId: 's',
    callId: 'fixed',
  })
  expect(
    p.snapshot().nodes.find((n) => n.media?.callId === 'fixed'),
  ).toMatchObject({
    state: 'working',
    body: '生成引擎正在制作素材',
    history: [expect.stringContaining('音色无效')],
  })
  expect(p.snapshot().nodes.find((n) => n.media?.callId === 'fixed')?.id).toBe(
    firstNodeId,
  )
  result('fixed', { assetId: 'voice', revision: 8 })
  expect(
    p
      .snapshot({ target: 'live', project: project() })
      .nodes.map((n) => [n.media?.callId, n.state]),
  ).toEqual([
    ['fixed', 'done'],
    ['other', 'issue'],
  ])
})

it('verifies added motion uses against actual object bindings and ignores unused declarations', async () => {
  const { mediaPlacements } = await import('./media-placements')
  const { p, event, call, result } = fixture(),
    before = project(),
    asset = before.assets[0]!
  const scene = {
    id: 'stars',
    name: '星图',
    startFrame: 0,
    durationFrames: 30,
    sourceInFrame: 0,
    version: 1,
    mode: 'stage' as const,
    story: '点亮星图',
    assets: [
      { key: 'sky', assetId: asset.id },
      { key: 'unused', assetId: 'unused' },
    ],
    objects: [
      {
        id: 'galaxy',
        name: '星团',
        html: '<img data-asset="sky">',
        draw: '',
        bounds: { x: 0, y: 0, width: 30, height: 30 },
        markers: [],
      },
    ],
  }
  const after = {
    ...before,
    assets: [asset, { ...asset, id: 'unused' }],
    motionScenes: [scene],
  }
  const commands = [{ type: 'upsertMotionScene' as const, scene }]
  const placements = mediaPlacements(before, after, commands)
  expect(placements).toEqual([
    {
      assetId: 'voice',
      sceneId: 'stars',
      objectId: 'galaxy',
      useId: 'motion/stars/galaxy/voice',
    },
  ])
  expect(mediaPlacements(after, after, commands)).toEqual([])
  call('finish', 'video_motion_finish', { workId: 'drawing' })
  event('editing/media-progress', {
    phase: 'start',
    callId: 'finish',
    sessionId: 's',
    projectId: 'p',
    name: 'video_motion_finish',
    turn: 2,
    target: 'live',
    revision: 7,
    arguments: '{}',
    pendingUses: placements,
  })
  result('finish', {
    status: 'committed',
    target: 'live',
    revision: 8,
    placements,
  })
  expect(
    p.snapshot({ target: 'live', project: after }).nodes.filter((n) => n.media),
  ).toMatchObject([
    {
      state: 'done',
      media: { useId: 'motion/stars/galaxy/voice', materialized: true },
    },
  ])
  expect(
    p
      .snapshot({
        target: 'live',
        project: { ...after, motionScenes: [{ ...scene, objects: [] }] },
      })
      .nodes.filter((n) => n.media),
  ).toMatchObject([{ state: 'stopped', media: { materialized: false } }])
})
it('registers an imported generated video only when the receipt and measured file origin agree', () => {
  const { p, call, result } = fixture(),
    before = project(),
    sha256 = 'a'.repeat(64)
  const video = {
    ...before.assets[0]!,
    kind: 'video' as const,
    id: 'generated',
    linkedSource: { path: '/original.mp4', size: 6, mtimeMs: 1, sha256 },
    origin: {
      kind: 'generated' as const,
      provider: 'local_ffmpeg',
      operation: 'generateVideo',
      receiptId: 'receipt',
      sha256,
    },
  }
  const actual = { ...before, assets: [...before.assets, video] }
  call('import', 'video_import_assets', {
    sourcePaths: ['/original.mp4', '/camera.mp4'],
  })
  result('import', {
    revision: 8,
    assets: [
      { id: 'generated', status: 'linked', receiptId: 'receipt' },
      { id: 'camera', status: 'linked' },
    ],
  })
  expect(
    p
      .snapshot({ target: 'live', project: actual })
      .nodes.filter((n) => n.media),
  ).toMatchObject([
    { state: 'done', media: { assetId: 'generated', materialized: true } },
  ])
  expect(
    p
      .snapshot({
        target: 'live',
        project: {
          ...actual,
          assets: [
            { ...video, origin: { ...video.origin, receiptId: 'foreign' } },
          ],
        },
      })
      .nodes.filter((n) => n.media),
  ).toMatchObject([{ state: 'stopped' }])
})

it('retains each concurrent artifact name when a real generator reports its stage', () => {
  const { p, call, event } = fixture()
  for (const [callId, displayName] of [
    ['a', '片头旁白'],
    ['b', '结尾旁白'],
  ] as const) {
    call(callId, 'video_synthesize_speech', { displayName, text: '宇宙' })
    event('editing/media-progress', {
      phase: 'progress',
      projectId: 'p',
      sessionId: 's',
      turn: 2,
      callId,
      stage: 'generating',
    })
  }
  const nodes = p.snapshot().nodes
  expect(nodes.map((n) => n.title)).toEqual([
    expect.stringContaining('片头旁白'),
    expect.stringContaining('结尾旁白'),
  ])
  expect(nodes.every((n) => n.body === '生成引擎正在制作素材')).toBe(true)
})
