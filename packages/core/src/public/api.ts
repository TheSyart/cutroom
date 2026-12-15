export type { CoverSet, CoverVariant } from '../editing/cover-service'
export type {
  CoverBinding,
  CoverBrief,
  CoverReference,
} from '../editing/cover-brief'
export type { MessageReference } from '../harness/host/message-references'
export type {
  MotionBeatProbe,
  MotionHoldSample,
} from '../editing/motion-inspection'
export { motionSceneSchema, motionObjectSchema } from '../editing/motion'
export type {
  MotionAuditIssue,
  MotionFrameValidationResult,
  MotionInspectionResult,
  MotionInspectionCaption,
} from '../editing/motion-authoring'
export type {
  MotionLayerFilter,
  RenderMotionFrameOptions,
  RenderedPipAssets,
} from '../editing/motion-export'
export { CoreApi } from '../api/core-api'
export { GeneratedResourceLibrary } from '../media/resource-library'
export type { ResourceScanReport } from '../media/resource-library-scan'
export type { ResourcePlacement } from '../media/resource-placements'
export { resolveProjectAudioOriginal } from '../media/project-audio-original'
export {
  resolveGeneratedVisualOriginal,
  resolveProjectVideoOriginal,
} from '../media/project-visual-original'
export type { VisualOriginalEvidence } from '../media/project-visual-original'
export type {
  GeneratedResource,
  ResourceLibraryQuery,
  ResourceOriginal,
  ResourceProjectUse,
  ResourceSource,
} from '../media/resource-library'
export const renderVideoProject: typeof import('../editing/export').renderVideoProject =
  async (...args) =>
    (await import('../editing/export')).renderVideoProject(...args)
export type {
  MasterAudioCalibration,
  LoudnessMeasurement,
} from '../editing/master-audio'
export const calibrateProjectAudio: typeof import('../editing/master-audio').calibrateProjectAudio =
  async (...args) =>
    (await import('../editing/master-audio')).calibrateProjectAudio(...args)
export type { CoreApiCreateOptions } from '../api/core-api'
export { coreOperationKeys, invokeCoreOperation } from '../api/operations'
export type {
  CoreIpcErrorEnvelope,
  CoreOperationArgs,
  CoreOperationContext,
  CoreOperationKey,
  CoreOperationResult,
} from '../api/operations'
export type { ViewScope } from '../harness/host/scope'
export { EnvironmentError } from '../environment/errors'
// BUG-10: main checks again right before 用默认应用打开.
export { isOpenableFile } from '../workspace/open-policy'
export type {
  CommandCompletion,
  CommandDescriptor,
  CommandInvocationResult,
  CommandSurface,
} from '../commands/types'
export type { MemoryScope } from '../memory/patch'
export type {
  ModelFacts,
  ModelFactsSource,
  ModelKind,
  ReasoningControl,
} from '../model/metadata/lookup'
export type {
  ConnectionFix,
  DiscoveredFactField,
  DiscoveredModel,
  DiscoveryErrorCode,
  ParserId,
  ProbeErrorCode,
  ProbeResult,
} from '../model/discovery'
export type {
  ModelAccessOverviewOptions,
  ModelAccessOverviewPayload,
  ModelConnectionInput,
  ModelDefaultsInput,
  ModelDiscoveryInput,
  ModelDiscoveryPayload,
  ModelEntriesSaveInput,
  ModelEntryLifecycle,
  ModelEntryReplaceInput,
  ModelMetadataChange,
  ModelMetadataDiff,
  ModelMetadataRefreshInput,
  RejectedModelEntryPayload,
} from '../api/services/model-service'
export type {
  CodexCatalogModel,
  CodexLoginMethod,
  CodexSubscriptionStatus,
} from '../auth/codex-subscription-auth'
export type {
  CliBridgeId,
  CliBridgeModel,
  CliBridgeQuota,
  CliBridgeQuotaPool,
  CliBridgeStatus,
  ExternalCliMcpState,
} from '../bridge/types'
export type {
  ExternalAgentPluginId,
  ExternalAgentPluginInstallState,
  ExternalAgentPluginStatus,
  ExternalAgentPluginsOverview,
} from '../bridge/external-plugin-installer'
export type { ProviderBillingCategory } from '../llm/catalog'
export type {
  ProviderAccountQuota,
  ProviderBalanceQuota,
  ProviderCodingPlanQuota,
  ProviderQuotaWindow,
} from '../model/provider-quota'
export type {
  VideoGenConfigPatch,
  VideoGenConfigPublic,
  VideoGenProviderId,
  VideoGenTestOutcome,
  VideoGenTestRequest,
} from '../media-gen/video-gen-service'
export type {
  AudioGenConfigPatch,
  AudioGenConfigPublic,
  AudioGenProviderId,
  AudioGenTestOutcome,
  AudioGenTestRequest,
} from '../media-gen/audio-gen-service'
export type { ModelTestRecord } from '../api/services/model-test-log'
export type {
  CliBridgeProviderId,
  ModelAuthMode,
  ModelCliBridgeConfig,
  ModelEntryDetected,
  ModelEntryLimits,
  ModelEntryMetadata,
  ModelEntrySampling,
  ModelMetadataField,
  ModelProtocol,
  SubscriptionProviderId,
} from '../config/model-config'
export type {
  CompactionDecision,
  DiscardedItem,
} from '../memory/compaction-models'
export type {
  ContextBreakdownCategory,
  ContextBreakdownCategoryKey,
  ContextCompactDisabledReason,
  ContextLastUsageSummary,
  SessionContextBreakdown,
} from '../harness/compaction/context-breakdown'
export type {
  CutroomCompactionSettings,
  CutroomConfigMigrationReceipt,
  CutroomConfigPatch,
  CutroomConfigSummary,
  CutroomModelDefaults,
} from '../config/cutroom-config'
export type {
  GitFileStatus,
  GitRemoteInfo,
  GitRemoteProvider,
  GitStatusResult,
} from '../workspace/git'
export type { GitWorktreeSummary } from '../workspace/git-worktrees'
export type { PullRequestSummary } from '../workspace/git-pull-requests'
export type {
  GitHubIssueComment,
  GitHubIssueDetail,
  GitHubIssueListFilter,
  GitHubIssueListItem,
  GitHubIssueListResult,
  GitHubLabel,
  GitHubRunDetail,
  GitHubRunJob,
  GitHubRunListItem,
  GitHubRunListResult,
  PullRequestBrowserStatus,
  PullRequestBrowserUnavailableReason,
  PullRequestCheck,
  PullRequestChecksState,
  PullRequestDetail,
  PullRequestDiffResult,
  PullRequestListFilter,
  PullRequestListItem,
  PullRequestListResult,
  PullRequestReviewDecision,
} from '../workspace/pull-request-browser'
export type {
  WorkspaceFileEntry,
  WorkspaceFileReadResult,
} from '../workspace/files'
export type { WorkspaceSnapshot } from '../workspace/snapshot'
export type {
  FilePreviewInput,
  FilePreviewResult,
  FileStatInput,
  FileStatResult,
} from '../workspace/file-preview'
export type { TerminalEvent, TerminalSummary } from '../workspace/terminal'
export type {
  CoreHookAuditRecordPayload,
  CoreHookMatchItemPayload,
  CoreHooksAuditPayload,
  CoreHooksConfigPayload,
  CoreHooksMatchPayload,
  CoreHooksMetadataPayload,
  CoreHooksTestRunPayload,
  CoreHooksValidationPayload,
} from '../api/services/hooks-service'
export type {
  InvalidSkillPayload,
  SkillDeletePayload,
  SkillDetailPayload,
  SkillImportPayload,
  SkillInfoPayload,
  SkillListPayload,
  SkillValidationPayload,
} from '../api/services/skill-service'
export type {
  SkillImportFailure,
  SkillImportFailureCode,
  SkillImportSource,
  ImportedSkill,
} from '../skills/import'
export type { CoreTaskRecord } from '../api/core-api'
export { sanitizeForWire } from '../session-log/history'
export type { RawSessionTap } from '../harness/host/host'
export type {
  SessionHistoryPage,
  WireSessionEvent,
} from './session-event-types'
export type {
  SessionLineage,
  SubagentChildView,
} from '../harness/host/session-views'

export type { ReferencePreview } from '../workspace/reference-preview'
export type { ReferenceSiteIcon } from '../workspace/reference-site-icon'

export {
  agentTitle,
  agentSourceLabel,
  agentPhaseLabel,
  delegationNeedsExit,
} from '../runtime/agent-view'
export type { AgentView, AgentBackend, AgentPhase } from '../runtime/agent-view'

export type { CliModelSelection } from '../llm/types'

export { parseByteRange, type ByteRange } from '../editing/review/byte-range'
