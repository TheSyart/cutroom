/**
 * GPT Subscription (OpenAI Codex OAuth) authentication & catalog service.
 *
 * Design guarantees:
 * 1. Credential isolation: Cutroom's own OAuth tokens live encrypted in
 *    `SubscriptionAuthStore`; external `~/.codex/auth.json` is never deleted
 *    when disconnecting, and refreshing it uses the same exclusive `.lock`
 *    file discipline as `codex-auth.ts` so terminal Codex is never logged out.
 * 2. Single-flight refresh: concurrent requests share one in-flight refresh
 *    promise so refresh tokens are never rotated twice concurrently.
 * 3. Live catalog with reliable fallback: prefers `codex debug models` when
 *    the Codex CLI is installed, and falls back to `@earendil-works/pi-ai`'s
 *    bundled `openai-codex` model list (`gpt-5.6-sol`, `gpt-5.6-luna`, etc.).
 */
import { execFile } from 'node:child_process'
import {
  chmodSync,
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  realpathSync,
  statSync,
  unlinkSync,
  writeSync,
} from 'node:fs'
import { DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS } from '../config/cutroom-defaults'
import { resolveCliExecutable } from '../bridge/cli-executable'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { openaiCodexProvider } from '@earendil-works/pi-ai/providers/openai-codex'
import { OPENAI_CODEX_MODELS } from '@earendil-works/pi-ai/providers/openai-codex.models'
import { durableReplaceSync } from '../store/persistence'
import type { SecretSealer } from '../security/secret-sealer'
import {
  SubscriptionAuthStore,
  type OAuthTokenRecord,
} from './subscription-auth-store'

const execFileAsync = promisify(execFile)

const JWT_AUTH_CLAIM = 'https://api.openai.com/auth'
const JWT_PROFILE_CLAIM = 'https://api.openai.com/profile'
const TOKEN_REFRESH_MARGIN_MS = 120_000
const EXTERNAL_LOCK_STALE_MS = 3 * 60 * 60_000
const EXTERNAL_LOCK_TIMEOUT_MS = 8_000

export type CodexLoginMethod = 'browser' | 'device_code'
export type CodexAuthSource = 'cutroom_oauth' | 'codex_cli' | null
export type CodexSubscriptionState =
  'signed_in' | 'signing_in' | 'expired' | 'signed_out'

export interface CodexDeviceCodePrompt {
  userCode: string
  verificationUri: string
}

export interface CodexSubscriptionStatus {
  provider: 'openai_codex'
  state: CodexSubscriptionState
  source: CodexAuthSource
  accountLabel: string | null
  accountId: string | null
  expiresAt: number | null
  localCodexAvailable: boolean
  authUrl: string | null
  deviceCode: CodexDeviceCodePrompt | null
  error: string | null
}

export interface CodexCatalogModel {
  id: string
  name: string
  description: string
  contextWindow: number
  maxTokens: number
  vision: boolean
  reasoning: boolean
  efforts: string[]
  defaultEffort: string | null
}

export interface CodexSubscriptionAuthOptions {
  sealer?: SecretSealer | null
  /** Override `~/.codex/auth.json` location (tests). */
  externalAuthPath?: string
  /** Hook invoked with the browser authorize URL during login. */
  openExternal?: (url: string) => void | Promise<void>
  /** Override token refresh (tests). */
  refreshFn?: (refreshToken: string) => Promise<{
    access: string
    refresh: string
    expires: number
    accountId: string | null
  }>
  /** Override `codex debug models` runner (tests). */
  runCodexModels?: () => Promise<string | null>
  /** Override live `chatgpt.com/backend-api/codex/models` fetch (tests). */
  fetchCodexModels?: (input: {
    accessToken: string
    accountId: string | null
  }) => Promise<string | null>
  /** Override `now()` clock (tests). */
  now?: () => number
}

interface ParsedJwtClaims {
  accountId: string | null
  email: string | null
  expMs: number | null
}

interface ExternalCodexAuthFile {
  raw: Record<string, unknown>
  access: string
  refresh: string
  accountId: string | null
  email: string | null
  expires: number
}

export function decodeCodexJwt(token: string): ParsedJwtClaims {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || !parts[1])
      return { accountId: null, email: null, expMs: null }
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(
      Buffer.from(normalized, 'base64').toString('utf8'),
    ) as Record<string, unknown>
    const auth =
      payload[JWT_AUTH_CLAIM] && typeof payload[JWT_AUTH_CLAIM] === 'object'
        ? (payload[JWT_AUTH_CLAIM] as Record<string, unknown>)
        : null
    const profile =
      payload[JWT_PROFILE_CLAIM] &&
      typeof payload[JWT_PROFILE_CLAIM] === 'object'
        ? (payload[JWT_PROFILE_CLAIM] as Record<string, unknown>)
        : null
    const accountId =
      typeof auth?.chatgpt_account_id === 'string' && auth.chatgpt_account_id
        ? auth.chatgpt_account_id
        : null
    const email =
      typeof profile?.email === 'string' && profile.email
        ? profile.email
        : typeof payload.email === 'string' && payload.email
          ? payload.email
          : null
    const expMs =
      typeof payload.exp === 'number' && Number.isFinite(payload.exp)
        ? payload.exp * 1000
        : null
    return { accountId, email, expMs }
  } catch {
    return { accountId: null, email: null, expMs: null }
  }
}

export function bundledCodexModels(): CodexCatalogModel[] {
  const models = Object.values(OPENAI_CODEX_MODELS) as Array<{
    id: string
    name?: string
    contextWindow?: number
    maxTokens?: number
    input?: readonly string[]
    reasoning?: boolean
  }>
  const preferredOrder = [
    'gpt-5.6-sol',
    'gpt-5.6-luna',
    'gpt-5.6-terra',
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.3-codex-spark',
  ]
  const rank = (id: string) => {
    const idx = preferredOrder.indexOf(id)
    return idx === -1 ? 999 : idx
  }
  return models
    .slice()
    .sort((a, b) => rank(a.id) - rank(b.id))
    .map((model) => {
      const efforts = model.id.startsWith('gpt-5.6')
        ? ['low', 'medium', 'high', 'xhigh', 'max']
        : ['low', 'medium', 'high', 'xhigh']
      return {
        id: model.id,
        name: model.name || model.id,
        description: model.id.includes('sol')
          ? '旗舰主力，适合复杂整片精剪与精细动效创作'
          : model.id.includes('luna')
            ? '轻量高速，适合日常改字幕、快剪与审校'
            : 'OpenAI Codex 订阅模型',
        contextWindow: Math.max(
          model.contextWindow || 0,
          DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS,
        ),
        maxTokens: model.maxTokens || 65_536,
        vision: Array.isArray(model.input)
          ? model.input.includes('image')
          : true,
        reasoning: Boolean(model.reasoning),
        efforts,
        defaultEffort: model.id.includes('luna') ? 'medium' : 'high',
      }
    })
}

export function parseCodexDebugModelsOutput(
  output: string,
): CodexCatalogModel[] {
  const start = output.indexOf('{')
  if (start === -1) return []
  try {
    const parsed = JSON.parse(output.slice(start)) as {
      models?: Array<Record<string, unknown>>
    }
    if (!Array.isArray(parsed.models)) return []
    const bundled = new Map(bundledCodexModels().map((m) => [m.id, m]))
    return parsed.models
      .filter((entry) => entry && entry.visibility === 'list')
      .sort(
        (a, b) =>
          (typeof a.priority === 'number' ? a.priority : 999) -
          (typeof b.priority === 'number' ? b.priority : 999),
      )
      .flatMap((entry): CodexCatalogModel[] => {
        const slug = typeof entry.slug === 'string' ? entry.slug.trim() : ''
        if (!slug) return []
        const known = bundled.get(slug)
        const levels = Array.isArray(entry.supported_reasoning_levels)
          ? (entry.supported_reasoning_levels as Array<Record<string, unknown>>)
              .map((lvl) => (typeof lvl?.effort === 'string' ? lvl.effort : ''))
              .filter(Boolean)
          : []
        const defaultEffort =
          typeof entry.default_reasoning_level === 'string' &&
          entry.default_reasoning_level
            ? entry.default_reasoning_level
            : (known?.defaultEffort ??
              (levels.includes('high') ? 'high' : (levels[0] ?? null)))
        const rawCtx =
          typeof entry.context_window === 'number' &&
          Number.isFinite(entry.context_window) &&
          entry.context_window > 0
            ? Math.round(entry.context_window)
            : null
        const modalities = Array.isArray(entry.input_modalities)
          ? (entry.input_modalities as unknown[]).filter(
              (item): item is string => typeof item === 'string',
            )
          : null
        const supportsVision = modalities
          ? modalities.includes('image')
          : (known?.vision ?? !slug.includes('spark'))
        return [
          {
            id: slug,
            name:
              typeof entry.display_name === 'string' && entry.display_name
                ? entry.display_name
                : (known?.name ?? slug),
            description:
              typeof entry.description === 'string' && entry.description
                ? entry.description
                : (known?.description ?? 'OpenAI Codex 订阅模型'),
            contextWindow:
              rawCtx ??
              known?.contextWindow ??
              DEFAULT_MODEL_CONTEXT_WINDOW_TOKENS,
            maxTokens: known?.maxTokens ?? 65_536,
            vision: supportsVision,
            reasoning: levels.length > 0 || (known?.reasoning ?? true),
            efforts:
              levels.length > 0
                ? levels
                : (known?.efforts ?? ['low', 'medium', 'high']),
            defaultEffort,
          },
        ]
      })
  } catch {
    return []
  }
}

function readExternalCodexAuth(filePath: string): ExternalCodexAuthFile | null {
  if (!existsSync(filePath)) return null
  try {
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as Record<
      string,
      unknown
    >
    const tokens =
      raw.tokens && typeof raw.tokens === 'object'
        ? (raw.tokens as Record<string, unknown>)
        : null
    const access =
      typeof tokens?.access_token === 'string' ? tokens.access_token.trim() : ''
    const refresh =
      typeof tokens?.refresh_token === 'string'
        ? tokens.refresh_token.trim()
        : ''
    if (!access || !refresh) return null
    const jwt = decodeCodexJwt(access)
    const idToken =
      typeof tokens?.id_token === 'string'
        ? decodeCodexJwt(tokens.id_token)
        : null
    const accountId =
      (typeof tokens?.account_id === 'string' && tokens.account_id) ||
      jwt.accountId ||
      idToken?.accountId ||
      null
    const email = idToken?.email ?? jwt.email ?? null
    return {
      raw,
      access,
      refresh,
      accountId,
      email,
      expires: jwt.expMs ?? 0,
    }
  } catch {
    return null
  }
}

async function withExternalAuthLock<T>(
  authPath: string,
  fn: () => Promise<T>,
): Promise<T> {
  const lockPath = `${authPath}.lock`
  const deadline = Date.now() + EXTERNAL_LOCK_TIMEOUT_MS
  let acquired = false
  while (!acquired) {
    try {
      const fd = openSync(lockPath, 'wx', 0o600)
      writeSync(fd, `${process.pid}\n`)
      closeSync(fd)
      acquired = true
    } catch {
      try {
        const st = statSync(lockPath)
        if (Date.now() - st.mtimeMs > EXTERNAL_LOCK_STALE_MS) {
          unlinkSync(lockPath)
          continue
        }
      } catch {
        // Lock removed concurrently; retry immediately.
      }
      if (Date.now() >= deadline) break
      await new Promise((resolve) => setTimeout(resolve, 120))
    }
  }
  try {
    return await fn()
  } finally {
    if (acquired) {
      try {
        unlinkSync(lockPath)
      } catch {
        // Ignore cleanup errors.
      }
    }
  }
}

const CODEX_MODELS_CLIENT_VERSION = '1.0.0'
const CODEX_MODELS_FETCH_TIMEOUT_MS = 6_000

async function defaultFetchCodexModels(input: {
  accessToken: string
  accountId: string | null
}): Promise<string | null> {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    CODEX_MODELS_FETCH_TIMEOUT_MS,
  )
  try {
    const res = await fetch(
      `https://chatgpt.com/backend-api/codex/models?client_version=${CODEX_MODELS_CLIENT_VERSION}`,
      {
        headers: {
          Authorization: `Bearer ${input.accessToken}`,
          ...(input.accountId ? { 'ChatGPT-Account-Id': input.accountId } : {}),
          Accept: 'application/json',
          'User-Agent': `codex_cli_rs/${CODEX_MODELS_CLIENT_VERSION}`,
        },
        signal: controller.signal,
      },
    )
    if (!res.ok) return null
    const text = await res.text()
    return text.includes('{') ? text : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function defaultRunCodexModels(): Promise<string | null> {
  const discovered = resolveCliExecutable('codex')
  const rawCandidates = [
    ...(discovered ? [discovered] : []),
    '/opt/homebrew/bin/codex',
    '/usr/local/bin/codex',
  ]
  const seen = new Set<string>()
  const candidates: string[] = []
  for (const bin of rawCandidates) {
    if (!existsSync(bin)) continue
    let canonical = bin
    try {
      canonical = realpathSync(bin)
    } catch {
      // Keep original path if realpath fails.
    }
    if (seen.has(canonical)) continue
    seen.add(canonical)
    candidates.push(bin)
  }
  for (const bin of candidates) {
    try {
      const { stdout } = await execFileAsync(bin, ['debug', 'models'], {
        timeout: 10_000,
        killSignal: 'SIGKILL',
        maxBuffer: 20 * 1024 * 1024,
        env: {
          ...process.env,
          PATH: ['/opt/homebrew/bin', '/usr/local/bin', process.env.PATH ?? '']
            .filter(Boolean)
            .join(':'),
        },
      })
      if (stdout && stdout.includes('{')) return stdout
    } catch {
      continue
    }
  }
  return null
}

async function defaultRefreshCodexToken(refreshToken: string): Promise<{
  access: string
  refresh: string
  expires: number
  accountId: string | null
}> {
  const provider = openaiCodexProvider()
  const oauth = provider.auth?.oauth
  if (!oauth?.refresh) {
    throw new Error('OpenAI Codex OAuth refresh is unavailable')
  }
  const refreshed = await oauth.refresh({
    type: 'oauth',
    access: '',
    refresh: refreshToken,
    expires: 0,
  })
  const jwt = decodeCodexJwt(refreshed.access)
  const rawAccountId = (refreshed as unknown as { accountId?: unknown })
    .accountId
  return {
    access: refreshed.access,
    refresh: refreshed.refresh,
    expires: refreshed.expires,
    accountId:
      (typeof rawAccountId === 'string' && rawAccountId
        ? rawAccountId
        : null) ?? jwt.accountId,
  }
}

export class CodexSubscriptionAuth {
  private readonly store: SubscriptionAuthStore
  private readonly externalAuthPath: string
  private readonly openExternal?: (url: string) => void | Promise<void>
  private readonly refreshFn: NonNullable<
    CodexSubscriptionAuthOptions['refreshFn']
  >
  private readonly runCodexModels: NonNullable<
    CodexSubscriptionAuthOptions['runCodexModels']
  >
  private readonly fetchCodexModels: NonNullable<
    CodexSubscriptionAuthOptions['fetchCodexModels']
  >
  private readonly now: () => number

  private refreshInFlight: Promise<string> | null = null
  private loginAbort: AbortController | null = null
  private loginAuthUrl: string | null = null
  private loginDeviceCode: CodexDeviceCodePrompt | null = null
  private lastError: string | null = null
  private loginTask: Promise<CodexSubscriptionStatus> | null = null
  private liveModelsCache: {
    fetchedAt: number
    source: 'codex_api' | 'codex_cli' | 'bundled'
    models: CodexCatalogModel[]
  } | null = null
  private modelsInFlight: Promise<{
    source: 'codex_api' | 'codex_cli' | 'bundled'
    models: CodexCatalogModel[]
  }> | null = null

  constructor(stateRoot: string, opts: CodexSubscriptionAuthOptions = {}) {
    this.store = new SubscriptionAuthStore(stateRoot, opts.sealer)
    this.externalAuthPath =
      opts.externalAuthPath ?? join(homedir(), '.codex', 'auth.json')
    this.openExternal = opts.openExternal
    this.refreshFn = opts.refreshFn ?? defaultRefreshCodexToken
    this.runCodexModels = opts.runCodexModels ?? defaultRunCodexModels
    this.fetchCodexModels = opts.fetchCodexModels ?? defaultFetchCodexModels
    this.now = opts.now ?? (() => Date.now())
  }

  getStatus(): CodexSubscriptionStatus {
    const localExternal = readExternalCodexAuth(this.externalAuthPath)
    if (this.loginAbort && !this.loginAbort.signal.aborted) {
      return {
        provider: 'openai_codex',
        state: 'signing_in',
        source: null,
        accountLabel: null,
        accountId: null,
        expiresAt: null,
        localCodexAvailable: Boolean(localExternal),
        authUrl: this.loginAuthUrl,
        deviceCode: this.loginDeviceCode,
        error: null,
      }
    }
    const stored = this.store.load()
    if (stored.codexUnreadable) {
      return {
        provider: 'openai_codex',
        state: 'expired',
        source: 'cutroom_oauth',
        accountLabel: null,
        accountId: null,
        expiresAt: null,
        localCodexAvailable: Boolean(localExternal),
        authUrl: null,
        deviceCode: null,
        error: '本机密钥变化，GPT 订阅凭据需要重新授权。',
      }
    }
    if (stored.codex) {
      const jwt = decodeCodexJwt(stored.codex.access)
      return {
        provider: 'openai_codex',
        state: 'signed_in',
        source: 'cutroom_oauth',
        accountLabel:
          stored.codex.email ??
          jwt.email ??
          stored.codex.accountId ??
          jwt.accountId ??
          'ChatGPT 账号',
        accountId: stored.codex.accountId ?? jwt.accountId,
        expiresAt: stored.codex.expires || jwt.expMs,
        localCodexAvailable: Boolean(localExternal),
        authUrl: null,
        deviceCode: null,
        error: this.lastError,
      }
    }
    if (!stored.ignoreExternalCodex && localExternal) {
      return {
        provider: 'openai_codex',
        state: 'signed_in',
        source: 'codex_cli',
        accountLabel:
          localExternal.email ?? localExternal.accountId ?? '本机 Codex 账号',
        accountId: localExternal.accountId,
        expiresAt: localExternal.expires || null,
        localCodexAvailable: true,
        authUrl: null,
        deviceCode: null,
        error: this.lastError,
      }
    }
    return {
      provider: 'openai_codex',
      state: this.lastError ? 'expired' : 'signed_out',
      source: null,
      accountLabel: null,
      accountId: null,
      expiresAt: null,
      localCodexAvailable: Boolean(localExternal),
      authUrl: null,
      deviceCode: null,
      error: this.lastError,
    }
  }

  isSignedIn(): boolean {
    return this.getStatus().state === 'signed_in'
  }

  /**
   * Resolve a valid OAuth bearer access token for `openai-codex-responses`.
   * Single-flight refreshes expired tokens automatically.
   */
  async getAccessToken(
    options: { forceRefresh?: boolean } = {},
  ): Promise<string> {
    const force = Boolean(options.forceRefresh)
    const stored = this.store.load()
    if (stored.codex) {
      const expires =
        stored.codex.expires || decodeCodexJwt(stored.codex.access).expMs || 0
      if (!force && expires > this.now() + TOKEN_REFRESH_MARGIN_MS) {
        return stored.codex.access
      }
      return this.singleFlightRefresh('cutroom_oauth', stored.codex)
    }

    if (!stored.ignoreExternalCodex) {
      const external = readExternalCodexAuth(this.externalAuthPath)
      if (external) {
        if (!force && external.expires > this.now() + TOKEN_REFRESH_MARGIN_MS) {
          return external.access
        }
        return this.singleFlightRefresh('codex_cli', {
          access: external.access,
          refresh: external.refresh,
          expires: external.expires,
          accountId: external.accountId,
          email: external.email,
          updatedAt: new Date(this.now()).toISOString(),
        })
      }
    }

    throw new Error(
      '尚未登录 GPT 订阅账号。请前往「设置 › 套餐」完成 OpenAI Codex 授权。',
    )
  }

  private singleFlightRefresh(
    source: 'cutroom_oauth' | 'codex_cli',
    record: OAuthTokenRecord,
  ): Promise<string> {
    if (this.refreshInFlight) return this.refreshInFlight
    const task = (async () => {
      try {
        if (source === 'codex_cli') {
          return await withExternalAuthLock(this.externalAuthPath, async () => {
            // Re-read inside lock in case terminal Codex already rotated it.
            const latest = readExternalCodexAuth(this.externalAuthPath)
            if (
              latest &&
              latest.access !== record.access &&
              latest.expires > this.now() + TOKEN_REFRESH_MARGIN_MS
            ) {
              this.lastError = null
              return latest.access
            }
            const activeRefresh = latest?.refresh ?? record.refresh
            const refreshed = await this.refreshFn(activeRefresh)
            const baseRaw = latest?.raw ?? {}
            const prevTokens =
              baseRaw.tokens && typeof baseRaw.tokens === 'object'
                ? (baseRaw.tokens as Record<string, unknown>)
                : {}
            const nextFile = {
              ...baseRaw,
              tokens: {
                ...prevTokens,
                access_token: refreshed.access,
                refresh_token: refreshed.refresh,
                ...(refreshed.accountId
                  ? { account_id: refreshed.accountId }
                  : {}),
              },
              last_refresh: new Date(this.now()).toISOString(),
            }
            durableReplaceSync(
              this.externalAuthPath,
              `${JSON.stringify(nextFile, null, 2)}\n`,
            )
            if (process.platform !== 'win32') {
              try {
                chmodSync(this.externalAuthPath, 0o600)
              } catch {
                // Ignore.
              }
            }
            this.lastError = null
            return refreshed.access
          })
        }

        const refreshed = await this.refreshFn(record.refresh)
        const jwt = decodeCodexJwt(refreshed.access)
        this.store.saveCodex({
          access: refreshed.access,
          refresh: refreshed.refresh,
          expires: refreshed.expires || jwt.expMs || this.now() + 3600_000,
          accountId: refreshed.accountId ?? jwt.accountId ?? record.accountId,
          email: jwt.email ?? record.email ?? null,
          updatedAt: new Date(this.now()).toISOString(),
        })
        this.lastError = null
        return refreshed.access
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error)
        throw error
      } finally {
        this.refreshInFlight = null
      }
    })()
    this.refreshInFlight = task
    return task
  }

  /** Start interactive OAuth login (browser PKCE or device code). */
  async startLogin(
    method: CodexLoginMethod = 'browser',
  ): Promise<CodexSubscriptionStatus> {
    if (this.loginTask && this.loginAbort && !this.loginAbort.signal.aborted) {
      return this.getStatus()
    }
    this.cancelLogin()
    const controller = new AbortController()
    this.loginAbort = controller
    this.loginAuthUrl = null
    this.loginDeviceCode = null
    this.lastError = null

    const provider = openaiCodexProvider()
    const oauth = provider.auth?.oauth
    if (!oauth?.login) {
      this.loginAbort = null
      throw new Error('OpenAI Codex OAuth flow is unavailable')
    }

    let resolveInitialReady!: () => void
    const initialReady = new Promise<void>((resolve) => {
      resolveInitialReady = resolve
    })
    let initialSignalled = false
    const signalReady = () => {
      if (initialSignalled) return
      initialSignalled = true
      resolveInitialReady()
    }

    this.loginTask = (async () => {
      try {
        const credential = await oauth.login({
          signal: controller.signal,
          notify: (event: Record<string, unknown>) => {
            if (event.type === 'auth_url' && typeof event.url === 'string') {
              this.loginAuthUrl = event.url
              void Promise.resolve(this.openExternal?.(event.url)).catch(
                () => {},
              )
              signalReady()
            } else if (
              event.type === 'device_code' &&
              typeof event.userCode === 'string' &&
              typeof event.verificationUri === 'string'
            ) {
              this.loginDeviceCode = {
                userCode: event.userCode,
                verificationUri: event.verificationUri,
              }
              void Promise.resolve(
                this.openExternal?.(event.verificationUri),
              ).catch(() => {})
              signalReady()
            }
          },
          prompt: async (prompt: Record<string, unknown>) => {
            if (prompt.type === 'select') return method
            // Wait until callback server finishes (which aborts manual_code signal).
            const sig = prompt.signal as AbortSignal | undefined
            return await new Promise<string>((_, reject) => {
              const onAbort = () => reject(new Error('manual_code_aborted'))
              if (sig?.aborted || controller.signal.aborted) {
                onAbort()
                return
              }
              sig?.addEventListener('abort', onAbort, { once: true })
              controller.signal.addEventListener('abort', onAbort, {
                once: true,
              })
            })
          },
        } as never)

        const jwt = decodeCodexJwt(credential.access)
        const rawAccountId = (credential as unknown as { accountId?: unknown })
          .accountId
        const accountId =
          (typeof rawAccountId === 'string' && rawAccountId
            ? rawAccountId
            : null) ?? jwt.accountId
        this.store.saveCodex({
          access: credential.access,
          refresh: credential.refresh,
          expires: credential.expires || jwt.expMs || this.now() + 3600_000,
          accountId,
          email: jwt.email,
          updatedAt: new Date(this.now()).toISOString(),
        })
        this.liveModelsCache = null
        this.lastError = null
      } catch (error) {
        if (!controller.signal.aborted) {
          this.lastError =
            error instanceof Error ? error.message : String(error)
        }
      } finally {
        if (this.loginAbort === controller) {
          this.loginAbort = null
          this.loginAuthUrl = null
          this.loginDeviceCode = null
          this.loginTask = null
        }
        signalReady()
      }
      return this.getStatus()
    })()

    // Wait briefly so the UI immediately receives the authUrl / deviceCode.
    await Promise.race([
      initialReady,
      new Promise<void>((resolve) => setTimeout(resolve, 1500)),
    ])
    return this.getStatus()
  }

  cancelLogin(): CodexSubscriptionStatus {
    if (this.loginAbort) {
      this.loginAbort.abort()
      this.loginAbort = null
      this.loginAuthUrl = null
      this.loginDeviceCode = null
      this.loginTask = null
    }
    return this.getStatus()
  }

  /** Re-enable sharing local `~/.codex/auth.json` if present. */
  useLocalCodex(): CodexSubscriptionStatus {
    this.cancelLogin()
    this.lastError = null
    this.liveModelsCache = null
    this.store.setIgnoreExternalCodex(false)
    return this.getStatus()
  }

  /**
   * Disconnect GPT subscription in Cutroom. Never deletes `~/.codex/auth.json`;
   * only clears Cutroom's own sealed tokens and pauses external sharing.
   */
  disconnect(): CodexSubscriptionStatus {
    this.cancelLogin()
    this.lastError = null
    this.liveModelsCache = null
    this.store.clearCodex({ ignoreExternalCodex: true })
    return this.getStatus()
  }

  async listModels(
    opts: { forceRefresh?: boolean; skipRemote?: boolean } = {},
  ): Promise<{
    source: 'codex_api' | 'codex_cli' | 'bundled'
    models: CodexCatalogModel[]
  }> {
    const status = this.getStatus()
    const now = this.now()
    const cacheTtl =
      this.liveModelsCache?.source === 'codex_api' ? 60_000 : 30_000

    if (
      !opts.forceRefresh &&
      this.liveModelsCache &&
      now - this.liveModelsCache.fetchedAt < cacheTtl &&
      (status.state === 'signed_in' ||
        this.liveModelsCache.source !== 'codex_api')
    ) {
      return {
        source: this.liveModelsCache.source,
        models: this.liveModelsCache.models,
      }
    }

    // Fast path: never block UI initial paint on remote API or subprocess spawning.
    if (opts.skipRemote) {
      if (this.liveModelsCache) {
        return {
          source: this.liveModelsCache.source,
          models: this.liveModelsCache.models,
        }
      }
      return { source: 'bundled', models: bundledCodexModels() }
    }

    // Signed-out users shouldn't pay up to 10s spawning `codex debug models`
    // unless they explicitly ask for a forced refresh.
    if (status.state !== 'signed_in' && !opts.forceRefresh) {
      const bundled = bundledCodexModels()
      this.liveModelsCache = {
        fetchedAt: now,
        source: 'bundled',
        models: bundled,
      }
      return { source: 'bundled', models: bundled }
    }

    if (this.modelsInFlight && !opts.forceRefresh) {
      return this.modelsInFlight
    }

    const task = (async (): Promise<{
      source: 'codex_api' | 'codex_cli' | 'bundled'
      models: CodexCatalogModel[]
    }> => {
      if (status.state === 'signed_in') {
        try {
          const accessToken = await this.getAccessToken()
          const rawApi = await this.fetchCodexModels({
            accessToken,
            accountId: status.accountId,
          })
          if (rawApi) {
            const parsed = parseCodexDebugModelsOutput(rawApi)
            if (parsed.length > 0) {
              this.liveModelsCache = {
                fetchedAt: this.now(),
                source: 'codex_api',
                models: parsed,
              }
              return { source: 'codex_api', models: parsed }
            }
          }
        } catch {
          // Fall through to local Codex CLI or bundled catalog when offline.
        }
      }
      const raw = await this.runCodexModels()
      if (raw) {
        const parsed = parseCodexDebugModelsOutput(raw)
        if (parsed.length > 0) {
          this.liveModelsCache = {
            fetchedAt: this.now(),
            source: 'codex_cli',
            models: parsed,
          }
          return { source: 'codex_cli', models: parsed }
        }
      }
      const bundled = bundledCodexModels()
      this.liveModelsCache = {
        fetchedAt: this.now(),
        source: 'bundled',
        models: bundled,
      }
      return { source: 'bundled', models: bundled }
    })().finally(() => {
      if (this.modelsInFlight === task) this.modelsInFlight = null
    })

    this.modelsInFlight = task
    return task
  }
}
