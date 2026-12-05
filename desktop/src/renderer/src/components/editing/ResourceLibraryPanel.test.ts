// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GeneratedResource } from '@emperor/core/api'
import ResourceLibraryPanel from './ResourceLibraryPanel.vue'
import ResourceCandidateShelf from './ResourceCandidateShelf.vue'
import { activeSoundAudition } from './soundAudition'

const mock = vi.hoisted(() => ({
  core: vi.fn(),
  locate: vi.fn(),
  subscribe: vi.fn(),
}))
vi.mock('../../api/http', () => ({ core: mock.core }))
vi.mock('../../api/backend', () => ({ onCoreEvent: mock.subscribe }))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    state: { recentProjects: [], playing: false },
    stopAudition: vi.fn(),
  }),
}))
function resource(
  name: string,
  kind: GeneratedResource['kind'],
  id: string,
): GeneratedResource {
  return {
    id,
    name,
    kind,
    purpose: '短促敲击',
    extension: '.wav',
    bytes: 10,
    listed: true,
    sources: [
      {
        projectId: 'project-a',
        assetId: 'knock',
        projectName: '宇宙起源一分钟',
        sceneName: '空间膨胀',
        usage: '字幕二',
        provider: '火山',
        model: 'Audio 1.5',
        generatedAt: '2026-12-04T10:00:00Z',
        prompt: '短促的敲击声',
      },
    ],
  }
}
const rows = [
  resource('敲门', 'audio', 'a'.repeat(64)),
  resource('星野', 'image', 'b'.repeat(64)),
]
const use = {
  projectId: 'project-b',
  projectName: '另一部成片',
  projectPath: '/b',
  assetId: 'sound',
}
let host: HTMLElement, app: App | undefined
function byText(value: string) {
  const el = [...document.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === value,
  )
  expect(el).toBeDefined()
  return el!
}
beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: false }),
  })
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  mock.core.mockReset()
  mock.locate.mockReset()
  mock.subscribe.mockReset()
  mock.core.mockImplementation(async (method, input) => {
    if (method === 'resourceLibrary.search') return rows
    if (method === 'resourceLibrary.placements')
      return input.resourceId === rows[0]!.id ? [use] : []
    if (method === 'resourceLibrary.mediaUrl')
      return { url: 'app://workspace-media/' + input.resourceId }
    throw new Error('Unexpected ' + method)
  })
  host = document.createElement('div')
  document.body.append(host)
})
afterEach(() => {
  app?.unmount()
  host.remove()
  activeSoundAudition.value = null
})
async function mount() {
  app = createApp(ResourceLibraryPanel, {
    standalone: true,
    locate: mock.locate,
  })
  app.mount(host)
  await vi.waitFor(() =>
    expect(document.querySelectorAll('.cr-select')).toHaveLength(2),
  )
}
it('opens from home, previews provenance and locates a real project placement without changing the project', async () => {
  await mount()
  expect(document.querySelector('h1')?.textContent).toBe('全局资源库')
  byText('来源详情').click()
  await nextTick()
  expect(document.querySelector('.cr-extra')?.textContent).toContain(
    '短促的敲击声',
  )
  expect(document.body.textContent).not.toMatch(
    /加入本工程|收藏原文件|彻底删除/,
  )
  document.querySelector<HTMLButtonElement>('.cr-use')!.click()
  await vi.waitFor(() => expect(mock.locate).toHaveBeenCalledWith(use))
  expect(mock.core.mock.calls.map(([op]) => op)).not.toContain(
    'videoProject.addLibraryAsset',
  )
})
it('filters the original media by type and provenance, clears stale detail and recovers empty searches', async () => {
  await mount()
  const search = document.querySelector<HTMLInputElement>('input[type=search]')!
  document.querySelector<HTMLButtonElement>('[data-kind=image]')!.click()
  await nextTick()
  expect(document.querySelector('.cr-resource-name')?.textContent).toBe('星野')
  search.value = '无此项'
  search.dispatchEvent(new Event('input'))
  await nextTick()
  expect(document.querySelector('.cr-inspector')).toBeNull()
  byText('重置筛选').click()
  await nextTick()
  search.value = '火山 空间膨胀'
  search.dispatchEvent(new Event('input'))
  await nextTick()
  expect(document.querySelectorAll('.cr-select')).toHaveLength(2)
})
it('keeps optional alternative collection in the project candidate shelf', async () => {
  const candidate = {
    candidateId: 'c'.repeat(64),
    resourceId: 'd'.repeat(64),
    name: '备用脉冲',
    purpose: '点状过场',
    kind: 'audio',
    collected: false,
  }
  mock.core.mockImplementation(async (method) => {
    if (method === 'resourceLibrary.candidates')
      return [
        candidate,
        { ...candidate, candidateId: 'other', collected: true },
      ]
    if (method === 'resourceLibrary.candidateMediaUrl')
      return { url: 'app://workspace-media/candidate' }
    if (method === 'resourceLibrary.collectCandidate')
      return { id: candidate.resourceId }
  })
  app = createApp(ResourceCandidateShelf, { sessionId: 'session-b' })
  app.mount(host)
  await vi.waitFor(() =>
    expect(document.querySelector('.shelf-toggle')).not.toBeNull(),
  )
  byText('本工程生成候选 · 1').click()
  await nextTick()
  byText('预览').click()
  await vi.waitFor(() =>
    expect(mock.core).toHaveBeenCalledWith(
      'resourceLibrary.candidateMediaUrl',
      { sessionId: 'session-b', candidateId: candidate.candidateId },
    ),
  )
  byText('收藏').click()
  await vi.waitFor(() =>
    expect(document.querySelector('.candidate-shelf')).toBeNull(),
  )
})
