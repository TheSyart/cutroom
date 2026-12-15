import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFile,
  link,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { reviewEditDraft } from './draft-review'
import {
  defaultProjectSettings,
  writeProjectManifest,
} from './project-manifest'
import {
  estimateExportSizeBytes,
  renderVideoProject,
  resolveExportDimensions,
} from './export'
import type { VideoClip, VideoProjectResult } from './types'
import {
  discoverWorkspaceMedia,
  workspaceMediaInventory,
} from './workspace-inputs'

const available = ['ffmpeg', 'ffprobe'].every(
  (tool) => spawnSync(tool, ['-version']).status === 0,
)
const ffmpeg = (...args: string[]) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args])

function clip(id: string, patch: Partial<VideoClip>): VideoClip {
  return {
    id,
    assetId: id,
    trackId: 'main',
    timelineStart: 0,
    sourceIn: 0,
    sourceOut: 2,
    speed: 1,
    muted: false,
    volume: 1,
    transform: { scale: 1, x: 0, y: 0 },
    ...patch,
  }
}

it.skipIf(!available)(
  'decodes the exact visible frames of adjacent fast cuts at each project output rate',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-clip-frames-')),
    )
    try {
      const asset = (id: string) => ({
        id,
        kind: 'video' as const,
        path: id + '.mp4',
        displayName: id,
        duration: 1,
        width: 96,
        height: 54,
      })
      for (const color of ['red', 'blue']) {
        ffmpeg(
          '-f',
          'lavfi',
          '-i',
          `color=${color}:s=96x54:r=30:d=1`,
          '-c:v',
          'libx264',
          join(projectPath, color + '.mp4'),
        )
      }
      const stamp = '2026-12-05T00:00:00Z'
      for (const fps of [24, 25, 30, 48, 50, 60] as const) {
        const start = (fps === 30 ? 2 : 2.25) / fps
        const sourceSpan = Math.max(4 / fps, 0.1)
        const seam = start + sourceSpan / 4
        const end = seam + sourceSpan / 4
        const snapshot: VideoProjectResult = {
          sessionId: 'test',
          projectPath,
          canUndo: false,
          canRedo: false,
          project: {
            schemaVersion: 2,
            projectId: 'cut-test',
            name: '边界',
            revision: 1,
            createdAt: stamp,
            updatedAt: stamp,
            canvas: {
              fit: 'contain',
              background: '#000000',
              width: 640,
              height: 360,
            },
            tracks: [{ id: 'main', name: '主轨', kind: 'video', index: 0 }],
            assets: [asset('red'), asset('blue')],
            subtitles: [],
            clips: [
              clip('red', {
                timelineStart: start,
                sourceOut: sourceSpan,
                speed: 4,
              }),
              clip('blue', {
                timelineStart: seam,
                sourceIn: 0.3,
                sourceOut: 0.3 + sourceSpan,
                speed: 4,
              }),
            ],
          },
        }
        await writeProjectManifest(projectPath, {
          schemaVersion: 1,
          projectId: 'cut-test',
          name: '边界',
          createdAt: stamp,
          updatedAt: stamp,
          lastOpenedAt: stamp,
          settings: defaultProjectSettings({
            fps,
            defaultExport: { brandOutro: false },
          }),
          stats: {
            timelineRevision: 1,
            timelineMtimeMs: 0,
            assetsDirMtimeMs: 0,
            assetCount: 2,
            clipCount: 2,
            subtitleCount: 0,
            durationSeconds: end,
            sourceDurationSeconds: 2,
            sizeBytes: 0,
          },
        })
        const options = {
          ffmpegPath: 'ffmpeg',
          destination: join(projectPath, fps + '.mp4'),
          preferHardwareEncoding: false,
        }
        const rendered = await renderVideoProject(snapshot, options)
        const rate = execFileSync(
          'ffprobe',
          [
            '-v',
            'error',
            '-select_streams',
            'v:0',
            '-show_entries',
            'stream=avg_frame_rate',
            '-of',
            'csv=p=0',
            rendered.path,
          ],
          { encoding: 'utf8' },
        ).trim()
        expect(rate).toBe(`${fps}/1`)
        const rgb = ffmpeg(
          '-i',
          rendered.path,
          '-vf',
          'crop=2:2:8:8',
          '-pix_fmt',
          'rgb24',
          '-f',
          'rawvideo',
          '-',
        )
        const colors = Array.from({ length: rgb.length / 12 }, (_, i) =>
          rgb[i * 12]! > 180
            ? 'red'
            : rgb[i * 12 + 2]! > 180
              ? 'blue'
              : 'black',
        )
        const frame = (s: number) => Math.ceil(Number((s * fps).toFixed(8)))
        const expected = Array.from({ length: frame(end) }, (_, i) =>
          i < frame(start) ? 'black' : i < frame(seam) ? 'red' : 'blue',
        )
        expect(colors, `${fps} fps`).toEqual(expected)
        if (fps === 60) {
          await expect(
            renderVideoProject(snapshot, {
              ...options,
              fps: 24,
              destination: join(projectPath, 'invalid.mp4'),
            }),
          ).rejects.toThrow(/red.*24 fps.*一帧/)
        }
      }
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
  30_000,
)

it.skipIf(!available)(
  'publishes video, saved cover and optional audio together without replacing prior deliveries',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-delivery-')),
    )
    try {
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=red:s=96x54:d=1',
        '-c:v',
        'libx264',
        join(projectPath, 'source.mp4'),
      )
      const coverPath = join(projectPath, '.cutroom', 'cover.jpg')
      await mkdir(join(projectPath, '.cutroom'))
      const cover = ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=96x54',
        '-frames:v',
        '1',
        '-c:v',
        'png',
        '-f',
        'image2pipe',
        '-',
      )
      // Some older projects stored an original PNG under the JPEG cover path.
      await writeFile(coverPath, cover)
      const snapshot: VideoProjectResult = {
        sessionId: 'editing',
        projectPath,
        canUndo: false,
        canRedo: false,
        project: {
          schemaVersion: 2,
          projectId: 'project',
          name: '成片',
          revision: 1,
          createdAt: '2026-11-18T00:00:00.000Z',
          updatedAt: '2026-11-18T00:00:00.000Z',
          canvas: {
            fit: 'contain',
            background: '#181818',
            width: 96,
            height: 54,
          },
          assets: [
            {
              id: 'source',
              kind: 'video',
              path: 'source.mp4',
              displayName: 'source',
              width: 96,
              height: 54,
              duration: 1,
            },
          ],
          tracks: [{ id: 'main', kind: 'video', index: 0, name: '主轨' }],
          clips: [clip('source', { sourceOut: 1 })],
          subtitles: [],
        },
      }
      const options = {
        ffmpegPath: 'ffmpeg',
        destination: join(projectPath, '成片.mp4'),
        deliveryFolder: true,
        brandOutro: false,
        recordWorkspaceOutput: true,
      } as const
      const audioDestination = join(projectPath, '成片.wav')
      const first = await renderVideoProject(snapshot, {
        ...options,
        audioExport: {
          enabled: true,
          format: 'wav',
          destination: audioDestination,
        },
      })
      const folder = join(projectPath, '成片')
      expect(first).toMatchObject({
        path: join(folder, '成片.mp4'),
        audioPath: join(folder, '成片.wav'),
      })
      expect((await readdir(folder)).sort()).toEqual([
        '封面.png',
        '成片.mp4',
        '成片.wav',
      ])
      expect(await readFile(join(folder, '封面.png'))).toEqual(cover)
      expect(await readFile(coverPath)).toEqual(cover)
      const firstVideo = await readFile(first.path)
      expect(firstVideo.length).toBeGreaterThan(0)
      await unlink(coverPath)
      const second = await renderVideoProject(snapshot, options)
      const secondFolder = join(projectPath, '成片 (2)')
      expect(second.path).toBe(join(secondFolder, '成片.mp4'))
      expect(await readdir(secondFolder)).toEqual(['成片.mp4'])
      expect(await readFile(first.path)).toEqual(firstVideo)
      expect(
        (await workspaceMediaInventory(snapshot)).outputs
          .map(({ path }) => path)
          .sort(),
      ).toEqual(
        [
          '成片 (2)/成片.mp4',
          '成片/封面.png',
          '成片/成片.mp4',
          '成片/成片.wav',
        ].sort(),
      )
      const cancel = new AbortController()
      await expect(
        renderVideoProject(snapshot, {
          ...options,
          signal: cancel.signal,
          onProgress: () => cancel.abort(),
        }),
      ).rejects.toMatchObject({ code: 'export_cancelled' })
      expect((await readdir(projectPath)).sort()).toEqual([
        '.cutroom',
        'source.mp4',
        '成片',
        '成片 (2)',
      ])
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
)

it.skipIf(!available)(
  'renders stacked tracks, audible source audio and visible subtitles',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'video export 中文 ')),
    )
    try {
      const main = join(projectPath, 'main.mp4')
      const overlay = join(projectPath, "blue's.mp4")
      const destination = join(projectPath, '成片.mp4')
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=red:s=96x54:r=30:d=2',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:sample_rate=48000:duration=2',
        '-c:v',
        'libx264',
        '-c:a',
        'aac',
        main,
      )
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=96x54:r=30:d=1,drawbox=x=55:y=29:w=14:h=13:color=green:t=fill',
        '-c:v',
        'libx264',
        overlay,
      )
      const snapshot: VideoProjectResult = {
        sessionId: 'editing',
        projectPath,
        canUndo: false,
        canRedo: false,
        project: {
          schemaVersion: 2,
          projectId: 'project',
          name: 'test',
          revision: 7,
          createdAt: '2026-11-18T00:00:00.000Z',
          updatedAt: '2026-11-18T00:00:00.000Z',
          canvas: { fit: 'contain', background: '#181818' },
          assets: [
            {
              id: 'main',
              kind: 'video',
              path: 'main.mp4',
              displayName: 'main',
              width: 96,
              height: 54,
              duration: 2,
            },
            {
              id: 'blue',
              kind: 'video',
              path: "blue's.mp4",
              displayName: 'blue',
              width: 96,
              height: 54,
              duration: 1,
            },
          ],
          tracks: [
            { id: 'main', kind: 'video', index: 0, name: '主轨' },
            { id: 'top', kind: 'video', index: 1, name: '上轨' },
          ],
          clips: [
            clip('main', {}),
            clip('blue', {
              trackId: 'top',
              timelineStart: 0.8,
              sourceOut: 0.6,
            }),
          ],
          subtitles: [
            { id: 'caption', start: 1.5, end: 2, text: '剪辑测试 VIDEO' },
          ],
        },
      }
      await expect(
        renderVideoProject(snapshot, {
          ffmpegPath: 'ffmpeg',
          destination,
          recordWorkspaceOutput: true,
        }),
      ).resolves.toMatchObject({
        revision: 7,
        bodyDuration: 2,
        duration: 4,
        brandOutro: true,
        path: destination,
      })
      expect(
        (await workspaceMediaInventory(snapshot)).outputs.map(
          (output) => output.path,
        ),
      ).toEqual(['成片.mp4'])
      await copyFile(main, join(projectPath, '待确认原片.mov'))
      await copyFile(overlay, join(projectPath, '另一条未登记素材.mov'))
      await expect(
        discoverWorkspaceMedia(snapshot, 'ffmpeg', ['待确认原片.mov']),
      ).resolves.toMatchObject([
        { path: '待确认原片.mov', duration: 2, width: 96, height: 54 },
      ])
      const probe = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', destination],
          { encoding: 'utf8' },
        ),
      )
      expect(probe.streams).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            codec_name: 'h264',
            width: 1920,
            height: 1080,
          }),
          expect.objectContaining({ codec_name: 'aac' }),
        ]),
      )
      const pixel = (time: string) =>
        ffmpeg(
          '-ss',
          time,
          '-i',
          destination,
          '-frames:v',
          '1',
          '-vf',
          'crop=2:2:960:540',
          '-pix_fmt',
          'rgb24',
          '-f',
          'rawvideo',
          '-',
        )
      expect(pixel('0.3')[0]).toBeGreaterThan(230)
      expect(pixel('1.0')[2]).toBeGreaterThan(230)
      const captionArea = ffmpeg(
        '-ss',
        '1.7',
        '-i',
        destination,
        '-frames:v',
        '1',
        '-vf',
        'crop=768:160:576:850',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      )
      expect(
        captionArea.filter((value, i) => i % 3 === 1 && value > 200).length,
      ).toBeGreaterThan(100)
      const audio = ffmpeg(
        '-i',
        destination,
        '-vn',
        '-t',
        '0.4',
        '-ac',
        '1',
        '-f',
        's16le',
        '-',
      )
      expect(audio.some((value) => value !== 0)).toBe(true)
      const enhanced = structuredClone(snapshot)
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=880:duration=1',
        '-c:a',
        'pcm_s16le',
        join(projectPath, 'voice.wav'),
      )
      enhanced.project.assets.push({
        id: 'voice',
        kind: 'audio',
        duration: 1,
        path: 'voice.wav',
        displayName: 'voice',
        width: null,
        height: null,
      })
      enhanced.project.tracks.push({
        id: 'sound',
        kind: 'audio',
        index: 2,
        name: '讲解',
      })
      enhanced.project.clips[0]!.muted = true
      enhanced.project.clips.push(
        clip('voice', {
          trackId: 'sound',
          sourceOut: 1,
          timelineStart: 0.5,
          fadeIn: 0.3,
          fadeOut: 0.3,
        }),
      )
      enhanced.project.captionStyle = {
        position: 'top',
        color: '#00ff00',
        fontSize: 60,
      }
      enhanced.project.annotations = [
        {
          id: 'mark',
          kind: 'box',
          x: 0.5,
          y: 0.5,
          width: 0.2,
          height: 0.2,
          color: '#00ff00',
          start: 0.1,
          end: 0.5,
        },
        {
          id: 'zoom',
          kind: 'zoom',
          x: 0.5,
          y: 0.5,
          width: 0.25,
          height: 0.25,
          color: '#ffffff',
          start: 0.9,
          end: 1.2,
        },
      ]
      await renderVideoProject(enhanced, { ffmpegPath: 'ffmpeg', destination })
      expect(pixel('0.3')[1]).toBeGreaterThan(200)
      expect(pixel('0.7')[1]).toBeLessThan(50)
      expect(pixel('0.85')[2]).toBeGreaterThan(230)
      expect(pixel('1.0')[1]).toBeGreaterThan(90)
      expect(pixel('1.3')[2]).toBeGreaterThan(230)
      const topCaption = ffmpeg(
        '-ss',
        '1.7',
        '-i',
        destination,
        '-frames:v',
        '1',
        '-vf',
        'crop=768:180:576:20',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      )
      expect(
        topCaption.filter((value, i) => i % 3 === 1 && value > 200).length,
      ).toBeGreaterThan(100)
      const rms = (start: string) => {
        const data = ffmpeg(
          '-ss',
          start,
          '-i',
          destination,
          '-t',
          '0.05',
          '-ac',
          '1',
          '-f',
          's16le',
          '-',
        )
        let energy = 0
        for (let i = 0; i < data.length; i += 2)
          energy += data.readInt16LE(i) ** 2
        return Math.sqrt(energy / (data.length / 2))
      }
      expect(rms('0.2')).toBeLessThan(10)
      expect(rms('1.0')).toBeGreaterThan(1000)
      expect(rms('0.50')).toBeLessThan(rms('1.0') * 0.3)
      expect(rms('1.45')).toBeLessThan(rms('1.0') * 0.3)
      const assetAlias = join(projectPath, '同一素材.mp4')
      await link(main, assetAlias)
      await expect(
        renderVideoProject(snapshot, {
          ffmpegPath: 'ffmpeg',
          destination: assetAlias,
        }),
      ).rejects.toMatchObject({ code: 'invalid_export_destination' })
      const previousBytes = await readFile(destination)
      const abort = new AbortController()
      abort.abort()
      await expect(
        renderVideoProject(snapshot, {
          ffmpegPath: 'ffmpeg',
          destination,
          signal: abort.signal,
        }),
      ).rejects.toMatchObject({ code: 'export_cancelled' })
      expect(await readFile(destination)).toEqual(previousBytes)
      const gif = join(projectPath, '动画.gif')
      ffmpeg('-f', 'lavfi', '-i', 'color=blue:s=96x54:r=12:d=1', gif)
      const animated = structuredClone(snapshot)
      Object.assign(animated.project.assets[1]!, {
        path: '动画.gif',
        kind: 'image',
        duration: null,
      })
      await renderVideoProject(animated, { ffmpegPath: 'ffmpeg', destination })
      expect(pixel('1.0')[2]).toBeGreaterThan(230)
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
  30_000,
)

it.skipIf(!available)(
  'precision draft MP4 contains exactly the intended project frames of one-, two- and three-frame motion scenes',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'motion-export-frames-')),
    )
    try {
      const firstFrame = 2
      const starts = [firstFrame, 5, 11]
      const colors = ['red', 'lime', 'blue']
      const colorsPng = colors.map((color) =>
        ffmpeg(
          '-f',
          'lavfi',
          '-i',
          'color=' + color + ':s=16x16',
          '-frames:v',
          '1',
          '-c:v',
          'png',
          '-f',
          'image2pipe',
          'pipe:1',
        ),
      )
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=black:s=96x54',
        '-frames:v',
        '1',
        join(projectPath, 'ground.png'),
      )
      const scenes = starts.map((startFrame, index) => ({
        id: 's' + index,
        name: '色块',
        startFrame,
        durationFrames: index + 1,
        sourceInFrame: 6,
        mode: 'overlay' as const,
        version: 1,
        story: '逐帧检查',
        objects: [
          {
            id: 'mark',
            name: '标记',
            html: '<b></b>',
            draw: '',
            markers: [],
            bounds: { x: 0, y: 0, width: 16, height: 16 },
          },
        ],
      }))
      const snapshot: VideoProjectResult = {
        projectPath,
        sessionId: 'test',
        canUndo: false,
        canRedo: false,
        project: {
          schemaVersion: 2,
          projectId: 'p',
          revision: 1,
          name: '帧边界',
          createdAt: '2026-11-19T00:00:00.000Z',
          updatedAt: '2026-11-19T00:00:00.000Z',
          assets: [
            {
              id: 'ground',
              path: 'ground.png',
              displayName: '背景',
              kind: 'image',
              duration: null,
              width: 96,
              height: 54,
            },
          ],
          tracks: [{ id: 'main', name: '主画面', kind: 'video', index: 0 }],
          clips: [clip('ground', { sourceOut: 0.6 })],
          canvas: { fit: 'contain', background: '#000000' },
          subtitles: [],
          motionScenes: scenes,
        },
      }
      const destination = join(projectPath, 'review.mp4')
      const review = await reviewEditDraft(snapshot, {
        ffmpegPath: 'ffmpeg',
        destination,
        renderMotionFrame: async (scene, frame) =>
          colorsPng[frame - scene.sourceInFrame]!,
      })
      expect(review.completeDecode).toBe(true)
      const bytes = ffmpeg(
        '-i',
        destination,
        '-vf',
        'crop=2:2:6:6',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      )
      const frames = Array.from({ length: bytes.length / 12 }, (_, i) => {
        const rgb = bytes.subarray(i * 12, i * 12 + 3)
        return colors.find((_, channel) => rgb[channel]! > 175) ?? 'black'
      })
      const expected = new Array<string>(18).fill('black')
      for (const scene of scenes)
        for (let offset = 0; offset < scene.durationFrames; offset++)
          expected[scene.startFrame + offset] = colors[offset]!
      expect(frames).toEqual(expected)
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
  30_000,
)

it.skipIf(!available)(
  'exports a vertical clip upgraded to 16:9 with blurred backdrop and a three-layer stage_pip portrait window',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'video-stage-pip-')),
    )
    try {
      const talkingHead = join(projectPath, 'speaker.mp4')
      const destination = join(projectPath, 'stage-pip-out.mp4')
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=green:s=108x192:r=30:d=1',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=520:sample_rate=48000:duration=1',
        '-c:v',
        'libx264',
        '-c:a',
        'aac',
        talkingHead,
      )
      const stagePng = ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=color=0x121110:s=640x360:d=0.04',
        '-frames:v',
        '1',
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        'pipe:1',
      )
      const fgPng = ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=color=0x000000@0.0:s=640x360:d=0.04,format=rgba',
        '-frames:v',
        '1',
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        'pipe:1',
      )
      const snapshot: VideoProjectResult = {
        sessionId: 'editing',
        projectPath,
        canUndo: false,
        canRedo: false,
        project: {
          schemaVersion: 2,
          projectId: 'stage-pip-project',
          name: 'stage-pip',
          revision: 2,
          createdAt: '2026-11-21T00:00:00.000Z',
          updatedAt: '2026-11-21T00:00:00.000Z',
          canvas: {
            fit: 'contain',
            background: '#121110',
            aspectRatio: '16:9',
            width: 640,
            height: 360,
            backdrop: 'blur',
          },
          assets: [
            {
              id: 'speaker',
              kind: 'video',
              path: 'speaker.mp4',
              displayName: 'speaker.mp4',
              width: 108,
              height: 192,
              duration: 1,
            },
          ],
          tracks: [{ id: 'main', kind: 'video', index: 0, name: '主轨' }],
          clips: [clip('speaker', { sourceOut: 1 })],
          subtitles: [{ id: 's1', start: 0, end: 1, text: '测试人像小窗导出' }],
          motionScenes: [
            {
              id: 'pip-main',
              name: '人像小窗主动画',
              startFrame: 6,
              durationFrames: 18,
              sourceInFrame: 0,
              version: 1,
              mode: 'stage_pip',
              hideProjectCaptions: true,
              pip: {
                preset: 'right-portrait',
                placement: 'right',
                sourceCrop: { top: 0.1, bottom: 0.2, left: 0, right: 0 },
                focus: { x: 0.5, y: 0.4, zoom: 1 },
              },
              objects: [
                {
                  id: 'bg',
                  name: '舞台',
                  html: '',
                  draw: '',
                  bounds: { x: 0, y: 0, width: 640, height: 360 },
                  layer: 'stage',
                  markers: [],
                },
                {
                  id: 'fg',
                  name: '前景',
                  html: '',
                  draw: '',
                  bounds: { x: 20, y: 20, width: 120, height: 60 },
                  layer: 'foreground',
                  markers: [],
                },
              ],
              story: '左侧动效舞台，右侧人像卡',
            },
          ],
        },
      }
      const rendered = await renderVideoProject(snapshot, {
        ffmpegPath: 'ffmpeg',
        destination,
        renderMotionFrame: async (_scene, _frame, _signal, opts) =>
          opts?.layerFilter === 'over-pip' ? fgPng : stagePng,
        renderPipAssets: async (rect) => ({
          maskPng: ffmpeg(
            '-f',
            'lavfi',
            '-i',
            `color=white:s=${rect.width}x${rect.height}:d=0.04,format=rgba`,
            '-frames:v',
            '1',
            '-f',
            'image2pipe',
            '-vcodec',
            'png',
            'pipe:1',
          ),
          framePng: ffmpeg(
            '-f',
            'lavfi',
            '-i',
            `color=color=0x000000@0.0:s=${rect.width}x${rect.height}:d=0.04,format=rgba`,
            '-frames:v',
            '1',
            '-f',
            'image2pipe',
            '-vcodec',
            'png',
            'pipe:1',
          ),
        }),
      })
      expect(rendered).toMatchObject({
        bodyDuration: 1,
        duration: 3,
        brandOutro: true,
      })
      const probe = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', destination],
          { encoding: 'utf8' },
        ),
      )
      expect(probe.streams).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            codec_name: 'h264',
            width: 640,
            height: 360,
          }),
          expect.objectContaining({ codec_name: 'aac' }),
        ]),
      )
      // At frame 12 (inside stage_pip), left stage is dark (#121110) and right PiP card shows green speaker video!
      const leftPx = ffmpeg(
        '-i',
        destination,
        '-vf',
        'select=eq(n\\,12),crop=2:2:80:180',
        '-frames:v',
        '1',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      )
      const rightPipPx = ffmpeg(
        '-i',
        destination,
        '-vf',
        'select=eq(n\\,12),crop=2:2:540:180',
        '-frames:v',
        '1',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        'pipe:1',
      )
      expect(leftPx[0]!).toBeLessThan(40)
      expect(leftPx[1]!).toBeLessThan(40)
      expect(rightPipPx[1]!).toBeGreaterThan(100)
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
  30_000,
)

it('computes export dimensions across presets & aspect ratios and estimates file sizes', () => {
  expect(
    resolveExportDimensions(
      { fit: 'contain', background: '#000000', aspectRatio: '16:9' },
      '720p',
    ),
  ).toEqual({ width: 1280, height: 720 })
  expect(
    resolveExportDimensions(
      { fit: 'contain', background: '#000000', aspectRatio: '9:16' },
      '4k',
    ),
  ).toEqual({ width: 2160, height: 3840 })
  const est = estimateExportSizeBytes(60, {
    exportVideo: true,
    width: 1920,
    height: 1080,
    fps: 30,
    codec: 'hevc',
    quality: 'recommended',
    exportAudio: true,
    audioFormat: 'mp3',
  })
  expect(est.videoBytes).toBeGreaterThan(30_000_000)
  expect(est.audioBytes).toBe(2_400_000)
  expect(est.totalBytes).toBe(est.videoBytes + est.audioBytes)
})

it.skipIf(!available)(
  'exports MOV with 60fps, scaled captions, and standalone MP3/WAV audio',
  async () => {
    const projectPath = await realpath(
      await mkdtemp(join(tmpdir(), 'video-export-opts-')),
    )
    try {
      const main = join(projectPath, 'main.mp4')
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=320x180:r=30:d=1',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:sample_rate=48000:duration=1',
        '-c:v',
        'libx264',
        '-c:a',
        'aac',
        main,
      )
      const snapshot: VideoProjectResult = {
        sessionId: 'editing',
        projectPath,
        canUndo: false,
        canRedo: false,
        project: {
          schemaVersion: 2,
          projectId: 'project',
          name: 'test',
          revision: 1,
          createdAt: '2026-11-26T00:00:00.000Z',
          updatedAt: '2026-11-26T00:00:00.000Z',
          canvas: {
            fit: 'contain',
            background: '#000000',
            aspectRatio: '16:9',
          },
          assets: [
            {
              id: 'main',
              kind: 'video',
              path: 'main.mp4',
              displayName: 'main',
              width: 320,
              height: 180,
              duration: 1,
            },
          ],
          tracks: [{ id: 'main', kind: 'video', index: 0, name: '主轨' }],
          clips: [clip('main', { sourceOut: 1 })],
          subtitles: [{ id: 's1', start: 0.1, end: 0.9, text: '测试字幕' }],
        },
      }
      const movDest = join(projectPath, 'out.mov')
      const mp3Dest = join(projectPath, 'out.mp3')
      const res = await renderVideoProject(snapshot, {
        ffmpegPath: 'ffmpeg',
        destination: movDest,
        format: 'mov',
        resolutionPreset: '720p',
        fps: 60,
        codec: 'h264',
        quality: 'standard',
        preferHardwareEncoding: false,
        audioExport: { enabled: true, format: 'mp3', destination: mp3Dest },
      })
      expect(res.path).toBe(movDest)
      expect(res.audioPath).toBe(mp3Dest)
      expect(res.sizeBytes).toBeGreaterThan(0)
      expect(res).toMatchObject({
        bodyDuration: 1,
        duration: 3,
        brandOutro: true,
      })

      const movProbe = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', movDest],
          { encoding: 'utf8' },
        ),
      )
      expect(movProbe.streams).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            codec_name: 'h264',
            width: 1280,
            height: 720,
            avg_frame_rate: '60/1',
            nb_frames: '180',
            duration: '3.000000',
          }),
        ]),
      )
      const probeDuration = (file: string) =>
        Number(
          execFileSync(
            'ffprobe',
            [
              '-v',
              'error',
              '-show_entries',
              'format=duration',
              '-of',
              'csv=p=0',
              file,
            ],
            { encoding: 'utf8' },
          ),
        )
      expect(Math.abs(probeDuration(mp3Dest) - 1)).toBeLessThan(0.05)
      const silentTail = ffmpeg(
        '-ss',
        '1.10',
        '-i',
        movDest,
        '-t',
        '1.85',
        '-map',
        '0:a:0',
        '-ac',
        '1',
        '-ar',
        '8000',
        '-f',
        's16le',
        '-',
      )
      expect(silentTail.byteLength).toBe(29_600)
      expect(silentTail.every((sample) => sample === 0)).toBe(true)

      await writeProjectManifest(projectPath, {
        schemaVersion: 1,
        projectId: snapshot.project.projectId,
        name: snapshot.project.name,
        createdAt: snapshot.project.createdAt,
        updatedAt: snapshot.project.updatedAt,
        lastOpenedAt: snapshot.project.updatedAt,
        settings: defaultProjectSettings({
          defaultExport: { brandOutro: false },
        }),
        stats: {
          timelineRevision: 1,
          timelineMtimeMs: 0,
          assetsDirMtimeMs: 0,
          assetCount: 1,
          clipCount: 1,
          subtitleCount: 1,
          durationSeconds: 1,
          sourceDurationSeconds: 1,
          sizeBytes: 0,
        },
      })
      const withoutOutro = await renderVideoProject(snapshot, {
        ffmpegPath: 'ffmpeg',
        destination: join(projectPath, 'disabled.mp4'),
        fps: 24,
      })
      expect(withoutOutro).toMatchObject({
        bodyDuration: 1,
        duration: 1,
        brandOutro: false,
      })
      expect(probeDuration(withoutOutro.path)).toBe(1)

      const wavDest = join(projectPath, 'only.wav')
      await expect(
        renderVideoProject(snapshot, {
          ffmpegPath: 'ffmpeg',
          destination: wavDest,
          exportVideo: false,
        }),
      ).rejects.toMatchObject({ code: 'invalid_export_options' })
      const audioOnly = await renderVideoProject(snapshot, {
        ffmpegPath: 'ffmpeg',
        destination: wavDest,
        exportVideo: false,
        brandOutro: true,
        audioExport: { enabled: true, format: 'wav', destination: wavDest },
      })
      expect(audioOnly.path).toBe(wavDest)
      expect(audioOnly).toMatchObject({
        bodyDuration: 1,
        duration: 1,
        brandOutro: false,
      })
      expect(probeDuration(wavDest)).toBe(1)
      const wavProbe = JSON.parse(
        execFileSync(
          'ffprobe',
          ['-v', 'error', '-show_streams', '-of', 'json', wavDest],
          { encoding: 'utf8' },
        ),
      )
      expect(wavProbe.streams).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ codec_name: 'pcm_s16le' }),
        ]),
      )
    } finally {
      await rm(projectPath, { recursive: true, force: true })
    }
  },
  30_000,
)
