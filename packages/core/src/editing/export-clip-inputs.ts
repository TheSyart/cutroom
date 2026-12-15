import { extname } from 'node:path'
import type { VideoAsset, VideoClip } from './types'
import { firstOutputFrame, MOTION_AUTHOR_FPS } from './timebase'

interface ClipInput {
  clip: VideoClip
  kind: VideoAsset['kind']
  path: string
  duration: number
  audible: boolean
}

const time = (value: number) => value.toFixed(6)
const fileInput = (path: string) => [
  '-protocol_whitelist',
  'file,pipe',
  '-i',
  path,
]

// A split can buffer decoded frames when tracks request them out of source order.
// Bound both the number of branches and their source-time window. Distant shots
// still get accurate input seeks, without decoding the intervening film.
const maxBranches = 8
const maxWindowSeconds = 8
const maxGapSeconds = 0.5

function collectGroups(sources: ClipInput[]): number[][] {
  const groups: number[][] = []
  const recordings = new Map<string, number[]>()
  for (const [index, source] of sources.entries()) {
    // MOV/MP4 track timescales are integer ticks per second. An integer-second
    // seek anchor preserves native timestamp rounding for every branch.
    // atempo chooses waveform alignments from decoded samples. AAC preroll from
    // a different seek anchor can change its alignment even at the same PTS.
    if (
      source.kind !== 'video' ||
      (source.audible && source.clip.speed !== 1) ||
      !/\.(mp4|mov|m4v)$/i.test(source.path)
    ) {
      groups.push([index])
      continue
    }
    const recording = recordings.get(source.path)
    if (recording) recording.push(index)
    else recordings.set(source.path, [index])
  }
  for (const indices of recordings.values()) {
    indices.sort(
      (a, b) => sources[a]!.clip.sourceIn - sources[b]!.clip.sourceIn,
    )
    let group: number[] = []
    let anchor = 0
    let end = 0
    for (const index of indices) {
      const { sourceIn, sourceOut } = sources[index]!.clip
      if (
        !group.length ||
        group.length >= maxBranches ||
        sourceIn - end > maxGapSeconds ||
        Math.max(end, sourceOut) - anchor > maxWindowSeconds
      ) {
        group = []
        groups.push(group)
        anchor = Math.floor(sourceIn)
        end = sourceOut
      }
      group.push(index)
      end = Math.max(end, sourceOut)
    }
  }
  return groups
}

// A common integer clock for 24/25/30/48/50/60 and 90 kHz sources. Rounding
// 24 fps to microseconds first can move an exact 60 fps boundary by a frame.
const ticks = 720_000
export function videoRetimeFilter(
  clip: VideoClip,
  fps: number,
  offset?: number,
) {
  if (offset === undefined)
    return `settb=AVTB,setpts=(PTS-STARTPTS)/${clip.speed},fps=${fps}:eof_action=pass`
  const phase =
    firstOutputFrame(clip.timelineStart, fps) / fps - clip.timelineStart
  // Keep the last source picture whose PTS is at or before each sample.
  return `settb=1/${ticks},setpts=round((PTS-${Math.round(offset * ticks)})/${clip.speed}-${Math.round(phase * ticks)}),fps=${fps}:start_time=0:round=up:eof_action=pass`
}

/** Logical clip labels stay in track order, independent of demuxer/input order. */
export function buildClipInputs(sources: ClipInput[], fps: number) {
  const args: string[] = []
  const filters: string[] = []
  const streams = sources.map(() => ({
    video: '',
    audio: '',
    offset: undefined as number | undefined,
  }))
  const groups = collectGroups(sources)
  const concurrentVideos = groups.filter(
    (indices) => sources[indices[0]!]!.kind === 'video',
  ).length
  for (const [input, indices] of groups.entries()) {
    const source = sources[indices[0]!]!
    // FFmpeg otherwise allocates a frame-thread pool per independent decoder.
    if (source.kind === 'video' && concurrentVideos >= 8)
      args.push('-threads:v', '1')
    // Preserve the original seek/rounding convention on legacy exports.
    // Otherwise pre-roll video from a whole second and keep the in-point's
    // phase. Audio is still trimmed at the exact requested source position.
    const native = source.kind === 'video' && fps > MOTION_AUTHOR_FPS
    if (indices.length === 1 && !native) {
      if (source.kind === 'image') {
        if (extname(source.path).toLowerCase() === '.gif')
          args.push('-stream_loop', '-1')
        else
          args.push(
            '-framerate',
            String(fps),
            '-f',
            'image2',
            '-pattern_type',
            'none',
            '-loop',
            '1',
          )
        args.push('-t', time(source.duration))
      } else {
        args.push(
          '-ss',
          time(source.clip.sourceIn),
          '-t',
          time(source.clip.sourceOut - source.clip.sourceIn),
        )
      }
      args.push(...fileInput(source.path))
      streams[indices[0]!] = {
        video: `[${input}:v]`,
        audio: `[${input}:a:0]`,
        offset: undefined,
      }
      continue
    }

    const anchor = Math.floor(source.clip.sourceIn)
    args.push('-ss', time(anchor), ...fileInput(source.path))
    for (const medium of ['video', 'audio'] as const) {
      const video = medium === 'video'
      const used = video ? indices : indices.filter((i) => sources[i]!.audible)
      if (!used.length) continue
      const split = video ? 'split' : 'asplit'
      const trim = video ? 'trim' : 'atrim'
      const inputStream = video ? `[${input}:v]` : `[${input}:a:0]`
      const branches = used.map((i) => `[raw${medium}${i}]`)
      if (used.length > 1)
        filters.push(
          `${inputStream}${split}=${used.length}${branches.join('')}`,
        )
      for (const [branch, index] of used.entries()) {
        const { sourceIn, sourceOut } = sources[index]!.clip
        const result = `[src${medium}${index}]`
        if (native && video) {
          streams[index]!.offset = sourceIn - anchor
          filters.push(
            `${used.length > 1 ? branches[branch] : inputStream}trim=start=${time(Math.max(0, sourceIn - anchor - 1))}:end=${time(sourceOut - anchor)}${result}`,
          )
          streams[index]!.video = result
          continue
        }
        // Accurate input seeking discards frames before the start and measures
        // -t from the first retained frame. A single trim(start,end) loses the
        // final sampled frame if a VFR gap straddles the requested in point.
        filters.push(
          `${used.length > 1 ? branches[branch] : inputStream}${trim}=start=${time(sourceIn - anchor)},${trim}=duration=${time(sourceOut - sourceIn)}${result}`,
        )
        streams[index]![medium] = result
      }
    }
  }
  return { args, filters, streams, count: groups.length }
}
