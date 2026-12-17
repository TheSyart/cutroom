/**
 * Provider-neutral message, content-block, tool-schema, and error types shared
 * by the session log, ACP/CLI bridge, external MCP host, and editing tools.
 * Zero LLM SDK runtime dependencies.
 */

import { randomUUID } from 'node:crypto'

/** Mark an unreachable closed-union branch; throws with the offending value rendered. */
export function assertNever(value: never, context?: string): never {
  const rendered =
    (JSON.stringify(value) as string | undefined) ?? String(value)
  throw new Error(
    `unreachable variant${context ? ` in ${context}` : ''}: ${rendered}`,
  )
}

/**
 * Deep-freeze a value in place with an iterative traversal, guarding cycles.
 * AbortSignal objects are skipped so live cancellation continues to work.
 */
export function deepFreeze<T>(value: T): T {
  const seen = new WeakSet<object>()
  const pending: unknown[] = [value]
  while (pending.length > 0) {
    const node = pending.pop()
    if (node === null || typeof node !== 'object') continue
    if (node instanceof AbortSignal) continue
    if (seen.has(node)) continue
    seen.add(node)
    Object.freeze(node)
    for (const key of Object.keys(node)) {
      pending.push((node as Record<string, unknown>)[key])
    }
  }
  return value
}

/** Detach a JSON-shaped value from its source and deep-freeze the copy. */
export function frozenCopy<T>(value: T): T {
  return deepFreeze(structuredClone(value))
}

/** Model identities observed at the CLI boundary; absent evidence stays null. */
export interface CliModelSelection {
  selected: string | null
  sent: string | null
  confirmedEffort?: string
  confirmed: string | null
  source: string | null
}

/** Provider/model identity and replay metadata for an assistant message. */
export interface AssistantProvenance {
  provider: string
  model: string
  cliModel?: CliModelSelection
  replayState?: unknown
}

export interface ModelMessageSource extends AssistantProvenance {
  kind: 'model'
}

export interface ToolMessageSource {
  kind: 'tool'
  callId: string
}

export type ContextForm =
  | 'instructions'
  | 'catalog'
  | 'snapshot'
  | 'notice'
  | 'relay'
  | 'recall'

export interface ContextMessageSource {
  kind: 'context'
  producer: string
  form?: ContextForm
  summary?: string
}

export type MessageSource =
  | { kind: 'user' }
  | ContextMessageSource
  | ModelMessageSource
  | ToolMessageSource

export interface Message {
  readonly id: string
  readonly role: 'system' | 'user' | 'assistant'
  readonly content: ContentBlock[]
  readonly source: MessageSource
}

export interface UserMessage extends Message {
  readonly role: 'user'
}

export interface AssistantMessage extends Message {
  readonly role: 'assistant'
  readonly source: ModelMessageSource
}

export interface ToolResultMessage extends Message {
  readonly role: 'user'
  readonly content: [ToolResultBlock]
  readonly source: ToolMessageSource
}

/** Serializable provider or transport failure facts. */
export interface LlmFailure {
  readonly message: string
  readonly code: string
  readonly status?: number
  readonly providerRetryAfterMs?: number
  readonly requestId?: string
}

export interface TextBlock {
  type: 'text'
  text: string
}

export interface ReasoningBlock {
  type: 'reasoning'
  text: string
}

export interface ImageAttachmentRef {
  attachmentId: string
  mediaType: string
  bytes: number
  width?: number
  height?: number
}

export interface ImageBlock {
  type: 'image'
  attachment: ImageAttachmentRef
  recipientScope?: string
}

export interface ToolCallBlock {
  type: 'tool-call'
  id: string
  name: string
  arguments: string
}

export interface ToolResultBlock {
  type: 'tool-result'
  toolCallId: string
  content: ContentBlock[]
  isError?: boolean
}

export type ContentBlock =
  | TextBlock
  | ReasoningBlock
  | ImageBlock
  | ToolCallBlock
  | ToolResultBlock

export type ContentBlockType = ContentBlock['type']

export type FinishReason =
  | { kind: 'stop' }
  | { kind: 'tool-calls' }
  | { kind: 'max-tokens' }
  | { kind: 'aborted'; failure: LlmFailure }
  | { kind: 'error'; failure: LlmFailure }

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
}

export interface ReplayEnvelope {
  response: unknown
  blocks?: readonly unknown[]
}

export type StreamChunk =
  | { type: 'block-start'; index: number; blockType: ContentBlockType }
  | { type: 'text-delta'; index: number; text: string }
  | { type: 'reasoning-delta'; index: number; text: string }
  | {
      type: 'tool-call-delta'
      index: number
      id: string
      name?: string
      argumentsDelta: string
    }
  | { type: 'block-end'; index: number; block: ContentBlock }
  | { type: 'usage'; usage: TokenUsage }
  | { type: 'finish'; reason: FinishReason; replayState?: ReplayEnvelope }

/** JSON-schema description of a tool exposed to ACP/MCP clients. */
export interface ToolSchema {
  name: string
  description: string
  parameters: Record<string, unknown>
}

/** Historical session-log request header config shape (kept for log replay). */
export interface LlmCallConfig {
  provider: string
  model: string
  reasoningEffort?: string
  temperature?: number
  maxTokens?: number
  stop?: readonly string[]
}

export interface LlmCallConfigAdapterDefaults {
  reasoningEffort?: boolean
  maxTokens?: boolean
}

export function callConfigEquals(a: LlmCallConfig, b: LlmCallConfig): boolean {
  if (
    a.provider !== b.provider ||
    a.model !== b.model ||
    a.reasoningEffort !== b.reasoningEffort ||
    a.temperature !== b.temperature ||
    a.maxTokens !== b.maxTokens
  ) {
    return false
  }
  const aStop = a.stop ?? []
  const bStop = b.stop ?? []
  if (aStop.length !== bStop.length) return false
  return aStop.every((item, index) => item === bStop[index])
}

export const CONTEXT_SUMMARY_MAX_CHARS = 120

export function boundContextSummary(summary: string): string {
  return summary.length <= CONTEXT_SUMMARY_MAX_CHARS
    ? summary
    : `${summary.slice(0, CONTEXT_SUMMARY_MAX_CHARS - 1)}…`
}

export function freezeMessage<T extends Message>(message: T): T {
  return frozenCopy(message)
}

export function createMessage<T extends Omit<Message, 'id'>>(
  input: T,
): T & { readonly id: string } {
  return freezeMessage({ ...input, id: randomUUID() })
}

export function createUserMessage(input: {
  content: ContentBlock[]
  source: MessageSource
}): UserMessage {
  return createMessage({
    role: 'user' as const,
    content: input.content,
    source: input.source,
  })
}

export function userText(text: string): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  })
}

export function contextMessage(
  producer: string,
  text: string,
  extra: { form?: ContextForm; summary?: string } = {},
): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text }],
    source: {
      kind: 'context',
      producer,
      ...(extra.form === undefined ? {} : { form: extra.form }),
      ...(extra.summary === undefined
        ? {}
        : { summary: boundContextSummary(extra.summary) }),
    },
  })
}

export function createAssistantMessage(input: {
  content: ContentBlock[]
  source: AssistantProvenance
}): AssistantMessage {
  return createMessage({
    role: 'assistant' as const,
    content: input.content,
    source: { kind: 'model' as const, ...input.source },
  })
}

export function createToolResultMessage(input: {
  callId: string
  content: ContentBlock[]
  isError: boolean
}): ToolResultMessage {
  return freezeMessage({
    id: randomUUID(),
    role: 'user' as const,
    source: { kind: 'tool' as const, callId: input.callId },
    content: [
      {
        type: 'tool-result' as const,
        toolCallId: input.callId,
        content: input.content,
        isError: input.isError,
      },
    ],
  })
}

export function messageText(message: Pick<Message, 'content'>): string {
  return message.content
    .filter((block) => block.type === 'text')
    .map((block) => (block as { text: string }).text)
    .join('')
}

export function isTokenDelta(chunk: StreamChunk): boolean {
  switch (chunk.type) {
    case 'text-delta':
    case 'reasoning-delta':
      return chunk.text !== ''
    case 'tool-call-delta':
      return chunk.argumentsDelta !== '' || chunk.name !== undefined
    default:
      return false
  }
}

export const OFFLOADED_IMAGE_TEXT =
  '[image omitted to keep the request within its image limit; older images are omitted first. If this image is still needed, read its file again when a path is available; otherwise ask the user to attach it again.]'

export const CLEARED_IMAGE_TEXT = '[附件已清除]'

export const PREVIOUS_FRAME_TEXT =
  '[该帧已在前序步骤中呈现，为节省上下文此处省略原图；除非草稿版本更新，请勿重复读取。]'

export const OTHER_RECIPIENT_FRAME_TEXT =
  '[该关键帧仅授权给原模型路由，切换模型后已隐藏。]'

export function contentHasImage(content: readonly ContentBlock[]): boolean {
  return content.some(
    (block) =>
      block.type === 'image' ||
      (block.type === 'tool-result' && contentHasImage(block.content)),
  )
}

function mapImages(
  blocks: readonly ContentBlock[],
  replace: (
    block: Extract<ContentBlock, { type: 'image' }>,
  ) => ContentBlock | undefined,
): ContentBlock[] {
  let next: ContentBlock[] | undefined
  for (const [index, block] of blocks.entries()) {
    if (block.type === 'image') {
      const replacement = replace(block)
      if (replacement !== undefined) {
        next ??= blocks.slice(0, index)
        next.push(replacement)
        continue
      }
    }
    if (block.type === 'tool-result') {
      const content = mapImages(block.content, replace)
      if (content !== block.content) {
        next ??= blocks.slice(0, index)
        next.push({ ...block, content })
        continue
      }
    }
    next?.push(block)
  }
  return next ?? (blocks as ContentBlock[])
}

export function offloadMessageImages<T extends Message>(message: T): T {
  if (!contentHasImage(message.content)) return message
  const content = mapImages(message.content, (image) => ({
    type: 'text',
    text:
      image.recipientScope === undefined
        ? OFFLOADED_IMAGE_TEXT
        : PREVIOUS_FRAME_TEXT,
  }))
  return { ...message, content }
}

export class HarnessError extends Error {
  readonly code: string

  constructor(message: string, code: string, options?: ErrorOptions) {
    super(message, options)
    this.code = code
    this.name = new.target.name
  }
}

export const CONTEXT_WINDOW_EXCEEDED_CODE = 'CONTEXT_WINDOW_EXCEEDED'
export const QUOTA_EXCEEDED_CODE = 'QUOTA'
export const EMPTY_RESPONSE_CODE = 'EMPTY_RESPONSE'
export const INVALID_CREDENTIAL_CODE = 'INVALID_CREDENTIAL'

export interface LlmErrorOptions extends ErrorOptions {
  status?: number
  providerRetryAfterMs?: number
  requestId?: string
}

export class LlmError extends HarnessError {
  readonly failure: LlmFailure

  constructor(message: string, code: string, options?: LlmErrorOptions) {
    super(message || 'Agent request failed', code || 'UNKNOWN', options)
    this.name = 'LlmError'
    const status = options?.status
    const delay = options?.providerRetryAfterMs
    const requestId = options?.requestId
    this.failure = Object.freeze({
      message: this.message,
      code: this.code,
      ...(status !== undefined &&
      Number.isInteger(status) &&
      status >= 100 &&
      status <= 599
        ? { status }
        : {}),
      ...(delay !== undefined && Number.isFinite(delay) && delay > 0
        ? { providerRetryAfterMs: delay }
        : {}),
      ...(requestId ? { requestId } : {}),
    })
  }
}

export function errorChain(value: unknown): string {
  const path = new Set<unknown>()
  const render = (current: unknown): string => {
    if (path.has(current)) return '<circular cause>'
    path.add(current)
    try {
      if (!(current instanceof Error)) {
        if (typeof current === 'object' && current !== null) {
          const descriptor = Object.getOwnPropertyDescriptor(current, 'message')
          if (
            descriptor !== undefined &&
            'value' in descriptor &&
            typeof descriptor.value === 'string'
          ) {
            return descriptor.value
          }
        }
        return String(current)
      }
      const message = current.message === '' ? current.name : current.message
      const members =
        current instanceof AggregateError && current.errors.length > 0
          ? ` [${current.errors.map(render).join('; ')}]`
          : ''
      const causeText =
        current.cause === undefined || current.cause === null
          ? ''
          : render(current.cause)
      const cause =
        causeText === '' || causeText === message ? '' : `: ${causeText}`
      return `${message}${members}${cause}`
    } catch {
      return '<unrenderable value>'
    } finally {
      path.delete(current)
    }
  }
  return render(value)
}

export function normalizeLlmFailure(value: unknown): LlmFailure {
  if (value instanceof LlmError) return value.failure
  if (value instanceof HarnessError) {
    return Object.freeze({
      message: value.message || 'Agent bridge failed',
      code: value.code,
    })
  }
  if (value instanceof Error) {
    return Object.freeze({
      message: errorChain(value) || 'Agent bridge failed',
      code: 'UNKNOWN',
    })
  }
  let message = 'Agent bridge failed'
  try {
    const rendered = String(value)
    if (rendered.length > 0) message = rendered
  } catch {
    // hostile coercion
  }
  return Object.freeze({ message, code: 'UNKNOWN' })
}
