import { expect, test } from './baseline'
import { installVisualCoreBridge } from './visualBridge'
import type { VideoProject } from '@emperor/core/editing'

const project: VideoProject = {
  schemaVersion: 2,
  projectId: 'comparison',
  name: '演示工程',
  revision: 31,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  assets: [
    {
      id: 'still',
      displayName: '片头',
      kind: 'image',
      path: 'opening.png',
      duration: null,
      width: 1920,
      height: 1080,
    },
  ],
  tracks: [{ id: 'main', name: '主画面', kind: 'video', index: 0 }],
  clips: [
    {
      id: 'clip',
      assetId: 'still',
      trackId: 'main',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 8,
      speed: 1,
      volume: 1,
      muted: false,
      transform: { x: 0, y: 0, scale: 1 },
    },
  ],
  subtitles: [{ id: 'caption', start: 0, end: 2, text: '用户改写的字幕' }],
  canvas: { fit: 'contain', background: '#000000' },
}

for (const [width, height] of [
  [1200, 780],
  [560, 480],
] as const) {
  test(`editor tools and reviewed conflict stay reachable at ${width} × ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await installVisualCoreBridge(page, { projectDir: '/test/comparison' })
    await page.addInitScript(() =>
      localStorage.setItem(
        'cutroom.editor.layout.v1',
        JSON.stringify({ sideWidth: 592, sideOpen: true }),
      ),
    )
    await page.goto('/editor')
    await expect(page.getByTestId('open-folder')).toBeVisible()
    await page.evaluate((p) => {
      const bridge = window.emperor!
      const old = bridge.invokeCore.bind(bridge)
      const candidate = {
        ...p,
        revision: 29,
        subtitles: [{ ...p.subtitles[0]!, text: '候选字幕' }],
      }
      const runId = '65ffe316-fa92-428e-813a-4cab3f812f1f'
      let adopted = false
      let undone = false
      const snapshot = () => ({
        project: undone
          ? { ...p, revision: 33 }
          : adopted
            ? { ...candidate, revision: 32 }
            : p,
        projectPath: '/test/comparison',
        sessionId: 'build-ui',
        canUndo: adopted && !undone,
        canRedo: undone,
      })
      const status = () => ({
        runId,
        state: adopted ? 'paused' : 'conflict',
        message: adopted ? '已采用比较的草稿' : '两版时间线可以回看。',
        canAdopt: !adopted,
        canResume: adopted,
      })
      bridge.invokeCore = async (key: string, ...args: unknown[]) => {
        const input = args[0] as { expectedRevision?: number }
        switch (key) {
          case 'videoProject.open':
            return snapshot()
          case 'videoProject.undo':
            if (!adopted || input.expectedRevision !== 32)
              throw Error('只能撤销刚刚采用的工程版本')
            undone = true
            return snapshot()
          case 'videoProject.motionWork':
            return null
          case 'videoProject.editRunStatus':
            return status()
          case 'videoProject.editRunDraft':
            return {
              ...status(),
              project: candidate,
              currentProject: adopted ? undefined : p,
              generation: 2,
              revision: adopted ? 32 : 30,
              missingAssetIds: [],
            }
          case 'videoProject.editRunAction':
            if (input.expectedRevision !== 31)
              throw Error('必须传入已审阅的工程版本')
            adopted = true
            return status()
          case 'files.mediaUrl':
            return {
              url:
                location.origin + '/src/assets/cutroom-console-wide-light.webp',
            }
          default:
            return old(key, ...args)
        }
      }
    }, project)
    await page.getByTestId('open-folder').click()
    await expect(page.locator('.editor-timeline')).toBeVisible()
    const more = page.getByRole('button', { name: '更多', exact: true })
    await more.focus()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('menu', { name: '更多时间线工具' })
    await expect(menu.getByRole('menuitem', { name: '配音' })).toBeVisible()
    await expect(menu.locator('button:focus')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(more).toBeFocused()
    const strip = page.locator('.timeline-actions')
    expect(
      await strip.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true)
    const compare = page.getByRole('button', { name: '比较两版' })
    if (!(await compare.isVisible()))
      await page.getByTestId('editor-agent-toggle').click()
    await compare.click()
    const dialog = page.getByRole('dialog', { name: '比较当前工程与候选草稿' })
    await expect(dialog).toContainText('用户改写的字幕')
    await expect(dialog).toContainText('候选字幕')
    await expect(
      dialog.getByRole('button', { name: '采用此草稿' }),
    ).toBeDisabled()
    await dialog.getByRole('button', { name: '回看候选草稿' }).click()
    await expect(page.getByTestId('editor-draft-view')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    if (!(await compare.isVisible()))
      await page.getByTestId('editor-agent-toggle').click()
    await compare.click()
    await dialog.getByRole('button', { name: '采用此草稿' }).click()
    await expect(page.getByText('已采用比较的草稿')).toBeVisible()
    const undo = page.getByRole('button', { name: '撤销', exact: true })
    await expect(undo).toBeEnabled()
    await undo.click()
    await expect(
      page.getByRole('button', { name: '重做', exact: true }),
    ).toBeEnabled()
    await expect(page.locator('.editor-timeline')).toContainText(
      '用户改写的字幕',
    )
  })
}
