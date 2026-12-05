import { expect, it } from 'vitest'
import { DouyinPlatform } from './douyin'
import type { DouyinCliService, DouyinStatus } from '../douyin/service'

const status: DouyinStatus = {
  state: 'connected',
  installed: true,
  currentVersion: '1.0.12',
  latestVersion: '1.0.12',
  updateAvailable: false,
  checkError: null,
  path: '/managed/bin/douyin-open-cli',
  managed: true,
  version: '1.0.12',
}

it('maps Douyin read-only authorization and reports the publish boundary', async () => {
  const platform = new DouyinPlatform({
    status: async () => status,
  } as unknown as DouyinCliService)
  await expect(platform.status()).resolves.toMatchObject({
    id: 'douyin',
    state: 'connected',
    capabilities: { read: true, publish: false },
    managed: true,
  })
  await expect(
    platform.publish({ videoPath: '/tmp/film.mp4', title: '成片' }),
  ).resolves.toMatchObject({
    platform: 'douyin',
    published: false,
    unavailable: true,
    code: 'platform_publish_unavailable',
    message: expect.stringContaining('1.0.12'),
  })
})
