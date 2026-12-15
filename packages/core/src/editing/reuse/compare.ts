import { ToolError } from '../../harness/tools/definition'
import { portableDigest } from '../project-layout'
import type { Ref } from './contracts'
export type Receipt = {
  auditionId: string
  ref: Ref
  owner: string
  queryId: string
  binding: string
  expires: number
  elapsedMs: number
  path?: string
  sha256?: string
  baseline?: { path: string; sha256: string }
  error?: string
}
export async function verify(r: Receipt) {
  if (
    !r.path ||
    !r.sha256 ||
    r.error ||
    r.expires < Date.now() ||
    (await portableDigest(r.path).catch(() => null)) !== r.sha256 ||
    (r.baseline &&
      (await portableDigest(r.baseline.path).catch(() => null)) !==
        r.baseline.sha256)
  )
    throw new ToolError('试演失败或证据已失效。', 'preview_unavailable')
}
export async function compare(rows: Receipt[]) {
  if (new Set(rows.map((r) => r.binding)).size !== 1)
    throw new ToolError('对照试演条件不同。', 'stale_revision')
  const results = await Promise.all(
    rows.map(async (r) => {
      try {
        await verify(r)
        return {
          ref: r.ref,
          auditionId: r.auditionId,
          media: r.path,
          sha256: r.sha256,
          baseline: r.baseline,
          eligible: true,
        }
      } catch {
        return {
          ref: r.ref,
          eligible: false,
          reason: r.error ?? 'preview_unavailable',
        }
      }
    }),
  )
  return {
    results,
    decision: results.some((x) => x.eligible)
      ? 'inspect_media_before_selection'
      : 'original',
    confidence: 'unreviewed',
  }
}
