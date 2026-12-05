import { onBeforeUnmount, onMounted, ref } from 'vue'
import { core } from '../../../api/http'
import type { PlatformLogin, PlatformScan } from './platformPresentation'
import { errorCode, errorText } from './errors'

type Stage = 'cancelled' | 'denied' | 'expired'

/** Narrow the wire login result without trusting optional payload fields. */
function pendingScan(result: PlatformLogin): PlatformScan | null {
  if (result.state !== 'pending') return null
  const { loginId, expiresAt, nextPollAt, qrImage } = result
  if (
    typeof loginId !== 'string' ||
    typeof expiresAt !== 'number' ||
    typeof nextPollAt !== 'number' ||
    typeof qrImage !== 'string'
  )
    return null
  return { state: 'pending', loginId, expiresAt, nextPollAt, qrImage }
}

/**
 * One platform's local QR authorization. Core serializes login commands; the
 * owner id keeps a cancelled or replaced QR from changing this card.
 */
export function usePlatformConnection(
  platformId: () => string,
  onConnected?: () => void,
) {
  const stage = ref<Stage>()
  const scan = ref<PlatformScan>()
  const busy = ref(false)
  const checking = ref(false)
  const error = ref('')
  let live = true
  let owner: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function stopTimer() {
    clearTimeout(timer)
    timer = undefined
  }
  function schedule(id: string, next: number) {
    stopTimer()
    timer = setTimeout(() => void poll(id), Math.max(0, next - Date.now()))
  }
  async function receive(id: string, result: PlatformLogin) {
    if (owner !== id || !live) return
    const pending = pendingScan(result)
    if (result.state === 'pending') {
      if (
        !pending ||
        pending.loginId !== id ||
        !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(pending.qrImage)
      ) {
        cancel()
        error.value = '无法读取此次登录的本机二维码。'
        return
      }
      scan.value = pending
      schedule(id, Math.min(pending.nextPollAt, pending.expiresAt))
      return
    }
    stopTimer()
    owner = undefined
    scan.value = undefined
    busy.value = false
    if (result.state === 'connected') onConnected?.()
    else stage.value = result.state
  }
  async function poll(id = owner) {
    if (!id || owner !== id || checking.value || !scan.value) return
    checking.value = true
    stopTimer()
    error.value = ''
    try {
      await receive(
        id,
        await core('platform.completeLogin', {
          platform: platformId(),
          loginId: id,
        }),
      )
    } catch (cause) {
      if (live && owner === id) {
        const code = errorCode(cause)
        if (
          (code === 'douyin_network' || code === 'platform_network') &&
          Date.now() < scan.value.expiresAt
        )
          schedule(id, Math.min(Date.now() + 5000, scan.value.expiresAt))
        else cancel()
        error.value = errorText(cause)
      }
    } finally {
      if (live && (!owner || owner === id)) checking.value = false
    }
  }
  async function begin() {
    if (busy.value || owner) return
    owner = crypto.randomUUID()
    const id = owner
    busy.value = true
    stage.value = undefined
    error.value = ''
    try {
      await receive(
        id,
        await core('platform.beginLogin', {
          platform: platformId(),
          loginId: id,
        }),
      )
    } catch (cause) {
      if (live && owner === id) {
        owner = undefined
        error.value = errorText(cause)
      }
    } finally {
      if (live && (!owner || owner === id)) busy.value = false
    }
  }
  function cancel() {
    const id = owner
    stopTimer()
    owner = undefined
    scan.value = undefined
    checking.value = false
    busy.value = false
    error.value = ''
    stage.value = 'cancelled'
    // Core serializes commands; this also cancels a still-pending begin call.
    if (id)
      void core('platform.cancelLogin', {
        platform: platformId(),
        loginId: id,
      }).catch(() => undefined)
  }
  function cancelOwnedScan() {
    if (owner) cancel()
  }
  onMounted(() => {
    window.addEventListener('pagehide', cancelOwnedScan)
  })
  onBeforeUnmount(() => {
    live = false
    window.removeEventListener('pagehide', cancelOwnedScan)
    cancelOwnedScan()
  })
  return {
    stage,
    scan,
    busy,
    checking,
    error,
    begin,
    poll,
    cancel,
  }
}
