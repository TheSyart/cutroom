import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { execFile } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import { legacyDefaultStateRoot } from '@emperor/core/host-capabilities'
import { DiagnosticsBundles } from './diagnostics-bundle'
import { exportDiagnosticsBundle } from './diagnostics-bundle-ipc'
import { StateDirectoryLockError } from './state-directory-lock'
import {
  RECOVERY_ACTION_CHANNEL,
  createRecoveryActionHandler,
  createRecoveryHtml,
  recoveryPayload,
  recoveryWindowWebPreferences,
} from './recovery'
import { APP_NAME } from '../shared/app-brand'
import { type DesktopRuntime, errMessage } from './desktop-runtime'
import { type LogLocation } from './logging/log-location'
import { type AppLog } from './logging/app-log'
import { chooseBundleTarget } from './desktop-diagnostics'

/** Bring a running packaged Emperor forward ('' on success). */
function activateApp(appPath: string): Promise<string> {
  return new Promise((resolve) => {
    execFile('/usr/bin/open', [appPath], { timeout: 10_000 }, (error) =>
      resolve(error ? errMessage(error) : ''),
    )
  })
}

export function createDesktopRecovery(options: {
  runtime: DesktopRuntime
  mainDir: string
  appIconPath: string
  mainLog: AppLog
  logLocation: LogLocation
  diagnosticsBundles: DiagnosticsBundles
  resetFailedStartup: () => Promise<void>
  startRuntime: () => Promise<void>
}) {
  const {
    runtime,
    mainDir,
    appIconPath,
    mainLog,
    logLocation,
    diagnosticsBundles,
    resetFailedStartup,
    startRuntime,
  } = options
  let recoveryWindow: BrowserWindow | null = null
  async function showBootstrapRecovery(error: unknown): Promise<void> {
    runtime.runtimeReady = false
    // The recovery page shows only a code; main.log keeps the whole cause
    // (stack and every `cause`), and the page offers 打开日志 (REL-01).
    mainLog.error(`${APP_NAME} startup failed`, { error })
    if (runtime.coreApi) await runtime.coreApi.close().catch(() => {})
    runtime.coreApi = null
    if (recoveryWindow && !recoveryWindow.isDestroyed()) recoveryWindow.close()
    ipcMain.removeHandler(RECOVERY_ACTION_CHANNEL)
    const legacyHome =
      runtime.config.stateRootSource === 'default'
        ? legacyDefaultStateRoot()
        : null
    const payload = recoveryPayload(error, {
      emperorHome: runtime.config.stateRoot,
      legacyHome,
      logFile: logLocation.mainLog,
    })
    const ownerApp =
      payload.canSwitch && error instanceof StateDirectoryLockError
        ? (error.owner?.appPath ?? null)
        : null
    const win = new BrowserWindow({
      width: 720,
      height: 560,
      minWidth: 560,
      minHeight: 480,
      title: `${APP_NAME} · Recovery`,
      icon: appIconPath,
      backgroundColor: '#0c0c0e',
      show: false,
      webPreferences: recoveryWindowWebPreferences(mainDir),
    })
    recoveryWindow = win
    win.webContents.on('will-navigate', (event) => event.preventDefault())
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    const handle = createRecoveryActionHandler({
      senderId: win.webContents.id,
      emperorHome: payload.emperorHome,
      legacyHome: payload.legacyHome,
      retry: async () => {
        ipcMain.removeHandler(RECOVERY_ACTION_CHANNEL)
        await resetFailedStartup()
        const restarting = startRuntime()
        if (!win.isDestroyed()) win.close()
        recoveryWindow = null
        await restarting
      },
      openPath: (target) => shell.openPath(target),
      exit: () => app.quit(),
      ...(ownerApp ? { switchToOwner: () => activateApp(ownerApp) } : {}),
      openLogs: () =>
        shell.openPath(
          fs.existsSync(logLocation.mainLog)
            ? logLocation.mainLog
            : logLocation.dir,
        ),
      diagnostics: {
        prepare: async () => {
          const bundle = await diagnosticsBundles.prepare()
          bundleNames.set(bundle.id, bundle.name)
          return bundle
        },
        export: (id) =>
          exportDiagnosticsBundle({
            bundles: diagnosticsBundles,
            id,
            chooseTarget: (name) => chooseBundleTarget(name, win),
            homeDir: os.homedir(),
            name: bundleNames.get(id),
          }),
        discard: (id) => diagnosticsBundles.discard(id),
      },
    })
    const bundleNames = new Map<string, string>()
    ipcMain.handle(
      RECOVERY_ACTION_CHANNEL,
      async (event, action: unknown, bundle: unknown) =>
        handle(event.sender.id, action, bundle),
    )
    win.once('ready-to-show', () => win.show())
    win.on('closed', () => {
      if (recoveryWindow !== win) return
      recoveryWindow = null
      ipcMain.removeHandler(RECOVERY_ACTION_CHANNEL)
    })
    await win.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(createRecoveryHtml(payload))}`,
    )
  }

  return {
    showBootstrapRecovery,
    activate() {
      if (!recoveryWindow || recoveryWindow.isDestroyed()) return false
      recoveryWindow.show()
      return true
    },
  }
}
