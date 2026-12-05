import assert from 'node:assert/strict'
import { openRootPlayer } from './project-actions.ts'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron } from 'playwright-core'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const [phase, input] = process.argv.slice(2)
assert.ok(
  ['before', 'after'].includes(phase) && input,
  'Supply before|after and a spoken-word Cutroom project',
)
const output =
  process.env.CUTROOM_ACCEPTANCE_OUTPUT ||
  join(desktop, 'out-e2e/agent-workbench', phase)
await mkdir(output, { recursive: true })
const temp = await mkdtemp(join(tmpdir(), 'cutroom-workbench-check-'))
const data = join(temp, 'state')
const fixture = join(temp, '口播剪辑')
const measurements = []
await mkdir(data)
await cp(resolve(input), fixture, { recursive: true })
const timelineFile = join(fixture, 'timeline.json')
const project = JSON.parse(await readFile(timelineFile, 'utf8'))
project.name = '从零实现 Agent · 工具调用与原声同步｜第七期课程剪辑工程'
await writeFile(timelineFile, JSON.stringify(project))
await writeFile(
  join(data, 'model_config.json'),
  JSON.stringify({
    schemaVersion: 2,
    activeModelId: 'ui-test',
    models: [
      {
        entryId: 'ui-test',
        provider: 'deepseek',
        protocol: 'openai',
        modelId: 'deepseek-chat',
        displayName: '验收模型',
        apiBase: 'http://127.0.0.1:1/v1',
        apiKey: 'local-fixture',
        contextWindowTokens: 128000,
        maxTokens: 4096,
        reasoningEffort: null,
      },
    ],
  }),
)
const env = {
  ...process.env,
  CUTROOM_DATA_DIR: data,
  VIDEO_EDIT_AGENT_DATA_DIR: data,
  EMPEROR_CONFIG_DIR: data,
  VIDEO_EDIT_AGENT_LEGACY_MODEL_HOME: '',
}
delete env.ELECTRON_RUN_AS_NODE
const app = await _electron.launch({
  cwd: desktop,
  args: ['.', '--user-data-dir=' + join(temp, 'profile')],
  env,
})
try {
  const page = await app.firstWindow()
  page.setDefaultTimeout(10000)
  const frame = () =>
    page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    )
  const snap = async (name) => {
    await frame()
    await page.screenshot({ path: join(output, name + '.png') })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByTestId('open-folder').waitFor()
  await snap('home-dark')
  await page.getByTestId('editor-theme-toggle').click()
  await snap('home-light')
  await page.getByTestId('editor-theme-toggle').click()
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
  }, fixture)
  await page.getByTestId('open-folder').click()
  await page.getByTestId('editor-stage').waitFor()
  await openRootPlayer(page)
  await page.waitForFunction(
    () =>
      !!document.querySelector('[data-preview-active="true"] video')
        ?.videoWidth,
  )
  const scrubber = page.getByRole('slider', { name: '播放位置' })
  await scrubber.evaluate((el) => {
    el.value = String(Math.min(4.9, Number(el.max)))
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-preview-active=true] video')].some(
      (v) => v.readyState >= 2 && !v.seeking,
    ),
  )
  await page.getByTestId('pip-close').click()
  for (const [w, h, name] of [
    [1440, 900, 'wide'],
    [1100, 700, 'compact'],
    [820, 640, 'narrow'],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await frame()
    if (
      w < 900 &&
      !(await page.locator('[data-testid=editor-agent-only-dock]').isVisible())
    ) {
      await page.getByTestId('editor-agent-toggle').click()
      await frame()
    }
    for (const theme of ['dark', 'light']) {
      if (theme === 'light')
        await page.getByTestId('editor-theme-toggle').click()
      await snap(name + '-' + theme)
      const box = async (selector) => await page.locator(selector).boundingBox()
      const side = await box('[data-testid=editor-agent-only-dock]'),
        tree = await box('[data-testid="editor-stage"]'),
        player = await box('[data-testid=tree-node-root]')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
      measurements.push({ w, h, theme, side, tree, player, overflow })
      if (phase === 'after') {
        assert.equal(overflow, false, 'horizontal page overflow')
        assert.ok(side && tree && player)
        const bottomInset = tree.y + tree.height - side.y - side.height
        assert.ok(
          bottomInset >= 0 && bottomInset <= 16,
          'composer sits near the stage bottom',
        )
        assert.ok(
          Math.abs(side.x + side.width / 2 - (tree.x + tree.width / 2)) < 2,
          'composer is centered on the tree',
        )
        assert.ok(
          side.width <= tree.width && tree.width >= w - 24,
          'tree uses available stage width',
        )
      }
      if (theme === 'light')
        await page.getByTestId('editor-theme-toggle').click()
    }
  }
  if (phase === 'after') {
    await page.setViewportSize({ width: 1440, height: 900 })
    const toggle = page.getByTestId('editor-agent-toggle')
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
    await toggle.click()
    await frame()
    const picker = page.getByTestId('model-trigger')
    await picker.click()
    const choice = page
      .getByTestId('motion-pane')
      .locator('[data-motion-option]:not(.is-active)')
      .first()
    const value = await choice.getAttribute('data-motion-option')
    assert.ok(value)
    await choice.focus()
    await page.keyboard.press('Enter')
    const selected = page
      .getByTestId('motion-pane')
      .locator(`[data-motion-option="${value}"].is-active`)
    await selected.waitFor()
    await page.keyboard.press('Escape')
    const tree = page.getByTestId('tree-canvas-viewport')
    const width = (await tree.boundingBox()).width
    await toggle.click()
    await frame()
    assert.equal(
      (await tree.boundingBox()).width,
      width,
      'closing the overlay retains the tree viewport',
    )
  }
  await writeFile(
    join(output, 'layout.json'),
    JSON.stringify(measurements, null, 2),
  )
  console.log(phase, measurements.length, 'states')
} finally {
  await app.close()
  await rm(temp, { recursive: true, force: true })
}
