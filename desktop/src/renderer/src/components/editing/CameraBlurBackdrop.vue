<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  media: HTMLMediaElement | HTMLImageElement | null
  playing: boolean
  plate: { width: number; height: number; sigma: number }
}>()
const padded = computed(() => {
  const { width, height, sigma } = props.plate
  const pad = Math.ceil(4 * sigma)
  return {
    left: `-${pad}px`,
    top: `-${pad}px`,
    width: `${width + 2 * pad}px`,
    height: `${height + 2 * pad}px`,
    filter: `blur(${sigma}px) brightness(0.78431) contrast(1.275)`,
  }
})
const bitmap = ref<HTMLCanvasElement | null>(null)
watch(
  () =>
    [
      props.media,
      bitmap.value,
      props.playing,
      props.plate.width,
      props.plate.height,
    ] as const,
  ([media, canvas, playing], _, cleanup) => {
    if (!canvas || !media) return
    const video = media instanceof HTMLVideoElement ? media : null
    const image = media instanceof HTMLImageElement ? media : null
    if (!video && !image) return
    const ctx = canvas.getContext('2d', { alpha: false })
    let raf = 0
    let frame: number | undefined
    const paint = () => {
      if (video ? video.readyState < 2 : !image?.complete) return
      const w = video?.videoWidth ?? image!.naturalWidth
      const h = video?.videoHeight ?? image!.naturalHeight
      if (!w || !h || !ctx) return
      // This plate will be blurred. Keep a single low-resolution copy of the same
      // decoded video frame so a second media player can never drift from the face.
      const { width: viewW, height: viewH, sigma } = props.plate
      const ratio = Math.min(1, 384 / Math.max(viewW, viewH))
      const width = Math.max(1, Math.round(viewW * ratio)),
        height = Math.max(1, Math.round(viewH * ratio))
      const pad = Math.max(1, Math.round(Math.ceil(sigma * 4) * ratio))
      if (
        canvas.width !== width + 2 * pad ||
        canvas.height !== height + 2 * pad
      ) {
        canvas.width = width + 2 * pad
        canvas.height = height + 2 * pad
      }
      const scale = Math.max(width / w, height / h)
      const sw = width / scale,
        sh = height / scale
      ctx.drawImage(
        (video ?? image)!,
        (w - sw) / 2,
        (h - sh) / 2,
        sw,
        sh,
        pad,
        pad,
        width,
        height,
      )
      // FFmpeg repeats edge pixels during the blur. Extend the same source edges
      // into a gutter so Chromium's transparent convolution boundary never enters the plate.
      ctx.drawImage(canvas, pad, pad, 1, height, 0, pad, pad, height)
      ctx.drawImage(
        canvas,
        pad + width - 1,
        pad,
        1,
        height,
        pad + width,
        pad,
        pad,
        height,
      )
      ctx.drawImage(canvas, 0, pad, canvas.width, 1, 0, 0, canvas.width, pad)
      ctx.drawImage(
        canvas,
        0,
        pad + height - 1,
        canvas.width,
        1,
        0,
        pad + height,
        canvas.width,
        pad,
      )
    }
    const tick = () => {
      paint()
      if (!playing) return
      if (video?.requestVideoFrameCallback)
        frame = video.requestVideoFrameCallback(tick)
      else raf = requestAnimationFrame(tick)
    }
    tick()
    const events = ['load', 'loadeddata', 'seeked']
    for (const event of events) media.addEventListener(event, paint)
    cleanup(() => {
      for (const event of events) media.removeEventListener(event, paint)
      cancelAnimationFrame(raf)
      if (frame !== undefined) video?.cancelVideoFrameCallback(frame)
    })
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <div class="camera-blur-plate" aria-hidden="true">
    <canvas ref="bitmap" :style="padded" />
  </div>
</template>

<style scoped>
.camera-blur-plate,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.camera-blur-plate {
  overflow: hidden;
}
canvas {
  object-fit: cover;
}
</style>
