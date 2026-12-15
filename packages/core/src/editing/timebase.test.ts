import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { captionFrame } from './caption-layout'
import { renderVideoProject } from './export'
import { ExportJobService } from './export-jobs'
import { resolveReviewRange } from './export-range'
import {
  motionFrameAt,
  motionSceneSchema,
  sliceMotionScene,
  type MotionScene,
} from './motion'
import { mixSampleAt, outputFrameRange, SUPPORTED_EXPORT_FPS } from './timebase'
import type { VideoProjectResult } from './types'

const scene: MotionScene = {
  id: 's',
  version: 1,
  mode: 'overlay',
  name: '平面',
  story: '横移',
  startFrame: 0,
  sourceInFrame: 0,
  durationFrames: 30,
  objects: [
    {
      id: 'a',
      name: 'a',
      html: '<i></i>',
      draw: 'root.style.left=t*50+"px"',
      bounds: { x: 0, y: 0, width: 32, height: 32 },
      markers: [],
    },
  ],
}

it('preserves the authoring clock and maps absolute boundaries without cumulative rounding', () => {
  expect(SUPPORTED_EXPORT_FPS).toEqual([24, 25, 30, 48, 50, 60])
  expect(outputFrameRange(0, 52, 48).endFrame).toBe(2496)
  expect(outputFrameRange(0, 180, 30).endFrame).toBe(5400)
  const range = resolveReviewRange({ start: 28, end: 31 }, 52, 48)
  expect(range.endFrame - range.startFrame).toBe(144)
  expect(
    resolveReviewRange({ start: 0.01, end: 1, handles: 2 }, 1, 60),
  ).toEqual({ startFrame: 0, endFrame: 60, fps: 60 })
  expect(() =>
    resolveReviewRange({ start: 1, end: 1.2, handles: 1 }, 1, 60),
  ).toThrow()
  expect(() => resolveReviewRange({ start: 0, end: 0 }, 1, 60)).toThrow()
  for (const fps of SUPPORTED_EXPORT_FPS) {
    expect(captionFrame(29.61, fps)).toBe(Math.ceil(29.61 * fps))
    expect(mixSampleAt(29.61)).toBe(1421280)
    const a = outputFrameRange(0, 1 / 3, fps)
    const b = outputFrameRange(1 / 3, 52, fps)
    expect(a.endFrame).toBe(b.startFrame)
    expect(b.endFrame - a.startFrame).toBe(52 * fps)
  }
  const old = motionSceneSchema.parse(JSON.parse(JSON.stringify(scene)))
  expect(old).toEqual(scene)
  expect(motionFrameAt(old, 1 / 48)).toBe(0)
  expect(motionFrameAt(old, 1 / 60)).toBe(0)
  const live = motionSceneSchema.parse({
    ...old,
    sampling: 'project',
    playback: { phase: 0.125, rate: 1.5 },
  })
  expect(motionFrameAt(live, 1 / 48)).toBe(1.0625)
  expect(motionFrameAt(live, 1 / 60)).toBe(0.875)
  const cut = sliceMotionScene(live, 7, 15)
  for (const fps of [48, 60]) {
    for (let f = 0; f < fps; f++) {
      const t = f / fps
      if (t < 7 / 30 || t >= 0.5) expect(motionFrameAt(cut, t)).toBeNull()
      else
        expect(motionFrameAt(cut, t)).toBeCloseTo(motionFrameAt(live, t)!, 10)
    }
  }
})

const ff = (...args: string[]) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], {
    maxBuffer: 8 * 1024 * 1024,
  })
const installed = ['ffmpeg', 'ffprobe'].every(
  (tool) => spawnSync(tool, ['-version']).status === 0,
)

it.skipIf(!installed)(
  'decodes a 24 fps recording across a subframe cut with continuous 48/60 fps motion and mixed range audio',
  async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-timebase-')),
    )
    try {
      ff(
        '-f',
        'lavfi',
        '-i',
        "nullsrc=s=96x96:r=24:d=1,geq=lum='20+8*N':cb=128:cr=128",
        '-f',
        'lavfi',
        '-i',
        "aevalsrc='if(gte(t,0.5),0.2*sin(2*PI*440*t),0)':s=48000:d=1",
        '-c:v',
        'libx264',
        '-qp',
        '0',
        '-c:a',
        'pcm_s16le',
        join(root, 'input.mov'),
      )
      const transparent = ff(
        '-f',
        'lavfi',
        '-i',
        'color=c=black@0:s=96x96,format=rgba',
        '-frames:v',
        '1',
        '-c:v',
        'png',
        '-f',
        'image2pipe',
        '-',
      )
      const clip = {
        assetId: 'src',
        trackId: 'main',
        speed: 1,
        muted: false,
        volume: 1,
        transform: { x: 0, y: 0, scale: 1 },
      }
      const snapshot: VideoProjectResult = {
        sessionId: 's',
        projectPath: root,
        canRedo: false,
        canUndo: false,
        project: {
          schemaVersion: 2,
          projectId: 'demo',
          name: 'demo',
          revision: 1,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
          clips: [
            {
              ...clip,
              id: 'a',
              sourceIn: 0,
              sourceOut: 0.21,
              timelineStart: 0,
            },
            {
              ...clip,
              id: 'b',
              sourceIn: 0.21,
              sourceOut: 1,
              timelineStart: 0.21,
            },
          ],
          tracks: [{ id: 'main', name: '主轨', kind: 'video', index: 0 }],
          assets: [
            {
              id: 'src',
              kind: 'video',
              path: 'input.mov',
              displayName: 'src',
              width: 96,
              height: 96,
              duration: 1,
            },
          ],
          motionScenes: [{ ...scene, sampling: 'project' }],
          subtitles: [],
          canvas: {
            width: 360,
            height: 360,
            fit: 'contain',
            background: '#000000',
          },
        },
      }
      const pixels = (path: string) => {
        const y = ff(
          '-i',
          path,
          '-vf',
          'crop=2:2:8:8,extractplanes=y',
          '-f',
          'rawvideo',
          '-',
        )
        return Array.from({ length: y.length / 4 }, (_, i) =>
          Math.round((y[4 * i]! - 20) / 8),
        )
      }
      const onset = (path: string) => {
        const pcm = ff(
          '-i',
          path,
          '-map',
          '0:a:0',
          '-ac',
          '1',
          '-ar',
          '48000',
          '-f',
          's16le',
          '-',
        )
        return new Int16Array(
          pcm.buffer,
          pcm.byteOffset,
          pcm.length / 2,
        ).findIndex((n) => Math.abs(n) > 1500)
      }
      for (const fps of [48, 60] as const) {
        if (fps === 60)
          snapshot.project.masterLoudness = {
            targetLufs: -16,
            truePeakDbtp: -1,
          }
        const frames: number[] = []
        const options = {
          ffmpegPath: 'ffmpeg',
          brandOutro: false,
          preferHardwareEncoding: false,
          fps,
          renderMotionFrame: async (_scene: MotionScene, frame: number) => {
            frames.push(frame)
            return transparent
          },
        }
        const full = await renderVideoProject(snapshot, {
          ...options,
          destination: join(root, fps + '.mp4'),
        })
        const expected = Array.from({ length: fps }, (_, i) =>
          Math.floor((i * 24) / fps),
        )
        expect(pixels(full.path)).toEqual(expected)
        expect(frames).toHaveLength(fps)
        expect(new Set(frames).size).toBe(fps)
        frames.forEach((frame, i) =>
          expect(frame / 30).toBeCloseTo(i / fps, 10),
        )
        const wanted = frames.slice(fps / 4, (fps * 3) / 4)
        frames.length = 0
        const jobs = new ExportJobService()
        const reviewRange = {
          start: 0.375,
          end: 0.625,
          handles: 0.125,
          maxDimension: 180,
        }
        const reviewOptions = {
          ...options,
          brandOutro: true,
          reviewRange,
          destination: join(root, 'range-' + fps + '.mp4'),
        }
        await expect(
          jobs.start(snapshot, 'agent', reviewOptions),
        ).rejects.toThrow(/区间/)
        const job = await jobs.start(snapshot, 'agent', {
          ...reviewOptions,
          reviewOnly: true,
        })
        const result = await job.done
        expect(result).toMatchObject({
          brandOutro: false,
          duration: 0.5,
          width: 180,
          reviewRange: { fps, startFrame: fps / 4, endFrame: (fps * 3) / 4 },
        })
        expect(frames).toEqual(wanted)
        expect(pixels(result.path)).toEqual(
          expected.slice(fps / 4, (fps * 3) / 4),
        )
        expect(Math.abs(onset(full.path) - 24000)).toBeLessThan(48)
        expect(Math.abs(onset(result.path) - 12000)).toBeLessThan(48)
        expect((await jobs.status(snapshot, job.jobId)).settings).toMatchObject(
          { fps, reviewRange, brandOutro: false },
        )
        frames.length = 0
        const silent = await renderVideoProject(snapshot, {
          ...options,
          picturePreview: {
            startFrame: 1,
            endFrame: 2,
            frameFps: fps,
            maxDimension: 180,
          },
          destination: join(root, 'silent-' + fps + '.mp4'),
        })
        expect(frames).toEqual([30 / fps])
        expect(pixels(silent.path)).toEqual([0])
      }
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
  30000,
)
