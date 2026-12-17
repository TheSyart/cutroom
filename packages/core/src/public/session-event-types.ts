/**
 * Browser-safe session-log vocabulary for the renderer.
 */

import type * as _bridgeAttachmentDelivery from '../bridge/attachment-delivery'
import type * as _bridgeHandoffDelivery from '../bridge/handoff-delivery'
import type * as _bridgeSessionBindings from '../bridge/session-bindings'
import type * as _bridgeToolOutcomes from '../bridge/tool-outcomes'
import type * as _approvalPresets from '../harness/approval/presets'
import type * as _approvalService from '../harness/approval/service'
import type * as _goalTypes from '../session-log/legacy-goal-events'
import type * as _projector from '../harness/projection/projector'
import type * as _questions from '../harness/questions/service'
import type * as _sandboxPolicy from '../harness/sandbox/policy'

export type SessionEventAugmentations = [
  typeof _bridgeAttachmentDelivery,
  typeof _bridgeHandoffDelivery,
  typeof _bridgeSessionBindings,
  typeof _bridgeToolOutcomes,
  typeof _approvalPresets,
  typeof _approvalService,
  typeof _goalTypes,
  typeof _projector,
  typeof _questions,
  typeof _sandboxPolicy,
]

export type {
  EditingTodoStage,
  EpochHeader,
  JsonValue,
  RequestContext,
  RequestHeaderReason,
  SessionEvent,
  SessionEventMap,
  SessionEventType,
  SessionHeader,
  SurfaceOp,
  TodoBoardPayload,
  TodoItem,
  TurnBudgetReason,
  TurnEndReason,
} from '../session-log/types'
export type {
  AssistantMessage,
  ContentBlock,
  ContentBlockType,
  FinishReason,
  ImageAttachmentRef,
  LlmFailure,
  Message,
  MessageSource,
  StreamChunk,
  TokenUsage,
  ToolResultMessage,
  ToolSchema,
  UserMessage,
} from '../types/messages'
export type {
  SessionHistoryPage,
  WireSessionEvent,
  WireTruncation,
} from '../session-log/history'
export type { SessionLineage } from '../harness/host/host'
export type {
  ProviderDispatch,
  ProviderDispatchOutcome,
  ProviderDispatchReason,
  ProviderSessionBinding,
  ProviderSessionDriver,
} from '../bridge/session-bindings'
export type {
  AttachmentDeliveryItem,
  AttachmentDeliveryMethod,
  AttachmentDeliveryReceipt,
  AttachmentDeliveryStatus,
} from '../bridge/attachment-delivery'
export type {
  HandoffDeliveryRecord,
  HandoffDeliveryState,
} from '../bridge/handoff-delivery'
export type {
  ProjectToolOutcome,
  ProjectToolOutcomeOrigin,
  ProjectToolOutcomeStatus,
  ProjectToolOutcomeSubordinateIds,
} from '../bridge/tool-outcomes'
