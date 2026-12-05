import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
  type SaveDialogOptions,
} from 'electron'
import * as os from 'node:os'
import * as path from 'node:path'
import { startCrashReporting } from './logging/crash-reporting'
import {
  cutroomDiagnosticPaths,
  DiagnosticsBundles,
} from './diagnostics-bundle'
import { registerDiagnosticsBundleIpc } from './diagnostics-bundle-ipc'
import { electronFrameworkBinary, readFuseStates } from './fuse-state'
import { APP_NAME } from '../shared/app-brand'
import { type DesktopRuntime, errMessage } from './desktop-runtime'
import { type DesktopWindows } from './desktop-windows'
import { type LogLocation } from './logging/log-location'
import { type AppLogLevel } from './logging/app-log'

/** The save dialog for a diagnostics bundle (Desktop by default). */
export async function chooseBundleTarget(
  name: string,
  owner: BrowserWindow | null,
): Promise<string | null> {
  const options: SaveDialogOptions = {
    title: '导出诊断包',
    buttonLabel: '导出',
    defaultPath: path.join(app.getPath('desktop'), name),
    filters: [{ name: 'Zip', extensions: ['zip'] }],
    properties: ['createDirectory', 'showOverwriteConfirmation'],
  }
  const result =
    owner && !owner.isDestroyed()
      ? await dialog.showSaveDialog(owner, options)
      : await dialog.showSaveDialog(options)
  return result.canceled || !result.filePath ? null : result.filePath
}

/** At most `ms` for one status probe of the bundle; its error otherwise. */
async function boundedProbe<T>(
  task: Promise<T> | undefined,
  ms = 3_000,
): Promise<T | { error: string } | null> {
  if (!task) return null
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      task.catch((error: unknown) => ({ error: errMessage(error) })),
      new Promise<{ error: string }>((resolve) => {
        timer = setTimeout(() => resolve({ error: 'timed out' }), ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** system.json of the diagnostics bundle. */
function diagnosticsSystemFacts(): Record<string, unknown> {
  const cpus = os.cpus()
  return {
    platform: process.platform,
    arch: process.arch,
    osVersion: process.getSystemVersion(),
    kernel: os.release(),
    translated: app.runningUnderARM64Translation,
    cpu: { model: cpus[0]?.model ?? '', count: cpus.length },
    memory: { totalBytes: os.totalmem(), freeBytes: os.freemem() },
    locale: app.getLocale(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    uptimeSeconds: Math.round(os.uptime()),
  }
}

export function registerDesktopDiagnostics(
  runtime: DesktopRuntime,
  windows: DesktopWindows,
  logLocation: LogLocation,
  logLevel: AppLogLevel,
  crashReporting: ReturnType<typeof startCrashReporting>,
) {
  const { trustedRendererPolicy } = windows
  // REL-01 导出诊断包: staged in a private temp folder, listed for the user,
  // then zipped where they choose (设置 › 诊断 and the recovery page).
  const diagnosticsBundles = new DiagnosticsBundles({
    sources: {
      logDir: logLocation.dir,
      crashDumps: logLocation.crashDumps,
      stateRoot: runtime.config.stateRoot,
      homeDir: os.homedir(),
      app: () => diagnosticsAppFacts(),
      core: () =>
        runtime.coreApi
          ? cutroomDiagnosticPaths(runtime.coreApi.paths, logLocation.dir)
          : null,
      system: () => diagnosticsSystemFacts(),
    },
    tempDir: app.getPath('temp'),
  })
  registerDiagnosticsBundleIpc({
    ipcMain,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    bundles: diagnosticsBundles,
    chooseTarget: (name) => chooseBundleTarget(name, windows.mainWindow),
    reveal: (target) => shell.showItemInFolder(target),
    homeDir: os.homedir(),
  })
  /** app.json of the diagnostics bundle: versions, fuses, helpers, extension. */
  async function diagnosticsAppFacts(): Promise<Record<string, unknown>> {
    const [fuses, dictationStatus] = await Promise.all([
      readFuseStates(electronFrameworkBinary(process.execPath)),
      boundedProbe(runtime.dictation?.status()),
    ])
    const voice =
      dictationStatus && !('error' in dictationStatus)
        ? {
            available: dictationStatus.available,
            reason: dictationStatus.reason ?? null,
            engine: dictationStatus.engine,
            permissions: dictationStatus.permissions,
          }
        : dictationStatus
    return {
      app: {
        name: APP_NAME,
        version: app.getVersion(),
        packaged: app.isPackaged,
        runtimeRevision: runtime.packagedRuntimeRevision || 'development',
        runtimeReady: runtime.runtimeReady,
        stateRootSource: runtime.config.stateRootSource,
        uptimeSeconds: Math.round(process.uptime()),
      },
      versions: {
        electron: process.versions.electron,
        chrome: process.versions.chrome,
        node: process.versions.node,
        v8: process.versions.v8,
      },
      logs: {
        location: logLocation.source,
        level: logLevel,
        crashReporting: crashReporting.ok ? 'local' : crashReporting.error,
      },
      fuses: fuses ?? 'unavailable',
      dictation: voice,
    }
  }

  return diagnosticsBundles
}
