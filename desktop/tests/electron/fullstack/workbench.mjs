import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Keep Chromium's viewport and the native window on the same display.
 * @param {import('playwright-core').ElectronApplication} app
 * @param {import('playwright-core').Page} page
 * @param {{width:number,height:number}} target
 */
export async function sizeWorkbench(
  app,
  page,
  target = { width: 1280, height: 800 },
) {
  const handle = await app.browserWindow(page)
  const windowId = await handle.evaluate((win) => win.id)
  await handle.dispose()
  const size = await app.evaluate(
    ({ BrowserWindow, screen }, { id, target }) => {
      const win = BrowserWindow.fromId(id)
      if (!win) throw Error('Missing Electron workbench')
      const area = screen.getDisplayMatching(win.getBounds()).workArea
      const width = Math.min(target.width, area.width)
      const height = Math.min(target.height, area.height)
      win.setBounds({
        x: area.x + Math.floor((area.width - width) / 2),
        y: area.y + Math.floor((area.height - height) / 2),
        width,
        height,
      })
      const [contentWidth, contentHeight] = win.getContentSize()
      return { width: contentWidth, height: contentHeight }
    },
    { id: windowId, target },
  )
  await page.setViewportSize(size)
}

// Exercise the actual first-run decisions without installing plugins in a developer's host.
/** @param {import('playwright-core').Page} page */
export async function enterWorkbench(page) {
  for (const id of ['external-auth-dismiss', 'workspace-tour-skip']) {
    const control = page.getByTestId(id)
    await page.addLocatorHandler(control, () => control.click())
  }
  await page.getByTestId('project-switcher-trigger').waitFor()
}

/** @param {import('playwright-core').Page} page
 * @param {'new-project'|'open-folder'|'manage-all'} action */
export async function projectAction(page, action) {
  await page.getByTestId('project-switcher-trigger').click()
  await page.getByTestId('switcher-' + action).click()
}

/** Configure a local CLI and keep the provider profile inside the temporary project. */
export function installFixtureCli(desktop, state, apiBase) {
  mkdirSync(state, { recursive: true })
  const home = join(state, '..', 'fixture-account')
  const bin = join(home, '.local', 'bin')
  mkdirSync(bin, { recursive: true })
  const script = pathToFileURL(
    join(desktop, 'tests/electron/fullstack/fixture-cli.mjs'),
  ).href
  writeFileSync(join(home, 'test-model-url'), apiBase)
  writeFileSync(
    join(bin, 'claude'),
    '#!' + process.execPath + '\nimport(' + JSON.stringify(script) + ')\n',
    { mode: 0o755 },
  )
  writeFileSync(
    join(state, 'model_config.json'),
    JSON.stringify({
      schemaVersion: 2,
      activeModelId: 'scripted-local',
      models: [
        {
          entryId: 'scripted-local',
          provider: 'claude_code',
          protocol: 'cli-bridge',
          authMode: 'external_cli',
          modelId: 'sonnet',
          displayName: 'Local test',
          apiBase: 'cli://claude-code',
          apiKey: null,
          cliBridge: { cli: 'claude_code', slug: 'sonnet' },
          contextWindowTokens: 200000,
          maxTokens: 16000,
          reasoningEffort: null,
        },
      ],
    }),
    { mode: 0o600 },
  )
}
export function fixtureEnv(state) {
  const home = join(state, '..', 'fixture-account')
  return {
    HOME: home,
    CFFIXED_USER_HOME: home,
    CLAUDE_CONFIG_DIR: join(home, '.claude'),
    VIDEO_EDIT_AGENT_LEGACY_MODEL_HOME: '',
  }
}
