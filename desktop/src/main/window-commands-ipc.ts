import { dialog, ipcMain, shell, type OpenDialogOptions } from 'electron'
import {
  SELECT_DIRECTORY_CHANNEL,
  MONITOR_FRAME_CHANNEL,
  WINDOW_FULLSCREEN_CHANNEL,
} from '../shared/ipc-contract'
import { type DesktopWindows } from './desktop-windows'

export function registerDirectoryPicker(windows: DesktopWindows): void {
  const { trustedRendererPolicy } = windows
  ipcMain.handle(SELECT_DIRECTORY_CHANNEL, async (event, input: unknown) => {
    trustedRendererPolicy.authorizeIpc(event)
    const request =
      input !== null && typeof input === 'object'
        ? (input as { title?: unknown; createDirectory?: unknown })
        : {}
    const title =
      typeof request.title === 'string' && request.title.trim()
        ? request.title.trim().slice(0, 200)
        : undefined
    const options: OpenDialogOptions = {
      properties: [
        'openDirectory',
        ...(request.createDirectory === true
          ? (['createDirectory'] as const)
          : []),
      ],
      ...(title === undefined ? {} : { title }),
    }
    const result = windows.mainWindow
      ? await dialog.showOpenDialog(windows.mainWindow, options)
      : await dialog.showOpenDialog(options)
    if (result.canceled || !result.filePaths.length) return null
    return result.filePaths[0]
  })
}

export function registerMonitorAndFullscreen(windows: DesktopWindows): void {
  const { trustedRendererPolicy } = windows
  // Chromium composites the projected planes, rounded mask, motion layers and captions.
  ipcMain.handle(MONITOR_FRAME_CHANNEL, async (event) => {
    trustedRendererPolicy.authorizeIpc(event)
    const contents = windows.mainWindow?.webContents
    if (!contents || contents !== event.sender || contents.isDestroyed())
      throw new Error('当前播放器不可用。')
    const rect = (await contents.executeJavaScript(`(() => {
      const view = document.querySelector('.monitor-canvas .monitor-viewport')
      const b = view?.getBoundingClientRect()
      if (!b || b.width < 1 || b.height < 1) return null
      return { x: b.x, y: b.y, width: b.width, height: b.height }
    })()`)) as { x: number; y: number; width: number; height: number } | null
    if (!rect) throw new Error('没有可读取的时间线画面。')
    const zoom = contents.getZoomFactor()
    const image = await contents.capturePage({
      x: Math.round(rect.x * zoom),
      y: Math.round(rect.y * zoom),
      width: Math.round(rect.width * zoom),
      height: Math.round(rect.height * zoom),
    })
    return image.resize({ width: 1280 }).toPNG()
  })

  ipcMain.handle(WINDOW_FULLSCREEN_CHANNEL, (event, input) => {
    trustedRendererPolicy.authorizeIpc(event)
    const win = windows.mainWindow
    if (!win || win.isDestroyed() || event.sender !== win.webContents)
      return false
    const req =
      input && typeof input === 'object'
        ? (input as { action?: unknown; fullscreen?: unknown })
        : {}
    if (req.action === 'set' && typeof req.fullscreen === 'boolean') {
      if (win.isFullScreen() !== req.fullscreen)
        win.setFullScreen(req.fullscreen)
    }
    return win.isFullScreen()
  })
}

export async function openUserLink(url: string): Promise<'system' | 'refused'> {
  try {
    const target = new URL(url)
    if (
      !['http:', 'https:'].includes(target.protocol) ||
      target.username ||
      target.password
    )
      return 'refused'
    await shell.openExternal(target.href)
    return 'system'
  } catch {
    return 'refused'
  }
}
