import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import type { ActivePlayerSlotRect, AddWire, NodeBox, WireEdge } from './types'

interface LayoutOptions {
  stageRef: Ref<HTMLElement | null>
  viewportRef: Ref<HTMLElement | null>
  zoom: Ref<number>
  hasTree: () => boolean
  alignSceneRows: () => boolean
  activePlayer: () => string | null
  activeTarget: () => string | null
  isPlaying: (id: string) => boolean
  connectNodes: (addWire: AddWire) => void
  onSlotRect: (rect: ActivePlayerSlotRect | null) => void
}
export function useFilmTreeLayout(options: LayoutOptions) {
  const { stageRef, viewportRef, zoom, onSlotRect } = options
  const paneRef = ref<HTMLElement | null>(null)
  const nodeEls = new Map<string, HTMLElement>()
  const viewportEls = new Map<string, HTMLElement>()

  function bindNodeRef(id: string, el: unknown): void {
    const dom =
      el && typeof el === 'object' && '$el' in el
        ? ((el as { $el?: unknown }).$el as HTMLElement | null)
        : (el as HTMLElement | null)
    if (dom instanceof HTMLElement) nodeEls.set(id, dom)
    else nodeEls.delete(id)
  }

  function bindViewportRef(id: string, el: unknown): void {
    if (el instanceof HTMLElement) viewportEls.set(id, el)
    else viewportEls.delete(id)
  }

  const wires = ref<WireEdge[]>([])
  const nodeBoxes = ref<Record<string, NodeBox>>({})
  const stageWidth = ref(1120)

  let layoutRaf = 0
  function scheduleLayout(): void {
    if (layoutRaf) cancelAnimationFrame(layoutRaf)
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = 0
      computeWiresAndSlots()
    })
  }

  function alignProcessBranches(scale: number) {
    const stack = stageRef.value?.querySelector<HTMLElement>(
      '[data-motion-stack]',
    )
    if (!stack) return
    let adjustment = 0
    const changes: [HTMLElement, number][] = []
    for (const el of stack.querySelectorAll<HTMLElement>(
      '[data-process-owner]',
    )) {
      if (!(el instanceof HTMLElement)) continue
      const previous = parseFloat(el.style.marginTop) || 0
      const owner = el.dataset.processOwner
        ? nodeEls.get(el.dataset.processOwner)
        : null
      const gap = owner
        ? Math.max(
            0,
            Math.round(
              (owner.getBoundingClientRect().top -
                el.getBoundingClientRect().top) /
                scale +
                previous -
                adjustment,
            ),
          )
        : 0
      if (gap !== previous) {
        changes.push([el, gap])
        adjustment += gap - previous
      }
    }
    for (const [el, gap] of changes) el.style.marginTop = gap ? gap + 'px' : ''
  }
  function computeWiresAndSlots(): void {
    const stage = stageRef.value
    if (!options.hasTree() || !stage) {
      wires.value = []
      onSlotRect(null)
      return
    }

    const sr = stage.getBoundingClientRect()
    const s = zoom.value || 1
    stageWidth.value = stage.offsetWidth || 1120
    const boxes: Record<string, NodeBox> = {}

    // Keep each scene horizontally aligned with its potentially taller media branches.
    // Measure the inner stacks; outer rows hold the matching height without feeding back.
    const alignRows = options.alignSceneRows()
    const contentRows = new Map(
      Array.from(
        stage.querySelectorAll<HTMLElement>('[data-content-row]'),
        (row) => [row.dataset.contentRow!, row],
      ),
    )
    for (const row of stage.querySelectorAll<HTMLElement>('[data-scene-row]')) {
      const other = contentRows.get(row.dataset.sceneRow!)
      const sceneStack = row.firstElementChild as HTMLElement | null
      const contentStack = other?.firstElementChild as HTMLElement | null
      if (!other || !sceneStack || !contentStack) continue
      const size = alignRows
        ? Math.max(sceneStack.offsetHeight, contentStack.offsetHeight) + 'px'
        : ''
      if (row.style.minHeight !== size) {
        row.style.minHeight = size
        other.style.minHeight = size
      }
    }
    alignProcessBranches(s)
    for (const [id, el] of nodeEls) {
      const anchor =
        id === 'sources'
          ? el.querySelector<HTMLElement>('[data-media-node="root"]')
          : null
      const r = (anchor ?? el).getBoundingClientRect()
      boxes[id] = {
        x: (r.left - sr.left) / s,
        y: (r.top - sr.top) / s,
        w: r.width / s,
        h: r.height / s,
      }
    }
    for (const el of stage.querySelectorAll<HTMLElement>(
      '[data-editorial-id]',
    )) {
      const r = el.getBoundingClientRect()
      boxes[el.dataset.editorialId!] = {
        x: (r.left - sr.left) / s,
        y: (r.top - sr.top) / s,
        w: r.width / s,
        h: r.height / s,
      }
    }
    nodeBoxes.value = boxes

    const built: WireEdge[] = []
    const addWire = (
      fromId: string,
      toId: string,
      kind: 'main' | 'satellite' | 'motion',
      vertical = false,
    ) => {
      const a = boxes[fromId]
      const b = boxes[toId]
      if (!a || !b) return
      const target = options.activeTarget()
      const active = target === toId || target === fromId
      const playing = options.isPlaying(toId)
      if (vertical) {
        const x1 = a.x + a.w / 2
        const y1 = a.y + a.h
        const x2 = b.x + b.w / 2
        const y2 = b.y
        built.push({
          id: `${fromId}->${toId}`,
          d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
          x2,
          y2,
          kind,
          active,
          playing,
        })
      } else {
        const x1 = a.x + a.w
        const y1 = a.y + Math.min(a.h / 2, 54)
        const x2 = b.x
        const y2 = b.y + Math.min(b.h / 2, 54)
        const mx = (x1 + x2) / 2
        const sourceUses =
          fromId === 'sources' &&
          toId === 'root' &&
          nodeEls.get('sources')?.querySelector('.use-list')
        const top = Math.min(a.y, b.y) - 16
        built.push({
          id: `${fromId}->${toId}`,
          d: sourceUses
            ? `M ${x1} ${y1} C ${x1 + 30} ${y1} ${x1 + 18} ${top} ${x1 + 46} ${top} H ${x2 - 46} C ${x2 - 18} ${top} ${x2 - 30} ${y2} ${x2} ${y2}`
            : `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
          x2,
          y2,
          kind,
          active,
          playing,
        })
      }
    }
    options.connectNodes(addWire)
    wires.value = built
    emitActiveSlotRect()
  }

  function emitActiveSlotRect(): void {
    const activeId = options.activePlayer()
    const pane = paneRef.value
    if (!activeId || !pane) {
      onSlotRect(null)
      return
    }
    const vp = viewportEls.get(activeId)
    if (!vp) {
      onSlotRect(null)
      return
    }
    const pr = pane.getBoundingClientRect()
    const vr = vp.getBoundingClientRect()
    if (vr.width <= 0 || vr.height <= 0) {
      onSlotRect(null)
      return
    }
    onSlotRect({
      nodeId: activeId,
      x: Math.round(vr.left - pr.left),
      y: Math.round(vr.top - pr.top),
      w: Math.round(vr.width),
      h: Math.round(vr.height),
    })
  }
  let resizeObserver: ResizeObserver | null = null
  onMounted(() => {
    if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        scheduleLayout()
      })
      resizeObserver.observe(viewportRef.value)
    }
    void nextTick(() => {
      scheduleLayout()
    })
  })

  onBeforeUnmount(() => {
    if (layoutRaf) cancelAnimationFrame(layoutRaf)
    resizeObserver?.disconnect()
  })
  return {
    paneRef,
    wires,
    nodeBoxes,
    stageWidth,
    nodeEls,
    bindNodeRef,
    bindViewportRef,
    emitActiveSlotRect,
    scheduleLayout,
    computeWiresAndSlots,
  }
}
