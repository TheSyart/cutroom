import type { ProjectBaseSettings } from '../project-manifest'
import type { VideoProject } from '../types'

interface ProjectSettingsChange {
  settings: ProjectBaseSettings
  expectedSettings: ProjectBaseSettings
}

export type HistorySnapshot = VideoProject | ProjectSettingsChange

export interface HistoryEntry {
  projectId: string
  revision: number
  undo: HistorySnapshot[]
  redo: HistorySnapshot[]
}
