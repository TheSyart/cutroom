import type { ExternalAgentPluginId } from '../bridge/external-plugin-installer'
import type { CliBridgeStatus } from '../bridge/types'
import {
  describeCutroomConfig,
  updateCutroomConfig,
  type CutroomConfigPatch,
  type CutroomConfigSummary,
} from '../config/cutroom-config'
import { realpathSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import type { RuntimePaths } from '../runtime/paths'
import type { HarnessHost } from '../harness/host/host'
import type { ViewScope } from '../harness/host/scope'
import { readUtf8Page, type ResultPage } from '../harness/tools/spill'
import { CoreMutationGuardError } from './mutation-guard'
import type {
  CoreConfigService,
  UserConfigPayload,
} from './services/config-service'
import { loadLocalConfig } from '../config/local-config'
import type {
  WebSearchConfigPayload,
  WebSearchConfigUpdateInput,
  WebSearchTestResult,
} from '../config/web-search-config'
import type {
  CoreModelService,
  ModelConnectionInput,
  ModelDiscoveryInput,
} from './services/model-service'
import type { CliBridgeProviderId } from '../config/model-config'
import { loadModelConfig } from '../config/model-config'
import type {
  ProviderQuotaService,
  ProviderAccountQuota,
} from '../model/provider-quota'
import type { DataVersionsReport } from '../storage/data-files'
type Dict = Record<string, unknown>

interface SettingsHandlersOptions {
  host: HarnessHost
  configService: CoreConfigService
  modelService: CoreModelService
  providerQuotaService: ProviderQuotaService
  paths: RuntimePaths
  root: string
  appVersion: string
}
export class SettingsHandlers {
  constructor(private readonly deps: SettingsHandlersOptions) {}

  private async updateImageAccounts(
    _bridges: readonly CliBridgeStatus[] = [],
    force = false,
  ) {
    await this.deps.host.kept.imageGenerationConfig.refresh(force)
  }

  readonly config = {
    get: (): UserConfigPayload => this.deps.configService.getUserConfig(),
    save: async (
      body: { content?: unknown } | string | undefined,
      _view: ViewScope,
    ): Promise<UserConfigPayload> => {
      const content =
        typeof body === 'string' ? body : String(body?.content ?? '')
      return this.deps.configService.saveUserConfig(content)
    },
  }

  readonly model = {
    getConfig: async () => this.deps.modelService.getConfig(),
    resolveProfile: (
      input: Parameters<CoreModelService['resolveProfile']>[0],
    ) => this.deps.modelService.resolveProfile(input),
    saveEntry: async (
      entry: Parameters<CoreModelService['saveEntry']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.modelService.saveEntry(entry)
    },
    saveEntries: async (
      input: Parameters<CoreModelService['saveEntries']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.modelService.saveEntries(input)
    },
    updateConnection: async (
      input: Parameters<CoreModelService['updateConnection']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.modelService.updateConnection(input)
    },
    refreshMetadata: async (
      input: Parameters<CoreModelService['refreshMetadata']>[0],
      _view: ViewScope,
    ) => {
      // A preview only reads; applying writes the file.
      return this.deps.modelService.refreshMetadata(input)
    },
    replaceEntry: async (
      input: Parameters<CoreModelService['replaceEntry']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.modelService.replaceEntry(input)
    },
    lookupDefaults: (
      input: Parameters<CoreModelService['lookupDefaults']>[0],
    ) => this.deps.modelService.lookupDefaults(input),
    discardRejected: async ({ key }: { key: string }, _view: ViewScope) => {
      return this.deps.modelService.discardRejected(key)
    },
    savePolicy: async (
      policy: Parameters<CoreModelService['savePolicy']>[0],
      _view: ViewScope,
    ) => {
      return this.deps.modelService.savePolicy(policy)
    },
    deleteEntry: async ({ entryId }: { entryId: string }, _view: ViewScope) => {
      return this.deps.modelService.deleteEntry(entryId)
    },
    activate: async ({ entryId }: { entryId: string }, _view: ViewScope) => {
      return this.deps.modelService.activate(entryId)
    },
    setReasoningEffort: async (
      {
        entryId,
        reasoningEffort,
      }: {
        entryId: string
        reasoningEffort: string | null
      },
      _view: ViewScope,
    ) => {
      return this.deps.modelService.setReasoningEffort(entryId, reasoningEffort)
    },
    /** Read-only: the vendor's model list for a draft connection. */
    discoverModels: async (body: ModelDiscoveryInput) =>
      this.deps.modelService.discoverModels(body),
    /** Read-only: check a draft connection's key and address (UI-29). */
    probeConnection: async (body: ModelConnectionInput) =>
      this.deps.modelService.probeConnection(body),
    test: async (body: Dict): Promise<Dict> =>
      this.deps.modelService.test(body),
    // ── Tri-mode access: GPT Codex subscription & Official CLI bridge ──
    getCodexStatus: () => this.deps.modelService.getCodexStatus(),
    getAccessOverview: async (opts?: {
      forceRefresh?: boolean
      mode?: 'fast' | 'full'
    }) => {
      const overview = await this.deps.modelService.getAccessOverview(opts)
      // Keep image generation accounts in sync without blocking Settings › 套餐.
      if (opts?.mode !== 'fast') {
        void this.updateImageAccounts(
          overview.cliBridges,
          Boolean(opts?.forceRefresh),
        ).catch(() => undefined)
      }
      return overview
    },
    startCodexLogin: async (
      input: { method?: 'browser' | 'device_code' } = {},
    ) => this.deps.modelService.startCodexLogin(input.method ?? 'browser'),
    cancelCodexLogin: async () => this.deps.modelService.cancelCodexLogin(),
    useLocalCodex: async () => {
      const result = await this.deps.modelService.useLocalCodex()
      void this.updateImageAccounts([], true).catch(() => undefined)
      return result
    },
    disconnectCodex: async () => {
      const result = await this.deps.modelService.disconnectCodex()
      void this.updateImageAccounts([], true).catch(() => undefined)
      return result
    },
    syncCodexModels: async (input: {
      modelIds?: string[]
      activateModelId?: string | null
    }) => this.deps.modelService.syncCodexModels(input),
    refreshCliBridges: async () => {
      const result = await this.deps.modelService.refreshCliBridges()
      void this.updateImageAccounts(result, true).catch(() => undefined)
      return result
    },
    startCliSignIn: async (input: { id: CliBridgeProviderId }) =>
      this.deps.modelService.startCliSignIn(input.id),
    saveCliModels: async (input: {
      cli: CliBridgeProviderId
      models: Array<{
        slug: string
        name?: string
        reasoningEffort?: string | null
        reasoningEfforts?: string[]
      }>
      activateSlug?: string | null
    }) => this.deps.modelService.saveCliModels(input),
    getProviderQuotas: async (opts?: {
      forceRefresh?: boolean
    }): Promise<Record<string, ProviderAccountQuota>> => {
      const config = await loadModelConfig(this.deps.paths.stateRoot, {
        sealer: this.deps.host.kept.secretSealer,
      })
      return this.deps.providerQuotaService.queryForEntries(config.models, opts)
    },
    setExternalCliMcp: async (input: {
      id: CliBridgeProviderId
      enabled: boolean
    }) => this.deps.modelService.setExternalCliMcp(input.id, input.enabled),
    listExternalAgentPlugins: () =>
      this.deps.modelService.listExternalAgentPlugins(),
    installExternalAgentPlugins: (input: { ids: ExternalAgentPluginId[] }) =>
      this.deps.modelService.installExternalAgentPlugins(input.ids),
    uninstallExternalAgentPlugin: (input: { id: ExternalAgentPluginId }) =>
      this.deps.modelService.uninstallExternalAgentPlugin(input.id),
    dismissExternalAgentPrompt: () =>
      this.deps.modelService.dismissExternalAgentPrompt(),
  }

  readonly cutroomConfig = {
    get: (): Promise<CutroomConfigSummary> =>
      describeCutroomConfig(this.deps.paths.stateRoot, this.deps.root),
    update: async (
      patch: CutroomConfigPatch,
    ): Promise<CutroomConfigSummary> => {
      const next = await updateCutroomConfig(
        this.deps.paths.stateRoot,
        patch,
        this.deps.root,
      )
      if (patch.compaction) {
        this.deps.host.refreshCompactionConfig(next.compaction)
      }
      if (patch.editing?.defaultProjectsDir !== undefined) {
        const local = await loadLocalConfig(this.deps.paths.stateRoot)
        this.deps.host.kept.localConfig = local
      }
      return next
    },
  }

  get webSearch(): {
    getConfig: () => WebSearchConfigPayload
    setConfig: (
      input: WebSearchConfigUpdateInput,
    ) => Promise<WebSearchConfigPayload>
    test: (input?: {
      apiKey?: string | null
      query?: string
    }) => Promise<WebSearchTestResult>
  } {
    return {
      getConfig: () => this.deps.host.kept.webSearchConfig.describe(),
      setConfig: (input) => this.deps.host.kept.webSearchConfig.update(input),
      test: (input) => this.deps.host.kept.webSearchConfig.test(input),
    }
  }

  readonly storage = {
    /** REL-03: the runs, the data version, files a newer Emperor wrote. */
    versions: async (): Promise<DataVersionsReport> => {
      const { dataVersionsReport } = await import('../storage/data-files')
      return dataVersionsReport(this.deps.paths.stateRoot, this.deps.appVersion)
    },
  }

  readonly tools = {
    /**
     * A spilled tool result (`ref` is the spill file path) in 256 KiB pages
     * that end on a character boundary (KRN-12); `page` counts from 1. The
     * real file (links resolved) must be a file inside the spill store.
     */
    readResult: (opts: { ref: string; page?: number }): ResultPage => {
      let target: string | null = null
      try {
        const real = realpathSync(resolve(String(opts?.ref ?? '')))
        const rel = relative(
          realpathSync(resolve(this.deps.paths.stateRoot, 'spill')),
          real,
        )
        if (rel && !rel.startsWith('..') && !isAbsolute(rel))
          target = statSync(real).isFile() ? real : null
      } catch {
        target = null
      }
      if (target === null)
        throw new CoreMutationGuardError(
          403,
          'tool result ref is outside the spill store',
        )
      return readUtf8Page(target, opts?.page ?? 1)
    },
  }
}
