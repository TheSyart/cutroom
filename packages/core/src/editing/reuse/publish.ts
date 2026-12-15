import { verifyProof } from '../../media/resource-proof'
import { validatePackage } from './package'
import { hash } from './recipe'
import { z } from 'zod'
const scores = z.array(z.number().int().min(0).max(5)).length(5)
export function publishVerified(
  input: unknown,
  version: string,
  sha: string,
  proof: unknown,
  owner: string,
) {
  const validated = validatePackage(input)
  if (validated.version !== version) throw Error('stale_package')
  const p = verifyProof(proof, sha, sha)
  if (
    hash(p.projectId) !== owner ||
    !p.receipt.kinds.includes('video') ||
    Math.abs(p.receipt.duration - 7) > 0.1 ||
    p.self.evidence === p.other.evidence
  )
    throw Error('invalid_variant_review')
  let failed = false
  for (const review of [p.self, p.other]) {
    const data = JSON.parse(review.evidence)
    const marks = scores.parse(data.scores)
    if (
      marks.some((mark) => mark < 3) ||
      marks[3]! < 4 ||
      [25, 20, 15, 25, 15].reduce((s, w, i) => s + (w * marks[i]!) / 5, 0) < 85
    )
      failed = true
    if (
      data.version !== version ||
      !Array.isArray(data.observations) ||
      new Set(data.observations).size < 2 ||
      !data.observations.every(
        (t: unknown) => typeof t === 'string' && t.length >= 6,
      )
    )
      throw Error('variant_evidence')
  }
  if (failed) throw Error('quality_gate')
  return validated.p
}
