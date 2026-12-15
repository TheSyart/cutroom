// Isolated real desktop runs. Language mode is explicit because it spends host quota.
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
const root = resolve(import.meta.dirname, '../..')
const runId = randomUUID()
const dir = join(root, 'dist/reuse-qa', runId)
mkdirSync(dir, { recursive: true, mode: 0o700 })
const args = process.argv.slice(2)
const cases = args.length
  ? args
  : [
      '--archive',
      '--pair',
      ...'IH1 IH2 M3D2 C2 L21 V4 M1 X29 M25 Z5 K20 H6 R1 O45 O47 V6'.split(' '),
    ]
if (
  cases.includes('--language') &&
  cases.some((x) => !['--language', '--rebound'].includes(x))
)
  throw Error('Run --language separately')
const child = spawnSync(
  process.execPath,
  ['desktop/tests/reuse.e2e.mjs', ...cases],
  {
    cwd: root,
    env: {
      ...process.env,
      CUTROOM_REUSE_QA_DIR: dir,
      CUTROOM_FREESOUND_NETWORK: 'disabled',
      CUTROOM_REUSE_PUBLISH: '0',
    },
    encoding: 'utf8',
    timeout: 600000,
  },
)
const file = child.stdout
  ?.trim()
  .split('\n')
  .findLast((row) => row.startsWith('{"receipt":'))
const receipt = file
  ? JSON.parse(readFileSync(JSON.parse(file).receipt, 'utf8'))
  : null
const result = {
  runId,
  mode: cases.includes('--language') ? 'codex' : 'desktop-mcp',
  cases,
  status: child.status,
  receipt,
}
const path = join(dir, 'result.json')
writeFileSync(path, JSON.stringify(result, null, 2) + '\n', { mode: 0o600 })
console.log(path)
if (!receipt || receipt.error || child.status !== 0) process.exitCode = 1
