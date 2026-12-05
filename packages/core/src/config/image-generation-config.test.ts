import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { invokeCoreOperation } from '../api/operations'
import type { CoreApi } from '../api/core-api'
import { makeApi } from '../api/test-helpers'
import type {
  ImageGenerationBackend,
  ImageProviderStatus,
  SubscriptionImageProvider,
} from '../media/image-gen/types'

const opened: CoreApi[] = []
afterEach(async () => {
  for (const api of opened.splice(0)) await api.close()
})
function backend(
  provider: SubscriptionImageProvider,
  ready: boolean,
): ImageGenerationBackend {
  return {
    provider,
    getStatus: async (): Promise<ImageProviderStatus> => ({
      ready,
      source: ready ? 'cutroom_oauth' : 'none',
      label: provider,
      error: null,
    }),
    generate: vi.fn().mockRejectedValue(new Error('生图测试未配置')),
  }
}
async function fixture(stateRoot?: string) {
  const backends = {
    gpt_subscription: backend('gpt_subscription', true),
    gemini_subscription: backend('gemini_subscription', false),
  }
  const f = await makeApi({
    stateRoot,
    extra: { imageGenerationBackends: backends },
  })
  opened.push(f.api)
  return { ...f, backends }
}
it('saves image preferences, preserves concurrent updates, and restores the switch after restarting', async () => {
  const { api, stateRoot } = await fixture()
  expect(
    await invokeCoreOperation(api, 'imageGeneration.getConfig', []),
  ).toMatchObject({
    enabled: true,
    active: true,
    preferredProvider: 'auto',
    defaultQuality: 'standard',
    providers: { gemini_subscription: { ready: false } },
  })
  await Promise.all([
    invokeCoreOperation(api, 'imageGeneration.setConfig', [
      { defaultQuality: 'high' },
    ]),
    invokeCoreOperation(api, 'imageGeneration.setConfig', [
      { enabled: false, preferredProvider: 'gemini_subscription' },
    ]),
  ])
  const toggled = await invokeCoreOperation(api, 'imageGeneration.setConfig', [
    { enabled: true },
  ])
  expect(toggled).toMatchObject({
    preferredProvider: 'gemini_subscription',
    defaultQuality: 'high',
    enabled: true,
  })
  await invokeCoreOperation(api, 'imageGeneration.setConfig', [
    { enabled: false },
  ])
  const disk = JSON.parse(
    readFileSync(join(stateRoot, 'cutroom.config.json'), 'utf8'),
  )
  expect(disk.imageGeneration).toEqual({
    enabled: false,
    defaultQuality: 'high',
    preferredProvider: 'gemini_subscription',
  })
  await api.close()
  opened.splice(opened.indexOf(api), 1)
  const second = await fixture(stateRoot)
  expect(await second.api.imageGeneration.getConfig()).toMatchObject({
    enabled: false,
    active: false,
    defaultQuality: 'high',
    preferredProvider: 'gemini_subscription',
  })
  await expect(
    invokeCoreOperation(second.api, 'imageGeneration.setConfig', [
      { apiKey: 'invalid' } as never,
    ]),
  ).rejects.toThrow()
})
it('only exposes generation in a ready editing project and requires an active turn to request approval', async () => {
  const { api, root, backends } = await fixture()
  const folder = join(root, 'edit')
  mkdirSync(folder)
  const project = await api.videoProject.open({
    projectPath: folder,
    initialize: true,
  })
  const agent = api.host.agentFor(project.sessionId)
  const chat = api.host.agentFor(
    api.host.kept.sessionStore.create('chat', { mode: 'chat' }).id,
  )
  await api.imageGeneration.getConfig()
  const imageTool = () => api.host.tools.get('video_generate_image', agent)
  expect(imageTool()).toBeDefined()
  expect(api.host.tools.get('video_generate_image', chat)).toBeUndefined()
  api.host.setPlanMode(project.sessionId, true)
  const call = await api.host.tools.execute({
    name: 'video_generate_image',
    agent,
    callId: 'plan-image',
    arguments: { prompt: '封面' },
    signal: new AbortController().signal,
  })
  expect(call.isError).toBe(true)
  expect(api.host.controlPayload(project.sessionId).plan).toBe(false)
  expect(JSON.stringify(call.content)).toContain('outside an open turn')
  expect(backends.gpt_subscription.generate).not.toHaveBeenCalled()
  await api.imageGeneration.setConfig({ enabled: false })
  expect(imageTool()).toBeUndefined()
  await api.imageGeneration.setConfig({ enabled: true })
  backends.gpt_subscription.getStatus = async () => ({
    ready: false,
    label: 'GPT',
    source: 'none',
    error: null,
  })
  expect((await api.imageGeneration.getConfig()).active).toBe(false)
  expect(imageTool()).toBeUndefined()
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'runs the tool in a full-access edit turn, registers the asset, and exposes only a route-bound thumbnail',
  async () => {
    const gpt = backend('gpt_subscription', true)
    const bytes = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-nostdin',
      '-f',
      'lavfi',
      '-i',
      'color=c=blue:s=960x540',
      '-frames:v',
      '1',
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ])
    gpt.generate = vi.fn(async () => ({
      bytes,
      source: 'cutroom_oauth' as const,
      revisedPrompt: '剪辑台',
    }))
    const { api, root, events } = await makeApi({
      route: { vision: true },
      extra: {
        imageGenerationBackends: {
          gpt_subscription: gpt,
          gemini_subscription: backend('gemini_subscription', false),
        },
      },
      replies: [
        {
          tools: [{ name: 'video_generate_image', args: { prompt: '剪辑台' } }],
        },
        { text: '已生成。' },
      ],
    })
    opened.push(api)
    const folder = join(root, 'generated')
    mkdirSync(folder)
    const { sessionId } = await api.videoProject.open({
      projectPath: folder,
      initialize: true,
    })
    api.host.setPermissionPreset(sessionId, 'danger-full-access')
    await api.chat.submit({ sessionId, content: '生成一张剪辑台的配图。' })
    expect(gpt.generate).toHaveBeenCalledTimes(1)
    const loaded = await api.videoProject.inspect(sessionId)
    expect(loaded.project.assets).toHaveLength(1)
    expect(loaded.project.assets[0]).toMatchObject({
      kind: 'image',
      generation: { provider: 'gpt_subscription', prompt: '剪辑台' },
    })
    expect(
      events.some(
        (e) =>
          e.event === 'video_project_changed' && e.session_id === sessionId,
      ),
    ).toBe(true)
    const log = api.host.agentFor(sessionId).session.events
    const asked = log.filter((e) => e.type === 'approval/asked')
    expect(asked).toHaveLength(1)
    expect(asked[0]?.data).toMatchObject({
      automatic: true,
      toolName: 'video_generate_image',
    })
    const result = log.find((e) => e.type === 'tool/result')
    const call = log.find((e) => e.type === 'tool/call')
    expect(loaded.project.assets[0]?.generation?.chatCall).toEqual({
      sessionId,
      callId: call?.data.callId,
    })
    expect(result?.data).toMatchObject({
      meta: {
        projectId: loaded.project.projectId,
        generatedAssetIds: [loaded.project.assets[0]!.id],
      },
      message: {
        content: expect.arrayContaining([
          expect.objectContaining({
            type: 'tool-result',
            isError: false,
            content: expect.arrayContaining([
              expect.objectContaining({
                type: 'image',
                recipientScope: expect.any(String),
                attachment: expect.objectContaining({
                  width: 640,
                  height: 360,
                }),
              }),
            ]),
          }),
        ]),
      },
    })
    expect(JSON.stringify(result?.data)).not.toContain('base64')
  },
)
