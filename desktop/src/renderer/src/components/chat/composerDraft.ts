import type { TimelineChip } from '@emperor/core/editing'
import type { AttachmentRef, MessageReference } from '../../types'

/** Everything the composer holds for one message that has not been sent. */
export interface ComposerDraft {
  text: string
  references: MessageReference[]
  timelineAttachments?: TimelineChip[]
  attachments: AttachmentRef[]
}

export const EMPTY_DRAFT: Readonly<ComposerDraft> = Object.freeze({
  text: '',
  references: [],
  attachments: [],
})

export function isEmptyDraft(draft: ComposerDraft): boolean {
  return (
    draft.text.trim().length === 0 &&
    draft.attachments.length === 0 &&
    !draft.timelineAttachments?.length
  )
}

/**
 * Put `incoming` into a composer that may already hold text: an empty
 * composer takes it as is; otherwise it goes after a blank line, chips
 * moving with it, so nothing the user typed is overwritten.
 */
export function mergeDrafts(
  current: ComposerDraft,
  incoming: ComposerDraft,
): ComposerDraft {
  const timeline = [...(current.timelineAttachments ?? [])]
  for (const ref of incoming.timelineAttachments ?? [])
    if (!timeline.some((item) => sameTimelineAttachment(item, ref)))
      timeline.push(ref)
  const tray = timeline.length ? { timelineAttachments: timeline } : {}
  const currentText = current.text.trimEnd()
  const attachments = [...current.attachments]
  for (const item of incoming.attachments)
    if (!attachments.some((existing) => existing.id === item.id))
      attachments.push(item)
  if (currentText.length === 0)
    return {
      text: incoming.text,
      references: incoming.references.map((ref) => ({ ...ref })),
      ...tray,
      attachments,
    }
  if (incoming.text.length === 0 || incoming.text === current.text)
    return {
      text: current.text,
      references: current.references.map((ref) => ({ ...ref })),
      ...tray,
      attachments,
    }
  const offset = currentText.length + 2
  return {
    text: `${currentText}\n\n${incoming.text}`,
    references: [
      ...current.references
        .filter((ref) => ref.end <= currentText.length)
        .map((ref) => ({ ...ref })),
      ...incoming.references.map((ref) => ({
        ...ref,
        start: ref.start + offset,
        end: ref.end + offset,
      })),
    ],
    ...tray,
    attachments,
  }
}

/** IDs are generated on each handoff; the same saved target may be selected twice. */
export function sameTimelineAttachment(
  a: TimelineChip,
  b: TimelineChip,
): boolean {
  if (a.id === b.id) return true
  const left = a.timeline
  const right = b.timeline
  return (
    a.label === b.label &&
    left.sessionId === right.sessionId &&
    left.projectId === right.projectId &&
    left.revision === right.revision &&
    left.draft?.runId === right.draft?.runId &&
    left.draft?.generation === right.draft?.generation &&
    left.sceneVersion === right.sceneVersion &&
    left.start === right.start &&
    left.end === right.end &&
    JSON.stringify(left.target) === JSON.stringify(right.target)
  )
}
