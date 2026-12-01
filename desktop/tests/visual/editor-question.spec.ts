import { expect, test } from '@playwright/test'
import { installVisualCoreBridge } from './visualBridge'

test.use({ video: 'on' })

// Exercise production Vue, native focus/scrolling and Chromium key defaults. The
// IPC recorder intentionally never writes a project or sends prompts to a model.
test('question focus, retry and narrow layouts preserve the editing context', async ({
  page,
}, testInfo) => {
  await installVisualCoreBridge(page)
  page.setDefaultTimeout(8000)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/editor')
  await expect(page.getByRole('region', { name: '项目首页' })).toBeVisible()
  await page.evaluate(async () => {
    const browser = window as unknown as {
      emperor: { invokeCore: (key: string, ...args: any[]) => Promise<any> }
      questionWrites: string[]
      questionReceipts: unknown[][]
    }
    const bridge = browser.emperor
    const invoke = bridge.invokeCore.bind(bridge)
    browser.questionWrites = []
    browser.questionReceipts = []
    const owner = 'caption-review'
    const project = {
      schemaVersion: 2,
      projectId: 'caption-project',
      name: '字幕确认',
      revision: 3,
      createdAt: '',
      updatedAt: '',
      assets: [],
      tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
      clips: [],
      subtitles: [{ id: 'cue-1', start: 0, end: 2, text: '字幕原文' }],
      canvas: { fit: 'contain', background: '#000000' },
    }
    const opened = {
      sessionId: owner,
      projectPath: '/temporary/caption-review',
      project,
      canUndo: true,
      canRedo: true,
    }
    const card = {
      id: 'ask_caption_review',
      kind: 'ask',
      status: 'waiting',
      meta: { interaction_type: 'question' },
      questions: [
        {
          id: 'caption',
          header: '待确认字幕',
          question: '这两处字幕怎么处理？',
          options: [
            '两处保留 ASR 原文',
            '两处按语义修正',
            '只修第一处',
            'A, B',
          ].map((label, i) => ({
            id: 'action-' + i,
            label,
            description:
              '核对字幕所对应的原声，再决定是否采用这处修改。'.repeat(4),
          })),
        },
      ],
    }
    bridge.invokeCore = async (key, ...args) => {
      if (key === 'videoProject.open') return opened
      if (key === 'control.get' && args[0] === owner) return { pending: card }
      if (
        [
          'videoProject.mutate',
          'videoProject.undo',
          'videoProject.redo',
        ].includes(key)
      ) {
        browser.questionWrites.push(key)
        return opened
      }
      if (key === 'control.answerInteraction') {
        browser.questionReceipts.push(args)
        if (browser.questionReceipts.length === 1)
          return {
            ok: false,
            error: { code: 'validation_error', message: '请重试。' },
          }
        return {
          interactionId: card.id,
          sessionId: owner,
          control: { pending: null },
        }
      }
      if (key === 'videoProject.motionSettings') return { enabled: false }
      if (key.startsWith('videoProject.')) return null
      return invoke(key, ...args)
    }
    const entry = '/src/components/editing/editingStore.ts'
    const store = (await import(entry)).useEditingWorkspace()
    await store.openProject({ sessionId: owner })
    store.selectSubtitle('cue-1')
  })
  const timeline = page.getByTestId('editor-timeline-region')
  await expect(timeline).toBeVisible()
  const card = page.locator('[data-takeover="question"]')
  const side = page.locator('#editor-side-panel')
  if (!(await side.isVisible()))
    await page.getByTestId('editor-agent-toggle').click()
  const expand = page.getByRole('button', { name: '展开', exact: true })
  const composer = page.getByTestId('editor-agent-composer').locator('.composer-root')
  await expect(expand).toBeHidden()
  await expect(composer).toBeHidden()
  await expect(card).toBeVisible()
  const choices = card.getByRole('radio')
  await choices.nth(0).click()
  for (const chord of [
    'Backspace',
    'Delete',
    'Meta+z',
    'Meta+Shift+z',
    'Control+z',
    'Control+Shift+z',
  ])
    await page.keyboard.press(chord)
  expect(await page.evaluate(() => (window as any).questionWrites)).toEqual([])
  await page.keyboard.press('ArrowDown')
  await expect(choices.nth(1)).toBeChecked()
  await expect(choices.nth(0)).not.toBeChecked()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  await expect(composer).toBeHidden()
  await page.getByRole('button', { name: '展开', exact: true }).click()
  await expect(choices.nth(1)).toBeChecked()
  const submit = card.getByRole('button', { name: '提交', exact: true })
  for (const theme of ['dark', 'light']) {
    for (const width of [1512, 1200, 900, 560]) {
      await page.setViewportSize({ width, height: width === 560 ? 480 : 800 })
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      )
      if (!(await side.isVisible()))
        await page.getByTestId('editor-agent-toggle').click()
      await expect(card).toBeVisible()
      if (!(await choices.last().isChecked())) await choices.last().click()
      const text = card.getByRole('textbox')
      await text.fill('保留这个停顿')
      await text.dispatchEvent('compositionstart')
      await text.press('Enter')
      await text.dispatchEvent('compositionend')
      expect(
        await page.evaluate(() => (window as any).questionReceipts.length),
      ).toBe(0)
      const rect = await submit.boundingBox()
      expect(rect!.y + rect!.height).toBeLessThanOrEqual(
        width === 560 ? 480 : 800,
      )
      if (width === 560)
        await page.screenshot({
          path: testInfo.outputPath('question-' + theme + '-560.png'),
        })
    }
    await page.getByTestId('editor-theme-toggle').click({ force: true })
  }
  await choices.last().click()
  if (!(await choices.last().isChecked())) await choices.last().click()
  await submit.click()
  await expect(card.getByRole('alert')).toContainText('已保留')
  await expect(choices.last()).toBeChecked()
  await submit.click()
  const calls = await page.evaluate(() => (window as any).questionReceipts)
  expect(calls).toHaveLength(2)
  expect(calls[0]).toEqual([
    'ask_caption_review',
    { caption: { selected_option_ids: ['action-3'], custom: '保留这个停顿' } },
    { sessionId: 'caption-review' },
  ])
  expect(calls[1]).toEqual(calls[0])
  await expect(composer).toBeVisible()
  await page.setViewportSize({ width: 1512, height: 800 })
  await expect(timeline).not.toHaveAttribute('inert', '')
  await timeline.focus()
  await expect(timeline).toBeFocused()
  await page.keyboard.press('Delete')
  await expect
    .poll(() => page.evaluate(() => (window as any).questionWrites))
    .toContain('videoProject.mutate')
  await page.keyboard.press('Meta+z')
  await expect
    .poll(() => page.evaluate(() => (window as any).questionWrites))
    .toContain('videoProject.undo')
  await page.keyboard.press('Meta+Shift+z')
  await expect
    .poll(() => page.evaluate(() => (window as any).questionWrites))
    .toContain('videoProject.redo')
})
