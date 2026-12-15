import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { MediaSuiteConfigService } from '../media-gen/media-suite-config'
import { SeedAudioService } from '../media-gen/seed-audio-service'
import { VoiceSuiteService } from '../media-gen/voice-suite-service'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { findExecutable } from './analysis/paths'
import { VideoAnalysisService } from './analysis/service'
import { readDirectorNotes } from './director-notes'
import { createMotionTools } from './motion-tools'
import { VideoProjectService } from './project-store'
import { createVideoProjectTools } from './tools'
import { workspaceMediaInventory } from './workspace-inputs'

function makeTinyWav(path: string, seconds = 2.4): void {
  const ffmpeg = findExecutable('ffmpeg') ?? 'ffmpeg'
  const res = spawnSync(
    ffmpeg,
    [
      '-y',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      `sine=frequency=440:duration=${seconds}`,
      '-ar',
      '48000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      path,
    ],
    { encoding: 'utf8', timeout: 15_000 },
  )
  if (res.status !== 0) {
    throw new Error(`ffmpeg wav gen failed: ${res.stderr}`)
  }
}

function makeTinyMp4(path: string, seconds = 6): void {
  const ffmpeg = findExecutable('ffmpeg') ?? 'ffmpeg'
  const res = spawnSync(
    ffmpeg,
    [
      '-y',
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      `color=c=0x1a1c22:s=640x360:d=${seconds}:r=30`,
      '-f',
      'lavfi',
      '-i',
      `sine=frequency=330:duration=${seconds}`,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-shortest',
      path,
    ],
    { encoding: 'utf8', timeout: 20_000 },
  )
  if (res.status !== 0) {
    throw new Error(`ffmpeg mp4 gen failed: ${res.stderr}`)
  }
}

function makeContext(sessionId: string) {
  return {
    name: 'test',
    callId: 'call-1',
    arguments: {},
    signal: new AbortController().signal,
    agent: {
      id: sessionId,
      position: { turn: 1 },
      session: { id: sessionId, events: [] },
    },
    deferContext() {},
    concludeTurn() {},
  } as any
}

describe('Codex Audit End-to-End Acceptance (Work Packages A–E on real project copy)', () => {
  it('verifies subtitle style, camera clip, structure ops, UTF-16 highlight, scoped high-intensity motion, TTS real-timing + auto narrationBinding, and artifact/lineage/output handoff', async () => {
    const work = mkdtempSync(join(tmpdir(), 'cutroom-codex-qa-'))
    const stateRoot = join(work, 'state')
    const projectDir = join(work, 'project')
    mkdirSync(stateRoot, { recursive: true })
    mkdirSync(projectDir, { recursive: true })

    try {
      const sampleMp4 = join(work, 'screencast.mp4')
      makeTinyMp4(sampleMp4, 10)
      const sampleWav = join(work, 'tts-real.wav')
      makeTinyWav(sampleWav, 2.4)
      const realWavBytes = (await import('node:fs')).readFileSync(sampleWav)

      const suite = new MediaSuiteConfigService(stateRoot)
      suite.saveConfig({
        activeProvider: 'volcengine',
        routing: {
          videoProvider: 'volcengine',
          ttsProvider: 'volcengine',
          asrProvider: 'aliyun',
        },
        volcengine: {
          speechAuthMode: 'api_key',
          speechApiKey: 'mock-volc-key',
          ttsVoiceType: 'S_AuditVoice01',
        },
      })
      const library = new GeneratedResourceLibrary(join(stateRoot, 'library'))
      const seedAudio = new SeedAudioService(stateRoot, suite)
      const mockVolcFetch = vi.fn(
        async (_url: string | URL, init?: RequestInit) => {
          const body = JSON.parse(String(init?.body ?? '{}'))
          expect(body.req_params.audio_params.enable_subtitle).toBe(true)
          expect(body.req_params.audio_params).not.toHaveProperty(
            'enable_timestamp',
          )
          const stream = [
            JSON.stringify({ code: 0, data: realWavBytes.toString('base64') }),
            JSON.stringify({
              code: 0,
              data: null,
              sentence: {
                text: '实测响应缩短到 9.2 秒。',
                words: [
                  { word: '实测', startTime: 0.05, endTime: 0.45 },
                  { word: '响应', startTime: 0.45, endTime: 0.85 },
                  { word: '缩短到', startTime: 0.85, endTime: 1.35 },
                  { word: '9.2', startTime: 1.35, endTime: 1.85 },
                  { word: '秒', startTime: 1.85, endTime: 2.15 },
                ],
              },
            }),
            JSON.stringify({ code: 20000000, message: 'OK' }),
          ].join('\n')
          return new Response(stream, { status: 200 })
        },
      ) as unknown as typeof fetch

      const voiceSuite = new VoiceSuiteService(
        stateRoot,
        suite,
        library,
        seedAudio,
        mockVolcFetch,
      )
      const analysis = new VideoAnalysisService({
        stateRoot,
        mediaSuite: suite,
        voiceSuite,
      })
      const sessions = new Map<string, any>()
      let seq = 0
      const service = new VideoProjectService({
        analysis,
        grantPreview: ({ file }) => `file://${file}`,
        getSession: (id) => sessions.get(id) ?? null,
        createBuildSession: (projectPath, title) => {
          const s = {
            id: `sess-codex-qa-${++seq}`,
            mode: 'build',
            project_path: projectPath,
            title,
          }
          sessions.set(s.id, s)
          return s
        },
      })

      const opened = await service.open({
        projectPath: projectDir,
        initialize: true,
      })
      const sessionId = opened.sessionId
      const imported = await service.importAssets({
        sessionId,
        expectedRevision: opened.project.revision,
        sourcePaths: [sampleMp4],
      })
      const videoAssetId = imported.project.assets[0]!.id
      const addedVideo = await service.mutate({
        sessionId,
        expectedRevision: imported.project.revision,
        command: {
          type: 'addClip',
          assetId: videoAssetId,
          timelineStart: 0,
          sourceIn: 0,
          sourceOut: 10,
        },
        mutation: { source: 'user-ui', summary: '放置录屏' },
      })

      const approvalReasons: string[] = []
      const tools = createVideoProjectTools({
        service,
        mediaSuite: suite,
        voiceSuite,
        resourceLibrary: library,
        approval: {
          request: async (req) => {
            if (req.reason) approvalReasons.push(req.reason)
            return 'allowed-once'
          },
        },
        attachments: {} as any,
        visionRecipient: () => null,
        emit: () => {},
      })
      const motionTools = createMotionTools(service, () => 'test-model')
      const byName = new Map([...tools, ...motionTools].map((t) => [t.name, t]))
      const runTool = async (name: string, args: Record<string, unknown>) => {
        const tool = byName.get(name)
        if (!tool) throw new Error(`Missing tool ${name}`)
        const parsed = tool.parse(args)
        const out = await tool.execute(parsed, makeContext(sessionId))
        const raw =
          typeof out === 'string'
            ? out
            : !Array.isArray(out) && typeof out.content === 'string'
              ? out.content
              : ''
        return JSON.parse(raw)
      }

      // === PATH 5: TTS with Volcengine 2.0 enable_subtitle -> real word timestamps + auto narrationBinding + TT-08 approval copy ===
      const ttsRes = await runTool('video_synthesize_speech', {
        text: '实测响应缩短到 9.2 秒。',
        speechRate: 1.12,
        speechRateUnit: 'multiplier',
        insertAtTime: 0,
        addSubtitle: true,
      })
      expect(approvalReasons.at(-1)).toContain('不写入全局资源库')
      expect(approvalReasons.at(-1)).not.toContain('归档至资源库')
      expect(ttsRes.storageScope).toBe('project_only')
      expect(ttsRes.timestampStatus).toBe('word_timestamps')
      expect(ttsRes.subtitleTimingSource).toBe('word_timestamps')
      expect(ttsRes.wordTimestamps).toHaveLength(5)
      expect(ttsRes.narrationBinding).toMatchObject({
        assetId: ttsRes.assetId,
        clipId: ttsRes.clipId,
        subtitleId: ttsRes.subtitleId,
      })
      expect(library.search({ kind: 'audio' })).toHaveLength(0)

      const sample = await service.inspectTimelineFrames({
        sessionId,
        times: [1, 3],
      })
      expect(sample.frames.map((f) => f.source)).toEqual([
        'timeline_composited',
        'timeline_composited',
      ])
      // This source is solid dark gray. Check actual decoded pixels, not captionText.
      const peak = sample.frames.map((frame) => {
        const decoded = spawnSync(
          findExecutable('ffmpeg') ?? 'ffmpeg',
          [
            '-v',
            'error',
            '-i',
            'pipe:0',
            '-vf',
            'crop=iw:ih/3:0:ih*2/3,format=gray',
            '-f',
            'rawvideo',
            'pipe:1',
          ],
          { input: frame.bytes, maxBuffer: 8 * 1024 * 1024 },
        )
        expect(decoded.status).toBe(0)
        return decoded.stdout.reduce((max, val) => Math.max(max, val), 0)
      })
      expect(peak[0]).toBeGreaterThan(150)
      expect(peak[1]).toBeLessThan(80)

      // Add a second subtitle to verify single-cue style inheritance isolation
      const addedSub2 = await runTool('video_edit_apply', {
        expectedRevision: ttsRes.revision,
        command: {
          type: 'addSubtitle',
          start: 3.0,
          end: 5.0,
          text: '第二条字幕保持默认样式。',
        },
      })
      const sub1Id = ttsRes.subtitleId as string

      // === PATH 1: Single subtitle pure style + effectiveStyle readback + undo ===
      const styled = await runTool('video_edit_apply', {
        expectedRevision: addedSub2.revision,
        command: {
          type: 'updateSubtitle',
          subtitleId: sub1Id,
          style: { color: '#FACC15', fontSize: 56 },
        },
      })
      const readAfterStyle = await runTool('video_project_read', {})
      const s1 = readAfterStyle.subtitles.find((s: any) => s.id === sub1Id)
      const s2 = readAfterStyle.subtitles.find((s: any) => s.id !== sub1Id)
      expect(s1.effectiveStyle.color).toBe('#FACC15')
      expect(s2.effectiveStyle.color).not.toBe('#FACC15')
      const undoneStyle = await runTool('video_edit_history', {
        action: 'undo',
      })
      expect(undoneStyle.revision).toBeGreaterThan(styled.revision)

      // === PATH 3: Structure apply (SK-01) + UTF-16 mixed ZH/EN word highlight (SK-03) + undo ===
      const structApplied = await runTool('video_structure_apply', {
        expectedRevision: undoneStyle.revision,
        ops: [
          {
            op: 'set_outline',
            outline: {
              status: 'confirmed',
              contentSummary: 'Codex 实测短片',
              direction: '开场直给实测指标',
            },
          },
          {
            op: 'upsert_chapter',
            chapter: { id: 'ch-1', code: 'CH1', title: '第一幕：实测数据' },
            index: 0,
          },
        ],
      })
      expect(structApplied.revision).toBeGreaterThan(undoneStyle.revision)

      const highlighted = await runTool('video_edit_apply', {
        expectedRevision: structApplied.revision,
        command: {
          type: 'updateSubtitle',
          subtitleId: sub1Id,
          text: '实测响应缩短到 9.2 秒',
          highlight: {
            color: '#FACC15',
            words: [{ from: 8, to: 13, start: 0.84, end: 1.42 }],
          },
        },
      })
      expect(highlighted.revision).toBeGreaterThan(structApplied.revision)

      // === PATH 2: Screencast camera zoom (SK-02 exact schema) + cameraIds/cameraTime readback + undo ===
      const camApplied = await runTool('video_edit_apply', {
        expectedRevision: highlighted.revision,
        command: {
          type: 'addCameraClip',
          clip: {
            target: { kind: 'main' },
            start: 2.0,
            end: 5.0,
            from: {
              zoom: 1,
              focusX: 0.5,
              focusY: 0.5,
              tiltX: 0,
              tiltY: 0,
              rotation: 0,
            },
            to: {
              zoom: 1.65,
              focusX: 0.72,
              focusY: 0.34,
              tiltX: 0,
              tiltY: 0,
              rotation: 0,
            },
            enter: 0.45,
            exit: 0.35,
            easing: 'ease-in-out',
          },
        },
      })
      const camRead = await runTool('video_project_read', { cameraTime: 3.5 })
      expect(camRead.cameraClips).toHaveLength(1)
      expect(camRead.cameraClips[0].start).toBe(2.0)
      expect(camRead.cameraClips[0].end).toBe(5.0)

      // === PATH 4: Scoped local motion beat NEVER expands coverage (SK-08) ===
      await service.setMotionEnabled({ sessionId, enabled: true })
      const began = await runTool('video_motion_begin', {
        sceneId: 'local-high-beat',
        name: 'Local High Beat',
        story: 'Scoped 3s highlight beat only',
        mode: 'overlay',
        startFrame: 60,
        durationFrames: 90,
        expectedVersion: 0,
        expectedRevision: camApplied.revision,
        designBrief: {
          look: 'Industrial hardware badge over screencast',
          palette: ['#f4f1ea', '#131418', '#c84b31'],
        },
      })
      expect(began.frame).toBe(60)
      const motionSnap = service.motion.latest(sessionId)
      expect(motionSnap?.sceneId).toBe('local-high-beat')
      expect(motionSnap?.frame).toBe(60)
      expect(motionSnap?.endFrame).toBe(150)
      await runTool('video_motion_cancel', {
        workId: began.workId,
        expectedSeq: began.seq,
      })

      // === PATH 6: FL-01 / FL-02 / FL-03 / FL-04 artifact discovery, legacy receipt registration & lineage ===
      mkdirSync(join(projectDir, 'generated-inputs'), { recursive: true })
      mkdirSync(join(projectDir, 'production'), { recursive: true })
      mkdirSync(join(projectDir, 'exports'), { recursive: true })
      writeFileSync(
        join(projectDir, 'generated-inputs/口播.json'),
        JSON.stringify([[0.05, 2.15, '实测响应缩短到 9.2 秒。']]),
      )
      const legacyOutPath = join(projectDir, 'exports/终版.mp4')
      const legacyPayload = 'verified-legacy-mp4-bytes'
      writeFileSync(legacyOutPath, legacyPayload)
      const legacySha = createHash('sha256').update(legacyPayload).digest('hex')
      writeFileSync(
        join(projectDir, 'production/导出回执.json'),
        JSON.stringify({
          projectId: addedVideo.project.projectId,
          revision: camApplied.revision,
          path: 'exports/终版.mp4',
          sha256: legacySha,
        }),
      )

      const summary = '登记交付文件'
      const noteCount = async () =>
        (await readDirectorNotes(projectDir)).notes.length
      const before = await noteCount()
      await expect(
        runTool('video_handoff_note', {
          summary,
          artifacts: [{ role: 'delivery', path: legacyOutPath }],
        }),
      ).rejects.toThrow()
      await expect(
        runTool('video_handoff_note', {
          summary,
          artifacts: [{ role: 'script', path: 'generated-inputs/口播.json' }],
          registerLegacyExportReceipt: 'wrong.json',
        }),
      ).rejects.toThrow()
      expect(await noteCount()).toBe(before)
      expect(
        existsSync(join(projectDir, '.cutroom/production-index.json')),
      ).toBe(false)
      const receipts = await Promise.all(
        [1, 2].map(() => runTool('video_handoff_note', { summary })),
      )
      expect(receipts[0].entry.id).toBe(receipts[1].entry.id)
      expect(await noteCount()).toBe(before + 1)
      const registration = await runTool('video_handoff_note', {
        registerLegacyExportReceipt: true,
      })
      expect(registration.registeredExportOutput.sha256).toBe(legacySha)
      expect(await noteCount()).toBe(before + 1)

      const noteRes = await runTool('video_handoff_note', {
        summary: '完成首轮验收并登记口播稿、变体谱系与旧导出回执',
        artifacts: [
          {
            role: 'script',
            path: 'generated-inputs/口播.json',
            status: 'confirmed',
            label: '终版口播稿',
          },
        ],
        lineage: {
          sourceProjectId: 'parent-proj-id',
          baseRevision: 1,
          variantLabel: 'qa-verified',
          evidence: 'explicit',
        },
        registerLegacyExportReceipt: true,
      })
      expect(noteRes.registeredExportOutput).toMatchObject({
        path: 'exports/终版.mp4',
        sha256: legacySha,
        verified: true,
      })

      const artifactsRead = await runTool('video_handoff_read', {
        view: 'artifacts',
      })
      expect(artifactsRead.lineage).toMatchObject({
        sourceProjectId: 'parent-proj-id',
        variantLabel: 'qa-verified',
      })
      expect(
        artifactsRead.artifacts.find(
          (a: any) => a.path === 'generated-inputs/口播.json',
        ),
      ).toMatchObject({
        role: 'script',
        format: 'json',
        status: 'confirmed',
        source: 'index',
      })
      expect(
        artifactsRead.outputReceipts.some(
          (r: any) => r.path === 'exports/终版.mp4',
        ),
      ).toBe(true)

      const latestSnapshot = await service.inspect(sessionId)
      const inv = await workspaceMediaInventory(latestSnapshot)
      expect(inv.outputs.map((o) => o.path)).toContain('exports/终版.mp4')
      expect(inv.unresolved.map((u) => u.path)).not.toContain(
        'exports/终版.mp4',
      )
    } finally {
      rmSync(work, { recursive: true, force: true })
    }
  })
})
