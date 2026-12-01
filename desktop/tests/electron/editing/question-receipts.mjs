import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron, expect } from '@playwright/test'
import { lastToolResult, startFakeModel } from '../fullstack/fake-model.ts'

// Accept a real Cutroom project and its recorded session log. The application
// only sees a fresh copy of the project and an empty, isolated application profile.
const [sourcePath, sessionLog] = process.argv.slice(2)
assert.ok(
  sourcePath && sessionLog,
  'Pass the 11-24 project directory and its read-only session log',
)
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const evidence = join(desktop, 'out-e2e/cutroom-11-24/questions-electron')
const timeline = (folder) => join(folder, 'timeline.json')
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const sourceHash = digest(await readFile(timeline(sourcePath)))
const originalLog = await readFile(sessionLog, 'utf8')
const parseEvents = (log) =>
  log
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
const original = parseEvents(originalLog)
  .filter((e) => e.type === 'question/asked')
  .flatMap((e) => e.data.questions)
  .filter((q) => ['asr_uncertain', 'asr_final'].includes(q.id))
assert.deepEqual(
  original.map((q) => q.id),
  ['asr_uncertain', 'asr_final'],
)
const temp = await mkdtemp(join(tmpdir(), 'cutroom-electron-questions-'))
const project = join(temp, basename(sourcePath))
const state = join(temp, 'state')
await mkdir(evidence, { recursive: true })
await mkdir(state)
if (process.platform === 'darwin')
  execFileSync('cp', ['-cR', resolve(sourcePath), project])
else await cp(sourcePath, project, { recursive: true })
const snapshot = async () =>
  JSON.parse(await readFile(timeline(project), 'utf8'))
const before = await snapshot()
const fixture = await startFakeModel({ agentTool: 'video_project_read' })
const modelReceipts = []
const ask = ({ id, header, question, options, multiSelect }) => ({
  tools: [
    {
      name: 'ask_user_question',
      args: {
        questions: [
          { id, header, question, options, multi_select: multiSelect },
        ],
      },
    },
  ],
})
fixture.enqueue(
  () => ask(original[0]),
  (req) => {
    modelReceipts.push(JSON.parse(lastToolResult(req)))
    return ask(original[1])
  },
  (req) => {
    modelReceipts.push(JSON.parse(lastToolResult(req)))
    return { text: '两处字幕的选择已收到。' }
  },
)
await writeFile(
  join(state, 'model_config.json'),
  JSON.stringify({
    schemaVersion: 2,
    activeModelId: 'local',
    models: [
      {
        entryId: 'local',
        provider: 'deepseek',
        protocol: 'openai',
        modelId: 'deepseek-chat',
        displayName: '本地验收模型',
        apiBase: fixture.apiBase,
        apiKey: 'local-fixture',
        contextWindowTokens: 128000,
        maxTokens: 4096,
      },
    ],
  }),
)
const env = {
  ...process.env,
  VIDEO_EDIT_AGENT_DATA_DIR: state,
  EMPEROR_CONFIG_DIR: state,
  VIDEO_EDIT_AGENT_LEGACY_MODEL_HOME: '',
}
delete env.ELECTRON_RUN_AS_NODE
const app = await _electron.launch({
  cwd: desktop,
  args: ['.', '--user-data-dir=' + join(temp, 'profile')],
  env,
})
let page,
  recording = false
const keys = [
  'Delete',
  'Backspace',
  'Meta+z',
  'Meta+Shift+z',
  'Control+z',
  'Control+Shift+z',
]
const clipId = before.clips[0].id
const ipc = () => app.evaluate(() => globalThis.questionAcceptanceTrace)
const questionChecks = []
try {
  page = await app.firstWindow()
  page.setDefaultTimeout(12000)
  await page.setViewportSize({ width: 1512, height: 900 })
  await page.getByTestId('open-folder').waitFor()
  await app.evaluate(({ dialog, ipcMain }, project) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [project],
    })
    const trace = (globalThis.questionAcceptanceTrace = [])
    // Tap the registered handlers and forward every call to the real implementation.
    for (const [name, original] of ipcMain._invokeHandlers) {
      if (!name.startsWith('emperor:core:')) continue
      const operation = name.slice('emperor:core:'.length).replaceAll(':', '.')
      ipcMain._invokeHandlers.set(name, async function (event, ...args) {
        const entry = { operation }
        trace.push(entry)
        const result = await original.call(this, event, ...args)
        if (operation === 'control.answerInteraction') {
          entry.submitted = args.slice(args[0]?.emperorCoreCall ? 1 : 0)
          entry.receipt = {
            interactionId: result?.interactionId,
            sessionId: result?.sessionId,
          }
        }
        return result
      })
    }
    if (!ipcMain._invokeHandlers.has('emperor:core:videoProject:mutate'))
      throw Error('missing project IPC observer')
  }, project)
  await page.getByTestId('open-folder').click()
  await expect(page.locator('.editor-workspace')).toBeVisible()
  const clip = page.locator('[data-clip-id="' + clipId + '"]')
  await clip.click()
  await expect(clip).toHaveClass(/selected/)
  await page.screencast.start({
    path: join(evidence, 'question-flow.webm'),
    size: page.viewportSize(),
  })
  recording = true
  await page
    .locator('.ProseMirror[contenteditable=true]')
    .first()
    .fill('请确认 149 秒和 126.66 秒两处字幕的处理方式。')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  const card = page.locator('[data-takeover="question"]')
  for (const [index, q] of original.entries()) {
    const expand = page.getByRole('button', { name: '展开', exact: true })
    await expect(card.or(expand).first()).toBeVisible({ timeout: 25000 })
    if (!(await card.isVisible())) await expand.click()
    await expect(card).toContainText(q.question)
    const radios = card.getByRole('radio')
    await expect(radios).toHaveCount(q.options.length)
    await expect(card.getByRole('checkbox')).toHaveCount(0)
    await radios.nth(0).click()
    await radios.nth(1).click()
    await expect(radios.nth(0)).not.toBeChecked()
    await expect(radios.nth(1)).toBeChecked()
    await expect(radios.nth(1)).toBeFocused()
    const offset = (await ipc()).length
    for (const key of keys) await page.keyboard.press(key)
    await expect(radios.nth(1)).toBeFocused()
    await expect(card.locator('[aria-checked=true]')).toHaveCount(1)
    await new Promise((resolve) => setTimeout(resolve, 180))
    const operations = (await ipc()).slice(offset).map((e) => e.operation)
    assert.deepEqual(
      operations.filter((name) =>
        [
          'videoProject.mutate',
          'videoProject.undo',
          'videoProject.redo',
        ].includes(name),
      ),
      [],
    )
    assert.equal(digest(await readFile(timeline(project))), sourceHash)
    questionChecks.push({
      questionId: q.id,
      historicalMultiSelect: q.multiSelect,
      renderedRole: 'radio',
      clicked: q.options.slice(0, 2).map((o) => o.label),
      checkedAfterKeys: await radios.nth(1).textContent(),
      keys,
      observedCoreOperations: operations,
      revisionAfterKeys: (await snapshot()).revision,
    })
    await page.screenshot({
      path: join(evidence, 'question-' + (index + 1) + '.png'),
    })
    await card.getByRole('button', { name: '提交', exact: true }).click()
    await expect
      .poll(() => modelReceipts.length, { timeout: 15000 })
      .toBe(index + 1)
  }
  await expect(card).toHaveCount(0)
  const answers = (await ipc()).filter(
    (e) => e.operation === 'control.answerInteraction',
  )
  assert.equal(answers.length, 2)
  const owner = answers[0].receipt.sessionId
  const logPath = join(state, 'sessions', owner, 'log.jsonl')
  const events = parseEvents(await readFile(logPath, 'utf8'))
  const persisted = []
  for (const [i, q] of original.entries()) {
    const request = events.find(
      (e) => e.type === 'question/asked' && e.data.questions[0].id === q.id,
    )
    assert.ok(request)
    const normalized = request.data.questions[0]
    assert.equal(normalized.selectionMode, 'decision')
    assert.equal(normalized.multiSelect, false)
    const optionId = normalized.options[1].id
    assert.ok(optionId)
    const expected = {
      selected: [q.options[1].label],
      selectedOptionIds: [optionId],
    }
    const response = events.find(
      (e) => e.type === 'question/answered' && e.data.id === request.data.id,
    )
    assert.deepEqual(response.data.answers[q.id], expected)
    const interactionId = 'ask_' + request.data.id
    assert.deepEqual(answers[i].submitted, [
      interactionId,
      { [q.id]: { selected_option_ids: [optionId] } },
      { sessionId: owner },
    ])
    assert.deepEqual(answers[i].receipt, { interactionId, sessionId: owner })
    assert.deepEqual(modelReceipts[i], {
      answers: [
        {
          id: q.id,
          selected: expected.selected,
          selected_option_ids: [optionId],
        },
      ],
    })
    persisted.push({
      interactionId,
      rawQuestionId: request.data.id,
      questionId: q.id,
      choiceId: optionId,
      answer: response.data.answers[q.id],
    })
  }
  await clip.click()
  await expect(clip).toHaveClass(/selected/)
  const controlsOffset = (await ipc()).length
  await page.keyboard.press('Delete')
  await expect(clip).toHaveCount(0)
  const deleted = await snapshot()
  assert.ok(!deleted.clips.some((c) => c.id === clipId))
  assert.equal(deleted.clips.length, before.clips.length - 1)
  await page.getByTestId('editor-timeline-region').focus()
  await page.keyboard.press('Meta+z')
  await expect(clip).toHaveCount(1)
  const restored = await snapshot()
  for (const key of ['clips', 'subtitles', 'motionScenes'])
    assert.deepEqual(restored[key], before[key])
  const controls = (await ipc())
    .slice(controlsOffset)
    .map((e) => e.operation)
    .filter((n) =>
      [
        'videoProject.mutate',
        'videoProject.undo',
        'videoProject.redo',
      ].includes(n),
    )
  assert.deepEqual(controls, ['videoProject.mutate', 'videoProject.undo'])
  await page.screenshot({ path: join(evidence, 'timeline-restored.png') })
  await page.getByRole('button', { name: '返回首页', exact: true }).click()
  await page.getByTestId('open-folder').click()
  const history = page.locator('.tool-row[data-tool="ask_user_question"]')
  await expect(history).toHaveCount(2)
  for (const [index, q] of original.entries()) {
    const row = history.nth(index)
    await expect(row.locator('.summary-text')).toHaveText(q.options[1].label)
    await row.getByRole('button').first().click()
    await expect(row.locator('.option[data-selected] .label')).toHaveText([
      q.options[1].label,
    ])
  }
  await page.screenshot({ path: join(evidence, 'reopened-history.png') })
  assert.equal(digest(await readFile(timeline(sourcePath))), sourceHash)
  assert.equal(digest(await readFile(sessionLog)), digest(originalLog))
  assert.deepEqual(fixture.errors, [])
  await writeFile(
    join(evidence, 'receipt.json'),
    JSON.stringify(
      {
        sourceProject: before.name,
        baselineRevision: before.revision,
        sourceTimelineSha256: sourceHash,
        originalSessionLogSha256: digest(originalLog),
        rawSourceStillMatches: true,
        reopenedHistoryConfirmed: true,
        electronVersion: await app.evaluate(() => process.versions.electron),
        isolatedApp: true,
        questionChecks,
        answers,
        modelReceipts,
        persisted,
        timeline: {
          clipId,
          beforeRevision: before.revision,
          deletedRevision: deleted.revision,
          restoredRevision: restored.revision,
          originalClips: before.clips.length,
          afterDeleteClips: deleted.clips.length,
          afterUndoClips: restored.clips.length,
          restoredClipsSubtitlesMotionScenes: true,
          operations: controls,
        },
      },
      null,
      2,
    ),
  )
  await rm(join(evidence, 'failure.png'), { force: true })
  console.log(
    'PASS two historical caption questions, real IPC receipts, session log, model responses and timeline delete/undo',
  )
} catch (error) {
  console.error(error)
  if (page) {
    console.error(
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(-1200),
    )
    await page
      .screenshot({ path: join(evidence, 'failure.png') })
      .catch(() => {})
  }
  throw error
} finally {
  if (recording) await page.screencast.stop()
  await fixture.close()
  await app.close()
  await rm(temp, { recursive: true, force: true })
}
