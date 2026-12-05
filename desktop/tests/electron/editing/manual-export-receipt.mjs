// From desktop after building: npx vite-node tests/electron/editing/manual-export-receipt.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron } from 'playwright-core'
import { ExportJobService } from '../../../../packages/core/src/editing/export-jobs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const root = await realpath(
  await mkdtemp(join(tmpdir(), 'cutroom-manual-receipt-')),
)
const state = join(root, 'state')
const source = join(root, 'source.mp4')
const env = {
  ...process.env,
  CUTROOM_DATA_DIR: state,
  CUTROOM_CACHE_DIR: join(root, 'cache'),
  CUTROOM_PROJECTS_DIR: root,
  VIDEO_EDIT_AGENT_DATA_DIR: state,
  EMPEROR_CONFIG_DIR: state,
}
delete env.ELECTRON_RUN_AS_NODE
delete env.VIDEO_EDIT_AGENT_LEGACY_MODEL_HOME
let app
try {
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=size=160x90:rate=30:duration=0.5',
    '-c:v',
    'libx264',
    source,
  ])
  app = await _electron.launch({
    cwd: desktop,
    env,
    args: ['.', '--user-data-dir=' + join(root, 'profile')],
  })
  const page = await app.firstWindow()
  await page.getByTestId('open-folder').waitFor({ timeout: 60_000 })
  const { snapshot, receipt, runId } = await page.evaluate(
    async ({ root, source, runId }) => {
      const bridge = window.emperor
      const invoke = async (op, input) => {
        const response = await bridge.invokeCore(op, input)
        if (response?.ok === false) throw new Error(JSON.stringify(response))
        return response
      }
      const created = await invoke('videoProject.create', {
        name: 'Manual receipt',
        parentDir: root,
      })
      const sessionId = created.sessionId
      bridge.setViewingSession(sessionId)
      const imported = await invoke('videoProject.importAssets', {
        sessionId,
        expectedRevision: created.project.revision,
        sourcePaths: [source],
      })
      const snapshot = await invoke('videoProject.mutate', {
        sessionId,
        expectedRevision: imported.project.revision,
        command: { type: 'addClip', assetId: imported.project.assets[0].id },
      })
      const receipt = await bridge.exportVideo({
        sessionId,
        projectId: snapshot.project.projectId,
        expectedRevision: snapshot.project.revision,
        runId,
        options: {
          directory: snapshot.projectPath,
          filename: 'desktop-export',
          brandOutro: false,
        },
      })
      return { snapshot, receipt, runId }
    },
    { root, source, runId: randomUUID() },
  )
  assert.equal(receipt.kind, 'done', JSON.stringify(receipt))
  assert.equal(receipt.runId, runId)
  const job = await new ExportJobService().status(snapshot, receipt.jobId)
  assert.equal(job.jobId, receipt.jobId)
  assert.equal(job.source, 'manual')
  assert.equal(job.status, 'succeeded')
  assert.equal(job.availability, 'available')
  assert.equal(job.projectId, snapshot.project.projectId)
  assert.equal(job.revision, receipt.revision)
  assert.equal(job.output.path, await realpath(receipt.path))
  const bytes = await readFile(receipt.path)
  assert.equal(job.output.sizeBytes, bytes.byteLength)
  assert.equal(
    job.output.sha256,
    createHash('sha256').update(bytes).digest('hex'),
  )
  console.log(
    JSON.stringify(
      {
        electron: await app.evaluate(() => process.versions.electron),
        receipt,
        job,
      },
      null,
      2,
    ),
  )
} finally {
  try {
    await app?.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
