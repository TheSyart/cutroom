import { isFreshProfile } from './fresh-profile'
import { app, crashReporter, dialog, ipcMain, net } from 'electron'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import type { CoreApi } from '@emperor/core/api'
import {
  legacyDefaultStateRoot,
  assertCutroomProfilePath,
  migrateCutroomProfile,
  setCoreLogSink,
} from '@emperor/core/host-capabilities'
import { resolveLogLocation } from './logging/log-location'
import { createAppLog, logLevelOf, teeConsole } from './logging/app-log'
import { installProcessErrorHandlers } from './logging/process-errors'
import { startCrashReporting } from './logging/crash-reporting'
import { resolveConfig } from './config'
import {
  acquireStateDirectoryLock,
  StateDirectoryLockError,
  writeLockOwner,
  type StateDirectoryLock,
} from './state-directory-lock'
import { createQuitCoordinator } from './quit-coordinator'
import { claimSingleInstance } from './single-instance'
import { resolveAppIconPath } from './icon'
import { runtimeDefaultsRoot } from './runtime-root'
import { registerRemoteImageIpc } from './remote-image-ipc'
import { CoreEventBridge, SessionEventBridge } from './event-bridge'
import { moduleDirFromUrl } from './esm-path'
import {
  PACKAGED_SMOKE_REFUSED_EXIT,
  packagedSmokeLaunch,
} from './packaged-smoke'
import { DEBUG_SWITCH_REFUSED_EXIT, refusedDebugSwitch } from './debug-switches'
import {
  createDesktopWebFetchClient,
  type ElectronRequestLike,
} from './public-http-client'
import { RECOVERY_ACTION_CHANNEL } from './recovery'
import { APP_NAME } from '../shared/app-brand'
import { type DesktopRuntime, errMessage } from './desktop-runtime'
import { createDesktopWindows } from './desktop-windows'
import { createDesktopRecovery } from './desktop-recovery'
import { registerDesktopDiagnostics } from './desktop-diagnostics'
import { registerAppScheme } from './app-media-protocol'
import {
  closeMotionPainters,
  registerMotionPreviewIpc,
} from './motion-preview-ipc'
import {
  registerDirectoryPicker,
  registerMonitorAndFullscreen,
} from './window-commands-ipc'
import { registerVideoExportIpc } from './video-export-ipc'
import { registerWorkspaceHostIpc } from './workspace-host-ipc'
import { createDesktopStartup } from './desktop-startup'

const mainDir = moduleDirFromUrl(import.meta.url)
const mainArgv = process.argv.slice(2)
app.setName(APP_NAME)
// SEC-04: a packaged app opens no DevTools endpoint (no fuse covers these).
const debugSwitch = refusedDebugSwitch({
  isPackaged: app.isPackaged,
  hasSwitch: (name) => app.commandLine.hasSwitch(name),
})
if (debugSwitch) {
  console.error(`refusing --${debugSwitch} in a packaged build`)
  app.exit(DEBUG_SWITCH_REFUSED_EXIT)
  process.exit(DEBUG_SWITCH_REFUSED_EXIT)
}
// Emperor keeps no secret in the macOS Keychain (local-secret-store.ts).
// Should Chromium itself reach for it, a mock keychain answers instead of a
// "Safe Storage" prompt. Extra insurance only; keychain-free.test.ts and the
// bundle audit hold the code to it.
app.commandLine.appendSwitch('use-mock-keychain')
let config: ReturnType<typeof resolveConfig>
try {
  config = resolveConfig({
    argv: mainArgv,
    env: process.env,
    inspectSettings: false,
    ...(app.isPackaged
      ? { forcedRuntimeRoot: runtimeDefaultsRoot(process.resourcesPath) }
      : {}),
  })
} catch (error) {
  const detail = errMessage(error)
  console.error(detail)
  dialog.showErrorBox('Cutroom 无法打开数据目录', detail)
  process.exit(1)
}
// MAIN-28: the smoke runs only on a disposable state root under the system
// temp directory; otherwise exit before anything reads or writes state.
const smokeLaunch = packagedSmokeLaunch(process.argv, {
  stateRoot: config.stateRoot,
})
if (smokeLaunch.kind === 'refuse') {
  console.error(`packaged smoke refused: ${smokeLaunch.reason}`)
  app.exit(PACKAGED_SMOKE_REFUSED_EXIT)
  process.exit(PACKAGED_SMOKE_REFUSED_EXIT)
}
const packagedSmoke =
  smokeLaunch.kind === 'run'
    ? { receiptPath: smokeLaunch.receiptPath, scenario: smokeLaunch.scenario }
    : null
const previousProfile =
  config.stateRootSource === 'default' ? legacyDefaultStateRoot() : null
let firstProfile = false
const chromiumProfile = path.join(config.stateRoot, 'electron-user-data')
let stateDirectoryLock: StateDirectoryLock
try {
  if (previousProfile) assertCutroomProfilePath(previousProfile)
  stateDirectoryLock = acquireStateDirectoryLock(
    config.stateRoot,
    null,
    config.stateRootSource === 'env',
  )
  migrateCutroomProfile(config.stateRoot, previousProfile)
  firstProfile = isFreshProfile(config.stateRoot)
  fs.mkdirSync(chromiumProfile, { recursive: true, mode: 0o700 })
  app.setPath('userData', chromiumProfile)
  app.setPath('sessionData', chromiumProfile)
  writeLockOwner(stateDirectoryLock, {
    pid: process.pid,
    version: app.getVersion(),
    startedAt: Date.now(),
    packaged: app.isPackaged,
    appPath: app.isPackaged
      ? path.resolve(process.execPath, '..', '..', '..')
      : null,
  })
  process.once('exit', () => {
    void stateDirectoryLock.root
  })
} catch (error) {
  // A running formal instance has already published its profile. Hand this launch to it.
  if (
    error instanceof StateDirectoryLockError &&
    error.code === 'state_root_in_use' &&
    config.stateRootSource === 'default' &&
    fs.existsSync(chromiumProfile) &&
    error.root === fs.realpathSync(config.stateRoot)
  ) {
    app.setPath('userData', chromiumProfile)
    if (!app.requestSingleInstanceLock()) process.exit(0)
    app.releaseSingleInstanceLock()
  }
  const detail =
    error instanceof StateDirectoryLockError
      ? `无法独占数据目录，请退出其他使用该目录的 Cutroom 后重新打开。\n${error.root}`
      : errMessage(error)
  console.error(detail)
  if (!packagedSmoke) dialog.showErrorBox('Cutroom 无法打开数据目录', detail)
  process.exit(1)
}
// A second launch on the same data directory hands over and quits.
const primaryInstance = claimSingleInstance(
  app,
  {
    stateRootSource: config.stateRootSource,
    packagedSmoke: Boolean(packagedSmoke),
  },
  () => windows.showMainWindow(),
)
if (!primaryInstance) process.exit(0)
const logLocation = resolveLogLocation({
  stateRoot: config.stateRoot,
  stateRootSource: config.stateRootSource,
  homeDir: os.homedir(),
  platform: process.platform,
  // Only asked off macOS: getPath('logs') creates its default folder.
  ...(process.platform === 'darwin' ? {} : { systemLogs: app.getPath('logs') }),
})
app.setAppLogsPath(logLocation.dir)
const logLevel = logLevelOf(
  process.env.CUTROOM_LOG_LEVEL || process.env.EMPEROR_LOG_LEVEL,
)
const mainLog = createAppLog({ file: logLocation.mainLog, level: logLevel })
const coreLog = createAppLog({ file: logLocation.coreLog, level: logLevel })
teeConsole(console, mainLog)
setCoreLogSink((line) => coreLog.write(line.level, line.msg, line.fields))
installProcessErrorHandlers({ process, log: mainLog })
const crashReporting = startCrashReporting({
  dir: logLocation.crashDumps,
  app,
  crashReporter,
})
mainLog.info(`${APP_NAME} ${app.getVersion()} starting`, {
  packaged: app.isPackaged,
  electron: process.versions.electron,
  platform: process.platform,
  arch: process.arch,
  pid: process.pid,
  stateRootSource: config.stateRootSource,
  logs: logLocation.source,
})
if (!crashReporting.ok)
  mainLog.warn('crash reporting unavailable', { error: crashReporting.error })
app.on('render-process-gone', (_event, contents, details) => {
  mainLog.warn('renderer process gone', {
    kind:
      contents === windows.mainWindow?.webContents
        ? 'main'
        : contents.getType(),
    reason: details.reason,
    exitCode: details.exitCode,
  })
})
app.on('child-process-gone', (_event, details) => {
  mainLog.warn('child process gone', {
    type: details.type,
    reason: details.reason,
    exitCode: details.exitCode,
    name: details.name ?? details.serviceName ?? null,
  })
})
const appIconPath = resolveAppIconPath({
  dirname: mainDir,
  isPackaged: app.isPackaged,
  resourcesPath: process.resourcesPath,
})

const runtime: DesktopRuntime = {
  config,
  legacyRuntimeRoot: config.runtimeRoot,
  packagedRuntimeRevision: '',
  coreApi: null,
  dictation: null,
  runtimeReady: false,
  shutdownRequested: false,
}
const coreEventBridge = new CoreEventBridge()
const sessionEventBridge = new SessionEventBridge()
const windows = createDesktopWindows({
  firstProfile,
  runtime,
  mainDir,
  appIconPath,
  coreEventBridge,
  sessionEventBridge,
})
const { trustedRendererPolicy } = windows
// Core's web_fetch and the remote markdown images (UI-38) share one public
// HTTP client: no cookies, no local or private addresses.
const webFetchClient = createDesktopWebFetchClient({
  resolveProxy: async (url) => await app.resolveProxy(url),
  request: (options) => net.request(options) as unknown as ElectronRequestLike,
})

registerAppScheme()
registerDirectoryPicker(windows)
registerMotionPreviewIpc(runtime, trustedRendererPolicy)
registerMonitorAndFullscreen(windows)
const exportsRegistry = registerVideoExportIpc(
  runtime,
  trustedRendererPolicy,
  mainDir,
)
registerWorkspaceHostIpc(
  runtime,
  windows,
  logLocation.dir,
  exportsRegistry.isExportingProject,
)
const diagnosticsBundles = registerDesktopDiagnostics(
  runtime,
  windows,
  logLocation,
  logLevel,
  crashReporting,
)
// UI-38: a remote markdown image the user clicked, fetched here.
registerRemoteImageIpc({
  ipcMain,
  authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
  client: webFetchClient,
})

const recovery = createDesktopRecovery({
  runtime,
  mainDir,
  appIconPath,
  mainLog,
  logLocation,
  diagnosticsBundles,
  resetFailedStartup: (): Promise<void> => startup.resetFailedStartup(),
  startRuntime: (): Promise<void> => startup.startRuntime(),
})
const startup = createDesktopStartup({
  runtime,
  windows,
  mainDir,
  mainArgv,
  appIconPath,
  coreEventBridge,
  sessionEventBridge,
  logLocation,
  mainLog,
  packagedSmoke,
  showBootstrapRecovery: recovery.showBootstrapRecovery,
})
app.whenReady().then(() => {
  if (!primaryInstance) return
  windows.secureDefaultSession()
  windows.installApplicationMenu()
  return startup.startRuntime()
})

app.on('activate', () => {
  if (!recovery.activate()) windows.showMainWindow()
})
app.on('window-all-closed', () => {
  if (packagedSmoke || startup.starting) return
  app.quit()
})

/** Core as it was when quitting began (closeCoreResources clears coreApi). */
let quittingCore: CoreApi | null = null

const coordinateQuit = createQuitCoordinator({
  flush: () => {
    quittingCore = runtime.coreApi
    runtime.coreApi?.flushAll()
  },
  // Shutdown overran 10s: kill child process trees and terminals now (FIX-07, AGT-06).
  onTimeout: () => quittingCore?.forceStop(),
  close: async () => {
    await startup.close()
  },
  onError: (error) =>
    console.error(`failed to close CoreApi: ${errMessage(error)}`),
  quit: () => app.quit(),
})

app.on('before-quit', (event) => {
  runtime.shutdownRequested = true
  closeMotionPainters()
  exportsRegistry.abortAll()
  ipcMain.removeHandler(RECOVERY_ACTION_CHANNEL)
  coordinateQuit(event)
})

process.once('SIGTERM', () => app.quit())
process.once('SIGINT', () => app.quit())

app.on('will-quit', () => {
  runtime.dictation?.dispose()
  diagnosticsBundles.disposeAll()
  mainLog.info('quit')
})
