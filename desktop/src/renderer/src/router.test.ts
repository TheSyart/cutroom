import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import EditorPage from './components/editing/EditorPage.vue'
import { installRouteGuards, routeRecords, sessionLocation } from './router'

describe('Cutroom routes', () => {
  it.each([
    ['/', '/editor', {}],
    ['/git', '/editor', {}],
    [
      '/settings/images?projectSession=s',
      '/editor',
      { settings: 'media_engine', projectSession: 's' },
    ],
    ['/settings/plans', '/editor', { settings: 'acp' }],
    ['/settings/search', '/editor', { settings: 'search' }],
    ['/model', '/editor', { settings: 'acp' }],
    ['/settings/appearance', '/editor', { settings: 'acp' }],
    ['/skills/字幕', '/editor', { settings: 'skills', skill: '字幕' }],
    ['/chat/abc/trajectory', '/editor', { projectSession: 'abc' }],
    ['/tokens', '/editor', { settings: 'tokens' }],
    [
      '/editor?settings=voice&skill=x&page=old&projectSession=a',
      '/editor',
      { settings: 'voice', projectSession: 'a' },
    ],
  ] as const)('resolves %s', async (url, path, query) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: routeRecords,
    })
    installRouteGuards(router)
    await router.push(url)
    expect(router.currentRoute.value.path).toBe(path)
    expect(router.currentRoute.value.matched.at(-1)?.components?.default).toBe(
      EditorPage,
    )
    expect({ ...router.currentRoute.value.query }).toEqual(query)
  })
  it('opens an editing session by identity', () => {
    expect(sessionLocation('s')).toEqual({
      name: 'editor',
      query: { projectSession: 's' },
    })
  })
})
