import { expect, test } from '@playwright/test'
import { installVisualCoreBridge } from './visualBridge'

// Exercise production Vue components with a deterministic local project list.
// Do not use the old chat-page routes to reach editor settings.
test.beforeEach(async ({ page }) => {
  await installVisualCoreBridge(page)
  await page.addInitScript(() => {
    localStorage.setItem('cutroom:onboarding-tour-v1', 'done')
    const projects = Array.from({ length: 36 }, (_, i) => ({
      project_name: '项目 ' + i + ' · ' + '非常长的名字 Project '.repeat(5),
      project_path: '/projects/demo-' + i,
      updated_at: new Date(Date.now() - 60000 * i).toISOString(),
    }))
    type Invoke = (key: string, ...args: unknown[]) => Promise<unknown>
    let original = (window as unknown as { __visualCoreResponse: Invoke })
      .__visualCoreResponse
    // Playwright does not guarantee the order of init scripts.
    Object.defineProperty(window, '__visualCoreResponse', {
      configurable: true,
      set(fn: Invoke) {
        original = fn
      },
      get() {
        return async (key: string, ...args: unknown[]) => {
          if (key === 'projects.list') return projects
          if (key === 'videoProject.listSummaries')
            return projects.map((row, i) => ({
              projectPath: row.project_path,
              sessionId: 's' + i,
              assetCount: 20,
              durationSeconds: 94,
            }))
          if (key === 'videoProject.processTree')
            return { boards: [], nodes: [] }
          if (key === 'videoProject.previewQuality') return 'auto'
          if (key === 'videoProject.open')
            return {
              sessionId: 'build-ui',
              projectPath: projects[0]!.project_path,
              project: {
                projectId: 'demo',
                revision: 1,
                name: projects[0]!.project_name,
                assets: [],
                tracks: [],
                clips: [],
                subtitles: [],
                motionScenes: [],
              },
            }
          return original(key, ...args)
        }
      },
    })
  })
  await page.setViewportSize({ width: 1100, height: 780 })
  await page.goto('/editor?visualTheme=light')
  await expect(page.getByTestId('project-switcher-trigger')).toBeVisible()
})
test('project menu preserves the thumbnail column, selection and footer', async ({
  page,
}) => {
  await page.getByTestId('project-switcher-trigger').click()
  const rows = page.locator('.switcher-row')
  await expect(rows).toHaveCount(6)
  const widths = await rows
    .locator('.row-thumb')
    .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().width))
  expect(new Set(widths).size).toBe(1)
  expect(widths[0]).toBeGreaterThan(20)
  expect(widths[0]).toBeLessThan(60)
  const last = rows.last()
  await last.scrollIntoViewIfNeeded()
  const footer = page.getByTestId('switcher-manage-all')
  await expect(footer).toBeInViewport()
  const box = await last.boundingBox()
  expect(box!.y + box!.height).toBeLessThanOrEqual(
    (await footer.boundingBox())!.y,
  )
  await expect(page.getByText('导演工作台', { exact: true })).toHaveCount(0)
})
test('the native theme wave runs both ways and reduced motion skips it', async ({
  page,
}) => {
  const toggle = page.getByTestId('editor-theme-toggle')
  const html = page.locator('html')
  await page.evaluate(() => {
    const el = document.documentElement
    new MutationObserver((records) => {
      for (const r of records)
        if (r.oldValue === null)
          el.dataset.transitions = String(
            1 + Number(el.dataset.transitions || 0),
          )
    }).observe(el, {
      attributes: true,
      attributeFilter: ['data-sweep'],
      attributeOldValue: true,
    })
  })
  const supported = await page.evaluate(
    () => !!window.WebGL2RenderingContext && !!document.startViewTransition,
  )
  for (const [i, target] of ['dark', 'light'].entries()) {
    await toggle.click()
    await expect(html).toHaveAttribute('data-theme', target)
    if (supported) {
      await expect(html).toHaveAttribute('data-transitions', String(i + 1))
      await expect(
        page.locator('[data-sweep-band],html[data-sweep]'),
      ).toHaveCount(0)
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await toggle.click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  if (supported) await expect(html).toHaveAttribute('data-transitions', '2')
})
