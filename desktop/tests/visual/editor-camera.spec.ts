import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import { CAMERA_IDENTITY, type VideoProject } from '@emperor/core/editing'
import { renderVideoProject } from '../../../packages/core/src/editing/export'
import { installVisualCoreBridge } from './visualBridge'

const ffmpeg = (...args: string[]) =>
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], {
    maxBuffer: 20_000_000,
  })
function marker(rgb: Buffer) {
  let count = 0,
    x = 0,
    y = 0
  for (let i = 0; i < rgb.length / 3; i++) {
    if (rgb[i * 3]! < 160 || rgb[i * 3 + 1]! > 70 || rgb[i * 3 + 2]! > 70)
      continue
    x += i % 360
    y += Math.floor(i / 360)
    count++
  }
  expect(count).toBeGreaterThan(6)
  return [x / count, y / count]
}

for (const variant of ['solid', 'blur', 'imported-presenter'] as const)
  test(`browser ${variant} program monitor matches encoded camera frames after forward and backward seeks`, async ({
    page,
  }, info) => {
    test.skip(
      ['ffmpeg', 'ffprobe'].some(
        (tool) => spawnSync(tool, ['-version']).status !== 0,
      ),
    )
    const dir = info.outputPath('camera-review')
    await mkdir(dir, { recursive: true })
    const imported = variant === 'imported-presenter'
    const backdrop = variant === 'blur' ? 'blur' : 'solid'
    const sourceWidth = variant === 'solid' ? 360 : 180
    ffmpeg(
      '-f',
      'lavfi',
      '-i',
      `color=lime:s=${sourceWidth}x360,drawbox=x=110:y=135:w=16:h=16:t=fill:c=red`,
      '-frames:v',
      '1',
      join(dir, 'source.png'),
    )
    const blue = ffmpeg(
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
    const s = CAMERA_IDENTITY
    const p: VideoProject = {
      schemaVersion: 2,
      projectId: 'camera',
      revision: 1,
      name: '镜头几何',
      createdAt: '2026-11-30T00:00:00Z',
      updatedAt: '2026-11-30T00:00:00Z',
      canvas: {
        fit: 'contain',
        backdrop,
        width: 360,
        height: 360,
        background: '#000000',
        aspectRatio: '1:1',
      },
      tracks: [{ id: 't', kind: 'video', index: 0, name: '主画面' }],
      subtitles: [],
      clips: [
        {
          id: 'c',
          assetId: 'a',
          trackId: 't',
          timelineStart: 0,
          sourceIn: 0,
          sourceOut: 1,
          speed: 1,
          volume: 1,
          muted: true,
          transform: { x: 0, y: 0, scale: 1 },
        },
      ],
      assets: [
        {
          id: 'a',
          kind: 'image',
          path: 'source.png',
          displayName: '定位标记',
          width: sourceWidth,
          height: 360,
          duration: null,
        },
      ],
      motionScenes: [
        {
          id: 'scene',
          name: '主持人',
          mode: 'stage_pip',
          story: '验证运镜',
          version: 1,
          startFrame: 15,
          durationFrames: 15,
          sourceInFrame: 0,
          objects: [],
          pip: {
            preset: 'custom',
            x: 0.5,
            y: 0.5,
            width: 0.25,
            height: 0.5,
            borderRadius: 10,
            borderWidth: 0,
            shadow: false,
            focus: { x: 0.5, y: 0.5, zoom: 1 },
            transition: { kind: 'cut', inFrames: 0, outFrames: 0 },
          },
        },
      ],
      cameraClips: [
        {
          id: 'main',
          target: { kind: 'main' },
          start: 0,
          end: 0.5,
          enter: 0.3,
          exit: 0.1,
          easing: 'ease-in-out',
          from: s,
          to: { ...s, zoom: 1.3, tiltX: 24, tiltY: -16, rotation: 13 },
        },
        {
          id: 'presenter',
          target: { kind: 'presenter', sceneId: 'scene' },
          start: 0.5,
          end: 1,
          enter: 0.2,
          exit: 0.2,
          easing: 'ease-in-out',
          from: s,
          to: {
            ...s,
            zoom: 1.2,
            focusX: 0.4,
            window: { x: 0, y: 0, width: 1, height: 1 },
          },
        },
      ],
    }
    if (imported) {
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=lime:s=180x360:r=30:d=1',
        '-f',
        'lavfi',
        '-i',
        'color=red:s=16x16:r=30:d=1',
        '-filter_complex',
        "[0:v][1:v]overlay=x='64+60*t':y=135",
        '-c:v',
        'libx264',
        '-g',
        '1',
        '-pix_fmt',
        'yuv420p',
        join(dir, 'source.mp4'),
      )
      ffmpeg(
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=360x360:r=30:d=1',
        '-c:v',
        'libx264',
        '-g',
        '1',
        '-pix_fmt',
        'yuv420p',
        join(dir, 'base.mp4'),
      )
      p.assets[0] = {
        ...p.assets[0]!,
        kind: 'video',
        path: 'source.mp4',
        duration: 1,
      }
      p.assets.push({
        ...p.assets[0],
        id: 'base',
        width: 360,
        path: 'base.mp4',
        displayName: '底层视频',
      })
      p.tracks.push({
        id: 'presenter',
        kind: 'video',
        index: 1,
        name: '导入真人',
      })
      p.clips.push({ ...p.clips[0]!, id: 'background', assetId: 'base' })
      p.clips[0] = {
        ...p.clips[0]!,
        trackId: 'presenter',
        transform: { x: 20, y: 0, scale: 0.5 },
      }
      p.motionScenes = []
      p.cameraClips = [
        {
          id: 'imported',
          target: { kind: 'clip', clipId: 'c' },
          start: 0,
          end: 0.9,
          enter: 0.3,
          exit: 0.2,
          easing: 'ease-in-out',
          from: s,
          to: {
            ...s,
            zoom: 1.25,
            rotation: 8,
            tiltY: 12,
            window: { x: 0.05, y: 0.05, width: 0.4, height: 0.4 },
          },
        },
      ]
    }
    const output = join(dir, 'program.mp4')
    await renderVideoProject(
      {
        project: p,
        sessionId: 'camera',
        projectPath: dir,
        canUndo: false,
        canRedo: false,
      },
      {
        destination: output,
        ffmpegPath: 'ffmpeg',
        brandOutro: false,
        fps: 30,
        preferHardwareEncoding: false,
        renderMotionFrame: async () => blue,
      },
    )
    const movie = ffmpeg(
      '-i',
      output,
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    )
    await page.setViewportSize({ width: 1440, height: 960 })
    await installVisualCoreBridge(page, { projectDir: dir })
    for (const file of imported ? ['base.mp4', 'source.mp4'] : ['source.png']) {
      const body = await readFile(join(dir, file))
      await page.route('**/__camera_' + file, async (r) => {
        const range = r
          .request()
          .headers()
          .range?.match(/^bytes=(\d+)-(\d*)$/)
        const from = Number(range?.[1] ?? 0),
          to = range?.[2] ? Number(range[2]) : body.length - 1
        return r.fulfill({
          status: range ? 206 : 200,
          contentType: file.endsWith('mp4') ? 'video/mp4' : 'image/png',
          headers: range
            ? {
                'Accept-Ranges': 'bytes',
                'Content-Range': `bytes ${from}-${to}/${body.length}`,
              }
            : {},
          body: body.subarray(from, to + 1),
        })
      })
    }
    await page.goto('/editor')
    await page.getByTestId('open-folder').waitFor()
    await page.evaluate(
      ({ project, projectPath, stage }) => {
        const bridge = window.emperor!
        const old = window.__visualCoreResponse
        Object.assign(bridge, { renderMotionFrame: async () => stage })
        window.__visualCoreResponse = async (key, ...args) => {
          if (key === 'videoProject.open')
            return {
              project,
              projectPath,
              sessionId: 'build-ui',
              canUndo: false,
              canRedo: false,
            }
          if (key === 'videoProject.previewMedia')
            return {
              path: project.assets.find(
                (a) => a.id === (args[0] as { assetId: string }).assetId,
              )?.path,
              proxy: false,
            }
          if (key === 'files.mediaUrl')
            return {
              url:
                location.origin +
                '/__camera_' +
                (args[0] as { path: string }).path,
            }
          if (
            key === 'videoProject.motionWork' ||
            key === 'videoProject.editRunStatus'
          )
            return null
          return old(key, ...args)
        }
      },
      {
        project: p,
        projectPath: dir,
        stage: 'data:image/png;base64,' + blue.toString('base64'),
      },
    )
    await page.getByTestId('open-folder').click()
    await expect(
      page
        .locator(
          imported
            ? '.monitor-canvas .preview-layer video'
            : '.monitor-canvas .preview-layer img',
        )
        .first(),
    ).toBeVisible()
    const receipts = []
    for (const frame of [0, 6, 12, 15, 21, 27, 18, 3]) {
      const time = Math.ceil((frame / 30) * 100) / 100
      await page.getByLabel('播放位置', { exact: true }).evaluate((el, t) => {
        const input = el as HTMLInputElement
        input.value = String(t)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }, time)
      if (imported)
        await expect(
          page.locator(
            '.monitor-canvas [data-preview-active=true] .layer-status',
          ),
        ).toHaveCount(0)
      if (!imported && frame >= 15)
        await expect(
          page.locator('.motion-under-pip .motion-image img'),
        ).toBeVisible()
      const png = join(dir, 'preview-' + frame + '.png')
      await page.locator('.monitor-viewport').screenshot({ path: png })
      const pixels = ffmpeg(
        '-i',
        png,
        '-vf',
        'scale=360:360',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        '-',
      )
      if (backdrop === 'blur' && frame === 0) {
        const pixel = (180 * 360 + 4) * 3 + 1
        expect(Math.abs(pixels[pixel]! - movie[pixel]!)).toBeLessThan(22)
      }
      if (imported) {
        const blueCorner = (320 * 360 + 24) * 3 + 2
        expect(pixels[blueCorner]).toBeGreaterThan(180)
        expect(movie[frame * 360 * 360 * 3 + blueCorner]).toBeGreaterThan(180)
      }
      const screen = marker(pixels)
      const video = marker(
        movie.subarray(frame * 360 * 360 * 3, (frame + 1) * 360 * 360 * 3),
      )
      receipts.push({
        frame,
        monitorMarker: screen,
        exportMarker: video,
        errorPx: Math.hypot(screen[0]! - video[0]!, screen[1]! - video[1]!),
      })
      expect(
        Math.hypot(screen[0]! - video[0]!, screen[1]! - video[1]!),
        `frame ${frame} screen=${screen} export=${video}`,
      ).toBeLessThan(2.5)
    }
    await writeFile(
      join(dir, 'frame-parity.json'),
      JSON.stringify(receipts, null, 2),
    )
  })
