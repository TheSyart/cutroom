// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import DirectorPreview from './DirectorPreview.vue'
import type { Take } from './directorModel'

it('seeks both videos in the input event and leaves the composer keyboard alone', async () => {
  const root = document.createElement('div')
  const pos = ref(0)
  const take = {
    id: 'a',
    url: 'app://test/a',
    duration: 3,
    start: 28,
    end: 31,
  } as Take
  const peer = { ...take, id: 'b', url: 'app://test/b' }
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {})
  const app = createApp({
    render: () =>
      h(DirectorPreview, {
        take,
        peer,
        label: 'A',
        position: pos.value,
        'onUpdate:position': (v: number) => {
          pos.value = v
        },
      }),
  })
  app.mount(root)
  try {
    const videos = Array.from(root.querySelectorAll('video'))
    expect(videos).toHaveLength(2)
    for (const v of videos) Object.defineProperty(v, 'readyState', { value: 4 })
    const slider = root.querySelector<HTMLInputElement>('input[type=range]')!
    slider.value = '1.15'
    slider.dispatchEvent(new Event('input'))
    expect(pos.value).toBe(1.15)
    expect(videos.map((v) => v.currentTime)).toEqual([1.15, 1.15])
    await nextTick()
    const field = document.createElement('textarea')
    document.body.appendChild(field)
    field.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, code: 'ArrowLeft' }),
    )
    field.remove()
    expect(pos.value).toBe(1.15)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    expect(pos.value).toBeCloseTo(1.4)
    for (const v of videos) expect(v.currentTime).toBeCloseTo(1.4)
  } finally {
    app.unmount()
    pause.mockRestore()
  }
})
