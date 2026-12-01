import { randomBytes } from 'node:crypto'

/**
 * Grants for the Files pane (BUG-05, BUG-10). files.mediaUrl resolves a
 * file under the same checks as files.preview and hands the renderer
 * `app://workspace-media/<token>`; main looks the token up (files.mediaGrant,
 * main only). A streamable grant serves `absPath` — the file, or the PNG or
 * first page Core made of it; every grant names `filePath`, the file itself,
 * for 用默认应用打开 and 在访达中显示. The address carries no path, so nothing
 * the renderer puts in a request can name another file. A grant lasts ten
 * minutes; asking again for the same thing returns the grant still running.
 */

export const MEDIA_GRANT_TTL_MS = 10 * 60_000

export interface MediaGrant {
  /** 128 random bits, hex. */
  token: string
  /** What is served: the file, or a preview Core made of it. */
  absPath: string
  /** The canonical path of the file itself, resolved when the grant was made. */
  filePath: string
  /** Whether main serves `absPath`; otherwise the grant only names the file. */
  streamable: boolean
  sessionId: string
  mimeType: string
  /** File identity captured for a linked original. */
  identity?: string
  expiresAt: number
}

export function workspaceMediaUrl(token: string): string {
  return `app://workspace-media/${token}`
}

export interface MediaGrantOptions {
  /** Extend expiration on every successful `lookup()` while playback stays active. */
  sliding?: boolean
  /** Override grant lifetime in milliseconds (defaults to `MEDIA_GRANT_TTL_MS`). */
  ttlMs?: number
}

export class WorkspaceMediaGrants {
  private readonly byToken = new Map<string, MediaGrant>()
  /** What a grant is for → its token. */
  private readonly byFile = new Map<string, string>()
  private readonly policies = new Map<
    string,
    { sliding: boolean; ttlMs: number }
  >()

  constructor(
    private readonly now: () => number = () => Date.now(),
    private readonly ttlMs = MEDIA_GRANT_TTL_MS,
  ) {}

  grant(
    input: Omit<MediaGrant, 'token' | 'expiresAt'>,
    options?: MediaGrantOptions,
  ): MediaGrant {
    this.prune()
    const key = keyOf(input)
    const ttlMs = options?.ttlMs ?? this.ttlMs
    const sliding = options?.sliding === true
    const running = this.byToken.get(this.byFile.get(key) ?? '')
    if (running) {
      const existing = this.policies.get(running.token)
      const nextTtl = Math.max(existing?.ttlMs ?? this.ttlMs, ttlMs)
      const nextSliding = (existing?.sliding ?? false) || sliding
      if (nextSliding) {
        this.policies.set(running.token, {
          sliding: nextSliding,
          ttlMs: nextTtl,
        })
        running.expiresAt = Math.max(running.expiresAt, this.now() + nextTtl)
      }
      return running
    }
    const grant: MediaGrant = {
      token: randomBytes(16).toString('hex'),
      absPath: input.absPath,
      filePath: input.filePath,
      streamable: input.streamable,
      sessionId: input.sessionId,
      mimeType: input.mimeType,
      ...(input.identity ? { identity: input.identity } : {}),
      expiresAt: this.now() + ttlMs,
    }
    this.byToken.set(grant.token, grant)
    this.byFile.set(key, grant.token)
    if (sliding || ttlMs !== this.ttlMs)
      this.policies.set(grant.token, { sliding, ttlMs })
    return grant
  }

  /** The grant behind a token; null once it expired or was never made. */
  lookup(token: string): MediaGrant | null {
    this.prune()
    const grant = this.byToken.get(token) ?? null
    if (grant) {
      const policy = this.policies.get(token)
      if (policy?.sliding) {
        grant.expiresAt = Math.max(grant.expiresAt, this.now() + policy.ttlMs)
      }
    }
    return grant
  }

  private prune(): void {
    const now = this.now()
    for (const [token, grant] of this.byToken) {
      if (grant.expiresAt > now) continue
      this.byToken.delete(token)
      this.byFile.delete(keyOf(grant))
      this.policies.delete(token)
    }
  }
}

function keyOf(grant: Omit<MediaGrant, 'token' | 'expiresAt'>): string {
  return [
    grant.sessionId,
    grant.absPath,
    grant.filePath,
    grant.streamable,
    grant.mimeType,
    grant.identity,
  ].join('\0')
}
