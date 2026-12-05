import { execFileSync, spawnSync } from 'node:child_process'
import { copyFile, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { renderVideoProject } from './export'
import { buildClipInputs } from './export-clip-inputs'
import {
  setPictureTransition,
  resolvePictureBoundaries,
} from './picture-boundaries'
import type { VideoClip, VideoProjectResult } from './types'

function clip(
  id: string,
  sourceIn: number,
  timelineStart: number,
  speed = 1,
): VideoClip {
  return {
    id,
    assetId: 'recording',
    trackId: 'main',
    sourceIn,
    sourceOut: sourceIn + 0.4 * speed,
    timelineStart,
    speed,
    muted: false,
    volume: 0.4,
    transform: { scale: 1, x: 0, y: 0 },
  }
}

it('retains independent seeks for distant source windows and limits split fan-out', () => {
  const starts = [18, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45]
  const sources = starts.map((at, i) => ({
    clip: clip(String(i), at, i * 0.4),
    kind: 'video' as const,
    path: 'A.MOV',
    duration: 0.4,
    audible: i === 1,
  }))
  const plan = buildClipInputs(sources, 30)
  expect(plan.count).toBe(3)
  expect(plan.filters.join(';')).toContain('split=8')
  expect(plan.filters.join(';')).not.toContain('asplit')
  expect(plan.streams[1]!.audio).toBe('[srcaudio1]')
  expect(plan.args).toContain('18.000000')
  const retimed = sources
    .slice(1, 3)
    .map((s) => ({ ...s, audible: true, clip: { ...s.clip, speed: 1.5 } }))
  expect(buildClipInputs(retimed, 30).count).toBe(2)
  expect(
    buildClipInputs(
      sources.map((s) => ({ ...s, path: 'A.avi' })),
      30,
    ).count,
  ).toBe(starts.length)
})

const ffmpeg = (...args: string[]) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], {
    maxBuffer: 16 * 1024 * 1024,
  })
it.skipIf(
  ['ffmpeg', 'ffprobe'].some(
    (tool) => spawnSync(tool, ['-version']).status !== 0,
  ),
)(
  'matches individually sought clips across VFR gaps, reordered in-points, speed, overlay and dissolve',
  async () => {
    const dir = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-shared-inputs-')),
    )
    try {
      const src = join(dir, 'camera.mov')
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=64x64:r=30:d=3',
        '-f',
        'lavfi',
        '-i',
        'aevalsrc=0.2*sin(2*PI*(400*t+150*t*t)):s=48000:d=3',
        '-vf',
        "select='not(eq(mod(n,7),3))'",
        '-fps_mode',
        'vfr',
        '-c:v',
        'libx264',
        '-c:a',
        'pcm_s16le',
        src,
      )
      const clips = [
        clip('a', 1.437, 0.0),
        clip('b', 0.1, 0.4, 1.5),
        clip('c', 0.74, 0.8, 0.75),
        clip('d', 0.235, 0.68),
      ]
      clips[3]!.trackId = 'extra'
      clips[3]!.transform = { scale: 0.45, x: 20, y: 10 }
      clips[3]!.muted = true
      const stamp = '2026-01-01T00:00:00Z'
      const snapshot: VideoProjectResult = {
        sessionId: 'test',
        projectPath: dir,
        canUndo: false,
        canRedo: false,
        project: {
          projectId: 'test',
          schemaVersion: 2,
          revision: 1,
          createdAt: stamp,
          updatedAt: stamp,
          name: 'VFR',
          canvas: {
            fit: 'contain',
            background: '#000000',
            width: 360,
            height: 360,
          },
          subtitles: [],
          tracks: [
            { id: 'main', index: 0, kind: 'video', name: '主轨' },
            { id: 'extra', index: 1, kind: 'video', name: '叠轨' },
          ],
          assets: [
            {
              id: 'recording',
              kind: 'video',
              displayName: 'camera.mov',
              path: 'camera.mov',
              width: 64,
              height: 64,
              duration: 3,
            },
          ],
          clips,
        },
      }
      const cut = resolvePictureBoundaries(snapshot.project).find(
        (b) => b.frame === 12,
      )!
      setPictureTransition(snapshot.project, {
        type: 'setPictureTransition',
        boundaryId: cut.id,
        cutFrame: cut.frame,
        kind: 'dissolve',
        durationFrames: 4,
      })
      const reference = structuredClone(snapshot)
      const recording = reference.project.assets[0]!
      reference.project.assets = []
      for (const c of reference.project.clips) {
        const path = c.id + '.mov'
        await copyFile(src, join(dir, path))
        reference.project.assets.push({ ...recording, id: c.id, path })
        c.assetId = c.id
      }
      const exportOne = (s: VideoProjectResult, name: string) =>
        renderVideoProject(s, {
          destination: join(dir, name + '.mp4'),
          ffmpegPath: 'ffmpeg',
          fps: 30,
          brandOutro: false,
          preferHardwareEncoding: false,
        })
      const expected = await exportOne(reference, 'separate')
      const actual = await exportOne(snapshot, 'shared')
      expect(actual.duration).toEqual(expected.duration)
      for (const stream of ['0:v', '0:a']) {
        const digest = (path: string) =>
          ffmpeg('-i', path, '-map', stream, '-f', 'md5', '-').toString()
        expect(digest(actual.path)).toEqual(digest(expected.path))
      }
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
  30000,
)
