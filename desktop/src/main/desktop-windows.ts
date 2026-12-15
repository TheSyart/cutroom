import {
  app,
  BrowserWindow,
  dialog,
  Menu,
  nativeTheme,
  screen,
  session,
  shell,
} from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { createLoadFailurePolicy } from './load-failure'
import { windowBackground } from './window-background'
import {
  fitBoundsToDisplays,
  pickBounds,
  readBounds,
  type Bounds,
} from './window-bounds'
import { applicationMenuTemplate } from './app-menu'
import { defaultSessionPermission } from './renderer-permissions'
import { hardenSession } from './session-hardening'
import { CoreEventBridge, SessionEventBridge } from './event-bridge'
import { developmentRendererUrl, mainRendererUrl } from './renderer-url'
import {
  createTrustedRendererPolicy,
  type TrustedRendererPolicy,
} from './trusted-renderer'
import { mainWindowWebPreferences } from './window-security'
import {
  APP_MENU_COMMAND_CHANNEL,
  WINDOW_FULLSCREEN_CHANGE_CHANNEL,
  type AppMenuCommand,
} from '../shared/ipc-contract'
import { APP_NAME } from '../shared/app-brand'
import { type DesktopRuntime, errMessage } from './desktop-runtime'
import { closeWindowMotion } from './motion-preview-ipc'
import { openUserLink } from './window-commands-ipc'

export function createDesktopWindows(options: {
  firstProfile?: boolean
  runtime: DesktopRuntime
  mainDir: string
  appIconPath: string
  coreEventBridge: CoreEventBridge
  sessionEventBridge: SessionEventBridge
}) {
  const { runtime, mainDir, appIconPath, coreEventBridge, sessionEventBridge } =
    options
  let mainWindow: BrowserWindow | null = null
  const mainLoadFailures = createLoadFailurePolicy()
  const trustedRendererPolicy = createTrustedRendererPolicy({
    productionUrl: 'app://bundle/index.html',
    developmentUrl: developmentRendererUrl({
      isPackaged: app.isPackaged,
      env: process.env,
    }),
    mainWebContents: () => mainWindow?.webContents ?? null,
    openExternal: (url) => shell.openExternal(url),
    openLink: (url) => openUserLink(url),
    onExternalOpenError: (error, url) => {
      console.error(`failed to open external URL ${url}: ${errMessage(error)}`)
    },
  })
  function mainBoundsPath(): string {
    return path.join(
      runtime.config.stateRoot,
      'memory',
      'desktop',
      'window.json',
    )
  }
  function fail(title: string, message: string): void {
    dialog.showErrorBox(title, message)
    app.quit()
  }
  function loadRenderer(): void {
    if (!mainWindow) return
    // The Vite dev server only when not packaged (MAIN-10, renderer-url.ts).
    mainWindow.loadURL(
      mainRendererUrl({ isPackaged: app.isPackaged, env: process.env }),
    )
  }

  /**
   * No link moves a window off its document (UI-4): will-navigate passes only
   * a reload of the current page, subframes never navigate, popups are denied
   * (http(s) opens as a user link), and untrusted redirects stop.
   */
  function secureWindowNavigation(
    win: BrowserWindow,
    policy: TrustedRendererPolicy,
  ): void {
    const contents = win.webContents
    contents.on('will-navigate', (event, targetUrl) =>
      policy.handleNavigation(event, targetUrl, contents.getURL()),
    )
    contents.on('will-frame-navigate', (details) =>
      policy.handleFrameNavigation(details),
    )
    contents.on('will-redirect', (event, targetUrl) =>
      policy.handleNavigation(event, targetUrl),
    )
    contents.setWindowOpenHandler((details) => policy.handleWindowOpen(details))
  }

  /**
   * MAIN-3: the default session (editing and recovery windows)
   * grants nothing — no microphone, camera, screen, notifications or devices,
   * no downloads — except clipboard writes from the main window's own page.
   */
  function secureDefaultSession(): void {
    hardenSession(session.defaultSession, {
      allowPermission: defaultSessionPermission({
        isTrustedMainRenderer: (contents) => {
          const main = mainWindow
          return (
            main !== null &&
            !main.isDestroyed() &&
            contents === main.webContents &&
            trustedRendererPolicy.isTrustedUrl(main.webContents.getURL())
          )
        },
      }),
    })
  }

  /** MAIN-20: Emperor's own menu; packaged builds: no reload, no DevTools. */
  function installApplicationMenu(): void {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate(
        applicationMenuTemplate({
          appName: APP_NAME,
          packaged: app.isPackaged,
          platform: process.platform,
          openSettings: () => sendMenuCommand('open-settings'),
          openHelp: () => {
            void shell.openPath(
              path.join(runtime.config.runtimeRoot, 'README.md'),
            )
          },
        }),
      ),
    )
  }

  function sendMenuCommand(command: AppMenuCommand): void {
    if (!mainWindow || mainWindow.isDestroyed()) {
      if (!runtime.runtimeReady) return
      createWindow()
      mainWindow?.webContents.once('did-finish-load', () =>
        mainWindow?.webContents.send(APP_MENU_COMMAND_CHANNEL, command),
      )
      return
    }
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.webContents.send(APP_MENU_COMMAND_CHANNEL, command)
  }

  /** Restored bounds that land on a display connected now (MAIN-19). */
  function onScreen(
    bounds: Bounds,
    min?: { width: number; height: number },
  ): Bounds {
    return fitBoundsToDisplays(
      bounds,
      screen.getAllDisplays().map((display) => display.workArea),
      screen.getPrimaryDisplay().workArea,
      min,
    )
  }

  /** The packaged smoke's hidden window with the main window's preferences. */
  function smokeWindow(): BrowserWindow {
    const win = new BrowserWindow({
      show: false,
      backgroundColor: windowBackground(nativeTheme.shouldUseDarkColors),
      webPreferences: mainWindowWebPreferences(mainDir, {
        packaged: app.isPackaged,
      }),
    })
    mainWindow = win
    secureWindowNavigation(win, trustedRendererPolicy)
    win.once('closed', () => {
      if (mainWindow === win) mainWindow = null
    })
    return win
  }

  let showWelcome = options.firstProfile
  function createWindow(): void {
    const welcome = showWelcome
    showWelcome = false
    const boundsPath = mainBoundsPath()
    mainWindow = new BrowserWindow({
      ...onScreen(readBounds(boundsPath)),
      title: APP_NAME,
      icon: appIconPath,
      backgroundColor: windowBackground(nativeTheme.shouldUseDarkColors),
      show: false,
      webPreferences: {
        ...mainWindowWebPreferences(mainDir, { packaged: app.isPackaged }),
        additionalArguments: welcome
          ? [
              app.getPreferredSystemLanguages()[0]?.startsWith('zh')
                ? '--welcome-zh'
                : '--welcome-en',
            ]
          : [],
      },
    })
    const mainContents = mainWindow.webContents
    coreEventBridge.attach(mainContents)
    sessionEventBridge.attach(mainContents)
    secureWindowNavigation(mainWindow, trustedRendererPolicy)

    mainWindow.once('ready-to-show', () => mainWindow?.show())

    mainWindow.webContents.on(
      'did-fail-load',
      (_event, errorCode, errorDescription, _url, isMainFrame) => {
        const action = mainLoadFailures.onFail(errorCode, isMainFrame)
        if (action === 'ignore') return
        console.error(`did-fail-load: ${errorCode} ${errorDescription}`)
        if (action === 'retry') loadRenderer()
        else fail('页面加载失败', `无法加载前端（${errorDescription}）。`)
      },
    )
    mainWindow.webContents.on('did-finish-load', () =>
      mainLoadFailures.onLoaded(),
    )

    mainWindow.on('enter-full-screen', () => {
      if (!mainContents.isDestroyed())
        mainContents.send(WINDOW_FULLSCREEN_CHANGE_CHANNEL, true)
    })
    mainWindow.on('leave-full-screen', () => {
      if (!mainContents.isDestroyed())
        mainContents.send(WINDOW_FULLSCREEN_CHANGE_CHANNEL, false)
    })

    mainWindow.on('close', () => {
      if (!mainWindow) return
      if (mainWindow.isFullScreen() || mainWindow.isMinimized()) return
      try {
        fs.mkdirSync(path.dirname(boundsPath), { recursive: true })
        const payload = pickBounds(mainWindow.getNormalBounds())
        fs.writeFileSync(
          boundsPath,
          `${JSON.stringify(payload, null, 2)}\n`,
          'utf8',
        )
      } catch {
        // Best-effort persistence; never block window close on disk errors.
      }
    })
    mainWindow.on('closed', () => {
      closeWindowMotion()
      coreEventBridge.detach(mainContents)
      sessionEventBridge.detach(mainContents)
      mainWindow = null
    })

    loadRenderer()
  }
  /** Bring the main window back, creating it when it was closed. */
  function showMainWindow(): void {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
      return
    }
    if (runtime.runtimeReady) createWindow()
  }

  return {
    get mainWindow() {
      return mainWindow
    },
    trustedRendererPolicy,
    secureDefaultSession,
    installApplicationMenu,
    createWindow,
    showMainWindow,
    smokeWindow,
  }
}

export type DesktopWindows = ReturnType<typeof createDesktopWindows>
