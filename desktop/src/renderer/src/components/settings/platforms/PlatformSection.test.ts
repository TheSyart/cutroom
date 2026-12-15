// @vitest-environment jsdom
import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PlatformSection from './PlatformSection.vue'

const { core } = vi.hoisted(() => ({ core: vi.fn() }))
vi.mock('../../../api/http', () => ({ core }))
const qr = 'data:image/png;base64,iVBORw0KGgo='
const binary = {
  installed: true,
  currentVersion: '1.0.12',
  latestVersion: '1.0.12',
  updateAvailable: false,
  checkError: null as string | null,
  path: '/qa/bin/douyin-open-cli',
  managed: true,
}
const platform = (patch: Record<string, unknown> = {}) => ({
  id: 'douyin',
  name: '抖音',
  state: 'signedOut',
  capabilities: { read: true, publish: false },
  installable: true,
  login: true,
  ...binary,
  ...patch,
})
const idle = { status: 'idle', percent: 0, message: '' }
const windows = new Map<HTMLElement, App>()
function pending(loginId: string) {
  return {
    state: 'pending',
    loginId,
    qrImage: qr,
    expiresAt: Date.now() + 30000,
    nextPollAt: Date.now() + 2000,
  }
}
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
async function flush() {
  for (let i = 0; i < 5; i++) await nextTick()
}
async function mount() {
  const element = document.createElement('section')
  document.body.append(element)
  const app = createApp(() => h(PlatformSection))
  windows.set(element, app)
  app.mount(element)
  await flush()
  const details = element.querySelectorAll<HTMLButtonElement>(
    '.head-text[aria-expanded="false"]',
  )
  expect(details.length).toBeGreaterThan(0)
  for (const header of details) header.click()
  await flush()
  return element
}
function close(element: HTMLElement) {
  windows.get(element)?.unmount()
  windows.delete(element)
  element.remove()
}
async function click(el: HTMLElement, label: string, index = 0) {
  const button = [...el.querySelectorAll('button')].filter(
    (entry) => entry.textContent?.trim() === label,
  )[index]
  expect(button, label).toBeDefined()
  button!.click()
  await flush()
}
const calls = (key: string) =>
  core.mock.calls.filter((args) => args[0] === 'platform.' + key)
beforeEach(() => {
  vi.useFakeTimers()
  core.mockReset()
})
afterEach(() => {
  for (const el of windows.keys()) close(el)
  vi.useRealTimers()
})

describe('开放平台授权', () => {
  it('installs a missing CLI with live progress and reads the new status back', async () => {
    const completion = deferred<{
      install: Record<string, unknown>
      status: ReturnType<typeof platform>
    }>()
    let installed = false
    let started = false
    core.mockImplementation(async (op) => {
      if (op === 'platform.list')
        return [
          installed
            ? platform()
            : platform({
                state: 'missing',
                installed: false,
                currentVersion: null,
                path: null,
                managed: false,
              }),
        ]
      if (op === 'platform.installStatus')
        return started
          ? {
              status: 'downloading',
              percent: 42,
              message: '正在下载官方发行包…',
            }
          : idle
      if (op === 'platform.installOrUpdate') {
        started = true
        return completion.promise
      }
      return idle
    })
    const el = await mount()
    expect(el.textContent).toContain('未检测到官方 CLI')
    expect(el.textContent).toContain('一键安装')
    await click(el, '一键安装')
    await vi.advanceTimersByTimeAsync(500)
    expect(el.textContent).toContain('正在下载官方发行包')
    expect(el.textContent).toContain('42%')
    installed = true
    completion.resolve({
      install: { status: 'done', percent: 100, message: '已安装' },
      status: platform(),
    })
    await flush()
    expect(el.textContent).toContain('已安装 v1.0.12')
    expect(el.textContent).toContain('已是最新')
    expect(calls('installOrUpdate')[0]?.[1]).toEqual({ platform: 'douyin' })
  })

  it('offers an update and keeps the official capability boundary visible', async () => {
    core.mockImplementation(async (op) => {
      if (op === 'platform.list')
        return [
          platform({
            latestVersion: '1.0.13',
            updateAvailable: true,
          }),
        ]
      return idle
    })
    const el = await mount()
    expect(el.textContent).toContain('已安装 v1.0.12')
    expect(el.textContent).toContain('官方最新版本 v1.0.13')
    expect(el.textContent).toContain('一键更新至 v1.0.13')
    expect(el.textContent).toContain('只读查询')
    expect(el.textContent).toContain('不会伪造上传回执')
  })

  it('keeps the old binary and shows a retry after a failed checksum install', async () => {
    core.mockImplementation(async (op) => {
      if (op === 'platform.list')
        return [platform({ latestVersion: '1.0.13', updateAvailable: true })]
      if (op === 'platform.installStatus') return idle
      if (op === 'platform.installOrUpdate')
        return {
          install: {
            status: 'failed',
            percent: 0,
            message: '官方发行包 SHA-256 校验失败，已保留原 CLI。',
            error: 'douyin_install_failed',
          },
        }
      return idle
    })
    const el = await mount()
    await click(el, '一键更新至 v1.0.13')
    expect(el.textContent).toContain('更新未完成')
    expect(el.textContent).toContain('SHA-256 校验失败')
    expect(el.textContent).toContain('仍在使用 v1.0.12')
    expect(el.textContent).toContain('重试更新')
  })

  it('runs QR login through platform operations and refreshes the card', async () => {
    let connected = false
    let loginId = ''
    core.mockImplementation(async (op, arg) => {
      if (op === 'platform.list')
        return [platform({ state: connected ? 'connected' : 'signedOut' })]
      if (op === 'platform.installStatus') return idle
      if (op === 'platform.beginLogin') {
        loginId = arg.loginId
        return pending(loginId)
      }
      if (op === 'platform.completeLogin') {
        connected = true
        return { state: 'connected' }
      }
      if (op === 'douyin.videos') return { items: [], nextCursor: null }
      return idle
    })
    const el = await mount()
    await click(el, '扫码连接')
    expect(el.querySelector('img')?.getAttribute('src')).toBe(qr)
    await vi.advanceTimersByTimeAsync(2000)
    expect(calls('completeLogin')[0]?.[1]).toEqual({
      platform: 'douyin',
      loginId,
    })
    expect(el.textContent).toContain('已连接')
    expect(el.textContent).toContain('当前账号没有返回已发布作品')
    expect(el.textContent).toContain('只读查询可用')
  })

  it('confirms logout separately and writes the returned status back', async () => {
    core.mockImplementation(async (op) => {
      if (op === 'platform.list') return [platform({ state: 'connected' })]
      if (op === 'platform.installStatus') return idle
      if (op === 'douyin.videos') return { items: [], nextCursor: null }
      if (op === 'platform.logout') return platform({ state: 'signedOut' })
      return idle
    })
    const el = await mount()
    await click(el, '退出连接')
    await click(el, '保留连接')
    expect(calls('logout')).toHaveLength(0)
    await click(el, '退出连接')
    await click(el, '确认退出')
    expect(calls('logout')).toEqual([
      ['platform.logout', { platform: 'douyin', confirmed: true }],
    ])
    expect(el.textContent).toContain('未连接')
  })

  it('reuses the same card for a second platform without a local CLI', async () => {
    core.mockImplementation(async (op, arg) => {
      if (op === 'platform.list')
        return [
          platform(),
          {
            id: 'fixture',
            name: '示例平台',
            state: 'signedOut',
            installed: false,
            currentVersion: null,
            latestVersion: null,
            updateAvailable: false,
            checkError: null,
            capabilities: { read: true, publish: false },
            installable: false,
            login: true,
          },
        ]
      if (op === 'platform.installStatus') return idle
      if (op === 'platform.beginLogin') return pending(arg.loginId)
      return idle
    })
    const el = await mount()
    const cards = [...el.querySelectorAll<HTMLElement>('.ds-settings-card')]
    const fixture = cards.find((card) =>
      card.textContent?.includes('示例平台'),
    )!
    expect(fixture.textContent).not.toContain('官方 CLI')
    expect(fixture.textContent).toContain('账号授权')
    await click(fixture, '扫码连接')
    expect(calls('beginLogin')[0]?.[1]).toMatchObject({ platform: 'fixture' })
  })
})
