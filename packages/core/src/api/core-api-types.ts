import type {
  ImageGenerationBackend,
  SubscriptionImageProvider,
} from '../media/image-gen/types'
import type { HarnessHost, HarnessHostOptions } from '../harness/host/host'
import type { WebFetchClient } from '../network/web-fetch-client'
import type { PreviewToolRunner } from '../workspace/preview-convert'

export interface CoreApiCreateOptions extends HarnessHostOptions {
  reviewSiteDirectory?: string
  reviewRoutes?: () => readonly import('../editing/production/reviewer').IndependentMediaRoute[]
  brandOutroDirectory?: string
  imageGenerationBackends?: Partial<
    Record<SubscriptionImageProvider, ImageGenerationBackend>
  >
  renderMotionFrame?: import('../editing/motion-export').RenderMotionFrame
  renderPipAssets?: import('../editing/motion-export').RenderPipAssets
  validateMotionFrame?: import('../editing/project-store').VideoProjectServiceOptions['validateMotionFrame']
  inspectMotionScene?: import('../editing/project-store').VideoProjectServiceOptions['inspectMotionScene']
  /**
   * Desktop: the original Agent Home whose saved DeepSeek models are imported
   * once into this profile. Null/absent: no import.
   */
  legacyModelHome?: string | null
  /** Test hook: use an existing host instead of creating one. */
  host?: HarnessHost | null
  appVersion?: string
  runtimeRevision?: string
  /** Host public HTTP client used by Skill imports and reference previews. */
  webFetchClient?: WebFetchClient | null
  /** Where the host writes its logs (REL-01); diagnostics show it. */
  logDirectory?: string | null
  /** Test hook: runs sips, qlmanage, textutil and osascript (BUG-10). */
  previewTools?: PreviewToolRunner | null
  /** Test hook: the platform the preview converters believe they are on. */
  previewPlatform?: NodeJS.Platform
  /** Desktop host callback to open an OAuth authorize URL in the system browser. */
  openExternal?: (url: string) => void | Promise<void>
}

export interface CoreRuntimeEventPayload {
  event: string
  [key: string]: unknown
}

export interface CoreRuntimeReplayPayload {
  sessionId: string
  afterSeq: number
  latestSeq: number
  format: 'projection'
  events: CoreRuntimeEventPayload[]
  [key: string]: unknown
}

/** A Task-panel row: a background job, a subagent session, or a workflow run. */
export interface CoreTaskRecord {
  id: string
  kind: 'job' | 'subagent' | 'workflow' | 'external-agent'
  delegation_id?: string
  backend?: string
  model?: string
  capabilities?: import('../harness/delegation/types').ExecutorCapabilities
  acceptance?: import('../harness/delegation/types').DelegationRunRecord['acceptance']
  receipt_id?: string
  usage?: import('../harness/delegation/types').DelegationRunRecord['usage']
  workspace_summary?: string
  recoverable?: boolean
  revision?: number
  job_kind?: string
  label: string
  description: string
  status: string
  session_id: string
  owner_id: string | null
  started_at: number
  finished_at: number | null
  exit_code?: number | null
  detail?: string | null
  depth?: number
  mode?: string
  last_stop_reason?: string | null
  /** Workflow runs: which tool started the run. */
  workflow_tool?: 'workflow' | 'ralph'
  /** Workflow runs: accepted `agent()` calls (Ralph: rounds started). */
  rounds?: number
  current_phase?: string | null
  call_id?: string | null
  agents?: Array<{
    seq: number
    label: string
    phase: string | null
    child_id: string
    outcome: string | null
  }>
  result?: string | null
}

export interface VideoWorkspaceConfig {
  configuredDir: string | null
  effectiveDir: string
  defaultDir: string
  source: 'config' | 'env' | 'default'
}
