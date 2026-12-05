import { reactive, type ComputedRef } from 'vue'
import type {
  ResolvedFilmStructureTree,
  ResolvedStructureScene,
} from '@emperor/core/editing'
import type { EditingWorkspace } from '../editingStore'
import { core } from '../../../api/http'
export function useFilmTreeFilmstrips(
  workspace: EditingWorkspace,
  tree: ComputedRef<ResolvedFilmStructureTree | null>,
  getZoom: () => number,
  activePlayer: () => string | null,
) {
  const project = workspace.displayProject
  interface FilmstripEntry {
    url: string
    frameCount: number
  }
  interface ScrubHoverState {
    active: boolean
    ratio: number
    frameIdx: number
    time: number
    linePx: number
  }
  const filmstrips = reactive(new Map<string, FilmstripEntry>())
  const filmstripRequested = new Set<string>()
  const scrubStates = reactive(new Map<string, ScrubHoverState>())

  function filmstripSourceRange(
    scene: ResolvedStructureScene,
  ): { assetId: string; sourceIn: number; sourceOut: number } | null {
    const anchor = scene.anchor
    if (anchor.kind === 'source_range') {
      const asset = project.value?.assets.find(
        (a) => a.id === anchor.assetId && a.kind === 'video',
      )
      if (!asset) return null
      return {
        assetId: asset.id,
        sourceIn: anchor.sourceIn,
        sourceOut: anchor.sourceOut,
      }
    }
    const firstClip = project.value?.clips.find((c) =>
      scene.clipIds.includes(c.id),
    )
    if (!firstClip) return null
    const asset = project.value?.assets.find(
      (a) => a.id === firstClip.assetId && a.kind === 'video',
    )
    if (!asset) return null
    return {
      assetId: asset.id,
      sourceIn: firstClip.sourceIn,
      sourceOut: firstClip.sourceOut,
    }
  }

  function rootFilmstripRange(): {
    assetId: string
    sourceIn: number
    sourceOut: number
  } | null {
    const firstVideo = project.value?.assets.find(
      (a) => a.kind === 'video' && (a.duration ?? 0) > 0.2,
    )
    if (!firstVideo) return null
    return {
      assetId: firstVideo.id,
      sourceIn: 0,
      sourceOut: Math.max(
        0.5,
        firstVideo.duration ?? tree.value?.totalDuration ?? 1,
      ),
    }
  }

  function ensureFilmstrip(
    nodeKey: string,
    range: { assetId: string; sourceIn: number; sourceOut: number } | null,
  ): void {
    const sessionId = workspace.state.sessionId
    if (!sessionId || !range) return
    const cacheKey = `${sessionId}:${range.assetId}:${Math.round(range.sourceIn * 10)}:${Math.round(range.sourceOut * 10)}`
    if (filmstrips.has(nodeKey) || filmstripRequested.has(cacheKey)) return
    filmstripRequested.add(cacheKey)
    void core('videoProject.sceneFilmstrip', {
      sessionId,
      assetId: range.assetId,
      sourceIn: range.sourceIn,
      sourceOut: range.sourceOut,
      maxFrames: 8,
    })
      .then((res) => {
        if (res?.url && res.frameCount >= 2) {
          filmstrips.set(nodeKey, {
            url: res.url,
            frameCount: res.frameCount,
          })
        }
      })
      .catch(() => undefined)
  }

  function onViewportPointerMove(
    event: PointerEvent,
    nodeKey: string,
    start: number,
    end: number,
    range: { assetId: string; sourceIn: number; sourceOut: number } | null,
  ): void {
    if (activePlayer() === nodeKey) return
    ensureFilmstrip(nodeKey, range)
    const el = event.currentTarget as HTMLElement | null
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = Math.max(
      0,
      Math.min(0.999, (event.clientX - rect.left) / rect.width),
    )
    const strip = filmstrips.get(nodeKey)
    const frames = strip?.frameCount ?? 8
    const frameIdx = Math.min(frames - 1, Math.floor(ratio * frames))
    const span = Math.max(0.1, end - start)
    scrubStates.set(nodeKey, {
      active: true,
      ratio,
      frameIdx,
      time: start + ratio * span,
      linePx: Math.round((ratio * rect.width) / Math.max(0.2, getZoom())),
    })
  }

  function onViewportPointerLeave(nodeKey: string): void {
    scrubStates.delete(nodeKey)
  }

  function filmstripStyle(nodeKey: string): Record<string, string> {
    const strip = filmstrips.get(nodeKey)
    if (!strip) return {}
    const state = scrubStates.get(nodeKey)
    const frameIdx = state?.active ? state.frameIdx : 0
    const denom = Math.max(1, strip.frameCount - 1)
    const posPct = (frameIdx / denom) * 100
    return {
      backgroundImage: `url(${strip.url})`,
      backgroundSize: `${strip.frameCount * 100}% 100%`,
      backgroundPosition: `${posPct.toFixed(2)}% 50%`,
    }
  }

  return {
    filmstrips,
    scrubStates,
    filmstripSourceRange,
    rootFilmstripRange,
    onViewportPointerMove,
    onViewportPointerLeave,
    filmstripStyle,
  }
}

export type FilmTreeFilmstrips = ReturnType<typeof useFilmTreeFilmstrips>
