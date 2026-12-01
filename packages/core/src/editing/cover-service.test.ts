import { execFileSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeApi, waitFor } from '../api/test-helpers'
import { invokeCoreOperation } from '../api/operations'
import type { CoreApi } from '../api/core-api'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
} from '../media/image-gen/types'
import { EmperorError } from '../errors'
import { referenceImageMediaType } from '../attachments/image-dimensions'
import { findExecutable } from './analysis/paths'
import { readProjectManifest, PROJECT_COVER_FILE } from './project-manifest'
import { coverGenerateSchema, resolveCoverBrief } from './cover-brief'
import { VideoProjectService } from './project-store'
import type { VideoProjectSession } from './types'
import { ImageGenerationService } from '../media/image-gen/service'
import { ProjectCoverService } from './cover-service'

const ffmpeg = findExecutable('ffmpeg')
const apis = new Set<CoreApi>(),
  roots = new Set<string>()
afterEach(async () => {
  for (const api of apis) await api.close()
  apis.clear()
  await Promise.all(
    [...roots].map((root) => rm(root, { recursive: true, force: true })),
  )
  roots.clear()
})
function png(size: string, color = 'red') {
  return execFileSync(ffmpeg!, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=${color}:size=${size}`,
    '-frames:v',
    '1',
    '-c:v',
    'png',
    '-f',
    'image2pipe',
    'pipe:1',
  ])
}
function backends() {
  const sizes = new Map([
    ['1536x864', '160x90'],
    ['864x1536', '90x160'],
    ['1536x1152', '160x120'],
    ['1152x1536', '120x160'],
  ])
  const generate = vi.fn<
    (input: ImageBackendRequest) => Promise<ImageBackendResult>
  >(async (input) => ({
    bytes: png(sizes.get(input.size) ?? '120x120'),
    source: 'cutroom_oauth',
    revisedPrompt: input.prompt,
  }))
  const gpt: ImageGenerationBackend = {
    provider: 'gpt_subscription',
    getStatus: async () => ({
      ready: true,
      source: 'cutroom_oauth',
      label: 'GPT',
      error: null,
    }),
    generate,
  }
  const gemini: ImageGenerationBackend = {
    provider: 'gemini_subscription',
    getStatus: async () => ({
      ready: false,
      source: 'none',
      label: 'Gemini',
      error: null,
    }),
    generate: vi.fn(),
  }
  return {
    providers: { gpt_subscription: gpt, gemini_subscription: gemini },
    generate,
  }
}
async function fixture(brief?: { title: string; ratios: string[] }) {
  const b = backends()
  const { api, root, stateRoot, adapter, events } = await makeApi({
    extra: { imageGenerationBackends: b.providers },
    replies: brief
      ? [
          {
            tools: [
              { name: 'video_cover', args: { action: 'generate', brief } },
            ],
          },
          { text: '已生成。' },
        ]
      : [],
  })
  apis.add(api)
  roots.add(root)
  const folder = join(root, 'edit')
  await mkdir(folder)
  const opened = await api.videoProject.open({
    projectPath: folder,
    initialize: true,
  })
  return {
    ...b,
    events,
    api,
    adapter,
    root,
    stateRoot,
    folder: opened.projectPath,
    binding: {
      sessionId: opened.sessionId,
      projectId: opened.project.projectId,
    },
  }
}
describe.skipIf(!ffmpeg)('Cutroom project covers', () => {
  it('attributes the first imported original to its running chat call before the second provider response', async () => {
    const { api, binding, generate } = await fixture({
      title: '分批出图',
      ratios: ['16:9', '3:4'],
    })
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    generate.mockResolvedValueOnce({ bytes: png('160x90'), source: 'cutroom_oauth' })
    generate.mockImplementationOnce(async () => {
      await gate
      return { bytes: png('120x160'), source: 'cutroom_oauth' }
    })
    api.host.setPermissionPreset(binding.sessionId, 'danger-full-access')
    const turn = api.chat.submit({ sessionId: binding.sessionId, content: '制作两张封面。' })
    try {
      await waitFor(() => generate.mock.calls.length === 2)
      const log = api.host.agentFor(binding.sessionId).session.events
      const call = log.find((event) => event.type === 'tool/call')
      expect(log.some((event) => event.type === 'tool/result')).toBe(false)
      const { project } = await api.videoProject.inspect(binding.sessionId)
      expect(project.assets).toHaveLength(1)
      expect(project.assets[0]?.generation?.chatCall).toEqual({
        sessionId: binding.sessionId, callId: call?.data.callId,
      })
    } finally {
      release()
      await turn
    }
    const { project } = await api.videoProject.inspect(binding.sessionId)
    expect(project.assets).toHaveLength(2)
    const receipt = api.host.agentFor(binding.sessionId).session.events.find((e) => e.type === 'tool/result')
    expect(receipt?.data.meta).toMatchObject({ generatedAssetIds: project.assets.map((a) => a.id) })
  })

  it('keeps originals across independent requests, partial failure and reopen; exports selected immutable versions and only explicitly sets a JPEG thumbnail', async () => {
    const { api, folder, binding, generate, root, stateRoot, providers } =
      await fixture()
    expect((await api.videoCover.get(binding)).sets).toEqual([])
    expect(generate).not.toHaveBeenCalled()
    const ref = join(root, 'ref.png'),
      referenceBytes = png('160x90', 'green')
    await writeFile(ref, referenceBytes)
    const imported = await api.videoProject.importAssets({
      sessionId: binding.sessionId,
      sourcePaths: [ref],
    })
    const assetId = imported.project.assets[0]!.id
    const coverPath = join(folder, PROJECT_COVER_FILE)
    const before = await readFile(coverPath)
    const right = png('160x90'),
      wrong = png('100x100')
    generate.mockResolvedValueOnce({ bytes: right, source: 'cutroom_oauth' })
    generate.mockResolvedValueOnce({ bytes: wrong, source: 'cutroom_oauth' })
    generate.mockRejectedValueOnce(
      new EmperorError('本次请求失败。', 'subscription_image_provider_error'),
    )
    const title = 'AI Agent  03？！\n下一步！'
    const set = await invokeCoreOperation(api, 'videoCover.generate', [
      {
        ...binding,
        title,
        subtitle: 'Keep  CASE.',
        style: 'photo-comic-impact',
        references: [{ assetId, role: 'identity' }],
      },
    ])
    expect(set.variants.map((v) => [v.ratio, v.status])).toEqual([
      ['16:9', 'ready'],
      ['9:16', 'needs-repair'],
      ['4:3', 'failed'],
      ['3:4', 'ready'],
    ])
    expect(new Set(generate.mock.calls.map(([r]) => r.prompt)).size).toBe(4)
    for (const [r] of generate.mock.calls) {
      expect(r.prompt).toContain(title)
      expect(r.prompt).toContain('Keep  CASE.')
      expect(r.prompt).toContain('identity')
      expect(r.referenceImages[0]?.bytes).toEqual(referenceBytes)
    }
    expect(set.variants[1]?.metadata).toMatchObject({
      originalSize: { width: 100, height: 100 },
      outputSize: { width: 100, height: 100 },
      canvasAdjustment: 'none',
    })
    expect(await readFile(join(folder, set.variants[0]!.path!))).toEqual(right)
    expect(await readFile(join(folder, set.variants[1]!.path!))).toEqual(wrong)
    expect(await readFile(coverPath)).toEqual(before)
    expect((await api.videoCover.get(binding)).mainAssetId).toBeUndefined()
    const sel = { ...binding, setId: set.id }
    await expect(api.videoCover.export(sel)).rejects.toMatchObject({
      code: 'cover_not_ready',
    })
    const partial = await api.videoCover.export({
      ...sel,
      variantIds: [set.variants[0]!.id, set.variants[3]!.id],
    })
    expect(partial.files).toHaveLength(2)
    await api.close()
    apis.delete(api)
    const { api: again } = await makeApi({
      root,
      stateRoot,
      extra: { imageGenerationBackends: providers },
    })
    apis.add(again)
    expect((await again.videoCover.get(binding)).sets[0]).toEqual(set)
    const one = await again.videoCover.retry({
      ...sel,
      ratios: ['9:16'],
      instruction: '保持标题与人物，重新安排竖幅。',
    })
    expect(one.variants.slice(0, 4)).toEqual(set.variants)
    expect(one.variants[4]).toMatchObject({
      ratio: '9:16',
      status: 'ready',
      version: 2,
    })
    expect(generate).toHaveBeenCalledTimes(5)
    const full = await again.videoCover.retry(sel)
    expect(full.variants[5]).toMatchObject({
      ratio: '4:3',
      status: 'ready',
      version: 2,
    })
    const main = full.variants[4]!
    await invokeCoreOperation(again, 'videoCover.setMain', [
      { ...sel, variantId: main.id },
    ])
    expect((await readProjectManifest(folder))?.cover).toMatchObject({
      mode: 'custom',
      assetId: main.assetId,
    })
    expect(referenceImageMediaType(await readFile(coverPath))).toBe(
      'image/jpeg',
    )
    const jpeg = await readFile(coverPath)
    const extra = await again.videoCover.retry({ ...sel, ratios: ['16:9'] })
    expect(extra.variants[6]).toMatchObject({ version: 2, status: 'ready' })
    expect(await readFile(coverPath)).toEqual(jpeg)
    expect((await again.videoCover.get(binding)).mainAssetId).toBe(main.assetId)
    const exports = await Promise.all([
      again.videoCover.export(sel),
      again.videoCover.export(sel),
    ])
    expect(exports[0]!.directory).not.toBe(exports[1]!.directory)
    expect(exports[0]!.files).toHaveLength(4)
    const historical = await again.videoCover.export({
      ...sel,
      variantIds: [set.variants[0]!.id, main.id],
    })
    expect(await readFile(historical.files[0]!)).toEqual(right)
    expect(
      JSON.parse(await readFile(historical.provenancePath, 'utf8')),
    ).toMatchObject({
      brief: { title, references: [{ assetId, role: 'identity' }] },
      variants: [{ version: 1 }, { version: 2 }],
    })
    const original = await again.videoCover.export({
      ...sel,
      variantId: set.variants[1]!.id,
    })
    expect(await readFile(original.files[0]!)).toEqual(wrong)
    const replaced = set.variants[0]!
    await writeFile(join(folder, replaced.path!), wrong)
    await expect(
      again.videoCover.setMain({ ...sel, variantId: replaced.id }),
    ).rejects.toMatchObject({ code: 'cover_original_changed' })
    expect(await readFile(coverPath)).toEqual(jpeg)
    expect((await again.videoCover.get(binding)).mainAssetId).toBe(main.assetId)
  }, 30_000)
  it('uses the selected historical PNG through chat, preserves identity, and recovers a failed ratio using its latest available original', async () => {
    const { api, adapter, binding, generate, root, folder } = await fixture()
    const identityBytes = png('120x120', 'green'),
      firstBytes = png('160x90', 'blue'),
      secondBytes = png('160x90', 'yellow'),
      thirdBytes = png('160x90', 'purple')
    const path = join(root, 'identity.png')
    await writeFile(path, identityBytes)
    const imported = await api.videoProject.importAssets({
      sessionId: binding.sessionId,
      sourcePaths: [path],
    })
    const identity = {
      assetId: imported.project.assets[0]!.id,
      role: 'identity' as const,
    }
    generate.mockResolvedValueOnce({
      bytes: firstBytes,
      source: 'cutroom_oauth',
    })
    const set = await api.videoCover.generate({
      ...binding,
      title: '三版',
      ratios: ['16:9'],
      references: [identity],
    })
    const input = { ...binding, setId: set.id }
    const first = set.variants[0]!
    generate.mockResolvedValueOnce({
      bytes: secondBytes,
      source: 'cutroom_oauth',
    })
    const second = (
      await invokeCoreOperation(api, 'videoCover.retry', [
        { ...input, baseVariantId: first.id, ratios: ['16:9'] },
      ])
    ).variants[1]!
    expect(second.baseVariantId).toBe(first.id)
    await expect(
      invokeCoreOperation(api, 'videoCover.retry', [
        { ...input, baseVariantId: second.id, ratios: ['3:4'] },
      ]),
    ).rejects.toMatchObject({ code: 'cover_base_ratio_mismatch' })
    await expect(
      invokeCoreOperation(api, 'videoCover.retry', [
        { ...input, baseVariantId: second.id, ratios: ['16:9', '3:4'] },
      ]),
    ).rejects.toThrow()
    await expect(
      api.videoCover.retry({ ...input, baseVariantId: set.id }),
    ).rejects.toMatchObject({ code: 'cover_variant_missing' })
    generate.mockResolvedValueOnce({
      bytes: thirdBytes,
      source: 'cutroom_oauth',
    })
    adapter.push(
      {
        tools: [
          {
            name: 'video_cover',
            args: { action: 'retry', setId: set.id, baseVariantId: first.id },
          },
        ],
      },
      { text: '已重做。' },
    )
    api.host.setPermissionPreset(binding.sessionId, 'danger-full-access')
    await api.chat.submit({
      sessionId: binding.sessionId,
      content: '从第一版重做。',
    })
    const third = (await api.videoCover.get(binding)).sets[0]!.variants[2]!
    const receipt = api.host.agentFor(binding.sessionId).session.events.find((e) => e.type === 'tool/result')
    expect(receipt?.data.meta).toMatchObject({ generatedAssetIds: [third.assetId], failedRatios: [] })
    expect(third).toMatchObject({
      version: 3,
      baseVariantId: first.id,
      metadata: { cover: { baseVariantId: first.id } },
      references: [identity, { assetId: first.assetId, role: 'edit-target' }],
    })
    expect(
      generate.mock.calls[2]![0].referenceImages.map((r) => r.bytes),
    ).toEqual([identityBytes, firstBytes])
    generate.mockRejectedValueOnce(
      new EmperorError('请求失败。', 'test_failed'),
    )
    const failed = (await api.videoCover.retry({ ...input, ratios: ['16:9'] }))
      .variants[3]!
    expect(failed.status).toBe('failed')
    await expect(
      api.videoCover.retry({ ...input, baseVariantId: failed.id }),
    ).rejects.toMatchObject({ code: 'cover_base_missing' })
    const next = (await api.videoCover.retry(input)).variants[4]!
    expect(next).toMatchObject({
      version: 5,
      baseVariantId: third.id,
      status: 'ready',
      references: [identity, { assetId: third.assetId, role: 'edit-target' }],
    })
    expect(
      generate.mock.calls[4]![0].referenceImages.map((r) => r.bytes),
    ).toEqual([identityBytes, thirdBytes])
    await writeFile(join(folder, first.path!), secondBytes)
    const changed = await api.videoCover.retry({
      ...input,
      baseVariantId: first.id,
    })
    expect(changed.variants.at(-1)).toMatchObject({
      status: 'failed',
      error: { code: 'cover_original_changed' },
    })
    expect(generate).toHaveBeenCalledTimes(5)
  }, 20_000)

  it('reports the eight-reference limit before reserving a version or dropping an identity', async () => {
    const { api, binding, generate, root } = await fixture()
    const bytes = png('160x90')
    const paths = Array.from({ length: 8 }, (_, i) =>
      join(root, `ref-${i}.png`),
    )
    await Promise.all(paths.map((path) => writeFile(path, bytes)))
    const imported = await api.videoProject.importAssets({
      sessionId: binding.sessionId,
      sourcePaths: paths,
    })
    const refs = imported.project.assets.map((a) => ({
      assetId: a.id,
      role: 'identity' as const,
    }))
    const set = await api.videoCover.generate({
      ...binding,
      title: '八张参考',
      ratios: ['16:9'],
      references: refs,
    })
    await expect(
      api.videoCover.retry({
        ...binding,
        setId: set.id,
        baseVariantId: set.variants[0]!.id,
      }),
    ).rejects.toMatchObject({ code: 'cover_reference_limit' })
    expect(generate).toHaveBeenCalledTimes(1)
    expect((await api.videoCover.get(binding)).sets[0]?.variants).toEqual(
      set.variants,
    )
  }, 10_000)

  it('shares the same tool and UI state, rejects stale project IDs, exports through contained directories, and follows project imagery by default', async () => {
    const { api, folder, binding, generate, root, events } = await fixture({
      title: 'One!',
      ratios: ['16:9'],
    })
    const agent = api.host.agentFor(binding.sessionId)
    expect(api.host.tools.get('video_cover', agent)).toBeDefined()
    const chat = api.host.agentFor(
      api.host.kept.sessionStore.create('chat', { mode: 'chat' }).id,
    )
    expect(api.host.tools.get('video_cover', chat)).toBeUndefined()
    api.host.setPlanMode(binding.sessionId, true)
    const blocked = await api.host.tools.execute({
      name: 'video_cover',
      agent,
      callId: 'plan-cover',
      arguments: { action: 'generate', brief: { title: 'blocked' } },
      signal: new AbortController().signal,
    })
    expect(blocked.isError).toBe(true)
    expect(generate).not.toHaveBeenCalled()
    api.host.setPlanMode(binding.sessionId, false)
    api.host.setPermissionPreset(binding.sessionId, 'danger-full-access')
    await api.chat.submit({
      sessionId: binding.sessionId,
      content: '做一张横版封面。',
    })
    const set = (await api.videoCover.get(binding)).sets[0]!
    expect(events).toContainEqual(expect.objectContaining({
      event: 'video_cover_changed', session_id: binding.sessionId, project_id: binding.projectId,
    }))
    expect(agent.session.events).toContainEqual(expect.objectContaining({
      type: 'tool/result', data: expect.objectContaining({ meta: {
        coverSetId: set.id, projectId: binding.projectId,
        generatedAssetIds: [set.variants[0]?.assetId], failedRatios: [],
      } }),
    }))
    expect(set.variants).toHaveLength(1)
    expect(set.variants[0]).toMatchObject({ ratio: '16:9', status: 'ready' })
    await expect(
      readFile(join(folder, PROJECT_COVER_FILE)),
    ).rejects.toMatchObject({ code: 'ENOENT' })
    const selected = set.variants[0]!
    const sel = { ...binding, setId: set.id, variantId: selected.id }
    await expect(
      api.videoCover.setMain({ ...sel, projectId: 'wrong' }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    await api.videoCover.setMain(sel)
    await api.videoCover.generate({ ...binding, title: 'Two', ratios: ['3:4'] })
    expect(generate.mock.calls[1]?.[0].referenceImages).toHaveLength(1)
    expect(generate.mock.calls[1]?.[0].prompt).toContain('style')
    await symlink(root, join(folder, 'exports'))
    await expect(api.videoCover.export(sel)).rejects.toMatchObject({
      code: 'workspace_path_escape',
    })
    expect(
      coverGenerateSchema.safeParse({
        ...binding,
        title: 'x',
        ratios: ['3:4', '3:4'],
      }).success,
    ).toBe(false)
    expect(
      resolveCoverBrief(
        { title: '独立', references: [] },
        (await api.videoProject.inspect(binding.sessionId)).project,
      ).references,
    ).toEqual([])
  }, 20_000)
  it('keeps in-flight generations bound to the initiating project and makes a lost reservation retryable after reopening', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cover-switch-'))
    roots.add(root)
    const folder = join(root, 'first'),
      other = join(root, 'second')
    await mkdir(folder)
    await mkdir(other)
    let session: VideoProjectSession | null = null
    const projects = new VideoProjectService({
      getSession: () => session,
      createBuildSession: (project_path, title) =>
        (session = { id: 'same', mode: 'build', project_path, title }),
    })
    const { providers, generate } = backends()
    const images = new ImageGenerationService({
      projects,
      backends: providers,
      config: async () => ({
        enabled: true,
        preferredProvider: 'auto',
        defaultQuality: 'standard',
        providers: {
          gpt_subscription: await providers.gpt_subscription.getStatus(),
          gemini_subscription: await providers.gemini_subscription.getStatus(),
        },
      }),
    })
    const service = new ProjectCoverService(projects, images)
    const a = await projects.open({ projectPath: folder, initialize: true }),
      binding = { sessionId: a.sessionId, projectId: a.project.projectId }
    let resolve!: (r: ImageBackendResult) => void
    generate.mockImplementationOnce(
      async () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const job = service.generate({
      ...binding,
      title: '标题',
      ratios: ['16:9'],
    })
    await waitFor(() => !!resolve)
    const set = (await service.get(binding)).sets[0]!
    expect(set.variants[0]?.status).toBe('pending')
    await expect(
      service.retry({ ...binding, setId: set.id, ratios: ['16:9'] }),
    ).rejects.toMatchObject({ code: 'cover_busy' })
    const b = await projects.open({ projectPath: other, initialize: true })
    resolve({ bytes: png('160x90'), source: 'cutroom_oauth' })
    await expect(job).rejects.toMatchObject({ code: 'revision_conflict' })
    expect(
      (
        await service.get({
          sessionId: b.sessionId,
          projectId: b.project.projectId,
        })
      ).sets,
    ).toEqual([])
    expect(await readdir(join(b.projectPath, 'assets'))).toEqual([])
    await projects.open({ projectPath: folder })
    expect((await service.get(binding)).sets[0]?.variants[0]).toMatchObject({
      status: 'failed',
      error: { code: 'cover_interrupted' },
    })
    expect(
      (await service.retry({ ...binding, setId: set.id })).variants[1],
    ).toMatchObject({ status: 'ready', version: 2 })
  }, 15_000)
})
