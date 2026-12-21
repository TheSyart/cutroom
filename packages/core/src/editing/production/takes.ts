import { applyVideoProjectCommand } from '../commands'
import { digest } from '../review/task-schema'
import { videoProjectSchema, type VideoProject } from '../types'
import { blob } from './files'
import type { Pilot } from './schema'

export function pictureKey(project: VideoProject) {
  // Candidate metadata is never a creative change to the film.
  const {
    production: _production,
    precisionCommitId: _commit,
    revision: _revision,
    lastMutation: _mutation,
    updatedAt: _time,
    ...picture
  } = project
  return digest(picture)
}

function sameShot(a: Pilot, b: Pilot) {
  return a.sourceId === b.sourceId && a.start === b.start && a.end === b.end
}

function placed(project: VideoProject, pilot: Pilot) {
  if (!pilot.clipId) return false
  const clip = project.clips.find((c) => c.id === pilot.clipId)
  if (clip?.assetId !== 'take-' + pilot.sha256) return false
  const asset = project.assets.find((a) => a.id === clip.assetId)
  return (
    asset?.path === blob('', pilot.sha256, true) &&
    asset.origin?.kind === 'generated' &&
    asset.origin.sha256 === pilot.sha256
  )
}

// Legacy adoptions lack a switchBase. Prove both the original base and the
// exact automatic placement, including all clip properties. A replaced or
// subsequently edited clip cannot be reconstructed and remains stale.
function legacyPlacement(project: VideoProject, pilot: Pilot, base: string) {
  const clip = project.clips.find((c) => c.id === pilot.clipId)
  if (!clip) return false
  const before = {
    ...project,
    clips: project.clips.filter((c) => c !== clip),
    assets: project.assets.filter((a) => a.id !== clip.assetId),
  }
  const ids = [clip.id]
  if (pictureKey(before) !== pilot.base) {
    before.tracks = before.tracks.filter((t) => t.id !== clip.trackId)
    if (pictureKey(before) !== pilot.base) return false
    ids.unshift(clip.trackId)
  }
  try {
    const restored = applyVideoProjectCommand(
      { ...before, assets: project.assets },
      {
        type: 'addClip',
        assetId: clip.assetId,
        placement: 'available',
        timelineStart: pilot.start,
      },
      () => ids.shift()!,
    )
    return pictureKey(videoProjectSchema.parse(restored.project)) === base
  } catch {
    return false
  }
}

export function takeSelection(project: VideoProject) {
  const base = pictureKey(project)
  const prior = project.production?.pilots.filter((v) => v.clipId) ?? []
  const legacy = new Map<string, boolean>()
  return (pilot: Pilot, replaceClipId?: string) => {
    const matches = prior.filter(
      (v) =>
        sameShot(v, pilot) ||
        (replaceClipId &&
          v.clipId === replaceClipId &&
          v.sourceId === pilot.sourceId &&
          project.clips.find((c) => c.id === v.clipId)?.timelineStart ===
            pilot.start),
    )
    const current = matches[0]
    const bound = !!current && placed(project, current)
    let fresh = pilot.base === base || pilot.switchBase === base
    if (!fresh && bound && !current.switchBase && current.base === pilot.base) {
      if (!legacy.has(current.id))
        legacy.set(current.id, legacyPlacement(project, current, base))
      fresh = legacy.get(current.id)!
    }
    const stale = !fresh || matches.length > 1 || !!(current && !bound)
    return { stale, current, adopted: bound && pilot.id === current.id }
  }
}

// Carry eligibility through a known placement or verified archive relocation.
// Never rewrite the original render base or revive an already stale candidate.
export function carryTakes(
  before: VideoProject,
  after: VideoProject,
  shot?: Pilot,
  retimedClipId?: string,
) {
  if (!before.production?.pilots.length || !after.production) return
  const inspect = takeSelection(before)
  const eligible = new Set(
    before.production.pilots
      .filter(
        (v) =>
          (!shot ||
            sameShot(v, shot) ||
            (retimedClipId &&
              v.sourceId === shot.sourceId &&
              v.start === shot.start)) &&
          !inspect(v, retimedClipId).stale,
      )
      .map((v) => v.id),
  )
  const next = pictureKey(videoProjectSchema.parse(after))
  for (const v of after.production.pilots)
    if (eligible.has(v.id)) v.switchBase = next
}
