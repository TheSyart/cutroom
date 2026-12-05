import { openUserLink } from './window-commands-ipc'
import { app, dialog, shell, type OpenDialogOptions } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { trackedIpcMain } from './tracked-ipc'
import { registerEditorNativeIpc } from './editor-native-ipc'
import { DictationService } from './dictation/dictation-service'
import { registerDictationIpc } from './dictation/dictation-ipc'
import {
  dictationHelperAppPath,
  dictationHelperExecutable,
  verifyDictationHelper,
} from './dictation/helper-location'
import { type DesktopRuntime } from './desktop-runtime'
import { type DesktopWindows } from './desktop-windows'

export function registerEditorHostIpc(
  runtime: DesktopRuntime,
  windows: DesktopWindows,
  mainDir: string,
  startupIpc: ReturnType<typeof trackedIpcMain>,
): void {
  const { trustedRendererPolicy } = windows
  registerEditorNativeIpc({
    ipcMain: startupIpc,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    references: {
      revealPath: (input) => {
        if (!runtime.coreApi) throw new Error('core not ready')
        return runtime.coreApi.references.revealPath(input)
      },
    },
    showItemInFolder: (target) => shell.showItemInFolder(target),
    openExternal: (url) => shell.openExternal(url),
    openLink: (url) => openUserLink(url),
    skills: {
      folderPath: (input) => {
        if (!runtime.coreApi) throw new Error('core not ready')
        return runtime.coreApi.skills.folderPath(input)
      },
    },
    openPath: (target) => shell.openPath(target),
    selectFile: async ({ title, filters, multiple }) => {
      const options: OpenDialogOptions = {
        properties: multiple ? ['openFile', 'multiSelections'] : ['openFile'],
        ...(title ? { title } : {}),
        ...(filters.length ? { filters } : {}),
      }
      const result = windows.mainWindow
        ? await dialog.showOpenDialog(windows.mainWindow, options)
        : await dialog.showOpenDialog(options)
      if (result.canceled || !result.filePaths.length)
        return multiple ? [] : null
      return multiple ? result.filePaths : (result.filePaths[0] ?? null)
    },
  })
  runtime.dictation = createDictationService(mainDir)
  registerDictationIpc({
    ipcMain: startupIpc,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    service: runtime.dictation,
    ...(process.platform === 'darwin'
      ? { openExternal: (url: string) => shell.openExternal(url) }
      : {}),
  })
}

/**
 * Editor dictation (VO-01): the macOS helper runs as Emperor's own child,
 * from inside the app when packaged (its signature checked first).
 */
function createDictationService(mainDir: string): DictationService {
  const helperApp =
    process.platform === 'darwin'
      ? dictationHelperAppPath({
          packaged: app.isPackaged,
          resourcesPath: process.resourcesPath,
          desktopRoot: path.resolve(mainDir, '..', '..'),
        })
      : null
  return new DictationService({
    executable: () => {
      if (!helperApp) return null
      const executable = dictationHelperExecutable(helperApp)
      return fs.existsSync(executable) ? executable : null
    },
    ...(app.isPackaged && helperApp
      ? {
          verify: async () =>
            await verifyDictationHelper(
              helperApp,
              path.resolve(fs.realpathSync(process.execPath), '..', '..', '..'),
            ),
        }
      : {}),
  })
}
