// Tool call Definition: tool/call (running) → tool/result (settled), with
// approval escalations (`approval/*`) and ask_user_question (`question/*`).
import type { WireSessionEvent } from '@emperor/core/runtime-contract'
import type {
  ConversationDefinition,
  ConversationLink,
  ConversationMatch,
  ConversationNodeContext,
} from '../assembler'
import { isAppendSurfaceEvent, isEvent } from '../events'
import type {
  ToolApprovalView,
  ToolChatData,
  ToolQuestionView,
  ToolResultView,
} from '../types'
import {
  chatNode,
  closedBoundary,
  contextLocation,
  stepOf,
  turnOf,
} from './common'

interface ToolCallFacts {
  readonly callId: string
  readonly name: string
  readonly argsRaw: string
  readonly argsTruncated: boolean
  readonly turn: number
  readonly step: number
  readonly time: number
  readonly seq: number
}

interface ToolState {
  readonly call: ToolCallFacts | undefined
  readonly result: ToolResultView | undefined
  readonly approvals: readonly ToolApprovalView[]
  readonly question: ToolQuestionView | undefined
}

const EMPTY_STATE: ToolState = {
  call: undefined,
  result: undefined,
  approvals: [],
  question: undefined,
}

function resultCallId(event: WireSessionEvent): string | undefined {
  if (!isEvent(event, 'tool/result') || !isAppendSurfaceEvent(event))
    return undefined
  return String(event.data.message.source.callId)
}

function applyMatch(state: ToolState, match: ConversationMatch): ToolState {
  const event = match.event
  if (isEvent(event, 'tool/call')) {
    return {
      ...state,
      call: {
        callId: String(event.data.callId),
        name: event.data.name,
        argsRaw: event.data.arguments,
        argsTruncated: event.wire?.field === 'arguments',
        turn: event.data.turn,
        step: event.data.step,
        time: event.time,
        seq: event.seq,
      },
    }
  }
  if (isEvent(event, 'tool/result')) {
    const block = event.data.message.content[0]
    return {
      ...state,
      result: {
        seq: event.seq,
        time: event.time,
        content: block.content,
        isError: block.isError === true,
        ...(event.data.error === undefined ? {} : { error: event.data.error }),
        ...(event.data.meta === undefined ? {} : { meta: event.data.meta }),
        ...(event.wire?.field === 'result' ? { truncated: true } : {}),
      },
    }
  }
  if (isEvent(event, 'approval/asked')) {
    return {
      ...state,
      approvals: [
        ...state.approvals,
        {
          id: event.data.id,
          toolName: event.data.toolName,
          ...(event.data.reason === undefined
            ? {}
            : { reason: event.data.reason }),
        },
      ],
    }
  }
  if (isEvent(event, 'approval/decided')) {
    const id = event.data.id
    return {
      ...state,
      approvals: state.approvals.map((approval) =>
        approval.id === id
          ? { ...approval, outcome: event.data.outcome }
          : approval,
      ),
    }
  }
  if (isEvent(event, 'question/asked')) {
    const data = event.data
    return {
      ...state,
      question: {
        id: data.id,
        questions: data.questions,
        ...(data.intent === undefined ? {} : { intent: data.intent }),
      },
    }
  }
  if (isEvent(event, 'question/answered')) {
    const previous = state.question
    if (previous === undefined || previous.id !== event.data.id) return state
    const data = event.data
    return {
      ...state,
      question:
        'answers' in data
          ? { ...previous, answers: data.answers, outcome: 'answered' }
          : { ...previous, outcome: data.outcome },
    }
  }
  return state
}

function fold(context: ConversationNodeContext<ToolState>): ToolState {
  let state = EMPTY_STATE
  for (const match of context.matches) state = applyMatch(state, match)
  return state
}

export const toolDefinition: ConversationDefinition<ToolState> = {
  kind: 'tool',
  target: 'chat',
  links: (event) => {
    const links: ConversationLink[] = []
    if (isEvent(event, 'approval/asked') && event.data.callId !== undefined)
      links.push({ ns: 'approval', key: event.data.id, id: event.data.callId })
    if (isEvent(event, 'question/asked') && event.data.callId !== undefined)
      links.push({ ns: 'question', key: event.data.id, id: event.data.callId })
    return links
  },
  match: (event) => {
    if (isEvent(event, 'tool/call'))
      return { id: String(event.data.callId), role: 'start' }
    const callId = resultCallId(event)
    if (callId !== undefined) return { id: callId, role: 'update' }
    if (isEvent(event, 'approval/asked') || isEvent(event, 'question/asked'))
      return event.data.callId === undefined
        ? null
        : { id: event.data.callId, role: 'update' }
    if (isEvent(event, 'approval/decided'))
      return { via: { ns: 'approval', key: event.data.id }, role: 'update' }
    if (isEvent(event, 'question/answered'))
      return { via: { ns: 'question', key: event.data.id }, role: 'update' }
    return null
  },
  start: (_context, match) => applyMatch(EMPTY_STATE, match),
  update: (context, match) => applyMatch(context.state, match),
  buildViewNode: (context) => {
    const state = context.state ?? fold(context)
    const result = state.result
    const call = state.call
    if (call === undefined && result === undefined) return null
    const location = contextLocation(context)
    const turn = call?.turn ?? turnOf(location)?.turn ?? 0
    const step = call?.step ?? stepOf(location)?.step ?? 0
    const interrupted =
      result === undefined &&
      closedBoundary(context.start?.location) !== undefined
    const data: ToolChatData = {
      callId: call?.callId ?? context.id,
      name: call?.name ?? '',
      argsRaw: call?.argsRaw ?? '',
      turn,
      step,
      time: call?.time ?? result?.time ?? 0,
      status:
        result !== undefined
          ? 'settled'
          : interrupted
            ? 'interrupted'
            : 'running',
      approvals: state.approvals,
      ...(call?.argsTruncated === true ? { argsTruncated: true } : {}),
      ...(result === undefined ? {} : { result }),
      ...(state.question === undefined ? {} : { question: state.question }),
    }
    const anchor =
      call?.seq ?? result?.seq ?? context.matches[0]?.event.seq ?? 0
    return chatNode(context, 'tool', anchor, data)
  },
}
