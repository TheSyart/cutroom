import { createHmac, randomBytes } from 'node:crypto'
import { join } from 'node:path'
import {
  openSync,
  readFileSync,
  closeSync,
  writeFileSync,
  mkdirSync,
  constants,
  fstatSync,
} from 'node:fs'
import { resolveRuntimePaths } from '../runtime/paths'
import { readFile, realpath } from 'node:fs/promises'
import { receiptSchema } from '../editing/review/receipt-schema'
import { z } from 'zod'
import { resourceReview } from './resource-review'
import { portableDigest } from '../editing/project-layout'
import { writeJsonAtomic } from '../store/atomic-json'
import { EmperorError } from '../errors'

export const reviewStandard = 'cutroom-original-2026-12-v1'
const hash = z.string().regex(/^[a-f0-9]{64}$/)
// The library may move between projects. Keep the signing key outside the
// material and manifest. Another installation must review the originals again.
function signingKey() {
  const dir = resolveRuntimePaths(process.cwd()).stateRoot
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const key = join(dir, '.review-proof-key')
  try {
    writeFileSync(key, randomBytes(32), { flag: 'wx', mode: 0o600 })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
  const fd = openSync(key, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const st = fstatSync(fd)
    if (
      !st.isFile() ||
      st.size !== 32 ||
      (process.platform !== 'win32' && (st.mode & 0o077) !== 0)
    )
      throw new EmperorError('素材审核密钥不可用。', 'resource_review_stale')
    return readFileSync(fd)
  } finally {
    closeSync(fd)
  }
}
const fingerprint = (v: unknown) =>
  createHmac('sha256', signingKey()).update(JSON.stringify(v)).digest('hex')
function continuous(r: z.infer<typeof receiptSchema>) {
  if (new Set(r.kinds).size !== r.kinds.length) return false
  const next = new Map<string, number>()
  let end = 0
  for (const w of r.windows) {
    if (
      w.start !== end ||
      w.end <= w.start ||
      w.tracks.length !== r.kinds.length ||
      !w.confirmedAt ||
      w.challengeHash
    )
      return false
    for (const kind of r.kinds) {
      const track = w.tracks.find((t) => t.kind === kind)
      if (!track || track.first !== (next.get(kind) ?? 0)) return false
      next.set(kind, track.first + track.count)
    }
    end = w.end
  }
  return (
    end === r.duration &&
    (!r.kinds.includes('audio') ||
      Math.abs(next.get('audio')! / 16000 - end) <= 0.001)
  )
}
// A portable evidence snapshot, never an authorization token or a scene approval.
const body = z.strictObject({
  projectId: z.string().min(1),
  taskId: z.uuid(),
  checkId: z.uuid(),
  epoch: z.number().int(),
  author: hash,
  reviewer: hash,
  standard: z.string(),
  dependency: hash,
  self: resourceReview,
  other: resourceReview,
  receipt: receiptSchema,
  objectDependency: hash.optional(),
})
export const proofSchema = body.extend({ seal: hash })
export type OriginalProof = z.infer<typeof proofSchema>
export function originalProof(input: z.input<typeof body>) {
  const record = body.parse(input)
  const proof = { ...record, seal: fingerprint(record) }
  verifyProof(proof, record.self.sha256, record.dependency)
  return proof
}
export function verifyProof(
  input: unknown,
  sha256: string,
  dependency: string,
) {
  const proof = proofSchema.parse(input)
  const { seal, ...record } = proof
  const r = record.receipt
  if (
    !continuous(r) ||
    seal !== fingerprint(record) ||
    record.standard !== reviewStandard ||
    record.dependency !== dependency ||
    record.author === record.reviewer ||
    r.reviewer !== record.reviewer ||
    r.subjectId !== record.checkId ||
    r.taskId !== record.taskId ||
    r.epoch !== record.epoch ||
    r.sha256 !== sha256 ||
    ![record.self, record.other].every(
      (x) => x.sha256 === sha256 && x.reusable && x.verdict === 'passed',
    )
  )
    throw new EmperorError(
      '原件双审凭据无效，需重新自检与独立复核。',
      'resource_review_stale',
    )
  return proof
}
export async function saveOriginalProof(path: string, proof: OriginalProof) {
  if ((await portableDigest(path)) !== proof.self.sha256)
    throw new EmperorError('原件已变化。', 'resource_review_stale')
  await writeJsonAtomic(
    path + '.review.json',
    verifyProof(proof, proof.self.sha256, proof.self.sha256),
    { mode: 0o600 },
  )
}
export async function readOriginalProof(path: string, sha256: string) {
  const file = path + '.review.json'
  if (
    (await realpath(file)) !== file ||
    (await portableDigest(path)) !== sha256
  )
    throw new EmperorError('原件或凭据已变化。', 'resource_review_stale')
  return verifyProof(JSON.parse(await readFile(file, 'utf8')), sha256, sha256)
}
