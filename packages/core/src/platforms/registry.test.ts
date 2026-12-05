import { expect, it, vi } from 'vitest'
import { PlatformRegistry } from './registry'
import type { PlatformIntegration, PlatformStatus } from './types'

const status = (id: string): PlatformStatus => ({
  id,
  name: id,
  state: 'connected',
  installed: true,
  currentVersion: '1.0.0',
  latestVersion: '1.0.0',
  updateAvailable: false,
  checkError: null,
  capabilities: { read: true, publish: false },
})

it('lists registered platforms and preserves capability boundaries', async () => {
  const douyin: PlatformIntegration = {
    id: 'douyin',
    name: '抖音',
    capabilities: { read: true, publish: false },
    status: async () => status('douyin'),
  }
  const registry = new PlatformRegistry([douyin])
  await expect(registry.list()).resolves.toEqual([
    { ...status('douyin'), installable: false, login: false },
  ])
  await expect(
    registry.publish('douyin', {
      videoPath: '/tmp/film.mp4',
      title: '成片',
    }),
  ).resolves.toMatchObject({
    platform: 'douyin',
    published: false,
    unavailable: true,
    code: 'platform_publish_unavailable',
  })
})

it('runs a supporting adapter through the publish closure', async () => {
  const publish = vi.fn(async () => ({
    platform: 'fixture',
    published: true,
    postId: 'post-1',
  }))
  const fixture: PlatformIntegration = {
    id: 'fixture',
    name: '测试平台',
    capabilities: { read: true, publish: true },
    status: async () => ({
      ...status('fixture'),
      capabilities: { read: true, publish: true },
    }),
    publish,
  }
  const registry = new PlatformRegistry([fixture])
  await expect(
    registry.publish('fixture', {
      videoPath: '/tmp/film.mp4',
      title: '成片',
      topics: ['#测试'],
    }),
  ).resolves.toEqual({
    platform: 'fixture',
    published: true,
    postId: 'post-1',
  })
  expect(publish).toHaveBeenCalledWith(
    {
      videoPath: '/tmp/film.mp4',
      title: '成片',
      topics: ['#测试'],
    },
    { signal: undefined },
  )
})

it('rejects duplicate and unknown platform ids', async () => {
  const entry: PlatformIntegration = {
    id: 'douyin',
    name: '抖音',
    capabilities: { read: true, publish: false },
    status: async () => status('douyin'),
  }
  expect(() => new PlatformRegistry([entry, entry])).toThrow('duplicate')
  const registry = new PlatformRegistry([entry])
  await expect(
    registry.publish('missing', { videoPath: '/tmp/a.mp4', title: 'a' }),
  ).rejects.toThrow('未知的开放平台')
})
