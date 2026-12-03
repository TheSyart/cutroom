/**
 * Safe executable discovery and non-interactive command execution for official
 * external CLIs (`agy`, `gemini`, `codex`).
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { accessSync, constants, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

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
    return { status: 0, stdout: String(stdout ?? ''), stderr: String(stderr ?? '') }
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

export function terminateChildProcess(child: ChildProcess | null | undefined): void {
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
