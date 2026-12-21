const { resolve, join } = require('node:path'),
  fs = require('node:fs'),
  dir = resolve('desktop'),
  { _electron } = require(dir + '/node_modules/playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const tmp = fs.mkdtempSync(require('node:os').tmpdir() + '/ml-electron-'),
    data = join(tmp, 'state')
  fs.mkdirSync(data)
  fs.writeFileSync(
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
    cwd: dir,
    args: [
      '.',
      '-ApplePersistenceIgnoreState',
      'YES',
      '--user-data-dir=' + join(tmp, 'profile'),
    ],
    env,
  })
  try {
    const p = await app.firstWindow()
    p.setDefaultTimeout(9000)
    const errors = [],
      videos = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (r.url().includes('.mp4')) videos.push(r.url())
    })
    await p.context().setOffline(true)
    const group = p.getByTestId('topbar-utility-group')
    await p.waitForTimeout(2000)

    await group.waitFor()
    if (await p.getByText('跳过指引').isVisible())
      await p.getByText('跳过指引').click()
    videos.length = 0
    const open = async () => {
      await group.getByRole('button', { name: /动效/ }).click()
      await p.waitForSelector('.preview .motion-surface[data-rendered-id]')
    }
    await open()
    await p.mouse.move(0, 0)
    if (process.argv.includes('--ports')) {
      p.setDefaultTimeout(45000)
      for (const id of ['A5', 'L3', 'V15', 'L27', 'L15']) {
        await p.getByTestId('motion-style-search').fill(id)
        const canvas = p.locator(
          '.preview .motion-surface[data-rendered-id="' + id + '"]',
        )
        await canvas.waitFor()
        const initial = await canvas.evaluate((c) => c.dataset.renderedFrame)
        await p.waitForFunction(
          (data) =>
            document.querySelector('.preview .motion-surface').dataset
              .renderedFrame !== data,
          initial,
        )
        await canvas.screenshot({
          path: 'dist/motion-ports/app-acceptance/' + id + '.png',
        })
        console.log('gallery', id)
      }
      const saved = join(tmp, 'L15.zip')
      await app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = async (_owner, opts) => ({
          canceled: opts.defaultPath !== 'L15.zip',
          filePath,
        })
      }, saved)
      await p.getByText('下载源码', { exact: true }).click()
      for (let i = 0; i < 120; i++) {
        if (fs.existsSync(saved)) {
          const fd = fs.openSync(saved, 'r')
          const tail = Buffer.alloc(22)
          const size = fs.fstatSync(fd).size
          if (size >= 22) fs.readSync(fd, tail, 0, 22, size - 22)
          fs.closeSync(fd)
          if (tail.readUInt32LE() === 0x06054b50) break
        }
        await p.waitForTimeout(500)
      }
      assert.ok(fs.existsSync(saved), 'L15 download timed out')
      const run = require('node:child_process').execFileSync
      run('unzip', ['-tq', saved])
      assert.match(
        run('unzip', ['-Z1', saved], { encoding: 'utf8' }),
        /L15\/manifest.json/,
      )
      assert.deepEqual(errors, [])
      assert.deepEqual(videos, [])
      console.log('zip OK')
      return
    }
    await p.screenshot({ path: 'dist/motion-library/electron.png' })
    const rows = []
    for (const { id } of JSON.parse(
      fs.readFileSync('dist/motion-library/index.json'),
    )) {
      const start = Date.now()
      await p.getByTestId('motion-style-search').fill(id)
      await p.waitForFunction(
        (id) =>
          document.querySelector('.preview .motion-surface')?.dataset
            .renderedId === id,
        id,
      )
      rows.push({ id, ms: Date.now() - start })
      if (rows.length % 100 === 0) console.log(rows.length)
    }
    await p.getByTestId('motion-style-search').fill('M1')
    await p.waitForSelector('.preview .motion-surface[data-rendered-id=M1]')
    const saved = join(tmp, 'M1.draw.js')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async (_owner, opts) => ({
        canceled: opts.defaultPath !== 'M1.draw.js',
        filePath,
      })
    }, saved)
    await p.getByText('下载源码', { exact: true }).click()
    for (let i = 0; i < 80 && !fs.existsSync(saved); i++)
      await p.waitForTimeout(50)
    const source = JSON.parse(fs.readFileSync('dist/motion-library/M1.json'))
      .scene.objects[0].draw
    assert.equal(
      fs.readFileSync(saved, 'utf8').split('\n').slice(1).join('\n'),
      source.split('\n').slice(1).join('\n'),
    )
    await app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = async () => ({ canceled: true })
    })
    assert.equal(
      await p.evaluate(() => window.emperor.saveDrawSource('IH1')),
      false,
    )
    await assert.rejects(
      p.evaluate(() => window.emperor.saveDrawSource('../M1')),
    )
    await p.getByText('X29 ·', { exact: false }).first().click()
    await p.waitForSelector('.preview .motion-surface[data-rendered-id=X29]')
    await p.getByTestId('motion-style-apply').click()
    await p.waitForSelector('.preview .motion-surface', { state: 'detached' })
    await p.getByTestId('editor-theme-toggle').click()
    await open()
    await p.waitForSelector('.preview .motion-surface[data-rendered-id=X29]')
    await p.screenshot({ path: 'dist/motion-library/electron-theme.png' })
    const p95 = rows.map((x) => x.ms).sort((a, b) => a - b)[
      Math.ceil(0.95 * rows.length) - 1
    ]
    console.log({ p95, errors, videos })
    fs.writeFileSync(
      'dist/motion-library/electron-report.json',
      JSON.stringify({
        rows,
        p95,
        errors,
        videos,
        offline: true,
        sourceSave: 'M1',
        cancel: true,
        invalidRejected: true,
        variant: 'X29',
      }),
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(videos, [])
  } finally {
    await app.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})()
