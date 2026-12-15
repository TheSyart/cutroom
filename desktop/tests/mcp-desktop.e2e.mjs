#!/usr/bin/env node
// Real Electron acceptance for FIX-04: an external MCP client drives Cutroom
// with no approval popup while the desktop window follows the project live.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { _electron } from 'playwright-core'
import process from 'node:process'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const desktop = resolve(import.meta.dirname, '..')
const runRoot = mkdtempSync(join(tmpdir(), 'cutroom-mcp-desktop-'))
const state = join(runRoot, 'state')
const projects = join(runRoot, 'projects')
const receipts = join(runRoot, 'receipts')
execFileSync('mkdir', ['-p', state, projects, receipts])
const receipt = { runRoot, checks: [], errors: [] }
const ok = (name, detail) => {
  receipt.checks.push({ name, ok: true, detail })
  console.log('PASS', name, detail ? JSON.stringify(detail) : '')
}
const save = () => {
  writeFileSync(
    join(receipts, 'receipt.json'),
    JSON.stringify(receipt, null, 2) + '\n',
  )
}
const env = {
  ...process.env,
  CUTROOM_ROOT: resolve(desktop, '..'),
  CUTROOM_DATA_DIR: state,
  CUTROOM_CACHE_DIR: join(runRoot, 'cache'),
  CUTROOM_PROJECTS_DIR: projects,
  EMPEROR_CONFIG_DIR: state,
}
delete env.ELECTRON_RUN_AS_NODE
let app
let client
try {
  app = await _electron.launch({
    cwd: desktop,
    env,
    args: [
      desktop,
      '--user-data-dir=' + join(runRoot, 'chromium'),
      '--js-flags=--expose-gc',
    ],
    timeout: 60_000,
  })
  const page = await app.firstWindow()
  page.setDefaultTimeout(20_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('.app-frame').waitFor({ timeout: 60_000 })
  ok('Electron app frame ready', { url: page.url() })

  // The runtime credential is loopback-only and 0600.
  const runtimePath = join(state, 'runtime', 'mcp-bridge.json')
  let runtime
  for (let i = 0; i < 120; i++) {
    if (existsSync(runtimePath)) {
      runtime = JSON.parse(readFileSync(runtimePath, 'utf8'))
      break
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  if (!runtime) throw new Error('mcp-bridge.json was not written')
  const mode = statSync(runtimePath).mode & 0o777
  if (mode !== 0o600)
    throw new Error('runtime credential mode ' + mode.toString(8))
  if (!/^http:\/\/127\.0\.0\.1:/.test(runtime.url))
    throw new Error('runtime URL is not loopback: ' + runtime.url)
  ok('runtime credential is loopback + 0600', {
    mode: mode.toString(8),
    url: runtime.url,
  })
  receipt.runtime = { url: runtime.url, mode }

  client = new Client({ name: 'MCP Desktop E2E', version: '1.0' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL(runtime.url + '/mcp'), {
      requestInit: { headers: { Authorization: 'Bearer ' + runtime.token } },
    }),
  )
  const call = (name, args) => client.callTool({ name, arguments: args })
  const parse = (result) =>
    JSON.parse(result.content.find((b) => b.type === 'text').text)

  // 1. create with no focused project: no popup, desktop switches by itself.
  const created = parse(
    await call('cutroom_project', { action: 'create', name: 'MCP 直连验收' }),
  )
  const sessionId = created.sessionId
  receipt.sessionId = sessionId
  await page.waitForURL(/\/editor/, { timeout: 20_000 })
  await page.locator('[data-testid="editor-stage"]').waitFor({
    timeout: 30_000,
    state: 'visible',
  })
  await page.getByText('MCP 直连验收', { exact: false }).first().waitFor({
    timeout: 20_000,
  })
  const dialogCount = await page
    .getByText(/允许本次|允许此客户端|授权卡/)
    .count()
  if (dialogCount > 0) throw new Error('an approval dialog is visible')
  ok('create switched the desktop editor with no approval dialog', {
    url: page.url(),
  })
  await page.screenshot({
    path: join(receipts, '01-created.png'),
    animations: 'disabled',
  })

  const settings = await call('video_export_settings', {
    action: 'update',
    brandOutro: false,
  })
  if (settings.isError) throw new Error(JSON.stringify(settings))

  // Collect renderer-side live-sync events.
  await page.evaluate(() => {
    window.__cutroomEvents = []
    window.emperor.onCoreEvent((event) => window.__cutroomEvents.push(event))
  })

  // 2. structure write reaches the project without a prompt.
  const applied = await call('video_structure_apply', {
    ops: [{ op: 'set_thesis', thesis: '外部 Agent 无感直连验收' }],
  })
  if (applied.isError) throw new Error(JSON.stringify(applied))
  const afterApply = await page.evaluate(
    (id) => window.emperor.invokeCore('videoProject.open', { sessionId: id }),
    sessionId,
  )
  if (afterApply.project?.structure?.thesis !== '外部 Agent 无感直连验收')
    throw new Error('structure write missing from desktop state')
  ok('structure write is visible in the desktop project state')

  // 2b. Unified platform tools read the real capability boundary.
  const platforms = parse(await call('platform_list', {}))
  const douyin = platforms.platforms.find(
    (platform) => platform.id === 'douyin',
  )
  if (!douyin) throw new Error('platform_list did not expose douyin')
  if (douyin.capabilities.publish)
    throw new Error('douyin unexpectedly advertises publish')
  const publishBoundary = parse(
    await call('platform_publish', {
      platform: 'douyin',
      videoPath: '/tmp/not-a-real-film.mp4',
      title: '验收成片',
    }),
  )
  if (publishBoundary.published || !publishBoundary.unavailable)
    throw new Error('platform_publish did not report its boundary')
  receipt.platforms = { douyin, publishBoundary }
  ok('platform tools expose authorization and publish boundary', {
    state: douyin.state,
    publish: douyin.capabilities.publish,
    unavailable: publishBoundary.unavailable,
  })

  const skip = page.getByTestId('workspace-tour-skip')
  if (await skip.isVisible()) await skip.click()
  // 2c. The real settings page renders the same registry and reads it back.
  await page.getByRole('button', { name: '设置', exact: true }).click()
  const settingsDialog = page.locator('[data-testid="settings-modal"]')
  await settingsDialog.waitFor({ state: 'visible', timeout: 20_000 })
  await page.getByRole('button', { name: '开放平台', exact: true }).click()
  const platformCard = settingsDialog
    .locator('.ds-settings-card')
    .filter({ hasText: '抖音' })
    .first()
  await platformCard.waitFor({ state: 'visible', timeout: 60_000 })
  const platformText = await platformCard.innerText()
  if (!platformText.includes('官方 CLI') || !platformText.includes('能力边界'))
    throw new Error(
      'settings card is missing the platform rows: ' + platformText,
    )
  if (platformText.includes('未检测到官方 CLI')) {
    if (
      (await platformCard.getByRole('button', { name: '一键安装' }).count()) ===
      0
    )
      throw new Error('missing CLI has no install action')
  } else if (!platformText.includes('已安装 v')) {
    throw new Error('settings card did not read a CLI state: ' + platformText)
  }
  receipt.settingsPlatform = { text: platformText }
  ok('settings platform card reads the registry without an approval dialog', {
    missing: platformText.includes('未检测到官方 CLI'),
  })
  await page.screenshot({
    path: join(receipts, '03-platform-settings.png'),
    animations: 'disabled',
  })
  await page.getByRole('button', { name: '关闭设置' }).click()
  await settingsDialog.waitFor({ state: 'hidden', timeout: 20_000 })

  // 3. 3D scene: 187 frames, a moving piston and a camera move.
  const revision = afterApply.project.revision
  const scene3d = {
    parts: [
      {
        id: 'barrel',
        name: '气缸',
        geometry: { kind: 'cylinder', top: 0.5, bottom: 0.5, height: 2 },
        material: { color: '#70cfff', opacity: 0.25 },
        position: [0, 0, 0],
      },
      {
        id: 'piston',
        name: '活塞',
        geometry: { kind: 'cylinder', top: 0.4, bottom: 0.4, height: 0.4 },
        material: { color: '#e0a060' },
        keyframes: [
          { frame: 0, position: [0, -0.7, 0] },
          { frame: 60, position: [0, 0.6, 0] },
          { frame: 120, position: [0, -0.7, 0] },
          { frame: 186, position: [0, 0.6, 0] },
        ],
      },
    ],
    camera: {
      kind: 'perspective',
      keyframes: [
        { frame: 0, position: [3.2, 2.2, 4.8], lookAt: [0, 0, 0], fov: 40 },
        {
          frame: 186,
          position: [4.6, 2.2, 3.2],
          lookAt: [0, 0, 0],
          fov: 40,
        },
      ],
    },
    lights: [
      { kind: 'ambient', color: '#ffffff', intensity: 1.2 },
      {
        kind: 'directional',
        color: '#fff4e0',
        intensity: 2,
        position: [3, 5, 4],
      },
    ],
  }
  const scene = await call('video_scene3d_edit', {
    sceneId: 'piston-187',
    expectedRevision: revision,
    edit: {
      type: 'create',
      name: '打气筒 187 帧',
      startFrame: 0,
      durationFrames: 187,
      background: '#121110',
      scene3d,
    },
  })
  if (scene.isError) throw new Error(JSON.stringify(scene))
  const readScene = parse(
    await call('video_scene3d_read', { sceneId: 'piston-187', frame: 93 }),
  )
  if (readScene.scene3d?.parts?.length !== 2)
    throw new Error('3D scene readback failed')
  ok('3D scene write/readback through external MCP', {
    revision: readScene.revision,
    parts: readScene.scene3d.parts.length,
  })

  // 4. export 187 frames; live activity and export events must reach the UI.
  const exportPromise = call('video_export', {
    action: 'start',
    filename: 'mcp-187',
    resolutionPreset: '720p',
  })
  let sawCursor = false
  for (let i = 0; i < 200 && !sawCursor; i++) {
    const label = await page
      .locator('.ai-cursor-name')
      .first()
      .textContent()
      .catch(() => null)
    if (label?.includes('MCP Desktop E2E')) sawCursor = true
    else await new Promise((r) => setTimeout(r, 50))
  }
  const exported = parse(await exportPromise)
  if (exported.status !== 'succeeded')
    throw new Error('export failed: ' + JSON.stringify(exported))
  if (!sawCursor) throw new Error('external client cursor never appeared')
  ok('live activity cursor shows the external client', {
    label: 'MCP Desktop E2E 1.0',
  })

  const events = await page.evaluate(() => window.__cutroomEvents)
  receipt.rendererEvents = events.map((event) => event?.event)
  for (const name of [
    'video_agent_activity',
    'video_project_changed',
    'video_export_job',
  ]) {
    if (!events.some((event) => event.event === name))
      throw new Error(
        'renderer missed ' +
          name +
          '; saw ' +
          JSON.stringify(receipt.rendererEvents),
      )
  }
  const progress = events
    .filter((event) => event.event === 'video_export_job')
    .map((event) => event.progress)
  if (!progress.includes(100)) throw new Error('no completed export event')
  ok('renderer received activity, project and export status events', {
    progressSamples: progress.length,
  })
  receipt.export = exported

  // 5. the MP4 decodes with exactly 187 frames at 30 fps.
  if (!existsSync(exported.output.path)) throw new Error('export file missing')
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-count_frames',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=nb_read_frames,r_frame_rate,width,height,codec_name',
        '-of',
        'json',
        exported.output.path,
      ],
      { encoding: 'utf8' },
    ),
  ).streams[0]
  if (probe.nb_read_frames !== '187')
    throw new Error('frame count ' + probe.nb_read_frames)
  const frameHashes = [0, 93, 186].map((frame) => {
    const png = join(receipts, 'frame-' + frame + '.png')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      exported.output.path,
      '-vf',
      'select=eq(n\\,' + frame + ')',
      '-vframes',
      '1',
      png,
    ])
    return createHash('sha256').update(readFileSync(png)).digest('hex')
  })
  if (new Set(frameHashes).size !== frameHashes.length)
    throw new Error('3D frames are identical: ' + frameHashes.join(','))
  ok('export decoded', {
    frames: Number(probe.nb_read_frames),
    fps: probe.r_frame_rate,
    size: exported.output.sizeBytes,
    codec: probe.codec_name,
    frameHashes,
  })
  await page.screenshot({
    path: join(receipts, '02-exported.png'),
    animations: 'disabled',
  })

  // 6. undo through the same external history, then read back.
  const undone = await call('video_edit_history', { action: 'undo' })
  if (undone.isError) throw new Error(JSON.stringify(undone))
  const afterUndo = await page.evaluate(
    (id) => window.emperor.invokeCore('videoProject.open', { sessionId: id }),
    sessionId,
  )
  receipt.undo = {
    result: parse(undone),
    revision: afterUndo.project.revision,
    scenes: (afterUndo.project.motionScenes ?? []).map((s) => s.id),
    thesis: afterUndo.project.structure?.thesis,
  }
  if (afterUndo.project?.motionScenes?.some((s) => s.id === 'piston-187'))
    throw new Error(
      'undo did not remove the external scene: ' + JSON.stringify(receipt.undo),
    )
  ok('external write is undoable from the desktop history', {
    revision: afterUndo.project.revision,
  })

  // 7. ten consecutive 3D scene switches: the offscreen surface disposes and
  // rebuilds each time; resident memory must plateau rather than climb.
  const afterUndoRevision = afterUndo.project.revision
  const shortScene = await call('video_scene3d_edit', {
    sceneId: 'switch-3d',
    expectedRevision: afterUndoRevision,
    edit: {
      type: 'create',
      name: '切换验收',
      startFrame: 0,
      durationFrames: 3,
      background: '#121110',
      scene3d: {
        parts: [
          {
            id: 'box',
            name: 'box',
            geometry: { kind: 'box', size: [1, 1, 1] },
            material: { color: '#ffd27a' },
          },
        ],
        camera: {
          kind: 'perspective',
          keyframes: [
            { frame: 0, position: [3, 2, 4], lookAt: [0, 0, 0], fov: 40 },
          ],
        },
        lights: [{ kind: 'ambient', color: '#ffffff', intensity: 1 }],
      },
    },
  })
  if (shortScene.isError) throw new Error(JSON.stringify(shortScene))
  let switchRevision = afterUndoRevision + 1
  const memory = []
  for (let i = 0; i < 10; i++) {
    const moved = await call('video_scene3d_edit', {
      sceneId: 'switch-3d',
      expectedRevision: switchRevision,
      edit: {
        type: 'updateCamera',
        camera: {
          kind: 'perspective',
          keyframes: [
            {
              frame: 0,
              position: [i % 2 ? -3 : 3, 2, 4],
              lookAt: [0, 0, 0],
              fov: 40,
            },
          ],
        },
      },
    })
    if (moved.isError) throw new Error(JSON.stringify(moved))
    switchRevision += 1
    const job = parse(
      await call('video_export', {
        action: 'start',
        filename: 'switch-' + i,
        resolutionPreset: '720p',
      }),
    )
    if (job.status !== 'succeeded')
      throw new Error('switch export ' + i + ' failed: ' + job.error)
    const rss = await app.evaluate(({ app: electronApp }) => {
      globalThis.gc?.()
      globalThis.gc?.()
      return electronApp
        .getAppMetrics()
        .reduce((sum, metric) => sum + metric.memory.workingSetSize, 0)
    })
    memory.push(Math.round(rss / 1024))
  }
  const warmed = memory.slice(2)
  const spread = Math.max(...warmed) - Math.min(...warmed)
  if (spread > 150)
    throw new Error('resident memory climbed ' + spread + ' MB: ' + memory)
  ok('ten 3D scene switches kept memory bounded', {
    rssMB: memory,
    spreadMB: spread,
  })

  const direction = parse(
    await call('video_handoff_note', {
      taskAction: {
        kind: 'create',
        requestId: randomUUID(),
        policy: { direction: '保留原画，复核合成效果' },
      },
    }),
  )
  const waiting = parse(
    await call('video_edit_preview', { pendingNarrativeAction: 'status' }),
  )
  if (
    waiting.status !== 'pending_confirmation' ||
    waiting.questionId !== direction.pending.questionId
  )
    throw new Error('Missing external question')
  if (await page.getByText(/采用这个剪法|允许本次|允许此客户端/).count())
    throw new Error('External question leaked into desktop')
  const answered = parse(
    await call('video_edit_apply', {
      decision: {
        taskId: waiting.taskId,
        epoch: waiting.epoch,
        questionId: waiting.questionId,
        choice: 'approve',
        reply: '采用原方案',
      },
    }),
  )
  if (!answered.approved) throw new Error('Missing direction approval')
  const sample = parse(
    await call('video_export', { action: 'review', stage: 'fine' }),
  )
  const reviewURL = new URL(sample.reviewUrl)
  if (!(await fetch(reviewURL)).ok)
    throw new Error('Local review page unavailable')
  const stream = await fetch(new URL(sample.versionId + '.mp4', reviewURL), {
    headers: { Range: 'bytes=0-127' },
  })
  if (stream.status !== 206 || (await stream.arrayBuffer()).byteLength !== 128)
    throw new Error('Review seek failed')
  const feedback = await fetch(new URL('batches', reviewURL), {
    method: 'POST',
    headers: { Origin: reviewURL.origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      batchId: randomUUID(),
      items: [{ versionId: sample.versionId, at: 0, text: '复看开场动画' }],
    }),
  })
  if (
    !feedback.ok ||
    parse(await call('video_handoff_read', { view: 'feedback' })).feedback
      .length !== 1
  )
    throw new Error('Feedback not visible to external client')
  ok(
    'External question, real local MP4 and queued feedback with no desktop prompt',
  )
  const dialogsAfter = await page
    .getByText(/允许本次|允许此客户端|授权卡/)
    .count()
  if (dialogsAfter > 0) throw new Error('approval dialog appeared during run')
  receipt.ok = true
  save()
  console.log(
    JSON.stringify({ ok: true, receipt: join(receipts, 'receipt.json') }),
  )
} catch (error) {
  receipt.ok = false
  receipt.error = String(error?.stack || error)
  if (app) {
    const page = await app.firstWindow().catch(() => null)
    if (page) {
      receipt.failureText = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page
        .screenshot({ path: join(receipts, 'failure.png') })
        .catch(() => null)
    }
  }
  save()
  console.error(receipt.error)
  process.exitCode = 1
} finally {
  await client?.close().catch(() => undefined)
  if (app) await app.close().catch(() => undefined)
  save()
  console.log(JSON.stringify({ receipt: join(receipts, 'receipt.json') }))
}
