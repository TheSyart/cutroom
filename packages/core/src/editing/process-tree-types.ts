import type { VideoAsset } from './types'

export interface EditingMediaProcess {
  phase: 'generate' | 'place'
  callId: string
  kind: VideoAsset['kind'] | 'motion'
  target: 'live' | 'draft'
  sceneId?: string
  objectId?: string
  assetId?: string
  useId?: string
  runId?: string
  generation?: number
  revision?: number
  progress?: number
  stage?: 'generating' | 'registering' | 'placing'
  materialized: boolean
}

export interface ProcessBoardScene {
  name: string
  start: number
  duration: number
  intent: string
}
export interface EditingProcessNode {
  id: string
  scope: 'outline' | 'sources' | 'root' | 'scene'
  state: 'working' | 'waiting' | 'issue' | 'done' | 'stopped'
  title: string
  body: string
  sceneId?: string
  start?: number
  duration?: number
  sceneName?: string
  assetId?: string
  media?: EditingMediaProcess
  check?: string
  confirmed?: boolean
  checkOnly?: boolean
  issue?: string
  history: string[]
}
export interface EditingProcessTree {
  boards: ProcessBoardScene[]
  nodes: EditingProcessNode[]
  planning?: boolean
}
