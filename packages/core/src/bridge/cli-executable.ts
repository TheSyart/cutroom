/**
 * Safe executable discovery and non-interactive command execution for official
 * external CLIs (`agy`, `gemini`, `codex`).
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import {
  accessSync,
  constants,
  existsSync,
  realpathSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { compareAppVersions } from '../runtime/data-version'

const execFileAsync = promisify(execFile)

export function cliSearchPath(): string {
  const home = homedir()
  const extra = [
    join(home, '.local', 'bin'),
    join(home, '.grok', 'bin'),
    join(home, '.npm-global', 'bin'),
    join(home, '.volta', 'bin'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ]
  const existing = (process.env.PATH ?? '').split(':').filter(Boolean)
  return [...new Set([...extra, ...existing])].join(':')
}

function isExecutableFile(filePath: string): boolean {
  if (!existsSync(filePath)) return false
  try {
    accessSync(filePath, constants.X_OK)
    return true
  } catch {
    return false
  }
}

export function resolveCliExecutable(name: string): string | null {
  const dirs = cliSearchPath().split(':').filter(Boolean)
  for (const dir of dirs) {
    const candidate = join(dir, name)
    if (isExecutableFile(candidate)) return candidate
  }
  return null
}

/** Keep the shell's choice on a version tie. macOS GUI launches may only see an older npm install. */
export async function newestCodexExecutable(
  paths: readonly string[],
  versionOf: (path: string) => Promise<string>,
): Promise<string | null> {
  const probes = await Promise.all(
    paths.map(async (path) => {
      const output = await versionOf(path).catch(() => '')
      const version = /^codex-cli\s+(\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?)/m.exec(
        output,
      )?.[1]
      return { path, version }
    }),
  )
  let best = probes[0]
  for (const probe of probes) {
    if (
      probe.version &&
      (!best?.version ||
        (compareAppVersions(probe.version, best.version) ?? 0) > 0)
    )
      best = probe
  }
  return best?.path ?? null
}

let codexDiscovery: { key: string; result: Promise<string | null> } | undefined
export function resolveCodexExecutable(): Promise<string | null> {
  const shellCli = resolveCliExecutable('codex')
  const paths = shellCli ? [shellCli] : []
  if (process.platform === 'darwin') {
    for (const applications of [
      '/Applications',
      join(homedir(), 'Applications'),
    ]) {
      for (const app of ['ChatGPT.app', 'Codex.app']) {
        const root = join(applications, app, 'Contents', 'Resources')
        paths.push(
          join(root, 'codex-cli', 'CodexCLI.app', 'Contents', 'MacOS', 'codex'),
          join(root, 'codex'),
        )
      }
    }
  }
  const candidates = new Map<string, string>()
  const signature: unknown[] = []
  for (const path of paths) {
    if (!isExecutableFile(path)) continue
    try {
      const resolved = realpathSync(path)
      if (candidates.has(resolved)) continue
      const file = statSync(resolved)
      if (!file.isFile()) continue
      candidates.set(resolved, path)
      signature.push([resolved, file.ino, file.mtimeMs])
    } catch {
      /* A package manager may be replacing a CLI during discovery. */
    }
  }
  const key = JSON.stringify(signature)
  if (codexDiscovery?.key === key) return codexDiscovery.result
  const result = newestCodexExecutable(
    [...candidates.values()],
    async (path) =>
      (await runCliCommand(path, ['--version'], { timeoutMs: 3000 })).stdout,
  )
  codexDiscovery = { key, result }
  return result
}

export async function runCliCommand(
  executablePath: string,
  args: readonly string[],
  options: { timeoutMs?: number; cwd?: string } = {},
): Promise<{ status: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(executablePath, [...args], {
      timeout: options.timeoutMs ?? 15_000,
      killSignal: 'SIGKILL',
      cwd: options.cwd,
      maxBuffer: 8 * 1024 * 1024,
      env: {
        ...process.env,
        PATH: cliSearchPath(),
      },
    })
    return {
      status: 0,
      stdout: String(stdout ?? ''),
      stderr: String(stderr ?? ''),
    }
  } catch (error: unknown) {
    const err = error as {
      code?: number | string
      stdout?: string
      stderr?: string
      message?: string
    }
    const status = typeof err.code === 'number' ? err.code : 1
    return {
      status,
      stdout: String(err.stdout ?? ''),
      stderr: String(err.stderr ?? err.message ?? ''),
    }
  }
}

export function terminateChildProcess(
  child: ChildProcess | null | undefined,
): void {
  if (!child || child.killed || child.exitCode !== null) return
  try {
    child.kill('SIGTERM')
  } catch {
    return
  }
  const timer = setTimeout(() => {
    if (child.exitCode === null) {
      try {
        child.kill('SIGKILL')
      } catch {
        // Ignore already-exited process.
      }
    }
  }, 2_000)
  timer.unref()
}

/** Open macOS Terminal (or fallback shell) for interactive CLI sign-in. */
export function launchCliSignInTerminal(
  executablePath: string,
  args: readonly string[],
): boolean {
  if (process.platform !== 'darwin') return false
  const escaped = [executablePath, ...args]
    .map((part) => `'${part.replace(/'/g, `'\\''`)}'`)
    .join(' ')
  const script = `tell application "Terminal" to do script "${escaped.replace(/"/g, '\\"')}"\ntell application "Terminal" to activate`
  try {
    const child = spawn('/usr/bin/osascript', ['-e', script], {
      detached: true,
      stdio: 'ignore',
    })
    child.unref()
    return true
  } catch {
    return false
  }
}
