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
import type { CoreModelService } from './services/model-service'
import type { CliBridgeProviderId } from '../config/model-config'
import type { DataVersionsReport } from '../storage/data-files'

interface SettingsHandlersOptions {
  host: HarnessHost
  configService: CoreConfigService
  modelService: CoreModelService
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
    updateCliContextWindow: async (
      {
        entryId,
        contextWindowTokens,
      }: {
        entryId: string
        contextWindowTokens: number
      },
      _view: ViewScope,
    ) => {
      return this.deps.modelService.updateCliContextWindow(
        entryId,
        contextWindowTokens,
      )
    },
    getAccessOverview: async (opts?: {
      forceRefresh?: boolean
      mode?: 'fast' | 'full'
    }) => {
      const overview = await this.deps.modelService.getAccessOverview(opts)
      if (opts?.mode !== 'fast') {
        void this.updateImageAccounts(
          overview.cliBridges,
          Boolean(opts?.forceRefresh),
        ).catch(() => undefined)
      }
      return overview
    },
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
      if (patch.editing?.defaultProjectsDir !== undefined) {
        const local = await loadLocalConfig(this.deps.paths.stateRoot)
        this.deps.host.kept.localConfig = local
      }
      return next
    },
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
