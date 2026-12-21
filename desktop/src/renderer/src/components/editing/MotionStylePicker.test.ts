// @vitest-environment jsdom
import { createApp, h, nextTick, ref, type App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MotionStylePicker from './MotionStylePicker.vue'
import {
  filterMotionStyles,
  formatMotionStyleDirective,
  getMotionStyleById,
  MAX_SELECTED_MOTION_STYLES,
  MOTION_STYLE_ITEMS,
  MOTION_STYLE_SERIES,
  prependMotionStyleDirective,
} from './motionStyleCatalog'

let app: App | null = null

afterEach(() => {
  vi.unstubAllGlobals()
  app?.unmount()
  app = null
  document.body.innerHTML = ''
})

async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

describe('MotionStylePicker & 376-style catalog', () => {
  it('finds both MotionFace scenes through their shared and individual keywords', () => {
    const ids = (query: string) =>
      filterMotionStyles('ALL', query).map((item) => item.id)
    expect(ids('MotionFace').sort()).toEqual(['MF1', 'MF2'])
    expect(ids('剪视频')).toContain('MF1')
    expect(ids('鱼眼')).toContain('MF2')
    expect(ids('fisheye')).toContain('MF2')
  })

  it('exposes all 376 concrete styles across 11 series tabs plus ALL with rgb palettes', () => {
    expect(MOTION_STYLE_ITEMS).toHaveLength(376)
    expect(MOTION_STYLE_SERIES).toHaveLength(12)
    expect(MOTION_STYLE_SERIES[0]).toEqual({
      id: 'ALL',
      name: '全部风格',
      count: 376,
    })
    const sum = MOTION_STYLE_SERIES.slice(1).reduce(
      (acc, s) => acc + s.count,
      0,
    )
    expect(sum).toBe(376)
    for (const item of MOTION_STYLE_ITEMS) {
      expect(item.id.length).toBeGreaterThan(0)
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.ref).toMatch(/^references\/.+\.md#/)
      expect(item.palette).toHaveLength(3)
      for (const color of item.palette) {
        expect(color).toMatch(/^rgb\(/)
      }
    }
    expect(getMotionStyleById('B6')?.name).toContain('光速穿梭')
    expect(getMotionStyleById('CN1')?.series).toBe('CR')
    expect(getMotionStyleById('M1')?.series).toBe('M')
  })

  it('filters by series tab and keyword search, supports single apply, combo up to 3, and reset', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const selected = ref<string[]>([])
    app = createApp(() =>
      h(MotionStylePicker, {
        selectedIds: selected.value,
        'onUpdate:selectedIds': (next: string[]) => {
          selected.value = next
        },
      }),
    )
    app.mount(host)
    await flush()

    const trigger = host.querySelector<HTMLButtonElement>(
      '[data-testid="motion-style-trigger"]',
    )!
    expect(trigger.textContent).toContain('动效风格')
    trigger.click()
    await flush()

    expect(
      document.querySelector('[data-testid="motion-style-count"]')?.textContent,
    ).toContain('376 / 376 款')

    const dialog = document.querySelector('dialog.cr-catalog')!
    expect(dialog.getAttribute('aria-label')).toBe('动效系列')
    expect(dialog.querySelectorAll('[data-style-option]')).toHaveLength(337)
    expect(dialog.querySelectorAll('.cr-visual-card canvas')).toHaveLength(337)

    // Switch to Z series (15 styles)
    document.querySelector<HTMLButtonElement>('[data-series-tab="Z"]')!.click()
    await flush()
    expect(
      document.querySelector('[data-testid="motion-style-count"]')?.textContent,
    ).toContain('15 / 376 款')

    // Switch to ALL and search B6
    document
      .querySelector<HTMLButtonElement>('[data-series-tab="ALL"]')!
      .click()
    await flush()
    const input = document.querySelector<HTMLInputElement>(
      '[data-testid="motion-style-search"]',
    )!
    input.value = 'B6'
    input.dispatchEvent(new Event('input'))
    await flush()
    const b6Card = document.querySelector<HTMLButtonElement>(
      '[data-style-option="B6"]',
    )!
    expect(b6Card).not.toBeNull()
    b6Card.click()
    await flush()

    // Apply single style B6
    document
      .querySelector<HTMLButtonElement>('[data-testid="motion-style-apply"]')!
      .click()
    await flush()
    expect(selected.value).toEqual(['B6'])
    expect(trigger.textContent).toContain('B6')

    // Reopen and add 2 more styles via combo button (cap at MAX_SELECTED_MOTION_STYLES = 3)
    trigger.click()
    await flush()
    const search = document.querySelector<HTMLInputElement>(
      '[data-testid="motion-style-search"]',
    )!
    search.value = ''
    search.dispatchEvent(new Event('input'))
    await flush()

    for (const id of ['IH1', 'CN1', 'A1']) {
      const card = document.querySelector<HTMLButtonElement>(
        `[data-style-option="${id}"]`,
      )!
      card.click()
      await flush()
      const comboBtn = document.querySelector<HTMLButtonElement>(
        '[data-testid="motion-style-toggle-combo"]',
      )!
      if (!comboBtn.disabled) comboBtn.click()
      await flush()
    }
    expect(selected.value).toHaveLength(MAX_SELECTED_MOTION_STYLES)
    expect(selected.value).toEqual(['B6', 'IH1', 'CN1'])

    // Confirming a combination must not replace it with the last previewed style.
    const apply = document.querySelector<HTMLButtonElement>(
      '[data-testid="motion-style-apply"]',
    )!
    expect(apply.textContent).toContain('应用组合')
    apply.click()
    await flush()
    expect(document.querySelector('dialog.cr-catalog')).toBeNull()
    expect(selected.value).toEqual(['B6', 'IH1', 'CN1'])
    trigger.click()
    await flush()

    // Reset via 自动匹配
    document
      .querySelector<HTMLButtonElement>('[data-testid="motion-style-reset"]')!
      .click()
    await flush()
    expect(selected.value).toEqual([])
  })

  it('keeps one card per family and restores the original detail after a temporary fullscreen view', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const selected = ref(['MF1', 'K1'])
    app = createApp(() =>
      h(MotionStylePicker, {
        open: true,
        selectedIds: selected.value,
        'onUpdate:selectedIds': (ids: string[]) => {
          selected.value = ids
        },
      }),
    )
    app.mount(host)
    await flush()
    const card = (id: string) =>
      document.querySelector<HTMLButtonElement>(
        '[data-style-option="' + id + '"]',
      )
    expect([card('K1'), card('V3')].filter(Boolean)).toHaveLength(1)
    card('MF1')!.click()
    await flush()
    const other = card('MF2')!
    other.dispatchEvent(new MouseEvent('mouseenter'))
    other.dispatchEvent(new MouseEvent('click', { detail: 1 }))
    other.dispatchEvent(new MouseEvent('click', { detail: 2 }))
    other.dispatchEvent(new MouseEvent('dblclick', { detail: 2 }))
    await flush()
    expect(
      document.querySelector('.motion-full [data-preview-id="MF2"]'),
    ).not.toBeNull()
    document
      .querySelector('dialog.motion-full')!
      .dispatchEvent(new Event('cancel', { cancelable: true }))
    await flush()
    expect(document.querySelector('dialog.motion-full')).toBeNull()
    expect(
      document.querySelector('.cr-detail-scroll [data-preview-id="MF1"]'),
    ).not.toBeNull()
    expect(selected.value).toEqual(['MF1', 'K1'])
  })

  it.each([
    ['clean install', {}, 'GUIDE'],
    ['installed', { L1: { frames: 240, audio: null } }, 'PORT'],
    [
      'missing files',
      { L1: { frames: 1, audio: null, unavailable: true } },
      'GUIDE',
    ],
  ] as const)(
    'classifies a pinned source by actual availability on %s',
    async (_, ports, tier) => {
      vi.stubGlobal('emperor', { listMotionPorts: async () => ports })
      const host = document.createElement('div')
      document.body.append(host)
      app = createApp(() =>
        h(MotionStylePicker, { open: true, selectedIds: [] }),
      )
      app.mount(host)
      await flush()
      const tab = document.querySelector<HTMLButtonElement>(
        '[data-tier-tab="' + tier + '"]',
      )
      expect(tab).not.toBeNull()
      tab!.click()
      await flush()
      expect(document.querySelector('[data-style-option="L1"]')).not.toBeNull()
    },
  )

  it('filters by scene preset and craft tier, and renders enriched detail fields', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const selected = ref<string[]>([])
    app = createApp(() =>
      h(MotionStylePicker, {
        open: true,
        selectedIds: selected.value,
        'onUpdate:selectedIds': (ids: string[]) => {
          selected.value = ids
        },
      }),
    )
    app.mount(host)
    await flush()

    // Filter by CRAFTED tier (>= 30 native flagship styles)
    document
      .querySelector<HTMLButtonElement>('[data-tier-tab="CRAFTED"]')!
      .click()
    await flush()
    expect(document.querySelector('[data-style-option="IH1"]')).not.toBeNull()
    expect(document.querySelector('[data-style-option="L1"]')).toBeNull()

    // Filter by scene preset 机械与3D within CRAFTED
    document
      .querySelector<HTMLButtonElement>('[data-scene-tab="机械与3D"]')!
      .click()
    await flush()
    const ih1 = document.querySelector<HTMLButtonElement>(
      '[data-style-option="IH1"]',
    )!
    expect(ih1).not.toBeNull()
    ih1.click()
    await flush()

    expect(
      document.querySelector('[data-testid="motion-detail-tier"]')?.textContent,
    ).toContain('精制画廊')
    expect(
      document.querySelector('[data-testid="motion-detail-scenes"]')
        ?.textContent,
    ).toContain('机械与3D')
    expect(
      document.querySelector('[data-testid="motion-detail-hint"]')?.textContent
        ?.length,
    ).toBeGreaterThan(10)
  })

  it('formats and prepends motion style directives idempotently', () => {
    const directive = formatMotionStyleDirective(['B6', 'CN1'])
    expect(directive).toContain('B6')
    expect(directive).toContain('references/catalog/series-ag.md#B6')
    expect(directive).toContain('CN1')
    expect(directive).toContain('reference and source')
    expect(directive).not.toContain('references/draw.md#B6')
    const pair = formatMotionStyleDirective(['EV1', 'EV2'])
    expect(pair).toContain('references/draw-crafted/benchmark.md#EV1')
    expect(pair).toContain('references/draw-crafted/benchmark.md#EV2')
    expect(pair).toContain('for adaptation only')
    expect(pair).toContain('referenceNote')
    const once = prependMotionStyleDirective('做一段 10 秒开场动画', ['B6'])
    expect(once).toMatch(/^\[Motion references B6 .+\]\n做一段 10 秒开场动画$/)
    expect(prependMotionStyleDirective(once, ['B6'])).toBe(once)
  })
})
