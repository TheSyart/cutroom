import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (name: string) =>
  readFileSync(resolve(__dirname, name + '.ts'), 'utf8')
const entry = read('index')
const windows = read('desktop-windows')
const startup = read('desktop-startup')
const editor = read('editor-host-ipc')
const workspace = read('workspace-host-ipc')
const diagnostic = read('desktop-diagnostics')
const motion = read('motion-preview-ipc')
const exporter = read('video-export-ipc')
const windowCommands = read('window-commands-ipc')
describe('trusted renderer policy wiring', () => {
  it('reads ELECTRON_RENDERER_URL only through the packaged-aware helper (SEC-04)', () => {
    expect(entry).toContain('const windows = createDesktopWindows(')
    expect(
      [entry, windows, startup, read('app-media-protocol')].join('\n'),
    ).not.toContain('process.env.ELECTRON_RENDERER_URL')
    expect(windows).toMatch(
      /developmentUrl: developmentRendererUrl\(\{\s*isPackaged: app\.isPackaged,/,
    )
    expect(windows).toMatch(
      /mainWindow\.loadURL\(\s*mainRendererUrl\(\{ isPackaged: app\.isPackaged, env: process\.env \}\),?\s*\)/,
    )
  })

  it('guards navigation, redirects, frames and popups', () => {
    expect(windows).toContain("contents.on('will-navigate'")
    expect(windows).toContain("contents.on('will-frame-navigate'")
    expect(windows).toContain("contents.on('will-redirect'")
    expect(windows).toContain('contents.setWindowOpenHandler')
  })

  it('authorizes Core IPC and every desktop channel, named by contract constants', () => {
    for (const registration of [
      'registerDirectoryPicker',
      'registerMotionPreviewIpc',
      'registerMonitorAndFullscreen',
      'registerVideoExportIpc',
      'registerWorkspaceHostIpc',
      'registerDesktopDiagnostics',
      'createDesktopStartup',
    ])
      expect(entry).toMatch(new RegExp(registration + '\\('))
    expect(startup).toContain('registerEditorHostIpc(')
    expect(startup).toContain('authorizeIpc: (event) =>')
    const source = [
      entry,
      startup,
      windowCommands,
      motion,
      exporter,
      workspace,
      diagnostic,
      editor,
    ].join('\n')
    // No channel name is a string literal in main (MAIN-27).
    expect(source).not.toMatch(/ipcMain\.(?:handle|on)\('emperor:/)

    for (const channel of [
      'SELECT_DIRECTORY_CHANNEL',
      'MOTION_FRAME_CHANNEL',
      'VIDEO_EXPORT_CHANNEL',
      'VIDEO_EXPORT_CANCEL_CHANNEL',
      'VIDEO_EXPORT_REVEAL_CHANNEL',
      'MONITOR_FRAME_CHANNEL',
      'WINDOW_FULLSCREEN_CHANNEL',
    ]) {
      expect(source).toMatch(
        new RegExp(
          `ipcMain\\.handle\\(\\s*${channel},[\\s\\S]{0,180}trustedRendererPolicy\\.authorizeIpc\\(event\\)`,
        ),
      )
    }
    for (const register of [
      'registerOpenPathIpc',
      'registerProjectDeleteIpc',
      'registerRemoteImageIpc',
      'registerDiagnosticsBundleIpc',
      'registerDictationIpc',
      'registerEditorNativeIpc',
      // REL-05: the renderer's app version comes from app.getVersion().
      'registerAppVersionIpc',
      // BUG-05: 「用默认应用打开」 for a granted video.
      'registerWorkspaceMediaIpc',
    ])
      expect(source).toMatch(
        new RegExp(
          `${register}\\(\\{\\s*ipcMain(?:\\s*:\\s*startupIpc)?,\\s*authorize: \\(event\\) => trustedRendererPolicy\\.authorizeIpc\\(event\\)`,
        ),
      )
  })
})
