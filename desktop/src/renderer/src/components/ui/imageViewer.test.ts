// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, h, ref, type App } from 'vue'
import {
  closeImageViewer,
  imageViewer,
  openImageViewer,
  updateImageViewerGroup,
} from './imageViewer'
import { fitScale } from './imageViewerGeometry'
import ImageLightbox from './ImageLightbox.vue'
import ImageViewerHost from './ImageViewerHost.vue'

let app: App | null = null
afterEach(() => {
  app?.unmount()
  app = null
  closeImageViewer()
  document.body.innerHTML = ''
})
describe('image viewer', () => {
  it('fits both dimensions of wide and portrait originals even in a narrow window', () => {
    expect(fitScale(1000, 2000, 800, 600)).toBe(0.3)
    expect(fitScale(1600, 900, 400, 900)).toBe(0.25)
    expect(fitScale(200, 100, 800, 600)).toBe(4)
  })
  it('rejects unsafe sources and clears the old image on an invalid request', () => {
    openImageViewer({
      owner: 's1',
      items: [{ id: '1', name: 'photo', src: 'data:image/png;base64,AAAA' }],
    })
    expect(imageViewer.value?.owner).toBe('s1')
    openImageViewer({
      owner: 's2',
      items: [{ id: '2', name: 'unsafe', src: 'javascript:alert(1)' }],
    })
    expect(imageViewer.value).toBeNull()
  })
  it('closes on owner changes and releases its layer and background inertness', async () => {
    const owner = ref('s1')
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    const host = document.createElement('div')
    document.body.append(host)
    openImageViewer({
      owner: 's1',
      items: [{ id: '1', name: 'photo', src: 'data:image/png;base64,AAAA' }],
    })
    app = createApp(() => h(ImageViewerHost, { owner: owner.value }))
    app.mount(host)
    for (let i = 0; i < 12; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      await nextTick()
    }
    expect(document.querySelector('.image-lightbox')).not.toBeNull()
    owner.value = 's2'
    await nextTick()
    await nextTick()
    expect(imageViewer.value).toBeNull()
    expect(document.querySelector('.image-lightbox')).toBeNull()
    expect(host.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('keeps zoom and the selected original on a group update and resets zoom only for a new image', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    openImageViewer({
      owner: 's1',
      groupId: 'reply',
      items: [
        {
          id: '1',
          name: '第一张完整文件名.png',
          src: 'data:image/png;base64,AAAA',
        },
        { id: '2', name: '第二张.png', src: 'data:image/png;base64,AAAA' },
      ],
    })
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(ImageLightbox)
    app.mount(host)
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      '第一张完整文件名.png',
    )
    expect(document.querySelector('.viewer-footer')).toBeNull()
    const image = document.querySelector<HTMLImageElement>('.viewer-image')!
    Object.defineProperties(image, {
      naturalWidth: { value: 2000 },
      naturalHeight: { value: 1000 },
    })
    image.dispatchEvent(new Event('load'))
    await nextTick()
    const zoom = document.querySelector('select')!
    zoom.value = '1.5'
    zoom.dispatchEvent(new Event('change'))
    await nextTick()
    expect(image.style.width).toBe('3000px')
    const another = {
      id: '3',
      name: '三.png',
      src: 'data:image/png;base64,AAAA',
    }
    updateImageViewerGroup('other', 'reply', [another])
    expect(imageViewer.value?.items).toHaveLength(2)
    updateImageViewerGroup('s1', 'reply', [
      another,
      ...imageViewer.value!.items,
    ])
    await nextTick()
    expect(document.querySelector('.viewer-image')).toBe(image)
    expect(document.querySelector('.viewer-counter')?.textContent).toBe('2 / 3')
    expect(zoom.value).toBe('1.5')
    document.querySelector<HTMLButtonElement>('[aria-label="下一张"]')!.click()
    await nextTick()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      '第二张.png',
    )
    expect(zoom.value).toBe('fit')
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    await nextTick()
    await nextTick()
    expect(imageViewer.value).toBeNull()
  })

  it('moves between images with the arrow keys, keeps Tab inside and closes on Escape (DS-05)', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    openImageViewer({
      owner: 's1',
      items: [
        { id: '1', name: '一.png', src: 'data:image/png;base64,AAAA' },
        { id: '2', name: '二.png', src: 'data:image/png;base64,AAAA' },
      ],
    })
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(ImageLightbox)
    app.mount(host)
    for (let i = 0; i < 4; i++) await nextTick()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      })
      ;(document.activeElement ?? document.body).dispatchEvent(event)
      return event
    }
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      '关闭图片预览',
    )
    press('ArrowRight')
    await nextTick()
    expect(dialog.textContent).toContain('二.png')
    press('ArrowLeft')
    await nextTick()
    expect(dialog.textContent).toContain('一.png')
    // Tab wraps from the last control back into the viewer.
    const buttons = [
      ...dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    ]
    buttons.at(-1)!.focus()
    expect(press('Tab').defaultPrevented).toBe(true)
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(host.hasAttribute('inert')).toBe(true)
    press('Escape')
    for (let i = 0; i < 3; i++) await nextTick()
    expect(imageViewer.value).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})

describe('image click target', () => {
  it('keeps viewer sources in Cutroom and sends remote images to the browser', async () => {
    const { imageClickTarget } = await import('./imageViewer')
    expect(imageClickTarget('data:image/png;base64,aGVsbG8=')).toBe('viewer')
    expect(imageClickTarget('https://example.com/a.svg')).toBe('external')
    expect(imageClickTarget('http://example.com/a.png')).toBe('external')
    expect(imageClickTarget('javascript:alert(1)')).toBe('none')
    expect(imageClickTarget('data:image/svg+xml;base64,PHN2Zy8+')).toBe('none')
  })
})
