import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { findExecutable } from '../editing/analysis/paths'
import { VideoProjectService } from '../editing/project-store'
import { createVideoProjectTools } from '../editing/tools'
import type { ToolRunContext } from '../harness/tools/definition'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { ResourceCandidates } from '../media/resource-candidates'
import { ImageGenerationService } from '../media/image-gen/service'
import {
  AliyunImageBackend,
  VolcengineImageBackend,
} from '../media/image-gen/cloud-image-backends'
import { AudioGenService } from './audio-gen-service'
import { MediaSuiteConfigService } from './media-suite-config'
import { SeedAudioService } from './seed-audio-service'
import { VideoGenService } from './video-gen-service'
import { VoiceSuiteService } from './voice-suite-service'

const ffmpeg = findExecutable('ffmpeg')
const dirs: string[] = []
function makeDir(prefix: string) {
  const d = mkdtempSync(join(tmpdir(), prefix))
  dirs.push(d)
  return d
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe.skipIf(!ffmpeg)(
  'Real-project E2E: Media Suite, Seed Audio 1.5, Character Voices & Image Cascading',
  () => {
    it('extracts character voice from real project video, synthesizes with strict vendor isolation, runs Seed Audio 1.5 stems, and cascades image gen with model provenance', async () => {
      const stateRoot = makeDir('cutroom-e2e-state-')
      const projectRoot = makeDir('cutroom-e2e-proj-')

      // 1. Create real local MP4 clip with audio stream via ffmpeg
      const clipPath = join(projectRoot, 'interview.mp4')
      execFileSync(ffmpeg!, [
        '-y',
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=0x1e1e24:s=320x180:d=3',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:duration=3',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        clipPath,
      ])
      const sampleWav = execFileSync(ffmpeg!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=520:duration=1.5',
        '-ac',
        '1',
        '-ar',
        '24000',
        '-f',
        'wav',
        'pipe:1',
      ])
      const samplePng = execFileSync(ffmpeg!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=0x2a2a36:s=160x90:d=0.1',
        '-frames:v',
        '1',
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        'pipe:1',
      ])

      // 2. Wire real project + Global Resource Library v3 + Unified Media Suite
      const library = new GeneratedResourceLibrary(join(stateRoot, 'library'))
      const candidates = new ResourceCandidates(stateRoot, library)
      const suite = new MediaSuiteConfigService(stateRoot)
      suite.saveConfig({
        activeProvider: 'volcengine',
        aliyun: { apiKey: 'sk-ali-e2e', imageModel: 'qwen-image-3.0-pro' },
        volcengine: {
          arkApiKey: 'ark-volc-e2e',
          speechAuthMode: 'api_key',
          speechApiKey: 'speech-volc-e2e',
          imageModel: 'doubao-seedream-5-5',
        },
        seedAudio15: { enabled: true, useVolcArkKey: true },
      })

      const calledEndpoints: string[] = []
      const mockFetch = vi.fn(async (input: string | URL) => {
        const url = String(input)
        calledEndpoints.push(url)
        // Volcengine Doubao Voice Clone 2.0 + unidirectional TTS
        if (url.includes('/api/v3/tts/voice_clone')) {
          return new Response(
            JSON.stringify({
              speaker_id: 'S_e2e_clone_01',
              status: 2,
            }),
            { status: 200 },
          )
        }
        if (url.includes('/api/v3/tts/unidirectional')) {
          return new Response(
            JSON.stringify({
              code: 0,
              data: sampleWav.toString('base64'),
            }) + '\n',
            { status: 200 },
          )
        }
        // Volcengine Ark Seedream 5.5 image generation
        if (url.includes('/api/v3/images/generations')) {
          return new Response(
            JSON.stringify({
              model: 'doubao-seedream-5-5',
              data: [{ b64_json: samplePng.toString('base64') }],
            }),
            { status: 200 },
          )
        }
        // Seed Audio 1.5 separate_audio
        if (url.includes('/contents/generations')) {
          return new Response(
            JSON.stringify({
              id: 'seed-e2e-1',
              model: 'doubao-seed-audio-1-5-261128',
              content: {
                audios: [
                  {
                    label: 'vocals',
                    url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/e2e-vocals.wav',
                  },
                  {
                    label: 'bgm',
                    url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/e2e-bgm.wav',
                  },
                ],
              },
            }),
            { status: 200, headers: { 'x-request-id': 'req-e2e-1' } },
          )
        }
        if (url.includes('.volces.com/e2e-')) {
          return new Response(new Uint8Array(sampleWav), { status: 200 })
        }
        throw new Error('Unexpected fetch URL: ' + url)
      }) as unknown as typeof fetch

      const seedAudio = new SeedAudioService(stateRoot, suite, mockFetch)
      const voiceSuite = new VoiceSuiteService(
        stateRoot,
        suite,
        library,
        seedAudio,
        mockFetch,
      )
      const videoGen = new VideoGenService(stateRoot, null, mockFetch, suite)
      const audioGen = new AudioGenService(stateRoot, null, mockFetch)

      const sessions = new Map<
        string,
        { id: string; mode: string; project_path: string; title?: string }
      >()
      const projects = new VideoProjectService({
        stateRoot,
        resourceLibrary: library,
        getSession: (id) => sessions.get(id) ?? null,
        createBuildSession: (project_path, title) => {
          const s = { id: 'e2e-session', mode: 'build', project_path, title }
          sessions.set(s.id, s)
          return s
        },
      })
      const opened = await projects.open({
        projectPath: projectRoot,
        initialize: true,
      })
      const imported = await projects.importAssets({
        sessionId: opened.sessionId,
        sourcePaths: [clipPath],
      })
      const videoAssetId = imported.project.assets[0]!.id

      // Configure ImageGenerationService: Codex fails -> cascades to active cloud MiniMax Image!
      const failingCodex = {
        provider: 'gpt_subscription' as const,
        getStatus: async () => ({
          ready: true,
          source: 'codex_cli' as const,
          label: 'Codex',
          model: 'gpt-image-1',
          error: null,
        }),
        generate: async () => {
          throw new Error('codex quota exceeded')
        },
      }
      const aliImg = new AliyunImageBackend(suite, mockFetch)
      const volcImg = new VolcengineImageBackend(suite, mockFetch)
      const imageService = new ImageGenerationService({
        projects,
        config: async () => ({
          enabled: true,
          preferredProvider: 'auto',
          defaultQuality: 'standard',
          providers: {
            gpt_subscription: await failingCodex.getStatus(),
            aliyun_image: await aliImg.getStatus(),
            volcengine_image: await volcImg.getStatus(),
          },
        }),
        backends: {
          gpt_subscription: failingCodex,
          aliyun_image: aliImg,
          volcengine_image: volcImg,
        },
        activeCloudImageProvider: () => 'volcengine_image',
      })

      const approvals: string[] = []
      const tools = createVideoProjectTools({
        service: projects,
        resourceLibrary: library,
        resourceCandidates: candidates,
        videoGenerator: videoGen,
        soundGenerator: audioGen,
        mediaSuite: suite,
        seedAudio,
        voiceSuite,
        imageGenerator: {
          service: imageService,
          currentProvider: () => 'gpt_subscription',
        },
        approval: {
          request: async (req) => {
            approvals.push(`${req.toolName}: ${req.reason}`)
            return 'allowed-once'
          },
        },
        emit: () => {},
        visionRecipient: () => null,
        attachments: {
          save: () => ({
            id: 'att-1',
            name: 'thumb.png',
            kind: 'image',
            mime: 'image/png',
            size: 100,
            has_text: false,
            has_image: true,
            rel_path: 'thumb.png',
            created_at: new Date().toISOString(),
          }),
        } as never,
      })
      const byName = new Map(tools.map((t) => [t.name, t]))
      const ctx = (name: string): ToolRunContext =>
        ({
          name,
          callId: `call-${name}-${Date.now()}`,
          arguments: {},
          signal: new AbortController().signal,
          deferContext: () => {},
          concludeTurn: () => {},
          agent: { id: 'e2e-session', session: { id: 'e2e-session' } },
        }) as never

      // A. Extract Character Voice from real project MP4 via video_resource_collect(asVoice)
      const voiceRaw = await byName.get('video_resource_collect')!.execute(
        {
          assetId: videoAssetId,
          name: '采访主讲 · 陈默',
          purpose: '主讲人可复用角色音色',
          asVoice: { start: 0, end: 2.5, language: 'zh', styleTags: ['沉稳'] },
        },
        ctx('video_resource_collect'),
      )
      const voiceCard = JSON.parse(String(voiceRaw)) as {
        resourceId: string
        kind: string
        provider: string
        model: string
      }
      expect(voiceCard.kind).toBe('voice')
      expect(voiceCard.provider).toBe('project_extract')

      // B. Search voices via video_resource_search(kind="voice")
      const foundVoices = JSON.parse(
        String(
          await byName
            .get('video_resource_search')!
            .execute({ kind: 'voice' }, ctx('video_resource_search')),
        ),
      ) as { total: number; resources: Array<{ resourceId: string }> }
      expect(foundVoices.total).toBe(1)
      expect(foundVoices.resources[0]?.resourceId).toBe(voiceCard.resourceId)

      // C. Synthesize speech with Character Voice -> uses Volcengine seed-icl-2.0, zero Aliyun calls, stays project-only (never pollutes Global Resource Library)
      const speechRes = JSON.parse(
        String(
          await byName.get('video_synthesize_speech')!.execute(
            {
              text: '这一段严格由当前主力火山复刻 2.0 合成。',
              voiceResourceId: voiceCard.resourceId,
              performance: 'standard',
            },
            ctx('video_synthesize_speech'),
          ),
        ),
      ) as {
        provider: string
        model: string
        assetId: string
        resourceId?: string
      }
      expect(speechRes.provider).toBe('volcengine_doubao_tts')
      expect(speechRes.model).toBe('seed-icl-2.0')
      expect(speechRes.assetId).toBeTruthy()
      expect(speechRes.resourceId).toBeUndefined()
      expect(
        library.search({ kind: 'audio', availability: 'all' }),
      ).toHaveLength(0)
      expect(calledEndpoints.some((u) => u.includes('dashscope'))).toBe(false)

      // D. Run Seed Audio 1.5 separate_audio -> triggers high-cost CNY approval & archives both stems
      const stemRes = JSON.parse(
        String(
          await byName.get('video_generate_sound')!.execute(
            {
              mode: 'separate_audio',
              displayName: '采访分轨',
              prompt: '分离主讲人声与背景音乐',
              separateAudio: {
                assetId: videoAssetId,
                start: 0,
                end: 2.5,
                stemCount: 2,
              },
            },
            ctx('video_generate_sound'),
          ),
        ),
      ) as { assetIds: string[]; model: string; mode: string }
      expect(stemRes.mode).toBe('separate_audio')
      expect(stemRes.assetIds).toHaveLength(2)
      expect(stemRes.model).toBe('doubao-seed-audio-1-5-261128')
      expect(
        approvals.some((a) => a.includes('高价能力确认') && a.includes('¥')),
      ).toBe(true)

      // E. Generate Image -> Codex errors -> cascades to active cloud Seedream 5.5 & persists provider+model
      const imgOut = (await byName.get('video_generate_image')!.execute(
        {
          prompt: '暗夜工作台封面',
          name: '工作台封面',
        },
        ctx('video_generate_image'),
      )) as { content: Array<{ type: string; text?: string }> }
      const imgJson = JSON.parse(imgOut.content[0]!.text!) as {
        resourceId: string
      }
      const storedImg = library.get(imgJson.resourceId)
      expect(storedImg.sources[0]?.provider).toBe('volcengine_image')
      expect(storedImg.sources[0]?.model).toBe('doubao-seedream-5-5')

      // Keep stateRoot writeable check clean
      writeFileSync(join(projectRoot, 'verified.txt'), 'ok')
    })
  },
)
