import { describe, expect, it } from 'vitest'
import { formatSrtTimestamp, serializeSubtitlesToSrt } from './srt'

describe('SRT subtitle serialization', () => {
  it('formats timestamps with millisecond carry and clamping', () => {
    expect(formatSrtTimestamp(-1)).toBe('00:00:00,000')
    expect(formatSrtTimestamp(0)).toBe('00:00:00,000')
    expect(formatSrtTimestamp(1.9999)).toBe('00:00:02,000')
    expect(formatSrtTimestamp(65.432)).toBe('00:01:05,432')
    expect(formatSrtTimestamp(3661.005)).toBe('01:01:01,005')
  })

  it('orders cues chronologically, trims text, and skips invalid cues', () => {
    const output = serializeSubtitlesToSrt([
      { id: 'c2', start: 4.5, end: 7.25, text: '第二句\r\n换行' },
      { id: 'c0', start: 2, end: 2, text: '无效零时长' },
      { id: 'c-empty', start: 3, end: 4, text: '   ' },
      { id: 'c1', start: 0.2, end: 2.1, text: '  开场白  ' },
    ])
    expect(output).toBe(
      [
        '1',
        '00:00:00,200 --> 00:00:02,100',
        '开场白',
        '',
        '2',
        '00:00:04,500 --> 00:00:07,250',
        '第二句',
        '换行',
        '',
      ].join('\n'),
    )
  })

  it('returns empty string when there are no valid cues', () => {
    expect(serializeSubtitlesToSrt([])).toBe('')
  })
})
