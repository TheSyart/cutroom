export interface ActivePlayerSlotRect {
  nodeId: string
  x: number
  y: number
  w: number
  h: number
}

export interface FullscreenTargetPayload {
  id: string
  title: string
  start: number
  end?: number
}

export interface WireEdge {
  id: string
  d: string
  x2: number
  y2: number
  kind: 'main' | 'satellite' | 'motion'
  active: boolean
  playing: boolean
}

export type NodeBox = { x: number; y: number; w: number; h: number }

export type AddWire = (
  from: string,
  to: string,
  kind: WireEdge['kind'],
  vertical?: boolean,
) => void
