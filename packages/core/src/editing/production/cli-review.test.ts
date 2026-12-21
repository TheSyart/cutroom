import { windowedReview } from './windowed-review'
import { describe, it, expect, vi } from 'vitest'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cliRoute, cliReviewRoutes } from './cli-review'
import { reviewWindows, wavSlice } from './review-windows'
import { validateViewing } from '../review/panel'
import type { ReviewWindow } from './review-acp'
import { findExecutable } from '../analysis/paths'

it('never enables an external route by accident or assigns an AV calibration to a visual model', () => {
  try {
    for (const key of ['ANTIGRAVITY', 'CODEX'])
      vi.stubEnv('CUTROOM_' + key + '_REVIEW_MODEL', '')
    expect(cliReviewRoutes('/tmp')).toEqual([])
    vi.stubEnv('CUTROOM_ANTIGRAVITY_REVIEW_MODEL', 'foo')
    vi.stubEnv('CUTROOM_CODEX_REVIEW_MODEL', 'bar')
    vi.stubEnv('CUTROOM_ANTIGRAVITY_REVIEW_PIN', 'bar@' + 'a'.repeat(64))
    expect(cliReviewRoutes('/tmp')).toMatchObject([
      {
        recipient: 'antigravity-acp:foo',
        source: 'configured',
        audio: true,
        calibrations: [],
      },
      {
        recipient: 'codex-cli:bar',
        source: 'configured',
        audio: false,
        calibrations: [],
      },
    ])
    vi.stubEnv('CUTROOM_ANTIGRAVITY_REVIEW_PIN', 'foo@' + 'a'.repeat(64))
    expect(cliReviewRoutes('/tmp')[0]?.calibrations).toEqual([
      { model: 'foo', calibration: 'a'.repeat(64) },
    ])
  } finally {
    vi.unstubAllEnvs()
  }
})
it('uses real VFR timestamps with disjoint complete sample ranges and rejects broken clocks', () => {
  const pts = Array.from({ length: 151 }, (_, i) => i * 33333 + (i % 3) * 142)
  const w = reviewWindows(pts, 5.04, 80640)
  expect(w.map((x) => x.video.count)).toEqual([75, 75, 1])
  expect(w[1]?.video.start).toBe(pts[75]! / 1e6)
  expect(w.reduce((n, p) => n + p.audio!.count, 0)).toBe(80640)
  expect(w[1]!.audio!.first).toBe(w[0]!.audio!.count)
  expect(w[2]!.audio!.end).toBe(5.04)
  for (const a of [[], [1], [0, 0], [0, 2, 1], [0, 6000000]])
    expect(() => reviewWindows(a, 5)).toThrow()
  expect(() => reviewWindows(pts, 5.04, 80000)).toThrow()
  expect(() =>
    wavSlice(Buffer.alloc(64), 1, { first: 0, count: 1, start: 0, end: 1 }),
  ).toThrow()
})
const ffmpeg = findExecutable('ffmpeg')
describe.skipIf(!ffmpeg)(
  'CLI review receiver with real encoded media and deterministic test inference',
  () => {
    const calibration = 'b'.repeat(64)
    async function setup(
      run: (root: string, media: ReturnType<typeof fixture>) => Promise<void>,
    ) {
      const root = await mkdtemp(join(tmpdir(), 'cr-review-test-'))
      try {
        await run(root, fixture())
      } finally {
        await rm(root, { recursive: true, force: true })
      }
    }
    function fixture() {
      const encode = (args: string[]) =>
        execFileSync(ffmpeg!, [
          '-nostdin',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          ...args,
          'pipe:1',
        ])
      const video = encode([
        'testsrc2=size=160x90:rate=30:duration=3',
        '-an',
        '-c:v',
        'libx264',
        '-bf',
        '0',
        '-enc_time_base',
        '1:1000000',
        '-movflags',
        'frag_keyframe+empty_moov',
        '-f',
        'mp4',
      ])
      const audio = encode([
        'sine=frequency=600:duration=3:sample_rate=16000',
        '-f',
        'wav',
      ])
      audio.writeUInt32LE(audio.length - 8, 4)
      audio.writeUInt32LE(96000, audio.length - 96004)
      const hash = (data: Buffer) =>
        createHash('sha256').update(data).digest('hex')
      return [
        {
          kind: 'video' as const,
          data: video,
          mime: 'video/mp4',
          sha256: hash(video),
          units: 90,
        },
        {
          kind: 'audio' as const,
          data: audio,
          mime: 'audio/wav',
          sha256: hash(audio),
          units: 48000,
        },
      ]
    }
    const call = () => ({
      sessionId: randomUUID(),
      ffmpegPath: ffmpeg!,
      system: 'evaluate',
      brief: JSON.stringify({ start: 0, end: 3 }),
      signal: new AbortController().signal,
    })
    it('repairs host serialization without duplicating receipts or retrying unreadable media', async () =>
      setup(async (stateRoot, media) => {
        const frames: number[] = []
        let unreadable = false
        const infer = async (input: ReviewWindow) => {
          const n = input.frames.length
          frames.push(n)
          if (unreadable) return '{"unreadable":true}'
          if (frames.length === 1) return '{'
          if (n)
            return JSON.stringify({
              visibleFrames: n,
              audioReceived: true,
              video: 'moving pattern',
              audio: 'tone',
            })
          return frames.length === 4 ? '{}' : '{"summary":"original judgment"}'
        }
        const route = windowedReview({
          stateRoot,
          model: 'test',
          recipient: 'host',
          av: true,
          hostSession: randomUUID(),
          maxCostUsd: 0,
          infer,
        })
        const result = await route.send({
          ...call(),
          media,
          formatErrors: (x) =>
            (x as { summary?: string }).summary ? [] : ['summary'],
        })
        expect(frames).toEqual([75, 75, 15, 0, 0])
        expect(result.windows).toHaveLength(2)
        expect(JSON.parse(result.text)).toEqual({
          summary: 'original judgment',
        })
        unreadable = true
        await expect(route.send({ ...call(), media })).rejects.toMatchObject({
          reason: 'review_media_unreadable',
        })
        expect(frames).toHaveLength(6)
      }))
    it('accounts for every original frame and PCM sample, preserving synchrony and isolation', async () =>
      setup(async (stateRoot, media) => {
        const calls: ReviewWindow[] = []
        const infer = async (input: ReviewWindow) => {
          calls.push(input)
          return input.frames.length
            ? JSON.stringify({ video: 'moving pattern', audio: 'tone' })
            : '{"summary":"summary"}'
        }
        const [av] = cliRoute({
          stateRoot,
          provider: 'antigravity',
          model: 'test',
          pin: 'test@' + calibration,
          infer,
        })
        const req = {
          ...call(),
          media,
          panel: { seat: 1, phase: 'blind' as const, viewer: randomUUID() },
        }
        const result = await av!.send(req)
        expect(calls.map((c) => c.frames.length)).toEqual([75, 15, 0])
        expect(calls[0]!.text).not.toContain('moving pattern')
        expect(calls[1]!.text).toContain('moving pattern')
        expect(
          Buffer.concat([
            calls[0]!.sound!.subarray(-80000),
            calls[1]!.sound!.subarray(-16000),
          ]).equals(media[1]!.data.subarray(-96000)),
        ).toBe(true)
        expect(result.receipt!.streams[0]!.portions).toHaveLength(2)
        validateViewing(
          result.receipt!,
          req.sessionId,
          [
            {
              ...media[0]!,
              picturePtsUs: Array.from({ length: 90 }, (_, i) =>
                Math.round((i * 1e6) / 30),
              ),
            },
            media[1]!,
          ],
          3,
        )
        expect(
          JSON.parse(
            await readFile(
              join(
                stateRoot,
                'review-inference',
                req.sessionId,
                'coverage.json',
              ),
              'utf8',
            ),
          ).streams,
        ).toEqual(result.receipt!.streams)
      }))

    it('accepts visual-only notes longer than 600 characters and keeps the full record without reusing a session', async () =>
      setup(async (stateRoot, media) => {
        const detail = '视'.repeat(725) + '尾句'
        const infer = vi.fn(async (input: ReviewWindow) =>
          input.frames.length ? JSON.stringify({ video: detail }) : '{}',
        )
        const [route] = cliRoute({
          stateRoot,
          model: 'test',
          provider: 'codex',
          infer,
        })
        const req = { ...call(), media: [media[0]!] }
        const result = await route!.send(req)
        expect(result.receipt).toBeUndefined()
        expect(
          infer.mock.calls.map(([w]) => [w.frames.length, w.sound]),
        ).toEqual([
          [75, undefined],
          [15, undefined],
          [0, undefined],
        ])
        expect(infer.mock.calls[1]![0].text).toContain('[excerpt]')
        expect(infer.mock.calls[2]![0].text).toContain(detail)
        const record = JSON.parse(
          await readFile(
            join(stateRoot, 'review-inference', req.sessionId, 'call-0.json'),
            'utf8',
          ),
        )
        expect(JSON.parse(record.answer).video).toEqual(detail)
        await expect(route!.send(req)).rejects.toThrow()
        expect(infer).toHaveBeenCalledTimes(3)
      }))
    it('checks the complete window budget before sending and rejects incorrect time echoes', async () =>
      setup(async (stateRoot, media) => {
        const infer = vi.fn(async () =>
          JSON.stringify({ video: 'movement', start: 0, end: 3 }),
        )
        const options = {
          stateRoot,
          model: 'test',
          recipient: 'configured',
          av: false,
          maxCostUsd: 1,
          infer,
        }
        const req = { ...call(), media: [media[0]!] }
        await expect(
          windowedReview({ ...options, windowLimit: 1 }).send(req),
        ).rejects.toMatchObject({ reason: 'review_window_limit' })
        expect(infer).not.toHaveBeenCalled()
        await expect(
          windowedReview({ ...options, windowLimit: 2 }).send({
            ...req,
            sessionId: randomUUID(),
          }),
        ).rejects.toMatchObject({ reason: 'review_response_invalid' })
        expect(infer).toHaveBeenCalledTimes(1)
      }))
    it('never checkpoints or summarizes unreadable media, even with a plausible frame count', async () =>
      setup(async (stateRoot, media) => {
        for (const bad of [
          { unreadable: true },
          { video: 'all frames are [Unsupported Image]', visibleFrames: 75 },
          { video: 'some frames', visibleFrames: 74 },
          { video: '全部画面都无法读取' },
        ]) {
          const infer = vi.fn(async () => JSON.stringify(bad))
          const route = windowedReview({
            stateRoot,
            model: 'test',
            recipient: 'configured',
            av: false,
            maxCostUsd: 0,
            infer,
          })
          for (let i = 0; i < 2; i++) {
            await expect(
              route.send({
                ...call(),
                media: [media[0]!],
                retryScope: JSON.stringify(bad),
              }),
            ).rejects.toMatchObject({ reason: 'review_media_unreadable' })
            expect(infer).toHaveBeenCalledTimes(i + 1)
          }
        }
      }))
    it('stops before the next window or synthesis if access changes', async () =>
      setup(async (stateRoot, media) => {
        for (const allowed of [1, 2]) {
          const infer = vi.fn(async () => '{"video":"view"}')
          const [route] = cliRoute({
            stateRoot,
            model: 'test',
            provider: 'codex',
            infer,
          })
          let sent = 0
          const req = {
            ...call(),
            media: [media[0]!],
            beforeInference: async () => {
              if (++sent > allowed) throw Error('withdrawn')
            },
          }
          await expect(route!.send(req)).rejects.toThrow('withdrawn')
          expect(infer).toHaveBeenCalledTimes(allowed)
          await expect(
            readFile(
              join(
                stateRoot,
                'review-inference',
                req.sessionId,
                'coverage.json',
              ),
            ),
          ).rejects.toThrow()
        }
      }))
    it('distinguishes CLI faults from invalid output without leaking errors', async () =>
      setup(async (stateRoot, media) => {
        for (const reason of [
          'review_inference_failed',
          'review_response_invalid',
        ]) {
          const [route] = cliRoute({
            stateRoot,
            model: 'test',
            provider: 'codex',
            infer: async () => {
              if (reason === 'review_inference_failed')
                throw Error('private output')
              return 'invalid'
            },
          })
          await expect(
            route!.send({ ...call(), media: [media[0]!] }),
          ).rejects.toMatchObject({ reason, message: reason })
        }
      }))
    it('resumes only valid windows after interruption within the identical ordinary review and checks access again', async () =>
      setup(async (stateRoot, media) => {
        let fail = true
        const counts: number[] = []
        const infer = async ({ frames }: ReviewWindow) => {
          counts.push(frames.length)
          if (fail && frames.length === 15) throw Error('interrupted')
          return frames.length ? '{"video":"a"}' : '{}'
        }
        const [route] = cliRoute({
          stateRoot,
          model: 'test',
          provider: 'codex',
          infer,
        })
        const auth = vi.fn(async () => {})
        const review = (retryScope: string) => ({
          ...call(),
          media: [media[0]!],
          retryScope,
          beforeInference: auth,
        })
        const first = review('edition-A')
        await expect(route!.send(first)).rejects.toMatchObject({
          reason: 'review_inference_failed',
        })
        fail = false
        await route!.send(review('edition-B'))
        const retry = review('edition-A')
        auth.mockClear()
        await route!.send(retry)
        expect(auth).toHaveBeenCalledTimes(4)
        expect(counts).toEqual([75, 15, 75, 15, 0, 15, 0])
        const proof = JSON.parse(
          await readFile(
            join(
              stateRoot,
              'review-inference',
              retry.sessionId,
              'coverage.json',
            ),
            'utf8',
          ),
        )
        expect(proof.resumed).toEqual([{ window: 0, origin: first.sessionId }])
        await route!.send(review('edition-A'))
        expect(counts.slice(-3)).toEqual([75, 15, 0])
      }))
    it('rejects unverified seats, missing audio notes, dropped video and tampered bytes', async () =>
      setup(async (stateRoot, media) => {
        const infer = vi.fn(
          async (_: ReviewWindow) => '{"video":"only picture"}',
        )
        const [av] = cliRoute({
          stateRoot,
          provider: 'antigravity',
          model: 'test',
          infer,
        })
        await expect(
          av!.send({
            ...call(),
            media,
            panel: { seat: 1, phase: 'blind', viewer: randomUUID() },
          }),
        ).rejects.toThrow()
        await expect(
          av!.send({ ...call(), media: [{ ...media[0]!, units: 91 }] }),
        ).rejects.toThrow()
        await expect(
          av!.send({
            ...call(),
            media: [{ ...media[0]!, sha256: 'c'.repeat(64) }],
          }),
        ).rejects.toThrow()
        expect(infer).not.toHaveBeenCalled()
        await expect(av!.send({ ...call(), media })).rejects.toThrow(
          'audio notes',
        )
        expect(infer).toHaveBeenCalledTimes(1)
      }))
  },
)
