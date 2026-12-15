import { it, expect } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { measureRehearsal } from './rehearsal'
import {
  motionReview,
  rehearsalHints,
  rehearsalSchema,
} from '../review/rehearsal'

it.runIf(spawnSync('ffmpeg', ['-version']).status === 0)(
  'uses complete pilot motion to flag a palette swap and keeps different intervals separate',
  async () => {
    const root = await mkdtemp(join(tmpdir(), 'rehearsal-'))
    async function take(id: string, colour: string, x: number) {
      const file = join(root, id + '.mp4')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        `color=s=128x72:r=24:d=1,drawbox=x=${x}:y=16:w=24:h=22:c=${colour}:t=fill:enable='between(n,3,16)'`,
        '-c:v',
        'libx264',
        file,
      ])
      const rehearsal = rehearsalSchema.parse(
        await measureRehearsal('ffmpeg', file),
      )
      return {
        versionId: id,
        pilotId: id,
        directionVersion: 2,
        locator: { start: 2, length: 1 },
        rehearsal,
      }
    }
    try {
      const a = await take('a', 'red', 12)
      const b = await take('b', 'yellow', 12)
      const c = await take('c', 'red', 94)
      const bands = motionReview([a])!.bands
      expect(bands.reduce((n, b) => n + b.frames, 0)).toBe(24)
      expect(bands.reduce((n, b) => n + b.activeFrames, 0)).toBe(2)
      expect(bands[0]).toEqual({
        firstFrame: 0,
        startSeconds: 0,
        frames: 3,
        activeFrames: 0,
        peakChanged: 0,
        meanChanged: 0,
      })
      expect(bands[1]!.bounds!.x).toBeCloseTo(12 / 128, 1)
      expect(bands[1]!.bounds!.width).toBeCloseTo(24 / 128, 1)
      expect(bands[1]!.peakSeconds).toBeCloseTo(0.125, 5)
      expect(bands[1]!.peakChanged).toBeGreaterThan(0.05)
      expect(motionReview([a, c])!.bands[1]!.bounds!.x).toBeGreaterThan(0.7)
      const { edges, changes } = b.rehearsal
      expect(
        motionReview([
          a,
          { ...b, rehearsal: rehearsalSchema.parse({ edges, changes }) },
        ]),
      ).toBeUndefined()
      expect(rehearsalHints([a, b, c])).toMatchObject([
        {
          versions: ['a', 'b'],
          observation: expect.stringContaining('运动区域'),
        },
      ])
      expect(rehearsalHints([a, { ...b, directionVersion: 3 }])).toEqual([])
      expect(
        rehearsalHints([a, { ...b, locator: { start: 3, length: 1 } }]),
      ).toEqual([])
      expect(rehearsalHints([a, c])).toEqual([])
      expect(rehearsalHints([a, { ...b, rehearsal: undefined }])).toEqual([])
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  },
)

it.runIf(spawnSync('ffmpeg', ['-version']).status === 0)(
  'locates a VFR exposure change at its actual presentation time',
  async () => {
    const root = await mkdtemp(join(tmpdir(), 'rehearsal-clock-'))
    try {
      const file = join(root, 'variable.mp4')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        "color=s=128x72:r=24:d=1,drawbox=c=white:t=fill:enable='gte(n,12)',setpts='if(gte(N,12),PTS+24,PTS)'",
        '-fps_mode',
        'passthrough',
        '-c:v',
        'libx264',
        file,
      ])
      const m = (await measureRehearsal('ffmpeg', file)).motion!
      expect(m[4]).toMatchObject({
        firstFrame: 12,
        frames: 3,
        startSeconds: 1.5,
        peakSeconds: 1.5,
        activeFrames: 1,
        peakChanged: 1,
      })
      expect(m[5]!.peakSeconds).toBeUndefined()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
)
