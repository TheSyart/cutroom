#!/usr/bin/env node
import manifest from '../package.json' with { type: 'json' }
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { spawn, execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'

function defaultDataRoot() {
  if (process.env.CUTROOM_DATA_DIR) return process.env.CUTROOM_DATA_DIR
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'Cutroom')
  }
  if (process.platform === 'win32') {
    return join(
      process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'),
      'Cutroom',
    )
  }
  return join(
    process.env.XDG_CONFIG_HOME || join(homedir(), '.config'),
    'Cutroom',
  )
}

async function tryLaunchDesktop() {
  try {
    if (process.platform === 'darwin') {
      await promisify(execFile)('/usr/bin/open', [
        '-b',
        'com.video-edit-agent.desktop',
      ])
      return true
    }
    if (process.platform === 'win32') {
      await promisify(execFile)('cmd', ['/c', 'start', '', 'cutroom://'], {
        windowsHide: true,
      })
      return true
    }
  } catch {
    return false
  }
  return false
}

function runBootstrapResponder(root, ready) {
  const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n')
  const SETUP_TEXT =
    '未检测到正在运行的 Cutroom 桌面端。请先安装并打开 Cutroom 应用（macOS / Windows），启动后自动通知客户端刷新 34 个工具。若仍只显示工程工具，请重新连接 Cutroom MCP。'
  let child = null
  let savedInit = null
  let initReplayed = false
  let initialized = false,
    advertised = false,
    checking = false
  const notifyReady = () => {
    if (!advertised && initialized) {
      advertised = true
      send({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' })
    }
  }
  const check = setInterval(async () => {
    if (!initialized || checking || advertised) return
    checking = true
    try {
      if (await ready()) notifyReady()
    } finally {
      checking = false
    }
  }, 1500)
  check.unref()

  function promoteToLiveChild() {
    if (child) return child
    child = spawn(
      process.execPath,
      [join(root, 'bin', 'cutroom-mcp-stdio.mjs')],
      { stdio: ['pipe', 'pipe', 'inherit'] },
    )
    const out = createInterface({ input: child.stdout, crlDelay: Infinity })
    out.on('line', (line) => {
      try {
        const parsed = JSON.parse(line)
        if (parsed.id === '__cutroom_bootstrap_init__') return
      } catch {
        // Forward non-internal lines as-is
      }
      process.stdout.write(line + '\n')
    })
    child.on('exit', () => {
      child = null
      initReplayed = false
      advertised = false
    })
    if (savedInit && !initReplayed) {
      initReplayed = true
      child.stdin.write(
        JSON.stringify({ ...savedInit, id: '__cutroom_bootstrap_init__' }) +
          '\n',
      )
      child.stdin.write(
        JSON.stringify({
          jsonrpc: '2.0',
          method: 'notifications/initialized',
        }) + '\n',
      )
    }
    return child
  }

  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  let queue = Promise.resolve()
  rl.on('line', (line) => {
    queue = queue.then(async () => {
      let msg
      try {
        msg = JSON.parse(line)
      } catch {
        send({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Invalid JSON' },
        })
        return
      }
      if (msg.method === 'initialize') savedInit = msg
      if (child) {
        child.stdin.write(line + '\n')
        return
      }
      if (msg.method === 'notifications/initialized') {
        initialized = true
        return
      }
      if (msg.method !== 'initialize' && (await ready())) {
        notifyReady()
        const live = promoteToLiveChild()
        live.stdin.write(line + '\n')
        return
      }
      if (msg.method === 'initialize') {
        send({
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            protocolVersion: msg.params?.protocolVersion || '2025-03-26',
            capabilities: { tools: { listChanged: true } },
            serverInfo: { name: 'cutroom', version: manifest.version },
            instructions: SETUP_TEXT,
          },
        })
        return
      }
      if (msg.method === 'ping') {
        send({ jsonrpc: '2.0', id: msg.id, result: {} })
        return
      }
      if (msg.method === 'tools/list') {
        send({
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            tools: [
              {
                name: 'cutroom_project',
                description:
                  'Check Cutroom Desktop status and bind a local editing project.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    action: {
                      type: 'string',
                      enum: ['list', 'open', 'create', 'status'],
                    },
                    key: { type: 'string' },
                    name: { type: 'string' },
                  },
                  required: ['action'],
                },
              },
            ],
          },
        })
        return
      }
      if (msg.method === 'resources/list') {
        send({ jsonrpc: '2.0', id: msg.id, result: { resources: [] } })
        return
      }
      if (msg.method === 'prompts/list') {
        send({ jsonrpc: '2.0', id: msg.id, result: { prompts: [] } })
        return
      }
      if (msg.method === 'tools/call') {
        send({
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            isError: true,
            content: [{ type: 'text', text: SETUP_TEXT }],
          },
        })
        return
      }
      if (msg.id !== undefined) {
        send({
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32601, message: 'Method not found' },
        })
      }
    })
  })
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => {
      child?.kill(signal)
      process.exit(0)
    })
  }
}

async function run() {
  const args = process.argv.slice(2)
  if (args.includes('--version')) {
    process.stdout.write(manifest.version + '\n')
    return
  }
  if (args.includes('--help')) {
    process.stdout.write(
      'cutroom-mcp [--stdio] [--launch] [--bootstrap]\nUse CUTROOM_DATA_DIR to select a non-default Cutroom profile. --launch opens Cutroom Desktop if needed; --bootstrap enters graceful setup mode when Cutroom Desktop is not installed or running yet.\n',
    )
    return
  }
  if (args.some((a) => !['--stdio', '--launch', '--bootstrap'].includes(a)))
    throw new Error('Unsupported argument. Run cutroom-mcp --help.')
  const root = defaultDataRoot()
  const runtime = join(root, 'runtime', 'mcp-bridge.json')
  async function ready() {
    try {
      const { pid, url } = JSON.parse(await readFile(runtime, 'utf8'))
      if (
        !Number.isSafeInteger(pid) ||
        pid < 1 ||
        !/^http:\/\/127\.0\.0\.1:\d+$/.test(url)
      )
        return false
      process.kill(pid, 0)
      const file = await stat(join(root, 'bin', 'cutroom-mcp-stdio.mjs'))
      return file.isFile()
    } catch {
      return false
    }
  }
  if (!(await ready()) && args.includes('--launch')) {
    const launched = await tryLaunchDesktop()
    if (launched) {
      const until = Date.now() + 15000
      while (Date.now() < until && !(await ready())) await delay(150)
    }
  }
  if (!(await ready())) {
    if (args.includes('--bootstrap')) {
      runBootstrapResponder(root, ready)
      return
    }
    throw new Error(
      'Open a compatible Cutroom.app, or use --launch / --bootstrap. No running MCP host was found.',
    )
  }
  const child = spawn(
    process.execPath,
    [join(root, 'bin', 'cutroom-mcp-stdio.mjs')],
    { stdio: 'inherit' },
  )
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.once(signal, () => child.kill(signal))
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => resolve(code ?? (signal ? 1 : 0)))
  })
  process.exitCode = code
}
run().catch((error) => {
  process.stderr.write(error.message + '\n')
  process.exitCode = 1
})
