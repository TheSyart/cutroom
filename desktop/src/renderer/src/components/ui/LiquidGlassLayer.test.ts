// @vitest-environment jsdom
import { createApp, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { applyTheme } from '../../theme/tokens'
import LiquidGlassLayer from './LiquidGlassLayer.vue'

describe('LiquidGlassLayer & theme dark-class sync', () => {
  it('syncs html.dark alongside data-theme for @thegw/liquidglass-vue', () => {
    applyTheme(document, 'dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    applyTheme(document, 'light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('mounts cleanly and degrades safely in non-WebGL jsdom environments', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () => h(LiquidGlassLayer, { preset: 'card', live: true }),
    })
    app.mount(host)
    expect(host.isConnected).toBe(true)
    app.unmount()
    host.remove()
  })
})
