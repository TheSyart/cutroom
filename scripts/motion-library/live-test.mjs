import { chromium } from '../../desktop/node_modules/playwright/index.mjs'
import { pilot } from './library.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage()
  const errors = [],
    mp4 = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.url().includes('.mp4')) mp4.push(r.url())
  })
  await p.goto('http://127.0.0.1:18373/live.html')
  await p.waitForSelector('iframe[data-frame]', { timeout: 5000 }).catch(() => {
    throw Error(JSON.stringify(errors.slice(0, 2)))
  })
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : pilot) {
    const start = Date.now()
    await p.fill('input', id)
    const frame = p.frameLocator('iframe')
    await frame.locator('#art' + id + ' canvas').waitFor({ timeout: 3500 })
    const first = Date.now() - start
    const result = await p.evaluate(async () => {
      const seen = new Set()
      const end = performance.now() + 1200
      while (performance.now() < end) {
        seen.add(document.querySelector('iframe').dataset.frame)
        await new Promise(requestAnimationFrame)
      }
      return seen.size
    })
    console.log(id, first, result)
    assert.ok(result > 1)
    if (id === 'M25') {
      await p.click('#sound')
      await p.waitForTimeout(1200)
      console.log(
        'sync ms',
        await p.evaluate(
          () =>
            1000 *
            (document.querySelector('audio').currentTime -
              Number(document.querySelector('iframe').dataset.frame) / 30),
        ),
      )
    }
  }
  await p.click('#toggle')
  await p.locator('#zoom').fill('1.15')
  await p.waitForTimeout(250)
  await p.screenshot({ path: '/tmp/live.jpg' })
  assert.deepEqual(mp4, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
