import { describe, expect, it } from 'vitest'
import { parseFfprobeJson } from './probe'

describe('parseFfprobeJson', () => {
  it('normalizes rotated portrait video, fps, audio, and duration', () => {
    const out = parseFfprobeJson(
      JSON.stringify({
        format: { duration: '12.345' },
        streams: [
          {
            codec_type: 'video',
            codec_name: 'hevc',
            avg_frame_rate: '60000/1001',
            width: 1920,
            height: 1080,
            side_data_list: [{ rotation: -90 }],
          },
          {
            codec_type: 'audio',
            codec_name: 'aac',
            duration: '12.320',
          },
        ],
      }),
    )
    expect(out).toEqual({
      duration: 12.345,
      width: 1080,
      height: 1920,
      hasVideo: true,
      hasAudio: true,
      fps: 59.94,
      videoCodec: 'hevc',
      audioCodec: 'aac',
    })
  })

  it('ignores attached_pic cover streams for audio-only files', () => {
    const out = parseFfprobeJson(
      JSON.stringify({
        format: { duration: '42.0' },
        streams: [
          {
            codec_type: 'video',
            codec_name: 'mjpeg',
            width: 600,
            height: 600,
            disposition: { attached_pic: 1 },
          },
          {
            codec_type: 'audio',
            codec_name: 'mp3',
          },
        ],
      }),
    )
    expect(out.hasVideo).toBe(false)
    expect(out.hasAudio).toBe(true)
    expect(out.audioCodec).toBe('mp3')
    expect(out.duration).toBe(42)
  })
})

it('recognizes complete SDR signal tags without treating an HDR or partial tag as SDR', () => {
  const picture = {
    codec_type: 'video',
    color_space: 'bt709',
    color_transfer: 'bt709',
    color_primaries: 'bt709',
  }
  const read = (fields: object) =>
    parseFfprobeJson(JSON.stringify({ streams: [{ ...picture, ...fields }] }))
  expect(read({}).rec709).toBe(true)
  expect(read({ color_transfer: 'smpte2084' }).rec709).toBeUndefined()
  expect(read({ color_primaries: undefined }).rec709).toBeUndefined()
})
