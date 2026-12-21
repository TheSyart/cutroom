// @vitest-environment jsdom
import { afterEach, vitest as vi, expect, it } from 'vitest'
import { createApp, type App, nextTick } from 'vue'
import shots from 'virtual:cutroom-shots'
import CreativeLibrary from './CreativeLibrary.vue'
import {
  blankFilters,
  creativeResults,
  type Entry,
  relatedItems,
} from './creativeCatalog'
import {
  captureLibraryReferences,
  itemDirective,
  pendingItemsFor,
  pendingShotFor,
  selectShot,
  toggleItem,
} from './shotSelection'
import {
  resetSelectedMotionStylesForTests,
  selectedMotionStyleIdsFor,
} from './motionStyleSelection'
import { MOTION_STYLE_ITEMS } from './motionStyleCatalog'
const core = vi.hoisted(() => vi.fn())
vi.mock('../../api/http', () => ({ core }))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    stopAudition: vi.fn(),
    state: { playing: false },
    displayProject: { value: null },
  }),
}))
vi.mock('./MotionViewer.vue', () => ({
  default: { template: '<div>preview</div>' },
}))
vi.mock('./ShotViewer.vue', () => ({
  default: { template: '<div>shot</div>' },
}))
vi.mock('./CreativeCase.vue', () => ({
  default: { template: '<div>case</div>' },
}))
vi.mock('./useMotionTiles', () => ({
  useMotionTiles: () => ({
    engine: vi.fn(),
    dispose: vi.fn(),
    vThumbnail: () => {},
  }),
}))
const base = {
  familyId: 'f',
  engine: 'camera',
  editable: false,
  access: 'reference_only' as const,
  actions: '',
  terms: '',
}
const cameras: Entry[] = shots.map((s) => ({
  ...base,
  ref: { kind: 'shot', scope: 'builtin', id: s.id, version: s.version },
  label: s.name,
  terms: s.english,
  medium: s.medium,
  purpose: s.purpose,
  technique: s.technique,
}))
const recipes: Entry[] = MOTION_STYLE_ITEMS.map((s) => ({
  ...base,
  ref: { kind: 'recipe', scope: 'builtin', id: s.id, version: 'v7' },
  label: s.name,
  terms: s.desc,
}))
const ev = recipes.find((x) => x.ref.id === 'EV1')!
const example: Entry = {
  ...base,
  ref: { kind: 'case', scope: 'personal', id: 'approved', version: 'v1' },
  label: 'local example',
  caseStudy: { approval: 'creator', references: [ev.ref], sourceVersion: '1' },
}
let app: App | undefined
afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.replaceChildren()
  vi.resetAllMocks()
  for (const k of ['editor', undefined, 'next']) {
    captureLibraryReferences(k).accepted()
    selectShot(k)
  }
  resetSelectedMotionStylesForTests()
})
it('uses the same search terms, preserves gallery variants and links only matching versions', () => {
  const rows = [...recipes, ...cameras, example]
  const filters = blankFilters('镜头')
  expect(creativeResults(rows, filters, 'orbit').map((s) => s.ref.id)).toEqual([
    'CAM08',
  ])
  expect(
    creativeResults(
      rows,
      { ...filters, goal: '强调细节', media: '截图 / 录屏' },
      '',
    ).map((s) => s.ref.id),
  ).toEqual(['CAM16'])
  expect(
    creativeResults(
      rows,
      { ...filters, goal: '建立联系', method: '匹配剪辑' },
      '',
    ).map((s) => s.ref.id),
  ).toEqual(['CAM18'])
  expect(creativeResults(rows, blankFilters('动效'), '')).toHaveLength(376)
  expect(relatedItems(rows, ev)).toEqual([example])
  expect(
    relatedItems(rows, { ...ev, ref: { ...ev.ref, version: 'other' } }),
  ).toEqual([])
})
it('keeps project references local, never injects item names into instructions and retains newer selections', () => {
  const local: Entry = {
    ...example,
    ref: { ...example.ref, scope: 'project', kind: 'image' },
  }
  toggleItem(undefined, local)
  toggleItem(undefined, example)
  captureLibraryReferences(undefined).moveTo('editor')
  expect(pendingItemsFor(undefined)).toHaveLength(1)
  const first = captureLibraryReferences('editor')
  expect(first.items[0].ref).toEqual(example.ref)
  expect(itemDirective(first.items)).toContain('v1')
  expect(itemDirective(first.items)).not.toContain(example.label)
  toggleItem('editor', example)
  toggleItem('editor', example)
  first.accepted()
  expect(pendingItemsFor('editor')).toHaveLength(1)
  expect(pendingItemsFor('next')).toHaveLength(0)
})
it('hands off a combined selection without submitting a message, importing or editing', async () => {
  core.mockImplementation(async (name) =>
    name === 'resourceLibrary.creativeCatalog'
      ? {
          entries: [...recipes, ...cameras, example],
          media: [],
          degradedSources: [],
        }
      : undefined,
  )
  const onHandoff = vi.fn()
  app = createApp(CreativeLibrary, {
    sessionId: 'editor',
    locate: vi.fn(),
    onHandoff,
  })
  app.mount(document.body.appendChild(document.createElement('div')))
  const button = async (name: string) => {
    const target = [...document.querySelectorAll('button')].find(
      (el) => el.textContent?.trim() === name,
    )
    expect(target, name).toBeTruthy()
    target!.click()
    await nextTick()
  }
  await vi.waitFor(() => expect(document.querySelector('.card')).toBeTruthy())
  await button('暂选')
  await button('镜头')
  const dialog = document.querySelector('dialog')!
  const medium = dialog.querySelector<HTMLButtonElement>(
    'button[aria-label="载体"]',
  )!
  medium.click()
  await nextTick()
  const menuItem = dialog.querySelector<HTMLButtonElement>('[role="menuitem"]')!
  expect(menuItem).toBeTruthy()
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  })
  menuItem.dispatchEvent(escape)
  expect(escape.defaultPrevented).toBe(true)
  await nextTick()
  expect(dialog.querySelector('[role="menu"]')).toBeNull()
  expect(document.querySelectorAll('.card')).toHaveLength(19)
  document.querySelector<HTMLButtonElement>('[data-id="CAM08"]')!.click()
  await nextTick()
  expect(pendingShotFor('editor')).toBeUndefined()
  await button('暂选')
  await button('动效')
  expect(document.querySelectorAll('.card')).toHaveLength(376)
  document.querySelector<HTMLButtonElement>('[data-id="EV1"]')!.click()
  await nextTick()
  await button('交给 Agent 改写')
  expect(onHandoff).toHaveBeenCalledOnce()
  expect(pendingShotFor('editor')?.shot.id).toBe('CAM08')
  expect(selectedMotionStyleIdsFor('editor')).toEqual(['EV1'])
  expect(pendingItemsFor('editor')[0].ref).toEqual(example.ref)
  expect(new Set(core.mock.calls.map(([k]) => k))).toEqual(
    new Set([
      'resourceLibrary.creativeCatalog',
      'resourceLibrary.inspectReference',
    ]),
  )
  captureLibraryReferences('editor').accepted()
  expect(pendingShotFor('editor')).toBeUndefined()
  expect(pendingItemsFor('editor')).toHaveLength(0)
  expect(selectedMotionStyleIdsFor('editor')).toHaveLength(0)
})
