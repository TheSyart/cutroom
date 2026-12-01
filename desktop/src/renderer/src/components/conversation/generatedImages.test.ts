// @vitest-environment jsdom
import { createApp, h, nextTick, reactive, shallowRef } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import type { VideoAsset } from '@emperor/core/editing'
import type { ConversationHandle } from '../../conversation/store'
import type { ToolChatData, ToolChatNode } from '../../conversation/types'
import { LogBuilder, replay } from '../../conversation/testing/fixtures'
import { imageViewer, closeImageViewer } from '../ui/imageViewer'
import { generatedImageReply, type ImageProject } from './generatedImages'
import GeneratedImageReply from './nodes/GeneratedImageReply.vue'
import { timelineRowsOf } from './processModel'

vi.mock('../../api/http', () => ({
  core: vi.fn(async (_key: string, target: { path: string }) => ({
    url: 'app://workspace-media/' + target.path,
  })),
}))

const sessionId = 'session-a'
const setId = 'set-a'
function asset(
  id: string,
  options: {
    callId?: string
    set?: string
    version?: number
    owner?: string
  } = {},
): VideoAsset {
  return {
    id,
    displayName: id + '.png',
    path: 'assets/generated/' + id + '.png',
    kind: 'image',
    width: 120,
    height: 160,
    duration: null,
    generation: {
      source: 'cutroom_oauth',
      provider: 'gpt_subscription',
      prompt: '画一幅图',
      quality: 'standard',
      transparentBackground: false,
      aspectRatio: '3:4',
      referenceImages: [],
      createdAt: new Date(options.version === 2 ? 2300 : 1100).toISOString(),
      ...(options.callId
        ? {
            chatCall: {
              sessionId: options.owner ?? sessionId,
              callId: options.callId,
            },
          }
        : {}),
      ...(options.set
        ? {
            cover: {
              setId: options.set,
              variantId: id,
              version: options.version ?? 1,
            },
          }
        : {}),
    },
  }
}
function call(
  id: string,
  name: string,
  args: object,
  text?: string,
  meta?: NonNullable<ToolChatData['result']>['meta'],
): ToolChatData {
  return {
    name,
    callId: id,
    argsRaw: JSON.stringify(args),
    approvals: [],
    status: text === undefined ? 'running' : 'settled',
    turn: 1,
    step: 1,
    time: 1000,
    ...(text === undefined
      ? {}
      : {
          result: {
            time: 3000,
            seq: 4,
            content: [{ type: 'text', text }],
            isError: false,
            ...(meta ? { meta: meta } : {}),
          },
        }),
  }
}
function project(assets: VideoAsset[]): ImageProject {
  return {
    projectId: 'project-a',
    assets,
    canvas: { aspectRatio: '16:9', fit: 'contain', background: '#000000' },
  }
}

afterEach(() => closeImageViewer())

it('collects only generation calls in one visible row per turn, apart from cover-management lookups', () => {
  const log = new LogBuilder()
  for (let turn = 1; turn <= 2; turn++) {
    log.add('turn/start', { turn })
    log.user('user' + turn, '生成')
    log.add('step/start', { turn, step: 1 })
    log.call(turn, 1, 'image' + turn, 'video_generate_image', { prompt: '图' })
    log.call(turn, 1, 'cover' + turn, 'video_cover', {
      action: turn === 1 ? 'generate' : 'retry',
    })
    log.call(turn, 1, 'get' + turn, 'video_cover', { action: 'get' })
    log.add('turn/end', { turn, reason: { kind: 'completed' } })
  }
  const { snapshot } = replay(log.events)
  const rows = timelineRowsOf(snapshot, {
    showSystemSteps: false,
    inlineImages: true,
  })
  expect(
    rows
      .filter((r) => r.kind === 'images')
      .map((r) =>
        r.members.map(
          (key) => (snapshot.nodes.get(key) as ToolChatNode).data.callId,
        ),
      ),
  ).toEqual([
    ['image1', 'cover1'],
    ['image2', 'cover2'],
  ])
  const processCalls = rows.flatMap((r) =>
    r.kind === 'process' ? r.members.map((m) => snapshot.nodes.get(m.key)) : [],
  )
  expect(
    processCalls.flatMap((n) => (n?.kind === 'tool' ? [n.data.callId] : [])),
  ).toEqual(['get1', 'get2'])
})

it('restores legacy ordinary tool result IDs, set-only original covers, and only the version created by a historical retry', () => {
  const a = asset('legacy-motion'),
    b = asset('cover-first', { set: setId }),
    c = asset('cover-retry', { set: setId, version: 2 })
  const p = project([a, b, c, asset('other-set', { set: 'different' })])
  const ordinary = call(
    'old-motion',
    'video_generate_image',
    {},
    JSON.stringify({ assetId: a.id }),
  )
  const cover = call(
    'cover',
    'video_cover',
    { action: 'generate' },
    'truncated JSON…',
    { coverSetId: setId },
  )
  const retry = {
    ...call(
      'retry',
      'video_cover',
      { action: 'retry', setId },
      JSON.stringify({
        id: setId,
        variants: [
          {
            assetId: b.id,
            version: 1,
            createdAt: new Date(1020).toISOString(),
          },
          {
            assetId: c.id,
            version: 2,
            createdAt: new Date(2100).toISOString(),
          },
        ],
      }),
      { coverSetId: setId },
    ),
    time: 2000,
  }
  expect(
    generatedImageReply([ordinary, cover], p, sessionId).images.map(
      (i) => i.id,
    ),
  ).toEqual([a.id, b.id])
  expect(
    generatedImageReply([retry], p, sessionId).images.map((i) => i.id),
  ).toEqual([c.id])
  const other = call('elsewhere', 'video_generate_image', {}, '{}', {
    projectId: 'wrong',
    generatedAssetIds: [a.id],
  })
  expect(generatedImageReply([other], p, sessionId).images).toEqual([])
})

it('appends imported originals before the result, keeps the open gallery and issues a targeted retry', async () => {
  const projectState = reactive(project([]))
  const initial = call('cover', 'video_cover', {
    action: 'generate',
    brief: { title: '封面', ratios: ['3:4', '16:9', '4:3'] },
  })
  const current = shallowRef({ kind: 'tool', data: initial })
  const handle = { node: () => current } as unknown as ConversationHandle
  const retry = vi.fn()
  const root = document.createElement('div')
  document.body.append(root)
  const app = createApp(() =>
    h(GeneratedImageReply, {
      handle,
      sessionId,
      project: projectState,
      row: { kind: 'images', id: 'images:1', turn: 1, members: ['call'] },
      missing: [],
      retryDisabled: false,
      onRetry: retry,
    }),
  )
  app.mount(root)
  try {
    expect(
      root.querySelectorAll('[data-generation-wait] [role=status]'),
    ).toHaveLength(1)
    expect(root.querySelector('[data-generation-canvas]')).not.toBeNull()
    const first = asset('first', { callId: 'cover', set: setId })
    projectState.assets.push(
      asset('another-session', { callId: 'cover', owner: 's2' }),
      first,
      asset('unrelated', { callId: 'image-call' }),
    )
    await nextTick()
    await Promise.resolve()
    await nextTick()
    const button = root.querySelector<HTMLButtonElement>(
      '[data-generated-asset-id]',
    )!
    expect(button.querySelector('img')?.getAttribute('src')).toContain(
      first.path,
    )
    expect(button.querySelector('img')?.getAttribute('height')).toBe('160')
    expect(root.querySelector('[data-generation-canvas]')).toBeNull()
    expect(root.querySelector('[role=status]')?.textContent).toBe(
      '正在生成下一张图片',
    )
    button.click()
    const second = asset('second', { callId: 'cover', set: setId })
    projectState.assets.push(second)
    await nextTick()
    expect(root.querySelector('[data-generated-asset-id]')).toBe(button)
    expect(imageViewer.value?.items.map((i) => i.id)).toEqual([
      first.id,
      second.id,
    ])
    expect(imageViewer.value?.index).toBe(0)
    current.value = {
      kind: 'tool',
      data: call(
        'cover',
        'video_cover',
        JSON.parse(initial.argsRaw),
        'spilled JSON…',
        {
          projectId: 'project-a',
          coverSetId: setId,
          generatedAssetIds: [first.id, second.id],
          failedRatios: ['4:3'],
        },
      ),
    }
    await nextTick()
    expect(root.querySelector('[data-generation-wait]')).toBeNull()
    expect(root.querySelectorAll('[data-generated-asset-id]')).toHaveLength(2)
    expect(
      root.querySelector('[data-generation-issue]')?.textContent,
    ).toContain('4:3 封面生成失败')
    root
      .querySelector<HTMLButtonElement>('[data-generation-issue] button')!
      .click()
    expect(retry.mock.calls[0]?.[0].content).toContain(
      JSON.stringify({ action: 'retry', setId, ratios: ['4:3'] }),
    )
  } finally {
    app.unmount()
    root.remove()
  }
})
