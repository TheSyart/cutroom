import { createHash } from 'node:crypto'
import { EmperorError } from '../errors'
import {
  narrationTakeSchema,
  shortenPausesSchema,
  type PauseRequest,
} from './narration-take'
import type { VideoAsset } from './types'

function invalid(message: string): never {
  throw new EmperorError(message, 'invalid_generated_audio')
}

// Vendor speech is normalized to PCM16 WAV. Walk chunks, including odd-sized metadata,
// and copy sample frames directly so the untouched words stay byte-for-byte identical.
function readPcm(source: Buffer) {
  if (
    source.length < 44 ||
    source.toString('ascii', 0, 4) !== 'RIFF' ||
    source.toString('ascii', 8, 12) !== 'WAVE' ||
    source.readUInt32LE(4) !== source.length - 8
  )
    invalid('需要完整的 PCM WAV 原录音。')
  let rate = 0,
    channels = 0,
    pcm: Buffer | undefined
  for (let pos = 12; pos < source.length;) {
    if (pos + 8 > source.length) invalid('WAV 分块不完整。')
    const key = source.toString('ascii', pos, pos + 4),
      bytes = source.readUInt32LE(pos + 4),
      p = pos + 8
    if (p + bytes + (bytes % 2) > source.length) invalid('WAV 分块长度异常。')
    if (key === 'fmt ') {
      if (
        rate ||
        bytes < 16 ||
        source.readUInt16LE(p) !== 1 ||
        source.readUInt16LE(p + 14) !== 16
      )
        invalid('仅支持 16 位 PCM WAV 配音。')
      channels = source.readUInt16LE(p + 2)
      rate = source.readUInt32LE(p + 4)
      if (
        ![1, 2].includes(channels) ||
        rate < 8000 ||
        rate > 96000 ||
        source.readUInt16LE(p + 12) !== channels * 2 ||
        source.readUInt32LE(p + 8) !== rate * channels * 2
      )
        invalid('无效的声道或采样格式。')
    }
    if (key === 'data') {
      if (pcm) invalid('重复的 WAV 数据块。')
      pcm = source.subarray(p, p + bytes)
    }
    pos = p + bytes + (bytes % 2)
  }
  if (!rate || !pcm?.length || pcm.length % (channels * 2))
    invalid('找不到有效的 PCM 采样。')
  return { rate, channels, pcm }
}
function header(rate: number, channels: number, length: number) {
  const out = Buffer.alloc(44)
  out.write('RIFF')
  out.writeUInt32LE(length + 36, 4)
  out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(channels, 22)
  out.writeUInt32LE(rate, 24)
  out.writeUInt32LE(2 * channels * rate, 28)
  out.writeUInt16LE(2 * channels, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(length, 40)
  return out
}

export function shortenNarrationPauses(
  asset: VideoAsset,
  text: string,
  request: PauseRequest,
  source: Buffer,
) {
  const { assetId, removals } = shortenPausesSchema.parse(request)
  const origin = asset.origin,
    take = asset.narrationTake
  if (
    asset.id !== assetId ||
    asset.kind !== 'audio' ||
    origin?.kind !== 'generated' ||
    origin.operation !== 'synthesizeSpeech' ||
    !origin.sha256 ||
    !take ||
    take.text !== text
  )
    invalid('请使用该工程内原词一致、有生成回执的配音。')
  if (createHash('sha256').update(source).digest('hex') !== origin.sha256)
    invalid('原录音与生成回执不符。')
  const words = take.wordTimestamps
  if (take.timestampStatus !== 'word_timestamps' || !words?.length)
    invalid('缺少词级时间，不能据此删停顿。请保留原录音并实听标注。')
  const { rate, channels, pcm } = readPcm(source)
  const frameSize = channels * 2,
    total = pcm.length / frameSize
  const fadeFrames = Math.round(rate * 0.004)
  const pad = Math.ceil(rate * 0.025) + fadeFrames
  const frames = (t: number) => Math.round(t * rate)
  const seconds = (f: number) => f / rate
  if (
    words.some(
      (w, i) =>
        w.endSec <= w.startSec ||
        frames(w.endSec) > total + 1 ||
        (i > 0 && w.startSec < words[i - 1]!.startSec),
    )
  )
    invalid('词级时间与音频不匹配。')
  let removedFrames = 0,
    last = 0
  const cuts = removals.map((r) => {
    const a = frames(r.startSec),
      b = frames(r.endSec)
    if (a < last + 2 * fadeFrames || b <= a || b > total)
      invalid('请按原录音时间顺序指定互不重叠的停顿区间。')
    let before = false,
      after = false
    for (const w of words) {
      if (frames(w.endSec) <= a - pad) before = true
      else if (frames(w.startSec) >= b + pad) after = true
      else invalid('删减范围靠近或跨越了读词，请保留字头字尾。')
    }
    if (!before || !after) invalid('只允许缩短两个词之间的停顿。')
    // Guard against misaligned timestamps. This does not certify that a breath is expendable.
    for (
      let i = (a - fadeFrames) * frameSize;
      i < (b + fadeFrames) * frameSize;
      i += 2
    ) {
      if (Math.abs(pcm.readInt16LE(i)) > 584)
        invalid('所选区间有明显声音，请复听并缩小范围。')
    }
    removedFrames += b - a
    last = b
    return { a, b }
  })
  const out = Buffer.alloc((total - removedFrames) * frameSize)
  let read = 0,
    write = 0
  for (const { a, b } of cuts) {
    write += pcm.copy(out, write, read, a * frameSize)
    read = b * frameSize
  }
  pcm.copy(out, write, read)
  let shift = 0
  for (const { a, b } of cuts) {
    const join = a - shift
    for (let i = 0; i < fadeFrames; i++) {
      const gain = 0.5 - 0.5 * Math.cos((Math.PI * i) / (fadeFrames - 1))
      for (const frame of [join - 1 - i, join + i])
        for (let ch = 0; ch < channels; ch++) {
          const n = frame * frameSize + ch * 2
          out.writeInt16LE(Math.round(out.readInt16LE(n) * gain), n)
        }
    }
    shift += b - a
  }
  const wordTimestamps = words.map((w) => {
    const skip = cuts.reduce(
      (n, { a, b }) => n + (b <= frames(w.startSec) ? b - a : 0),
      0,
    )
    return {
      ...w,
      startSec: w.startSec - seconds(skip),
      endSec: w.endSec - seconds(skip),
    }
  })
  return {
    wav: Buffer.concat([header(rate, channels, out.length), out]),
    duration: seconds(total - removedFrames),
    narrationTake: narrationTakeSchema.parse({
      ...take,
      wordTimestamps,
      edit: {
        sourceAssetId: assetId,
        sourceSha256: origin.sha256,
        sampleRate: rate,
        fadeFrames,
        removedFrames,
        removals: cuts.map(({ a, b }) => ({
          startSec: seconds(a),
          endSec: seconds(b),
        })),
      },
    }),
  }
}
