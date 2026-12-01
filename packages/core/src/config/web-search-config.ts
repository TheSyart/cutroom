import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import {
  createDeepSeekSearchBackend,
  isDeepSeekOfficialRoute,
} from '../harness/tools/builtin/deepseek-search'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { writeJsonAtomic } from '../store/atomic-json'
import {
  loadLocalConfig,
  saveLocalConfig,
  type LocalConfig,
} from './local-config'
import {
  hasCutroomConfig,
  mutateCutroomConfigRaw,
  readCutroomConfigRaw,
} from './cutroom-config-io'

export const WEB_SEARCH_CONFIG_FILE = 'web-search.json'
export const DEEPSEEK_SEARCH_KEY_CONTEXT = 'web-search.deepseek.api-key'

const webSearchDiskSchema = z
  .object({
    version: z.literal(1).optional(),
    provider: z.literal('deepseek').optional(),
    sealedDeepSeekApiKey: z.string().refine(isSealedSecret).optional(),
  })
  .strict()

export type WebSearchKeySource = 'dedicated' | 'model-route' | 'none'

export interface WebSearchConfigPayload {
  provider: 'deepseek'
  enabled: boolean
  active: boolean
  keySource: WebSearchKeySource
  hasDedicatedKey: boolean
  keyTail: string | null
  reusableModelKeyTail: string | null
}

export interface WebSearchConfigUpdateInput {
  enabled?: boolean
  apiKey?: string | null
}

export interface WebSearchTestResult {
  ok: true
  resultCount: number
  latencyMs: number
}

function keyTailOf(key: string | null): string | null {
  if (!key) return null
  const trimmed = key.trim()
  return trimmed.length >= 4 ? trimmed.slice(-4) : trimmed || null
}

interface ModelRouteSummary {
  activeModelId: string | null
  models: ReadonlyArray<{
    entryId?: string
    apiBase: string | null
    apiKey: string | null
  }>
}

function findOfficialDeepSeekModelKey(
  modelConfig: ModelRouteSummary,
): string | null {
  const entries = modelConfig.models ?? []
  const active = entries.find(
    (entry) => entry.entryId === modelConfig.activeModelId,
  )
  const ordered = active
    ? [active, ...entries.filter((entry) => entry.entryId !== active.entryId)]
    : entries
  for (const entry of ordered) {
    if (
      entry.apiKey &&
      entry.apiBase &&
      isDeepSeekOfficialRoute({
        baseURL: entry.apiBase,
        apiKey: entry.apiKey,
      })
    ) {
      return entry.apiKey.trim()
    }
  }
  return null
}

export interface WebSearchConfigStoreOptions {
  stateRoot: string
  sealer?: SecretSealer | null
  getLocalConfig(): LocalConfig
  setLocalConfig(config: LocalConfig): void
  getModelConfig(): ModelRouteSummary
  fetch?: typeof fetch
  endpoint?: string
}

export class WebSearchConfigStore {
  private readonly filePath: string
  private dedicatedKey: string | null = null
  private sealedKey: string | undefined
  private pending = Promise.resolve()

  constructor(private readonly options: WebSearchConfigStoreOptions) {
    this.filePath = join(options.stateRoot, WEB_SEARCH_CONFIG_FILE)
  }

  async load(): Promise<void> {
    try {
      let raw: unknown
      if (hasCutroomConfig(this.options.stateRoot)) {
        const doc = await readCutroomConfigRaw(this.options.stateRoot)
        const ws =
          doc?.webSearch &&
          typeof doc.webSearch === 'object' &&
          !Array.isArray(doc.webSearch)
            ? (doc.webSearch as Record<string, unknown>)
            : {}
        raw = {
          version: 1,
          provider: ws.provider === 'deepseek' ? 'deepseek' : 'deepseek',
          ...(typeof ws.sealedDeepSeekApiKey === 'string'
            ? { sealedDeepSeekApiKey: ws.sealedDeepSeekApiKey }
            : {}),
        }
      } else {
        raw = JSON.parse(await readFile(this.filePath, 'utf8'))
      }
      const parsed = webSearchDiskSchema.parse(raw)
      this.sealedKey = parsed.sealedDeepSeekApiKey
      if (this.sealedKey && this.options.sealer?.available) {
        try {
          const opened = this.options.sealer
            .open(this.sealedKey, DEEPSEEK_SEARCH_KEY_CONTEXT)
            .trim()
          this.dedicatedKey = opened || null
        } catch {
          this.dedicatedKey = null
        }
      } else {
        this.dedicatedKey = null
      }
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') {
        this.sealedKey = undefined
        this.dedicatedKey = null
        return
      }
      this.sealedKey = undefined
      this.dedicatedKey = null
    }
  }

  isEnabled(): boolean {
    return this.options.getLocalConfig().webTools.webSearch
  }

  resolveApiKey(): { key: string | null; source: WebSearchKeySource } {
    if (this.dedicatedKey) {
      return { key: this.dedicatedKey, source: 'dedicated' }
    }
    const modelKey = findOfficialDeepSeekModelKey(this.options.getModelConfig())
    if (modelKey) {
      return { key: modelKey, source: 'model-route' }
    }
    return { key: null, source: 'none' }
  }

  isActive(): boolean {
    return this.isEnabled() && this.resolveApiKey().key !== null
  }

  describe(): WebSearchConfigPayload {
    const enabled = this.isEnabled()
    const resolved = this.resolveApiKey()
    const reusableModelKey = findOfficialDeepSeekModelKey(
      this.options.getModelConfig(),
    )
    return {
      provider: 'deepseek',
      enabled,
      active: enabled && resolved.key !== null,
      keySource: resolved.source,
      hasDedicatedKey: this.dedicatedKey !== null,
      keyTail: keyTailOf(resolved.key),
      reusableModelKeyTail: keyTailOf(reusableModelKey),
    }
  }

  update(input: WebSearchConfigUpdateInput): Promise<WebSearchConfigPayload> {
    const run = this.pending.then(async () => {
      if (hasCutroomConfig(this.options.stateRoot)) {
        let nextSealed = this.sealedKey
        let nextDedicated = this.dedicatedKey
        if (input.apiKey !== undefined) {
          if (input.apiKey === null || input.apiKey.trim() === '') {
            nextSealed = undefined
            nextDedicated = null
          } else {
            const trimmed = input.apiKey.trim()
            const sealed = this.options.sealer?.available
              ? this.options.sealer.seal(trimmed, DEEPSEEK_SEARCH_KEY_CONTEXT)
              : null
            if (!sealed) {
              throw new EmperorError(
                '本机密钥存储不可用，无法保存 DeepSeek 搜索 API Key。',
                'secret_store_unavailable',
              )
            }
            nextSealed = sealed
            nextDedicated = trimmed
          }
        }
        await mutateCutroomConfigRaw(this.options.stateRoot, (doc) => {
          const prev =
            doc.webSearch &&
            typeof doc.webSearch === 'object' &&
            !Array.isArray(doc.webSearch)
              ? { ...(doc.webSearch as Record<string, unknown>) }
              : {}
          prev.provider = 'deepseek'
          if (typeof input.enabled === 'boolean') prev.enabled = input.enabled
          if (input.apiKey !== undefined) {
            if (nextSealed) prev.sealedDeepSeekApiKey = nextSealed
            else delete prev.sealedDeepSeekApiKey
          }
          doc.webSearch = prev
          return doc
        })
        this.sealedKey = nextSealed
        this.dedicatedKey = nextDedicated
        if (typeof input.enabled === 'boolean') {
          const current = await loadLocalConfig(this.options.stateRoot)
          this.options.setLocalConfig({
            ...current,
            webTools: {
              ...current.webTools,
              webSearch: input.enabled,
            },
          })
        }
        return this.describe()
      }

      if (input.apiKey !== undefined) {
        if (input.apiKey === null || input.apiKey.trim() === '') {
          this.sealedKey = undefined
          this.dedicatedKey = null
          await writeJsonAtomic(
            this.filePath,
            { version: 1, provider: 'deepseek' },
            { mode: 0o600 },
          )
        } else {
          const trimmed = input.apiKey.trim()
          const sealed = this.options.sealer?.available
            ? this.options.sealer.seal(trimmed, DEEPSEEK_SEARCH_KEY_CONTEXT)
            : null
          if (!sealed) {
            throw new EmperorError(
              '本机密钥存储不可用，无法保存 DeepSeek 搜索 API Key。',
              'secret_store_unavailable',
            )
          }
          await writeJsonAtomic(
            this.filePath,
            {
              version: 1,
              provider: 'deepseek',
              sealedDeepSeekApiKey: sealed,
            },
            { mode: 0o600 },
          )
          this.sealedKey = sealed
          this.dedicatedKey = trimmed
        }
      }
      if (typeof input.enabled === 'boolean') {
        const current = await loadLocalConfig(this.options.stateRoot)
        const next: LocalConfig = {
          ...current,
          webTools: {
            ...current.webTools,
            webSearch: input.enabled,
          },
        }
        await saveLocalConfig(this.options.stateRoot, next)
        this.options.setLocalConfig(next)
      }
      return this.describe()
    })
    this.pending = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  createBackend(apiKey: string, count?: number) {
    return createDeepSeekSearchBackend({
      apiKey,
      ...(count !== undefined ? { count } : {}),
      ...(this.options.fetch ? { fetch: this.options.fetch } : {}),
      ...(this.options.endpoint ? { endpoint: this.options.endpoint } : {}),
    })
  }

  async test(input?: {
    apiKey?: string | null
    query?: string
  }): Promise<WebSearchTestResult> {
    const candidate = input?.apiKey?.trim() || this.resolveApiKey().key
    if (!candidate) {
      throw new EmperorError(
        '请先填写 DeepSeek API Key，或在「设置 › 模型」中配置 DeepSeek 官方连接。',
        'web_search_key_missing',
      )
    }
    const backend = this.createBackend(candidate, 2)
    const started = Date.now()
    const signal = AbortSignal.timeout(15_000)
    try {
      const response = await backend.search(
        input?.query?.trim() || 'DeepSeek',
        signal,
      )
      const resultCount = Array.isArray(response)
        ? response.length
        : response.results.length
      return {
        ok: true,
        resultCount,
        latencyMs: Math.max(1, Date.now() - started),
      }
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause)
      throw new EmperorError(
        `DeepSeek 联网搜索测试失败：${detail}`,
        'web_search_test_failed',
      )
    }
  }
}
