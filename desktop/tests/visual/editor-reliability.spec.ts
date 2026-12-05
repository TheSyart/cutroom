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
  test(`tree playback, reviewed draft adoption and undo stay reachable at ${width} × ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await installVisualCoreBridge(page, { projectDir: '/test/comparison' })
    await page.goto('/editor')
    await expect(page.getByTestId('open-folder')).toBeVisible()
    await page.evaluate((p) => {
      const old = window.__visualCoreResponse
      let candidate = {
        ...p,
        revision: 29,
        subtitles: [{ ...p.subtitles[0]!, text: '候选字幕' }],
      }
      const runId = '65ffe316-fa92-428e-813a-4cab3f812f1f'
      let generation = 2
      window.addEventListener('revise-candidate', () => {
        generation++
        candidate = {
          ...candidate,
          revision: candidate.revision + 1,
          subtitles: [{ ...candidate.subtitles[0]!, text: '修订后的候选字幕' }],
        }
        if (
          !('__visualEmitCoreEvent' in window) ||
          typeof window.__visualEmitCoreEvent !== 'function'
        )
          throw Error('编辑器尚未订阅工程事件')
        window.__visualEmitCoreEvent({
          event: 'video_edit_draft_changed',
          session_id: 'build-ui',
          run_id: runId,
          generation,
        })
      })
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
        message: adopted ? '已采用比较的草稿' : '两版结构可以回看。',
        canAdopt: !adopted,
        canResume: adopted,
      })
      window.__visualCoreResponse = async (key: string, ...args: unknown[]) => {
        const input = args[0] as { action?: string; expectedRevision?: number }
        switch (key) {
          case 'videoProject.open':
            return snapshot()
          case 'videoProject.undo':
            if (!adopted || input.expectedRevision !== 32)
              throw Error('只能撤销刚刚采用的工程版本')
            undone = true
            return snapshot()
          case 'videoProject.processTree':
            return { boards: [], nodes: [] }
          case 'videoProject.sceneFilmstrip':
          case 'videoProject.motionWork':
            return null
          case 'videoProject.editRunStatus':
            return status()
          case 'videoProject.editRunDraft':
            return {
              ...status(),
              project: candidate,
              currentProject: adopted ? undefined : p,
              generation,
              revision: adopted ? 32 : 30,
              missingAssetIds: [],
            }
          case 'videoProject.editRunAction':
            if (input.action !== 'adopt' || input.expectedRevision !== 31)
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
    const tree = page.getByTestId('film-structure-tree')
    await expect(tree).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    const rootPlayer = tree.getByRole('button', {
      name: '在成片总览节点就地播放全片',
    })
    const player = page.getByTestId('single-player-host')
    const caption = player.locator('.subtitle-overlay')
    const banner = page.getByTestId('editor-draft-banner')
    const history = page.getByRole('dialog', { name: '剪辑对话历史' })
    const dialog = page.getByRole('dialog', { name: '比较当前工程与候选草稿' })
    const adopt = dialog.getByRole('button', { name: '采用此草稿' })

    async function compareDraft() {
      const add = page.getByRole('button', { name: '添加附件与能力' })
      const chatToggle = page.getByTestId('editor-agent-toggle')
      if ((await chatToggle.getAttribute('aria-pressed')) === 'false')
        await chatToggle.click()
      await add.click()
      await page.getByTestId('open-editing-history').click()
      await history.getByRole('button', { name: '展开或收起精剪详情' }).click()
      await history.getByRole('button', { name: '比较两版' }).click()
    }

    await compareDraft()
    await expect(dialog).toContainText('用户改写的字幕')
    await expect(dialog).toContainText('候选字幕')
    await expect(adopt).toBeDisabled()
    await dialog.getByRole('button', { name: '回看候选草稿' }).click()
    await expect(history).toBeHidden()
    await expect(banner.getByTestId('editor-draft-view')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await rootPlayer.press('Enter')
    await expect(player).toHaveAttribute('data-mode', 'in-node')
    await expect(caption).toBeVisible()
    await expect(caption).toHaveText('候选字幕')
    await rootPlayer.press('Enter')

    await compareDraft()
    await expect(adopt).toBeEnabled()
    // A background edit changes the candidate while the comparison is open.
    await page.evaluate(() =>
      window.dispatchEvent(new Event('revise-candidate')),
    )
    await expect(dialog).toContainText('修订后的候选字幕')
    await expect(adopt).toBeDisabled()
    await dialog.getByRole('button', { name: '回看候选草稿' }).click()
    await expect(history).toBeHidden()
    await expect(caption).toHaveText('修订后的候选字幕')
    await compareDraft()
    await expect(adopt).toBeEnabled()
    await adopt.click()
    await expect(history.getByText('已采用比较的草稿')).toBeVisible()
    await history.getByRole('button', { name: '关闭', exact: true }).click()
    await expect(caption).toHaveText('修订后的候选字幕')
    const undo = page.getByRole('button', { name: '撤销', exact: true })
    await expect(undo).toBeEnabled()
    await undo.click()
    await expect(
      page.getByRole('button', { name: '重做', exact: true }),
    ).toBeEnabled()
    await expect(caption).toHaveText('用户改写的字幕')
  })
}
