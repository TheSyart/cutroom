import { nextTick, shallowRef } from 'vue'
import type { WorkspaceFileRequest } from '../workspace/workspaceState'

export type ViewerImage = {
  id: string
  name: string
  caption?: string
  file?: WorkspaceFileRequest
} & ({ src: string; path?: never } | { path: string; src?: never })
export interface ImageViewerRequest {
  owner: string
  groupId?: string
  items: readonly ViewerImage[]
  index?: number
  trigger?: HTMLElement | null
  dispose?: () => void
}
export const imageViewer = shallowRef<
  (ImageViewerRequest & { index: number; trigger: HTMLElement | null }) | null
>(null)

export function safeViewerSource(src: string): boolean {
  return (
    /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z\d+/=\s]+$/i.test(src) ||
    /^app:\/\/attachments\/att_\d{4}-\d{2}_[a-f\d]{8}\/raw$/.test(src) ||
    /^app:\/\/workspace-media\/[a-f\d]{32}$/.test(src) ||
    /^blob:(?:app:\/\/bundle|https?:\/\/[^/]+)\/[\w-]+$/.test(src)
  )
}
function canPreview(image: ViewerImage): boolean {
  // Project paths are resolved by Core within the owner's project, never used as img.src.
  return image.path !== undefined ? !!image.path : safeViewerSource(image.src)
}
/**
 * Where a click on an image goes: the in-app viewer for sources it accepts,
 * the user's browser for remote http(s) images (and SVG), nowhere otherwise.
 */
export function imageClickTarget(src: string): 'viewer' | 'external' | 'none' {
  if (safeViewerSource(src)) return 'viewer'
  return /^https?:\/\//i.test(src) ? 'external' : 'none'
}
export function openImageViewer(request: ImageViewerRequest): void {
  const items = request.items.filter(canPreview)
  const selected = request.items[request.index ?? 0]
  if (!request.owner || !selected || !items.includes(selected)) {
    request.dispose?.()
    closeImageViewer()
    return
  }
  imageViewer.value?.dispose?.()
  imageViewer.value = {
    ...request,
    items,
    index: items.indexOf(selected),
    trigger:
      request.trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null),
  }
}

export function selectViewerImage(index: number): void {
  const current = imageViewer.value
  if (!current || !current.items[index] || index === current.index) return
  imageViewer.value = { ...current, index }
}

/** Merge an in-flight group's latest delivery order without changing the image under inspection. */
export function updateImageViewerGroup(
  owner: string,
  groupId: string,
  images: readonly ViewerImage[],
): void {
  const current = imageViewer.value
  if (!current || current.owner !== owner || current.groupId !== groupId) return
  const selected = current.items[current.index]!
  const items = images.filter(canPreview)
  let index = items.findIndex((image) => image.id === selected.id)
  if (index < 0) {
    index = Math.min(current.index, items.length)
    items.splice(index, 0, selected)
  }
  imageViewer.value = { ...current, items, index }
}

export function closeImageViewer(): void {
  imageViewer.value?.dispose?.()
  const trigger = imageViewer.value?.trigger
  imageViewer.value = null
  void nextTick(() => {
    if (!imageViewer.value && trigger?.isConnected)
      trigger.focus({ preventScroll: true })
  })
}
