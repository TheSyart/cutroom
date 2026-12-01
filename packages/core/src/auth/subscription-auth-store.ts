/**
 * Sealed OAuth credential store (`<stateRoot>/oauth_credentials.json`).
 *
 * Strictly isolated from `model_config.json` (API keys) and external CLI
 * credentials (`~/.codex/auth.json`) so the three access modes never overwrite
 * or leak into each other.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  isSealedSecret,
  type SecretSealer,
} from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'

export const OAUTH_CREDENTIALS_FILE = 'oauth_credentials.json'

export interface OAuthTokenRecord {
  access: string
  refresh: string
  /** Epoch milliseconds when `access` expires. */
  expires: number
  accountId: string | null
  email?: string | null
  updatedAt: string
}

interface StoredOAuthTokenRecord {
  access: string
  refresh: string
  expires: number
  accountId: string | null
  email?: string | null
  updatedAt: string
}

interface StoredOAuthFile {
  schemaVersion: 1
  codex?: StoredOAuthTokenRecord | null
  preferences?: {
    ignoreExternalCodex?: boolean
  }
}

export interface LoadedOAuthState {
  codex: OAuthTokenRecord | null
  codexUnreadable: boolean
  ignoreExternalCodex: boolean
}

function fieldContext(provider: string, field: 'access' | 'refresh'): string {
  return `${OAUTH_CREDENTIALS_FILE}#${provider}/${field}`
}

function sealValue(
  plain: string,
  context: string,
  sealer?: SecretSealer | null,
): string {
  if (!sealer || !sealer.available) return plain
  return sealer.seal(plain, context)
}

function openValue(
  stored: string,
  context: string,
  sealer?: SecretSealer | null,
): { value: string | null; unreadable: boolean } {
  if (!stored) return { value: null, unreadable: false }
  if (!isSealedSecret(stored)) return { value: stored, unreadable: false }
  if (!sealer) return { value: null, unreadable: true }
  try {
    return { value: sealer.open(stored, context), unreadable: false }
  } catch {
    return { value: null, unreadable: true }
  }
}

export class SubscriptionAuthStore {
  readonly filePath: string

  constructor(
    stateRoot: string,
    private readonly sealer?: SecretSealer | null,
  ) {
    this.filePath = join(stateRoot, OAUTH_CREDENTIALS_FILE)
  }

  private readRaw(): StoredOAuthFile {
    if (!existsSync(this.filePath)) return { schemaVersion: 1 }
    try {
      const parsed = JSON.parse(
        readFileSync(this.filePath, 'utf8'),
      ) as Partial<StoredOAuthFile>
      if (!parsed || typeof parsed !== 'object') return { schemaVersion: 1 }
      return {
        schemaVersion: 1,
        ...(parsed.codex ? { codex: parsed.codex } : {}),
        ...(parsed.preferences ? { preferences: parsed.preferences } : {}),
      }
    } catch {
      return { schemaVersion: 1 }
    }
  }

  private writeRaw(next: StoredOAuthFile): void {
    mkdirSync(dirname(this.filePath), { recursive: true, mode: 0o700 })
    durableReplaceSync(this.filePath, `${JSON.stringify(next, null, 2)}\n`)
    if (process.platform !== 'win32') {
      try {
        chmodSync(this.filePath, 0o600)
      } catch {
        // Ignore restricted FS.
      }
    }
  }

  load(): LoadedOAuthState {
    const raw = this.readRaw()
    const ignoreExternalCodex = Boolean(raw.preferences?.ignoreExternalCodex)
    const stored = raw.codex
    if (!stored || typeof stored !== 'object') {
      return { codex: null, codexUnreadable: false, ignoreExternalCodex }
    }
    const access = openValue(
      String(stored.access ?? ''),
      fieldContext('openai_codex', 'access'),
      this.sealer,
    )
    const refresh = openValue(
      String(stored.refresh ?? ''),
      fieldContext('openai_codex', 'refresh'),
      this.sealer,
    )
    if (access.unreadable || refresh.unreadable) {
      return { codex: null, codexUnreadable: true, ignoreExternalCodex }
    }
    if (!access.value || !refresh.value) {
      return { codex: null, codexUnreadable: false, ignoreExternalCodex }
    }
    return {
      codex: {
        access: access.value,
        refresh: refresh.value,
        expires: Number.isFinite(stored.expires) ? stored.expires : 0,
        accountId:
          typeof stored.accountId === 'string' && stored.accountId
            ? stored.accountId
            : null,
        ...(typeof stored.email === 'string' && stored.email
          ? { email: stored.email }
          : {}),
        updatedAt:
          typeof stored.updatedAt === 'string'
            ? stored.updatedAt
            : new Date().toISOString(),
      },
      codexUnreadable: false,
      ignoreExternalCodex,
    }
  }

  saveCodex(record: OAuthTokenRecord): void {
    const raw = this.readRaw()
    const sealed: StoredOAuthTokenRecord = {
      access: sealValue(
        record.access,
        fieldContext('openai_codex', 'access'),
        this.sealer,
      ),
      refresh: sealValue(
        record.refresh,
        fieldContext('openai_codex', 'refresh'),
        this.sealer,
      ),
      expires: record.expires,
      accountId: record.accountId,
      ...(record.email ? { email: record.email } : {}),
      updatedAt: record.updatedAt,
    }
    this.writeRaw({
      ...raw,
      schemaVersion: 1,
      codex: sealed,
      preferences: {
        ...(raw.preferences ?? {}),
        ignoreExternalCodex: false,
      },
    })
  }

  clearCodex(options: { ignoreExternalCodex?: boolean } = {}): void {
    const raw = this.readRaw()
    const next: StoredOAuthFile = {
      schemaVersion: 1,
      preferences: {
        ...(raw.preferences ?? {}),
        ...(options.ignoreExternalCodex !== undefined
          ? { ignoreExternalCodex: options.ignoreExternalCodex }
          : {}),
      },
    }
    this.writeRaw(next)
  }

  setIgnoreExternalCodex(ignore: boolean): void {
    const raw = this.readRaw()
    this.writeRaw({
      ...raw,
      schemaVersion: 1,
      preferences: {
        ...(raw.preferences ?? {}),
        ignoreExternalCodex: ignore,
      },
    })
  }
}
