import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { shortenNarrationPauses } from './narration-pauses'
import { recordNarrationTake, readNarrationTake } from './narration-record'
import type { VideoAsset } from './types'
const request = {
  assetId: 'source',
  removals: [
    { startSec: 0.32, endSec: 0.42 },
    { startSec: 0.71, endSec: 0.76 },
  ],
}
const text = '甲，乙，丙。'
function fixture(rate = 48000, channels = 1, loud = false) {
  const size = rate * 2 * channels,
    bytes = Buffer.alloc(54 + size)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(channels, 22)
  bytes.writeUInt32LE(rate, 24)
  bytes.writeUInt32LE(size, 28)
  bytes.writeUInt16LE(2 * channels, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('JUNK', 36)
  bytes.writeUInt32LE(1, 40)
  bytes.write('x', 44)
  bytes.write('data', 46)
  bytes.writeUInt32LE(size, 50)
  const wordTimestamps = [
    { text: '甲，', startSec: 0.08, endSec: 0.23 },
    { text: '乙，', startSec: 0.52, endSec: 0.62 },
    { text: '丙。', startSec: 0.84, endSec: 0.96 },
  ]
  for (let i = 0; i < rate; i++)
    for (let c = 0; c < channels; c++) {
      const voiced =
        loud ||
        wordTimestamps.some(
          (w) => w.startSec <= i / rate && i / rate <= w.endSec,
        )
      bytes.writeInt16LE(
        Math.round(Math.sin(0.1 * i + c) * (voiced ? 16000 : 154)),
        54 + 2 * (i * channels + c),
      )
    }
  const asset: VideoAsset = {
    id: 'source',
    kind: 'audio',
    duration: 1,
    width: null,
    height: null,
    path: 'assets/voice.wav',
    displayName: 'voice',
    origin: {
      kind: 'generated',
      provider: 'local',
      operation: 'synthesizeSpeech',
      sha256: createHash('sha256').update(bytes).digest('hex'),
    },
    narrationTake: recordNarrationTake(text, {
      effectiveVoice: 'N',
      wordTimestamps,
    }),
  }
  return { bytes, asset }
}
describe('local pause revision', () => {
  it.each([
    [48000, 1],
    [24000, 2],
    [44100, 1],
  ])('copies unchanged PCM at %i Hz in %i channel(s)', (rate, channels) => {
    const { bytes, asset } = fixture(rate, channels)
    const original = Buffer.from(bytes)
    const { wav, duration, narrationTake } = shortenNarrationPauses(
      asset,
      text,
      request,
      bytes,
    )
    expect(duration).toBe(0.85)
    expect(narrationTake.edit?.removedFrames).toBe(rate * 0.15)
    expect(wav.readUInt32LE(4)).toBe(wav.length - 8)
    expect(wav.readUInt32LE(40)).toBe(0.85 * rate * channels * 2)
    expect(bytes.equals(original)).toBe(true)
    const size = rate * channels * 2
    for (const [a, b, offset] of [
      [0, 0.3, 0],
      [0.44, 0.69, 0.1],
      [0.8, 1, 0.15],
    ] as const) {
      const first = Math.round(a * size),
        last = Math.round(b * size),
        shift = Math.round(offset * size)
      expect(
        bytes
          .subarray(54 + first, 54 + last)
          .equals(wav.subarray(44 + first - shift, 44 + last - shift)),
      ).toBe(true)
    }
    for (const ch of Array.from({ length: channels }, (_, i) => i)) {
      expect(wav.readInt16LE(44 + 0.32 * size + 2 * ch)).toBe(0)
      expect(wav.readInt16LE(44 + 0.32 * size - 2 * channels + 2 * ch)).toBe(0)
    }
    const out = narrationTake.wordTimestamps!
    expect(out[0]).toEqual(asset.narrationTake!.wordTimestamps![0])
    expect(out[1]!.startSec).toBeCloseTo(0.42)
    expect(out[2]!.endSec).toBeCloseTo(0.81)
    expect(readNarrationTake({ ...asset, narrationTake })).toMatchObject({
      text,
      listeningStatus: 'not_verified',
      wordTimestampsCount: 3,
    })
  })
  it('rejects speech, unordered cuts, audible material, fake receipts and missing timings', () => {
    const { asset, bytes } = fixture()
    for (const removals of [
      [{ startSec: 0.11, endSec: 0.2 }],
      [{ startSec: 0, endSec: 0.02 }],
      [{ startSec: 0.7, endSec: 0.6 }],
      [...request.removals].reverse(),
      [request.removals[0]!, request.removals[0]!],
    ])
      expect(() =>
        shortenNarrationPauses(asset, text, { ...request, removals }, bytes),
      ).toThrow()
    const loud = fixture(24000, 2, true)
    expect(() =>
      shortenNarrationPauses(loud.asset, text, request, loud.bytes),
    ).toThrow('明显声音')
    expect(() => shortenNarrationPauses(asset, '改词', request, bytes)).toThrow(
      '原词一致',
    )
    expect(() =>
      shortenNarrationPauses(asset, text, request, bytes.subarray(0, 64)),
    ).toThrow('回执')
    asset.narrationTake = recordNarrationTake(text, {
      voiceName: 'requested',
      effectiveVoice: null,
      timestampStatus: 'srt_subtitles',
    })
    expect(readNarrationTake(asset)).toMatchObject({
      timestampStatus: 'srt_subtitles',
      effectiveVoice: null,
    })
    expect(() => shortenNarrationPauses(asset, text, request, bytes)).toThrow(
      '词级时间',
    )
    delete asset.narrationTake
    expect(readNarrationTake(asset).timestampStatus).toBe('unavailable')
  })
})
