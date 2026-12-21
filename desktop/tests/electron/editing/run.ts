/**
 * Real editing-workspace acceptance in Electron: native-picker automation,
 * local media grants, real Core/IPC persistence and a scripted local model.
 * No paid model, user profile, or source media outside the temporary fixture
 * directories is used.
 */
import assert from 'node:assert/strict'
import {
  enterWorkbench,
  sizeWorkbench,
  projectAction,
  installFixtureCli,
  fixtureEnv,
} from '../fullstack/workbench.mjs'
import {
  citePlayerRange,
  exportMovie,
  openRootPlayer,
  projectEdit,
} from './project-actions'
import { buildSubtitleCues } from '../../../../packages/core/src/editing/analysis/captions'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  _electron,
  type ElectronApplication,
  type Locator,
  type Page,
} from 'playwright-core'
import {
  lastToolResult,
  startFakeModel,
  type ChatRequest,
  type FakeModel,
} from '../fullstack/fake-model'

const desktop = resolve(__dirname, '..')
const shots = resolve(
  process.env.CUTROOM_ACCEPTANCE_OUTPUT || join(desktop, 'out-e2e', 'editing'),
)
const SUITE = 'editing'
interface Result {
  suite: string
  name: string
  ok: boolean
  ms: number
  detail?: unknown
  error?: string
}
interface Clip {
  id: string
  trackId: string
  assetId: string
  timelineStart: number
  sourceIn: number
  sourceOut: number
  speed: number
  volume: number
  muted: boolean
  transform: { scale: number; x: number; y: number }
}
interface Project {
  name: string
  revision: number
  tracks: Array<{ id: string; kind: 'video'; name: string; index: number }>
  subtitles: Array<{ id: string; start: number; end: number; text: string }>
  assets: Array<{
    id: string
    kind: 'video' | 'image'
    path: string
    displayName: string
    duration: number | null
    width: number | null
    height: number | null
  }>
  clips: Clip[]
  canvas: { fit: 'contain' | 'cover'; background: string }
}
const results: Result[] = []
let page: Page
let fixtureFailure: string

function report(result: Result): void {
  results.push(result)
  process.stdout.write(`E2E-RESULT ${JSON.stringify(result)}\n`)
}
class Abort extends Error {}
async function check<T>(name: string, body: () => Promise<T>): Promise<T> {
  const started = Date.now()
  try {
    const detail = await body()
    report({ suite: SUITE, name, ok: true, ms: Date.now() - started, detail })
    return detail
  } catch (error) {
    report({
      suite: SUITE,
      name,
      ok: false,
      ms: Date.now() - started,
      error:
        error instanceof Error
          ? (error.stack ?? error.message).split('\n').slice(0, 10).join(' ')
          : String(error),
    })
    await page
      ?.screenshot({
        path: join(shots, `fail-${name.replace(/[^\w-]+/g, '_')}.png`),
      })
      .catch(() => undefined)
    throw new Abort(name)
  }
}
async function until(
  predicate: () => boolean | Promise<boolean>,
  what: string,
  timeoutMs = 15_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastError: unknown
  while (Date.now() < deadline) {
    if (fixtureFailure && existsSync(fixtureFailure))
      throw Error(readFileSync(fixtureFailure, 'utf8'))
    try {
      if (await predicate()) return
    } catch (error) {
      lastError = error
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 120))
  }
  throw new Error(
    `timed out waiting for ${what}${lastError ? `: ${String(lastError)}` : ''}`,
  )
}
function commandAvailable(executable: string): boolean {
  return spawnSync(executable, ['-version'], { stdio: 'ignore' }).status === 0
}

function runMediaCommand(executable: string, args: string[]): Buffer {
  const result = spawnSync(executable, args, { timeout: 30_000 })
  assert.ifError(result.error)
  assert.equal(result.status, 0, `${executable} failed: ${result.stderr}`)
  return result.stdout
}

function prepareHome(
  home: string,
  model: FakeModel,
  realExport: boolean,
): void {
  mkdirSync(home, { recursive: true })
  installFixtureCli(desktop, home, model.apiBase)
  fixtureFailure = join(home, '..', 'fixture-account', 'test-cli-error')
  assert.ok(
    realExport,
    'Install FFmpeg and ffprobe for the editing acceptance suite',
  )
  const ffmpeg = spawnSync('which', ['ffmpeg'], { encoding: 'utf8' })
  assert.equal(ffmpeg.status, 0)
  writeFileSync(
    join(home, 'video-analysis.json'),
    JSON.stringify({
      ffmpegPath: ffmpeg.stdout.trim(),
      language: 'zh',
      autoTranscribe: false,
    }),
    { mode: 0o600 },
  )
}

// Stub only the provider boundary. Extraction, request encoding, recognition
// parsing, cache and caption mapping all run through the shipping code.
async function installAsrFixture(app: ElectronApplication, page: Page) {
  await app.evaluate(() => {
    const request = globalThis.fetch
    globalThis.fetch = async (input, init) => {
      const url = String(input)
      if (!url.startsWith('https://openspeech.bytedance.com/'))
        return request(input, init)
      const endpoint = 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/'
      if (
        init?.method !== 'POST' ||
        new Headers(init.headers).get('X-Api-Key') !== 'cutroom-test-only'
      )
        throw Error('Unexpected speech request')
      const headers = { 'X-Api-Status-Code': '20000000' }
      if (url === endpoint + 'submit') {
        const { audio } = JSON.parse(String(init.body))
        if (audio.format !== 'wav' || !audio.data.startsWith('UklGR'))
          throw Error('Expected extracted WAV audio')
        return Response.json({}, { headers })
      }
      if (url !== endpoint + 'query') throw Error('Unexpected speech route')
      return Response.json(
        {
          result: {
            utterances: [
              { start_time: 0, end_time: 1000, text: '第一句测试字幕' },
              { start_time: 1000, end_time: 2000, text: '第二句测试字幕' },
            ],
          },
        },
        { headers },
      )
    }
  })
  await page.evaluate(async () => {
    const result = await window.emperor!.invokeCore('mediaSuite.saveConfig', {
      routing: { asrProvider: 'volcengine' },
      volcengine: {
        speechAuthMode: 'api_key',
        speechApiKey: 'cutroom-test-only',
      },
    })
    if ('error' in result) throw Error(result.error.message)
  })
}
async function launch(home: string): Promise<ElectronApplication> {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  )
  delete env.ELECTRON_RUN_AS_NODE
  Object.assign(env, fixtureEnv(home))
  env.CUTROOM_DATA_DIR = home
  env.CUTROOM_PROJECTS_DIR = join(home, 'projects')
  env.CUTROOM_CACHE_DIR = join(home, 'caches')
  env.VIDEO_EDIT_AGENT_DATA_DIR = home
  env.EMPEROR_CONFIG_DIR = home
  const app = await _electron.launch({
    ...(process.env.CUTROOM_ACCEPTANCE_EXECUTABLE
      ? { executablePath: process.env.CUTROOM_ACCEPTANCE_EXECUTABLE }
      : {}),
    args: [
      ...(process.env.CUTROOM_ACCEPTANCE_EXECUTABLE ? [] : ['.']),
      `--user-data-dir=${join(home, 'electron-profile')}`,
    ],
    cwd: desktop,
    env,
    timeout: 60_000,
  })
  page = await app.firstWindow()
  await sizeWorkbench(app, page)
  await page.locator('.app-frame').waitFor({ timeout: 60_000 })
  await enterWorkbench(page)
  await installAsrFixture(app, page)
  return app
}
async function nativeSelection(
  app: ElectronApplication,
  paths: string[],
): Promise<void> {
  await app.evaluate(({ dialog }, selected) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: selected,
    })) as typeof dialog.showOpenDialog
  }, paths)
}
async function nativeSaveSelection(
  app: ElectronApplication,
  filePath?: string,
): Promise<() => Promise<number>> {
  await app.evaluate(({ dialog }, path) => {
    const save = Object.assign(
      async () => {
        save.calls += 1
        return { canceled: path === undefined, filePath: path }
      },
      { calls: 0 },
    )
    dialog.showSaveDialog = save as typeof dialog.showSaveDialog
  }, filePath)
  return () =>
    app.evaluate(
      ({ dialog }) =>
        (
          dialog.showSaveDialog as typeof dialog.showSaveDialog & {
            calls: number
          }
        ).calls,
    )
}
async function setInput(
  selector: string,
  value: string | number,
  event = 'change',
): Promise<void> {
  await page.locator(selector).evaluate(
    (element, input) => {
      const field = element as HTMLInputElement
      field.value = String(input.value)
      field.dispatchEvent(new Event(input.event, { bubbles: true }))
    },
    { value, event },
  )
}
function readProject(workspace: string): Project {
  const file = existsSync(join(workspace, 'timeline.json'))
    ? 'timeline.json'
    : 'video-edit.json'
  return JSON.parse(readFileSync(join(workspace, file), 'utf8')) as Project
}
function workspaceSession(workspace: string): string {
  const metadata = JSON.parse(
    readFileSync(join(workspace, '.cutroom', 'workspace.json'), 'utf8'),
  ) as { chatSessionId?: string }
  return metadata.chatSessionId ?? ''
}
// Direct bridge calls for fixture setup return their new snapshot to the
// caller. Reopen the saved project before asserting renderer state.
async function reloadProject() {
  await page.reload()
  await page.getByTestId('editor-agent-composer').waitFor()
}
async function showAgent(): Promise<void> {
  const dock = page.getByTestId('editor-agent-only-dock')
  await dock.waitFor()
  await page.getByTestId('editor-agent-composer').waitFor()
}
async function openHistory(): Promise<Locator> {
  await showAgent()
  await page.getByRole('button', { name: '添加附件与能力' }).click()
  await page.getByTestId('open-editing-history').click()
  const dialog = page.getByRole('dialog', { name: '剪辑对话历史' })
  await dialog.waitFor()
  return dialog
}
async function expectAgentReply(reply: string): Promise<void> {
  await page
    .getByTestId('editor-agent-composer')
    .getByRole('button', { name: '停止', exact: true })
    .waitFor({ state: 'hidden', timeout: 30000 })
  const history = await openHistory()
  await history.getByText(reply).last().waitFor()
  await page.keyboard.press('Escape')
  await history.waitFor({ state: 'hidden' })
}
async function sendAgentPrompt(text: string): Promise<void> {
  await showAgent()
  await page.getByRole('textbox', { name: '消息输入框' }).fill(text)
  const send = page
    .getByTestId('editor-agent-composer')
    .getByRole('button', { name: '发送', exact: true })
  await send.click()
}
function toolStep(
  name: string,
  args: Record<string, unknown>,
): () => { tools: Array<{ name: string; args: Record<string, unknown> }> } {
  return () => ({ tools: [{ name, args }] })
}
function textStep(text: string): () => { text: string } {
  return () => ({ text })
}
async function verifyPlayerReference(
  workspace: string,
  model: FakeModel,
): Promise<void> {
  const before = readProject(workspace)
  const served = model.served.length
  await showAgent()
  const input = page.getByRole('textbox', { name: '消息输入框' })
  await input.fill('请检查这几处')
  await citePlayerRange(page)
  const chip = page
    .getByTestId('editor-agent-composer')
    .locator('[data-kind=timeline]')
  await chip.waitFor()
  assert.equal(await chip.count(), 1)
  assert.ok((await input.innerText()).includes('请检查这几处'))
  assert.equal(model.served.length, served)
  await page.screenshot({ path: join(shots, 'player-range-reference.png') })
  model.enqueue((request) => {
    const prompt = JSON.stringify(request.messages)
    assert.ok(
      prompt.includes('Timeline references') &&
        prompt.includes('请检查这几处') &&
        prompt.includes('range'),
    )
    return { text: '已收到播放器选区。' }
  })
  await page
    .getByTestId('editor-agent-composer')
    .getByRole('button', { name: '发送', exact: true })
    .click()
  await until(
    () => model.served.length > served,
    'player range reached local model',
  )
  assert.equal(model.errors.length, 0)
  await page
    .getByTestId('editor-agent-composer')
    .getByRole('button', { name: '停止', exact: true })
    .waitFor({ state: 'hidden' })
  const history = await openHistory()
  const row = history
    .locator('.user-row')
    .filter({ hasText: '请检查这几处' })
    .last()
  const saved = row.locator('button[data-target=range]')
  await saved.waitFor()
  assert.ok(await saved.getAttribute('title'))
  await row.hover()
  await row.getByRole('button', { name: '编辑后重新发送' }).click()
  await chip.waitFor()
  assert.equal(await chip.count(), 1)
  await page.screenshot({ path: join(shots, 'player-reference-history.png') })
  assert.deepEqual(readProject(workspace), before)
}
function hash(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}
async function buttonContrast(button: Locator) {
  return button.evaluate((element) => {
    type Rgba = [number, number, number, number]
    const parse = (color: string): Rgba => {
      const values = color.match(/[\d.]+/g)?.map(Number) ?? []
      return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1]
    }
    const over = (source: Rgba, destination: Rgba): Rgba => {
      const alpha = source[3] + destination[3] * (1 - source[3])
      if (!alpha) return [0, 0, 0, 0]
      const channel = (index: number) =>
        (source[index] * source[3] +
          destination[index] * destination[3] * (1 - source[3])) /
        alpha
      return [channel(0), channel(1), channel(2), alpha]
    }
    let background: Rgba = [0, 0, 0, 0]
    let current: Element | null = element
    while (current && background[3] < 1) {
      background = over(
        background,
        parse(getComputedStyle(current).backgroundColor),
      )
      current = current.parentElement
    }
    background = over(background, [255, 255, 255, 1])
    const foreground = over(parse(getComputedStyle(element).color), background)
    const luminance = (color: Rgba): number => {
      const [r, g, b] = color.slice(0, 3).map((channel) => {
        const value = channel / 255
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const first = luminance(foreground)
    const second = luminance(background)
    const rgb = (color: Rgba) =>
      `rgb(${color.slice(0, 3).map(Math.round).join(', ')})`
    return {
      ratio:
        (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05),
      foreground: rgb(foreground),
      background: rgb(background),
    }
  })
}
async function addAsset(
  workspace: string,
  name: string,
  timelineStart: number,
): Promise<void> {
  const asset = readProject(workspace).assets.find(
    (a) => a.displayName === name,
  )
  assert.ok(asset, 'imported source missing: ' + name)
  await projectEdit(page, workspace, {
    type: 'addClip',
    assetId: asset.id,
    timelineStart,
  })
}
function lastResult<T>(request: ChatRequest): T {
  const messages = request.messages.slice()
  // OpenAI-compatible requests can carry tool images in a separate user message.
  if (
    messages.at(-1)?.role === 'user' &&
    receivedJpegs({ messages: messages.slice(-1) }).length > 0
  )
    messages.pop()
  const result = lastToolResult({ ...request, messages })
  assert.ok(result, 'missing JSON tool result')
  return JSON.parse(result) as T
}

function receivedJpegs(request: ChatRequest): Buffer[] {
  return request.messages.flatMap(({ content }) =>
    Array.isArray(content)
      ? content.flatMap((part) => {
          const url = part?.image_url?.url
          return typeof url === 'string' &&
            url.startsWith('data:image/jpeg;base64,')
            ? [
                Buffer.from(
                  url.slice('data:image/jpeg;base64,'.length),
                  'base64',
                ),
              ]
            : []
        })
      : [],
  )
}

async function precisionScenario(
  app: ElectronApplication,
  model: FakeModel,
  workspace: string,
  source: string,
  originalHash: string,
): Promise<void> {
  const planMode = process.env.VIDEO_EDIT_E2E_PRECISION_PLAN === '1'
  await check(
    (planMode ? 'manual plan: ' : '') +
      'one approval produces an editable, reviewed precision cut and manual MP4',
    async () => {
      await nativeSelection(app, [workspace])
      await page.getByTestId('new-project').click()
      await page.getByRole('button', { name: '新建剪辑', exact: true }).click()
      await page.locator('.editor-workspace').waitFor()
      await nativeSelection(app, [source])
      await page.getByRole('button', { name: '导入素材', exact: true }).click()
      await until(
        () => (readProject(workspace).assets[0]?.duration ?? 0) >= 1.9,
        'source metadata',
      )
      const base = readProject(workspace)
      const asset = base.assets[0]!
      const trackId = base.tracks[0]!.id
      const destination = join(workspace, 'precision-user-export.mp4')
      const saveCalls = await nativeSaveSelection(app, destination)
      const cutName = '正片开场'
      const delivery = '已交付一段带字幕的精剪稿。[00:00.84](#ve-cut-0.84)'
      const reviewSeconds: number[] = []
      const captionSeconds: number[] = []
      const frameHashes = new Set<string>()
      let finishDraftInspection!: () => void
      const waitForDraftInspection = new Promise<void>((resolve) => {
        finishDraftInspection = resolve
      })

      await page.evaluate(() => {
        const selector = '[data-takeover="approval"], [data-takeover="plan"]'
        const receipt = { count: 0 }
        Object.assign(window, { precisionApprovalReceipt: receipt })
        new MutationObserver((changes) => {
          for (const change of changes) {
            for (const node of change.addedNodes) {
              if (!(node instanceof Element)) continue
              receipt.count +=
                Number(node.matches(selector)) +
                node.querySelectorAll(selector).length
            }
          }
        }).observe(document.body, { childList: true, subtree: true })
      })

      model.enqueue(
        (request) => {
          const names = request.tools?.map((tool) => tool.function.name) ?? []
          assert.ok(names.includes('video_start_precision_edit'))
          assert.ok(!names.includes('video_stage_edit'))
          return toolStep('video_start_precision_edit', {})()
        },
        (request) => {
          const names = new Set(
            request.tools?.map((tool) => tool.function.name),
          )
          for (const name of [
            'video_analyze_workspace',
            'video_read_video',
            'video_read_evidence',
            'video_propose_treatment',
            'video_preview_edit',
            'video_stage_edit',
            'video_review_draft',
            'video_finish_draft',
          ])
            assert.ok(names.has(name), `missing precision tool ${name}`)
          return toolStep('video_analyze_workspace', {})()
        },
        (request) => {
          const context = lastResult<{
            assets: Array<{ id: string }>
            totalClips: number
          }>(request)
          assert.equal(context.assets[0]?.id, asset.id)
          assert.equal(context.totalClips, 0)
          return toolStep('video_analyze_workspace', {
            assetId: asset.id,
            start: 0,
            end: 1.9,
          })()
        },
        (request) => {
          const evidence = lastResult<{ events: Array<{ kind: string }> }>(
            request,
          )
          assert.ok(
            evidence.events.length > 0,
            'expected timed source analysis',
          )
          return toolStep('video_read_video', {
            from: 'source',
            assetId: asset.id,
          })()
        },
        (request) => {
          const sheet = lastResult<{
            sheets: Array<{ times: number[] }>
            nextStart: number | null
            coverage: { unread: unknown[] }
          }>(request)
          assert.equal(sheet.nextStart, null)
          assert.equal(sheet.coverage.unread.length, 0)
          assert.ok(sheet.sheets[0]!.times.length > 2)
          assert.ok(
            receivedJpegs(request).length >= 1,
            'source sheet reached model',
          )
          return toolStep('video_read_evidence', {
            from: 'source',
            assetId: asset.id,
            times: [0.3],
          })()
        },
        (request) => {
          const images = receivedJpegs(request)
          assert.ok(images.length >= 1, 'source JPEG did not reach model')
          for (const jpeg of images) {
            assert.equal(jpeg.readUInt16BE(), 0xffd8)
            frameHashes.add(createHash('sha256').update(jpeg).digest('hex'))
          }
          const { sourceEvidence } = lastResult<{
            sourceEvidence: Array<{ id: string; kind: string }>
          }>(request)
          assert.ok(sourceEvidence.length >= 1)
          return toolStep('video_record_source_notes', {
            notes: [
              {
                assetId: asset.id,
                start: 0.2,
                end: 0.6,
                provenance: 'observed',
                observation: '画面在开场保持稳定。',
                evidence: sourceEvidence,
              },
            ],
          })()
        },
        (request) => {
          assert.equal(
            lastResult<{ file: string }>(request).file,
            'source-notes.json',
          )
          return toolStep('video_propose_treatment', {
            summary: '保留开场动作和原声，剪掉头尾并加一条字幕。',
            mustKeep: ['原声'],
            pacing: '开场直接进入内容。',
            picture: '沿用原画面。',
          })()
        },
        (request) => {
          assert.equal(
            lastResult<{ approved: boolean }>(request).approved,
            true,
          )
          assert.ok(existsSync(join(workspace, 'timeline.json')))
          assert.match(
            readFileSync(join(workspace, 'editing-brief.md'), 'utf8'),
            /保留开场动作和原声/,
          )
          assert.deepEqual(
            readProject(workspace),
            base,
            'approved draft must not change the live project',
          )
          return toolStep('video_preview_edit', {
            generation: 0,
            commands: [
              {
                type: 'addClip',
                assetId: asset.id,
                trackId,
                sourceIn: 0.2,
                sourceOut: 1.8,
                timelineStart: 0,
              },
            ],
          })()
        },
        (request) => {
          const rehearsal = lastResult<{
            previousDuration: number
            duration: number
            generation: number
          }>(request)
          assert.equal(rehearsal.previousDuration, 0)
          assert.ok(Math.abs(rehearsal.duration - 1.6) < 0.05)
          assert.equal(rehearsal.generation, 0)
          assert.deepEqual(readProject(workspace), base)
          return toolStep('video_stage_edit', {
            phase: 'rough_cut',
            generation: rehearsal.generation,
            commands: [
              {
                type: 'addClip',
                assetId: asset.id,
                trackId,
                sourceIn: 0.2,
                sourceOut: 1.8,
                timelineStart: 0,
              },
            ],
          })()
        },
        (request) => {
          const staged = lastResult<{
            clipCount: number
            selected: string[]
            generation: number
          }>(request)
          assert.equal(staged.clipCount, 1)
          assert.ok(staged.selected[0])
          assert.deepEqual(
            readProject(workspace),
            base,
            'rough cut leaked into the live project',
          )
          return toolStep('video_stage_edit', {
            phase: 'fine_cut',
            generation: staged.generation,
            commands: [
              {
                type: 'updateClip',
                clipId: staged.selected[0],
                volume: 0.8,
                fadeOut: 0.15,
              },
              {
                type: 'addSubtitle',
                start: 0.2,
                end: 1.2,
                text: 'Precision acceptance',
              },
            ],
          })()
        },
        async (request) => {
          assert.equal(
            lastResult<{ subtitleCount: number }>(request).subtitleCount,
            1,
          )
          assert.deepEqual(
            readProject(workspace),
            base,
            'fine cut leaked into the live project',
          )
          await waitForDraftInspection
          return toolStep('video_review_draft', {})()
        },
        (request) => {
          const review = lastResult<{
            targets: number[]
            duration: number
            attempts: number
            issues: Array<{ severity: string }>
            captions: { total: number; checked: number; targets: number[] }
          }>(request)
          assert.equal(review.attempts, 1)
          assert.ok(Math.abs(review.duration - 1.6) < 0.05)
          assert.ok(review.targets.length > 0 && review.targets.length <= 6)
          assert.ok(!review.issues.some((issue) => issue.severity === 'error'))
          assert.equal(review.captions.total, 1)
          assert.equal(review.captions.checked, 1)
          captionSeconds.push(...review.captions.targets)
          reviewSeconds.push(...new Set([...review.targets, ...captionSeconds]))
          return toolStep('video_read_evidence', {
            from: 'draft',
            times: reviewSeconds,
          })()
        },
        (request) => {
          const result = lastResult<{
            timebase: string
            framesInOrder: number[]
          }>(request)
          assert.equal(result.timebase, 'timeline_seconds')
          assert.deepEqual(result.framesInOrder, reviewSeconds)
          const draftImages = receivedJpegs(request).filter(
            (jpeg) =>
              !frameHashes.has(createHash('sha256').update(jpeg).digest('hex')),
          )
          assert.ok(
            draftImages.length >= reviewSeconds.length,
            'draft JPEGs did not reach model',
          )
          assert.deepEqual(
            readProject(workspace),
            base,
            'review changed the live project before delivery',
          )
          return toolStep('video_read_video', { from: 'draft' })()
        },
        (request) => {
          const sheet = lastResult<{
            nextStart: number | null
            coverage: { unread: unknown[] }
            timebase: string
          }>(request)
          assert.equal(sheet.nextStart, null)
          assert.equal(sheet.timebase, 'timeline_seconds')
          assert.deepEqual(sheet.coverage.unread, [])
          return toolStep('video_finish_draft', {
            summary: delivery,
            bookmarks: [{ label: cutName, time: 0.2 }],
            checkedTimes: reviewSeconds,
            captionChecks: captionSeconds.map((time) => ({
              time,
              result: 'clear',
            })),
          })()
        },
        (request) => {
          assert.equal(
            lastResult<{ state: string }>(request).state,
            'delivered',
          )
          return { text: delivery }
        },
      )
      if (planMode) {
        await showAgent()
        await page.getByRole('button', { name: '添加附件与能力' }).click()
        await page.getByRole('menuitem', { name: /计划模式/ }).click()
        await page.getByRole('button', { name: '退出计划' }).waitFor()
      }
      await sendAgentPrompt(
        '保留测试片的开场动作和原声，精剪为约 1.6 秒，加入一条字幕。',
      )
      const reviewCard = page
        .getByTestId('editor-agent-composer')
        .locator(
          planMode ? '[data-takeover="plan"]' : '[data-takeover="approval"]',
        )
      await reviewCard.waitFor({ timeout: 20_000 })
      assert.equal(
        await page
          .locator(
            '[data-testid="editor-agent-composer"] .composer-editor-input',
          )
          .innerText(),
        '',
      )
      assert.match((await reviewCard.textContent()) ?? '', /保留开场动作和原声/)
      assert.deepEqual(readProject(workspace), base)
      await reviewCard
        .getByRole('button', {
          name: planMode ? '批准并执行' : '允许本次',
          exact: true,
        })
        .click()

      const draftBanner = page.getByTestId('editor-draft-banner')
      const draftTab = draftBanner.getByTestId('editor-draft-view')
      const liveTab = draftBanner.getByTestId('editor-live-view')
      const tree = page.getByTestId('editor-stage')
      const monitor = page.getByRole('region', { name: '节目预览' })
      try {
        const readDraft = () =>
          page.evaluate(async (sessionId) => {
            if (!window.emperor) throw Error('Missing desktop preload bridge')
            const draft = await window.emperor.invokeCore(
              'videoProject.editRunDraft',
              { sessionId },
            )
            if (draft && 'error' in draft) throw Error(draft.error.message)
            return draft
          }, workspaceSession(workspace))
        await until(
          async () => {
            if (model.errors[0]) throw model.errors[0]
            const draft = await readDraft()
            return !!draft?.project.subtitles.some(
              (cue) => cue.text === 'Precision acceptance',
            )
          },
          'review draft contains the changed subtitle',
          45_000,
        )
        const snapshot = await readDraft()
        assert.ok(snapshot)
        assert.equal(snapshot.project.clips.length, 1)
        assert.equal(await draftTab.getAttribute('aria-pressed'), 'true')
        assert.equal(await page.getByTestId('editor-export').isDisabled(), true)
        await openRootPlayer(page)
        await monitor.locator('video').first().waitFor()
        await page.getByTestId('pip-ref-scene').click()
        const draftChip = page
          .getByTestId('editor-agent-composer')
          .locator('[data-kind=timeline]')
          .last()
        await draftChip.waitFor()
        assert.match(
          (await draftChip.getAttribute('title')) ?? '',
          /Agent 草稿 g2/,
        )
        await draftBanner
          .getByTestId('editor-draft-coverage')
          .getByRole('button')
          .click()
        await page
          .getByText(asset.displayName, { exact: true })
          .first()
          .waitFor()
        await page.screenshot({ path: join(shots, 'precision-live-draft.png') })
        await draftBanner
          .getByTestId('editor-draft-coverage')
          .getByRole('button')
          .click()
        await monitor.getByRole('button', { name: '播放', exact: true }).click()
        await until(
          () =>
            monitor
              .locator('video')
              .evaluate((video: HTMLVideoElement) => video.currentTime > 0.25),
          'draft preview advances through source media',
        )
        await liveTab.click()
        assert.equal(await liveTab.getAttribute('aria-pressed'), 'true')
        assert.deepEqual(readProject(workspace).clips, base.clips)
        await draftTab.click()
        assert.equal(await draftTab.getAttribute('aria-pressed'), 'true')
        assert.equal((await readDraft())?.project.subtitles.length, 1)
        assert.deepEqual(readProject(workspace), base)
      } finally {
        finishDraftInspection()
      }

      const task = page.getByRole('region', { name: '精剪任务' })
      await until(
        async () => {
          if (model.errors[0]) throw model.errors[0]
          return task.getByText('精剪已交付', { exact: true }).isVisible()
        },
        'reviewed delivery',
        45_000,
      )
      assert.deepEqual(model.errors, [])
      assert.equal(model.pending, 0)
      const committed = readProject(workspace)
      assert.equal(committed.revision, base.revision + 1)
      assert.equal(committed.clips[0]?.sourceIn, 0.2)
      assert.equal(committed.clips[0]?.sourceOut, 1.8)
      assert.equal(committed.clips[0]?.volume, 0.8)
      assert.equal(committed.subtitles[0]?.text, 'Precision acceptance')
      await draftTab.waitFor({ state: 'hidden' })
      await tree.waitFor()
      assert.equal(await page.getByTestId('editor-export').isEnabled(), true)
      assert.equal(hash(source), originalHash)
      assert.equal(hash(join(workspace, asset.path)), originalHash)
      const approvals = await page.evaluate(
        () =>
          (window as unknown as { precisionApprovalReceipt: { count: number } })
            .precisionApprovalReceipt.count,
      )
      assert.equal(approvals, 1)
      assert.equal(
        await saveCalls(),
        0,
        'draft review must not open the user export picker',
      )
      assert.equal(existsSync(destination), false)
      await page.getByRole('link', { name: '00:00.84', exact: true }).click()
      const position = page.getByRole('slider', { name: '播放位置' })
      assert.ok(Math.abs(Number(await position.inputValue()) - 0.84) < 0.01)

      if (
        !(await task
          .locator('details.run-details')
          .evaluate((node: HTMLDetailsElement) => node.open))
      )
        await task.locator('summary.run-heading').click()
      await task.getByText('播放审片预览', { exact: true }).click()
      const preview = task.getByLabel('精剪审片预览')
      await until(
        async () =>
          (await preview.count()) === 1 &&
          (await preview.evaluate(
            (video: HTMLVideoElement) => video.readyState >= 2,
          )),
        'embedded FFmpeg draft preview',
      )
      await preview.evaluate((video: HTMLVideoElement) => video.play())
      await until(
        () =>
          preview.evaluate(
            (video: HTMLVideoElement) => video.currentTime > 0.1,
          ),
        'draft playback advances',
      )
      await page.screenshot({ path: join(shots, 'precision-delivered.png') })

      const exportButton = page.getByTestId('editor-export')
      await exportButton.click()
      await page
        .getByText('MP4 已导出', { exact: true })
        .waitFor({ timeout: 45_000 })
      assert.equal(await saveCalls(), 1)
      assert.equal(readProject(workspace).revision, committed.revision)
      const probe = JSON.parse(
        runMediaCommand('ffprobe', [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_name,codec_type,width,height,r_frame_rate:format=duration',
          '-of',
          'json',
          destination,
        ]).toString(),
      ) as {
        streams: Array<{
          codec_name: string
          codec_type: string
          width?: number
          height?: number
          r_frame_rate?: string
        }>
        format: { duration: string }
      }
      const picture = probe.streams.find(
        (stream) => stream.codec_type === 'video',
      )
      assert.equal(picture?.codec_name, 'h264')
      assert.equal(picture.width, 1920)
      assert.equal(picture.height, 1080)
      assert.equal(picture.r_frame_rate, '30/1')
      assert.equal(
        probe.streams.find((stream) => stream.codec_type === 'audio')
          ?.codec_name,
        'aac',
      )
      assert.ok(Math.abs(Number(probe.format.duration) - 1.6) < 0.05)
      runMediaCommand('ffmpeg', [
        '-v',
        'error',
        '-xerror',
        '-i',
        destination,
        '-map',
        '0:v',
        '-map',
        '0:a',
        '-f',
        'null',
        '-',
      ])
      return {
        approvals,
        revision: committed.revision,
        reviewSeconds,
        duration: Number(probe.format.duration),
        resolution: '1920x1080',
        fps: 30,
      }
    },
  )
}

async function main(): Promise<void> {
  mkdirSync(shots, { recursive: true })
  const precisionOnly = process.env.VIDEO_EDIT_E2E_PRECISION_ONLY === '1'
  const referenceProject = process.env.VIDEO_EDIT_E2E_REFERENCE_PROJECT
  const model = await startFakeModel({
    agentTool: precisionOnly
      ? ['video_start_precision_edit', 'video_analyze_workspace']
      : ['read', 'video_project_read'],
  })
  const accountRoot = realpathSync(
    mkdtempSync(join(tmpdir(), 'video-edit-e2e-home-')),
  )
  const home = join(accountRoot, 'state')
  let workspace = join(accountRoot, 'precision-workspace')
  if (precisionOnly) mkdirSync(workspace)
  const sources = realpathSync(
    mkdtempSync(join(tmpdir(), 'video-edit-e2e-sources-')),
  )
  const emptyFolder = realpathSync(
    mkdtempSync(join(tmpdir(), 'video-edit-e2e-empty-')),
  )
  const video = join(sources, 'interview.mp4')
  const image = join(sources, 'storyboard.png')
  const originalVideo = join(
    desktop,
    'tests',
    'fixtures',
    'media',
    'clip-h264.mp4',
  )
  const realExport = commandAvailable('ffmpeg') && commandAvailable('ffprobe')
  if (realExport) {
    runMediaCommand('ffmpeg', [
      '-v',
      'error',
      '-i',
      originalVideo,
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:sample_rate=48000',
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-t',
      '2',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      video,
    ])
  } else {
    copyFileSync(originalVideo, video)
  }
  copyFileSync(
    join(desktop, 'tests', 'fixtures', 'media', 'document-page.png'),
    image,
  )
  const originalHashes = [hash(video), hash(image)]
  prepareHome(home, model, realExport)
  let app: ElectronApplication | null = null
  let sessionId = ''
  let finalRevision = 0
  try {
    app = await launch(home)
    if (referenceProject) {
      const supplied = realpathSync(referenceProject)
      await nativeSelection(app, [supplied])
      await projectAction(page, 'open-folder')
      await page.getByTestId('editor-stage').waitFor()
      await check(
        'player range references from the supplied editing project',
        async () => {
          await verifyPlayerReference(supplied, model)
          return { project: readProject(supplied).name }
        },
      )
      await app.close()
      app = await launch(home)
      await nativeSelection(app, [supplied])
      await projectAction(page, 'open-folder')
      await page.getByTestId('editor-stage').waitFor()
      await showAgent()
      await check(
        'saved player range references survive an Electron restart and can be edited',
        async () => {
          const history = await openHistory()
          const row = history
            .locator('.user-row')
            .filter({ hasText: '请检查这几处' })
            .last()
          const saved = row.locator('button[data-target=range]')
          await saved.waitFor()
          assert.equal(await saved.count(), 1)
          await row.getByRole('button', { name: '编辑后重新发送' }).click()
          await until(
            async () =>
              (await page
                .getByTestId('editor-agent-composer')
                .locator('[data-kind=timeline]')
                .count()) === 1,
            'restored message references in the draft',
          )
          await page.screenshot({
            path: join(shots, 'player-reference-reopened.png'),
          })
        },
      )
      return
    }
    if (precisionOnly) {
      await precisionScenario(app, model, workspace, video, originalHashes[0]!)
      await check(
        'reopening the project restores the delivered precision draft and preview',
        async () => {
          const before = readProject(workspace)
          const requests = model.served.length
          await app!.close()
          app = await launch(home)
          await nativeSelection(app, [workspace])
          await projectAction(page, 'open-folder')
          const task = page.getByRole('region', { name: '精剪任务' })
          await task.getByText('精剪已交付', { exact: true }).waitFor()
          await task.locator('summary.run-heading').click()
          await task.getByRole('button', { name: /正片开场/ }).waitFor()
          await task.getByText('播放审片预览', { exact: true }).click()
          const preview = task.getByLabel('精剪审片预览')
          await until(
            async () =>
              (await preview.count()) === 1 &&
              (await preview.evaluate(
                (video: HTMLVideoElement) => video.readyState >= 2,
              )),
            'restored rendered preview',
          )
          await preview.evaluate((video: HTMLVideoElement) => video.play())
          await until(
            () =>
              preview.evaluate(
                (video: HTMLVideoElement) => video.currentTime > 0.1,
              ),
            'reopened draft playback advances',
          )
          assert.deepEqual(readProject(workspace), before)
          assert.equal(model.served.length, requests)
          assert.equal(
            await page.locator('[data-takeover="approval"]').count(),
            0,
          )
          return { revision: before.revision, requests }
        },
      )
      return
    }
    await check(
      'default editor, explicit project choices and isolated workspace creation',
      async () => {
        await page.getByRole('main', { name: '剪辑工作区' }).waitFor()
        assert.equal(await page.locator('.session-row').count(), 0)
        assert.equal(await page.locator('.sidebar-root').count(), 0)
        assert.equal(await page.locator('.sidebar-rail').count(), 0)
        await page.getByTestId('blank-workspace-composer').waitFor()
        await page.getByTestId('readiness-open-folder').waitFor()

        // 打开文件夹 never initializes an empty folder.
        await nativeSelection(app!, [emptyFolder])
        await projectAction(page, 'open-folder')
        await page.getByText('还没有剪辑工程').waitFor()
        assert.equal(existsSync(join(emptyFolder, 'timeline.json')), false)
        assert.equal(await page.locator('.session-row').count(), 0)

        await projectAction(page, 'new-project')
        await page.getByTestId('editor-agent-composer').waitFor()
        const root = join(home, 'projects')
        const created = readdirSync(root).filter((n) =>
          existsSync(join(root, n, 'timeline.json')),
        )
        assert.equal(created.length, 1)
        workspace = join(root, created[0]!)
        await page.locator('.editor-workspace').waitFor()
        await page
          .getByRole('region', { name: 'Cutroom Agent', exact: true })
          .waitFor()
        await page.getByRole('textbox', { name: '消息输入框' }).waitFor()
        assert.equal(await page.getByLabel('消息输入框').count(), 1)
        assert.ok(existsSync(join(workspace, 'timeline.json')))
        sessionId = workspaceSession(workspace)
        assert.ok(sessionId)
        const history = await page.evaluate(async (id) => {
          const bridge = (
            window as unknown as {
              emperor?: {
                invokeCore: (
                  operation: string,
                  input: Record<string, unknown>,
                ) => Promise<unknown>
              }
            }
          ).emperor
          if (!bridge) return { error: 'no bridge' }
          try {
            const result = (await bridge.invokeCore('sessions.history', {
              sessionId: id,
            })) as { events?: unknown[] }
            return { events: result.events?.length ?? -1 }
          } catch (error) {
            return { error: String(error) }
          }
        }, sessionId)
        assert.equal(history.error, undefined)
        assert.ok((history.events ?? -1) >= 0)
        assert.equal(readProject(workspace).clips.length, 0)
      },
    )

    await check(
      'structure tree fills the stage and the Agent composer sits at its lower center',
      async () => {
        const dock = page.getByTestId('editor-agent-only-dock')
        const agent = (await dock.boundingBox())!
        const tree = (await page.getByTestId('editor-stage').boundingBox())!
        assert.ok(agent.width >= 300 && agent.width < tree.width)
        await page
          .getByRole('button', { name: '添加附件与能力' })
          .click({ trial: true })
        assert.ok(
          Math.abs(agent.x + agent.width / 2 - (tree.x + tree.width / 2)) < 2,
        )
        const inset = tree.y + tree.height - agent.y - agent.height
        assert.ok(inset >= 0 && inset <= 16)
        const input = page.getByRole('textbox', { name: '消息输入框' })
        await input.fill('保留尚未发送的内容')
        await page
          .getByTestId('topbar-utility-group')
          .getByRole('button', { name: /创作库/ })
          .click()
        await page.getByRole('searchbox', { name: '搜索创作库' }).waitFor()
        await page.keyboard.press('Escape')
        await page
          .getByRole('searchbox', { name: '搜索创作库' })
          .waitFor({ state: 'hidden' })
        await input.waitFor()
        assert.equal(await input.innerText(), '保留尚未发送的内容')
        await input.fill('')
      },
    )

    await check(
      'native multi-import links video, copies stills and reads real metadata',
      async () => {
        await nativeSelection(app!, [video, image])
        await page
          .getByRole('button', { name: '导入素材', exact: true })
          .click()
        await until(() => {
          const current = readProject(workspace)
          return (
            current.assets.length === 2 &&
            current.assets[0]?.duration === 2 &&
            current.assets.every((asset) => (asset.width ?? 0) > 0)
          )
        }, 'imported media metadata')
        const current = readProject(workspace)
        assert.deepEqual(
          current.assets.map((asset) => asset.kind),
          ['video', 'image'],
        )
        for (const [index, asset] of current.assets.entries()) {
          const copy = join(workspace, asset.path)
          assert.ok(existsSync(copy))
          assert.equal(hash(copy), originalHashes[index])
          assert.equal(
            realpathSync(copy),
            asset.kind === 'video' ? video : copy,
          )
        }
        assert.equal(hash(video), originalHashes[0])
        assert.equal(hash(image), originalHashes[1])
      },
    )

    await check(
      'video and image clips play, seek, and advance across the boundary',
      async () => {
        await addAsset(workspace, 'interview.mp4', 0)
        await until(
          () => readProject(workspace).clips.length === 1,
          'video clip',
        )
        await addAsset(workspace, 'storyboard.png', 2)
        await reloadProject()
        await openRootPlayer(page)
        await until(
          () => readProject(workspace).clips.length === 2,
          'image clip',
        )
        await setInput('input[aria-label="播放位置"]', 0.5, 'input')
        await until(async () => {
          const time = await page
            .locator('.monitor-canvas video')
            .evaluate((element) => (element as HTMLVideoElement).currentTime)
          return Math.abs(time - 0.5) < 0.2
        }, 'video seek through workspace media')
        await setInput('input[aria-label="播放位置"]', 1.55, 'input')
        await page.getByRole('button', { name: '播放', exact: true }).click()
        await until(async () => {
          const playhead = await page
            .locator('input[aria-label="播放位置"]')
            .inputValue()
          return (
            Number(playhead) > 2.1 &&
            (await page.locator('.monitor-canvas img').first().isVisible())
          )
        }, 'playback across video to image')
        const hiddenVideo = page.locator('.monitor-canvas video')
        if (await hiddenVideo.count())
          assert.ok(!(await hiddenVideo.getAttribute('src'))?.endsWith('.png'))
        const pause = page.getByRole('button', { name: '暂停', exact: true })
        if (await pause.isVisible()) await pause.click()
        await setInput('input[aria-label="播放位置"]', 0.5, 'input')
        await until(async () => {
          const videoElement = page.locator('.monitor-canvas video')
          return (
            (await videoElement.isVisible()) &&
            (await videoElement.evaluate(
              (element) => (element as HTMLVideoElement).readyState,
            )) >= 1
          )
        }, 'video reload after image playback')
        assert.equal(await page.locator('.media-error').count(), 0)
        for (const name of ['导入素材']) {
          const contrast = await buttonContrast(
            page.getByRole('button', { name, exact: true }),
          )
          assert.ok(
            contrast.ratio >= 4.5,
            `${name} contrast: ${contrast.foreground} on ${contrast.background}`,
          )
        }
        await page.screenshot({ path: join(shots, 'workspace-1440-dark.png') })
      },
    )

    await check(
      'player supports fine paused seeks; Core trims and restores the clip',
      async () => {
        await openRootPlayer(page)
        for (const time of [1.27, 1.28]) {
          await setInput('input[aria-label="播放位置"]', time, 'input')
          await until(
            () =>
              page
                .locator('[data-preview-active=true] video')
                .first()
                .evaluate(
                  (v: HTMLVideoElement, t) =>
                    !v.seeking && Math.abs(v.currentTime - t) < 0.005,
                  time,
                ),
            'paused fine seek',
          )
        }
        const clip = readProject(workspace).clips[0]!
        const trimmed = await projectEdit(page, workspace, {
          type: 'trimClip',
          clipId: clip.id,
          edge: 'right',
          sourceOut: 1.8,
        })
        assert.equal(trimmed.clips[0]!.sourceOut, 1.8)
        const restored = await projectEdit(page, workspace, 'undo')
        assert.equal(restored.clips[0]!.sourceOut, clip.sourceOut)
      },
    )

    await check(
      'adds a parallel video track and composites it above the main track',
      async () => {
        const initialProject = readProject(workspace)
        const imageAsset = initialProject.assets.find(
          (asset) => asset.kind === 'image',
        )!
        const created = await projectEdit(page, workspace, {
          type: 'addTrack',
          kind: 'video',
        })
        const overlayTrack = created.tracks.find(
          (t) => !initialProject.tracks.some((prior) => prior.id === t.id),
        )!
        assert.equal(overlayTrack.index, 1)
        const placed = await projectEdit(page, workspace, {
          type: 'addClip',
          assetId: imageAsset.id,
          trackId: overlayTrack.id,
          timelineStart: 1.25,
        })
        const clip = placed.clips.find((c) => c.trackId === overlayTrack.id)!
        assert.equal(clip.timelineStart, 1.25)
        const moved = await projectEdit(page, workspace, {
          type: 'moveClip',
          clipId: clip.id,
          trackId: clip.trackId,
          timelineStart: 0.5,
        })
        assert.equal(
          moved.clips.find((c) => c.id === clip.id)!.timelineStart,
          0.5,
        )
        const restored = await projectEdit(page, workspace, 'undo')
        const overlay = restored.clips.find((c) => c.id === clip.id)!
        assert.equal(overlay.timelineStart, 1.25)
        await reloadProject()
        await openRootPlayer(page)
        await setInput(
          'input[aria-label="播放位置"]',
          overlay.timelineStart + 0.1,
          'input',
        )
        await until(
          async () =>
            (await page
              .locator('.preview-layer[data-preview-active="true"]')
              .count()) === 2 &&
            (await page.locator('.monitor-canvas img').first().isVisible()),
          'two composited picture layers',
        )
        await page.screenshot({
          path: join(shots, 'workspace-two-tracks.png'),
        })
      },
    )

    await check(
      'extracts audio, transcribes with a provider fixture and edits generated captions',
      async () => {
        await page.getByTestId('fullscreen-close').click()
        const before = readProject(workspace)
        const revision = before.revision
        const assetId = before.assets.find((a) => a.kind === 'video')!.id
        const transcript = await page.evaluate(
          async (args) => {
            const result = await window.emperor!.invokeCore(
              'videoProject.transcribe',
              args,
            )
            if ('error' in result) throw Error(result.error.message)
            return result.transcript
          },
          { sessionId, assetId },
        )
        assert.ok(transcript.segments.length)
        const cues = buildSubtitleCues(
          before,
          new Map([[assetId, transcript.segments]]),
        )
        await projectEdit(page, workspace, { type: 'replaceSubtitles', cues })
        await reloadProject()
        await openRootPlayer(page)
        await until(
          () => readProject(workspace).subtitles.length > 0,
          'generated subtitles',
        )
        assert.equal(
          readProject(workspace).revision,
          revision + 1,
          'transcription and caption creation register one edit',
        )
        const subtitles = readProject(workspace).subtitles
        assert.ok(subtitles.some((cue) => cue.text.includes('第一句')))
        await setInput('input[aria-label="播放位置"]', 0.5, 'input')
        await until(
          async () =>
            (await page.locator('.subtitle-overlay').innerText()).includes(
              '第一句',
            ),
          'subtitle overlay',
        )
        await projectEdit(page, workspace, {
          type: 'updateSubtitle',
          subtitleId: subtitles[0]!.id,
          text: '改过的字幕',
        })
        await until(
          () =>
            readProject(workspace).subtitles.some(
              (cue) => cue.text === '改过的字幕',
            ),
          'edited subtitle text',
        )
        await page.screenshot({
          path: join(shots, 'workspace-subtitles.png'),
        })
      },
    )

    await check(
      'split, trim, ripple delete, undo and redo persist',
      async () => {
        const clip = readProject(workspace).clips[0]!
        await projectEdit(page, workspace, {
          type: 'splitClip',
          clipId: clip.id,
          timelineOffset: 0.8,
        })
        await until(
          () => readProject(workspace).clips.length === 4,
          'split clip',
        )
        let current = readProject(workspace)
        assert.equal(current.clips[0]?.sourceOut, 0.8)
        assert.equal(current.clips[1]?.sourceIn, 0.8)
        assert.equal(current.clips[1]?.timelineStart, 0.8)
        await projectEdit(page, workspace, {
          type: 'trimClip',
          clipId: current.clips[1]!.id,
          edge: 'left',
          sourceIn: 1,
        })
        await until(
          () => readProject(workspace).clips[1]?.sourceIn === 1,
          'trimmed source-in',
        )
        assert.equal(readProject(workspace).clips[1]?.timelineStart, 1)

        const removed = readProject(workspace).clips[1]!.id
        await projectEdit(page, workspace, {
          type: 'deleteClip',
          clipId: removed,
        })
        await until(
          () => readProject(workspace).clips.length === 3,
          'ripple delete',
        )
        assert.ok(
          !readProject(workspace).clips.some((clip) => clip.id === removed),
        )
        await projectEdit(page, workspace, 'undo')
        await until(
          () => readProject(workspace).clips.length === 4,
          'undo delete',
        )
        await projectEdit(page, workspace, 'redo')
        await until(
          () => readProject(workspace).clips.length === 3,
          'redo delete',
        )
        assert.ok(
          !readProject(workspace).clips.some((clip) => clip.id === removed),
        )
        current = readProject(workspace)
        assert.ok(current.revision >= 8)
        assert.ok(current.tracks.every((track) => track.kind === 'video'))
        assert.ok(
          current.clips.every((clip) => typeof clip.volume === 'number'),
        )
      },
    )

    await check(
      'ripple range shortens all tracks and undo restores them',
      async () => {
        const original = readProject(workspace)
        const first = original.clips[0]!
        const length = (first.sourceOut - first.sourceIn) / first.speed
        const following = original.clips.find(
          (clip) =>
            clip.timelineStart >= first.timelineStart + length &&
            clip.trackId !== first.trackId,
        )
        assert.ok(following, 'fixture needs a later clip on a parallel track')
        await projectEdit(page, workspace, {
          type: 'rippleDeleteRange',
          start: first.timelineStart,
          end: first.timelineStart + length,
        })
        await until(
          () => readProject(workspace).revision === original.revision + 1,
          'ripple range save',
        )
        const updated = readProject(workspace)
        assert.ok(!updated.clips.some((clip) => clip.id === first.id))
        const shifted = updated.clips.find((clip) => clip.id === following.id)
        assert.ok(shifted)
        assert.ok(
          Math.abs(shifted.timelineStart - (following.timelineStart - length)) <
            1e-6,
        )
        await projectEdit(page, workspace, 'undo')
        await until(
          () => readProject(workspace).revision === updated.revision + 1,
          'ripple range undo',
        )
        assert.deepEqual(readProject(workspace).clips, original.clips)
        assert.deepEqual(readProject(workspace).subtitles, original.subtitles)
      },
    )

    await reloadProject()
    const exportButton = page.getByTestId('editor-export')
    const exports = join(sources, 'exports')
    mkdirSync(exports)
    await check(
      'the export dialog can be canceled without changing the project',
      async () => {
        const revision = readProject(workspace).revision
        await exportButton.click()
        const dialog = page.getByRole('dialog', { name: '导出成片' })
        await dialog.waitFor()
        await page.keyboard.press('Delete')
        await page.keyboard.press('Meta+z')
        await dialog.getByRole('button', { name: '取消', exact: true }).click()
        await dialog.waitFor({ state: 'hidden' })
        assert.deepEqual(readdirSync(exports), [])
        assert.equal(readProject(workspace).revision, revision)
      },
    )

    if (realExport) {
      await check(
        'exports a decodable 1080p 30 fps MP4 with audio through the delivery dialog',
        async () => {
          const project = readProject(workspace)
          const mediaHashes = project.assets.map((asset) =>
            hash(join(workspace, asset.path)),
          )
          const destination = join(exports, '剪辑 成片', '剪辑 成片.mp4')
          await nativeSelection(app!, [exports])
          await exportMovie(page, exports, '剪辑 成片')
          assert.ok(existsSync(destination))
          assert.deepEqual(readdirSync(exports), ['剪辑 成片'])
          const delivered = join(exports, '剪辑 成片')
          assert.deepEqual(
            readdirSync(delivered).sort(),
            ['剪辑 成片.mp4', '封面.jpg'].sort(),
          )
          runMediaCommand('ffmpeg', [
            '-v',
            'error',
            '-xerror',
            '-i',
            join(delivered, '封面.jpg'),
            '-f',
            'null',
            '-',
          ])
          assert.equal(readProject(workspace).revision, project.revision)
          assert.deepEqual(
            project.assets.map((asset) => hash(join(workspace, asset.path))),
            mediaHashes,
          )
          const probe = JSON.parse(
            runMediaCommand('ffprobe', [
              '-v',
              'error',
              '-show_entries',
              'stream=codec_type,codec_name,width,height,r_frame_rate:format=format_name,duration',
              '-of',
              'json',
              destination,
            ]).toString('utf8'),
          ) as {
            streams: Array<{
              codec_type: string
              codec_name: string
              width?: number
              height?: number
              r_frame_rate?: string
            }>
            format: { format_name: string; duration: string }
          }
          const picture = probe.streams.find(
            (stream) => stream.codec_type === 'video',
          )
          const audio = probe.streams.find(
            (stream) => stream.codec_type === 'audio',
          )
          assert.equal(picture?.codec_name, 'h264')
          assert.equal(picture.width, 1920)
          assert.equal(picture.height, 1080)
          assert.equal(picture.r_frame_rate, '30/1')
          assert.equal(audio?.codec_name, 'aac')
          assert.ok(probe.format.format_name.split(',').includes('mp4'))
          const duration = Number(probe.format.duration)
          // The original two-second video and three-second still outlast the overlay.
          const expectedEnd = Math.max(
            ...project.clips.map(
              (clip) =>
                clip.timelineStart +
                (clip.sourceOut - clip.sourceIn) / clip.speed,
            ),
          )
          assert.equal(expectedEnd, 5)
          assert.ok(
            Math.abs(duration - expectedEnd) < 1 / 30,
            `duration ${duration}`,
          )
          runMediaCommand('ffmpeg', [
            '-v',
            'error',
            '-xerror',
            '-i',
            destination,
            '-map',
            '0:v:0',
            '-map',
            '0:a:0',
            '-f',
            'null',
            '-',
          ])
          const samples = runMediaCommand('ffmpeg', [
            '-v',
            'error',
            '-i',
            destination,
            '-ss',
            '0.15',
            '-t',
            '0.35',
            '-map',
            '0:a:0',
            '-ac',
            '1',
            '-ar',
            '8000',
            '-f',
            's16le',
            '-',
          ])
          let peak = 0
          for (let offset = 0; offset < samples.length; offset += 2)
            peak = Math.max(peak, Math.abs(samples.readInt16LE(offset)))
          assert.ok(peak > 1000, `expected the source tone, got peak ${peak}`)
          return {
            width: picture.width,
            height: picture.height,
            fps: picture.r_frame_rate,
            duration,
            audio: audio.codec_name,
          }
        },
      )
    } else {
      process.stderr.write(
        'editing: real MP4 output check skipped because FFmpeg or ffprobe is unavailable on PATH\n',
      )
    }

    await check(
      'canvas, transform, original audio and revision save',
      async () => {
        const current = readProject(workspace)
        const videoClip = current.clips.find(
          (clip) =>
            current.assets.find((asset) => asset.id === clip.assetId)?.kind ===
            'video',
        )!
        await projectEdit(page, workspace, {
          type: 'updateClip',
          clipId: videoClip.id,
          transform: { ...videoClip.transform, scale: 1.25 },
          volume: 0.35,
          muted: true,
        })
        await projectEdit(page, workspace, {
          type: 'updateCanvas',
          fit: 'cover',
          background: '#123456',
        })
        await until(() => {
          const current = readProject(workspace)
          return (
            current.clips[0]?.transform.scale === 1.25 &&
            current.clips[0].volume === 0.35 &&
            current.clips[0].muted &&
            current.canvas.fit === 'cover' &&
            current.canvas.background === '#123456'
          )
        }, 'clip and canvas parameters')
        finalRevision = readProject(workspace).revision
        assert.equal(hash(video), originalHashes[0])
        assert.equal(hash(image), originalHashes[1])
      },
    )

    await check(
      'Agent clears accepted input, applies two edits without dialogs, undoes and focuses',
      async () => {
        await reloadProject()
        const clip = readProject(workspace).clips[0]!
        assert.ok(clip)
        const targetOut = Number(
          (
            clip.sourceIn + Math.min(0.8, (clip.sourceOut - clip.sourceIn) / 2)
          ).toFixed(2),
        )
        assert.ok(targetOut > clip.sourceIn && targetOut < clip.sourceOut)
        const before = readProject(workspace)
        const volume = clip.volume === 0.25 ? 0.5 : 0.25
        let releaseFirstRequest!: () => void
        const firstRequest = new Promise<void>((resolve) => {
          releaseFirstRequest = resolve
        })
        await page.evaluate(() => {
          const state = { shown: 0 }
          Object.assign(window, { editingApprovalReceipt: state })
          const selector = '[data-takeover="approval"]'
          const observer = new MutationObserver((changes) => {
            for (const change of changes) {
              for (const node of change.addedNodes) {
                if (!(node instanceof Element)) continue
                state.shown +=
                  Number(node.matches(selector)) +
                  node.querySelectorAll(selector).length
              }
            }
          })
          observer.observe(document.body, { childList: true, subtree: true })
        })
        model.enqueue(
          async () => {
            await firstRequest
            return toolStep('video_project_read', {})()
          },
          toolStep('video_edit_preview', {
            command: {
              type: 'trimClip',
              clipId: clip.id,
              sourceOut: targetOut,
            },
          }),
          toolStep('video_edit_apply', {
            expectedRevision: before.revision,
            command: {
              type: 'trimClip',
              clipId: clip.id,
              sourceOut: targetOut,
            },
          }),
          toolStep('video_edit_apply', {
            expectedRevision: before.revision + 1,
            command: { type: 'updateClip', clipId: clip.id, volume },
          }),
          textStep('已修剪片段并调整音量。'),
        )
        const input = page.getByRole('textbox', { name: '消息输入框' })
        try {
          await sendAgentPrompt('把第 1 段修剪短一点并降低音量')
          await page
            .getByTestId('editor-agent-composer')
            .getByRole('button', { name: '停止', exact: true })
            .waitFor()
          await until(
            async () => (await input.innerText()).trim() === '',
            'accepted Agent message clears input during the turn',
          )
          await input.fill('下一条新草稿')
        } finally {
          releaseFirstRequest()
        }
        await until(() => model.served.length >= 5, 'Agent tool results', 30000)
        await expectAgentReply('已修剪片段并调整音量。')
        const afterTrim = readProject(workspace)
        assert.equal(afterTrim.revision, before.revision + 2)
        assert.equal(afterTrim.clips[0]?.sourceOut, targetOut)
        assert.equal(afterTrim.clips[0]?.volume, volume)
        assert.equal(await input.innerText(), '下一条新草稿')

        model.enqueue(
          toolStep('video_edit_history', { action: 'undo' }),
          textStep('已经撤销。'),
        )
        await sendAgentPrompt('撤销刚才的修改')
        await until(
          () => readProject(workspace).clips[0]?.volume === clip.volume,
          'Agent undo',
        )
        await expectAgentReply('已经撤销。')
        assert.equal(readProject(workspace).clips[0]?.sourceOut, targetOut)
        assert.equal(
          await page.evaluate(
            () =>
              (
                window as unknown as {
                  editingApprovalReceipt: { shown: number }
                }
              ).editingApprovalReceipt.shown,
          ),
          0,
        )

        const focusClip = readProject(workspace).clips[0]!
        model.enqueue(
          toolStep('video_project_focus', {
            clipId: focusClip.id,
            time: 0.4,
          }),
          textStep('已经定位到第 1 段。'),
        )
        await sendAgentPrompt('定位到第 1 段')
        await expectAgentReply('已经定位到第 1 段。')
        await until(async () => {
          const playhead = Number(
            await page.locator('input[aria-label="播放位置"]').inputValue(),
          )
          return Math.abs(playhead - 0.4) < 0.05
        }, 'Agent focus')
        assert.ok(model.served.length >= 8)
        assert.equal(model.errors.length, 0)
        finalRevision = readProject(workspace).revision
      },
    )

    await check(
      'Agent reads the cached transcript via the desktop MCP bridge',
      async () => {
        const current = readProject(workspace)
        const videoClip = current.clips.find(
          (clip) =>
            current.assets.find((asset) => asset.id === clip.assetId)?.kind ===
            'video',
        )!
        assert.ok(videoClip)
        model.enqueue(
          toolStep('video_transcribe', { clipId: videoClip.id }),
          textStep('我读到了这段台词。'),
        )
        await sendAgentPrompt('读一下这段视频的台词')
        await expectAgentReply('我读到了这段台词。')
        const transcript = await page.evaluate(
          async (input) => {
            const result = await window.emperor!.invokeCore(
              'videoProject.transcript',
              input,
            )
            if (result && 'error' in result) throw Error(result.error.message)
            return result
          },
          { sessionId, assetId: videoClip.assetId },
        )
        assert.ok(JSON.stringify(transcript).includes('第一句'))
        assert.equal(model.errors.length, 0)
      },
    )

    await check(
      'responsive library and light theme remain usable',
      async () => {
        const theme = page.getByTestId('editor-theme-toggle')
        await theme.click()
        await sizeWorkbench(app!, page, { width: 1100, height: 700 })
        await showAgent()
        await until(
          () =>
            page.evaluate(
              () => document.documentElement.dataset.theme === 'light',
            ),
          'light theme',
        )
        // The player stays mounted offscreen when the Agent has focus.
        // Measure the visible canvas after ResizeObserver fits the preview.
        const viewport = page.viewportSize()
        assert.ok(viewport)
        await openRootPlayer(page)
        const canvas = page.locator(
          '[data-testid="single-player-host"][data-mode="fullscreen"] .monitor-canvas',
        )
        await until(async () => {
          const box = await canvas.boundingBox()
          assert.ok(
            box &&
              box.x >= 0 &&
              box.y >= 0 &&
              box.width >= viewport.width / 2 &&
              box.x + box.width <= viewport.width + 1 &&
              box.y + box.height <= viewport.height + 1 &&
              Math.abs(box.width / box.height - 16 / 9) < 0.015,
            'visible 16:9 preview ' + JSON.stringify({ box, viewport }),
          )
          return true
        }, 'resized program monitor')
        await page.getByTestId('fullscreen-close').click()
        await page.getByRole('textbox', { name: '消息输入框' }).waitFor()
        assert.equal(
          await page.locator('.editor-tool-rail, .sidebar-root').count(),
          0,
        )
        await page
          .getByTestId('topbar-utility-group')
          .getByRole('button', { name: /创作库/ })
          .click()
        const library = page.locator('.cr-creative')
        const assets = library.getByRole('button', {
          name: '素材',
          exact: true,
        })
        await assets.click()
        const thumbnail = library
          .locator(
            '.resource-preview :is(img,video)[src^="app://workspace-media/"]',
          )
          .first()
        await thumbnail.waitFor()
        assert.equal(await thumbnail.getAttribute('crossorigin'), 'anonymous')
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        const bounds = await library.boundingBox()
        assert.ok(
          bounds &&
            bounds.x >= 0 &&
            bounds.y >= 0 &&
            bounds.x + bounds.width <= viewport.width + 1 &&
            bounds.y + bounds.height <= viewport.height + 1,
          'library inside the viewport ' + JSON.stringify({ bounds, viewport }),
        )
        const contrast = await buttonContrast(assets)
        assert.ok(
          contrast.ratio >= 4.5,
          'light library contrast ' + JSON.stringify(contrast),
        )
        await page.screenshot({
          path: join(shots, 'workspace-1100-light-library.png'),
        })
        await page.keyboard.press('Escape')
        await library.waitFor({ state: 'hidden' })
        await theme.click()
        await sizeWorkbench(app!, page)
        await until(
          () =>
            page.evaluate(
              () => document.documentElement.dataset.theme === 'dark',
            ),
          'restore dark theme',
        )
      },
    )

    await check(
      'player range references append to the unsent Agent draft',
      async () => {
        await verifyPlayerReference(workspace, model)
      },
    )

    await app.close()
    app = null
    app = await launch(home)
    await check(
      'restart restores the same workspace, session and saved revision',
      async () => {
        await projectAction(page, 'manage-all')
        await page.getByTestId(`recent-project-${sessionId}`).click()
        await page.locator('.editor-workspace').waitFor({ timeout: 30_000 })
        await until(
          () => readProject(workspace).revision === finalRevision,
          'persisted revision',
        )
        assert.equal(readProject(workspace).canvas.background, '#123456')
        assert.equal(readProject(workspace).clips[0]?.muted, true)
        assert.equal(readProject(workspace).tracks.length, 2)
        assert.ok(
          readProject(workspace).subtitles.some(
            (cue) => cue.text === '改过的字幕',
          ),
        )
        await page.getByRole('textbox', { name: '消息输入框' }).waitFor()
        assert.equal(workspaceSession(workspace), sessionId)
        await expectAgentReply('已经定位到第 1 段。')
        await page.locator('.editor-workspace').waitFor()
        await page.screenshot({ path: join(shots, 'workspace-restored.png') })
        assert.equal(model.errors.length, 0)
      },
    )

    await check(
      'reopens a project with missing media, relinks it and preserves its clips',
      async () => {
        const before = readProject(workspace)
        const missing = before.assets.find((asset) => asset.kind === 'video')!
        const clipIds = before.clips
          .filter((clip) => clip.assetId === missing.id)
          .map((clip) => clip.id)
        assert.ok(clipIds.length > 0)
        await app!.close()
        app = null
        const moved = join(sources, 'moved-interview.mp4')
        renameSync(video, moved)
        assert.equal(existsSync(join(workspace, missing.path)), false)
        app = await launch(home)
        await page.locator('.editor-workspace').waitFor()
        const offline = page.locator('.editor-offline-bar')
        const relink = page.getByRole('dialog', { name: '链接原片' })
        await relink.getByRole('button', { name: '稍后处理' }).click()
        await offline.getByText(/1 个原片离线/).waitFor()
        await offline.getByRole('button', { name: '重新链接' }).click()
        await relink
          .locator('[data-asset-id="' + missing.id + '"]')
          .getByText('待链接')
          .waitFor()
        await nativeSelection(app!, [moved])
        await relink.getByRole('button', { name: '选择原片' }).click()
        await relink.getByText(/已恢复 1 个原片/).waitFor()
        await relink.getByRole('button', { name: '完成' }).click()
        await offline.waitFor({ state: 'hidden' })
        await until(
          () => realpathSync(join(workspace, missing.path)) === moved,
          'relinked video',
        )
        const after = readProject(workspace)
        const restored = after.assets.find((asset) => asset.id === missing.id)!
        assert.equal(hash(join(workspace, restored.path)), originalHashes[0])
        assert.deepEqual(
          after.clips
            .filter((clip) => clip.assetId === missing.id)
            .map((clip) => clip.id),
          clipIds,
        )
        assert.equal(workspaceSession(workspace), sessionId)
        assert.deepEqual(after.subtitles, before.subtitles)
        await openRootPlayer(page)
        await until(async () => {
          const preview = page.locator('.monitor-canvas video:visible').first()
          return (
            (await preview.count()) === 1 &&
            (await preview.evaluate(
              (element) => (element as HTMLVideoElement).readyState >= 2,
            ))
          )
        }, 'relinked video preview')
        assert.equal(await page.locator('.media-error').count(), 0)
      },
    )
  } catch (error) {
    if (!(error instanceof Abort))
      report({
        suite: SUITE,
        name: 'runner',
        ok: false,
        ms: 0,
        error:
          error instanceof Error
            ? (error.stack ?? error.message)
            : String(error),
      })
  } finally {
    await app?.close().catch(() => undefined)
    await model.close()
    rmSync(accountRoot, { recursive: true, force: true })
    rmSync(sources, { recursive: true, force: true })
    rmSync(emptyFolder, { recursive: true, force: true })
    process.stdout.write('E2E-DONE\n')
  }
}
void main().then(() =>
  process.exit(results.every((result) => result.ok) ? 0 : 1),
)
