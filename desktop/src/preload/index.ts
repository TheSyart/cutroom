import type { DesktopBridge } from '../shared/bridge-contract'
import { contextBridge, ipcRenderer } from 'electron'
import { createCoreBridge } from './core-ipc'
import { createCoreEventBridge } from './core-events'

import { createEditorCapabilityBridge } from './editor-capabilities'
import { createDictationBridge } from './dictation'
import {
  APP_VERSION_CHANNEL,
  OPEN_PATH_CHANNEL,
  PROJECT_DELETE_CHANNEL,
  SELECT_DIRECTORY_CHANNEL,
  MOTION_FRAME_CHANNEL,
  PORT_CHANNEL,
  PORT_LIST_CHANNEL,
  SAVE_DRAW_SOURCE_CHANNEL,
  VIDEO_EXPORT_CANCEL_CHANNEL,
  VIDEO_EXPORT_CHANNEL,
  VIDEO_EXPORT_PROGRESS_CHANNEL,
  VIDEO_EXPORT_REVEAL_CHANNEL,
  MONITOR_FRAME_CHANNEL,
  WINDOW_FULLSCREEN_CHANNEL,
  WINDOW_FULLSCREEN_CHANGE_CHANNEL,
  type OpenPathTarget,
  type SelectDirectoryOptions,
  type VideoExportOwner,
  type VideoExportProgress,
  type VideoExportRequest,
} from '../shared/ipc-contract'

// Expose a minimal desktop surface to the renderer.
const desktop: DesktopBridge = {
  /** The running app's version, as main's app.getVersion() reports it. */
  appVersion: () => ipcRenderer.invoke(APP_VERSION_CHANNEL),
  welcomeLocale: process.argv.includes('--welcome-zh')
    ? 'zh'
    : process.argv.includes('--welcome-en')
      ? 'en'
      : undefined,
  platform: process.platform,
  sandboxed: process.sandboxed === true,
  selectDirectory: (options?: SelectDirectoryOptions) =>
    ipcRenderer.invoke(SELECT_DIRECTORY_CHANNEL, options),
  deleteProject: (projectPath: string) =>
    ipcRenderer.invoke(PROJECT_DELETE_CHANNEL, { projectPath }),
  renderMotionFrame: (scene, frame, width, options) =>
    ipcRenderer.invoke(MOTION_FRAME_CHANNEL, { scene, frame, width, options }),
  listMotionPorts: () => ipcRenderer.invoke(PORT_LIST_CHANNEL),
  motionPort: (id, frame) => ipcRenderer.invoke(PORT_CHANNEL, id, frame),
  saveDrawSource: (id: string) =>
    ipcRenderer.invoke(SAVE_DRAW_SOURCE_CHANNEL, id),
  exportVideo: (request: VideoExportRequest) =>
    ipcRenderer.invoke(VIDEO_EXPORT_CHANNEL, request),
  cancelVideoExport: (owner: VideoExportOwner) =>
    ipcRenderer.invoke(VIDEO_EXPORT_CANCEL_CHANNEL, owner),
  revealVideoExport: (owner: VideoExportOwner) =>
    ipcRenderer.invoke(VIDEO_EXPORT_REVEAL_CHANNEL, owner),
  onVideoExportProgress: (
    listener: (progress: VideoExportProgress) => void,
  ) => {
    const wrapped = (_event: unknown, progress: VideoExportProgress) =>
      listener(progress)
    ipcRenderer.on(VIDEO_EXPORT_PROGRESS_CHANNEL, wrapped)
    return () =>
      ipcRenderer.removeListener(VIDEO_EXPORT_PROGRESS_CHANNEL, wrapped)
  },
  /** A folder Core vouches for (never a path of the renderer's choosing). */
  openPath: (target: OpenPathTarget) =>
    ipcRenderer.invoke(OPEN_PATH_CHANNEL, target),
  captureMonitorFrame: () => ipcRenderer.invoke(MONITOR_FRAME_CHANNEL),
  getWindowFullscreen: () =>
    ipcRenderer.invoke(WINDOW_FULLSCREEN_CHANNEL, { action: 'get' }),
  setWindowFullscreen: (fullscreen: boolean) =>
    ipcRenderer.invoke(WINDOW_FULLSCREEN_CHANNEL, {
      action: 'set',
      fullscreen: Boolean(fullscreen),
    }),
  onWindowFullscreenChange: (listener: (fullscreen: boolean) => void) => {
    const wrapped = (_event: unknown, fullscreen: boolean) =>
      listener(Boolean(fullscreen))
    ipcRenderer.on(WINDOW_FULLSCREEN_CHANGE_CHANNEL, wrapped)
    return () =>
      ipcRenderer.removeListener(WINDOW_FULLSCREEN_CHANGE_CHANNEL, wrapped)
  },
  ...createEditorCapabilityBridge(ipcRenderer),
  ...createDictationBridge(ipcRenderer),
  ...createCoreBridge(ipcRenderer),
  ...createCoreEventBridge(ipcRenderer),
}
contextBridge.exposeInMainWorld('emperor', desktop)
