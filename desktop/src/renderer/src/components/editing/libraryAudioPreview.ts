import { shallowReactive } from 'vue'
import { core } from '../../api/http'

// A list row can play while the inspector is hidden. Both surfaces follow the
// same original's transport, even when the user switches between them.
export const libraryAudio = shallowReactive({
  id: '',
  player: null as HTMLMediaElement | null,
  token: null as symbol | null,
  position: 0,
  finished: false,
})

export function waveformBars(peaks: readonly number[], count: number) {
  const result = []
  const buckets = Math.min(count, peaks.length)
  for (let index = 0; index < buckets; index++) {
    const start = Math.floor((index * peaks.length) / buckets)
    const end = Math.floor(((index + 1) * peaks.length) / buckets)
    let peak = 0
    for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(peaks[i]!))
    result.push(peak)
  }
  const max = Math.max(0.001, ...result)
  return result.map((v) => Math.max(2, Math.sqrt(v / max) * 94))
}

const waveformCache = new Map<string, Promise<number[]>>()
let decodeQueue = Promise.resolve()

// Resource IDs are content hashes. Rows and the inspector share an in-flight
// request, and the queue limits background FFmpeg processes during scrolling.
export function originalWaveform(id: string) {
  const existing = waveformCache.get(id)
  if (existing) return existing
  const job = decodeQueue.then(() =>
    core('resourceLibrary.waveform', { resourceId: id }),
  )
  function forget() {
    if (waveformCache.get(id) === job) waveformCache.delete(id)
  }
  decodeQueue = job.then((peaks) => {
    if (!peaks?.length) forget()
  }, forget)
  waveformCache.set(id, job)
  if (waveformCache.size > 256)
    waveformCache.delete(waveformCache.keys().next().value!)
  return job
}
