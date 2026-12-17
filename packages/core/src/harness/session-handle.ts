/**
 * Lightweight session handle passed to Cutroom tools, approval, and question
 * services in place of the removed built-in LLM `Agent` loop.
 */

import type { Session } from '../session-log/session'
import type { UserMessage } from '../types/messages'

export interface SessionPosition {
  readonly turn: number
  readonly step: number
}

export interface SessionHandle {
  readonly id: string
  readonly session: Session
  readonly owner?: string
  readonly position: SessionPosition
  inject(message: UserMessage): void
}

export function createSessionHandle(session: Session): SessionHandle {
  return {
    id: session.id,
    session,
    owner: undefined,
    get position(): SessionPosition {
      let turn = 0
      let step = 0
      for (const event of session.events) {
        if (event.type === 'turn/start') {
          turn = event.data.turn
          step = 0
        } else if (event.type === 'step/start') {
          step = event.data.step
        }
      }
      return { turn, step }
    },
    inject(message: UserMessage): void {
      session.append('user/message', message, {
        surfaceOp: 'append',
      })
    },
  }
}
