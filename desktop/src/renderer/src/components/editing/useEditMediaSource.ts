import { onBeforeUnmount, ref, watch } from 'vue'
import type { VideoAsset } from '@emperor/core/editing'
import { invokeCore } from '../../api/backend'

type Target = {
  sessionId: string
  asset: VideoAsset
  posterTime?: number
  posterEnd?: number
  height?: 540 | 720 | 1080
}
type Kind = 'poster' | 'playback'
type Prepared = { path: string; proxy: boolean }
const preparing = new Map<string, Promise<Prepared>>()
const recentProxies = new Map<string, string>()

function sourceKey({ sessionId, asset, height }: Target) {
  return JSON.stringify([
    sessionId,
    asset.id,
    asset.path,
    asset.linkedSource,
    asset.duration,
    asset.width,
    asset.height,
    height,
  ])
}

function prepare(target: Target, kind: Kind, force: boolean) {
  const { asset, sessionId } = target
  const key = JSON.stringify([
    sessionId,
    asset.id,
    asset.path,
    asset.linkedSource,
    kind,
    force,
    target.posterTime,
    target.posterEnd,
    target.height,
  ])
  let pending = preparing.get(key)
  if (!pending) {
    pending = invokeCore('videoProject.previewMedia', {
      sessionId,
      assetId: asset.id,
      kind,
      force,
      ...(target.height !== undefined ? { height: target.height } : {}),
      ...(target.posterEnd !== undefined
        ? { posterEnd: target.posterEnd }
        : {}),
      ...(target.posterTime !== undefined
        ? { posterTime: target.posterTime }
        : {}),
    })
    preparing.set(key, pending)
    void pending.finally(() => preparing.delete(key)).catch(() => undefined)
  }
  return pending
}

const COLD_PROXY_CHECK_WAIT_MS = 250

function needsProxyCheckFirst(asset: VideoAsset): boolean {
  if (asset.kind !== 'video') return false
  const lower = asset.path.toLowerCase()
  const nonMp4 = !lower.endsWith('.mp4')
  const highRes = Math.max(asset.width ?? 0, asset.height ?? 0) > 1920
  return nonMp4 || highRes
}

export function useEditMediaSource(
  target: () => Target | null,
  kind: Kind,
  preserveCurrentPlayback: () => boolean = () => false,
) {
  const path = ref('')
  const pending = ref(false)
  const failure = ref('')
  const isProxy = ref(false)
  let generation = 0
  let forced = false
  let preparedPath = ''
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null

  function clearFallbackTimer(): void {
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer)
      fallbackTimer = null
    }
  }

  async function load(force = false, keepCurrent = false) {
    const current = target()
    const version = ++generation
    clearFallbackTimer()
    if (!keepCurrent) path.value = ''
    preparedPath = ''
    failure.value = ''
    pending.value = false
    if (!current) {
      isProxy.value = false
      return
    }
    if (
      current.asset.kind !== 'video' &&
      !(
        kind === 'poster' &&
        current.asset.kind === 'audio' &&
        current.posterTime !== undefined
      )
    ) {
      isProxy.value = false
      path.value = current.asset.path
      return
    }
    const key = sourceKey(current)
    const deferRawFallback =
      kind === 'playback' && !force && needsProxyCheckFirst(current.asset)
    if (kind === 'playback' && !force && !keepCurrent) {
      const recent = recentProxies.get(key)
      if (recent) {
        isProxy.value = true
        path.value = recent
      } else if (deferRawFallback) {
        isProxy.value = false
        // Wait briefly for disk-cached proxy resolution before feeding a multi-GB
        // raw MOV/4K source to <video> on cold open.
        fallbackTimer = setTimeout(() => {
          fallbackTimer = null
          if (version === generation && !path.value)
            path.value = current.asset.path
        }, COLD_PROXY_CHECK_WAIT_MS)
      } else {
        isProxy.value = false
        path.value = current.asset.path
      }
    }
    pending.value = true
    try {
      const result = await prepare(current, kind, force)
      if (version !== generation) return
      clearFallbackTimer()
      if (kind === 'playback' && result.proxy) {
        if (recentProxies.size >= 64)
          recentProxies.delete(recentProxies.keys().next().value!)
        recentProxies.set(key, result.path)
      }
      if (version !== generation) return
      const canDeferSwap =
        kind === 'playback' &&
        !force &&
        result.proxy &&
        Boolean(path.value) &&
        preserveCurrentPlayback()
      if (canDeferSwap) {
        preparedPath = result.path
      } else {
        isProxy.value = result.proxy
        path.value = result.path
      }
    } catch (error) {
      if (version !== generation) return
      clearFallbackTimer()
      if (kind === 'playback' && !force) {
        recentProxies.delete(key)
        if (!keepCurrent) {
          isProxy.value = false
          path.value = current.asset.path
        }
      } else {
        failure.value = error instanceof Error ? error.message : String(error)
      }
    } finally {
      if (version === generation) {
        clearFallbackTimer()
        pending.value = false
      }
    }
  }

  function recover(): boolean {
    const current = target()
    if (kind !== 'playback' || forced || current?.asset.kind !== 'video')
      return false
    forced = true
    if (preparedPath) {
      isProxy.value = true
      path.value = preparedPath
      preparedPath = ''
      return true
    }
    // Re-prepare / re-verify proxy rather than downgrading a heavy 4K/HEVC asset
    // back to its unplayable raw original.
    recentProxies.delete(sourceKey(current))
    void load(true)
    return true
  }

  function reload(): void {
    const current = target()
    forced = false
    preparedPath = ''
    isProxy.value = false
    if (current) recentProxies.delete(sourceKey(current))
    void load(false)
  }

  watch(
    () => {
      const current = target()
      return current
        ? JSON.stringify([
            current.sessionId,
            current.asset.id,
            current.asset.kind,
            current.asset.path,
            current.asset.linkedSource,
            current.asset.width,
            current.asset.height,
            current.posterTime,
            current.posterEnd,
          ])
        : ''
    },
    () => {
      forced = false
      isProxy.value = false
      void load()
    },
    { immediate: true },
  )
  watch(
    () => target()?.height,
    () => {
      forced = false
      void load(false, Boolean(path.value))
    },
  )
  watch(preserveCurrentPlayback, (preserve) => {
    if (preserve || !preparedPath) return
    isProxy.value = true
    path.value = preparedPath
    preparedPath = ''
  })
  onBeforeUnmount(() => {
    clearFallbackTimer()
    generation++
  })
  return { path, pending, failure, isProxy, recover, reload }
}
