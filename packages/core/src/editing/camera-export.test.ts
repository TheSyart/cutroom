import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import {
  CAMERA_IDENTITY,
  cameraMatrix3d,
  evaluateCameraClip,
  type CameraClip,
} from './camera'
import { renderVideoProject } from './export'
import type { VideoProjectResult } from './types'

const ff = (...args: string[]) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], {
    maxBuffer: 64 * 1024 * 1024,
  })
const installed = ['ffmpeg', 'ffprobe'].every(
  (tool) => spawnSync(tool, ['-version']).status === 0,
)
const size = 360
const snapshot = (
  projectPath: string,
  cameras: CameraClip[],
): VideoProjectResult => ({
  sessionId: 'camera',
  projectPath,
  canUndo: false,
  canRedo: false,
  project: {
    schemaVersion: 2,
    projectId: 'p',
    revision: 1,
    name: '运镜测试',
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
    canvas: {
      width: size,
      height: size,
      fit: 'contain',
      background: '#000000',
      aspectRatio: '1:1',
    },
    tracks: [{ id: 'main', name: '画面', kind: 'video', index: 0 }],
    clips: [
      {
        id: 'clip',
        assetId: 'src',
        trackId: 'main',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 1,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { x: 0, y: 0, scale: 1 },
      },
    ],
    assets: [
      {
        id: 'src',
        kind: 'image',
        path: 'source.png',
        displayName: '定位色块',
        width: size,
        height: size,
        duration: null,
      },
    ],
    cameraClips: cameras,
    subtitles: [],
  },
})
const red = (r: number, g: number, b: number) => r > 160 && g < 70 && b < 70
function center(
  bytes: Buffer,
  frame: number,
  check: (r: number, g: number, b: number) => boolean,
) {
  let x = 0,
    y = 0,
    count = 0
  for (let i = 0; i < size * size; i++) {
    const start = (frame * size * size + i) * 3
    if (check(bytes[start]!, bytes[start + 1]!, bytes[start + 2]!)) {
      x += i % size
      y += Math.floor(i / size)
      count++
    }
  }
  expect(count).toBeGreaterThan(10)
  return { x: x / count, y: y / count }
}
it.skipIf(!installed)(
  'decodes per-frame main and clip perspective, half-open boundaries, and a moving cropped presenter window',
  async () => {
    const directory = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-cameras-')),
    )
    try {
      ff(
        '-f',
        'lavfi',
        '-i',
        'color=lime:s=360x360,drawbox=x=115:y=135:w=10:h=10:t=fill:c=red',
        '-frames:v',
        '1',
        join(directory, 'source.png'),
      )
      const move: CameraClip = {
        id: 'move',
        target: { kind: 'main' },
        start: 0.1,
        end: 0.8,
        enter: 0.3,
        exit: 0.2,
        easing: 'ease-in-out',
        from: { ...CAMERA_IDENTITY },
        to: {
          ...CAMERA_IDENTITY,
          zoom: 1.3,
          tiltX: 22,
          tiltY: -18,
          rotation: 13,
        },
      }
      const render = async (
        s: VideoProjectResult,
        name: string,
        fps: 24 | 30 | 48 | 60 = 30,
      ) => {
        const path = join(directory, name + '.mp4')
        const blue = ff(
          '-f',
          'lavfi',
          '-i',
          'color=blue:s=360x360',
          '-frames:v',
          '1',
          '-c:v',
          'png',
          '-f',
          'image2pipe',
          '-',
        )
        await renderVideoProject(s, {
          ffmpegPath: 'ffmpeg',
          destination: path,
          brandOutro: false,
          fps,
          preferHardwareEncoding: false,
          renderMotionFrame: async () => blue,
        })
        return ff('-i', path, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-')
      }
      for (const [target, fps, path] of [
        [{ kind: 'main' }, 30],
        [{ kind: 'clip', clipId: 'clip' }, 24],
        [{ kind: 'main' }, 48],
        [{ kind: 'main' }, 48, true],
        [{ kind: 'main' }, 60],
      ] as const) {
        const clip: CameraClip = path
          ? {
              ...move,
              target,
              enter: 0,
              exit: 0,
              via: [
                {
                  at: 0.25,
                  state: { ...CAMERA_IDENTITY, zoom: 1.32, focusX: 0.44 },
                },
                {
                  at: 0.5,
                  state: { ...CAMERA_IDENTITY, zoom: 1.32, focusX: 0.44 },
                },
                {
                  at: 0.75,
                  state: { ...CAMERA_IDENTITY, zoom: 1.1, focusY: 0.47 },
                },
              ],
            }
          : { ...move, target }
        const bytes = await render(
          snapshot(directory, [clip]),
          target.kind,
          fps,
        )
        for (const frame of [
          0,
          3,
          6,
          9,
          10,
          11,
          15,
          18,
          20,
          23,
          Math.ceil(fps * 0.8),
        ]) {
          const state = evaluateCameraClip(clip, frame / fps) ?? CAMERA_IDENTITY
          const m = cameraMatrix3d(state, size, size)
          const x = 119.5,
            y = 139.5,
            w = x * m[3]! + y * m[7]! + m[15]!
          const p = center(bytes, frame, red)
          expect(
            Math.abs(p.x - (x * m[0]! + y * m[4]! + m[12]!) / w),
          ).toBeLessThan(2)
          expect(
            Math.abs(p.y - (x * m[1]! + y * m[5]! + m[13]!) / w),
          ).toBeLessThan(2)
        }
      }
      const pip: CameraClip = {
        ...move,
        target: { kind: 'presenter', sceneId: 's' },
        start: 0,
        end: 1,
        enter: 0.5,
        exit: 0.25,
        from: { ...CAMERA_IDENTITY },
        to: {
          ...CAMERA_IDENTITY,
          window: { x: 0, y: 0, width: 1, height: 1 },
          zoom: 1.25,
          focusX: 0.4,
          focusY: 0.4,
        },
      }
      const project = snapshot(directory, [pip])
      project.project.motionScenes = [
        {
          id: 's',
          name: '真人',
          mode: 'stage_pip',
          story: '验证运镜',
          version: 1,
          sourceInFrame: 0,
          startFrame: 0,
          durationFrames: 30,
          objects: [],
          pip: {
            preset: 'custom',
            x: 0.5,
            y: 0.5,
            width: 0.25,
            height: 0.5,
            borderRadius: 8,
            transition: { kind: 'cut', inFrames: 0, outFrames: 0 },
            focus: { x: 0.5, y: 0.5, zoom: 1 },
          },
        },
      ]
      const bytes = await render(project, 'presenter')
      const first = center(bytes, 0, red),
        middle = center(bytes, 16, red),
        returning = center(bytes, 29, red)
      expect(Math.abs(first.x - (180 + (119.5 - 90) * 0.5))).toBeLessThan(2)
      expect(Math.abs(first.y - (180 + 139.5 * 0.5))).toBeLessThan(2)
      expect(Math.abs(middle.x - (180 + (119.5 - 144) * 1.25))).toBeLessThan(2)
      expect(Math.abs(middle.y - (180 + (139.5 - 144) * 1.25))).toBeLessThan(2)
      expect(returning.x).toBeGreaterThan(middle.x + 35)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  },
  60000,
)
