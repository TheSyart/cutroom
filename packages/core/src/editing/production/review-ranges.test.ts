import { expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findExecutable } from '../analysis/paths'
import {
  deniesMotion,
  stillRanges,
  contradictsStillness,
} from './review-checks'

it('scopes local holds and keeps invalid or global claims conservative', () => {
  const all = [{ start: 0, end: 20 }]
  expect(stillRanges('0.00s-2.37s画面静止，随后后移。', 0, 20)).toEqual([
    { start: 0, end: 2.37 },
  ])
  expect(stillRanges('5秒至6秒，画面完全静止。2–3秒画面静止', 0, 20)).toEqual([
    { start: 2, end: 3 },
    { start: 5, end: 6 },
  ])
  expect(stillRanges('0–0.8秒：固定侧视，背景米色；画面静止。', 0, 20)).toEqual(
    [{ start: 0, end: 0.8 }],
  )
  for (const s of [
    '0–0.8秒：固定侧视，随后画面静止。',
    '0–0.8秒：主体转动。画面静止。',
    '0–0.8秒：固定侧视，整段画面静止。',
    '5-6秒画面静止。全程静止',
    '3s-25s画面静止',
    '5秒到2秒画面静止',
    '画面完全静止',
    '0-1秒画面始终静止',
  ])
    expect(stillRanges(s, 0, 20)).toEqual(all)
  expect(stillRanges('画面逐渐变化', 0, 20)).toEqual([])
})
const ffmpeg = findExecutable('ffmpeg')
it.runIf(ffmpeg)(
  'compares motion in the claimed interval against a real movie with a later cut',
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'motion-hold-'))
    try {
      const path = join(dir, 'hold.mp4')
      execFileSync(ffmpeg!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=black:s=128x72:r=30:d=1',
        '-f',
        'lavfi',
        '-i',
        'color=white:s=128x72:r=30:d=1',
        '-filter_complex',
        '[0:v][1:v]concat=n=2:v=1:a=0',
        '-c:v',
        'libx264',
        path,
      ])
      const check = (s: string) =>
        contradictsStillness(
          ffmpeg!,
          path,
          s,
          0,
          2,
          new AbortController().signal,
        )
      expect(await check('0-0.9秒画面静止，随后切换。')).toBe(false)
      expect(await check('0.5-1.5秒画面静止')).toBe(true)
      expect(await check('全程静止')).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
)

it('does not equate object or camera stillness with a static frame', () => {
  for (const text of [
    '镜头缓推近兼逆时针微旋（物体全程静止）',
    '机位全程静止，人物走动。',
    '主体本身没有明显变化，背景移动。',
  ]) {
    expect(deniesMotion(text)).toBe(false)
    expect(stillRanges(text, 0, 20)).toEqual([])
  }
  expect(deniesMotion('全程静止')).toBe(true)
  expect(deniesMotion('镜头没有变化。画面始终静止。')).toBe(true)
  expect(stillRanges('物体全程静止。5-6秒画面静止。', 0, 20)).toEqual([
    { start: 5, end: 6 },
  ])
})

it('keeps a directly scoped time interval for a static section before a cut', () => {
  expect(stillRanges('0.00s至3.00s画面全程静止纯红，4秒变蓝', 0, 9)).toEqual([
    { start: 0, end: 3 },
  ])
  expect(stillRanges('0.00s至3.00s画面全程静止纯红。全程静止。', 0, 9)).toEqual(
    [{ start: 0, end: 9 }],
  )
})
