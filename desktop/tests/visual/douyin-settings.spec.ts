import { expect, test } from '@playwright/test'
import { installVisualCoreBridge } from './visualBridge'

declare global {
  interface Window {
    __platformPhase?: 'missing' | 'update' | 'checkError' | 'running'
  }
}

for (const theme of ['dark', 'light'] as const) {
  test(`开放平台在${theme === 'dark' ? '深色' : '浅色'}下展示本机扫码、状态回读和精确作品文本`, async ({
    page,
  }, testInfo) => {
    await installVisualCoreBridge(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`/editor?settings=acp&visualTheme=${theme}`)
    const dialog = page.getByRole('dialog', { name: '设置' })
    await expect(dialog).toBeVisible()
    await page.evaluate(() => {
      const original = window.__visualCoreResponse
      let loggedIn = false
      let flow = ''
      const fixture = document.createElement('canvas')
      fixture.width = fixture.height = 128
      const ctx = fixture.getContext('2d')!
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#222'
      ctx.font = '16px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('模拟二维码', 64, 64)
      const status = () => ({
        id: 'douyin',
        name: '抖音',
        state: loggedIn ? 'connected' : 'signedOut',
        installed: true,
        currentVersion: '1.0.12',
        latestVersion: '1.0.12',
        updateAvailable: false,
        checkError: null,
        capabilities: { read: true, publish: false },
        path: '/mock/bin/douyin-open-cli',
        managed: true,
        installable: true,
        login: true,
      })
      window.__visualCoreResponse = async (key, ...args) => {
        const input = args[0] as
          | {
              platform?: string
              loginId?: string
              videoId?: string
              maxTime?: string
            }
          | undefined
        switch (key) {
          case 'platform.list':
            return [status()]
          case 'platform.installStatus':
            return { status: 'idle', percent: 0, message: '' }
          case 'platform.beginLogin':
            flow = input!.loginId!
            return {
              state: 'pending',
              loginId: flow,
              qrImage: fixture.toDataURL('image/png'),
              nextPollAt: Date.now() + 60000,
              expiresAt: Date.now() + 90000,
            }
          case 'platform.completeLogin':
            if (input?.loginId !== flow) throw Error('wrong QR flow')
            loggedIn = true
            return { state: 'connected' }
          case 'platform.logout':
            loggedIn = false
            return { ...status(), state: 'signedOut' }
          case 'douyin.videos':
            return input?.maxTime
              ? { items: [], nextCursor: null }
              : {
                  items: [
                    { videoId: '7531122334455667781', title: '湖边的早班船' },
                    { videoId: '7531122334455667782', title: '把侧光留给水面' },
                  ],
                  nextCursor: '1745789012345',
                }
          case 'douyin.videoText':
            if (input?.videoId !== '7531122334455667782')
              throw Error('wrong video ID')
            return {
              videoId: input.videoId,
              text: '让侧光在水面上多停留两秒。',
            }
          case 'douyin.favorites':
            return { items: [], nextCursor: null }
          default:
            return original(key, ...args)
        }
      }
    })
    await dialog.getByRole('button', { name: '开放平台', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(dialog.getByText('已安装 v1.0.12')).toBeVisible()
    await dialog.getByRole('button', { name: '扫码连接' }).click()
    const qr = dialog.getByRole('img', { name: '抖音官方 CLI 本机登录二维码' })
    await expect(qr).toBeVisible()
    await expect(qr).toHaveAttribute('src', /^data:image\/png;base64,/)
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-scan.png`),
    })
    await dialog.getByRole('button', { name: '我已确认' }).click()
    await dialog
      .getByRole('listitem')
      .filter({ hasText: '把侧光留给水面' })
      .getByRole('button', { name: '查看文本' })
      .click()
    await expect(dialog.getByText('让侧光在水面上多停留两秒。')).toBeVisible()
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-works.png`),
    })
    await dialog.getByRole('button', { name: '下一页' }).click()
    await expect(dialog.getByText('第 2 页')).toBeVisible()
    await dialog.getByRole('button', { name: '上一页' }).click()
    await dialog.getByRole('button', { name: '收藏', exact: true }).click()
    await expect(
      dialog.getByText('当前账号没有返回可读取的收藏。'),
    ).toBeVisible()
    await dialog.getByRole('button', { name: '退出连接' }).click()
    await expect(dialog.getByRole('button', { name: '确认退出' })).toBeVisible()
    await dialog.getByRole('button', { name: '保留连接' }).click()
    await expect(dialog.getByText('本机已保存抖音授权')).toBeVisible()
  })
}

for (const theme of ['dark', 'light'] as const) {
  test(`开放平台安装状态在${theme === 'dark' ? '深色' : '浅色'}下可检测、更新、显示进度并失败重试`, async ({
    page,
  }, testInfo) => {
    await installVisualCoreBridge(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`/editor?settings=acp&visualTheme=${theme}`)
    const dialog = page.getByRole('dialog', { name: '设置' })
    await expect(dialog).toBeVisible()
    await page.evaluate(() => {
      const original = window.__visualCoreResponse
      window.__platformPhase = 'missing'
      const status = () => {
        const phase = window.__platformPhase ?? 'missing'
        return {
          id: 'douyin',
          name: '抖音',
          state: phase === 'missing' ? 'missing' : 'signedOut',
          installed: phase !== 'missing',
          currentVersion: phase === 'missing' ? null : '1.0.12',
          latestVersion: '1.0.13',
          updateAvailable: phase === 'update',
          checkError:
            phase === 'checkError' ? '无法检查更新，请检查网络后重试。' : null,
          capabilities: { read: true, publish: false },
          installable: true,
          login: true,
          ...(phase === 'missing'
            ? {}
            : { path: '/mock/bin/douyin-open-cli', managed: true }),
        }
      }
      window.__visualCoreResponse = async (key, ...args) => {
        const phase = window.__platformPhase ?? 'missing'
        if (key === 'platform.list') return [status()]
        if (key === 'platform.installStatus')
          return phase === 'running'
            ? { status: 'verifying', percent: 68, message: '正在校验 SHA-256…' }
            : { status: 'idle', percent: 0, message: '' }
        if (key === 'platform.installOrUpdate') {
          window.__platformPhase = 'running'
          return new Promise((resolve) => {
            setTimeout(() => {
              window.__platformPhase = 'update'
              resolve({
                install: {
                  status: 'failed',
                  percent: 0,
                  message: '官方发行包 SHA-256 校验失败，已保留原 CLI。',
                  error: 'douyin_install_failed',
                },
              })
            }, 4000)
          })
        }
        return original(key, ...args)
      }
    })
    await dialog.getByRole('button', { name: '开放平台', exact: true }).click()
    await expect(dialog.getByText('未检测到官方 CLI')).toBeVisible()
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-missing.png`),
    })
    await page.evaluate(() => {
      window.__platformPhase = 'update'
    })
    await dialog.getByRole('button', { name: '重新检测' }).click()
    await expect(dialog.getByText('一键更新至 v1.0.13')).toBeVisible()
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-update.png`),
    })
    await dialog.getByRole('button', { name: '一键更新至 v1.0.13' }).click()
    await expect(dialog.getByText('正在校验 SHA-256…')).toBeVisible()
    await expect(dialog.getByText('68%')).toBeVisible()
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-updating.png`),
    })
    await expect(dialog.getByText('更新未完成')).toBeVisible({ timeout: 8000 })
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-failed.png`),
    })
    await page.evaluate(() => {
      window.__platformPhase = 'checkError'
    })
    await dialog.getByRole('button', { name: '重新检测' }).click()
    await expect(dialog.getByText('现有 CLI 与授权仍可使用')).toBeVisible()
    await dialog.screenshot({
      path: testInfo.outputPath(`platform-${theme}-check-error.png`),
    })
  })
}
