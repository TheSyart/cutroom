import type {
  GeneratedResource,
  GeneratedResourceLibrary,
} from '../../media/resource-library'
import { reviewStatus } from '../../media/resource-review'
import { readOriginalProof } from '../../media/resource-proof'
import type { Access } from './contracts'
export async function resolveAccess(
  library: GeneratedResourceLibrary,
  projectId: string,
  item: GeneratedResource,
): Promise<Access> {
  if (!item.listed || reviewStatus(item.review) === 'rejected') return 'blocked'
  if (item.kind === 'voice') return 'reference_only'
  const own = item.sources.some((s) => s.projectId === projectId)
  if (!own && reviewStatus(item.review) !== 'passed') return 'needs_review'
  try {
    const file = await library.originalPath(item.id)
    if (own) return 'project_only'
    await readOriginalProof(file, item.id)
    return 'ready'
  } catch {
    return 'needs_review'
  }
}
