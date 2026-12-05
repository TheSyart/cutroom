import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { access, open, realpath, stat } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { delimiter, extname, isAbsolute, join, resolve, sep } from 'node:path'
import { DouyinCliError } from './response'
import { managedDouyinBinary } from './install'

export interface Binary {
  path: string
  identity: string
}
export interface CliRuntime {
  locate(): Promise<Binary | null>
  run(path: string, args: string[], signal?: AbortSignal): Promise<string>
  readQr(path: string): Promise<string>
  now(): number
}
export const requiredHelp: ReadonlyArray<
  readonly [string, string, ...string[]]
> = [
  ['auth', 'login', '--begin', '--complete', '--force'],
  ['auth', 'status'],
  ['auth', 'logout'],
  ['video', 'list', '--count', '--min-time', '--max-time'],
  ['video', 'text', '--video-id'],
  ['user', 'favorites', '--count', '--min-time', '--max-time'],
]

async function readQr(path: string) {
  if (!isAbsolute(path) || extname(path).toLowerCase() !== '.png')
    throw new DouyinCliError('qr')
  try {
    const file = await open(
      path,
      constants.O_RDONLY |
        (constants.O_NOFOLLOW ?? 0) |
        (constants.O_NONBLOCK ?? 0),
    )
    try {
      const info = await file.stat()
      if (!info.isFile() || info.size < 24 || info.size > 1_048_576)
        throw new DouyinCliError('qr')
      const buf = Buffer.alloc(info.size)
      const { bytesRead } = await file.read(buf, 0, info.size, 0)
      if (
        bytesRead !== info.size ||
        !buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
        buf.toString('ascii', 12, 16) !== 'IHDR'
      )
        throw new DouyinCliError('qr')
      return 'data:image/png;base64,' + buf.toString('base64')
    } finally {
      await file.close()
    }
  } catch {
    throw new DouyinCliError('qr')
  }
}

export function localRuntime(
  executablePath?: string,
  managedRoot?: string,
): CliRuntime {
  const env: NodeJS.ProcessEnv = {}
  // Pin the credential backend and OS user for this service. Exclude API keys,
  // injected runtimes and unrelated environment from the child process.
  for (const name of [
    'HOME',
    'USER',
    'LOGNAME',
    'PATH',
    'USERPROFILE',
    'LOCALAPPDATA',
    'APPDATA',
    'SystemRoot',
    'SYSTEMROOT',
    'XDG_CONFIG_HOME',
    'XDG_DATA_HOME',
    'XDG_CACHE_HOME',
    'XDG_RUNTIME_DIR',
    'DBUS_SESSION_BUS_ADDRESS',
    'TMPDIR',
    'TMP',
    'TEMP',
    'LANG',
    'LC_ALL',
    'HTTP_PROXY',
    'HTTPS_PROXY',
    'NO_PROXY',
    'http_proxy',
    'https_proxy',
    'no_proxy',
    'SSL_CERT_FILE',
    'SSL_CERT_DIR',
    'DOUYIN_OPEN_CLI_AUTH_DIR',
  ]) {
    if (process.env[name] !== undefined) env[name] = process.env[name]
  }
  const cwd = homedir()
  const win = process.platform === 'win32'
  const filename = win ? 'douyin-open-cli.exe' : 'douyin-open-cli'
  const defaults = win
    ? env.LOCALAPPDATA
      ? [join(env.LOCALAPPDATA, 'douyin-open-cli', 'bin')]
      : []
    : [join(cwd, '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin']
  const work = resolve(process.cwd())
  const temporary = resolve(tmpdir())
  const isCommandDir = (dir: string) => {
    const full = resolve(dir)
    return (
      isAbsolute(dir) &&
      !full.split(sep).includes('node_modules') &&
      full !== temporary &&
      !full.startsWith(temporary + sep) &&
      full !== work &&
      (work === cwd || !full.startsWith(work + sep))
    )
  }
  const dirs = new Set([
    ...defaults,
    ...(env.PATH ?? '').split(delimiter).filter(isCommandDir),
  ])
  const managed = managedRoot
    ? managedDouyinBinary(managedRoot, process.platform)
    : undefined
  const paths = executablePath
    ? [executablePath]
    : [
        ...(managed ? [managed] : []),
        ...[...dirs].map((dir) => join(dir, filename)),
      ]
  return {
    now: Date.now,
    readQr,
    async locate() {
      for (const path of paths) {
        if (!isAbsolute(path)) continue
        try {
          const file = await realpath(path)
          await access(file, constants.X_OK)
          const info = await stat(file, { bigint: true })
          if (info.isFile())
            return {
              path: file,
              identity: [info.dev, info.ino, info.size, info.mtimeNs].join(':'),
            }
        } catch {
          /* Keep checking known installation locations. */
        }
      }
      return null
    },
    run(path, args, signal) {
      return new Promise((done, fail) => {
        execFile(
          path,
          args,
          {
            env,
            cwd,
            signal,
            windowsHide: true,
            shell: false,
            timeout: 30_000,
            maxBuffer: 4 * 1024 * 1024,
            encoding: 'utf8',
          },
          (err, stdout) => {
            if (signal?.aborted) {
              fail(new DouyinCliError('cancelled'))
              return
            }
            if (err && typeof err.code !== 'number') {
              fail(new DouyinCliError(err.killed ? 'network' : 'failed'))
              return
            }
            // Official business errors exit nonzero with a structured JSON envelope.
            if (err && !stdout.trim().startsWith('{')) {
              fail(new DouyinCliError('failed'))
              return
            }
            done(stdout)
          },
        )
      })
    },
  }
}
