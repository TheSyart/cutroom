import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmperorError } from '../../errors'
import { VideoProjectService } from '../../editing/project-store'
import type { VideoProjectSession } from '../../editing/types'
import { imageDimensions } from '../../attachments/image-dimensions'
import { VideoAnalysisService } from '../../editing/analysis/service'
import { findExecutable } from '../../editing/analysis/paths'
import { ImageGenerationService } from './service'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  SubscriptionImageProvider,
} from './types'

const roots: string[] = []
const ffmpeg = findExecutable('ffmpeg')
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((p) => rm(p, { force: true, recursive: true })),
  )
})
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'cutroom-generated-test-'))
  roots.push(root)
  const sessions = new Map<string, VideoProjectSession>()
  const projects = new VideoProjectService({
    analysis: new VideoAnalysisService({ stateRoot: root }),
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (project_path, title) => {
      const s = { id: 'project-test', mode: 'build', project_path, title }
      sessions.set(s.id, s)
      return s
    },
  })
  const snapshot = await projects.open({ projectPath: root, initialize: true })
  const bytes = execFileSync(ffmpeg!, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc=size=1280x720,format=rgba,colorchannelmixer=aa=0.7',
    '-frames:v',
    '1',
    '-c:v',
    'png',
    '-f',
    'image2pipe',
    'pipe:1',
  ])
  const backend = (
    provider: 'gpt_subscription' | 'gemini_subscription',
  ) => ({
    provider,
    getStatus: async () => config.providers[provider],
    generate: vi.fn<
      (input: ImageBackendRequest) => Promise<ImageBackendResult>
    >(async () => ({
      bytes,
      revisedPrompt: '供应方调整的提示词',
      source: provider === 'gpt_subscription' ? 'codex_cli' : 'antigravity_cli',
    })),
  })
  const config = {
    enabled: true,
    preferredProvider: 'gemini_subscription' as const,
    defaultQuality: 'high' as const,
    providers: {
      gpt_subscription: {
        ready: true,
        source: 'codex_cli' as const,
        label: 'GPT',
        error: null,
      },
      gemini_subscription: {
        ready: true,
        source: 'antigravity_cli' as const,
        label: 'Gemini',
        error: null,
      },
    },
  }
  const gpt = backend('gpt_subscription'),
    gemini = backend('gemini_subscription'),
    onProjectChanged = vi.fn()
  const service = new ImageGenerationService({
    projects,
    config: async () => config,
    backends: { gpt_subscription: gpt, gemini_subscription: gemini },
    onProjectChanged,
  })
  return {
    root,
    projects,
    service,
    gpt,
    gemini,
    config,
    onProjectChanged,
    bytes,
    sessionId: snapshot.sessionId,
  }
}
describe.skipIf(!ffmpeg)('subscription image generation', () => {
  it('registers one decoded PNG and sidecar under its actual project path, preserves a concurrent edit and redraws separately', async () => {
    const {
      root,
      projects,
      service,
      gpt,
      gemini,
      onProjectChanged,
      bytes,
      sessionId,
    } = await fixture()
    gpt.generate.mockImplementationOnce(async () => {
      await projects.mutate({
        sessionId,
        expectedRevision: 0,
        command: { type: 'updateCanvas', background: '#123456' },
      })
      return { bytes, source: 'codex_cli' }
    })
    const image = await service.generate({
      sessionId,
      prompt: '小鸟 透明图',
      transparentBackground: true,
    })
    expect(gpt.generate).toHaveBeenCalledTimes(1)
    expect(gemini.generate).not.toHaveBeenCalled()
    expect(image.thumbnail).toMatchObject({
      mime: 'image/png',
      width: 640,
      height: 360,
    })
    expect(imageDimensions(image.thumbnail.bytes)).toEqual({
      width: 640,
      height: 360,
    })
    const current = await projects.inspect(sessionId),
      asset = current.project.assets[0]!
    expect(current.project).toMatchObject({
      revision: 2,
      canvas: { background: '#123456' },
      lastMutation: { source: 'agent-edit' },
    })
    expect(asset).toMatchObject({
      id: image.assetId,
      path: image.path,
      width: 1280,
      height: 720,
      kind: 'image',
      generation: {
        prompt: '小鸟 透明图',
        provider: 'gpt_subscription',
        source: 'codex_cli',
      },
    })
    expect(asset.path).toMatch(/^assets\/generated\/.*\.png$/)
    expect(
      JSON.parse(
        await readFile(
          join(root, asset.path.replace(/\.png$/, '.meta.json')),
          'utf8',
        ),
      ),
    ).toMatchObject({
      assetId: asset.id,
      path: asset.path,
      prompt: '小鸟 透明图',
    })
    expect(await readdir(join(root, 'assets'))).toEqual(['generated'])
    expect(await readdir(join(root, '.cutroom/image-gen-staging'))).toEqual([])
    expect(onProjectChanged).toHaveBeenCalledTimes(1)
    const fresh = await service.redraw({
      sessionId,
      assetId: asset.id,
      expectedRevision: 2,
    })
    expect(fresh.assetId).not.toBe(asset.id)
    expect(fresh.metadata.redrawnFromAssetId).toBe(asset.id)
    expect((await projects.inspect(sessionId)).project).toMatchObject({
      assets: [{ id: asset.id }, { id: fresh.assetId }],
      lastMutation: { source: 'user-ui' },
    })
    await expect(
      service.redraw({ sessionId, assetId: asset.id, expectedRevision: 2 }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
  })
  it('registers independent concurrent service imports without dropping assets or re-running generation', async () => {
    const { root, projects, config, gpt, gemini, sessionId } = await fixture()
    const session = {
      id: sessionId,
      mode: 'build',
      title: '并发生图',
      project_path: root,
    }
    const jobs = Array.from({ length: 4 }, (_, i) => {
      const peer = new VideoProjectService({
        getSession: () => session,
        createBuildSession: () => session,
      })
      const images = new ImageGenerationService({
        projects: peer,
        config: async () => config,
        backends: { gpt_subscription: gpt, gemini_subscription: gemini },
      })
      return images.generate({
        sessionId,
        provider: 'gpt_subscription',
        prompt: '并发 ' + i,
      })
    })
    const results = await Promise.all(jobs)
    const project = (await projects.inspect(sessionId)).project
    expect(project.revision).toBe(4)
    expect(new Set(project.assets.map((a) => a.id))).toEqual(
      new Set(results.map((r) => r.assetId)),
    )
    expect(gpt.generate).toHaveBeenCalledTimes(4)
    expect(await readdir(join(root, 'assets/generated'))).toHaveLength(8)
  })
  it('pins a job to the initiating project through authorization and provider completion', async () => {
    const { root, projects, service, gpt, bytes, sessionId } = await fixture()
    await expect(
      service.generate(
        { sessionId, prompt: '已切换', provider: 'gpt_subscription' },
        { expectedProject: { projectId: 'different', projectPath: root } },
      ),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    expect(gpt.generate).not.toHaveBeenCalled()
    const other = await mkdtemp(join(tmpdir(), 'cutroom-rebound-test-'))
    roots.push(other)
    gpt.generate.mockImplementationOnce(async () => {
      await projects.open({ projectPath: other, initialize: true })
      return { bytes, source: 'codex_cli' }
    })
    await expect(
      service.generate({
        sessionId,
        prompt: '等待期间切换',
        provider: 'gpt_subscription',
      }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    expect((await projects.inspect(sessionId)).project.assets).toEqual([])
    expect(await readdir(join(root, 'assets'))).toEqual([])
    expect(await readdir(join(root, '.cutroom/image-gen-staging'))).toEqual([])
  })
  it('authorizes each provider before disclosure, falls back on quota and never retries a denied disclosure', async () => {
    const { root, service, projects, gpt, gemini, bytes, sessionId } =
      await fixture()
    const original = join(root, 'ref.png')
    await writeFile(original, bytes)
    const imported = await projects.importAssets({
      sessionId,
      sourcePaths: [original],
    })
    const ref = { assetId: imported.project.assets[0]!.id }
    const sequence: string[] = []
    const approve = vi.fn(async (provider: SubscriptionImageProvider) => {
      sequence.push('approve ' + provider)
    })
    const actual = projects.imageReference.bind(projects)
    const read = vi.spyOn(projects, 'imageReference')
    read.mockImplementation(async (...args) => {
      sequence.push('read')
      return actual(...args)
    })
    gpt.generate.mockRejectedValueOnce(
      new EmperorError('额度', 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT'),
    )
    const result = await service.generate(
      {
        sessionId,
        prompt: 'ref',
        referenceImages: [ref],
        transparentBackground: true,
      },
      { authorizeProvider: approve },
    )
    expect(result.provider).toBe('gemini_subscription')
    expect(
      gemini.generate.mock.calls[0]?.[0].referenceImages[0]?.bytes,
    ).toEqual(bytes)
    expect(sequence).toEqual([
      'approve gpt_subscription',
      'read',
      'approve gemini_subscription',
      'read',
    ])
    await expect(
      service.generate(
        { sessionId, prompt: 'deny', referenceImages: [ref] },
        {
          authorizeProvider: async () => {
            throw new EmperorError('拒绝', 'approval_rejected')
          },
        },
      ),
    ).rejects.toMatchObject({ code: 'approval_rejected' })
    expect(read).toHaveBeenCalledTimes(2)
    expect(gemini.generate).toHaveBeenCalledTimes(1)
    await expect(
      service.generate({
        sessionId,
        prompt: 'wrong',
        referenceImages: [{ assetId: '/tmp/private.png' }],
      }),
    ).rejects.toMatchObject({ code: 'image_reference_changed' })
  })
  it('corrects a provider ratio with measured alpha or extended edges without changing the original composition', async () => {
    const { service, gpt, bytes, sessionId, root } = await fixture()
    const square = await service.generate({
      sessionId,
      provider: 'gpt_subscription',
      prompt: '正方形贴纸',
      aspectRatio: '1:1',
      transparentBackground: true,
    })
    expect(square.metadata).toMatchObject({
      aspectRatio: '1:1',
      originalSize: { width: 1280, height: 720 },
      outputSize: { width: 1280, height: 1280 },
      canvasAdjustment: 'transparent-padding',
    })
    expect(imageDimensions(square.thumbnail.bytes)).toEqual({
      width: 640,
      height: 640,
    })
    const pixel = (bytes: Buffer, x: number, y: number) => [
      ...execFileSync(
        ffmpeg!,
        [
          '-v',
          'error',
          '-i',
          'pipe:0',
          '-vf',
          `format=rgba,crop=1:1:${x}:${y}`,
          '-frames:v',
          '1',
          '-pix_fmt',
          'rgba',
          '-f',
          'rawvideo',
          'pipe:1',
        ],
        { input: bytes },
      ),
    ]
    const saved = await readFile(join(root, square.path!))
    expect(pixel(saved, 500, 0)[3]).toBe(0)
    expect(pixel(saved, 500, 480)).toEqual(pixel(bytes, 500, 200))
    const solid = execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=red:size=8x4',
      '-frames:v',
      '1',
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ])
    gpt.generate.mockResolvedValue({ bytes: solid, source: 'codex_cli' })
    await expect(
      service.generate({
        sessionId,
        provider: 'gpt_subscription',
        prompt: '透明',
        aspectRatio: '1:1',
        transparentBackground: true,
      }),
    ).rejects.toMatchObject({ code: 'image_transparency_unavailable' })
    const edge = await service.generate({
      sessionId,
      provider: 'gpt_subscription',
      prompt: '实色',
      aspectRatio: '1:1',
    })
    expect(edge.metadata).toMatchObject({
      originalSize: { width: 8, height: 4 },
      outputSize: { width: 8, height: 8 },
      canvasAdjustment: 'edge-padding',
    })
    expect(pixel(edge.thumbnail.bytes, 3, 0)).toEqual(pixel(solid, 3, 0))
  })
  it('samples a registered video by source seconds and rejects a time past its duration before provider use', async () => {
    const { root, service, projects, gpt, sessionId } = await fixture()
    const video = join(root, 'colors.mp4')
    execFileSync(ffmpeg!, [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=red:r=10:s=96x54:d=0.6',
      '-f',
      'lavfi',
      '-i',
      'color=blue:r=10:s=96x54:d=0.6',
      '-filter_complex',
      '[0:v][1:v]concat=n=2:v=1:a=0',
      '-pix_fmt',
      'yuv420p',
      video,
    ])
    const imported = await projects.importAssets({
      sessionId,
      sourcePaths: [video],
    })
    const assetId = imported.project.assets[0]!.id
    await service.generate({
      sessionId,
      prompt: '取蓝帧',
      provider: 'gpt_subscription',
      referenceImages: [{ assetId, time: 0.85 }],
    })
    const frame = gpt.generate.mock.calls[0]![0].referenceImages[0]!
    expect(frame.mediaType).toBe('image/jpeg')
    const [r, , b] = execFileSync(
      ffmpeg!,
      [
        '-v',
        'error',
        '-i',
        'pipe:0',
        '-vf',
        'scale=1:1',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      ],
      { input: frame.bytes },
    )
    expect(b).toBeGreaterThan(200)
    expect(r).toBeLessThan(30)
    await expect(
      service.generate({
        sessionId,
        prompt: '超出时长',
        referenceImages: [{ assetId, time: 9 }],
      }),
    ).rejects.toMatchObject({ code: 'invalid_image_reference' })
    expect(gpt.generate).toHaveBeenCalledTimes(1)
  })
  it('tests a specific subscription without writing a project, validates output and respects cancellation', async () => {
    const { projects, service, config, gpt, gemini, sessionId } =
      await fixture()
    const preview = await service.generate({
      prompt: '连接测试',
      provider: 'gemini_subscription',
    })
    expect(preview.assetId).toBeUndefined()
    expect(preview.thumbnail.width).toBe(640)
    gemini.generate.mockResolvedValueOnce({
      bytes: Buffer.from('invalid'),
      source: 'antigravity_cli',
    })
    await expect(
      service.generate({
        sessionId,
        prompt: 'offline',
        provider: 'gemini_subscription',
      }),
    ).rejects.toMatchObject({ code: 'invalid_generated_image' })
    expect(gpt.generate).not.toHaveBeenCalled()
    const abort = new AbortController()
    gpt.generate.mockImplementationOnce(async () => {
      abort.abort()
      throw new Error('test cancelled')
    })
    await expect(
      service.generate(
        { sessionId, prompt: 'cancel', transparentBackground: true },
        { signal: abort.signal },
      ),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect((await projects.inspect(sessionId)).project.assets).toEqual([])
    config.enabled = false
    await expect(
      service.generate({ sessionId, prompt: 'test' }),
    ).rejects.toMatchObject({ code: 'image_generation_disabled' })
  })
})
