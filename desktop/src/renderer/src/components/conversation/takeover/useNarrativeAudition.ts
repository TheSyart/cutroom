import { onBeforeUnmount, onDeactivated, ref, watch } from 'vue'
import { core } from '../../../api/http'
import { editingMediaTarget } from '../../workspace/useFileAddress'
import type { Passage } from './narrativeModel'

export function useNarrativeAudition(session: () => string | undefined) {
  const active = ref(''),
    error = ref(''),
    loading = ref(false)
  let generation = 0,
    player: HTMLAudioElement | undefined,
    timer: ReturnType<typeof setTimeout> | undefined
  const key = (r: Passage) =>
    JSON.stringify([r.assetId, r.sourceStart, r.sourceEnd])
  function stop() {
    generation++
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    const old = player
    player = undefined
    if (old) {
      old.onloadedmetadata =
        old.onseeked =
        old.oncanplay =
        old.ontimeupdate =
        old.onplaying =
        old.onended =
        old.onerror =
          null
      old.pause()
      old.removeAttribute('src')
      old.load()
    }
    active.value = ''
    loading.value = false
  }
  async function toggle(row: Passage, retryProxy = false) {
    const selected = key(row),
      same = active.value === selected && !retryProxy
    stop()
    error.value = ''
    const sessionId = session()
    if (same || !sessionId) return
    const turn = generation
    active.value = selected
    loading.value = true
    function fail() {
      if (turn === generation) {
        stop()
        error.value = '无法试听这段原声，请检查素材后重试。'
      }
    }
    try {
      const prepared = await core('videoProject.previewMedia', {
        sessionId,
        assetId: row.assetId,
        kind: retryProxy ? 'playback' : 'source',
        ...(retryProxy ? { force: true } : {}),
      })
      if (turn !== generation) return
      const target = editingMediaTarget(sessionId, prepared.path)
      if (!target) throw Error('missing media')
      const { url } =
        target.source === 'cache'
          ? await core('videoProject.cacheMediaUrl', {
              sessionId,
              handle: target.handle,
            })
          : await core('files.mediaUrl', target)
      if (turn !== generation) return
      const el = new Audio()
      player = el
      let end = row.sourceEnd,
        positioned = false,
        started = false
      const atEnd = () => {
        if (turn === generation && el.currentTime >= end - 0.01) {
          stop()
          return true
        }
        return false
      }
      function checkEnd() {
        if (timer !== undefined) clearTimeout(timer)
        if (turn !== generation || atEnd()) return
        timer = setTimeout(
          checkEnd,
          Math.max(
            12,
            ((end - el.currentTime) * 1000) /
              Math.max(el.playbackRate || 1, 0.1),
          ),
        )
      }
      function playWhenPositioned() {
        if (
          turn !== generation ||
          !positioned ||
          started ||
          el.seeking ||
          Math.abs(el.currentTime - row.sourceStart) > 0.08
        )
          return
        started = true
        loading.value = false
        void el
          .play()
          .then(() => {
            if (turn === generation) checkEnd()
          })
          .catch(fail)
      }
      el.onloadedmetadata = () => {
        if (turn !== generation) return
        end = Number.isFinite(el.duration)
          ? Math.min(row.sourceEnd, el.duration)
          : row.sourceEnd
        if (end <= row.sourceStart || row.sourceStart < 0) {
          fail()
          return
        }
        positioned = true
        el.currentTime = row.sourceStart
        if (!el.seeking) playWhenPositioned()
      }
      el.onseeked = playWhenPositioned
      el.oncanplay = playWhenPositioned
      el.ontimeupdate = atEnd
      el.onplaying = checkEnd
      el.onended = stop
      el.onerror = () => {
        if (turn !== generation) return
        if (retryProxy) {
          fail()
          return
        }
        void toggle(row, true)
      }
      el.preload = 'metadata'
      el.src = url
      el.load()
    } catch {
      fail()
    }
  }
  watch(session, () => {
    stop()
    error.value = ''
  })
  onBeforeUnmount(stop)
  onDeactivated(stop)
  return { active, error, loading, key, toggle, stop }
}
