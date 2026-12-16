#!/usr/bin/env node
// Real Electron acceptance for CR-REUSE: an external MCP client drives Cutroom
// with no approval popup while the desktop window follows the project live.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

import process from 'node:process'
import { createRequire } from 'node:module'
import { bundle } from '../../scripts/motion-library/library.mjs'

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
writeFileSync(
  join(state, 'model_config.json'),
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

const receipt = { runRoot, checks: [], errors: [] }
const ok = (name, detail) => {
  receipt.checks.push({ name, ok: true, detail })
  console.log('PASS', name, detail ? JSON.stringify(detail) : '')
}
const env = {
  ...process.env,
  CUTROOM_REUSE_PUBLISH: '0',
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
  const bin = '/Applications/Cutroom.app/Contents/MacOS/Cutroom'
  app = (await import('node:child_process')).spawn(
    bin,
    [
      '--user-data-dir=' + join(runRoot, 'profile'),
      '-ApplePersistenceIgnoreState',
      'YES',
    ],
    { env, stdio: 'ignore' },
  )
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

  const tools = (await client.listTools()).tools
  if (tools.length !== 34) throw Error('unexpected MCP tool count')
  ok('tools', { count: tools.length })
  const invoke = async (name, args) => {
    const res = await call(name, args)
    if (res.isError)
      throw Error(name + ' ' + JSON.stringify(res.content).slice(0, 500))
    return parse(res)
  }

  const dir = 'dist/motion-ports/app-acceptance/'
  const mod = { exports: {} }
  new Function(
    'module',
    'require',
    bundle(
      "export {recipes, recipeFrames} from './packages/core/src/editing/reuse/recipe'",
    ),
  )(mod, createRequire(import.meta.url))
  const { recipes, recipeFrames } = mod.exports
  const pins = JSON.parse(
    readFileSync('packages/core/src/editing/reuse/port-lock.json'),
  )
  execFileSync('mkdir', ['-p', dir])
  await invoke('cutroom_project', { action: 'create', name: '本机动效检验' })
  const checks = []
  for (const id of [...Object.keys(pins), 'MF1', 'MF2']) {
    const res = await invoke('video_resource_search', {
      mode: 'discover',
      intent: { goal: id, kinds: ['recipe'] },
    })
    const ref = res.hits[0].ref
    if (ref.id !== id || ref.version !== recipes.get(id).version)
      throw Error('mismatch ' + id)
    const [detail] = await invoke('video_resource_read', {
      mode: 'detail',
      queryId: res.queryId,
      refs: [ref],
    })
    if (
      detail.durationMs !== Math.round((recipeFrames(id) * 1000) / 30) ||
      detail.port?.digest !== pins[id]?.digest ||
      (pins[id] && detail.source !== 'motion-port:' + id) ||
      (!pins[id] && detail.source !== 'references/draw.md#' + id)
    )
      throw Error('metadata ' + id + ' ' + JSON.stringify(detail).slice(0, 320))
    checks.push({ ...ref, durationMs: detail.durationMs, port: detail.port })
  }
  writeFileSync(
    dir + 'installed.json',
    JSON.stringify({ bin, checks }, null, 2),
  )
  console.log('installed', checks.length)
} finally {
  await client?.close()
  app?.kill()
}
