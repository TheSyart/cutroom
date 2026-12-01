import {
  isEmptyDraft,
  mergeDrafts,
  EMPTY_DRAFT,
  type ComposerDraft,
} from '../components/chat/composerDraft'
import { draftPromotions } from '../runtime/sessionDrafts'

/**
 * Unsent composer drafts, one per session, for this window: switching
 * chats keeps what was typed (text, chips, uploaded attachments) with the
 * chat it was typed in. Memory only; a reload starts empty.
 */
const drafts = new Map<string, ComposerDraft>()

export function saveComposerDraft(
  sessionId: string,
  draft: ComposerDraft,
): void {
  if (!sessionId) return
  if (isEmptyDraft(draft)) drafts.delete(sessionId)
  else
    drafts.set(sessionId, {
      text: draft.text,
      references: draft.references.map((ref) => ({ ...ref })),
      attachments: [...draft.attachments],
      ...(draft.timelineAttachments?.length
        ? { timelineAttachments: [...draft.timelineAttachments] }
        : {}),
    })
}

/** The saved draft of a session, removed from the store (null when none). */
export function takeComposerDraft(sessionId: string): ComposerDraft | null {
  const draft = drafts.get(sessionId) ?? null
  drafts.delete(sessionId)
  return draft
}

/** A refused send can arrive after this session's composer has remounted. */
const openDrafts = new Map<string, (draft: ComposerDraft) => void>()

export function bindComposerDraft(
  owner: string,
  receive: (draft: ComposerDraft) => void,
): () => void {
  openDrafts.set(owner, receive)
  const saved = takeComposerDraft(owner)
  if (saved) receive(saved)
  return () => {
    if (openDrafts.get(owner) === receive) openDrafts.delete(owner)
  }
}

export function returnComposerDraft(owner: string, draft: ComposerDraft): void {
  const receive = openDrafts.get(owner)
  if (receive) receive(draft)
  else
    saveComposerDraft(
      owner,
      mergeDrafts(takeComposerDraft(owner) ?? EMPTY_DRAFT, draft),
    )
}

/**
 * `next` is the session the draft `previous` became when its first message
 * was sent: the same chat, whose composer and dictation carry on (FIX-13).
 */
export function isDraftPromotion(
  previous: string | null | undefined,
  next: string | null | undefined,
): boolean {
  return Boolean(previous && next && draftPromotions.get(previous) === next)
}

/** Test seam. */
export function clearComposerDrafts(): void {
  drafts.clear()
  openDrafts.clear()
}
