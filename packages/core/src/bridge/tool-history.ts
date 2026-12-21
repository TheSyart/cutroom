import {
  createAssistantMessage,
  createToolResultMessage,
} from '../types/messages'
import type { VideoProject } from '../editing/types'
import type { ToolExecutionResult } from '../harness/tools/definition'
import type { Session } from '../session-log/session'
import { ownEventsStartIndex } from './session-bindings'
import {
  applyMediaAuthorizationToReceipt,
  hashToolArguments,
  projectToolOutcomes,
  reconcileInterruptedOperation,
  recordToolOutcome,
  summarizeToolArguments,
  type ProjectToolOutcomeSubordinateIds,
} from './tool-outcomes'

/** Keep the provider transcript paired even when independent MCP calls settle out of order. */
export function finishBridgeTool(
  session: Session,
  callSeq: number,
  provider: string,
  result: ToolExecutionResult,
): void {
  const call = session.events[callSeq]
  if (call?.type !== 'tool/call')
    throw new Error('Missing recorded CLI tool call')
  const { turn, step, callId, name, arguments: args } = call.data
  const context = { surfaceOp: 'append' as const, sourceEventSeqs: [callSeq] }
  session.append(
    'assistant/message',
    {
      turn,
      step,
      message: createAssistantMessage({
        source: { provider, model: '' },
        content: [{ type: 'tool-call', id: callId, name, arguments: args }],
      }),
    },
    context,
  )
  session.append(
    'tool/result',
    {
      turn,
      step,
      message: createToolResultMessage({
        callId,
        content: result.content,
        isError: result.isError,
      }),
      ...(result.meta !== undefined ? { meta: result.meta } : {}),
      ...(result.error?.info ? { error: result.error.info } : {}),
    },
    context,
  )
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'mcp/request': {
      callId: string
      connectionId: string
      signature: string
      name: string
      arguments: string
      projectId: string | null
      revisionBefore?: number | null
    }
    'mcp/receipt': {
      callId: string
      result: Pick<ToolExecutionResult, 'isError' | 'content' | 'meta'>
    }
  }
}

export interface BeginExternalCallOptions {
  /** Parsed tool arguments for canonical parameter hashing (falls back to raw JSON parsing). */
  parsedArgs?: unknown
  /** Live project snapshot before execution (used for crash reconciliation & revisionBefore). */
  liveProject?: Pick<
    VideoProject,
    'projectId' | 'revision' | 'lastMutation'
  > | null
  /** Whether the same callId is currently running in-flight in this process. */
  isInFlight?: boolean
  /** Whether the current caller is authorized to receive media/image blocks on replayed receipts. */
  mediaAuthorized?: boolean
  /** Subordinate identifiers recorded on `bridge/tool-outcome`. */
  subordinateIds?: ProjectToolOutcomeSubordinateIds
  /** Source label (defaults to `'external_mcp'`). */
  source?: string
}

/** Standalone terminals have a transport connection, but no Cutroom model turn. */
export function beginExternalCall(
  session: Session,
  callId: string,
  connectionId: string,
  name: string,
  args: string,
  projectId: string | null,
  options: BeginExternalCallOptions = {},
): ToolExecutionResult | undefined {
  let parsedForHash: unknown = options.parsedArgs
  if (parsedForHash === undefined) {
    try {
      parsedForHash = JSON.parse(args)
    } catch {
      parsedForHash = args
    }
  }
  const signature = hashToolArguments(name, parsedForHash)
  const startIdx = ownEventsStartIndex(session)
  let priorRequest:
    | (Extract<Session['events'][number], { type: 'mcp/request' }> & {
        seq: number
      })
    | undefined
  let priorReceipt:
    | (Extract<Session['events'][number], { type: 'mcp/receipt' }> & {
        seq: number
      })
    | undefined
  for (let i = startIdx; i < session.events.length; i += 1) {
    const ev = session.events[i]
    if (!ev) continue
    if (
      ev.type === 'mcp/request' &&
      ev.data.callId === callId &&
      !priorRequest
    ) {
      priorRequest = ev
    } else if (ev.type === 'mcp/receipt' && ev.data.callId === callId) {
      priorReceipt = ev
    }
  }

  const outcomes = projectToolOutcomes(session)
  const priorOutcomeStarted = outcomes.startedByOperationId.get(callId)
  const priorOutcomeLatest = outcomes.latestByOperationId.get(callId)

  if (priorRequest || priorOutcomeStarted) {
    const priorHash =
      priorOutcomeStarted?.argumentsHash ?? priorRequest?.data.signature
    // Legacy `mcp/request` hashed `[name, rawArgs]` directly; accept exact raw match too.
    const sameArguments =
      priorHash === signature ||
      (priorRequest !== undefined &&
        priorRequest.data.name === name &&
        priorRequest.data.arguments === args)

    if (!sameArguments) {
      return {
        isError: true,
        content: [{ type: 'text', text: '此操作 ID 已由另一组参数使用。' }],
        meta: {
          code: 'id_conflict',
          operation: {
            callId,
            projectId,
            toolName: name,
            status: 'failed',
            code: 'id_conflict',
          },
        },
        error: {
          message: '此操作 ID 已由另一组参数使用。',
          info: { name: 'ToolError', code: 'id_conflict' },
        },
      }
    }

    if (priorReceipt) {
      const { result: gated } = applyMediaAuthorizationToReceipt(
        priorReceipt.data.result,
        options.mediaAuthorized ?? true,
      )
      return gated
    }

    if (options.isInFlight) {
      const text = '该操作正在执行中，请勿重复提交。'
      return {
        isError: true,
        content: [{ type: 'text', text }],
        meta: {
          code: 'operation_in_progress',
          operation: {
            callId,
            projectId,
            toolName: name,
            status: 'running',
            code: 'operation_in_progress',
          },
        },
        error: {
          message: text,
          info: { name: 'ToolError', code: 'operation_in_progress' },
        },
      }
    }

    // No receipt was persisted before crash/disconnect: verify against live timeline.json!
    const revisionBefore =
      priorOutcomeStarted?.revisionBefore ??
      priorRequest?.data.revisionBefore ??
      null
    const reconciled = reconcileInterruptedOperation({
      operationId: callId,
      toolName: name,
      expectedProjectId: priorOutcomeStarted?.projectId ?? projectId,
      revisionBefore,
      draft: priorOutcomeStarted?.draft,
      liveProject: options.liveProject,
    })

    if (reconciled.kind === 'applied') {
      const operation = {
        callId,
        projectId: options.liveProject?.projectId ?? projectId,
        source: options.source ?? 'external_mcp',
        turnId: connectionId,
        toolName: name,
        status: 'succeeded' as const,
        mutated: true,
        revisionBefore: reconciled.revisionBefore,
        revisionAfter: reconciled.revisionAfter,
        recoveredFromLastMutation: true,
        commits: [
          {
            revisionBefore:
              reconciled.revisionBefore ?? reconciled.revisionAfter - 1,
            revisionAfter: reconciled.revisionAfter,
            summary: reconciled.summary,
            targets: [],
          },
        ],
      }
      const recoveredResult: Pick<
        ToolExecutionResult,
        'isError' | 'content' | 'meta'
      > = {
        isError: false,
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              recovered: true,
              status: 'applied',
              operationId: callId,
              projectId: operation.projectId,
              revisionBefore: reconciled.revisionBefore,
              revisionAfter: reconciled.revisionAfter,
              summary: reconciled.summary,
              at: reconciled.at,
            }),
          },
        ],
        meta: { operation },
      }
      recordToolOutcome(session, {
        operationId: callId,
        projectId: operation.projectId,
        origin: 'external_mcp',
        source: options.source ?? 'external_mcp',
        turnId: connectionId,
        toolName: name,
        argumentsHash: signature,
        argumentsSummary: summarizeToolArguments(parsedForHash),
        status: 'applied',
        mutated: true,
        revisionBefore: reconciled.revisionBefore,
        revisionAfter: reconciled.revisionAfter,
        targets: [],
        recoveredFromLastMutation: true,
        ...(options.subordinateIds
          ? { subordinateIds: options.subordinateIds }
          : {}),
      })
      session.append('mcp/receipt', {
        callId,
        result: recoveredResult,
      })
      return recoveredResult
    }

    // Proof insufficient (overwritten by newer commit, draft/media/export, or missing commit):
    // record `needs_reconcile` and NEVER auto-replay.
    if (priorOutcomeLatest?.status !== 'needs_reconcile') {
      recordToolOutcome(session, {
        operationId: callId,
        projectId,
        origin: 'external_mcp',
        source: options.source ?? 'external_mcp',
        turnId: connectionId,
        toolName: name,
        argumentsHash: signature,
        argumentsSummary: summarizeToolArguments(parsedForHash),
        status: 'needs_reconcile',
        mutated: false,
        revisionBefore,
        revisionAfter: options.liveProject?.revision ?? null,
        targets: [],
        reconcileReason: reconciled.reason,
        ...(options.subordinateIds
          ? { subordinateIds: options.subordinateIds }
          : {}),
      })
    }
    return {
      isError: true,
      content: [{ type: 'text', text: reconciled.detail }],
      meta: {
        code: 'needs_reconcile',
        operation: {
          callId,
          projectId,
          source: options.source ?? 'external_mcp',
          turnId: connectionId,
          toolName: name,
          status: 'needs_reconcile',
          mutated: false,
          revisionBefore,
          revisionAfter: options.liveProject?.revision ?? null,
          reconcileReason: reconciled.reason,
        },
      },
      error: {
        message: reconciled.detail,
        info: { name: 'ToolError', code: 'needs_reconcile' },
      },
    }
  }

  // Persist intent BEFORE tool execution so crashes leave durable evidence.
  const revisionBefore = options.liveProject?.revision ?? null
  session.append('mcp/request', {
    callId,
    connectionId,
    name,
    arguments: args,
    signature,
    projectId,
    revisionBefore,
  })
  recordToolOutcome(session, {
    operationId: callId,
    projectId,
    origin: 'external_mcp',
    source: options.source ?? 'external_mcp',
    turnId: connectionId,
    toolName: name,
    argumentsHash: signature,
    argumentsSummary: summarizeToolArguments(parsedForHash),
    status: 'started',
    mutated: false,
    revisionBefore,
    revisionAfter: null,
    targets: [],
    ...(options.subordinateIds
      ? { subordinateIds: options.subordinateIds }
      : {}),
  })
}
