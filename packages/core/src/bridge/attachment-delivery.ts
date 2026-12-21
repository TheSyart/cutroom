/**
 * Structured user attachment resolution and durable delivery receipts
 * (`bridge/attachment-delivery`) across Codex, Claude Code, and Antigravity (A3).
 *
 * Design guarantees:
 * 1. SessionLog (`user/message`) and CLI dispatch share the exact same
 *    validated `ContentBlock[]` produced by `createSubmittedUserMessage`.
 * 2. Attachments are dereferenced via persistent Cutroom attachment IDs inside
 *    the current project/session/provider scope, so references remain readable
 *    even after disconnect or restart.
 * 3. Every attachment produces a sanitized delivery receipt (`sent`,
 *    `extracted_text`, `controlled_path`, `unsupported`, or `missing`) without
 *    logging raw bytes or credentials.
 * 4. When any requested attachment is `missing` or `unsupported`, an explicit
 *    prompt notice informs the model of the real reason so edits depending on
 *    that attachment stay pending instead of guessing.
 */
import type { Session } from '../session-log/session'
import type { SessionEvent } from '../session-log/types'
import { ownEventsStartIndex } from './session-bindings'
import type { CliBridgeProviderId as CliBridgeId } from '../config/model-config'

export type AttachmentDeliveryStatus =
  'sent' | 'extracted_text' | 'controlled_path' | 'unsupported' | 'missing'

export type AttachmentDeliveryMethod =
  | 'local_image_path'
  | 'stream_json_image_block'
  | 'acp_image_block'
  | 'extracted_text'
  | 'controlled_path'

export interface AttachmentDeliveryItem {
  attachmentId: string
  kind: 'image' | 'document' | 'file'
  mime: string
  name?: string
  status: AttachmentDeliveryStatus
  deliveryMethod?: AttachmentDeliveryMethod
  reason?: string
}

export interface AttachmentDeliveryReceipt {
  version: 1
  turnId: string
  messageId: string
  projectId: string | null
  driver: CliBridgeId
  items: AttachmentDeliveryItem[]
  recordedAt: string
}

export interface ResolvedCliAttachment {
  attachmentId: string
  kind: 'image' | 'document' | 'file'
  mime: string
  name?: string
  /** Persistent file path inside Cutroom's attachment store (never arbitrary host path). */
  localPath?: string
  /** Raw bytes for inline protocol encoding (Claude stream-json / ACP image block). */
  bytes?: Buffer
  /** Extracted document text when available. */
  extractedText?: string
  /** Non-empty when the attachment could not be resolved or its backing file is missing. */
  missingReason?: string
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'bridge/attachment-delivery': AttachmentDeliveryReceipt
  }
}

export function buildAttachmentFailureNotice(
  items: readonly AttachmentDeliveryItem[],
): string {
  const failed = items.filter(
    (item) => item.status === 'missing' || item.status === 'unsupported',
  )
  if (failed.length === 0) return ''
  const lines = failed.map((item) => {
    const label = item.name
      ? `${item.name} (${item.attachmentId})`
      : item.attachmentId
    const reason =
      item.status === 'missing'
        ? `Missing or unreadable attachment (${item.reason ?? 'attachment_missing'})`
        : `Provider cannot receive this media type (${item.reason ?? 'unsupported_capability'})`
    return `- ${label}: ${reason}`
  })
  return [
    '[Attachment status] The following items were unavailable. Explain the reason and defer edits that require them. Do not guess.',
    ...lines,
  ].join('\n')
}

export function classifyNonImageAttachment(
  att: ResolvedCliAttachment,
): AttachmentDeliveryItem {
  if (att.missingReason) {
    return {
      attachmentId: att.attachmentId,
      kind: att.kind,
      mime: att.mime,
      ...(att.name ? { name: att.name } : {}),
      status: 'missing',
      reason: att.missingReason,
    }
  }
  if (att.extractedText !== undefined) {
    return {
      attachmentId: att.attachmentId,
      kind: 'document',
      mime: att.mime,
      ...(att.name ? { name: att.name } : {}),
      status: 'extracted_text',
      deliveryMethod: 'extracted_text',
    }
  }
  if (att.localPath) {
    return {
      attachmentId: att.attachmentId,
      kind: att.kind,
      mime: att.mime,
      ...(att.name ? { name: att.name } : {}),
      status: 'controlled_path',
      deliveryMethod: 'controlled_path',
    }
  }
  return {
    attachmentId: att.attachmentId,
    kind: att.kind,
    mime: att.mime,
    ...(att.name ? { name: att.name } : {}),
    status: 'missing',
    reason: 'attachment_unreadable',
  }
}

export function recordAttachmentDelivery(
  session: Session,
  receipt: Omit<AttachmentDeliveryReceipt, 'version' | 'recordedAt'>,
): AttachmentDeliveryReceipt {
  const payload: AttachmentDeliveryReceipt = {
    version: 1,
    ...receipt,
    recordedAt: new Date().toISOString(),
  }
  session.append('bridge/attachment-delivery', payload)
  return payload
}

export function projectAttachmentDeliveries(
  session: Pick<Session, 'header' | 'events'>,
): Array<AttachmentDeliveryReceipt & { seq: number }> {
  const results: Array<AttachmentDeliveryReceipt & { seq: number }> = []
  const start = ownEventsStartIndex(session)
  for (let i = start; i < session.events.length; i += 1) {
    const event: SessionEvent | undefined = session.events[i]
    if (!event || event.type !== 'bridge/attachment-delivery') continue
    const data = event.data
    if (data && data.version === 1 && Array.isArray(data.items)) {
      results.push({ ...data, seq: event.seq })
    }
  }
  return results
}
