import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { ExternalMcpSession } from '../bridge/external-mcp-session'
import {
  inspectExternalCliMcp,
  setExternalCliMcpRegistration,
} from '../bridge/external-cli-integrations'
import { MediaSuiteConfigService } from '../media-gen/media-suite-config'
import { SeedAudioService } from '../media-gen/seed-audio-service'
import { VoiceSuiteService } from '../media-gen/voice-suite-service'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { FUN_ASR_KEY_CONTEXT } from './analysis/config'
import { isImportableMediaSource } from './linked-media'
import { NarrativeReviewGate } from './narrative-review'
import type { SecretSealer } from '../security/secret-sealer'

function makeTestWav(seconds: number, sampleRate = 24000): Buffer {
  const numSamples = Math.round(seconds * sampleRate)
  const dataBytes = numSamples * 2
  const buf = Buffer.alloc(44 + dataBytes)
  buf.write('RIFF', 0, 'ascii')
  buf.writeUInt32LE(36 + dataBytes, 4)
  buf.write('WAVE', 8, 'ascii')
  buf.write('fmt ', 12, 'ascii')
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20) // PCM
  buf.writeUInt16LE(1, 22) // mono
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36, 'ascii')
  buf.writeUInt32LE(dataBytes, 40)
  return buf
}

describe('Batch 1: Audio (A1-A4, A9) & External MCP (M1-M5)', () => {
  it('A1 + A9: encodes .mp3 as audio/mp3, validates 2-30s ref WAV, sends speech_rate & include, and parses official subtitle array', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-b1-a1-'))
    try {
      const suite = new MediaSuiteConfigService(dir)
      suite.saveConfig({
        activeProvider: 'volcengine',
        volcengine: { arkApiKey: 'ark-test-key' },
        seedAudio15: { enabled: true, useVolcArkKey: true },
      })

      const mp3Path = join(dir, 'ref.mp3')
      writeFileSync(mp3Path, Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00]))
      const shortWavPath = join(dir, 'too-short.wav')
      writeFileSync(shortWavPath, makeTestWav(0.8))
      const validWavPath = join(dir, 'valid.wav')
      writeFileSync(validWavPath, makeTestWav(5))

      const outWav = makeTestWav(3)
      const fetchMock = vi.fn(async (url: string | URL) => {
        const s = String(url)
        if (s.includes('/contents/generations')) {
          return new Response(
            JSON.stringify({
              id: 'gen-1',
              model: 'doubao-seed-audio-1-5-261128',
              content: {
                audios: [
                  {
                    url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/out.wav',
                  },
                ],
                subtitles: [
                  {
                    format: 'srt',
                    url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/out.srt',
                  },
                  {
                    format: 'jsonl',
                    url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/out.jsonl',
                  },
                ],
              },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        if (s.endsWith('.wav')) {
          return new Response(new Uint8Array(outWav), { status: 200 })
        }
        if (s.endsWith('.srt')) {
          return new Response('1\n00:00:00,000 --> 00:00:02,000\n你好世界\n', {
            status: 200,
          })
        }
        if (s.endsWith('.jsonl')) {
          return new Response('{"word":"你好","start":0,"end":0.8}\n', {
            status: 200,
          })
        }
        return new Response('not found', { status: 404 })
      })

      const svc = new SeedAudioService(
        dir,
        suite,
        fetchMock as unknown as typeof fetch,
      )

      // 1) Short ref WAV (< 2s) is rejected
      expect(() =>
        svc.buildPayload(
          {
            mode: 'reference_to_audio',
            prompt: '测试',
            referenceAudios: [{ pathOrUri: shortWavPath }],
          },
          'doubao-seed-audio-1-5-261128',
        ),
      ).toThrow(/2–30/)

      // 2) MP3 uses data:audio/mp3;base64,... and native audio_config + include
      const payload = svc.buildPayload(
        {
          mode: 'reference_to_audio',
          prompt: '测试 @音频1',
          referenceAudios: [{ pathOrUri: mp3Path }],
          sampleRate: 24000,
          speechRate: 15,
          loudnessRate: 5,
          pitchRate: -5,
          includeSubtitles: true,
        },
        'doubao-seed-audio-1-5-261128',
      ) as Record<string, unknown>

      const content = payload.content as Array<Record<string, unknown>>
      const audioItem = content[1] as { audio_url: { url: string } }
      expect(audioItem.audio_url.url.startsWith('data:audio/mp3;base64,')).toBe(
        true,
      )
      expect(payload.audio_config).toEqual({
        sample_rate: 24000,
        speech_rate: 15,
        loudness_rate: 5,
        pitch_rate: -5,
      })
      expect(payload.include).toEqual(['subtitles.srt', 'subtitles.jsonl'])

      // 3) Generate parses official {format, url}[] subtitle array
      const outcome = await svc.generate({
        mode: 'reference_to_audio',
        prompt: '测试 @音频1',
        referenceAudios: [{ pathOrUri: validWavPath }],
        speechRate: 10,
        includeSubtitles: true,
      })
      expect(outcome.ok).toBe(true)
      expect(outcome.subtitlesSrt).toContain('你好世界')
      expect(outcome.subtitlesJsonl).toContain('"word":"你好"')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('A3: migrates sealedFunAsrKey from video-analysis.json both when media_suite_config.json is missing and when aliyun.apiKey is empty', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-b1-a3-'))
    try {
      const fakeSealer: SecretSealer = {
        available: true,
        seal: (plain, ctx) =>
          `el1:${Buffer.from(`${ctx}|${plain}`).toString('base64')}`,
        open: (sealed, ctx) => {
          const decoded = Buffer.from(
            sealed.replace(/^el1:/, ''),
            'base64',
          ).toString('utf8')
          const prefix = `${ctx}|`
          if (!decoded.startsWith(prefix)) throw new Error('bad ctx')
          return decoded.slice(prefix.length)
        },
      }
      writeFileSync(
        join(dir, 'video-analysis.json'),
        JSON.stringify({
          sealedFunAsrKey: fakeSealer.seal(
            'sk-aliyun-migrated-key',
            FUN_ASR_KEY_CONTEXT,
          ),
        }),
      )
      writeFileSync(
        join(dir, 'audio_gen_config.json'),
        JSON.stringify({
          volcengine: { arkApiKey: 'ark-only-key' },
        }),
      )

      const suite = new MediaSuiteConfigService(dir, fakeSealer)
      // Case 1: media_suite_config.json absent -> migrates Aliyun key from video-analysis.json
      const migrated = suite.loadRaw()
      expect(migrated.aliyun.apiKey).toBe('sk-aliyun-migrated-key')
      expect(migrated.activeProvider).toBe('aliyun')

      // Case 2: media_suite_config.json exists with activeProvider='volcengine' & empty aliyun.apiKey
      suite.saveConfig({
        activeProvider: 'volcengine',
        aliyun: { apiKey: '' },
        volcengine: { arkApiKey: 'ark-only-key' },
      })
      const preserved = suite.loadRaw()
      expect(preserved.activeProvider).toBe('volcengine')
      expect(preserved.aliyun.apiKey).toBe('sk-aliyun-migrated-key')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('A4: Volcengine Seed Audio fallback reports true provider, null effectiveVoice, and warns when requested preset voice is ignored', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-b1-a4-'))
    try {
      const suite = new MediaSuiteConfigService(dir)
      suite.saveConfig({
        activeProvider: 'volcengine',
        volcengine: { arkApiKey: 'ark-key-only' },
        seedAudio15: { enabled: true, useVolcArkKey: true },
      })
      const library = new GeneratedResourceLibrary(dir)
      const wavPath = join(dir, 'seed-out.wav')
      writeFileSync(wavPath, makeTestWav(3))
      const fakeSeedAudio = {
        isReady: () => true,
        generate: vi.fn(async () => ({
          ok: true,
          mode: 'text_to_audio' as const,
          provider: 'volcengine_seed_audio' as const,
          model: 'doubao-seed-audio-1-5-261128',
          tracks: [{ savedPath: wavPath, bytes: 1000, duration: 3 }],
          costEstimate: {
            mode: 'text_to_audio' as const,
            unitPriceCnyPerMin: 1,
            durationSeconds: 3,
            stemCount: 1,
            estimatedCny: 0.05,
            highCost: false,
            summary: 'test',
          },
          message: 'ok',
        })),
      }
      const voiceSuite = new VoiceSuiteService(
        dir,
        suite,
        library,
        fakeSeedAudio as unknown as SeedAudioService,
      )
      const res = await voiceSuite.synthesize({
        text: '测试一段旁白',
        voice: 'Ryan',
        styleHint: '轻松干练',
      })
      expect(res.provider).toBe('volcengine_seed_audio')
      expect(res.effectiveVoice).toBeNull()
      expect(res.voiceName).toBeUndefined()
      expect(res.warnings?.[0]).toContain('Ryan')
      expect(fakeSeedAudio.generate).toHaveBeenCalledWith(
        expect.objectContaining({
          prompt: expect.stringContaining('轻松干练'),
        }),
        undefined,
      )
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('M1 + M2: registers AGY MCP cleanly on 0-byte config file and accepts video/audio/image in isImportableMediaSource', () => {
    const home = mkdtempSync(join(tmpdir(), 'cutroom-b1-m1-'))
    try {
      mkdirSync(join(home, '.gemini', 'config'), { recursive: true })
      const cfgPath = join(home, '.gemini', 'config', 'mcp_config.json')
      writeFileSync(cfgPath, '') // 0-byte file as observed on user machine
      const before = inspectExternalCliMcp(
        'antigravity_cli',
        '/bin/cutroom-mcp',
        home,
      )
      expect(before.connected).toBe(false)

      const after = setExternalCliMcpRegistration(
        'antigravity_cli',
        true,
        '/bin/cutroom-mcp',
        home,
      )
      expect(after.connected).toBe(true)
      expect(after.outdated).toBe(false)
      const parsed = JSON.parse(readFileSync(cfgPath, 'utf8'))
      expect(parsed.mcpServers.cutroom).toEqual({
        command: '/bin/cutroom-mcp',
        args: [],
        timeoutSeconds: 900,
      })

      expect(isImportableMediaSource('/tmp/demo.mp4')).toBe(true)
      expect(isImportableMediaSource('/tmp/voice.wav')).toBe(true)
      expect(isImportableMediaSource('/tmp/voice.mp3')).toBe(true)
      expect(isImportableMediaSource('/tmp/badge.png')).toBe(true)
      expect(isImportableMediaSource('/tmp/logo.webp')).toBe(true)
      expect(isImportableMediaSource('/tmp/notes.txt')).toBe(false)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  it('M3 + M4: ExternalMcpSession exposes resource library + video_inspect_frames and returns MCP image blocks', async () => {
    const imgBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ])
    const binding = {
      sessionId: 'sess-1',
      projectId: 'proj-1',
      path: '/tmp/proj-1',
      identity: 'id-1',
      name: 'Demo',
    }
    const delegate = {
      listVideoToolCatalog: (allowed: ReadonlySet<string>) =>
        [...allowed].map((name) => ({
          name,
          description: name,
          parameters: { type: 'object', properties: {} },
        })),
      listToolSchemas: (_sid: string, allowed: ReadonlySet<string>) =>
        [...allowed].map((name) => ({
          name,
          description: name,
          parameters: { type: 'object', properties: {} },
        })),
      executeTool: vi.fn(async () => ({
        content: [
          {
            type: 'image' as const,
            attachment: {
              attachmentId: 'att-1',
              mediaType: 'image/png',
              bytes: imgBytes.length,
            },
          },
          { type: 'text' as const, text: '{"target":"timeline"}' },
        ],
        isError: false,
      })),
      readImageAttachment: (id: string) =>
        id === 'att-1' ? { bytes: imgBytes, mime: 'image/png' } : null,
      readResource: async () => '',
      getPrompt: async () => ({ messages: [] }),
    }
    const projects = {
      list: async () => [{ ...binding, key: 'k-1' }],
      open: async () => binding,
      create: async () => binding,
      inspect: async () => binding,
    }
    const session = new ExternalMcpSession(
      delegate as never,
      projects as never,
      'cred-1',
      () => ({ name: 'antigravity', version: '2.0' }),
    )
    const listed = session.listTools().tools.map((t) => t.name)
    expect(listed).toContain('video_inspect_frames')
    expect(listed).toContain('video_resource_search')
    expect(listed).toContain('video_resource_collect')
    expect(listed).toContain('video_resource_read')
    expect(listed).toContain('video_resource_use')

    await session.bindDefault('sess-1')
    expect(
      await session.call(
        'video_inspect_frames',
        {},
        new AbortController().signal,
      ),
    ).toMatchObject({ _meta: { code: 'project_required' } })
    await session.call(
      'cutroom_project',
      { action: 'open', key: 'k-1' },
      new AbortController().signal,
    )
    const res = await session.call(
      'video_inspect_frames',
      { target: 'timeline', times: [1.5] },
      new AbortController().signal,
    )
    expect('isError' in res ? res.isError : false).toBe(false)
    expect(res.content).toEqual([
      {
        type: 'image',
        data: imgBytes.toString('base64'),
        mimeType: 'image/png',
      },
      { type: 'text', text: '{"target":"timeline"}' },
    ])
  })

  it('M5: NarrativeReviewGate supports bounded external timeout, pendingStatus, and cancelPending without hanging', async () => {
    const gate = new NarrativeReviewGate()
    const fakeReview = {
      proposalId: 'prop-1',
      readMore: '',
      captionWarnings: [],
      sourceCaptions: [],
      candidateCaptions: [],
      reasons: ['整段移除：开场片段'],
      source: [],
      candidate: [],
      removed: [],
      protectedSections: [],
      repair: [],
    }
    gate.preview('s1', fakeReview)
    const neverResolve = () => new Promise<void>(() => {})

    await expect(
      gate.confirm('s1', fakeReview, 'prop-1', neverResolve, { timeoutMs: 25 }),
    ).rejects.toMatchObject({ code: 'narrative_confirmation_pending' })

    const status = gate.pendingStatus('s1')
    expect(status.status).toBe('pending_confirmation')
    expect(status.proposalId).toBe('prop-1')
    expect(status.expiresAt).toBeTruthy()

    const cancelled = gate.cancelPending('s1')
    expect(cancelled).toEqual({ cancelled: true, proposalId: 'prop-1' })
    expect(gate.pendingStatus('s1').status).toBe('none')
  })
})
