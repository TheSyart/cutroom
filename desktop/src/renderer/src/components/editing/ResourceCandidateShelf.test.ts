// @vitest-environment jsdom
import { createApp, h, nextTick, ref, type App } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import ResourceCandidateShelf from './ResourceCandidateShelf.vue'

const mock = vi.hoisted(() => ({
  core: vi.fn(),
  subscribe: vi.fn(),
}))
vi.mock('../../api/http', () => ({ core: mock.core }))
vi.mock('../../api/backend', () => ({ onCoreEvent: mock.subscribe }))

let app: App | undefined
afterEach(() => {
  app?.unmount()
  app = undefined
  vi.resetAllMocks()
})

const candidate = (name: string) => ({
  candidateId: name,
  resourceId: name,
  name,
  purpose: '局部音效',
  kind: 'audio',
  collected: false,
})

it('updates a mounted project shelf after generation and collection and ignores unrelated activity', async () => {
  let rows = [candidate('短促敲击')]
  mock.core.mockImplementation(async () => rows)
  const host = document.createElement('div')
  app = createApp(ResourceCandidateShelf, { sessionId: 'active' })
  app.mount(host)
  await vi.waitFor(() =>
    expect(host.querySelector('.shelf-toggle')).not.toBeNull(),
  )
  host.querySelector<HTMLButtonElement>('.shelf-toggle')!.click()
  await nextTick()
  const event = (toolName: string, session_id = 'active', phase = 'done') =>
    mock.subscribe.mock.calls[0]![0]({
      event: 'video_agent_activity',
      toolName,
      session_id,
      phase,
    })
  event('video_resource_generate', 'other')
  event('video_resource_generate', 'active', 'start')
  event('video_resource_search')
  expect(mock.core).toHaveBeenCalledTimes(1)

  rows = [...rows, candidate('远处回声')]
  event('video_resource_generate')
  await vi.waitFor(() =>
    expect(host.querySelectorAll('article')).toHaveLength(2),
  )
  expect(host.textContent).toContain('远处回声')
  rows = rows.map((row) => ({ ...row, collected: row.name === '短促敲击' }))
  event('video_resource_collect')
  await vi.waitFor(() =>
    expect(host.querySelectorAll('article')).toHaveLength(1),
  )
  expect(host.textContent).not.toContain('短促敲击')
  expect(
    host.querySelector('.shelf-toggle')?.getAttribute('aria-expanded'),
  ).toBe('true')
})

it('discards a late response from the previous project and unsubscribes on close', async () => {
  const stop = vi.fn()
  mock.subscribe.mockReturnValue(stop)
  let finishOld!: (rows: ReturnType<typeof candidate>[]) => void
  mock.core.mockImplementation(
    (_operation: string, { sessionId }: { sessionId: string }) =>
      sessionId === 'old'
        ? new Promise((resolve) => {
            finishOld = resolve
          })
        : Promise.resolve([]),
  )
  const session = ref('old')
  const host = document.createElement('div')
  app = createApp(() => h(ResourceCandidateShelf, { sessionId: session.value }))
  app.mount(host)
  session.value = 'new'
  await nextTick()
  expect(mock.core).toHaveBeenCalledWith('resourceLibrary.candidates', {
    sessionId: 'new',
  })
  expect(stop).toHaveBeenCalledTimes(1)
  finishOld([candidate('旧工程候选')])
  await Promise.resolve()
  await nextTick()
  expect(host.querySelector('.candidate-shelf')).toBeNull()
  app.unmount()
  app = undefined
  expect(stop).toHaveBeenCalledTimes(2)
})
