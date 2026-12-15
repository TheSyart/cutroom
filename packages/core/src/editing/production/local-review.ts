import { viewingReceipt } from '../review/panel'
import { request } from 'node:http'
import { lstat, realpath } from 'node:fs/promises'
import { dirname, isAbsolute } from 'node:path'
import { z } from 'zod'
import type { IndependentMediaRoute } from './reviewer'

const response = z.strictObject({
  receipt: viewingReceipt.optional(),
  text: z.string().min(1).max(128000),
  consumed: z
    .array(
      z.strictObject({
        sha256: z.string().regex(/^[0-9a-f]{64}$/),
        seconds: z.number().finite().positive(),
      }),
    )
    .min(1)
    .max(26),
})

function calibrationPins() {
  const schema = z.array(
    z.strictObject({
      model: z.string().trim().min(1).max(600),
      calibration: z.string().regex(/^[0-9a-f]{64}$/),
    }),
  )
  try {
    return schema.parse(
      JSON.parse(process.env.CUTROOM_REVIEW_CALIBRATIONS ?? '[]'),
    )
  } catch {
    return []
  }
}

// Only the operator, never a project or an MCP client, can name the receiver.
// ProjectMediaGrants still gates picture and sound separately.
export function localReviewRoutes(
  socketPath = process.env.CUTROOM_LOCAL_REVIEW_SOCKET,
): IndependentMediaRoute[] {
  if (!socketPath || !isAbsolute(socketPath) || !process.getuid) return []
  const uid = process.getuid()
  return [
    {
      recipient: 'unix:' + socketPath,
      source: 'local',
      video: true,
      audio: true,
      independent: true,
      maxCostUsd: 0,
      calibrations: calibrationPins(),
      async send({ system, brief, media, signal, sessionId, panel }) {
        const parent = dirname(socketPath)
        const [d, s, canonical] = await Promise.all([
          lstat(parent),
          lstat(socketPath),
          realpath(socketPath),
        ])
        if (
          canonical !== socketPath ||
          !d.isDirectory() ||
          d.uid !== uid ||
          (d.mode & 0o077) !== 0 ||
          !s.isSocket() ||
          s.uid !== uid
        )
          throw Error('Untrusted review socket')
        const header = Buffer.from(
          JSON.stringify({
            sessionId,
            panel,
            system,
            brief,
            media: media.map(
              ({ kind, mime, sha256, data, reference, referenceDuration }) => ({
                referenceDuration,
                reference,
                kind,
                mime,
                sha256,
                bytes: data.length,
              }),
            ),
          }) + '\n',
        )
        const body = await new Promise<Buffer>((resolve, reject) => {
          const req = request(
            {
              socketPath,
              method: 'POST',
              path: '/v1/review',
              signal,
              agent: false,
              headers: {
                'Content-Type': 'application/octet-stream',
                'Content-Length':
                  header.length +
                  media.reduce((sum, m) => sum + m.data.length, 0),
              },
            },
            (res) => {
              res.on('error', reject)
              if (res.statusCode !== 200) {
                res.destroy()
                reject(Error('Local review unavailable'))
                return
              }
              const parts: Buffer[] = []
              let bytes = 0
              res.on('data', (chunk: Buffer) => {
                bytes += chunk.length
                if (bytes > 512000)
                  res.destroy(Error('Oversized review response'))
                else parts.push(chunk)
              })
              res.on('end', () => resolve(Buffer.concat(parts)))
            },
          )
          req.on('error', reject)
          req.write(header)
          for (const m of media) req.write(m.data)
          req.end()
        })
        return { ...response.parse(JSON.parse(body.toString())), costUsd: 0 }
      },
    },
  ]
}
