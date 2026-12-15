import { frameClock } from '../analysis/frame-clock'
import { runMedia, streamInput, strictDecode } from '../analysis/media-process'
import { width, height, cells, bands, type Trace } from '../review/rehearsal'
export async function measureRehearsal(
  ffmpeg: string,
  file: string,
  signal?: AbortSignal,
): Promise<Trace> {
  let previous: Buffer | undefined
  let image: Buffer = Buffer.alloc(width * height)
  let written = 0
  const stats: Float32Array[] = []
  // Per-frame marginal histograms avoid retaining a second copy of the video.
  const movement: Uint8Array[] = []
  function frame() {
    if (stats.length >= 24000) throw Error('Pilot exceeds analysis limit')
    const row = new Float32Array(cells * 2)
    for (let y = 1; y < height; y++) {
      for (let x = 1; x < width; x++) {
        const i = y * width + x,
          pixel = image[i]!
        const j = Math.floor(y / 6) * 8 + Math.floor(x / 8)
        const edge =
          Math.abs(pixel - image[i - 1]!) + Math.abs(pixel - image[i - width]!)
        row[j] = row[j]! + Math.max(0, edge - 8)
        if (previous)
          row[j + cells] =
            row[j + cells]! + Math.max(0, Math.abs(pixel - previous[i]!) - 5)
      }
    }
    const histogram = new Uint8Array(width + height)
    if (previous)
      for (let i = 0; i < image.length; i++) {
        if (Math.abs(image[i]! - previous[i]!) <= 12) continue
        histogram[i % width]!++
        histogram[width + Math.floor(i / width)]!++
      }
    movement.push(histogram)
    stats.push(row)
    const spare = previous
    previous = image
    image = spare ?? Buffer.alloc(width * height)
    written = 0
  }
  const stamps: number[] = []
  let ordered = true
  await runMedia(
    ffmpeg,
    [
      ...strictDecode,
      '-v',
      'info',
      '-nostats',
      ...streamInput(file),
      '-map',
      '0:V:0',
      '-an',
      '-vf',
      `scale=${width}:${height}:flags=area,format=gray,settb=AVTB,showinfo=checksum=0`,
      '-fps_mode',
      'passthrough',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    {
      signal,
      timeoutMs: 90000,
      onDiagnosticLine(line) {
        const stamp = frameClock(line)
        if (!stamp || !ordered) return
        if (
          stamp.index !== stamps.length ||
          !Number.isSafeInteger(stamp.ptsUs) ||
          stamp.ptsUs <= (stamps.at(-1) ?? -Infinity)
        ) {
          ordered = false
          return
        }
        stamps.push(stamp.ptsUs)
      },
      onChunk(chunk, stream) {
        if (stream !== 'stdout') return
        for (let i = 0; i < chunk.length;) {
          const n = chunk.copy(image, written, i, i + image.length - written)
          written += n
          i += n
          if (written === image.length) frame()
        }
      },
    },
  )
  if (written || !stats.length) throw Error('Incomplete pilot')
  const timed = ordered && stamps.length === stats.length
  const seconds = (i: number) => (stamps[i]! - stamps[0]!) / 1e6
  function summarize(offset: number) {
    const totals = new Float64Array(cells * bands)
    for (const [i, row] of stats.entries()) {
      const base = Math.floor((i * bands) / stats.length) * cells
      for (let c = 0; c < cells; c++)
        totals[base + c] = totals[base + c]! + row[c + offset]!
    }
    const peak = Math.max(1, ...totals)
    return Array.from(totals, (v) => Math.round((255 * v) / peak))
  }
  const motion = Array.from({ length: bands }, (_, index) => {
    const firstFrame = Math.ceil((index * stats.length) / bands)
    const end = Math.ceil(((index + 1) * stats.length) / bands)
    const frames = end - firstFrame
    const totals = new Uint32Array(width + height)
    let sum = 0,
      peakFrame = 0,
      peak = 0,
      activeFrames = 0
    for (let i = firstFrame; i < end; i++) {
      const h = movement[i]!
      let count = 0
      for (let j = 0; j < width; j++) count += h[j]!
      if (count < 3) continue
      for (let j = 0; j < h.length; j++) totals[j]! += h[j]!
      activeFrames++
      sum += count
      if (count > peak) {
        peak = count
        peakFrame = i
      }
    }
    function boundsOf(axis: Uint32Array) {
      let low = 0,
        high = axis.length - 1,
        skip = Math.floor(sum / 20)
      while (low < high && skip >= axis[low]!) skip -= axis[low++]!
      skip = Math.floor(sum / 20)
      while (low < high && skip >= axis[high]!) skip -= axis[high--]!
      return [low / axis.length, (high - low + 1) / axis.length] as const
    }
    const [x, w] = boundsOf(totals.subarray(0, width))
    const [y, h] = boundsOf(totals.subarray(width))
    return {
      firstFrame,
      ...(timed && frames
        ? {
            startSeconds: seconds(firstFrame),
            ...(peak ? { peakSeconds: seconds(peakFrame) } : {}),
          }
        : {}),
      frames,
      activeFrames,
      meanChanged: sum / (Math.max(1, frames) * width * height),
      peakChanged: peak / (width * height),
      ...(sum ? { bounds: { x, y, width: w, height: h } } : {}),
    }
  })
  return { edges: summarize(0), changes: summarize(cells), motion }
}
