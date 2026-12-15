import { createServer } from 'node:http'
import { chmod, mkdtemp, realpath, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it, vi } from 'vitest'
import { localReviewRoutes } from './local-review'

it('requires an absolute, operator-selected review socket', () => {
  expect(localReviewRoutes('')).toEqual([])
  expect(localReviewRoutes('./project/review')).toEqual([])
})

it.skipIf(process.platform === 'win32')(
  'accepts only calibration entries tied to a specific model',
  () => {
    const key = 'CUTROOM_REVIEW_CALIBRATIONS'
    const calibration = '1'.repeat(64)
    const pins = [{ model: 'review-model', calibration }]
    const read = () => localReviewRoutes('/tmp/review')[0]!.calibrations
    try {
      for (const invalid of [
        calibration,
        JSON.stringify([{ calibration }]),
        '{}',
      ]) {
        vi.stubEnv(key, invalid)
        expect(read()).toEqual([])
      }
      vi.stubEnv(key, JSON.stringify(pins))
      expect(read()).toEqual(pins)
    } finally {
      vi.unstubAllEnvs()
    }
  },
)

it.skipIf(process.platform === 'win32')(
  'sends only the authorized streams over a private local socket and rejects redirects and malformed receipts',
  async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cr-')))
    const socket = join(base, 'av')
    let code = 200,
      received = 0,
      malformed = false
    const data = Buffer.from([0, 255, 10, 23])
    const sha256 = 'f'.repeat(64)
    const consumed = [{ sha256, seconds: 1.25 }]
    const server = createServer(async (req, res) => {
      received++
      const parts = []
      for await (const part of req) parts.push(part)
      const bytes = Buffer.concat(parts)
      const n = bytes.indexOf(10)
      const header = JSON.parse(bytes.subarray(0, n).toString())
      expect(req.url).toBe('/v1/review')
      expect(header.media).toEqual([
        { kind: 'audio', mime: 'audio/wav', sha256, bytes: 4 },
      ])
      expect(bytes.subarray(n + 1)).toEqual(data)
      res.writeHead(code, { Location: '/different' })
      res.end(
        JSON.stringify({ text: '{}', consumed: malformed ? [] : consumed }),
      )
    })
    await new Promise<void>((done, fail) =>
      server.once('error', fail).listen(socket, done),
    )
    const route = localReviewRoutes(socket)[0]!
    const send = () =>
      route.send({
        sessionId: 'test',
        system: '',
        brief: '',
        signal: new AbortController().signal,
        media: [{ kind: 'audio', mime: 'audio/wav', sha256, data }],
      })
    try {
      expect(await send()).toEqual({ costUsd: 0, text: '{}', consumed })
      code = 307
      await expect(send()).rejects.toThrow()
      code = 200
      malformed = true
      await expect(send()).rejects.toThrow()
      await chmod(base, 0o755)
      await expect(send()).rejects.toThrow('Untrusted')
      expect(received).toBe(3)
    } finally {
      server.close()
      await rm(base, { recursive: true, force: true })
    }
  },
)
