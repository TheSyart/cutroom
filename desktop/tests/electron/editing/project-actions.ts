import type { Page } from 'playwright-core'
import type { VideoProjectCommand } from '@emperor/core/editing'

/** Use the same revision-checked public bridge that the workbench and Agent use. */
export async function projectEdit(
  page: Page,
  projectPath: string,
  command: VideoProjectCommand | 'undo' | 'redo',
) {
  return page.evaluate(
    async ({ projectPath, command }) => {
      const bridge = window.emperor
      if (!bridge) throw Error('Missing desktop preload bridge')
      const opened = await bridge.invokeCore('videoProject.open', {
        projectPath,
      })
      if ('error' in opened) throw Error(opened.error.message)
      const input = {
        sessionId: opened.sessionId,
        expectedRevision: opened.project.revision,
      }
      const result =
        command === 'undo' || command === 'redo'
          ? await bridge.invokeCore(
              command === 'undo' ? 'videoProject.undo' : 'videoProject.redo',
              input,
            )
          : await bridge.invokeCore('videoProject.mutate', {
              ...input,
              command,
            })
      if ('error' in result) throw Error(result.error.message)
      return result.project
    },
    { projectPath, command },
  )
}

export async function openRootPlayer(page: Page) {
  const host = page.getByTestId('single-player-host')
  if ((await host.getAttribute('data-mode')) !== 'pip') {
    await page.getByTestId('pip-trigger-root').click()
  }
  await page.getByTestId('pip-window-header').waitFor()
}

export async function citePlayerRange(page: Page) {
  await openRootPlayer(page)
  await page.getByTestId('pip-ref-scene').click()
}
