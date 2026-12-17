// Turn-level notices (terminal error) and goal mutations.
import type { ConversationDefinition } from '../assembler'
import { failureMessage, isEvent } from '../events'
import type { GoalChatData, TurnErrorChatData } from '../types'
import { CHAT_SYNTHETIC_SEQ_OFFSETS, chatNode } from './common'

/** Terminal turn failure recorded on the turn's end reason. */
export const turnErrorDefinition: ConversationDefinition<TurnErrorChatData> = {
  kind: 'turnError',
  target: 'chat',
  match: (event) =>
    isEvent(event, 'turn/end') && event.data.reason.kind === 'error'
      ? { id: String(event.seq), role: 'start' }
      : null,
  start: (_context, match) => {
    const event = match.event
    if (!isEvent(event, 'turn/end') || event.data.reason.kind !== 'error')
      throw new Error('turnError start requires an error turn/end')
    const failure = event.data.reason.error
    return {
      turn: event.data.turn,
      seq: event.seq,
      time: event.time,
      message: failureMessage(failure),
      code: failure.code,
      ...(failure.status === undefined ? {} : { status: failure.status }),
    }
  },
  update: (context) => context.state,
  buildViewNode: (context) =>
    context.state === undefined
      ? null
      : chatNode(
          context,
          'turnError',
          context.state.seq + CHAT_SYNTHETIC_SEQ_OFFSETS.turnNotice,
          context.state,
        ),
}

/** Goal mutations as inline rows. */
export const goalDefinition: ConversationDefinition<GoalChatData> = {
  kind: 'goal',
  target: 'chat',
  match: (event) =>
    isEvent(event, 'goal/change')
      ? { id: String(event.seq), role: 'start' }
      : null,
  start: (_context, match) => {
    if (!isEvent(match.event, 'goal/change'))
      throw new Error('goal start requires goal/change')
    const data = match.event.data
    const base = {
      seq: match.event.seq,
      time: match.event.time,
      operation: data.operation,
    }
    if (data.operation === 'clear') {
      return {
        ...base,
        goalId: data.cleared.id,
        revision: data.cleared.revision,
      }
    }
    const goal = data.goal
    return {
      ...base,
      goalId: goal.id,
      revision: goal.revision,
      objective: goal.objective,
      phase: goal.phase,
      roundsStarted: data.roundsStarted,
      maxGoalRounds: goal.maxGoalRounds,
      ...(goal.blockedReason === undefined
        ? {}
        : { blockedReason: goal.blockedReason }),
    }
  },
  update: (context) => context.state,
  buildViewNode: (context) =>
    context.state === undefined
      ? null
      : chatNode(context, 'goal', context.state.seq, context.state),
}
