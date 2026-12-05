#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'

async function run() {
  const args = process.argv.slice(2)
  if (args.includes('--version')) {
    process.stdout.write('0.2.1\n')
    return
  }
  if (args.includes('--help')) {
    process.stdout.write(
      'cutroom-mcp [--stdio] [--launch]\nUse CUTROOM_DATA_DIR to select a non-default Cutroom profile. --launch opens the locally installed macOS Cutroom application if needed.\n',
    )
    return
  }
  if (args.some((a) => !['--stdio', '--launch'].includes(a)))
    throw new Error('Unsupported argument. Run cutroom-mcp --help.')
  const root =
    process.env.CUTROOM_DATA_DIR ||
    join(homedir(), 'Library', 'Application Support', 'Cutroom')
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
  if (
    !(await ready()) &&
    args.includes('--launch') &&
    process.platform === 'darwin'
  ) {
    await promisify(execFile)('/usr/bin/open', [
      '-b',
      'com.video-edit-agent.desktop',
    ])
    const until = Date.now() + 15000
    while (Date.now() < until && !(await ready())) await delay(150)
  }
  if (!(await ready()))
    throw new Error(
      'Open a compatible Cutroom.app, or use --launch on macOS. No running MCP host was found.',
    )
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
