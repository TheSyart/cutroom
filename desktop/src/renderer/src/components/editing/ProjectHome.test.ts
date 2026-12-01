// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectHome from './ProjectHome.vue'
import { useTheme } from '../../composables/useTheme'

let app: App | undefined
let root: HTMLDivElement

beforeEach(() => {
  localStorage.clear()
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(() => {
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  vi.clearAllMocks()
})

const projects = [
  {
    projectPath: '/tmp/launch',
    name: 'Launch film',
    sessionId: 'session-1',
    openedAt: '2026-06-26T12:00:00.000Z',
    assetCount: 4,
    clipCount: 2,
  },
  {
    projectPath: '/tmp/travel',
    name: 'Travel cut',
    sessionId: 'session-2',
    openedAt: '2026-06-25T12:00:00.000Z',
    assetCount: 9,
    clipCount: 5,
  },
]

async function mount(props: Record<string, unknown> = {}) {
  const emitted = {
    create: vi.fn(),
    open: vi.fn(),
    recent: vi.fn(),
    rename: vi.fn(),
    reveal: vi.fn(),
    delete: vi.fn(),
  }
  app = createApp(ProjectHome, {
    projects,
    ...props,
    onCreate: emitted.create,
    onOpen: emitted.open,
    onOpenRecent: emitted.recent,
    onRenameRecent: emitted.rename,
    onRevealRecent: emitted.reveal,
    onDeleteRecent: emitted.delete,
  })
  app.mount(root)
  await nextTick()
  return emitted
}

describe('project home', () => {
  it('renders a visual thumbnail grid by default and exposes path tooltips and list toggle', async () => {
    await mount()
    expect(root.querySelector('h1')?.textContent).toBe('剪辑工作台')
    expect(root.textContent).toContain('2 个项目 · 13 个素材')
    expect(
      root.querySelector('[data-testid="home-project-grid"]'),
    ).not.toBeNull()
    expect(root.querySelectorAll('.project-card')).toHaveLength(2)
    expect(root.textContent).toContain('Launch film')
    expect(root.textContent).toContain('9 个素材 · 5 个片段')
    // Grid cards keep raw filesystem paths in tooltips rather than cluttering the card face.
    expect(
      root
        .querySelector('[data-testid="recent-project-session-2"]')
        ?.getAttribute('title'),
    ).toBe('/tmp/travel')
    for (const unsupported of ['开始创作', '云空间', '视频翻译'])
      expect(root.textContent).not.toContain(unsupported)

    // Switching to list view displays full local paths inline.
    root
      .querySelector<HTMLButtonElement>('[data-testid="home-view-list"]')!
      .click()
    await nextTick()
    expect(
      root.querySelector('[data-testid="home-project-list"]'),
    ).not.toBeNull()
    expect(root.textContent).toContain('/tmp/travel')
  })

  it('shows the linked-source count in grid and list while retaining the project cover', async () => {
    await mount({
      projects: [
        {
          ...projects[0],
          offlineSourceCount: 3,
          coverUrl: 'app://workspace-media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        },
        { ...projects[1], offlineSourceCount: 2, missing: true },
      ],
    })
    const card = () =>
      root.querySelector('[data-testid="recent-project-session-1"]')!
    expect(card().querySelector('img.cover-image')?.getAttribute('src')).toBe(
      'app://workspace-media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    )
    expect(card().textContent).toContain('3 个原片离线')
    expect(root.textContent).not.toContain('2 个原片离线')

    root
      .querySelector<HTMLButtonElement>('[data-testid="home-view-list"]')!
      .click()
    await nextTick()
    expect(card().querySelector('img.cover-image')).not.toBeNull()
    expect(card().textContent).toContain('3 个原片离线')
    expect(root.textContent).not.toContain('2 个原片离线')
  })

  it('displays cover thumbnails, formatted disk size, timeline duration, sort and search filters', async () => {
    const rich = [
      {
        projectPath: '/tmp/vlog-2',
        name: '2',
        sessionId: 'session-a',
        openedAt: '2026-11-21T01:40:00.000Z',
        assetCount: 60,
        clipCount: 0,
        durationSeconds: 0,
        sourceDurationSeconds: 1812,
        sizeBytes: 3.8 * 1024 ** 3,
        width: 2256,
        height: 4000,
        coverUrl: 'app://workspace-media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      },
      {
        projectPath: '/tmp/demo-cut',
        name: '产品演示成片',
        sessionId: 'session-b',
        openedAt: '2026-11-20T12:00:00.000Z',
        assetCount: 5,
        clipCount: 14,
        durationSeconds: 305,
        sizeBytes: 512 * 1024 ** 2,
        width: 3840,
        height: 2160,
        coverUrl: 'app://workspace-media/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      },
    ]
    const emitted = await mount({ projects: rich })
    expect(root.querySelectorAll('img.cover-image')).toHaveLength(2)
    expect(root.textContent).toContain('3.8 GB · 60 素材')
    expect(root.textContent).toContain('512 MB · 14 片段')
    expect(root.textContent).toContain('05:05')
    expect(root.textContent).toContain('00:00')
    expect(root.textContent).toContain('上次编辑')
    expect(root.textContent).toContain('4K')

    // Sort by duration puts the 05:05 cut ahead of 00:00.
    root
      .querySelector<HTMLButtonElement>('[data-testid="home-sort-trigger"]')!
      .click()
    await nextTick()
    const durationOption = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].find((el) => el.textContent?.includes('成片时长'))!
    durationOption.click()
    await nextTick()
    const titles = [...root.querySelectorAll('.card-title')].map(
      (el) => el.textContent,
    )
    expect(titles).toEqual(['产品演示成片', '2'])

    // Card action menu supports reveal-in-finder and directory deletion.
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="project-menu-session-b"]',
      )!
      .click()
    await nextTick()
    const revealItem = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].find((el) => el.textContent?.includes('在访达中显示'))!
    revealItem.click()
    await nextTick()
    expect(emitted.reveal).toHaveBeenCalledWith(rich[1])

    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="project-menu-session-b"]',
      )!
      .click()
    await nextTick()
    const deleteItem = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].find((el) => el.textContent?.includes('删除项目'))!
    deleteItem.click()
    await nextTick()
    expect(emitted.delete).toHaveBeenCalledWith(rich[1])

    // Search filters visible cards and shows empty state when nothing matches.
    const input = root.querySelector<HTMLInputElement>(
      '[data-testid="home-search-input"]',
    )!
    input.value = '演示'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    expect(root.querySelectorAll('.project-card')).toHaveLength(1)
    input.value = '不存在的片子'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    expect(
      root.querySelector('[data-testid="home-search-empty"]'),
    ).not.toBeNull()
  })

  it('continues the most recently opened project even when discovery order differs', async () => {
    const emitted = await mount({
      projects: [
        {
          ...projects[0],
          projectPath: '/tmp/discovered',
          sessionId: '',
          openedAt: '2026-07-01T00:00:00Z',
        },
        projects[1],
        projects[0],
      ],
    })
    root
      .querySelector<HTMLButtonElement>('[data-testid="continue-project"]')!
      .click()
    expect(emitted.recent).toHaveBeenLastCalledWith(projects[0])
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="recent-project-session-2"]',
      )!
      .click()
    expect(emitted.recent).toHaveBeenLastCalledWith(projects[1])
    root
      .querySelector<HTMLButtonElement>('[data-testid="new-project"]')!
      .click()
    root
      .querySelector<HTMLButtonElement>('[data-testid="open-folder"]')!
      .click()
    expect(emitted.create).toHaveBeenCalledOnce()
    expect(emitted.open).toHaveBeenCalledOnce()
  })

  it('starts a first project without displaying a fictitious resume action', async () => {
    await mount({ projects: [] })
    expect(root.textContent).toContain('还没有本地项目')
    expect(root.querySelector('[data-testid="new-project"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="open-folder"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="continue-project"]')).toBeNull()
    expect(root.querySelectorAll('.project-card')).toHaveLength(0)
    expect(root.textContent).not.toContain('个素材')
  })

  it('preserves available counts and distinguishes discovery dates from opened dates', async () => {
    const discovered = {
      projectPath: '/Users/me/Movies/vlog',
      name: 'vlog',
      sessionId: '',
      openedAt: '2026-11-15T00:00:00.000Z',
      clipCount: 0,
    }
    await mount({ projects: [discovered] })
    const row = root.querySelector(
      '[data-testid="recent-project-/Users/me/Movies/vlog"]',
    )!
    expect(row.textContent).toContain('0 个片段')
    expect(row.textContent).toContain('更新于')
    expect(root.textContent).not.toContain('个素材')
    expect(root.querySelector('[data-testid="continue-project"]')).toBeNull()
  })

  it('waits for an open operation and announces errors', async () => {
    await mount({ loading: true, error: '无法打开文件夹' })
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      '无法打开文件夹',
    )
    expect(root.querySelectorAll('button:enabled')).toHaveLength(0)
  })

  it('opens the rename modal from the card menu and emits rename-recent on submit', async () => {
    const emitted = await mount()
    root
      .querySelector<HTMLButtonElement>(
        '[data-testid="project-menu-session-1"]',
      )!
      .click()
    await nextTick()
    const renameItem = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].find((el) => el.textContent?.includes('重命名'))!
    renameItem.click()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>(
      '[data-testid="home-rename-input"]',
    )!
    expect(input).not.toBeNull()
    expect(input.value).toBe('Launch film')
    input.value = '新品发布宣传片'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    document
      .querySelector<HTMLButtonElement>('[data-testid="home-rename-confirm"]')!
      .click()
    await nextTick()
    expect(emitted.rename).toHaveBeenCalledWith({
      project: projects[0],
      name: '新品发布宣传片',
    })
  })

  it('switches hero console artwork and script wordmark across dark and light themes', async () => {
    const theme = useTheme()
    theme.set('dark')
    await mount()
    const art = root.querySelector<HTMLImageElement>(
      '[data-testid="hero-art"]',
    )!
    const compactSource = root.querySelector<HTMLSourceElement>(
      '.hero-picture source',
    )!
    const wordmark = root.querySelector<HTMLImageElement>(
      '[data-testid="hero-wordmark"]',
    )!

    expect(art.getAttribute('src')).toContain('cutroom-console-wide-dark')
    expect(compactSource.getAttribute('srcset')).toContain(
      'cutroom-console-compact-dark',
    )
    expect(wordmark.getAttribute('src')).toContain('cutroom-wordmark-hero-dark')

    theme.set('light')
    await nextTick()
    expect(art.getAttribute('src')).toContain('cutroom-console-wide-light')
    expect(compactSource.getAttribute('srcset')).toContain(
      'cutroom-console-compact-light',
    )
    expect(wordmark.getAttribute('src')).toContain(
      'cutroom-wordmark-hero-light',
    )

    theme.set('dark')
  })
})
