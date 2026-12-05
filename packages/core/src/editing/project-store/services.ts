import type { MotionContext, MotionTarget } from '../motion-authoring'
import { ProjectFiles } from './io-files'
import { ProjectRepository } from './io-timeline'
import { ProjectManifestWriter } from './io-manifest'
import { ProjectWorkspace } from './workspace'
import { ProjectHistory } from './history'
import { ProjectSettings } from './settings'
import { ProjectMotion } from './motion'
import { ProjectPlayback } from './media-playback'
import { ProjectAssetImports } from './media-import'
import { ProjectAssetRelinking } from './media-relink'
import { ProjectResources } from './media-resources'
import { ProjectMutations } from './mutations'
import { ProjectAnalysis } from './media-analysis'
import { ProjectQueries } from './queries'
import type { VideoProjectServiceOptions } from './contracts'
import { recoverEditingStaging } from '../staging'

/** Per-service composition root. All domains share the original session lifetime,
 * timeline lock and undo stack. Constructors only wire dependencies. */
export class ProjectStoreServices {
  readonly now: () => Date
  readonly files: ProjectFiles
  readonly repository: ProjectRepository
  readonly manifests: ProjectManifestWriter
  readonly workspace: ProjectWorkspace
  readonly history: ProjectHistory
  readonly settings: ProjectSettings
  readonly motion: ProjectMotion
  readonly playback: ProjectPlayback
  readonly imported: ProjectAssetImports
  readonly relink: ProjectAssetRelinking
  readonly resources: ProjectResources
  readonly mutations: ProjectMutations
  readonly analysis: ProjectAnalysis
  readonly queries: ProjectQueries
  constructor(
    readonly options: VideoProjectServiceOptions,
    inspectMotionTarget: (ctx: MotionContext) => Promise<MotionTarget>,
  ) {
    this.now = options.now ?? (() => new Date())
    this.files = new ProjectFiles(options)
    this.repository = new ProjectRepository(this)
    this.manifests = new ProjectManifestWriter(this)
    this.workspace = new ProjectWorkspace(this)
    this.history = new ProjectHistory(this)
    this.settings = new ProjectSettings(this)
    this.motion = new ProjectMotion(this, inspectMotionTarget)
    this.playback = new ProjectPlayback(this)
    this.imported = new ProjectAssetImports(this)
    this.relink = new ProjectAssetRelinking(this)
    this.resources = new ProjectResources(this)
    this.mutations = new ProjectMutations(this)
    this.analysis = new ProjectAnalysis(this)
    this.queries = new ProjectQueries(this)
    if (options.stateRoot) void recoverEditingStaging()
  }
}
