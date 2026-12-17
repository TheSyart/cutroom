/**
 * Cutroom Model & Agent Access Service (ACP-only + External Agent MCP Plugins).
 *
 * Manages the 4 official local ACP CLIs (`claude_code`, `codex_cli`,
 * `antigravity_cli`, `grok_cli`) and external MCP host plugin installation.
 * Zero LLM API keys, zero OAuth LLM tokens, zero vendor discovery HTTP calls.
 */

import { resolve } from 'node:path'
import { agyFamilyName, agyVariant } from '../../model/antigravity-model-id'
import {
  activateModelEntry,
  activeEntry,
  deleteModelEntry,
  effectiveDisplayName,
  effectiveMetadata,
  findEntry,
  loadModelConfig,
  newEntryId,
  resolveModelAuthMode,
  saveModelEntries,
  saveModelEntry,
  type CliBridgeProviderId,
  type ModelAuthMode,
  type ModelConfig,
  type ModelEntry,
  type ModelEntryDraft,
  type ModelEntryMetadata,
  type ModelEntryV2,
  type ModelExecutionPolicy,
  type ModelProtocol,
} from '../../config/model-config'
import type { CliBridgeCoordinator } from '../../bridge/cli-bridge-coordinator'
import type {
  ExternalAgentPluginId,
  ExternalAgentPluginsOverview,
} from '../../bridge/external-plugin-installer'
import type { CliBridgeStatus } from '../../bridge/types'
import type { PersistenceAdapter } from '../../store/persistence'
import type { SecretSealer } from '../../security/secret-sealer'

export interface ProviderOption {
  value: CliBridgeProviderId
  name: string
  protocol: 'cli-bridge'
  protocols: readonly ['cli-bridge']
  apiBase: string
  apiBases: Readonly<Record<string, string>>
  category: 'acp'
}

export const ACP_PROVIDER_OPTIONS: readonly ProviderOption[] = [
  {
    value: 'antigravity_cli',
    name: 'Antigravity',
    protocol: 'cli-bridge',
    protocols: ['cli-bridge'],
    apiBase: 'cli://antigravity',
    apiBases: { 'cli-bridge': 'cli://antigravity' },
    category: 'acp',
  },
  {
    value: 'codex_cli',
    name: 'Codex CLI',
    protocol: 'cli-bridge',
    protocols: ['cli-bridge'],
    apiBase: 'cli://codex',
    apiBases: { 'cli-bridge': 'cli://codex' },
    category: 'acp',
  },
  {
    value: 'claude_code',
    name: 'Claude Code',
    protocol: 'cli-bridge',
    protocols: ['cli-bridge'],
    apiBase: 'cli://claude-code',
    apiBases: { 'cli-bridge': 'cli://claude-code' },
    category: 'acp',
  },
  {
    value: 'grok_cli',
    name: 'Grok CLI',
    protocol: 'cli-bridge',
    protocols: ['cli-bridge'],
    apiBase: 'cli://grok',
    apiBases: { 'cli-bridge': 'cli://grok' },
    category: 'acp',
  },
]

export interface ResolvedModelProfile {
  toolCall: boolean
  vision: boolean
  reasoning: boolean
  reasoningEfforts: string[]
  reasoningAdapter: 'effort' | 'none'
  contextWindowTokens: number
  maxTokens: number
  sources: {
    toolCall: 'detected'
    vision: 'detected'
    reasoning: 'detected'
  }
}

export interface ModelAvailability {
  usable: boolean
  reason: 'ready' | 'no_model' | 'cli_not_installed' | 'cli_signed_out'
  message: string
}

export interface RejectedModelEntryPayload {
  key: string
  index: number
  entryId: string | null
  modelId: string | null
  provider: string | null
  reason: string
}

export interface ModelEntryPayload
  extends Omit<ModelEntryV2, 'apiKey' | 'legacy'> {
  apiKey: string
  effectiveDisplayName: string
  resolvedProfile: ResolvedModelProfile
  metadata: ModelEntryMetadata
}

export interface CurrentModelPayload {
  entryId: string
  provider: string
  providerLabel: string
  protocol: ModelProtocol
  authMode: ModelAuthMode
  modelId: string
  displayName: string | null
  effectiveDisplayName: string
  apiBase: string
  reasoningEffort: string | null
  contextWindowTokens: number
  maxTokens: number
  capabilities: Pick<ResolvedModelProfile, 'toolCall' | 'vision' | 'reasoning'>
  capabilitySources: ResolvedModelProfile['sources']
  reasoningEfforts: ResolvedModelProfile['reasoningEfforts']
  reasoningAdapter: ResolvedModelProfile['reasoningAdapter']
}

export interface ModelConfigPayload {
  schemaVersion: 2
  activeModelId: string | null
  models: ModelEntryPayload[]
  policy: ModelExecutionPolicy
  current: CurrentModelPayload | null
  availability: ModelAvailability
  providerOptions: ProviderOption[]
  rejectedEntries: RejectedModelEntryPayload[]
}

export type ModelConfigSavePayload = ModelConfigPayload

export interface ModelAccessOverviewPayload {
  cliBridges: CliBridgeStatus[]
  checkedAt: string
  probingCatalog?: boolean
}

export interface ModelAccessOverviewOptions {
  forceRefresh?: boolean
  mode?: 'fast' | 'full'
}

export interface CoreModelServiceDeps {
  refreshModelConfig?: () => void | Promise<void>
  sealer?: SecretSealer | null
  persistenceAdapter?: PersistenceAdapter
  cliBridge?: CliBridgeCoordinator
}

function providerLabel(provider: string): string {
  return (
    ACP_PROVIDER_OPTIONS.find((item) => item.value === provider)?.name ??
    provider
  )
}

function resolveAcpProfile(entry: ModelEntryV2): ResolvedModelProfile {
  const efforts = [...(entry.detected?.reasoningEfforts ?? [])]
  return {
    toolCall: true,
    vision: true,
    reasoning: efforts.length > 0,
    reasoningEfforts: efforts,
    reasoningAdapter: efforts.length > 0 ? 'effort' : 'none',
    contextWindowTokens: entry.contextWindowTokens,
    maxTokens: entry.maxTokens,
    sources: {
      toolCall: 'detected',
      vision: 'detected',
      reasoning: 'detected',
    },
  }
}

function modelEntryPayload(entry: ModelEntryV2): ModelEntryPayload {
  const { apiKey: _key, legacy: _legacy, ...rest } = structuredClone(entry)
  return {
    ...rest,
    apiKey: '',
    effectiveDisplayName: effectiveDisplayName(entry),
    resolvedProfile: resolveAcpProfile(entry),
    metadata: effectiveMetadata(entry),
  }
}

function currentModelPayload(entry: ModelEntryV2): CurrentModelPayload {
  const profile = resolveAcpProfile(entry)
  return {
    entryId: entry.entryId,
    provider: entry.provider,
    providerLabel: providerLabel(entry.provider),
    protocol: entry.protocol,
    authMode: resolveModelAuthMode(entry),
    modelId: entry.modelId,
    displayName: entry.displayName ?? null,
    effectiveDisplayName: effectiveDisplayName(entry),
    apiBase: entry.apiBase,
    reasoningEffort: entry.reasoningEffort ?? null,
    contextWindowTokens: entry.contextWindowTokens,
    maxTokens: entry.maxTokens,
    capabilities: {
      toolCall: profile.toolCall,
      vision: profile.vision,
      reasoning: profile.reasoning,
    },
    capabilitySources: profile.sources,
    reasoningEfforts: profile.reasoningEfforts,
    reasoningAdapter: profile.reasoningAdapter,
  }
}

function computeAcpAvailability(
  config: ModelConfig,
  cliBridges: readonly CliBridgeStatus[],
): ModelAvailability {
  const entry = activeEntry(config)
  if (!entry || resolveModelAuthMode(entry) !== 'external_cli') {
    return {
      usable: false,
      reason: 'no_model',
      message: '尚未接入内部 ACP 模型，可前往「设置 › ACP」接入本地 CLI 或使用外部 Agent（MCP）。',
    }
  }
  const cli = entry.cliBridge?.cli ?? (entry.provider as CliBridgeProviderId)
  const bridge = cliBridges.find((item) => item.id === cli)
  if (bridge && !bridge.installed) {
    return {
      usable: false,
      reason: 'cli_not_installed',
      message: `${bridge.title} CLI 尚未安装。`,
    }
  }
  if (bridge && bridge.accountState === 'signed_out') {
    return {
      usable: false,
      reason: 'cli_signed_out',
      message: `${bridge.title} CLI 尚未登录授权。`,
    }
  }
  return { usable: true, reason: 'ready', message: 'ACP 智能体已就绪' }
}

function requiredId(entryId: string): string {
  const id = String(entryId ?? '').trim()
  if (!id) throw new Error('entryId 不能为空')
  return id
}

export class CoreModelService {
  readonly root: string
  private readonly deps: CoreModelServiceDeps

  constructor(root: string, deps: CoreModelServiceDeps = {}) {
    this.root = resolve(root)
    this.deps = deps
  }

  private get store() {
    return {
      sealer: this.deps.sealer ?? null,
      ...(this.deps.persistenceAdapter
        ? { persistenceAdapter: this.deps.persistenceAdapter }
        : {}),
    }
  }

  private async afterModelMutation(): Promise<ModelConfigSavePayload> {
    await this.deps.refreshModelConfig?.()
    return this.getConfig()
  }

  async getConfig(): Promise<ModelConfigPayload> {
    const config = await loadModelConfig(this.root, this.store)
    const active = activeEntry(config)
    const entry = active
      ? (config.raw.models.find((m) => m.entryId === active.entryId) ?? null)
      : null
    const models = config.raw.models.map((item) => modelEntryPayload(item))
    const cliBridges = this.deps.cliBridge
      ? await this.deps.cliBridge
          .detectAllStatuses({ forceRefresh: false, mode: 'fast' })
          .catch(() => [])
      : []
    return {
      schemaVersion: 2,
      activeModelId: config.activeModelId,
      models,
      policy: structuredClone(config.policy),
      current: entry ? currentModelPayload(entry) : null,
      availability: computeAcpAvailability(config, cliBridges),
      providerOptions: [...ACP_PROVIDER_OPTIONS],
      rejectedEntries: config.rejectedEntries.map((item) => ({
        key: item.entryId ?? `#${item.index}`,
        index: item.index,
        entryId: item.entryId,
        modelId: item.modelId,
        provider:
          typeof item.raw.provider === 'string' ? item.raw.provider : null,
        reason: item.reason,
      })),
    }
  }

  async getAccessOverview(
    opts: ModelAccessOverviewOptions = {},
  ): Promise<ModelAccessOverviewPayload> {
    const forceRefresh = Boolean(opts.forceRefresh)
    const mode = opts.mode ?? 'full'
    const cliBridges = this.deps.cliBridge
      ? await this.deps.cliBridge.detectAllStatuses({ forceRefresh, mode })
      : []
    return {
      cliBridges,
      checkedAt: new Date().toISOString(),
      probingCatalog: mode === 'fast',
    }
  }

  async refreshCliBridges(): Promise<CliBridgeStatus[]> {
    if (!this.deps.cliBridge) return []
    return this.deps.cliBridge.detectAllStatuses({
      forceRefresh: true,
      mode: 'full',
    })
  }

  async startCliSignIn(id: CliBridgeProviderId): Promise<{
    launched: boolean
    command: string
    status: CliBridgeStatus
  }> {
    if (!this.deps.cliBridge)
      throw new Error('官方 CLI 桥接服务未在当前运行环境中启用')
    return this.deps.cliBridge.startCliSignIn(id)
  }

  async setExternalCliMcp(
    id: CliBridgeProviderId,
    enabled: boolean,
  ): Promise<CliBridgeStatus> {
    if (!this.deps.cliBridge)
      throw new Error('官方 CLI 桥接服务未在当前运行环境中启用')
    return this.deps.cliBridge.setExternalMcp(id, enabled)
  }

  async listExternalAgentPlugins(): Promise<ExternalAgentPluginsOverview> {
    const { listExternalAgentPlugins } =
      await import('../../bridge/external-plugin-installer')
    const opts = this.deps.cliBridge
      ? await this.deps.cliBridge.externalPluginOptions(this.root, false)
      : {
          stateRoot: this.root,
          launcherPath: resolve(this.root, 'bin', 'cutroom-mcp'),
        }
    return listExternalAgentPlugins(opts)
  }

  async installExternalAgentPlugins(
    ids: readonly ExternalAgentPluginId[],
  ): Promise<ExternalAgentPluginsOverview> {
    const { installExternalAgentPlugins } =
      await import('../../bridge/external-plugin-installer')
    const opts = this.deps.cliBridge
      ? await this.deps.cliBridge.externalPluginOptions(this.root, true)
      : {
          stateRoot: this.root,
          launcherPath: resolve(this.root, 'bin', 'cutroom-mcp'),
        }
    return installExternalAgentPlugins(ids, opts)
  }

  async uninstallExternalAgentPlugin(
    id: ExternalAgentPluginId,
  ): Promise<ExternalAgentPluginsOverview> {
    const { uninstallExternalAgentPlugin } =
      await import('../../bridge/external-plugin-installer')
    const opts = this.deps.cliBridge
      ? await this.deps.cliBridge.externalPluginOptions(this.root, false)
      : {
          stateRoot: this.root,
          launcherPath: resolve(this.root, 'bin', 'cutroom-mcp'),
        }
    return uninstallExternalAgentPlugin(id, opts)
  }

  async dismissExternalAgentPrompt(): Promise<ExternalAgentPluginsOverview> {
    const { dismissExternalAgentPrompt } =
      await import('../../bridge/external-plugin-installer')
    const opts = this.deps.cliBridge
      ? await this.deps.cliBridge.externalPluginOptions(this.root, false)
      : {
          stateRoot: this.root,
          launcherPath: resolve(this.root, 'bin', 'cutroom-mcp'),
        }
    return dismissExternalAgentPrompt(opts)
  }

  async saveCliModels(input: {
    cli: CliBridgeProviderId
    models: Array<{
      slug: string
      name?: string
      reasoningEffort?: string | null
      reasoningEfforts?: string[]
    }>
    activateSlug?: string | null
  }): Promise<ModelConfigSavePayload & { savedEntryIds: string[] }> {
    const cli = input.cli
    const defaultLabel =
      cli === 'claude_code'
        ? 'Claude Code 默认'
        : cli === 'codex_cli'
          ? 'Codex CLI 默认'
          : cli === 'grok_cli'
            ? 'Grok Build 默认'
            : 'Antigravity CLI 默认'
    const apiBase =
      cli === 'claude_code'
        ? 'cli://claude-code'
        : cli === 'codex_cli'
          ? 'cli://codex'
          : cli === 'grok_cli'
            ? 'cli://grok'
            : 'cli://antigravity'
    const requested = input.models.length
      ? input.models
      : [{ slug: '', name: defaultLabel }]
    const bySlug = new Map<string, (typeof requested)[number]>()
    for (const item of requested) {
      const slug = item.slug.trim()
      const variant =
        cli === 'antigravity_cli'
          ? agyVariant(slug)
          : { family: slug, effort: null }
      if (bySlug.has(variant.family) && slug !== input.activateSlug) continue
      bySlug.set(variant.family, {
        ...item,
        slug: variant.family,
        ...(variant.effort
          ? {
              name: agyFamilyName(item.name || variant.family, variant.effort),
              reasoningEffort: item.reasoningEffort ?? variant.effort,
            }
          : {}),
      })
    }
    const list = [...bySlug.values()]
    const detectedBridge = await this.deps.cliBridge?.detectStatus(cli, {
      mode: 'full',
    })
    const detectedBySlug = new Map(
      [
        ...(detectedBridge?.models ?? []),
        ...(detectedBridge?.sessionModels?.models ?? []),
      ].map((m) => [m.slug, m]),
    )
    if (detectedBridge && cli !== 'grok_cli') {
      for (const item of list) {
        const slug = item.slug.trim()
        if (slug && !detectedBySlug.has(slug)) {
          throw new Error(
            `${detectedBridge.title} 当前模型目录未列出「${slug}」${detectedBridge.error ? '：' + detectedBridge.error : ''}`,
          )
        }
      }
    }
    const current = await loadModelConfig(this.root, this.store)
    const existingByModel = new Map(
      current.raw.models
        .filter((e) => e.provider === cli)
        .map((e) => [e.modelId, e]),
    )
    const entries: ModelEntryDraft[] = list.map((item) => {
      const slug = item.slug.trim()
      const modelId = slug || 'default'
      const existing = existingByModel.get(modelId)
      const discovered = detectedBySlug.get(slug)
      const locked = existing?.metadata?.userLocked
      const contextWindowTokens = locked?.includes('contextWindowTokens')
        ? existing!.contextWindowTokens
        : 1_000_000
      const maxTokens = locked?.includes('maxTokens')
        ? existing!.maxTokens
        : 65_536
      const displayName =
        item.name?.trim() ||
        discovered?.name?.trim() ||
        existing?.displayName ||
        slug ||
        defaultLabel
      const legacyEfforts =
        cli === 'antigravity_cli'
          ? []
          : cli === 'grok_cli'
            ? ['low', 'medium', 'high', 'xhigh']
            : ['low', 'medium', 'high', 'xhigh', 'max']
      const resolvedEfforts =
        discovered?.efforts ??
        item.reasoningEfforts ??
        existing?.detected?.reasoningEfforts ??
        (detectedBridge ? [] : legacyEfforts)
      if (
        item.reasoningEffort &&
        !resolvedEfforts.includes(item.reasoningEffort)
      ) {
        throw new Error(
          `${displayName} 当前不支持推理等级 ${item.reasoningEffort}`,
        )
      }
      const preferredEffort = item.reasoningEffort ?? existing?.reasoningEffort
      const reasoningEffort =
        preferredEffort && resolvedEfforts.includes(preferredEffort)
          ? preferredEffort
          : (discovered?.defaultEffort ?? null)
      return {
        ...(existing ? { entryId: existing.entryId } : {}),
        modelId,
        displayName,
        authMode: 'external_cli',
        cliBridge: {
          cli,
          slug,
          ...(discovered?.resolvedModel
            ? { resolvedModel: discovered.resolvedModel }
            : {}),
        },
        contextWindowTokens,
        maxTokens,
        reasoningEffort,
        detected: {
          toolCall: true,
          vision: true,
          reasoning: resolvedEfforts.length > 0,
          reasoningEfforts: resolvedEfforts,
        },
        metadata: {
          source: 'vendor_api',
          name: displayName,
          checkedAt: new Date().toISOString(),
          ...(locked && locked.length > 0 ? { userLocked: locked } : {}),
        },
      }
    })
    let activateEntryId: string | null = null
    if (input.activateSlug !== undefined && input.activateSlug !== null) {
      const activate = input.activateSlug.trim()
      const targetModelId =
        (cli === 'antigravity_cli' ? agyVariant(activate).family : activate) ||
        'default'
      const idx = entries.findIndex((e) => e.modelId === targetModelId)
      if (idx >= 0) {
        const draftId = entries[idx]!.entryId ?? newEntryId()
        entries[idx]!.entryId = draftId
        activateEntryId = draftId
      }
    }
    const { savedEntryIds } = await saveModelEntries(
      this.root,
      {
        connection: {
          provider: cli,
          protocol: 'cli-bridge',
          apiBase,
          apiKey: null,
        },
        entries,
        ...(activateEntryId ? { activateEntryId } : {}),
      },
      this.store,
    )
    return { ...(await this.afterModelMutation()), savedEntryIds }
  }

  async updateCliContextWindow(
    entryId: string,
    contextWindowTokens: number,
  ): Promise<ModelConfigSavePayload> {
    const config = await loadModelConfig(this.root, this.store)
    const entry = findEntry(config, requiredId(entryId))
    if (!entry) throw new Error(`ACP model entry not found: ${entryId}`)
    const existingLocked = new Set(entry.metadata?.userLocked ?? [])
    existingLocked.add('contextWindowTokens')
    await saveModelEntry(
      this.root,
      {
        entryId: entry.entryId,
        contextWindowTokens,
        metadata: {
          ...(entry.metadata ?? { source: 'manual' }),
          userLocked: [...existingLocked],
        },
      },
      this.store,
    )
    return this.afterModelMutation()
  }

  async deleteEntry(entryId: string): Promise<ModelConfigSavePayload> {
    await deleteModelEntry(this.root, requiredId(entryId), this.store)
    return this.afterModelMutation()
  }

  async activate(entryId: string): Promise<ModelConfigSavePayload> {
    await activateModelEntry(this.root, requiredId(entryId), this.store)
    return this.afterModelMutation()
  }

  async setReasoningEffort(
    entryId: string,
    reasoningEffort: string | null,
  ): Promise<ModelConfigPayload> {
    const config = await loadModelConfig(this.root, this.store)
    const targetId = requiredId(entryId)
    const entry = config.raw.models.find((m) => m.entryId === targetId)
    if (!entry) throw new Error(`model entry not found: ${entryId}`)
    const profile = resolveAcpProfile(entry)
    if (
      reasoningEffort !== null &&
      !profile.reasoningEfforts.includes(reasoningEffort)
    ) {
      throw new Error(`模型 ${entry.modelId} 不支持思考强度 ${reasoningEffort}`)
    }
    await saveModelEntry(
      this.root,
      { entryId: entry.entryId, reasoningEffort },
      this.store,
    )
    return this.afterModelMutation()
  }
}
