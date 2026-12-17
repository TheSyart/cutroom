import type { ConversationDefinition } from '../assembler'
import { assistantDefinition } from './assistant'
import { nextStepInboxDefinition, userMetaDefinition } from './ledgers'
import { contextDefinition, userDefinition } from './messages'
import { goalDefinition, turnErrorDefinition } from './notices'
import { toolDefinition } from './tool'
import {
  bridgeDispatchFactDefinition,
  bridgeHandoffFactDefinition,
  requestContextFactDefinition,
  todosFactDefinition,
  turnTailDefinition,
} from './turn'

/** Every Definition feeding the `chat` target (plus its state-only ledgers). */
export const CHAT_DEFINITIONS: readonly ConversationDefinition[] = [
  userMetaDefinition,
  nextStepInboxDefinition,
  userDefinition,
  contextDefinition,
  assistantDefinition,
  toolDefinition,
  turnErrorDefinition,
  goalDefinition,
  turnTailDefinition,
  todosFactDefinition,
  requestContextFactDefinition,
  bridgeDispatchFactDefinition,
  bridgeHandoffFactDefinition,
] as readonly ConversationDefinition[]
