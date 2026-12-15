// Play the same local file on Chrome's media clock while measuring the
// decoded signal upstream of a silent output. This checks transport only.
import { chromium } from '@playwright/test'
import {
  readFileSync,
  writeFileSync,
  openSync,
  readSync,
  closeSync,
  statSync,
} from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
const [file, dir] = process.argv.slice(2)
if (!file || !dir) throw Error('review-playback.mjs FILE COVERAGE_DIRECTORY')
const m = JSON.parse(readFileSync(join(dir, 'coverage.json'), 'utf8'))
if (createHash('sha256').update(readFileSync(file)).digest('hex') !== m.sha256)
  throw Error('wrong film')
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await b.newPage()
  // file:// is opaque to Web Audio in Chromium. Intercept both requests
  // locally in Playwright, so the media and document have the same origin.
  await p.route('**/*', async (route) => {
    const url = route.request().url()
    if (url === 'http://cutroom.invalid/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<video preload="auto" src="/film"></video>',
      })
    if (url !== 'http://cutroom.invalid/film') return route.abort()
    const size = statSync(file).size
    const m = route
      .request()
      .headers()
      .range?.match(/^bytes=(\d+)-(\d*)$/)
    const start = Number(m?.[1] ?? 0),
      end = Math.min(
        Number(m?.[2] || size - 1),
        start + 4 * 1024 * 1024 - 1,
        size - 1,
      )
    if (start > end) return route.fulfill({ status: 416 })
    const buf = Buffer.alloc(end - start + 1),
      fd = openSync(file, 'r')
    try {
      if (readSync(fd, buf, 0, buf.length, start) !== buf.length)
        throw Error('Short media read')
    } finally {
      closeSync(fd)
    }
    await route.fulfill({
      status: 206,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Type': 'video/mp4',
      },
      body: buf,
    })
  })
  await p.goto('http://cutroom.invalid/')

  await p.waitForFunction(
    () => document.querySelector('video')?.readyState >= 2,
  )
  const result = await p.evaluate(async (windows) => {
    const v = document.querySelector('video')
    v.pause()
    v.currentTime = 0
    v.playbackRate = 1
    const ctx = new AudioContext(),
      source = ctx.createMediaElementSource(v),
      meter = ctx.createAnalyser(),
      silent = ctx.createGain()
    silent.gain.value = 0
    source.connect(meter).connect(silent).connect(ctx.destination)
    await ctx.resume()
    const samples = new Float32Array(meter.fftSize)
    const spans = windows.map(({ start, end }) => ({
      start,
      end,
      frames: 0,
      audible: 0,
      peak: 0,
    }))
    let maxSkew = 0
    function sample(now, meta) {
      const s = spans.find(
        (x) => x.start <= meta.mediaTime && x.end > meta.mediaTime,
      )
      if (s) {
        s.frames++
        meter.getFloatTimeDomainData(samples)
        let peak = 0
        for (const n of samples) peak = Math.max(peak, Math.abs(n))
        if (peak > 0.002) s.audible++
        s.peak = Math.max(s.peak, peak)
        maxSkew = Math.max(maxSkew, Math.abs(v.currentTime - meta.mediaTime))
      }
      v.requestVideoFrameCallback(sample)
    }
    v.requestVideoFrameCallback(sample)
    const t = performance.now()
    const done = new Promise((resolve, reject) => {
      v.onended = resolve
      setTimeout(() => reject(Error('timeout')), v.duration * 1000 + 30000)
    })
    await v.play()
    await done
    return {
      duration: v.duration,
      seconds: (performance.now() - t) / 1000,
      rate: v.playbackRate,
      ended: v.ended,
      spans,
      maxSkew,
      dropped: v.getVideoPlaybackQuality().droppedVideoFrames,
    }
  }, m.windows)

  writeFileSync(
    join(dir, 'native-meter.json'),
    JSON.stringify({ sha256: m.sha256, ...result }, null, 2),
  )
  if (
    !result.ended ||
    result.rate !== 1 ||
    Math.abs(result.duration - m.duration) > 0.1 ||
    !result.spans.some((s) => s.audible) ||
    result.spans.some((s) => !s.frames)
  )
    throw Error('Incomplete video playback')
  console.log(
    result.spans.filter((s) => !s.audible).map((s) => [s.start, s.end]),
  )
} finally {
  await b.close()
}
