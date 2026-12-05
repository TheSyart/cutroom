import { app, dialog, ipcMain, shell, type MessageBoxOptions } from 'electron'
import * as fs from 'node:fs'
import { registerOpenPathIpc } from './open-path-ipc'
import { registerAppVersionIpc } from './app-version-ipc'
import { registerProjectDeleteIpc } from './project-delete-ipc'
import { isProjectOpenOrOpening } from './ipc'
import { registerWorkspaceMediaIpc } from './workspace-media'
import { type DesktopRuntime } from './desktop-runtime'
import { type DesktopWindows } from './desktop-windows'

export function registerWorkspaceHostIpc(
  runtime: DesktopRuntime,
  windows: DesktopWindows,
  logDirectory: string,
  isExportingProject: (projectId: string) => boolean,
): void {
  const { trustedRendererPolicy } = windows
  registerProjectDeleteIpc({
    ipcMain,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    workspaceRoot: async () => {
      if (!runtime.coreApi || runtime.shutdownRequested)
        throw new Error('剪辑工作区未就绪。')
      return (await runtime.coreApi.getVideoWorkspaceConfig()).effectiveDir
    },
    inspect: async (projectPath) => {
      if (!runtime.coreApi) throw new Error('剪辑工作区未就绪。')
      return runtime.coreApi.videoProject.inspectDeletionTarget(projectPath)
    },
    isBusy: async (project) => {
      const api = runtime.coreApi
      return (
        !api ||
        (await api.isEditingProjectBusy(project.path)) ||
        runtime.coreApi !== api ||
        runtime.shutdownRequested ||
        isProjectOpenOrOpening(
          api,
          windows.mainWindow?.webContents,
          project.path,
        ) ||
        isExportingProject(project.projectId)
      )
    },
    confirm: async ({ name, path }) => {
      const owner = windows.mainWindow
      if (!owner || owner.isDestroyed() || runtime.shutdownRequested)
        return false
      const options: MessageBoxOptions = {
        type: 'warning',
        title: '删除项目',
        message: `永久删除「${name}」？`,
        detail: `${path}\n\n这会永久删除整个工程目录，包括素材副本、时间线和精剪数据。外部原片会保留。`,
        buttons: ['取消', '永久删除'],
        defaultId: 0,
        cancelId: 0,
        noLink: true,
      }
      return (await dialog.showMessageBox(owner, options)).response === 1
    },
    withLock: (projectPath, action) => {
      if (!runtime.coreApi || runtime.shutdownRequested)
        throw new Error('剪辑工作区未就绪。')
      return runtime.coreApi.videoProject.withProjectDeletionLock(
        projectPath,
        action,
      )
    },
  })

  // REL-05: the renderer's app version is app.getVersion(), never the preload's.
  registerAppVersionIpc({
    ipcMain,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    version: () => app.getVersion(),
  })

  // MAIN-27: only folders Core vouches for, never a renderer-chosen path.
  registerOpenPathIpc({
    ipcMain,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    sources: {
      emperorHome: () => runtime.config.stateRoot,
      // KRN-01: the renderer names the session; main keeps no focus.
      sessionProject: (sessionId) =>
        runtime.coreApi?.host.projectRootForSession(sessionId) ?? null,
      skillFolder: (name, sessionId) => {
        try {
          return runtime.coreApi?.skills.get(name, { sessionId }).root ?? null
        } catch {
          return null
        }
      },
      invalidSkillPaths: (sessionId) =>
        runtime.coreApi?.skills
          .list({ sessionId })
          .invalid.map((item) => item.path) ?? [],
      logsFolder: () => logDirectory,
    },
    isDirectory: (target) => {
      try {
        return fs.statSync(target).isDirectory()
      } catch {
        return false
      }
    },
    openPath: (target) => shell.openPath(target),
    showItemInFolder: (target) => shell.showItemInFolder(target),
  })

  // 「用默认应用打开」 / 「在访达中显示」 for a file Core granted the Files pane,
  // by address (BUG-05, BUG-10).
  registerWorkspaceMediaIpc({
    ipcMain,
    authorize: (event) => trustedRendererPolicy.authorizeIpc(event),
    lookup: (token) => runtime.coreApi?.files.mediaGrant(token) ?? null,
    openPath: (target) => shell.openPath(target),
    showItemInFolder: (target) => shell.showItemInFolder(target),
  })
}
