import type { ObjectDirective } from 'vue'
import { createGallery } from './motionGallery'
export function useMotionTiles() {
  let gallery: ReturnType<typeof createGallery> | undefined
  function engine() {
    return (gallery ??= createGallery())
  }
  let observer: IntersectionObserver | undefined
  const vThumbnail: ObjectDirective<HTMLCanvasElement, { id: string }> = {
    mounted(canvas, { value }) {
      canvas.dataset.styleId = value.id
      if (typeof IntersectionObserver === 'undefined') return
      observer ??= new IntersectionObserver((entries) => {
        for (const e of entries) {
          const tile = e.target as HTMLCanvasElement
          tile.width = e.isIntersecting ? 480 : 0
          if (e.isIntersecting)
            void engine()
              .render(
                tile,
                tile.dataset.styleId!,
                tile.dataset.styleId === 'MF2' ? 24 : 138,
              )
              .catch(() => {
                tile.hidden = true
              })
        }
      })
      observer.observe(canvas)
    },
    unmounted(canvas) {
      observer?.unobserve(canvas)
    },
  }

  function dispose() {
    observer?.disconnect()
    gallery?.dispose()
    gallery = undefined
  }
  return { engine, vThumbnail, dispose }
}
