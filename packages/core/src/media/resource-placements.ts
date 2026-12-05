import { validLibraryAssetLink } from '../editing/linked-media'
import {
  resolveFilmStructureTreeWithFacts,
  type FilmAssetUse,
} from '../editing/structure-facts'
import type { VideoAsset, VideoProject } from '../editing/types'
import type {
  GeneratedResource,
  ResourceProjectUse,
  ResourceSource,
} from './resource-library'

export interface ResourcePlacement extends ResourceProjectUse {
  assetId: string
  sceneId?: string
  sceneName?: string
  /** Timeline seconds of the intersection with this editorial scene. */
  sceneEntryStart?: number
  sceneEntryEnd?: number
  use?: FilmAssetUse
}

/** Historical sources identify the project asset, whose edited bytes may
 * legitimately differ from the generator original in the library. */
function matchesSource(
  asset: VideoAsset,
  resourceId: string,
  source: ResourceSource,
) {
  if (asset.id !== source.assetId || asset.origin?.kind === 'imported')
    return false
  const origin = asset.origin
  const generation = asset.generation
  if (generation) {
    return (
      (!source.receiptId || source.receiptId === generation.chatCall?.callId) &&
      (!source.generatedAt || source.generatedAt === generation.createdAt) &&
      (!source.provider || source.provider === generation.provider)
    )
  }
  if (!origin) return true
  if (
    (source.receiptId && source.receiptId !== origin.receiptId) ||
    (source.provider && source.provider !== origin.provider)
  )
    return false
  if (asset.kind === 'video') return asset.linkedSource?.sha256 === resourceId
  if (
    origin.operation === 'generateSound' ||
    origin.operation === 'synthesizeSpeech'
  )
    return origin.sha256 === resourceId
  return true
}

export function projectResourcePlacements(
  project: VideoProject,
  projectPath: string,
  resource: GeneratedResource,
): ResourcePlacement[] {
  const sources = resource.sources.filter(
    (s) => s.projectId === project.projectId,
  )
  const assets = project.assets.filter((asset) => {
    if (asset.kind !== resource.kind) return false
    if (asset.libraryResourceId)
      return (
        asset.libraryResourceId === resource.id && validLibraryAssetLink(asset)
      )
    return sources.some((s) => matchesSource(asset, resource.id, s))
  })
  if (!assets.length) return []
  const tree = resolveFilmStructureTreeWithFacts(project)
  const titles = new Map(
    tree.chapters.flatMap((c) => c.scenes.map((s) => [s.id, s.title] as const)),
  )
  const assetIds = new Set(assets.map((a) => a.id))
  const uses = tree.facts.uses.filter((u) => assetIds.has(u.assetId))
  const usesById = new Map(uses.map((u) => [u.id, u]))
  const intersected = new Set<string>()
  const base = {
    projectPath,
    projectId: project.projectId,
    projectName: project.name,
  }
  const result: ResourcePlacement[] = []
  for (const entry of tree.facts.sceneEntries) {
    const use = usesById.get(entry.useId)
    if (!use) continue
    result.push({
      ...base,
      assetId: use.assetId,
      use,
      sceneId: entry.sceneId,
      sceneName: titles.get(entry.sceneId),
      sceneEntryStart: entry.start,
      sceneEntryEnd: entry.end,
    })
    intersected.add(use.id)
  }
  for (const use of uses) {
    assetIds.delete(use.assetId)
    if (!intersected.has(use.id))
      result.push({ ...base, assetId: use.assetId, use })
  }
  for (const assetId of assetIds) result.push({ ...base, assetId })
  return result
}
