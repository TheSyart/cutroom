import { writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { installVisualCoreBridge } from './visualBridge'

function tone() {
  const frames = 48000,
    hz = 16000
  const data = Buffer.alloc(44 + frames * 2)
  data.write('RIFF')
  data.writeUInt32LE(36 + frames * 2, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(hz, 24)
  data.writeUInt32LE(hz * 2, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(frames * 2, 40)
  for (let i = 0; i < frames; i++)
    data.writeInt16LE(
      Math.round(Math.sin((2 * Math.PI * 440 * i) / hz) * 10500),
      44 + i * 2,
    )
  return data
}

for (const theme of ['dark', 'light'] as const) {
  test(
    'structured narrative decision, timed source audition and ' +
      theme +
      ' layout',
    async ({ page }, testInfo) => {
      page.setDefaultTimeout(8000)
      await installVisualCoreBridge(page)
      await page.route('**/narrative-original.wav', (route) =>
        route.fulfill({
          contentType: 'audio/wav',
          body: tone(),
          headers: { 'Accept-Ranges': 'bytes' },
        }),
      )
      await page.setViewportSize({ width: 1280, height: 850 })
      await page.goto('/editor?visualTheme=' + theme)
      await expect(page.getByRole('region', { name: '项目首页' })).toBeVisible()
      await page.evaluate(async () => {
        const w = window as any
        w.audit = {
          operations: [],
          sessions: [],
          answers: [],
          media: [],
          rms: 0,
        }
        const NativeAudio = window.Audio
        w.Audio = class extends NativeAudio {
          constructor() {
            super()
            this.addEventListener(
              'playing',
              () => {
                w.audit.media.push(['playing', this.currentTime])
                const ac = new AudioContext()
                void ac.resume()
                const source = ac.createMediaElementSource(this),
                  analyser = ac.createAnalyser()
                source.connect(analyser)
                analyser.connect(ac.destination)
                const sample = () => {
                  if (this.paused || !this.getAttribute('src')) {
                    void ac.close()
                    return
                  }
                  const values = new Uint8Array(256)
                  analyser.getByteTimeDomainData(values)
                  const rms = Math.sqrt(
                    values.reduce((s, x) => s + ((x - 128) / 128) ** 2, 0) /
                      values.length,
                  )
                  w.audit.rms = Math.max(w.audit.rms, rms)
                  requestAnimationFrame(sample)
                }
                requestAnimationFrame(sample)
              },
              { once: true },
            )
          }
          override pause() {
            w.audit.media.push(['pause', this.currentTime])
            super.pause()
          }
          override load() {
            if (!this.getAttribute('src'))
              w.audit.media.push(['released', this.currentTime])
            super.load()
          }
        }
        const owner = 'narrative-editor'
        const row = (
          assetId: string,
          sourceStart: number,
          sourceEnd: number,
          timelineStart: number,
          text: string | null,
        ) => ({
          assetId,
          assetName: '真实源.wav',
          sourceStart,
          sourceEnd,
          timelineStart,
          timelineEnd: timelineStart + sourceEnd - sourceStart,
          text,
          audition:
            '#ve-source/' + assetId + '/' + sourceStart + '/' + sourceEnd,
        })
        const a = row('voice', 0.15, 0.65, 0, '开场原声'),
          b = row('voice', 0.8, 1.3, 0.5, '接入原声'),
          c = row('voice', 1.6, 2.1, 1, '片尾原声')
        const unknown = row('voice', 2.2, 2.5, 1.5, null)
        const cap = (start: number, text: string, placeholder = false) => ({
          timelineStart: start,
          timelineEnd: start + 0.5,
          text,
          placeholder,
        })
        const review = {
          proposalId: 'd'.repeat(64),
          reasons: ['开场倒叙或段落调序'],
          source: [a, b, c, unknown],
          candidate: [
            { ...b, timelineStart: 0, timelineEnd: 0.5 },
            { ...a, timelineStart: 0.5, timelineEnd: 1 },
            c,
          ],
          removed: [unknown],
          protectedSections: [{ ...a, label: '实录开头' }],
          sourceCaptions: [cap(0, '实录开场'), cap(0.5, '原稿第二句')],
          candidateCaptions: [
            cap(0, '新的示例开场'),
            cap(0.5, '实际保留原开场'),
            cap(1, '待转写', true),
          ],
          repair: [],
          captionWarnings: ['请听剪口处原声，核对跨句字幕。'],
          treatmentMarkdown: '# 精剪方案\n\n保留说话人的结语。',
        }
        const question = {
          id: 'narrative-structure',
          header: '结构剪辑',
          question: '是否采用？\n\n# 不要显示重复的 Markdown 正文',
          narrativeReview: review,
          options: [
            { id: 'approve', label: '采用这个剪法' },
            { id: 'revise', label: '退回修改' },
          ],
        }
        w.narrativeQuestion = question
        const card = {
          id: 'ask_narrative',
          kind: 'ask',
          status: 'waiting',
          meta: { interaction_type: 'question' },
          questions: [question],
        }
        const project = {
          schemaVersion: 2,
          projectId: 'narrative',
          name: '叙事对读',
          revision: 3,
          createdAt: '',
          updatedAt: '',
          assets: [],
          clips: [],
          subtitles: [],
          tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
          canvas: { fit: 'contain', background: '#000000' },
        }
        const bridge = w.emperor,
          invoke = bridge.invokeCore.bind(bridge)
        bridge.invokeCore = async (key: string, ...args: any[]) => {
          if (key === 'videoProject.open')
            return {
              sessionId: owner,
              projectPath: '/temporary/narrative',
              project,
              canUndo: false,
              canRedo: false,
            }
          if (key === 'control.get' && args[0] === owner)
            return { pending: card }
          if (key === 'videoProject.previewMedia') {
            w.audit.operations.push([key, args[0]])
            return { path: 'assets/voice.wav', proxy: false }
          }
          if (key === 'files.mediaUrl') {
            w.audit.operations.push([key, args[0]])
            return { url: location.origin + '/narrative-original.wav' }
          }
          if (key === 'control.answerInteraction') {
            w.audit.answers.push(args)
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
        const module = '/src/components/editing/editingStore.ts'
        await (
          await import(module)
        )
          .useEditingWorkspace()
          .openProject({ sessionId: owner })
      })
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      const side = page.locator('#editor-side-panel')
      if (!(await side.isVisible()))
        await page.getByTestId('editor-agent-toggle').click()
      const card = page.getByTestId('narrative-review-card').first()
      await expect(card).toBeVisible()
      await expect(
        card.getByRole('heading', { name: '确认剪辑后的叙事顺序' }),
      ).toBeVisible()
      await expect(
        card.getByText('新的示例开场', { exact: true }).first(),
      ).toBeVisible()
      await expect(
        card.getByText('不要显示重复的 Markdown 正文', { exact: false }),
      ).toHaveCount(0)
      await card.getByRole('button', { name: '试听 新的第一句' }).click()
      await expect
        .poll(() =>
          page.evaluate(() =>
            (window as any).audit.media.some((e: any) => e[0] === 'released'),
          ),
        )
        .toBeTruthy()
      const audio = await page.evaluate(() => (window as any).audit)
      expect(audio.operations[0][1]).toMatchObject({
        sessionId: 'narrative-editor',
        assetId: 'voice',
        kind: 'source',
      })
      expect(audio.operations[1][1]).toMatchObject({
        source: 'project',
        sessionId: 'narrative-editor',
        path: 'assets/voice.wav',
      })
      expect(
        audio.media.find((e: any) => e[0] === 'playing')[1],
      ).toBeGreaterThanOrEqual(0.78)
      expect(audio.media.find((e: any) => e[0] === 'pause')[1]).toBeLessThan(
        1.45,
      )
      expect(audio.rms).toBeGreaterThan(0.04)
      await card.getByRole('button', { name: '展开完整字幕与原声' }).click()
      await expect(card.getByText('待转写', { exact: true })).toBeVisible()
      await expect(card.getByText(/占位字幕/)).toBeVisible()
      await card.getByRole('button', { name: '原稿', exact: true }).click()
      await expect(card.getByText('原稿第二句', { exact: true })).toBeVisible()
      await card.getByRole('button', { name: '原声转写', exact: true }).click()
      await expect(card.getByText('开场原声', { exact: true })).toBeVisible()
      await card
        .getByRole('button', { name: '删去的原声', exact: true })
        .click()
      await expect(
        card.getByText('该区间没有可靠文字。', { exact: true }),
      ).toBeVisible()
      await card.getByRole('button', { name: '收起完整字幕与原声' }).click()
      await card.getByRole('button', { name: '本次同时确认的精剪方案' }).click()
      await expect(card.getByText('保留说话人的结语。')).toBeVisible()
      await card.getByRole('button', { name: '本次同时确认的精剪方案' }).click()
      await card.locator('.review-content').evaluate((el) => {
        el.scrollTop = 0
      })
      await card.screenshot({
        path: testInfo.outputPath('structure-' + theme + '.png'),
      })
      if (theme === 'light') {
        await card
          .getByRole('button', { name: '退回修改', exact: true })
          .click()
        await card.getByRole('textbox').fill('保留原开场。')
        await card.getByRole('button', { name: '提交修改意见' }).click()
      } else
        await card
          .getByRole('button', { name: '采用这个剪法', exact: true })
          .click()
      const answers = await page.evaluate(() => (window as any).audit.answers)
      expect(answers).toEqual([
        [
          'ask_narrative',
          {
            'narrative-structure':
              theme === 'light'
                ? { selected_option_ids: ['revise'], custom: '保留原开场。' }
                : { selected_option_ids: ['approve'] },
          },
          { sessionId: 'narrative-editor' },
        ],
      ])
      writeFileSync(
        testInfo.outputPath('audition-' + theme + '.json'),
        JSON.stringify(
          {
            theme,
            sourceStart: 0.8,
            sourceEnd: 1.3,
            operations: audio.operations,
            events: audio.media,
            rms: audio.rms,
            answers,
          },
          null,
          2,
        ),
      )
    },
  )
}
