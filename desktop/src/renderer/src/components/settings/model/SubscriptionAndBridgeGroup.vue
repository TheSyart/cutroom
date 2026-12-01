<script setup lang="ts">
/**
 * SubscriptionAndBridgeGroup — Tri-mode non-API-key access panel in
 * Settings › 模型 (and reusable per-mode inside AddModelDialog › ConnectStep):
 *   1. GPT 订阅 · OpenAI Codex (OAuth PKCE / Device Code / lock-shared ~/.codex/auth.json)
 *   2. 官方 CLI 桥接 · Antigravity CLI (agy) & Gemini CLI (gemini) + built-in cutroom-mcp
 *
 * Strictly isolated from API-key entries: no API Key input ever appears here,
 * and every provider renders its authentic vendor SVG logo via <Avatar kind="logo" />.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  cancelCodexLogin,
  disconnectCodex,
  refreshCliBridges,
  saveCliModels,
  setExternalCliMcp,
  startCliSignIn,
  startCodexLogin,
  syncCodexModels,
  useLocalCodex,
} from '../../../api/model'
import { openExternal } from '../../../api/backend'
import { useModelAccess } from '../../../composables/useModelAccess'
import type {
  CliBridgeId,
  CliBridgeStatus,
  CodexLoginMethod,
  ModelAccessOverviewPayload,
  ModelConfigPayload,
  ModelEntry,
} from '../../../types'
import Avatar from '../../ui/Avatar.vue'
import Badge from '../../ui/Badge.vue'
import Button from '../../ui/Button.vue'
import Checkbox from '../../ui/Checkbox.vue'
import LinkButton from '../../ui/LinkButton.vue'
import Notice from '../../ui/Notice.vue'
import Switch from '../../ui/Switch.vue'
import { SettingsCard, SettingsGroup } from '../ui'

const props = defineProps<{
  compact?: boolean
  entries: readonly ModelEntry[]
  /** Render only one access channel (used inside AddModelDialog mode tabs). */
  only?: 'codex' | 'cli'
  /** Increment/change to trigger an overview refresh after external mutations. */
  refreshSignal?: string | number
}>()

const emit = defineEmits<{
  'config-updated': [payload: ModelConfigPayload, notice: string]
  saved: [result: ModelConfigPayload & { savedEntryIds: string[] }]
}>()

const access = useModelAccess()
const overview = computed(() => access.overview.value)
const isInitialLoading = computed(() => overview.value === null)
const loading = computed(
  () => access.phase.value === 'loading' || access.phase.value === 'refreshing',
)
const isProbingCatalog = computed(
  () =>
    overview.value !== null &&
    (access.phase.value === 'refreshing' ||
      Boolean(overview.value.probingCatalog)),
)
const showCodex = ref(false)
const showGemini = ref(false)
const codexBusy = ref(false)
const cliBusy = ref<Record<string, boolean>>({})
const mcpBusy = ref<Record<string, boolean>>({})
const feedback = ref('')
const localError = ref('')
const errorText = computed(() => localError.value || access.errorText.value)
const selectedCodexIds = ref<Set<string>>(new Set())
const selectedCliSlugs = ref<Record<string, Set<string>>>({})

let pollTimer: ReturnType<typeof setInterval> | undefined

const codex = computed(() => overview.value?.codex ?? null)
const codexModels = computed(() => overview.value?.codexModels ?? [])
const cliBridges = computed<CliBridgeStatus[]>(
  () => overview.value?.cliBridges ?? [],
)

const savedCodexIds = computed(
  () =>
    new Set(
      props.entries
        .filter((entry) => entry.provider === 'openai_codex')
        .map((entry) => entry.modelId),
    ),
)

const codexBadge = computed<{
  tone: 'ok' | 'info' | 'warn' | 'neutral'
  label: string
}>(() => {
  if (!overview.value) return { tone: 'neutral', label: '检测中…' }
  const state = codex.value?.state
  if (state === 'signed_in') return { tone: 'ok', label: '已连接' }
  if (state === 'signing_in') return { tone: 'info', label: '授权中…' }
  if (state === 'expired') return { tone: 'warn', label: '授权已过期' }
  return { tone: 'neutral', label: '未连接' }
})

const codexCompactSourceLabel = computed(() => {
  if (codex.value?.state !== 'signed_in') return ''
  if (codex.value.source === 'codex_cli') return '复用本机 Codex'
  if (codex.value.source === 'cutroom_oauth') return '已授权'
  return ''
})

const codexSourceLabel = computed(() => {
  if (codex.value?.source === 'codex_cli') return '本机 Codex 共享锁'
  if (codex.value?.source === 'cutroom_oauth') return 'Cutroom 加密 OAuth'
  return ''
})

const codexCatalogSourceLabel = computed(() => {
  const src = overview.value?.codexModelsSource
  if (src === 'codex_api') return '实时目录'
  if (src === 'codex_cli') return '本机 Codex 目录'
  return '内置目录'
})

function formatContextShort(tokens: number): string {
  if (!Number.isFinite(tokens) || tokens <= 0) return ''
  return tokens >= 1_000_000
    ? `${Number((tokens / 1_000_000).toFixed(1))}M`
    : `${Math.round(tokens / 1000)}K`
}

const cliReadyCount = computed(
  () =>
    cliBridges.value.filter(
      (bridge) => bridge.installed && bridge.accountState === 'signed_in',
    ).length,
)

const cliHeaderBadge = computed<{
  tone: 'ok' | 'neutral'
  label: string
}>(() => {
  if (!overview.value) return { tone: 'neutral', label: '检测中…' }
  if (cliReadyCount.value > 0)
    return { tone: 'ok', label: `${cliReadyCount.value} 个可用` }
  return {
    tone: 'neutral',
    label: cliBridges.value.some((bridge) => bridge.installed)
      ? '待登录或核验'
      : '未连接',
  }
})

function cliIconId(id: CliBridgeId): string {
  return id === 'antigravity_cli' ? 'antigravity' : 'gemini'
}

function cliBadge(bridge: CliBridgeStatus): {
  tone: 'ok' | 'warn' | 'neutral'
  label: string
} {
  if (!bridge.installed) return { tone: 'neutral', label: '未安装' }
  if (bridge.accountState === 'signed_out')
    return { tone: 'warn', label: '需登录' }
  if (bridge.accountState === 'signed_in')
    return { tone: 'ok', label: '已就绪' }
  return { tone: 'neutral', label: '已安装 · 登录待核验' }
}

function cliInstallHint(id: CliBridgeId): string {
  return id === 'antigravity_cli'
    ? '安装 Antigravity CLI 并确认 `agy` 在 PATH 中可用。'
    : '运行 `npm i -g @google/gemini-cli` 安装 Gemini CLI 后点击刷新。'
}

function syncSelectionFromOverview(data: ModelAccessOverviewPayload): void {
  if (selectedCodexIds.value.size === 0) {
    if (savedCodexIds.value.size > 0) {
      selectedCodexIds.value = new Set(savedCodexIds.value)
    } else {
      selectedCodexIds.value = new Set(
        data.codexModels.slice(0, 2).map((model) => model.id),
      )
    }
  }
  const nextCli: Record<string, Set<string>> = { ...selectedCliSlugs.value }
  for (const bridge of data.cliBridges) {
    if (nextCli[bridge.id] && nextCli[bridge.id]!.size > 0) continue
    const saved = props.entries
      .filter((entry) => entry.provider === bridge.id)
      .map(
        (entry) =>
          entry.cliBridge?.slug ??
          (entry.modelId === 'default' ? '' : entry.modelId),
      )
    if (saved.length > 0) {
      nextCli[bridge.id] = new Set(saved)
    } else if (bridge.models.length > 0) {
      nextCli[bridge.id] = new Set(bridge.models.slice(0, 2).map((m) => m.slug))
    } else {
      nextCli[bridge.id] = new Set([''])
    }
  }
  selectedCliSlugs.value = nextCli
}

function stopPolling(): void {
  if (pollTimer !== undefined) {
    clearInterval(pollTimer)
    pollTimer = undefined
  }
}

function ensurePollingIfSigningIn(): void {
  if (codex.value?.state === 'signing_in') {
    if (pollTimer === undefined) {
      pollTimer = setInterval(() => {
        void (async () => {
          const prevState = codex.value?.state
          const next = await access.pollCodexStatus()
          if (prevState === 'signing_in' && next?.state === 'signed_in') {
            stopPolling()
            await loadOverview({ forceRefresh: true, silent: true })
            feedback.value =
              'GPT 订阅登录成功，点击「同步并启用模型」即可开始使用。'
            localError.value = ''
          } else if (next && next.state !== 'signing_in') {
            stopPolling()
          }
        })()
      }, 2000)
    }
  } else {
    stopPolling()
  }
}

async function loadOverview(
  opts: { silent?: boolean; forceRefresh?: boolean } = {},
): Promise<void> {
  const prevState = overview.value?.codex.state
  const data = await access.load({
    forceRefresh: Boolean(opts.forceRefresh),
    silent: Boolean(opts.silent),
  })
  if (data) {
    syncSelectionFromOverview(data)
    ensurePollingIfSigningIn()
    if (prevState === 'signing_in' && data.codex.state === 'signed_in') {
      feedback.value = 'GPT 订阅登录成功，点击「同步并启用模型」即可开始使用。'
      localError.value = ''
    }
  }
}

function toggleCodexModel(modelId: string, checked: boolean): void {
  const next = new Set(selectedCodexIds.value)
  if (checked) next.add(modelId)
  else next.delete(modelId)
  selectedCodexIds.value = next
}

function toggleCliModel(
  bridgeId: CliBridgeId,
  slug: string,
  checked: boolean,
): void {
  const current = new Set(selectedCliSlugs.value[bridgeId] ?? [])
  if (checked) current.add(slug)
  else current.delete(slug)
  selectedCliSlugs.value = { ...selectedCliSlugs.value, [bridgeId]: current }
}

async function handleCodexLogin(method: CodexLoginMethod): Promise<void> {
  if (codexBusy.value) return
  codexBusy.value = true
  feedback.value = ''
  localError.value = ''
  try {
    const status = await startCodexLogin({ method })
    access.patchOverview((cur) => ({ ...cur, codex: status }))
    ensurePollingIfSigningIn()
    feedback.value =
      method === 'device_code'
        ? '已获取设备码，请在浏览器中完成授权。'
        : '已在浏览器中打开 OpenAI 登录页，完成后会自动同步状态。'
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codexBusy.value = false
  }
}

async function handleCancelCodexLogin(): Promise<void> {
  if (codexBusy.value) return
  codexBusy.value = true
  try {
    const status = await cancelCodexLogin()
    access.patchOverview((cur) => ({ ...cur, codex: status }))
    stopPolling()
    feedback.value = '已取消登录。'
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codexBusy.value = false
  }
}

async function handleUseLocalCodex(): Promise<void> {
  if (codexBusy.value) return
  codexBusy.value = true
  feedback.value = ''
  localError.value = ''
  try {
    const result = await useLocalCodex()
    access.patchOverview((cur) => ({ ...cur, codex: result.status }))
    selectedCodexIds.value = new Set()
    await loadOverview({ forceRefresh: true, silent: true })
    emit(
      'config-updated',
      result.config as ModelConfigPayload,
      '已关联本机 Codex 登录凭证（共享文件锁，不影响终端 Codex）。',
    )
    feedback.value = '已关联本机 Codex 登录并拉取最新模型目录，可直接同步。'
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codexBusy.value = false
  }
}

async function handleDisconnectCodex(): Promise<void> {
  if (codexBusy.value) return
  codexBusy.value = true
  feedback.value = ''
  localError.value = ''
  try {
    const result = await disconnectCodex()
    access.patchOverview((cur) => ({ ...cur, codex: result.status }))
    emit(
      'config-updated',
      result.config as ModelConfigPayload,
      '已断开 Cutroom 的 GPT 订阅连接（不会删除终端 ~/.codex/auth.json）。',
    )
    feedback.value = '已断开 GPT 订阅连接。'
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codexBusy.value = false
  }
}

async function handleSyncCodexModels(activateFirst = false): Promise<void> {
  if (codexBusy.value) return
  const modelIds = [...selectedCodexIds.value]
  if (!modelIds.length) {
    localError.value = '请至少勾选一个 GPT 订阅模型。'
    return
  }
  codexBusy.value = true
  feedback.value = ''
  localError.value = ''
  try {
    const result = await syncCodexModels({
      modelIds,
      ...(activateFirst ? { activateModelId: modelIds[0]! } : {}),
    })
    const summary = `已同步 ${result.savedEntryIds.length} 个 GPT 订阅模型`
    feedback.value = summary
    emit('config-updated', result as unknown as ModelConfigPayload, summary)
    emit(
      'saved',
      result as unknown as ModelConfigPayload & { savedEntryIds: string[] },
    )
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codexBusy.value = false
  }
}

async function handleRefreshCli(): Promise<void> {
  if (loading.value) return
  localError.value = ''
  try {
    const bridges = await refreshCliBridges()
    access.patchOverview((cur) => ({ ...cur, cliBridges: bridges }))
    if (overview.value) syncSelectionFromOverview(overview.value)
    feedback.value = '已刷新本机官方 CLI 状态。'
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  }
}

async function handleCliSignIn(bridge: CliBridgeStatus): Promise<void> {
  if (cliBusy.value[bridge.id]) return
  cliBusy.value = { ...cliBusy.value, [bridge.id]: true }
  feedback.value = ''
  localError.value = ''
  try {
    const res = await startCliSignIn({ id: bridge.id })
    access.patchOverview((cur) => ({
      ...cur,
      cliBridges: cur.cliBridges.map((item) =>
        item.id === bridge.id ? res.status : item,
      ),
    }))
    feedback.value = res.launched
      ? `已唤起 ${bridge.title} 登录流程（${res.command}），完成后请点刷新。`
      : `请在终端运行 \`${res.command}\` 登录 ${bridge.title}，完成后点击刷新。`
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    cliBusy.value = { ...cliBusy.value, [bridge.id]: false }
  }
}

async function handleSaveCliModels(
  bridge: CliBridgeStatus,
  activateFirst = false,
): Promise<void> {
  if (cliBusy.value[bridge.id]) return
  const slugs = [...(selectedCliSlugs.value[bridge.id] ?? [])]
  const picked =
    bridge.models.length > 0
      ? bridge.models
          .filter((model) => slugs.includes(model.slug))
          .map((model) => ({
            slug: model.slug,
            name: model.name,
            reasoningEffort: model.defaultEffort,
          }))
      : [{ slug: '', name: `${bridge.title} 默认` }]
  if (!picked.length) {
    localError.value = `请至少勾选一个 ${bridge.title} 模型。`
    return
  }
  cliBusy.value = { ...cliBusy.value, [bridge.id]: true }
  feedback.value = ''
  localError.value = ''
  try {
    const result = await saveCliModels({
      cli: bridge.id,
      models: picked,
      ...(activateFirst ? { activateSlug: picked[0]!.slug } : {}),
    })
    const summary = `已同步 ${result.savedEntryIds.length} 个 ${bridge.title} 桥接模型`
    feedback.value = summary
    emit('config-updated', result as unknown as ModelConfigPayload, summary)
    emit(
      'saved',
      result as unknown as ModelConfigPayload & { savedEntryIds: string[] },
    )
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    cliBusy.value = { ...cliBusy.value, [bridge.id]: false }
  }
}

async function handleToggleExternalMcp(
  bridge: CliBridgeStatus,
  enabled: boolean,
): Promise<void> {
  if (mcpBusy.value[bridge.id]) return
  mcpBusy.value = { ...mcpBusy.value, [bridge.id]: true }
  feedback.value = ''
  localError.value = ''
  try {
    const updated = await setExternalCliMcp({ id: bridge.id, enabled })
    access.patchOverview((cur) => ({
      ...cur,
      cliBridges: cur.cliBridges.map((item) =>
        item.id === bridge.id ? updated : item,
      ),
    }))
    feedback.value = enabled
      ? `已将 cutroom-mcp 写入 ${bridge.title} 外部配置。`
      : `已从 ${bridge.title} 外部配置移除 cutroom-mcp。`
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    mcpBusy.value = { ...mcpBusy.value, [bridge.id]: false }
  }
}

watch(
  () => props.refreshSignal,
  () => {
    void loadOverview({ silent: true })
  },
)

onMounted(() => {
  void loadOverview()
})

onBeforeUnmount(() => {
  stopPolling()
})
</script>

<template>
  <component
    :is="only ? 'div' : SettingsGroup"
    v-bind="
      only
        ? { class: 'access-only' }
        : {
            variant: 'stack',
            title: '订阅连接',
          }
    "
    data-testid="tri-mode-access-group"
  >
    <p v-if="feedback" class="access-feedback" role="status">{{ feedback }}</p>
    <Notice v-if="errorText" tone="error" :title="errorText" />

    <div class="access-grid" :class="{ single: Boolean(only) || compact }">
      <!-- Card 1: GPT Subscription (OpenAI Codex OAuth) -->
      <SettingsCard
        v-if="!only || only === 'codex'"
        variant="default"
        title="GPT 订阅"
        description="通过 OpenAI Codex 登录或复用本机授权。"
        data-access-card="codex"
      >
        <template #leading>
          <Avatar kind="logo" icon-id="codex" label="OpenAI Codex" :size="28" />
        </template>
        <template #meta>
          <Badge
            :tone="codexBadge.tone"
            variant="dot-label"
            data-access-status="codex"
          >
            {{ codexBadge.label }}
          </Badge>
          <Badge v-if="codexCompactSourceLabel" tone="neutral">
            {{ codexCompactSourceLabel }}
          </Badge>
          <Badge v-if="isProbingCatalog" tone="neutral">
            同步目录中…
          </Badge>
        </template>
        <template #actions>
          <Button
            v-if="compact"
            size="sm"
            variant="secondary"
            :disabled="isInitialLoading"
            :loading="isInitialLoading"
            :aria-expanded="showCodex"
            @click="showCodex = !showCodex"
          >
            {{
              isInitialLoading
                ? '检测中…'
                : showCodex
                  ? '收起'
                  : codex?.state === 'signed_in'
                    ? '管理连接'
                    : codex?.state === 'expired'
                      ? '重新连接'
                      : '连接 GPT'
            }}
          </Button>
          <Button
            v-if="(!compact || showCodex) && codex?.state === 'signed_in'"
            size="sm"
            variant="ghost"
            :disabled="loading || codexBusy"
            @click="loadOverview({ forceRefresh: true })"
          >
            {{ loading ? '刷新中…' : '刷新' }}
          </Button>
        </template>

        <template v-if="!compact || showCodex">
          <template v-if="codex?.state === 'signing_in'">
            <div class="auth-box">
              <p class="auth-copy">
                {{
                  codex.deviceCode
                    ? '请在浏览器输入下方设备码完成 OpenAI 订阅授权：'
                    : '正在等待浏览器完成 OpenAI OAuth 回调…'
                }}
              </p>
              <div v-if="codex.deviceCode" class="device-code-row">
                <code class="device-code">{{ codex.deviceCode.userCode }}</code>
                <LinkButton
                  @click="openExternal(codex.deviceCode.verificationUri)"
                >
                  打开验证页面 ↗
                </LinkButton>
              </div>
              <LinkButton
                v-else-if="codex.authUrl"
                @click="openExternal(codex.authUrl)"
              >
                重新打开登录页 ↗
              </LinkButton>
              <div class="action-row">
                <Button
                  size="sm"
                  variant="secondary"
                  :disabled="codexBusy"
                  @click="handleCancelCodexLogin"
                >
                  取消登录
                </Button>
              </div>
            </div>
          </template>

          <template v-else-if="codex?.state === 'signed_in'">
            <p class="account-line">
              <template v-if="codex.accountLabel">
                当前账号：<strong class="account-value">{{
                  codex.accountLabel
                }}</strong>
                <template v-if="codexSourceLabel"> · {{ codexSourceLabel }}</template>
              </template>
              <template v-else-if="codexSourceLabel">
                凭证来源：{{ codexSourceLabel }}
              </template>
              <template v-if="overview"> · {{ codexCatalogSourceLabel }}</template>
            </p>
            <div v-if="codexModels.length" class="model-pick-list">
              <div
                v-for="model in codexModels"
                :key="model.id"
                class="model-pick-row"
              >
                <Checkbox
                  :model-value="selectedCodexIds.has(model.id)"
                  :label="model.name"
                  @update:model-value="
                    (checked) => toggleCodexModel(model.id, checked)
                  "
                />
                <code class="model-slug">
                  {{ model.id
                  }}<template v-if="formatContextShort(model.contextWindow)">
                    · {{ formatContextShort(model.contextWindow) }}</template
                  >
                </code>
              </div>
            </div>
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="codexBusy"
                data-testid="sync-codex-models"
                @click="handleSyncCodexModels(true)"
              >
                同步并启用模型
              </Button>
              <Button
                size="sm"
                variant="ghost"
                :disabled="codexBusy"
                @click="handleDisconnectCodex"
              >
                断开连接
              </Button>
            </div>
          </template>

          <template v-else>
            <p class="hint-line">
              使用 ChatGPT Plus / Pro 订阅直连 Codex 模型，仍完整运行 Cutroom
              本地审片、粗剪与动效工具链。
            </p>
            <Notice v-if="codex?.error" tone="warn" :title="codex.error" />
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="codexBusy"
                data-testid="codex-login-browser"
                @click="handleCodexLogin('browser')"
              >
                登录 GPT 订阅
              </Button>
              <Button
                size="sm"
                variant="secondary"
                :disabled="codexBusy"
                @click="handleCodexLogin('device_code')"
              >
                设备码登录
              </Button>
              <Button
                v-if="codex?.localCodexAvailable"
                size="sm"
                variant="secondary"
                :disabled="codexBusy"
                data-testid="codex-use-local"
                @click="handleUseLocalCodex"
              >
                复用本机 Codex
              </Button>
            </div>
          </template>
        </template>
      </SettingsCard>

      <!-- Card 2: Official CLI Bridge (Antigravity CLI + Gemini CLI) -->
      <SettingsCard
        v-if="!only || only === 'cli'"
        variant="default"
        title="Gemini 订阅"
        description="通过已登录的 Antigravity CLI 或 Gemini CLI 接入。"
        data-access-card="cli-bridge"
      >
        <template #leading>
          <Avatar
            kind="logo"
            icon-id="gemini"
            label="Gemini 官方 CLI"
            :size="28"
          />
        </template>
        <template #meta>
          <Badge
            :tone="cliHeaderBadge.tone"
            variant="dot-label"
            data-access-status="cli-bridge"
          >
            {{ cliHeaderBadge.label }}
          </Badge>
          <Badge v-if="isProbingCatalog" tone="neutral">
            校验模型中…
          </Badge>
        </template>
        <template #actions>
          <Button
            v-if="compact"
            size="sm"
            variant="secondary"
            :disabled="isInitialLoading"
            :loading="isInitialLoading"
            :aria-expanded="showGemini"
            @click="showGemini = !showGemini"
          >
            {{
              isInitialLoading
                ? '检测中…'
                : showGemini
                  ? '收起'
                  : cliReadyCount
                    ? '管理连接'
                    : '连接 Gemini'
            }}
          </Button>
          <Button
            v-if="!compact || showGemini"
            size="sm"
            variant="ghost"
            :disabled="loading"
            @click="handleRefreshCli"
          >
            {{ loading ? '检测中…' : '刷新' }}
          </Button>
        </template>

        <div v-if="!compact || showGemini" class="cli-list">
          <div
            v-for="bridge in cliBridges"
            :key="bridge.id"
            class="cli-item"
            :data-cli-bridge="bridge.id"
          >
            <div class="cli-head">
              <Avatar
                kind="logo"
                :icon-id="cliIconId(bridge.id)"
                :label="bridge.title"
                :size="20"
              />
              <div class="cli-title-wrap">
                <span class="cli-title">{{ bridge.title }}</span>
                <code class="cli-exec">{{ bridge.executable }}</code>
              </div>
              <Badge :tone="cliBadge(bridge).tone" variant="dot-label">
                {{ cliBadge(bridge).label }}
              </Badge>
            </div>

            <template v-if="bridge.installed">
              <div
                v-if="
                  bridge.accountState !== 'signed_out' && bridge.models.length
                "
                class="model-pick-list compact"
              >
                <div
                  v-for="model in bridge.models.slice(0, 5)"
                  :key="model.slug || 'default'"
                  class="model-pick-row"
                >
                  <Checkbox
                    :model-value="
                      Boolean(selectedCliSlugs[bridge.id]?.has(model.slug))
                    "
                    :label="model.name"
                    @update:model-value="
                      (checked) =>
                        toggleCliModel(bridge.id, model.slug, checked)
                    "
                  />
                  <code v-if="model.slug" class="model-slug">{{
                    model.slug
                  }}</code>
                </div>
              </div>

              <p v-if="bridge.error" class="cli-error">{{ bridge.error }}</p>

              <div class="cli-footer">
                <div class="action-row">
                  <Button
                    v-if="bridge.accountState === 'signed_out'"
                    size="sm"
                    variant="secondary"
                    :loading="Boolean(cliBusy[bridge.id])"
                    @click="handleCliSignIn(bridge)"
                  >
                    终端登录
                  </Button>
                  <Button
                    v-else
                    size="sm"
                    variant="secondary"
                    :loading="Boolean(cliBusy[bridge.id])"
                    :data-testid="`save-cli-${bridge.id}`"
                    @click="handleSaveCliModels(bridge, true)"
                  >
                    同步并启用
                  </Button>
                </div>

                <div class="mcp-toggle">
                  <span class="mcp-label">外部终端 MCP</span>
                  <Switch
                    :model-value="bridge.externalMcp.connected"
                    :disabled="Boolean(mcpBusy[bridge.id])"
                    :aria-label="`为 ${bridge.title} 注册外部终端 cutroom-mcp`"
                    @update:model-value="
                      (enabled) => handleToggleExternalMcp(bridge, enabled)
                    "
                  />
                </div>
              </div>
            </template>

            <p v-else class="hint-line">
              {{ cliInstallHint(bridge.id) }}
            </p>
          </div>
        </div>
      </SettingsCard>
    </div>
  </component>
</template>

<style scoped>
.access-only {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.access-feedback {
  margin: 0;
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--state-ok-label));
}

.access-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.access-grid.single {
  grid-template-columns: minmax(0, 1fr);
}

@container (max-width: 580px) {
  .access-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.hint-line,
.account-line,
.auth-copy,
.cli-error {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-2));
}

.cli-error {
  color: rgb(var(--state-warn-label));
}

.account-value {
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
}

.auth-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-cell);
  background: rgb(var(--surface-raised));
}

.device-code-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.device-code {
  padding: var(--space-1) var(--space-2);
  border-radius: var(--r-xs);
  background: var(--surface-hover);
  font: var(--font-code-small);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  letter-spacing: 0.08em;
}

.model-pick-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  max-height: 220px;
  overflow-y: auto;
  padding: var(--space-2);
  border-radius: var(--radius-cell);
  background: rgb(var(--surface-raised));
}

.model-pick-list.compact {
  max-height: 132px;
}

.model-pick-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-width: 0;
}

.model-slug {
  flex: none;
  font: var(--font-code-small);
  color: rgb(var(--text-3));
}

.action-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.cli-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.cli-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--radius-cell);
  background: rgb(var(--surface-raised));
}

.cli-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.cli-title-wrap {
  display: flex;
  align-items: baseline;
  gap: var(--space-1-5);
  flex: 1;
  min-width: 0;
}

.cli-title {
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cli-exec {
  font: var(--font-code-small);
  color: rgb(var(--text-3));
}

.cli-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.mcp-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.mcp-label {
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--text-3));
}
</style>
