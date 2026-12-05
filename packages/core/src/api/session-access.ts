import { DRAFT_SESSION_PREFIX } from '../sessions/constants'
import type { HarnessHost } from '../harness/host/host'
import type { ViewScope } from '../harness/host/scope'
import { InvalidSessionError } from './chat-service'

export class SessionAccess {
  constructor(private readonly host: HarnessHost) {}

  viewedSession(view: ViewScope | undefined) {
    const id = String(view?.sessionId ?? '').trim()
    if (!id || id.startsWith(DRAFT_SESSION_PREFIX)) return null
    const entry = this.host.kept.sessionStore.get(id)
    return entry && !entry.archived_at ? entry : null
  }

  requireReadableSessionId(
    sessionId: string | null | undefined,
    operation: string,
  ): string {
    return this.requireReadableSession(
      String(sessionId ?? '').trim(),
      operation,
    ).id
  }

  requireReadableLogSession(
    sessionId: string | null | undefined,
    operation: string,
  ): string {
    const id = String(sessionId ?? '').trim()
    if (id && !id.startsWith(DRAFT_SESSION_PREFIX)) {
      const indexed = this.host.kept.sessionStore.get(id)
      if (indexed === null && this.host.sessions.has(id)) {
        const root = this.host.lineage(id)?.chain[0]?.sessionId
        if (root !== undefined && root !== id) {
          this.requireReadableSession(root, operation)
          return id
        }
      }
    }
    return this.requireReadableSession(id, operation).id
  }

  requireReadableSession(
    sessionId: string,
    operation: string,
  ): { id: string; archived_at?: string | null } {
    if (!sessionId)
      throw new InvalidSessionError(
        `${operation} requires a real sessionId`,
        null,
      )
    if (sessionId.startsWith(DRAFT_SESSION_PREFIX))
      throw new InvalidSessionError(
        `${operation} cannot read draft session ${sessionId}`,
        sessionId,
      )
    const session = this.host.kept.sessionStore.get(sessionId)
    if (!session || session.archived_at)
      throw new InvalidSessionError(
        `${operation} received unknown session ${sessionId}`,
        sessionId,
      )
    return session
  }
}
