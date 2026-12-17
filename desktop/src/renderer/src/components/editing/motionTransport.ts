import { ref, watch, onBeforeUnmount } from 'vue'
export function motionTransport(
  frames: () => number,
  blocked: () => boolean,
  initial = 0,
) {
  const frame = ref(initial),
    ready = ref(false),
    scrubbing = ref(false)
  const audio = ref<HTMLAudioElement>()
  let offset = initial,
    epoch = 0,
    raf = 0
  function seek(value: number) {
    offset = Math.max(0, Math.min(frames() - 1, Math.round(value)))
    frame.value = offset
    epoch = performance.now()
    const player = audio.value
    if (player && Number.isFinite(player.duration))
      player.currentTime = offset / 30
  }
  function tick(now: number) {
    const player = audio.value
    const pos =
      player && !player.paused && !player.muted
        ? player.currentTime * 30
        : offset + Math.max(0, now - epoch) * 0.03
    frame.value = Math.floor(pos) % frames()
    raf = requestAnimationFrame(tick)
  }
  function stop() {
    cancelAnimationFrame(raf)
    audio.value?.pause()
  }
  watch(
    () =>
      [ready.value, blocked(), scrubbing.value, audio.value, frames()] as const,
    (_, __, clean) => {
      stop()
      if (
        !ready.value ||
        blocked() ||
        scrubbing.value ||
        typeof requestAnimationFrame === 'undefined'
      )
        return
      seek(frame.value)
      const player = audio.value
      if (player && !player.muted) void player.play().catch(() => {})
      raf = requestAnimationFrame(tick)
      clean(() => {
        cancelAnimationFrame(raf)
        player?.pause()
      })
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(stop)
  return { frame, ready, scrubbing, audio, seek }
}
