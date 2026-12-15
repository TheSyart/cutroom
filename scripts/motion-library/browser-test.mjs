import { chromium } from '../../desktop/node_modules/playwright/index.mjs'
import { pilot } from './library.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  await p.goto('http://127.0.0.1:18373/')
  await p.waitForSelector('section button')
  await p.hover('section button:first-child')
  await p.waitForFunction(
    () => document.querySelector('section video')?.currentTime > 0,
  )
  await p.click('#theme')
  await p.screenshot({ path: '/tmp/mlbrowser.jpg' })
  for (const id of pilot) {
    await p.fill('input', id)
    await p.waitForFunction(
      (id) =>
        document.querySelector('h2').textContent.startsWith(id + ' ·') &&
        document.querySelector('#player').currentTime > 0,
      id,
      { timeout: 4500 },
    )
    assert.equal(await p.locator('#player').evaluate((v) => v.videoWidth), 1920)
  }
  await p.fill('input', 'M1')
  await p.click('nav button:last-child')
  assert.match(await p.textContent('h2'), /^X29/)
  await p.setViewportSize({ width: 390, height: 844 })
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390))
  console.log('16/16 played, variants, hover and narrow layout OK')
} finally {
  await browser.close()
}
