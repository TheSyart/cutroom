import { shallowRef } from 'vue'

/** The thumbnail painter serializes screenshots. Keep stale/offscreen work on
 * this side of IPC and let a visible poster or zoom jump ahead of playback. */
interface Pending {
  priority: number
  run: () => Promise<void>
}

const pending: Pending[] = []
let running = 0
const limit = 2
export const enlargedMotionCard = shallowRef<symbol>()

function drain() {
  while (running < limit && pending.length) {
    const job = pending.shift()!
    running++
    void job.run().finally(() => {
      running--
      drain()
    })
  }
}

export function queueMotionCardFrame(
  priority: number,
  active: () => boolean,
  render: () => string | Promise<string>,
): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    pending.push({
      priority,
      async run() {
        try {
          resolve(active() ? await render() : undefined)
        } catch (error) {
          reject(error)
        }
      },
    })
    pending.sort((a, b) => a.priority - b.priority)
    queueMicrotask(drain)
  })
}
