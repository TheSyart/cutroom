// Exercise the built Electron UI, local CLI protocol and actual project persistence.
// Usage: node desktop/tests/electron/editing/shot-library.mjs <self-contained project> [evidence dir]
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { resolve, join, dirname, basename } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { allShots as shots } from '../../../../scripts/shot-library/catalog.mjs'
const here = dirname(fileURLToPath(import.meta.url))
const desktop = resolve(here, '../../..')
const require = createRequire(import.meta.url)
const { _electron, expect } = require('@playwright/test')
if (!process.argv[2])
  throw Error('Provide the folder of a self-contained Cutroom test project')
const source = fs.realpathSync(process.argv[2])
const qa = resolve(process.argv[3] ?? join(desktop, 'out-e2e', 'shot-library'))
const original = JSON.parse(
  fs.readFileSync(join(source, 'timeline.json'), 'utf8'),
)
// Copy only relative media used in the fixture. No session history, live credentials or linked sources.
const files = ['timeline.json', '.cutroom/project.json']
for (const asset of original.assets) {
  if (asset.linkedSource || asset.path !== 'assets/' + basename(asset.path))
    throw Error('Fixture must use self-contained project assets')
  files.push(asset.path)
}
for (const file of files) {
  const path = join(source, file)
  if (fs.realpathSync(path) !== path || !fs.statSync(path).isFile())
    throw Error('Expected a local regular file in fixture')
}
fs.mkdirSync(qa, { recursive: true })
const tmp = fs.realpathSync(
    fs.mkdtempSync(join(tmpdir(), 'cutroom-shot-test-')),
  ),
  state = tmp + '/data',
  target = tmp + '/project'
let app, page
const screen = (name) =>
  page.screenshot({ path: qa + '/客户端-' + name + '.jpg', quality: 91 })
try {
  fs.mkdirSync(state)
  for (const file of files) {
    const dest = join(target, file)
    fs.mkdirSync(dirname(dest), { recursive: true })
    fs.copyFileSync(join(source, file), dest)
  }
  const errors = [],
    film = []
  const prompt = '用这个镜头展示我的产品'
  const home = tmp + '/home',
    bin = home + '/.local/bin'
  fs.mkdirSync(bin, { recursive: true })
  fs.writeFileSync(
    join(bin, 'package.json'),
    JSON.stringify({ type: 'module' }),
  )
  fs.writeFileSync(
    bin + '/claude',
    '#!' +
      process.execPath +
      '\n' +
      fs.readFileSync(join(here, 'shot-receiver.mjs'), 'utf8'),
    { mode: 0o755 },
  )
  fs.writeFileSync(
    state + '/model_config.json',
    JSON.stringify({
      schemaVersion: 2,
      activeModelId: 'local',
      models: [
        {
          entryId: 'local',
          provider: 'claude_code',
          protocol: 'cli-bridge',
          authMode: 'external_cli',
          modelId: 'sonnet',
          displayName: '本地验收',
          apiBase: 'cli://claude-code',
          apiKey: null,
          cliBridge: { cli: 'claude_code', slug: 'sonnet' },
          contextWindowTokens: 200000,
          maxTokens: 16000,
          reasoningEffort: null,
        },
      ],
    }),
  )
  const env = {
    LANG: process.env.LANG,
    TMPDIR: process.env.TMPDIR,
    HOME: home,
    CLAUDE_CONFIG_DIR: home + '/.claude',
    CUTROOM_SHOT_TEST_ROOT: tmp,
    PATH: bin + ':/usr/bin:/bin',
    CUTROOM_DATA_DIR: state,
    VIDEO_EDIT_AGENT_DATA_DIR: state,
    EMPEROR_CONFIG_DIR: state,
    VIDEO_EDIT_AGENT_LEGACY_MODEL_HOME: '',
  }
  delete env.ELECTRON_RUN_AS_NODE
  app = await _electron.launch({
    executablePath: require('electron'),
    cwd: desktop,
    timeout: 18000,
    args: [
      '.',
      '-ApplePersistenceIgnoreState',
      'YES',
      '--user-data-dir=' + tmp + '/profile',
    ],
    env,
  })
  page = await app.firstWindow({ timeout: 17000 })

  const hash = (o) =>
    createHash('sha256').update(JSON.stringify(o)).digest('hex')
  const read = () =>
    JSON.parse(fs.readFileSync(target + '/timeline.json', 'utf8'))
  function identity() {
    const p = read()
    return {
      revision: p.revision,
      media: p.assets.length,
      scenes: p.motionScenes?.length ?? 0,
      hash: hash([
        p.assets.map((a) => [a.id, a.path]),
        p.motionScenes,
        p.cameraClips,
        p.clips,
        p.subtitles,
        p.tracks,
        p.narrationBindings,
      ]),
    }
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const meta = page.getByTestId('topbar-utility-group')
  const work = async () => {
    page.setDefaultTimeout(6200)
    page.on('pageerror', (err) => errors.push(String(err).slice(0, 240)))
    await page.setViewportSize({ width: 1440, height: 920 })
    await meta.waitFor()
    await button('跳过指引')
      .click({ timeout: 1700 })
      .catch(() => {})
    await page
      .getByRole('button', { name: /暂不安装/ })
      .click({ timeout: 1900 })
      .catch(() => {})
    await button('跳过指引')
      .click({ timeout: 450 })
      .catch(() => {})
    await app.evaluate(({ dialog }, selected) => {
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [selected],
      })
    }, target)
    await button('打开已有文件夹').click()
    const editor = page.locator('.ProseMirror[contenteditable=true]').first()
    await editor.waitFor()
    const before = identity()
    assert.equal(before.revision, original.revision)
    await editor.fill(prompt)
    await meta.getByRole('button', { name: /创作库/ }).click()
    // Workspace grants use a different host. Glass samples the underlying
    // media to paint controls, so the frame must be canvas-readable too.
    if (original.assets.some((a) => ['image', 'video'].includes(a.kind))) {
      await button('素材').click()
      const visual = page
        .locator(
          '.cr-creative .resource-preview :is(img,video)[src^="app://workspace-media/"]',
        )
        .first()
      await visual.waitFor()
      assert.equal(await visual.getAttribute('crossorigin'), 'anonymous')
      await expect
        .poll(() =>
          visual.evaluate((el) => {
            if (el instanceof HTMLVideoElement) {
              el.preload = 'auto'
              if (el.readyState < 2) return false
            } else if (!el.naturalWidth) return false
            const ctx = document.createElement('canvas').getContext('2d')
            ctx.drawImage(el, 0, 0, 1, 1)
            return ctx.getImageData(0, 0, 1, 1).data.length === 4
          }),
        )
        .toBe(true)
    }
    await button('镜头').click()
    await page.getByRole('searchbox', { name: '搜索创作库' }).waitFor()
    const video = page.locator('.shot-screen video')
    await expect
      .poll(() => video.evaluate((v) => v.readyState))
      .toBeGreaterThan(1)
    await screen('镜头库')
    const counts = () => page.locator('.cr-creative .card[data-id]').count()
    const query = page.getByRole('searchbox', { name: '搜索创作库' })
    const dial = page.locator('.cr-creative')
    const checkHandoffContrast = async () => {
      const action = button('交给 Agent 改写')
      await action.waitFor()
      // A glass host can report a transparent CSS background. Read the
      // composed control, excluding its curved edges and highlights.
      const png = await action.screenshot({ animations: 'disabled' })
      const contrast = await app.evaluate(({ nativeImage }, data) => {
        const image = nativeImage.createFromBuffer(Buffer.from(data, 'base64'))
        const { width, height } = image.getSize()
        const pixels = image.toBitmap()
        const levels = []
        const channel = (value) => {
          const c = value / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }
        for (let y = Math.floor(0.25 * height); y < height * 0.75; y++)
          for (let x = Math.floor(0.25 * width); x < width * 0.75; x++) {
            const i = (y * width + x) * 4
            levels.push(
              0.2126 * channel(pixels[i + 2]) +
                0.7152 * channel(pixels[i + 1]) +
                0.0722 * channel(pixels[i]),
            )
          }
        levels.sort((x, y) => x - y)
        const low = levels[Math.floor(levels.length * 0.01)]
        const high = levels[Math.floor(levels.length * 0.99)]
        return { ratio: (high + 0.05) / (low + 0.05), low, high }
      }, png.toString('base64'))
      assert.ok(contrast.ratio >= 4.5, JSON.stringify(contrast))
      console.log('Handoff contrast', JSON.stringify(contrast))
    }
    await checkHandoffContrast()
    const waitAt = async (id, sec) => {
      await page.waitForFunction(
        ([id, sec]) => {
          const el = document.querySelector('.shot-screen video')
          return (
            el &&
            el.currentSrc.endsWith(id + '.mp4') &&
            el.readyState >= 2 &&
            !el.seeking &&
            Math.abs(el.currentTime - sec) < 0.12
          )
        },
        [id, sec],
      )
    }
    await expect.poll(counts).toBe(19)
    const slider = page.getByRole('slider', { name: '预览进度' })
    const seek = async (value) =>
      slider.evaluate((el, x) => {
        el.value = String(x)
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
    const choice = (id) =>
      page.locator('.cr-creative .card[data-id="' + id + '"]')
    await choice('CAM05').hover()
    await expect(choice('CAM05').locator('video')).toBeVisible()
    await page.waitForFunction(
      () =>
        document.querySelector('.cr-creative .thumb video')?.currentTime > 0.08,
    )
    await page.mouse.move(8, 8)
    await expect(page.locator('.cr-creative .thumb video')).toHaveCount(0)
    const facet = async (name, label) => {
      await dial.getByRole('button', { name, exact: true }).click()
      await page.getByRole('menuitem', { name: label, exact: true }).click()
    }
    await button('载体').click()
    await expect(dial.getByRole('menuitem').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button('载体')).toBeFocused()
    await expect(dial.getByRole('menu')).toHaveCount(0)
    await facet('载体', '三维 / 实拍')
    assert.equal(await counts(), 15)
    await facet('载体', '跨镜转场')
    assert.equal(await counts(), 2)
    await facet('手法', '匹配剪辑')
    await facet('表达目的', '建立联系')
    assert.equal(await counts(), 1)
    await choice('CAM18').click()
    await screen('匹配剪辑')
    await query.fill('qxyzneverfound')
    await button('清除筛选').click()
    await button('镜头').click()
    await expect.poll(counts).toBe(19)
    for (const s of shots) {
      await choice(s.id).click()
      await page.mouse.move(8, 8)
      await page.waitForFunction((id) => {
        const el = document.querySelector('.shot-screen video')
        return (
          el &&
          el.currentSrc.endsWith(id + '.mp4') &&
          el.videoWidth === 1280 &&
          !el.paused &&
          el.currentTime > 0.05
        )
      }, s.id)
      await dial.getByRole('button', { name: '暂停', exact: true }).click()
      await seek(0.64)
      await waitAt(s.id, 3.2)
      const snap = await video.evaluate((v) => ({
        url: v.currentSrc,
        paused: v.paused,
        at: v.currentTime,
        duration: v.duration,
        width: v.videoWidth,
        height: v.videoHeight,
      }))
      assert.equal(snap.duration, 5)
      assert.equal(snap.paused, true)
      await expect(dial.locator('aside')).toContainText(s.move)
      await expect(page.getByTestId('shot-diagram')).toHaveCount(
        s.spatial ? 1 : 0,
      )
      film.push({ name: s.name, ...snap })
      if (s.id === 'CAM11') await screen('倒跟')
    }
    await choice('CAM01').click()
    await button('轨迹').click()
    await expect(page.getByTestId('shot-diagram')).toHaveCount(0)
    await button('轨迹').click()
    await button('放大').click()
    await screen('放大')
    await page.keyboard.press('Escape')
    await expect(button('放大')).toBeVisible()
    await query.fill('orbit')
    await expect(choice('CAM08')).toHaveCount(1)
    await button('交给 Agent 改写').click()
    const chip = page.getByTestId('pinned-shot-CAM08')
    await chip.waitFor()
    assert.equal(await editor.innerText(), prompt)
    assert.equal(
      await editor.evaluate((e) => e === document.activeElement),
      true,
    )
    assert.deepEqual(identity(), before)
    assert.equal(fs.existsSync(tmp + '/test-received.json'), false)
    await screen('暂选')
    await chip.click()
    await expect(chip).toHaveCount(0)
    assert.deepEqual(identity(), before)
    await page.getByTestId('editor-theme-toggle').click()
    await meta.getByRole('button', { name: /创作库/ }).click()
    await button('镜头').click()
    await query.waitFor()
    await expect
      .poll(() => video.evaluate((v) => v.currentTime))
      .toBeGreaterThan(0.42)
    await checkHandoffContrast()
    await screen('亮色')
    await page.setViewportSize({ width: 700, height: 790 })
    await choice('CAM08').click()
    await expect(button('列表')).toBeVisible()
    await screen('窄窗口')
    await button('列表').click()
    await expect(choice('CAM02')).toBeVisible()
    await page.setViewportSize({ width: 1440, height: 920 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await choice('CAM08').click()
    await page.mouse.move(8, 8)
    await expect.poll(() => video.evaluate((v) => v.paused)).toBe(true)
    await button('重播').click()
    await expect
      .poll(() => video.evaluate((v) => v.currentTime))
      .toBeGreaterThan(0.09)
    await button('交给 Agent 改写').click()
    await chip.waitFor()
    await meta.getByRole('button', { name: /创作库/ }).click()
    await button('动效').click()
    await button('浏览系列').click()
    const input = page.getByTestId('motion-style-search')
    await input.waitFor()
    await expect(page.getByTestId('motion-style-count')).toContainText(
      '376 / 376',
    )
    for (const [id, frame, len] of [
      ['EV1', 148, 270],
      ['EV2', 332, 360],
    ]) {
      await input.fill(id)
      await page.waitForSelector(
        '.preview canvas[data-rendered-id="' + id + '"]',
      )
      assert.equal(await slider.getAttribute('max'), String(len - 1))
      await seek(frame)
      await page.waitForSelector(
        '.preview canvas[data-rendered-frame="' + frame + '"]',
      )
      await expect(page.getByTestId('motion-style-apply')).toContainText(
        '交给 Agent',
      )
      await screen(id)
      await page
        .locator('.preview canvas')
        .screenshot({ path: qa + '/客户端-' + id + '画面.png' })
    }
    await page.getByTestId('motion-style-apply').click()
    const motion = page.getByTestId('pinned-motion-style-EV2')
    await motion.waitFor()
    await motion.click()
    await expect(motion).toHaveCount(0)
    assert.deepEqual(identity(), before)
    assert.equal(fs.existsSync(tmp + '/test-received.json'), false)
    assert.equal(fs.readFileSync(tmp + '/test-started', 'utf8'), 'local')
    const submit = async (key) => {
      const file = tmp + '/test-' + key + '.json'
      assert.equal(fs.existsSync(file), false)
      await button('发送').click()
      await expect
        .poll(() => fs.existsSync(file), { timeout: 14000 })
        .toBe(true)
      const received = JSON.parse(fs.readFileSync(file, 'utf8'))
      assert.equal(received.utterance, true)
      assert.equal(received.media, false)
      return received.reference
    }
    const reference = await submit('received')
    await expect(chip).toHaveCount(0)
    assert.match(reference, /shot-library\.md#CAM08/)
    assert.doesNotMatch(reference, /Motion references/)
    assert.deepEqual(identity(), before)

    await editor.fill('先比较两个同分模型的价格，再展示预算取舍')
    await meta.getByRole('button', { name: /创作库/ }).click()
    await button('镜头').click()
    await query.fill('CAM01')
    await choice('CAM01').click()
    await button('交给 Agent 改写').click()
    const locked = page.getByTestId('pinned-shot-CAM01')
    await locked.waitFor()
    await meta.getByRole('button', { name: /创作库/ }).click()
    await button('动效').click()
    await button('浏览系列').click()
    for (const id of ['EV1', 'EV2']) {
      await input.fill(id)
      await page.waitForSelector(
        '.preview canvas[data-rendered-id="' + id + '"]',
      )
      await page.getByTestId('motion-style-toggle-combo').click()
    }
    const apply = page.getByTestId('motion-style-apply')
    await expect(apply).toContainText('应用组合')
    await apply.click()
    const bars = page.getByTestId('pinned-motion-style-EV1')
    await bars.waitFor()
    await motion.waitFor()
    await screen('组合发送')
    assert.deepEqual(identity(), before)
    const combined = await submit('combined')
    assert.match(combined, /shot-library\.md#CAM01/)
    assert.match(combined, /draw-crafted\/benchmark\.md#EV1/)
    assert.match(combined, /draw-crafted\/benchmark\.md#EV2/)
    assert.match(combined, /for adaptation only/)
    assert.doesNotMatch(combined, /CAM08/)
    for (const ref of [locked, bars, motion]) await expect(ref).toHaveCount(0)
    await editor.fill('这次只听旁白')
    assert.equal(await submit('plain'), '')
    const after = identity()
    assert.deepEqual(after, before)

    assert.deepEqual(errors, [])
    const report = {
      fixture: 'isolated ACP protocol fixture, no editing',
      before,
      after,
      film,
      errors,
      controls: [
        'hover',
        'filter',
        'search',
        'clear',
        'path',
        'pause',
        'replay',
        'scrub',
        'expand',
        'escape',
        'dark',
        'light',
        'narrow',
        'reduced motion',
        'draft',
        'remove',
        'motion',
        'send',
        'combined references',
        'next message without references',
      ],
      message: reference + '\n' + prompt,
      combined,
    }
    fs.writeFileSync(qa + '/客户端验收.json', JSON.stringify(report, null, 2))
    console.log(
      'PASS',
      report.controls.length,
      'controls',
      film.length,
      'videos',
      qa,
    )
  }
  await work()
} catch (error) {
  if (page) await screen('异常').catch(() => {})
  throw error
} finally {
  try {
    await app?.close()
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}
