import { expect, test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { installVisualCoreBridge } from './visualBridge'

const shots = resolve(process.cwd(), 'screenshots', 'file-lightbox')
test.beforeAll(() => mkdirSync(shots, { recursive: true }))
for (const theme of ['dark', 'light'] as const) {
  for (const width of [1440, 560]) {
    test(`image lightbox: full-window fit, scroll, group navigation and focus (${theme}, ${width})`, async ({
      page,
    }) => {
      await installVisualCoreBridge(page)
      await page.setViewportSize({ width, height: 960 })
      await page.goto(`/editor?visualTheme=${theme}`)
      await expect(page.getByRole('region', { name: '项目首页' })).toBeVisible()
      await page.evaluate(async () => {
        const bridge = (
          window as unknown as {
            emperor: {
              invokeCore: (key: string, ...args: unknown[]) => Promise<unknown>
            }
          }
        ).emperor
        const originalInvoke = bridge.invokeCore.bind(bridge)
        bridge.invokeCore = async (key, ...args) => {
          if (key === 'videoProject.open')
            return {
              sessionId: 'lightbox-review',
              projectPath: '/temporary/lightbox-review',
              canUndo: false,
              canRedo: false,
              project: {
                schemaVersion: 2,
                projectId: 'lightbox-project',
                name: '预览测试',
                revision: 1,
                createdAt: '',
                updatedAt: '',
                assets: [],
                tracks: [],
                clips: [],
                subtitles: [],
                canvas: { fit: 'contain', background: '#000000' },
              },
            }
          return originalInvoke(key, ...args)
        }
        const storePath = '/src/components/editing/editingStore.ts'
        await (
          await import(storePath)
        )
          .useEditingWorkspace()
          .openProject({ sessionId: 'lightbox-review' })
        const canvas = document.createElement('canvas')
        canvas.width = 1600
        canvas.height = 900
        const ctx = canvas.getContext('2d')!
        const gradient = ctx.createLinearGradient(0, 0, 1600, 1100)
        gradient.addColorStop(0, '#ded9c7')
        gradient.addColorStop(1, '#6f8b83')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, 1600, 1100)
        ctx.fillStyle = '#f4f0e8'
        ctx.beginPath()
        ctx.arc(1180, 280, 140, 0, Math.PI * 2)
        ctx.fill()
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ['#69837b', '#3c5d57', '#213f3a'][i]!
          ctx.beginPath()
          ctx.moveTo(0, 600 + i * 150)
          ctx.bezierCurveTo(
            500,
            250 + i * 200,
            700,
            1000 - i * 100,
            1600,
            480 + i * 200,
          )
          ctx.lineTo(1600, 1100)
          ctx.lineTo(0, 1100)
          ctx.fill()
        }
        const landscape = canvas.toDataURL('image/png')
        canvas.width = 720
        canvas.height = 1280
        ctx.fillStyle = '#f4f0e8'
        ctx.fillRect(0, 0, 720, 1280)
        ctx.fillStyle = '#c8a35d'
        for (let i = 0; i < 8; i++) ctx.fillRect(40, 40 + i * 180, 420, 100)
        const portrait = canvas.toDataURL('image/png')
        const openProject = bridge.invokeCore
        bridge.invokeCore = async (key, ...args) => {
          if (key === 'videoCover.get')
            return {
              sets: [
                {
                  id: 'sample',
                  brief: { title: '山间日落' },
                  variants: [
                    {
                      id: 'landscape',
                      ratio: '16:9',
                      path: 'wide.png',
                      status: 'ready',
                      version: 1,
                      width: 1600,
                      height: 900,
                    },
                    {
                      id: 'portrait',
                      ratio: '9:16',
                      path: 'tall.png',
                      status: 'ready',
                      version: 1,
                      width: 720,
                      height: 1280,
                    },
                  ],
                },
              ],
            }
          if (key === 'files.mediaUrl')
            return {
              url:
                (args[0] as { path: string }).path === 'wide.png'
                  ? landscape
                  : portrait,
            }
          return openProject(key, ...args)
        }
      })
      const cover = page.getByRole('tab', { name: '封面', exact: true })
      if (!(await cover.isVisible()))
        await page.getByTestId('editor-agent-toggle').click()
      await cover.click()
      const trigger = page.getByRole('button', {
        name: '放大预览 山间日落，16:9，版本 1',
      })
      await expect(trigger.locator('img')).toBeVisible()
      await trigger.click()
      const viewer = page.locator('.image-lightbox')
      await expect(viewer).toBeVisible()
      await expect(viewer.locator('.viewer-image')).toBeVisible()
      await expect(viewer.locator('.viewer-status')).toHaveCount(0)
      const chrome = viewer.locator('.viewer-header')
      await expect(
        chrome.getByRole('combobox', { name: '图片缩放' }),
      ).toBeVisible()
      await expect(viewer.locator('footer')).toHaveCount(0)
      const image = viewer.locator('.viewer-image')
      const stage = viewer.locator('.viewer-stage')
      const checkFit = async () => {
        const bounds = await image.boundingBox()
        const viewport = await stage.boundingBox()
        expect(bounds!.width).toBeLessThanOrEqual(viewport!.width + 1)
        expect(bounds!.height).toBeLessThanOrEqual(viewport!.height + 1)
        expect(bounds!.x).toBeGreaterThanOrEqual(viewport!.x - 1)
        expect(bounds!.y).toBeGreaterThanOrEqual(viewport!.y - 1)
      }
      await checkFit()
      const bounds = await viewer.boundingBox()
      expect(bounds).toEqual({ x: 0, y: 0, width, height: 960 })
      await page.screenshot({
        path: resolve(shots, `viewer-${theme}-${width}.png`),
        animations: 'disabled',
      })
      const zoom = viewer.getByRole('combobox', { name: '图片缩放' })
      for (const [value, expectedWidth] of [
        ['1', 1600],
        ['1.5', 2400],
        ['2', 3200],
      ] as const) {
        await zoom.selectOption(value)
        await expect(image).toHaveCSS('width', expectedWidth + 'px')
      }
      const bottomRight = await stage.evaluate((el) => {
        el.scrollTop = el.scrollHeight
        el.scrollLeft = el.scrollWidth
        const image = el.querySelector('img')!.getBoundingClientRect()
        const viewport = el.getBoundingClientRect()
        return {
          top: el.scrollTop,
          left: el.scrollLeft,
          imageRight: image.right,
          right: viewport.left + el.clientWidth,
          imageBottom: image.bottom,
          bottom: viewport.top + el.clientHeight,
        }
      })
      expect(bottomRight.top).toBeGreaterThan(0)
      expect(bottomRight.left).toBeGreaterThan(0)
      expect(
        Math.abs(bottomRight.imageRight - bottomRight.right),
      ).toBeLessThanOrEqual(1)
      expect(
        Math.abs(bottomRight.imageBottom - bottomRight.bottom),
      ).toBeLessThanOrEqual(1)
      await viewer.getByRole('button', { name: '下一张', exact: true }).click()
      await expect(zoom).toHaveValue('fit')
      await expect(viewer.locator('.viewer-title')).toContainText(
        '山间日落，9:16，版本 1',
      )
      await expect(viewer.locator('.viewer-status')).toHaveCount(0)
      await expect(viewer.locator('.viewer-counter')).toHaveText('2 / 2')
      await checkFit()
      // Clicking the last navigation arrow disables it. Keyboard navigation must still work immediately.
      await page.keyboard.press('ArrowLeft')
      await expect(viewer.locator('.viewer-counter')).toHaveText('1 / 2')
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
      await page.keyboard.press('Tab')
      expect(
        await viewer.evaluate((element) =>
          element.contains(document.activeElement),
        ),
      ).toBe(true)
      await page.keyboard.press('Escape')
      await expect(viewer).toHaveCount(0)
      await expect(trigger).toBeFocused()
      expect(
        await page
          .locator('#app')
          .evaluate((element) => (element as HTMLElement).inert),
      ).toBe(false)
    })
  }
}

test('child session files and images follow the viewed owner without activating the parent', async ({
  page,
}) => {
  await installVisualCoreBridge(page)
  await page.goto('/chat/showcase-child?visualTheme=dark')
  await expect(page.locator('.conversation-root')).toBeVisible()
  const owners = await page.evaluate(async () => {
    const path = '/src/components/workspace/useWorkspaceSnapshot.ts'
    const view = (await import(path)).useWorkspaceSnapshot({ active: false })
    return { polled: view.sessionId.value, viewed: view.viewedSessionId.value }
  })
  // The workspace stays on the active parent; Files accepts the child's files.
  expect(owners.viewed).toBe('showcase-child')
  expect(owners.polled).not.toBe('showcase-child')
  await page.evaluate(async () => {
    const viewerPath = '/src/components/ui/imageViewer.ts'
    const filesPath = '/src/components/workspace/workspaceState.ts'
    const canvas = document.createElement('canvas')
    canvas.width = 80
    canvas.height = 80
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#c8a35d'
    ctx.fillRect(0, 0, 80, 80)
    ;(await import(viewerPath)).openImageViewer({
      owner: 'showcase-child',
      items: [
        {
          id: 'child-image',
          name: '子智能体图片.png',
          src: canvas.toDataURL('image/png'),
        },
      ],
    })
    ;(await import(filesPath)).requestWorkspace({
      pane: 'files',
      file: {
        owner: 'showcase-child',
        target: { source: 'attachment', attachmentId: 'att_2026-10_12345678' },
      },
    })
  })
  await expect(page.locator('.image-lightbox')).toBeVisible()
  await page.keyboard.press('Escape')
  // The child's attachment opens as a tab in the parent's Files pane.
  await expect(
    page.locator('.files-pane .workspace-tab-bar .tab-item[data-active]'),
  ).toBeVisible()
})
