import { app, dialog, ipcMain, shell } from 'electron'
import * as path from 'node:path'
import {
  applyPendingHomeRestore,
  bootstrapEmperorHome,
  loadBundledToolCatalog,
  createLocalKeySealer,
  runPendingDataMigrations,
} from '@emperor/core/host-capabilities'
import { offerMoveToApplications } from './app-location'
import { resolveConfig } from './config'
import { trackedIpcMain } from './tracked-ipc'
import { preparePackagedRuntime, runtimeDefaultsRoot } from './runtime-root'
import { createCoreHost } from './core-host'
import { CoreEventBridge, SessionEventBridge } from './event-bridge'
import { mainRendererUrl } from './renderer-url'
import { verifyCutroomWindow } from './cutroom-window-smoke'
import { APP_ID, APP_NAME } from '../shared/app-brand'
import {
  type DesktopRuntime,
  errMessage,
  brandOutroDirectory,
} from './desktop-runtime'
import { type DesktopWindows } from './desktop-windows'
import {
  exportMotionFrame,
  renderPipAssets,
  motionPainter,
} from './motion-preview-ipc'
import { type LogLocation } from './logging/log-location'
import { type AppLog } from './logging/app-log'
import { registerEditorHostIpc } from './editor-host-ipc'
import { registerAppProtocol } from './app-media-protocol'
import { type PackagedSmokeScenario } from './packaged-smoke'

function prepareMainRuntime(runtime: DesktopRuntime, mainArgv: string[]): void {
  if (app.isPackaged) {
    const signedRoot = runtimeDefaultsRoot(process.resourcesPath)
    runtime.config = resolveConfig({
      argv: mainArgv,
      env: process.env,
      forcedRuntimeRoot: signedRoot,
    })
    const prepared = preparePackagedRuntime({
      resourcesPath: process.resourcesPath,
      userDataPath: app.getPath('userData'),
      stateRoot: runtime.config.stateRoot,
      appVersion: app.getVersion(),
      stateRootSource:
        runtime.config.stateRootSource === 'default'
          ? 'default'
          : runtime.config.stateRootSource === 'env'
            ? 'env'
            : 'explicit',
      legacyStateRoot: null,
    })
    runtime.legacyRuntimeRoot = prepared.legacyRuntimeRoot
    runtime.packagedRuntimeRevision = prepared.manifest.runtimeRevision
    return
  }
  runtime.config = resolveConfig({ argv: mainArgv, env: process.env })
  runtime.legacyRuntimeRoot = runtime.config.runtimeRoot
  loadBundledToolCatalog()
  bootstrapEmperorHome({
    emperorHome: runtime.config.stateRoot,
    source:
      runtime.config.stateRootSource === 'default'
        ? 'default'
        : runtime.config.stateRootSource === 'env'
          ? 'env'
          : 'explicit',
    legacyHome: null,
    appVersion: app.getVersion(),
    runtimeRevision: 'development',
  })
}

export function createDesktopStartup(options: {
  runtime: DesktopRuntime
  windows: DesktopWindows
  mainDir: string
  mainArgv: string[]
  appIconPath: string
  coreEventBridge: CoreEventBridge
  sessionEventBridge: SessionEventBridge
  logLocation: LogLocation
  mainLog: AppLog
  packagedSmoke: { receiptPath: string; scenario: PackagedSmokeScenario } | null
  showBootstrapRecovery: (error: unknown) => Promise<void>
}) {
  const {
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
    showBootstrapRecovery,
  } = options
  const { trustedRendererPolicy } = windows
  let startupTask: Promise<void> = Promise.resolve()
  let runtimeStarting = false
  let closeCoreTask: Promise<void> | null = null
  /** IPC handlers the current startup attempt registered (removed before a retry). */
  let startupIpc: ReturnType<typeof trackedIpcMain> | null = null
  async function resetFailedStartup(): Promise<void> {
    await closeCoreHost().catch((error) =>
      console.error(
        `failed to close the previous startup: ${errMessage(error)}`,
      ),
    )
    closeCoreTask = null
    startupIpc?.removeAll()
    startupIpc = null
  }

  function closeCoreHost(): Promise<void> {
    closeCoreTask ??= closeCoreResources()
    return closeCoreTask
  }

  async function closeCoreResources(): Promise<void> {
    sessionEventBridge.dispose()
    const current = runtime.coreApi
    runtime.coreApi = null
    await current?.close()
  }
  async function startup(): Promise<void> {
    if (runtime.shutdownRequested) return
    if (process.platform === 'darwin') app.dock?.setIcon(appIconPath)
    app.setAboutPanelOptions({
      applicationName: APP_NAME,
      applicationVersion: app.getVersion(),
    })
    if (process.platform === 'win32') app.setAppUserModelId(APP_ID)

    // Opened from its download location, the app runs from a random path
    // and computer use permissions would reset each launch: offer the move.
    if (
      !packagedSmoke &&
      (await offerMoveToApplications({
        platform: process.platform,
        isPackaged: app.isPackaged,
        executablePath: process.execPath,
        ask: async (options) =>
          (
            await dialog.showMessageBox({
              type: 'info',
              message: options.message,
              detail: options.detail,
              buttons: [...options.buttons],
              defaultId: 0,
              cancelId: 1,
            })
          ).response,
        moveToApplications: () => app.moveToApplicationsFolder(),
      }))
    )
      return

    try {
      if (packagedSmoke && !app.isPackaged)
        throw new Error('packaged smoke mode requires a packaged application')
      // REL-03: a restore 设置 › 存储 scheduled is applied before anything
      // opens the home; then the data migrations the home is behind on.
      const restored = await applyPendingHomeRestore(
        runtime.config.stateRoot,
      ).catch((error: unknown) => {
        console.warn(`Restore from backup failed: ${String(error)}`)
        return null
      })
      if (restored) console.info(`Restore from backup ${restored.status}`)
      prepareMainRuntime(runtime, mainArgv)
      await runPendingDataMigrations(runtime.config.stateRoot, {
        appVersion: app.getVersion(),
      })
      startupIpc = trackedIpcMain(ipcMain)
      runtime.coreApi = await createCoreHost({
        root: runtime.config.runtimeRoot,
        ipcMain: startupIpc,
        eventBridge: coreEventBridge,
        sessionEventBridge,
        authorizeIpc: (event) => trustedRendererPolicy.authorizeIpc(event),
        coreOptions: {
          reviewSiteDirectory: path.resolve(
            mainDir,
            app.isPackaged
              ? '../renderer/review'
              : '../../src/renderer/public/review',
          ),
          brandOutroDirectory: brandOutroDirectory(mainDir),
          // Development builds check every model request against its session
          // log (KRN-13); production leaves it to EMPEROR_ASSERT_INVARIANT=1.
          assertRequestInvariant:
            !app.isPackaged || process.env.EMPEROR_ASSERT_INVARIANT === '1',
          renderMotionFrame: exportMotionFrame,
          renderPipAssets,
          openExternal: (url) => {
            if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
          },
          validateMotionFrame: async (scene, frame, signal, options) =>
            (await motionPainter()).validateMotionFrame(
              scene,
              frame,
              signal,
              options,
            ),
          inspectMotionScene: async (scene, options) =>
            (await motionPainter()).inspectMotionScene(scene, options),
          appVersion: app.getVersion(),
          ...(runtime.packagedRuntimeRevision
            ? { runtimeRevision: runtime.packagedRuntimeRevision }
            : {}),
          stateRoot: runtime.config.stateRoot,
          emperorHomePrepared: true,
          stateRootSource:
            runtime.config.stateRootSource === 'default'
              ? 'default'
              : runtime.config.stateRootSource === 'env'
                ? 'env'
                : 'explicit',
          legacyRuntimeRoot: app.isPackaged ? runtime.legacyRuntimeRoot : null,
          legacyRuntimeSkillsHandled: app.isPackaged,
          logDirectory: logLocation.dir,
          secretSealer: createLocalKeySealer(runtime.config.stateRoot),
        },
      })
      const core = runtime.coreApi
      registerEditorHostIpc(runtime, windows, mainDir, startupIpc)
      registerAppProtocol(runtime, path.join(mainDir, '..', 'renderer'))
      if (packagedSmoke) {
        const win = windows.smokeWindow()
        try {
          await win.loadURL(
            mainRendererUrl({ isPackaged: true, env: process.env }),
          )
          await verifyCutroomWindow(
            win,
            core,
            runtime.config.stateRoot,
            packagedSmoke.receiptPath,
          )
        } finally {
          win.destroy()
        }
        mainLog.info('packaged smoke finished; quitting')
        app.quit()
        return
      }
    } catch (err) {
      if (packagedSmoke) {
        console.error(`packaged smoke failed: ${errMessage(err)}`)
        if (runtime.coreApi) await runtime.coreApi.close().catch(() => {})
        runtime.coreApi = null
        app.exit(1)
        return
      }
      await showBootstrapRecovery(err)
      return
    }
    runtime.runtimeReady = true
    mainLog.info('Core ready; opening the main window')

    windows.createWindow()
  }

  function startRuntime(): Promise<void> {
    runtimeStarting = true
    startupTask = startup().finally(() => {
      runtimeStarting = false
    })
    return startupTask
  }

  return {
    startRuntime,
    resetFailedStartup,
    get starting() {
      return runtimeStarting
    },
    async close() {
      await startupTask
      await closeCoreHost()
    },
  }
}
