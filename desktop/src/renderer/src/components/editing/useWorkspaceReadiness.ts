import { computed, onMounted, ref, watch } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import { selectDirectory } from '../../api/backend'
import { useModelAccess } from '../../composables/useModelAccess'
import { useAppContext } from '../../composables/useAppContext'
import { useSettingsRoute } from '../settings/useSettingsRoute'

type AnalysisStatus = CoreOperationResult<'videoProject.analysisStatus'>
type AnalysisConfig = CoreOperationResult<'videoProject.getAnalysisConfig'>
type WorkspaceConfig = CoreOperationResult<'videoProject.workspaceConfig'>
type ExternalPluginsOverview =
  CoreOperationResult<'model.listExternalAgentPlugins'>

export interface WorkspaceReadinessState {
  loading: boolean
  modelReady: boolean
  modelSummary: string
  speechReady: boolean
  speechSummary: string
  externalPluginsReady: boolean
  externalPluginsSummary: string
  detectedExternalAgentsCount: number
  connectedExternalAgentsCount: number
  workspaceDir: string
  workspaceBusy: boolean
  readyCount: number
  totalCount: number
}

function safeAppContext() {
  try {
    return useAppContext()
  } catch {
    return null
  }
}

function safeSettingsRoute() {
  try {
    return useSettingsRoute()
  } catch {
    return null
  }
}

export function useWorkspaceReadiness() {
  const ctx = safeAppContext()
  const settingsRoute = safeSettingsRoute()
  const modelAccess = useModelAccess()

  const analysisStatus = ref<AnalysisStatus | null>(null)
  const analysisConfig = ref<AnalysisConfig | null>(null)
  const workspaceConfig = ref<WorkspaceConfig | null>(null)
  const externalPluginsOverview = ref<ExternalPluginsOverview | null>(null)
  const loading = ref(false)
  const workspaceBusy = ref(false)

  async function refresh(): Promise<void> {
    loading.value = true
    try {
      const [statusResult, configResult, wsResult, pluginsResult] =
        await Promise.allSettled([
          core('videoProject.analysisStatus'),
          core('videoProject.getAnalysisConfig'),
          core('videoProject.workspaceConfig'),
          core('model.listExternalAgentPlugins'),
        ])
      if (statusResult.status === 'fulfilled')
        analysisStatus.value = statusResult.value
      if (configResult.status === 'fulfilled')
        analysisConfig.value = configResult.value
      if (wsResult.status === 'fulfilled')
        workspaceConfig.value = wsResult.value
      if (pluginsResult.status === 'fulfilled')
        externalPluginsOverview.value = pluginsResult.value
    } finally {
      loading.value = false
    }
  }

  async function changeWorkspaceDir(): Promise<void> {
    if (workspaceBusy.value) return
    workspaceBusy.value = true
    try {
      const chosen = (
        await selectDirectory({
          title: '选择默认项目工作区',
          createDirectory: true,
        })
      )?.trim()
      if (!chosen) return
      workspaceConfig.value = await core('videoProject.setWorkspaceConfig', {
        defaultProjectsDir: chosen,
      })
    } finally {
      workspaceBusy.value = false
    }
  }

  const modelReady = computed(() => {
    const bootModel = ctx?.boot.value?.modelConfig
    if (bootModel?.current && bootModel.availability?.usable !== false)
      return true
    const overview = modelAccess.overview.value
    if (overview?.codex?.state === 'signed_in') return true
    if (
      overview?.cliBridges?.some(
        (bridge) => bridge.installed && bridge.accountState === 'signed_in',
      )
    )
      return true
    return false
  })

  const modelSummary = computed(() => {
    const current = ctx?.boot.value?.modelConfig?.current
    if (current && ctx?.boot.value?.modelConfig?.availability?.usable !== false)
      return `当前已启用：${current.effectiveDisplayName || current.displayName || current.modelId}`
    const readyBridge = modelAccess.overview.value?.cliBridges?.find(
      (bridge) => bridge.installed && bridge.accountState === 'signed_in',
    )
    if (readyBridge) return `已就绪：${readyBridge.title}`
    if (modelAccess.overview.value?.codex?.state === 'signed_in')
      return '已接入 Codex 套餐'
    return '支持一键接入本机 Codex / Claude Code / Antigravity 或配置 API Key'
  })

  const speechReady = computed(() => {
    const status = analysisStatus.value
    const config = analysisConfig.value
    if (!status) return false
    const provider = config?.transcriptionProvider ?? 'fun-asr'
    if (provider === 'fun-asr') return status.funAsrConfigured === true
    if (provider === 'qwen-local')
      return Boolean(
        status.localRuntime?.runtimeInstalled && status.localRuntime?.asrReady,
      )
    return (
      status.funAsrConfigured === true ||
      Boolean(status.whisperPath && status.modelPath)
    )
  })

  const speechSummary = computed(() => {
    const provider = analysisConfig.value?.transcriptionProvider ?? 'fun-asr'
    if (speechReady.value) {
      if (provider === 'qwen-local') return '本地开源 Qwen3 离线引擎已就绪'
      if (provider === 'fun-asr') return '阿里云 Fun-ASR 云端转写已就绪'
      return '本地语音转写引擎已就绪'
    }
    return '可选阿里云 Fun-ASR 云端转写，或一键下载本地开源 Qwen3 离线运行'
  })

  const workspaceDir = computed(
    () => workspaceConfig.value?.effectiveDir ?? '默认本地剪辑工作区',
  )

  const detectedExternalHosts = computed(() =>
    (externalPluginsOverview.value?.hosts ?? []).filter(
      (h) => h.clientDetected,
    ),
  )

  const connectedExternalHosts = computed(() =>
    (externalPluginsOverview.value?.hosts ?? []).filter(
      (h) =>
        h.installState === 'installed_local' ||
        h.installState === 'installed_marketplace' ||
        h.installState === 'update_available',
    ),
  )

  const externalPluginsReady = computed(
    () =>
      connectedExternalHosts.value.length > 0 ||
      (externalPluginsOverview.value !== null &&
        detectedExternalHosts.value.length === 0),
  )

  const externalPluginsSummary = computed(() => {
    if (connectedExternalHosts.value.length > 0) {
      return `已接入 ${connectedExternalHosts.value.map((h) => h.title).join(' / ')}（cutroom-mcp + 10 项技能就绪）`
    }
    if (detectedExternalHosts.value.length > 0) {
      return `检测到 ${detectedExternalHosts.value.map((h) => h.title).join(' / ')}，一键装载 MCP 与 10 项创作技能`
    }
    return '可在设置中授权或复制通用 npx cutroom-mcp 接入任意外部 Agent'
  })

  const readiness = computed<WorkspaceReadinessState>(() => {
    const readyCount =
      1 +
      (modelReady.value ? 1 : 0) +
      (speechReady.value ? 1 : 0) +
      (externalPluginsReady.value ? 1 : 0)
    return {
      loading: loading.value,
      modelReady: modelReady.value,
      modelSummary: modelSummary.value,
      speechReady: speechReady.value,
      speechSummary: speechSummary.value,
      externalPluginsReady: externalPluginsReady.value,
      externalPluginsSummary: externalPluginsSummary.value,
      detectedExternalAgentsCount: detectedExternalHosts.value.length,
      connectedExternalAgentsCount: connectedExternalHosts.value.length,
      workspaceDir: workspaceDir.value,
      workspaceBusy: workspaceBusy.value,
      readyCount,
      totalCount: 4,
    }
  })

  onMounted(() => {
    void refresh()
  })

  if (settingsRoute) {
    watch(
      () => settingsRoute.open.value,
      (isOpen, wasOpen) => {
        if (wasOpen && !isOpen) void refresh()
      },
    )
  }

  return {
    readiness,
    externalPluginsOverview,
    refresh,
    changeWorkspaceDir,
  }
}
