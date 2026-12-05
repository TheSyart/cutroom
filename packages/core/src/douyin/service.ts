import { homedir } from 'node:os'
import { join } from 'node:path'
import { realpath } from 'node:fs/promises'
import type { z } from 'zod'
import { localRuntime, requiredHelp, type Binary, type CliRuntime } from './cli'
import {
  compareVersions,
  DouyinCliInstaller,
  managedDouyinBinary,
  type DouyinInstallProgress,
  type DouyinInstallStage,
} from './install'
import {
  DouyinCliError,
  loginInput,
  logoutInput,
  pageInput,
  pageResult,
  result,
  textInput,
  textResult,
} from './response'

export { DouyinCliError } from './response'
export const douyinInstallGuide =
  'https://lf-aihub.douyinpic.com/obj/developer/douyin-open-cli/douyin-open-cli-installation-guide.md'
type Install = Binary & { version: string }
export interface DouyinCliInfo {
  installed: boolean
  currentVersion: string | null
  latestVersion: string | null
  updateAvailable: boolean
  checkError: string | null
  path: string | null
  managed: boolean
}
export type DouyinInstallState = {
  status: 'idle' | DouyinInstallStage | 'done' | 'failed'
  percent: number
  message: string
  error?: string
  version?: string
}
export type DouyinStatus = DouyinCliInfo & {
  state:
    | 'missing'
    | 'incompatible'
    | 'signedOut'
    | 'pending'
    | 'connected'
    | 'expired'
    | 'denied'
    | 'cancelled'
  version?: string
  installGuide?: string
}
type Pending = {
  loginId: string
  install: Install
  expiresAt: number
  nextPollAt: number
  qrImage: string
}
type Login =
  | { state: 'connected' | 'expired' | 'denied' | 'cancelled' }
  | {
      state: 'pending'
      loginId: string
      expiresAt: number
      nextPollAt: number
      qrImage: string
    }
type PageInput = z.input<typeof pageInput>
function current(p: Pending): Login {
  return {
    state: 'pending',
    loginId: p.loginId,
    expiresAt: p.expiresAt,
    nextPollAt: p.nextPollAt,
    qrImage: p.qrImage,
  }
}
function epoch(value: unknown) {
  const n =
    typeof value === 'string' && !/^\d+$/.test(value)
      ? Date.parse(value)
      : Number(value)
  if (!Number.isSafeInteger(n) || n <= 0) throw new DouyinCliError('malformed')
  return n < 1e12 ? n * 1000 : n
}
function pollAfter(value: unknown) {
  if (value === undefined) return 5_000
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0 || n > 86_400)
    throw new DouyinCliError('malformed')
  return Math.max(1, n) * 1000
}
function same(a: Binary, b: Binary | null) {
  return b !== null && a.identity === b.identity && a.path === b.path
}

async function samePath(one: string, two: string): Promise<boolean> {
  try {
    return (await realpath(one)) === (await realpath(two))
  } catch {
    return one === two
  }
}

function installStageMessage(stage: DouyinInstallStage): string {
  switch (stage) {
    case 'resolving':
      return '正在校验官方最新版本…'
    case 'downloading':
      return '正在下载官方发行包…'
    case 'verifying':
      return '正在校验 SHA-256…'
    case 'extracting':
      return '正在解压官方发行包…'
    case 'validating':
      return '正在验证 CLI 版本…'
    case 'installing':
      return '正在写入托管目录…'
  }
}

export class DouyinCliService {
  private readonly io: CliRuntime
  private readonly installer?: DouyinCliInstaller
  private readonly managedPath?: string
  private cached: Install | undefined
  private pending: Pending | undefined
  private replaceCancelled = false
  private installBusy = false
  private installState: DouyinInstallState = {
    status: 'idle',
    percent: 0,
    message: '',
  }
  private tail = Promise.resolve()
  constructor(
    options: {
      runtime?: CliRuntime
      executablePath?: string
      managedRoot?: string
      installer?: DouyinCliInstaller
    } = {},
  ) {
    const managedRoot =
      options.managedRoot ??
      (options.installer || options.runtime
        ? undefined
        : join(homedir(), '.cutroom', 'runtime', 'douyin-open-cli'))
    this.managedPath = managedRoot
      ? managedDouyinBinary(managedRoot, process.platform)
      : undefined
    this.io =
      options.runtime ?? localRuntime(options.executablePath, managedRoot)
    this.installer =
      options.installer ??
      (managedRoot ? new DouyinCliInstaller({ root: managedRoot }) : undefined)
  }
  // SDK credentials, pending QR state and refreshes are shared per OS user.
  private exclusive<T>(work: () => Promise<T>) {
    const next = this.tail.then(work)
    this.tail = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }
  private async install(
    refresh = false,
    signal?: AbortSignal,
  ): Promise<Install> {
    const binary = await this.io.locate()
    if (this.cached && same(this.cached, binary)) return this.cached
    if (this.cached && !refresh) throw new DouyinCliError('changed')
    this.cached = undefined
    this.pending = undefined
    if (!binary) throw new DouyinCliError('missing')
    const version = (await this.io.run(binary.path, ['--version'], signal))
      .trim()
      .match(/^douyin-open-cli version (\d+\.\d+\.\d+(?:[-+][\w.-]+)?)$/)?.[1]
    if (!version) throw new DouyinCliError('incompatible')
    for (const [group, cmd, ...flags] of requiredHelp) {
      const help = await this.io.run(
        binary.path,
        [group, cmd, '--help'],
        signal,
      )
      if (
        !help.includes('douyin-open-cli ' + group + ' ' + cmd + ' [flags]') ||
        !flags.every((flag) => help.includes(flag))
      )
        throw new DouyinCliError('incompatible')
    }
    if (!same(binary, await this.io.locate()))
      throw new DouyinCliError('changed')
    return (this.cached = { ...binary, version })
  }
  private async call(install: Install, args: string[], signal?: AbortSignal) {
    if (signal?.aborted) throw new DouyinCliError('cancelled')
    if (!same(install, await this.io.locate()))
      throw new DouyinCliError('changed')
    const data = result(await this.io.run(install.path, args, signal))
    // The official launcher can update itself before executing the requested command.
    if (!same(install, await this.io.locate()))
      throw new DouyinCliError('changed')
    return data
  }
  private async account(install: Install) {
    const data = await this.call(install, ['auth', 'status'])
    if (typeof data.logged_in !== 'boolean')
      throw new DouyinCliError('malformed')
    const expired =
      data.credential_status === 'expired' ||
      data.reauthorization_reason === 'token_expired'
    const state = expired
      ? ('expired' as const)
      : data.logged_in
        ? ('connected' as const)
        : ('signedOut' as const)
    return { state, path: install.path, version: install.version }
  }
  private async cliInfo(signal?: AbortSignal): Promise<DouyinCliInfo> {
    const binary = await this.io.locate()
    let currentVersion: string | null = null
    if (binary) {
      try {
        const reported = await this.io.run(binary.path, ['--version'], signal)
        currentVersion =
          reported
            .trim()
            .match(
              /^douyin-open-cli version (\d+\.\d+\.\d+(?:[-+][\w.-]+)?)$/,
            )?.[1] ?? null
      } catch {
        currentVersion = null
      }
    }
    const checked = this.installer
      ? await this.installer.checkLatest(signal)
      : { latestVersion: null, checkError: null }
    const latestVersion = checked.latestVersion
    const updateAvailable =
      currentVersion !== null &&
      latestVersion !== null &&
      compareVersions(currentVersion, latestVersion) < 0
    return {
      installed: binary !== null,
      currentVersion,
      latestVersion,
      updateAvailable,
      checkError: checked.checkError,
      path: binary?.path ?? null,
      managed:
        binary !== null &&
        this.managedPath !== undefined &&
        (await samePath(binary.path, this.managedPath)),
    }
  }

  private async readStatus(signal?: AbortSignal): Promise<DouyinStatus> {
    const info = await this.cliInfo(signal)
    if (!info.installed) {
      return {
        ...info,
        state: 'missing',
        installGuide: douyinInstallGuide,
      }
    }
    try {
      const account = await this.account(await this.install(true, signal))
      return {
        ...info,
        state: account.state,
        path: account.path,
        version: account.version,
      }
    } catch (error) {
      if (
        error instanceof DouyinCliError &&
        (error.code === 'missing' || error.code === 'incompatible')
      ) {
        return {
          ...info,
          state: error.code,
          installGuide: douyinInstallGuide,
        }
      }
      throw error
    }
  }

  status() {
    return this.exclusive(() => this.readStatus())
  }

  installStatus(): DouyinInstallState {
    return { ...this.installState }
  }

  /**
   * Install or update the fixed managed binary. The official archive is
   * checksum-verified before anything in the target directory is touched.
   */
  installOrUpdate(): Promise<{
    install: DouyinInstallState
    status?: DouyinStatus
  }> {
    return this.exclusive(async () => {
      if (this.installBusy || !this.installer)
        return {
          install: {
            status: 'failed',
            percent: 0,
            message: this.installer
              ? '另一个安装任务正在进行。'
              : '当前环境不支持一键安装。',
            error: this.installer
              ? 'douyin_install_busy'
              : 'douyin_install_unavailable',
          },
        }
      this.installBusy = true
      try {
        const before = await this.cliInfo()
        if (
          before.currentVersion &&
          before.latestVersion &&
          compareVersions(before.currentVersion, before.latestVersion) >= 0
        ) {
          this.installState = {
            status: 'done',
            percent: 100,
            message: `已是最新版本 v${before.currentVersion}。`,
            version: before.currentVersion,
          }
          return {
            install: this.installStatus(),
            status: await this.readStatus(),
          }
        }
        if (!before.latestVersion) {
          this.installState = {
            status: 'failed',
            percent: 0,
            message: before.checkError ?? '无法获取官方最新版本，请稍后重试。',
            error: 'douyin_version_check_failed',
          }
          return { install: this.installStatus() }
        }
        this.installState = {
          status: 'resolving',
          percent: 1,
          message: '正在校验官方最新版本…',
        }
        const result = await this.installer.install(
          before.latestVersion,
          (progress: DouyinInstallProgress) => {
            this.installState = {
              status: progress.stage,
              percent: progress.percent,
              message: installStageMessage(progress.stage),
            }
          },
        )
        this.cached = undefined
        this.pending = undefined
        this.installState = {
          status: 'done',
          percent: 100,
          message: `已安装抖音 CLI v${result.version}。`,
          version: result.version,
        }
        try {
          return {
            install: this.installStatus(),
            status: await this.readStatus(),
          }
        } catch {
          return { install: this.installStatus() }
        }
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : '安装失败，请重试。'
        this.installState = {
          status: 'failed',
          percent: 0,
          message,
          error: 'douyin_install_failed',
        }
        return { install: this.installStatus() }
      } finally {
        this.installBusy = false
      }
    })
  }
  private async terminal(install: Install, state: unknown): Promise<Login> {
    this.pending = undefined
    if (state === 'denied' || state === 'expired' || state === 'cancelled')
      return { state }
    if (
      state === 'success' &&
      (await this.account(install)).state === 'connected'
    )
      return { state: 'connected' }
    throw new DouyinCliError('malformed')
  }
  beginLogin(input: z.input<typeof loginInput>): Promise<Login> {
    const { loginId } = loginInput.parse(input)
    return this.exclusive(async () => {
      const install = await this.install()
      if (this.pending && this.io.now() < this.pending.expiresAt) {
        if (this.pending.loginId !== loginId) throw new DouyinCliError('busy')
        return current(this.pending)
      }
      this.pending = undefined
      const args = ['auth', 'login', '--begin']
      if (this.replaceCancelled) args.push('--force')
      const data = await this.call(install, args)
      this.replaceCancelled = false
      if (data.status !== 'pending') return this.terminal(install, data.status)
      const expiresAt = epoch(data.expires_at)
      if (expiresAt <= this.io.now()) return { state: 'expired' }
      if (typeof data.qr_image_path !== 'string') throw new DouyinCliError('qr')
      const qrImage = await this.io.readQr(data.qr_image_path)
      this.pending = {
        loginId,
        install,
        expiresAt,
        nextPollAt: this.io.now() + pollAfter(data.retry_after_seconds),
        qrImage,
      }
      return current(this.pending)
    })
  }
  completeLogin(input: z.input<typeof loginInput>): Promise<Login> {
    const { loginId } = loginInput.parse(input)
    return this.exclusive(async () => {
      const p = this.pending
      if (!p || p.loginId !== loginId) throw new DouyinCliError('stale')
      if (this.io.now() >= p.expiresAt)
        return this.terminal(p.install, 'expired')
      if (this.io.now() < p.nextPollAt) return current(p)
      try {
        const data = await this.call(p.install, ['auth', 'login', '--complete'])
        if (data.status !== 'pending')
          return await this.terminal(p.install, data.status)
        if (data.expires_at != null)
          p.expiresAt = Math.min(p.expiresAt, epoch(data.expires_at))
        if (this.io.now() >= p.expiresAt)
          return this.terminal(p.install, 'expired')
        p.nextPollAt = this.io.now() + pollAfter(data.retry_after_seconds)
        return current(p)
      } catch (error) {
        if (error instanceof DouyinCliError) {
          if (error.code === 'denied' || error.code === 'expired')
            return this.terminal(p.install, error.code)
          if (['stale', 'changed'].includes(error.code))
            this.pending = undefined
          else p.nextPollAt = this.io.now() + 5000
        }
        throw error
      }
    })
  }
  cancelLogin(input: z.input<typeof loginInput>): Promise<Login> {
    const { loginId } = loginInput.parse(input)
    return this.exclusive(async () => {
      if (this.pending?.loginId !== loginId) throw new DouyinCliError('stale')
      this.pending = undefined
      // The CLI has no cancel operation. Stop polling and request a fresh QR on
      // the next explicit login. Logging out here would remove valid credentials.
      this.replaceCancelled = true
      return { state: 'cancelled' }
    })
  }
  logout(input: z.input<typeof logoutInput>) {
    logoutInput.parse(input)
    return this.exclusive(async () => {
      const install = await this.install()
      await this.call(install, ['auth', 'logout'])
      this.pending = undefined
      this.replaceCancelled = false
      const after = await this.account(install)
      if (after.state !== 'signedOut') throw new DouyinCliError('failed')
      const info = await this.cliInfo()
      return {
        ...info,
        state: after.state,
        path: after.path,
        version: after.version,
      }
    })
  }
  private list(
    source: 'published' | 'favorites',
    input: PageInput,
    signal?: AbortSignal,
  ) {
    const { count = 5, minTime, maxTime } = pageInput.parse(input)
    return this.exclusive(async () => {
      const args =
        source === 'published' ? ['video', 'list'] : ['user', 'favorites']
      args.push('--count', String(count))
      if (minTime !== undefined) args.push('--min-time', minTime)
      if (maxTime !== undefined) args.push('--max-time', maxTime)
      const page = pageResult(
        await this.call(await this.install(false, signal), args, signal),
        source,
      )
      if (page.items.length > count) throw new DouyinCliError('malformed')
      if (
        page.nextCursor &&
        ((maxTime && BigInt(page.nextCursor) >= BigInt(maxTime)) ||
          (minTime && BigInt(page.nextCursor) <= BigInt(minTime)))
      ) {
        throw new DouyinCliError('malformed')
      }
      return page
    })
  }
  videos(input: PageInput = {}, signal?: AbortSignal) {
    return this.list('published', input, signal)
  }
  favorites(input: PageInput = {}, signal?: AbortSignal) {
    return this.list('favorites', input, signal)
  }
  videoText(input: z.input<typeof textInput>, signal?: AbortSignal) {
    const { videoId } = textInput.parse(input)
    return this.exclusive(async () =>
      textResult(
        await this.call(
          await this.install(false, signal),
          ['video', 'text', '--video-id', videoId],
          signal,
        ),
        videoId,
      ),
    )
  }
}
