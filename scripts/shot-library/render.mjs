import { buildSync } from 'esbuild'
import { chromium } from '../../desktop/node_modules/playwright/index.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { allShots as shots } from './catalog.mjs'
const bundle = buildSync({
  stdin: {
    contents:
      "export {studio} from './studio.mjs'; export {drawStudy} from './flat.mjs'",
    resolveDir: resolve('scripts/shot-library'),
  },
  format: 'iife',
  globalName: 'white',
  bundle: true,
  write: false,
}).outputFiles[0].text
const out = resolve(process.env.SHOT_OUTPUT ?? 'dist/shot-library')
const still = process.argv.includes('--stills')
const shortlist = process.argv.slice(2).filter((k) => k.startsWith('CAM'))
const size = still ? [768, 432] : [1280, 720]
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  ...(process.env.SHOT_CHROME ? { channel: 'chrome' } : {}),
  args: [
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--enable-unsafe-swiftshader',
    '--disable-gpu-watchdog',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
})
try {
  for (const shot of shots) {
    const { id } = shot
    if (shortlist.length && !shortlist.includes(id)) continue
    const page = await browser.newPage({
      offline: true,
      viewport: { width: size[0], height: size[1] },
    })
    try {
      await page.setContent(
        '<canvas width="' + size[0] + '" height="' + size[1] + '"></canvas>',
      )
      await page.addScriptTag({ content: bundle })
      await page.evaluate(
        ({ id, spatial }) => {
          const canvas = document.querySelector('canvas'),
            frame = spatial
              ? window.white.studio(canvas, id)
              : (p) => window.white.drawStudy(canvas.getContext('2d'), id, p)
          window.snap = (p) => {
            frame(p)
            return canvas.toDataURL('image/jpeg', 0.973).split(',')[1]
          }
        },
        { id, spatial: shot.spatial },
      )
      const capture = async (t) =>
        Buffer.from(await page.evaluate((p) => window.snap(p), t), 'base64')
      const cover = !shot.spatial
        ? { CAM16: 75, CAM17: 88, CAM18: 81, CAM19: 60 }[id] / 119
        : id === 'CAM12' || id === 'CAM14'
          ? 0.66
          : id === 'CAM13'
            ? 0.16
            : id === 'CAM08'
              ? 0.29
              : id === 'CAM02'
                ? 0.77
                : id === 'CAM03'
                  ? 0.83
                  : id === 'CAM09'
                    ? 0.93
                    : 0.47
      const poster = await capture(cover)
      writeFileSync(join(out, id + '.jpg'), poster)
      if (still) {
        for (const i of [0, 1, 2])
          writeFileSync(join(out, id + '-' + i + '.jpg'), await capture(i / 2))
      } else {
        const ff = spawn(
          'ffmpeg',
          [
            '-v',
            'error',
            '-y',
            '-f',
            'image2pipe',
            '-vcodec',
            'mjpeg',
            '-r',
            '30',
            '-i',
            '-',
            '-an',
            '-vf',
            'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
            '-colorspace',
            'bt709',
            '-color_primaries',
            'bt709',
            '-color_trc',
            'bt709',
            '-c:v',
            'libx264',
            '-threads',
            '4',
            '-crf',
            '18',
            '-preset',
            'fast',
            '-g',
            '30',
            '-movflags',
            '+faststart',
            join(out, id + '.mp4'),
          ],
          { stdio: ['pipe', 'ignore', 'inherit'] },
        )
        const done = once(ff, 'exit')
        for (let f = 0; f < 150; f++)
          if (!ff.stdin.write(await capture(f / 149)))
            await once(ff.stdin, 'drain')
        ff.stdin.end()
        if ((await done)[0]) throw Error('ffmpeg failed for ' + id)
      }
      if (!poster.equals(await capture(cover)))
        throw Error('Non-deterministic camera sample ' + id)
      console.log(id, shot.name)
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}
