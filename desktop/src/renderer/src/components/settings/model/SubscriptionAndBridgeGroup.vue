<script setup lang="ts">
/**
 * SubscriptionAndBridgeGroup — Unified Official ACP Control Surface
 * (Claude Code / Codex / Antigravity / Grok Build) for Settings › ACP.
 *
 * Strictly zero credential touching: uses native local CLIs (`claude`, `codex`,
 * `agy`, `grok`), defaults `cutroom-mcp` control ON per connection (no manual
 * MCP toggle in Settings), displays data-driven `week / 5h` quota bars, and
 * expands seamlessly on the same card surface with per-model effort count and
 * clickable context window presets (default 1M).
 */
import { computed, onMounted, ref, watch } from 'vue'
import {
  refreshCliBridges,
  saveCliModels,
  saveModelEntry,
  startCliSignIn,
} from '../../../api/model'
import { openExternal } from '../../../api/backend'
import { useModelAccess } from '../../../composables/useModelAccess'
import {
  formatLocalStatsSummary,
  formatResetCountdown,
  percentTone,
  poolTone,
  quotaTone,
} from '../../../model/cliQuotaFormat'
import type {
  CliBridgeId,
  CliBridgeModel,
  CliBridgeQuota,
  CliBridgeStatus,
  ModelAccessOverviewPayload,
  ModelConfigPayload,
  ModelEntry,
} from '../../../types'
import CliModelReceipt from '../../editing/CliModelReceipt.vue'
import Avatar from '../../ui/Avatar.vue'
import Badge from '../../ui/Badge.vue'
import Button from '../../ui/Button.vue'
import Checkbox from '../../ui/Checkbox.vue'
import LinkButton from '../../ui/LinkButton.vue'
import Notice from '../../ui/Notice.vue'
import Select from '../../ui/Select.vue'
import type { SelectOption } from '../../ui/inputTypes'
import { SettingsCard, SettingsGroup } from '../ui'

const props = defineProps<{
  compact?: boolean
  entries: readonly ModelEntry[]
  /** Filter view when invoked inside ConnectStep (`codex` -> `codex_cli`). */
  only?: 'codex' | 'cli'
  refreshSignal?: string | number
}>()

const emit = defineEmits<{
  'config-updated': [payload: ModelConfigPayload, notice: string]
  saved: [result: ModelConfigPayload & { savedEntryIds: string[] }]
}>()

const CONTEXT_PRESET_OPTIONS: SelectOption<number>[] = [
  { value: 1_000_000, label: '1M' },
  { value: 500_000, label: '500K' },
  { value: 256_000, label: '256K' },
  { value: 200_000, label: '200K' },
  { value: 128_000, label: '128K' },
  { value: 64_000, label: '64K' },
]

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

const expandedCards = ref<Record<string, boolean>>({})
const cliBusy = ref<Record<string, boolean>>({})
const contextSaving = ref<Record<string, boolean>>({})
const draftContextByKey = ref<Record<string, number>>({})
const feedback = ref('')
const localError = ref('')
const errorText = computed(() => localError.value || access.errorText.value)
const selectedCliSlugs = ref<Record<string, Set<string>>>({})

const PLACEHOLDER_CLI_BRIDGES: CliBridgeStatus[] = [
  {
    id: 'claude_code',
    title: 'Claude Code',
    executable: 'claude',
    executablePath: null,
    protocol: 'stream-json',
    version: null,
    installed: false,
    accountState: 'unknown',
    accountLabel: null,
    supportsNativeImageGen: false,
    models: [],
    externalMcp: { connected: false, outdated: false, configPath: '' },
    quota: null,
    error: null,
  },
  {
    id: 'codex_cli',
    title: 'Codex CLI',
    executable: 'codex',
    executablePath: null,
    protocol: 'app-server',
    version: null,
    installed: false,
    accountState: 'unknown',
    accountLabel: null,
    supportsNativeImageGen: true,
    models: [],
    externalMcp: { connected: false, outdated: false, configPath: '' },
    quota: null,
    error: null,
  },
  {
    id: 'antigravity_cli',
    title: 'Antigravity CLI',
    executable: 'agy',
    executablePath: null,
    protocol: 'acp',
    version: null,
    installed: false,
    accountState: 'unknown',
    accountLabel: null,
    supportsNativeImageGen: true,
    models: [],
    externalMcp: { connected: false, outdated: false, configPath: '' },
    quota: null,
    error: null,
  },
  {
    id: 'grok_cli',
    title: 'Grok Build',
    executable: 'grok',
    executablePath: null,
    protocol: 'acp',
    version: null,
    installed: false,
    accountState: 'unknown',
    accountLabel: null,
    supportsNativeImageGen: true,
    models: [],
    externalMcp: { connected: false, outdated: false, configPath: '' },
    quota: null,
    error: null,
  },
]

const cliBridges = computed<CliBridgeStatus[]>(() => {
  const all = overview.value?.cliBridges ?? PLACEHOLDER_CLI_BRIDGES
  if (props.only === 'codex') {
    return all.filter((b) => b.id === 'codex_cli')
  }
  return all
})

function isExpanded(id: CliBridgeId): boolean {
  if (!props.compact) return true
  return Boolean(expandedCards.value[id])
}

function toggleExpanded(id: CliBridgeId): void {
  expandedCards.value = {
    ...expandedCards.value,
    [id]: !expandedCards.value[id],
  }
}

function cliIconId(id: CliBridgeId): string {
  if (id === 'claude_code') return 'claude_code'
  if (id === 'codex_cli') return 'codex'
  if (id === 'grok_cli') return 'grok_cli'
  return 'antigravity'
}

function cliDescription(id: CliBridgeId): string {
  if (id === 'claude_code')
    return '复用本机 Claude 登录态，默认通过 cutroom-mcp 操控当前剪辑工程。'
  if (id === 'codex_cli')
    return '复用常驻 codex app-server，支持本机 ChatGPT 套餐对话、MCP 操控与原生生图。'
  if (id === 'grok_cli')
    return '复用本机 Grok Build ACP 通道，自动注入 cutroom-mcp 插件，支持对话与原生生图。'
  return '复用本机 agy ACP 沙箱运行时，默认通过 cutroom-mcp 操控工程，支持原生生图。'
}

function cliProtocolLabel(bridge: CliBridgeStatus): string {
  return `${bridge.executable} · ${bridge.protocol}`
}

function quotaLimit(quota?: CliBridgeQuota | null) {
  const pools = quota?.pools ?? []
  const exhausted = pools.filter(
    (pool) =>
      poolTone(pool) === 'error' || (pool.fiveHourUsedPercent ?? 0) >= 100,
  ).length
  if (exhausted && exhausted < pools.length) return 'partial'
  return exhausted || quota?.limited || (quota?.usedPercent ?? 0) >= 100
    ? 'full'
    : 'none'
}

function cliBadge(bridge: CliBridgeStatus): {
  tone: 'ok' | 'warn' | 'error' | 'neutral'
  label: string
} {
  if (isInitialLoading.value) return { tone: 'neutral', label: '检测中…' }
  if (!bridge.installed) return { tone: 'neutral', label: '未安装' }
  if (bridge.accountState === 'signed_out')
    return { tone: 'warn', label: '需登录' }
  if (bridge.error) return { tone: 'warn', label: '连接异常' }
  if (bridge.accountState === 'signed_in') {
    const limit = quotaLimit(bridge.quota)
    if (limit !== 'none') {
      const partial = limit === 'partial'
      return {
        tone: 'warn',
        label: partial
          ? '部分模型受限'
          : bridge.quota?.mode === 'managed'
            ? '已限流'
            : '额度受限',
      }
    }
    return {
      tone: 'ok',
      label: '已就绪',
    }
  }
  return { tone: 'neutral', label: '已安装 · 待核验' }
}

function cliInstallHint(id: CliBridgeId): string {
  if (id === 'claude_code')
    return '请先安装官方 Claude Code CLI（claude）并完成本机登录，然后点击刷新。'
  if (id === 'codex_cli')
    return '请先安装官方 Codex CLI（codex）并确保可在终端运行，然后点击刷新。'
  if (id === 'grok_cli')
    return '请先安装官方 Grok Build CLI（grok）并完成登录后，点击刷新。'
  return '安装 Antigravity CLI 并确认 `agy` 在 PATH 中可用。'
}

function effortCountLabel(model: CliBridgeModel): string {
  const n = model.efforts?.length ?? 0
  return n > 0 ? `${n} 档思考` : '无思考档位'
}

function savedEntryFor(
  bridgeId: CliBridgeId,
  slug: string,
): ModelEntry | undefined {
  const modelId = slug || 'default'
  return props.entries.find(
    (entry) =>
      entry.provider === bridgeId &&
      (entry.modelId === modelId || entry.cliBridge?.slug === slug),
  )
}

function contextKey(bridgeId: CliBridgeId, slug: string): string {
  return `${bridgeId}::${slug || 'default'}`
}

function modelContextValue(bridgeId: CliBridgeId, slug: string): number {
  const key = contextKey(bridgeId, slug)
  if (draftContextByKey.value[key]) return draftContextByKey.value[key]!
  const saved = savedEntryFor(bridgeId, slug)
  const raw = Number(saved?.contextWindowTokens || 1_000_000)
  if (CONTEXT_PRESET_OPTIONS.some((o) => o.value === raw)) return raw
  return 1_000_000
}

async function handleContextChange(
  bridge: CliBridgeStatus,
  model: CliBridgeModel,
  nextVal: number,
): Promise<void> {
  const key = contextKey(bridge.id, model.slug)
  draftContextByKey.value = { ...draftContextByKey.value, [key]: nextVal }
  const saved = savedEntryFor(bridge.id, model.slug)
  if (!saved) return
  if (contextSaving.value[key]) return
  contextSaving.value = { ...contextSaving.value, [key]: true }
  localError.value = ''
  try {
    const updated = await saveModelEntry({
      entryId: saved.entryId,
      contextWindowTokens: nextVal,
      lockFields: ['contextWindowTokens'],
    })
    const label =
      CONTEXT_PRESET_OPTIONS.find((o) => o.value === nextVal)?.label ?? '1M'
    feedback.value = `已将 ${model.name} 上下文设为 ${label}。`
    emit('config-updated', updated, feedback.value)
  } catch (cause) {
    localError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    contextSaving.value = { ...contextSaving.value, [key]: false }
  }
}

function quotaHeadline(quota: CliBridgeQuota): string {
  if (quota.pools && quota.pools.length > 0) {
    const limit = quotaLimit(quota)
    if (limit === 'partial') return '部分模型池已达上限'
    return limit === 'full' ? '当前套餐已达上限' : '实时套餐额度'
  }
  if (quota.mode === 'managed') {
    return quota.limited ? '当前已触发官方限流 (429)' : '官方套餐托管'
  }
  const win =
    quota.windowLabel || (quota.mode === 'exact' ? 'week 限额' : '5h 限额')
  if (quota.limited) return `${win}已达上限`
  if (quota.usedPercent !== null) return `${win} · 已用 ${quota.usedPercent}%`
  return `${win} · 对话后自动同步限额`
}

function quotaUsageLinkLabel(id: CliBridgeId): string {
  if (id === 'codex_cli') return '查看 Codex 用量 ↗'
  if (id === 'claude_code') return '查看 Claude 用量 ↗'
  if (id === 'grok_cli') return '查看 Grok 用量 ↗'
  return '查看套餐点数 ↗'
}

function quotaSublineLeft(quota: CliBridgeQuota): string {
  if (quota.pools && quota.pools.length > 0) {
    return quota.creditsBalance !== null
      ? `套餐点数：${quota.creditsBalance}`
      : quota.sourceTag
  }
  if (quota.mode === 'managed') {
    return quota.limited
      ? '已触发官方限流保护，建议稍候或切换引擎'
      : '官方暂未开放实时百分比查询'
  }
  return formatResetCountdown(quota.resetsAt) || quota.sourceTag
}

function quotaSublineRight(quota: CliBridgeQuota): string {
  const local = formatLocalStatsSummary(quota)
  if (quota.mode === 'exact' && quota.creditsBalance) {
    return local
      ? `点数 ${quota.creditsBalance} · ${local}`
      : `点数 ${quota.creditsBalance}`
  }
  return local || quota.sourceTag
}

function syncSelectionFromOverview(data: ModelAccessOverviewPayload): void {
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

async function loadOverview(
  opts: { silent?: boolean; forceRefresh?: boolean } = {},
): Promise<void> {
  const data = await access.load({
    forceRefresh: Boolean(opts.forceRefresh),
    silent: Boolean(opts.silent),
  })
  if (data) syncSelectionFromOverview(data)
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

async function handleRefreshCli(): Promise<void> {
  if (loading.value) return
  localError.value = ''
  try {
    const bridges = await refreshCliBridges()
    access.patchOverview((cur) => ({ ...cur, cliBridges: bridges }))
    if (overview.value) syncSelectionFromOverview(overview.value)
    feedback.value = '已刷新本机官方 CLI 状态与实时额度。'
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
      ? `已唤起 ${bridge.title} 本机登录（${res.command}），完成后请点击刷新。`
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
            reasoningEfforts: [...model.efforts],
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
    const summary = `已同步 ${result.savedEntryIds.length} 个 ${bridge.title} 模型`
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

watch(
  () => props.refreshSignal,
  () => {
    void loadOverview({ silent: true })
  },
)

onMounted(() => {
  void loadOverview()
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
            title: 'ACP 官方运行时',
          }
    "
    data-testid="tri-mode-access-group"
  >
    <p v-if="feedback" class="access-feedback" role="status">{{ feedback }}</p>
    <Notice v-if="errorText" tone="error" :title="errorText" />

    <span v-if="isProbingCatalog" role="status" class="hint-line"
      >检测目录中…</span
    >
    <div class="access-grid single">
      <SettingsCard
        v-for="bridge in cliBridges"
        :key="bridge.id"
        variant="default"
        compact
        :title="bridge.title.replace(/\s*\([^()]+\)$/, '')"
        :data-cli-bridge="bridge.id"
        :data-access-card="bridge.id"
      >
        <template #leading>
          <Avatar
            kind="logo"
            :icon-id="cliIconId(bridge.id)"
            :label="bridge.title"
            :size="28"
          />
        </template>
        <template #meta>
          <Badge
            :tone="cliBadge(bridge).tone"
            variant="dot-label"
            :data-access-status="bridge.id"
          >
            {{ cliBadge(bridge).label }}
          </Badge>
        </template>
        <template #actions>
          <Button
            v-if="compact"
            size="sm"
            variant="secondary"
            :disabled="isInitialLoading"
            :loading="isInitialLoading"
            :aria-expanded="isExpanded(bridge.id)"
            @click="toggleExpanded(bridge.id)"
          >
            {{
              isInitialLoading
                ? '检测中…'
                : isExpanded(bridge.id)
                  ? '收起'
                  : bridge.accountState === 'signed_in'
                    ? '详情'
                    : '连接'
            }}
          </Button>
          <Button
            v-if="!compact || isExpanded(bridge.id)"
            size="sm"
            variant="ghost"
            :disabled="loading"
            @click="handleRefreshCli"
          >
            {{ loading ? '刷新中…' : '刷新' }}
          </Button>
        </template>

        <div v-if="isExpanded(bridge.id)" class="card-drawer">
          <p class="hint-line">{{ cliDescription(bridge.id) }}</p>
          <div class="action-row">
            <code class="proto-code">{{ cliProtocolLabel(bridge) }}</code>
            <Badge v-if="bridge.version" tone="neutral"
              >v{{ bridge.version }}</Badge
            >
            <span v-if="bridge.accountLabel" class="account">{{
              bridge.accountLabel
            }}</span>
            <Badge v-if="bridge.supportsNativeImageGen" tone="accent"
              >支持原生生图</Badge
            >
          </div>
          <template v-if="bridge.installed">
            <CliModelReceipt
              :providers="
                entries
                  .filter((e) => e.cliBridge?.cli === bridge.id)
                  .map((e) => e.entryId)
              "
            />
            <div
              v-if="bridge.quota"
              class="quota-section"
              :class="{ 'is-limited': quotaLimit(bridge.quota) !== 'none' }"
              :data-quota-mode="bridge.quota.mode"
            >
              <div class="quota-head">
                <div class="quota-title">
                  <span>{{ quotaHeadline(bridge.quota) }}</span>
                  <Badge v-if="bridge.quota.planLabel" tone="neutral">
                    {{ bridge.quota.planLabel }}
                  </Badge>
                  <Badge :tone="quotaTone(bridge.quota)">
                    {{ bridge.quota.sourceTag }}
                  </Badge>
                </div>
                <LinkButton @click="openExternal(bridge.quota.usageUrl)">
                  {{ quotaUsageLinkLabel(bridge.id) }}
                </LinkButton>
              </div>
              <div
                v-if="bridge.quota.pools && bridge.quota.pools.length > 0"
                class="quota-pool-grid"
                :class="{ single: bridge.quota.pools.length === 1 }"
              >
                <div
                  v-for="pool in bridge.quota.pools"
                  :key="pool.id"
                  class="quota-pool-card"
                  :class="{ 'is-limited': pool.limited }"
                  :data-quota-pool="pool.id"
                >
                  <div v-if="bridge.quota.pools.length > 1" class="pool-head">
                    <span>{{ pool.label }}</span>
                    <Badge :tone="poolTone(pool)">
                      week {{ pool.weeklyUsedPercent ?? 0 }}%
                    </Badge>
                  </div>
                  <div
                    v-if="pool.weeklyUsedPercent !== null"
                    class="pool-win-row"
                  >
                    <div class="pool-win-line">
                      <span> week · 已用 {{ pool.weeklyUsedPercent }}% </span>
                      <span class="pool-win-reset">
                        {{
                          formatResetCountdown(pool.weeklyResetsAt) ||
                          '满额可用'
                        }}
                      </span>
                    </div>
                    <div class="meter-track">
                      <div
                        class="meter-fill"
                        :data-tone="
                          percentTone(pool.weeklyUsedPercent, pool.limited)
                        "
                        :style="{
                          transform: `scaleX(${Math.min(1, Math.max(0, pool.weeklyUsedPercent / 100))})`,
                        }"
                      />
                    </div>
                  </div>
                  <div
                    v-if="pool.fiveHourUsedPercent !== null"
                    class="pool-win-row"
                  >
                    <div class="pool-win-line">
                      <span>5h · 已用 {{ pool.fiveHourUsedPercent }}%</span>
                      <span class="pool-win-reset">
                        {{
                          formatResetCountdown(pool.fiveHourResetsAt) ||
                          '满额可用'
                        }}
                      </span>
                    </div>
                    <div class="meter-track">
                      <div
                        class="meter-fill"
                        :data-tone="
                          percentTone(
                            pool.fiveHourUsedPercent,
                            pool.fiveHourUsedPercent >= 100,
                          )
                        "
                        :style="{
                          transform: `scaleX(${Math.min(1, Math.max(0, pool.fiveHourUsedPercent / 100))})`,
                        }"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div
                v-else-if="
                  bridge.quota.mode !== 'managed' &&
                  bridge.quota.usedPercent !== null
                "
                class="meter-track"
              >
                <div
                  class="meter-fill"
                  :data-tone="quotaTone(bridge.quota)"
                  :style="{
                    transform: `scaleX(${Math.min(1, Math.max(0, bridge.quota.usedPercent / 100))})`,
                  }"
                />
              </div>
              <div class="quota-meta">
                <span>{{ quotaSublineLeft(bridge.quota) }}</span>
                <span>{{ quotaSublineRight(bridge.quota) }}</span>
              </div>
            </div>

            <div
              v-if="
                bridge.accountState !== 'signed_out' && bridge.models.length
              "
              class="model-detail-list"
            >
              <div
                v-for="model in bridge.models"
                :key="model.slug || 'default'"
                class="model-detail-row"
              >
                <div class="model-detail-left">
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
                <div class="model-detail-right">
                  <Badge tone="neutral">{{ effortCountLabel(model) }}</Badge>
                  <div class="ctx-select">
                    <span class="ctx-label">上下文</span>
                    <Select
                      :aria-label="`${model.name} 上下文长度`"
                      :options="CONTEXT_PRESET_OPTIONS"
                      :model-value="modelContextValue(bridge.id, model.slug)"
                      :disabled="
                        Boolean(
                          contextSaving[contextKey(bridge.id, model.slug)],
                        )
                      "
                      @update:model-value="
                        (v) => handleContextChange(bridge, model, Number(v))
                      "
                    />
                  </div>
                </div>
              </div>
            </div>

            <p v-if="bridge.error" class="cli-error">{{ bridge.error }}</p>

            <div class="cli-footer">
              <div class="action-row">
                <Button
                  v-if="bridge.accountState === 'signed_out'"
                  size="sm"
                  variant="primary"
                  :loading="Boolean(cliBusy[bridge.id])"
                  @click="handleCliSignIn(bridge)"
                >
                  本机登录
                </Button>
                <Button
                  v-else
                  size="sm"
                  variant="primary"
                  :loading="Boolean(cliBusy[bridge.id])"
                  :data-testid="`save-cli-${bridge.id}`"
                  @click="handleSaveCliModels(bridge, true)"
                >
                  同步并启用
                </Button>
              </div>
              <span class="mcp-default-hint"
                >已默认通过 cutroom-mcp 操控工程</span
              >
            </div>
          </template>

          <p v-else class="hint-line">
            {{ cliInstallHint(bridge.id) }}
          </p>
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
  color: rgb(var(--ok));
}

.access-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.proto-code {
  font: var(--font-code-small);
}

.card-drawer {
  display: grid;
  gap: var(--space-3);
}
.account,
.proto-code {
  overflow-wrap: anywhere;
  min-width: 0;
}
.access-grid :deep([data-access-status]) {
  min-width: 6em;
  justify-content: flex-start;
}
.access-grid :deep(button[aria-expanded]) {
  min-width: 6em;
}

.hint-line,
.cli-error {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-2));
}

.cli-error {
  color: rgb(var(--warn));
}

.quota-section {
  display: grid;
  gap: var(--space-2);
}

.quota-section.is-limited {
  padding: var(--space-2) var(--space-2-5);
  border-radius: var(--radius-row);
  background: rgb(var(--error-soft));
  box-shadow: inset 0 0 0 0.5px rgb(var(--error) / 0.35);
}

.quota-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.quota-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
}

.meter-track {
  height: 5px;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-sunken));
}

.meter-fill {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-pill);
  background: rgb(var(--editor-accent));
  transform-origin: left center;
  transition: transform 160ms var(--ease-out);
}

.meter-fill[data-tone='warn'] {
  background: rgb(var(--warn));
}

.meter-fill[data-tone='error'] {
  background: rgb(var(--error));
}

.quota-pool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
}

.quota-pool-grid.single {
  grid-template-columns: minmax(0, 1fr);
}

.quota-pool-card {
  display: grid;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-2-5);
  border-radius: var(--radius-row);
  background: var(--surface-hover);
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.quota-pool-card.is-limited {
  background: rgb(var(--error-soft));
  box-shadow: inset 0 0 0 0.5px rgb(var(--error) / 0.35);
}

.pool-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.pool-win-row {
  display: grid;
  gap: var(--space-1);
}

.pool-win-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  font-variant-numeric: tabular-nums;
}

.pool-win-reset {
  color: rgb(var(--text-3));
}

@media (max-width: 720px) {
  .quota-pool-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.quota-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.model-detail-list {
  display: flex;
  flex-direction: column;
  max-height: 220px;
  overflow-y: auto;
  border-top: 0.5px solid var(--stroke-1);
}

.model-detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) 0;
  min-width: 0;
}

.model-detail-row + .model-detail-row {
  border-top: 0.5px solid var(--stroke-1);
}

.model-detail-left {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  flex: 1;
}

.model-detail-right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
}

.model-slug {
  flex: none;
  font: var(--font-code-small);
  color: rgb(var(--text-3));
}

.ctx-select {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.ctx-label {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  white-space: nowrap;
}

.action-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.cli-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.mcp-default-hint {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}
</style>
