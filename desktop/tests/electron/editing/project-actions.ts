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
  if ((await host.getAttribute('data-mode')) !== 'fullscreen') {
    await page.getByTestId('fullscreen-trigger-root').click()
  }
  await page.getByTestId('fullscreen-close').waitFor()
}

export async function citePlayerRange(page: Page) {
  await openRootPlayer(page)
  await page.getByTestId('fullscreen-ref-scene').click()
}

/** Exercise the same directory picker, file title, and completion receipt a user sees. */
export async function exportMovie(
  page: Page,
  directory: string,
  title: string,
) {
  await page.getByTestId('editor-export').click()
  const card = page.getByTestId('export-delivery-card')
  await card.waitFor()
  await page.locator('input#export-title-input').fill(title)
  await page.getByTestId('export-pick-dir').click()
  await card.locator('.dir-path').filter({ hasText: directory }).waitFor()
  const outro = page.getByTestId('export-brand-outro-toggle')
  if ((await outro.getAttribute('data-state')) === 'checked')
    await outro.locator('.toggle-text').click()
  await page.getByTestId('editor-export-confirm').click()
  const progress = page.getByTestId('export-progress-panel')
  await progress
    .getByText(/^导出(已完成|未完成|已取消)$/)
    .waitFor({ timeout: 120000 })
  if (!(await page.getByTestId('editor-export-reveal').isVisible()))
    throw Error(await progress.innerText())
  await page.keyboard.press('Escape')
  await progress.waitFor({ state: 'hidden' })
}
