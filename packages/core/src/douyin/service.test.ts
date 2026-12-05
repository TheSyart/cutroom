import { randomUUID } from 'node:crypto'
import { describe, it, expect, vi } from 'vitest'
import { DouyinCliService } from './service'
import { type CliRuntime, requiredHelp, localRuntime } from './cli'
import type { DouyinCliInstaller } from './install'
import { createDouyinTools } from './tools'
import { pageInput, textInput } from './response'
import type { ToolRunContext } from '../harness/tools/definition'

const start = 1_800_000_000_000
const ok = (data: unknown) => JSON.stringify({ ok: true, data })
const bad = (code: string, message = 'hidden-value') =>
  JSON.stringify({ ok: false, error: { code, message } })
const loginId = randomUUID()
const png = 'data:image/png;base64,private-fixture'
const pending = {
  status: 'pending',
  expires_at: new Date(start + 60_000).toISOString(),
  retry_after_seconds: 3,
  qr_image_path: '/mock/qr.png',
  verification_url: 'hidden-value',
}
const account = (logged_in: boolean) =>
  ok({
    logged_in,
    credential_status: logged_in ? 'valid' : 'missing',
    token: 'hidden-value',
    open_id: 'hidden-value',
  })

function fixture(responses: Record<string, string[]> = {}) {
  let now = start
  let identity = 'v1'
  const calls: string[] = []
  const io: CliRuntime = {
    now: () => now,
    locate: async () => ({ path: '/fixture/douyin-open-cli', identity }),
    readQr: vi.fn(async () => png),
    run: vi.fn(async (path, args) => {
      expect(path).toBe('/fixture/douyin-open-cli')
      const cmd = args.join(' ')
      calls.push(cmd)
      if (cmd === '--version') return 'douyin-open-cli version 1.0.12'
      if (args.at(-1) === '--help') {
        const help = requiredHelp.find(
          ([group, name]) => group === args[0] && name === args[1],
        )!
        return (
          'douyin-open-cli ' +
          help.slice(0, 2).join(' ') +
          ' [flags]\n' +
          help.slice(2).join(' ')
        )
      }
      const value = responses[cmd]?.shift()
      if (value === undefined) throw Error('unexpected fixture command: ' + cmd)
      return value
    }),
  }
  return {
    io,
    service: new DouyinCliService({ runtime: io }),
    calls,
    tick: (n: number) => {
      now += n
    },
    change: () => {
      identity = 'v2'
    },
  }
}

function installFixture(
  options: {
    present?: boolean
    version?: string
    latest?: string
    fail?: boolean
  } = {},
) {
  let present = options.present ?? true
  let version = options.version ?? '1.0.12'
  const calls: string[] = []
  const installer = {
    checkLatest: vi.fn(async () => ({
      latestVersion: options.latest ?? '1.2.3',
      checkError: null,
    })),
    install: vi.fn(
      async (
        expected: string,
        onProgress: (progress: { stage: string; percent: number }) => void,
      ) => {
        onProgress({ stage: 'downloading', percent: 35 })
        onProgress({ stage: 'installing', percent: 100 })
        if (options.fail)
          throw new Error('官方发行包 SHA-256 校验失败，已终止安装。')
        present = true
        version = expected
        return {
          binaryPath: '/managed/bin/douyin-open-cli',
          version: expected,
          managed: true,
        }
      },
    ),
  } as unknown as DouyinCliInstaller
  const io: CliRuntime = {
    now: () => start,
    locate: async () =>
      present
        ? {
            path: '/managed/bin/douyin-open-cli',
            identity: version,
          }
        : null,
    readQr: async () => png,
    run: async (_path, args) => {
      const cmd = args.join(' ')
      calls.push(cmd)
      if (cmd === '--version') return 'douyin-open-cli version ' + version
      if (args.at(-1) === '--help') {
        const help = requiredHelp.find(
          ([group, name]) => group === args[0] && name === args[1],
        )!
        return (
          'douyin-open-cli ' +
          help.slice(0, 2).join(' ') +
          ' [flags]\n' +
          help.slice(2).join(' ')
        )
      }
      if (cmd === 'auth status') return account(true)
      throw Error('unexpected fixture command: ' + cmd)
    },
  }
  return {
    calls,
    installer,
    service: new DouyinCliService({ runtime: io, installer }),
  }
}

describe('Douyin official CLI adapter with simulated platform responses', () => {
  it('detects a missing or incompatible installation and reads only account state', async () => {
    const { io, service, calls } = fixture({
      'auth status': [account(false), account(true)],
    })
    const first = await service.status()
    expect(first).toMatchObject({
      state: 'signedOut',
      path: '/fixture/douyin-open-cli',
      version: '1.0.12',
      installed: true,
      currentVersion: '1.0.12',
      latestVersion: null,
      updateAvailable: false,
      checkError: null,
      managed: false,
    })
    expect(await service.status()).toMatchObject({ state: 'connected' })
    expect(calls.filter((n) => n.endsWith('--help'))).toHaveLength(6)
    expect(
      await new DouyinCliService({
        runtime: { ...io, locate: async () => null },
      }).status(),
    ).toMatchObject({ state: 'missing' })
    expect(
      await new DouyinCliService({
        runtime: { ...io, run: async () => 'unknown' },
      }).status(),
    ).toMatchObject({ state: 'incompatible' })
  })
  it('keeps one QR within its originating settings flow and serializes polls and success readback', async () => {
    const { service, calls, tick, io } = fixture({
      'auth login --begin': [ok(pending)],
      'auth login --complete': [
        ok({ ...pending, retry_after_seconds: 4 }),
        ok({ status: 'success' }),
      ],
      'auth status': [account(true)],
    })
    const first = await service.beginLogin({ loginId })
    expect(first).toEqual({
      state: 'pending',
      loginId,
      expiresAt: start + 60_000,
      nextPollAt: start + 3000,
      qrImage: png,
    })
    expect(await service.beginLogin({ loginId })).toEqual(first)
    await expect(
      service.beginLogin({ loginId: randomUUID() }),
    ).rejects.toMatchObject({ code: 'busy' })
    await expect(
      service.completeLogin({ loginId: randomUUID() }),
    ).rejects.toMatchObject({ code: 'stale' })
    expect(await service.completeLogin({ loginId })).toEqual(first)
    tick(3100)
    const p = await Promise.all([
      service.completeLogin({ loginId }),
      service.completeLogin({ loginId }),
    ])
    expect(p[0]).toEqual(p[1])
    expect(calls.filter((x) => x.endsWith('--complete'))).toHaveLength(1)
    tick(4100)
    expect(await service.completeLogin({ loginId })).toEqual({
      state: 'connected',
    })
    await expect(service.completeLogin({ loginId })).rejects.toMatchObject({
      code: 'stale',
    })
    expect(io.readQr).toHaveBeenCalledTimes(1)
  })
  it('honors cancel locally, refreshes the next QR, and expires a pending request before running a command', async () => {
    const { service, calls, tick } = fixture({
      'auth login --begin': [ok(pending)],
      'auth login --begin --force': [ok(pending)],
    })
    await service.beginLogin({ loginId })
    await expect(
      service.cancelLogin({ loginId: randomUUID() }),
    ).rejects.toMatchObject({ code: 'stale' })
    expect(await service.cancelLogin({ loginId })).toEqual({
      state: 'cancelled',
    })
    await expect(service.completeLogin({ loginId })).rejects.toMatchObject({
      code: 'stale',
    })
    const newId = randomUUID()
    await service.beginLogin({ loginId: newId })
    tick(60_000)
    expect(await service.completeLogin({ loginId: newId })).toEqual({
      state: 'expired',
    })
    expect(calls).not.toContain('auth logout')
    expect(calls).not.toContain('auth login --complete')
  })
  it('keeps a retryable pending flow, terminates on explicit denial and withholds unverified success', async () => {
    const { service, tick } = fixture({
      'auth login --begin': [ok(pending), ok({ status: 'success' })],
      'auth login --complete': [bad('NETWORK_ERROR'), bad('AUTH_DENIED')],
      'auth status': [account(false)],
    })
    await service.beginLogin({ loginId })
    tick(3000)
    await expect(service.completeLogin({ loginId })).rejects.toMatchObject({
      code: 'network',
    })
    tick(5000)
    expect(await service.completeLogin({ loginId })).toEqual({
      state: 'denied',
    })
    await expect(service.beginLogin({ loginId })).rejects.toMatchObject({
      code: 'malformed',
    })
  })
  it('requires explicit logout and verifies the new account state', async () => {
    const { service, calls } = fixture({
      'auth logout': [ok({}), ok({})],
      'auth status': [account(true), account(false)],
    })
    expect(() => service.logout({ confirmed: false } as never)).toThrow()
    expect(calls).toHaveLength(0)
    await expect(service.logout({ confirmed: true })).rejects.toMatchObject({
      code: 'failed',
    })
    expect(await service.logout({ confirmed: true })).toMatchObject({
      state: 'signedOut',
    })
    expect(calls.slice(-5)).toEqual([
      'auth logout',
      'auth status',
      'auth logout',
      'auth status',
      '--version',
    ])
  })
  it('rechecks help on binary replacement and will not complete the old QR or silently switch on a query', async () => {
    const { service, change, tick, calls } = fixture({
      'auth login --begin': [ok(pending)],
      'auth status': [account(false)],
    })
    await service.beginLogin({ loginId })
    change()
    tick(3000)
    await expect(service.completeLogin({ loginId })).rejects.toMatchObject({
      code: 'changed',
    })
    await expect(service.videos()).rejects.toMatchObject({ code: 'changed' })
    await service.status()
    expect(calls.filter((n) => n === '--version')).toHaveLength(3)
    expect(calls).not.toContain('auth login --complete')
  })
  it('preserves raw 64-bit IDs and cursors, reads the exact second item and separates published / favorites', async () => {
    const id = '7531122334455667788',
      cursor = '9100123456789123456'
    const { service } = fixture({
      'video list --count 5 --min-time 1': [
        '{"ok":true,"data":{"data":{"ItemList":[{"ItemId":"88","Desc":"A"},{"ItemId":7531122334455667788,"Title":"B"}],"Cursor":9100123456789123456,"HasMore":1}}}',
      ],
      ['video list --count 5 --min-time 1 --max-time ' + cursor]: [
        ok({ ItemList: [], HasMore: 0, Cursor: 0 }),
      ],
      ['video text --video-id ' + id]: [
        ok({ data: { item_id: id, high_quality_text: 'fixture text' } }),
        ok({ high_quality_text: '' }),
        ok({ item_id: '9999', high_quality_text: 'other' }),
      ],
      'user favorites --count 5': [ok({ Items: [] })],
    })
    const page = await service.videos({ minTime: '1' })
    expect(page).toEqual({
      source: 'published',
      items: [
        { videoId: '88', title: 'A' },
        { videoId: id, title: 'B' },
      ],
      nextCursor: cursor,
    })
    expect(
      await service.videoText({ videoId: page.items[1]!.videoId }),
    ).toEqual({ videoId: id, text: 'fixture text' })
    expect(await service.videoText({ videoId: id })).toEqual({
      videoId: id,
      text: null,
    })
    await expect(service.videoText({ videoId: id })).rejects.toMatchObject({
      code: 'malformed',
    })
    expect(
      await service.videos({ minTime: '1', maxTime: page.nextCursor! }),
    ).toEqual({ source: 'published', items: [], nextCursor: null })
    expect(await service.favorites()).toEqual({
      source: 'favorites',
      items: [],
      nextCursor: null,
    })
  })
  it('does not accept invalid arguments, malformed page data, looping cursors, or expose sensitive error detail', async () => {
    const { service } = fixture({
      'user favorites --count 5': [ok({}), bad('SCOPE_INSUFFICIENT')],
      'video list --count 5 --max-time 42': [ok({ Items: [], Cursor: '42' })],
    })
    for (const v of ['099', '9223372036854775808', '--debug-unsafe', 100])
      expect(textInput.safeParse({ videoId: v }).success).toBe(false)
    for (const v of [
      { count: 31 },
      { count: 0 },
      { minTime: '2', maxTime: '1' },
      { maxTime: '1e6' },
      { minTime: '1', maxTime: '1e6' },
      { unknown: '--debug-unsafe' },
    ])
      expect(pageInput.safeParse(v).success).toBe(false)
    await expect(service.favorites()).rejects.toMatchObject({
      code: 'malformed',
    })
    await expect(service.favorites()).rejects.toMatchObject({
      code: 'denied',
      message: expect.not.stringContaining('hidden-value'),
    })
    await expect(service.videos({ maxTime: '42' })).rejects.toMatchObject({
      code: 'malformed',
    })
  })
  it('provides only the three query tools, passes exact IDs and sanitizes authorization errors', async () => {
    const { service, calls } = fixture({
      'video text --video-id 7531122334455667788': [bad('AUTH_REQUIRED')],
    })
    const tools = createDouyinTools(service)
    expect(tools.map((t) => t.name)).toEqual([
      'douyin_video_list',
      'douyin_video_text',
      'douyin_favorites',
    ])
    const tool = tools[1]!
    await expect(
      tool.execute(
        tool.parse({ videoId: '7531122334455667788' }) as never,
        { signal: new AbortController().signal } as ToolRunContext,
      ),
    ).rejects.toMatchObject({ code: 'douyin_unauthorized' })
    expect(calls.at(-1)).toBe('video text --video-id 7531122334455667788')
  })
  it('does not read non-PNG credentials from a purported QR path', async () => {
    await expect(localRuntime().readQr('/etc/passwd')).rejects.toMatchObject({
      code: 'qr',
    })
  })
  it('installs a missing CLI, refreshes the cache and reads back auth state', async () => {
    const { service, installer, calls } = installFixture({
      present: false,
      latest: '1.2.3',
    })
    await expect(service.status()).resolves.toMatchObject({
      state: 'missing',
      installed: false,
      latestVersion: '1.2.3',
      updateAvailable: false,
    })
    const result = await service.installOrUpdate()
    expect(result.install).toMatchObject({
      status: 'done',
      percent: 100,
      version: '1.2.3',
    })
    expect(result.status).toMatchObject({
      state: 'connected',
      installed: true,
      currentVersion: '1.2.3',
      version: '1.2.3',
    })
    expect(installer.install).toHaveBeenCalledWith(
      '1.2.3',
      expect.any(Function),
    )
    expect(calls).toContain('auth status')
  })
  it('updates an old CLI and reports the version readback', async () => {
    const { service, installer } = installFixture({
      version: '1.0.12',
      latest: '1.2.3',
    })
    await expect(service.status()).resolves.toMatchObject({
      state: 'connected',
      currentVersion: '1.0.12',
      latestVersion: '1.2.3',
      updateAvailable: true,
    })
    const result = await service.installOrUpdate()
    expect(result.install.status).toBe('done')
    expect(result.status?.currentVersion).toBe('1.2.3')
    expect(installer.install).toHaveBeenCalledTimes(1)
  })
  it('does not reinstall an already current CLI', async () => {
    const { service, installer } = installFixture({
      version: '1.2.3',
      latest: '1.2.3',
    })
    const result = await service.installOrUpdate()
    expect(result.install).toMatchObject({
      status: 'done',
      message: expect.stringContaining('已是最新版本'),
    })
    expect(installer.install).not.toHaveBeenCalled()
  })
  it('keeps the working old CLI after a failed checksum install', async () => {
    const { service, installer } = installFixture({
      version: '1.0.12',
      latest: '1.2.3',
      fail: true,
    })
    const result = await service.installOrUpdate()
    expect(result.install.status).toBe('failed')
    expect(result.install.message).toContain('SHA-256')
    expect(result.status).toBeUndefined()
    expect(installer.install).toHaveBeenCalledTimes(1)
    await expect(service.status()).resolves.toMatchObject({
      state: 'connected',
      currentVersion: '1.0.12',
    })
  })
})
