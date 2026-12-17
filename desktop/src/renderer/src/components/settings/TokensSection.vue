<script setup lang="ts">
// Usage totals and the three detail views share the same time range.
import { computed, onMounted, ref } from 'vue'
import { openExternal } from '../../api/backend'
import { useAppContext } from '../../composables/useAppContext'
import { useModelAccess } from '../../composables/useModelAccess'
import {
  formatResetCountdown,
  formatWindowShort,
  percentTone,
} from '../../model/cliQuotaFormat'
import { formatNumber, formatTokenCompact } from '../../utils/format'
import { formatPercent } from '../../utils/tokens'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import LinkButton from '../ui/LinkButton.vue'
import {
  EmptyState,
  Metric,
  Segmented,
  Select,
  SettingsGroup,
  SettingsSection,
} from './ui'
import { refreshAction, useSettingsHeader } from './settingsHeader'
import { useSettingsRoute } from './useSettingsRoute'
import TokenHeatmap from './tokens/TokenHeatmap.vue'
import TokenRankingList from './tokens/TokenRankingList.vue'
import TokenTrendChart from './tokens/TokenTrendChart.vue'
import {
  RANGE_OPTIONS,
  SORT_OPTIONS,
  VIEW_OPTIONS,
  cacheModelRows,
  cacheRankingItems,
  cacheTrend,
  cacheUsageRows,
  generatedTime,
  heatmapView,
  modelRankingItems,
  quickStats,
  rangeTotals,
  rankModels,
  recentCacheRows,
  sortRanking,
  usageComposition,
  usageMetrics,
  type RankSort,
  type UsageView,
} from './tokens/tokenUsageModel'
import type { CliBridgeId, CliBridgeStatus, TokensRange } from '../../types'

interface AcpQuotaBar {
  key: string
  label: string
  percent: number
  meta: string
  tone: 'ok' | 'warn' | 'error' | 'neutral'
}

interface AcpQuotaCard {
  id: CliBridgeId
  title: string
  iconId: string
  installed: boolean
  signedIn: boolean
  badgeLabel: string
  badgeTone: 'ok' | 'warn' | 'error' | 'neutral'
  subtitle: string
  bars: AcpQuotaBar[]
  footerStats: string
  usageUrl: string | null
}

const ACP_ORDER: ReadonlyArray<{
  id: CliBridgeId
  title: string
  iconId: string
}> = [
  { id: 'antigravity_cli', title: 'Antigravity', iconId: 'antigravity' },
  { id: 'codex_cli', title: 'Codex CLI', iconId: 'codex' },
  { id: 'claude_code', title: 'Claude Code', iconId: 'claude_code' },
  { id: 'grok_cli', title: 'Grok CLI', iconId: 'grok_cli' },
]

const ctx = useAppContext()
const access = useModelAccess()
const settings = useSettingsRoute()
const range = ref<TokensRange>('all')
const view = ref<UsageView>('activity')
const sort = ref<RankSort>('total')

const acpQuotaCards = computed<AcpQuotaCard[]>(() => {
  const bridges = access.overview.value?.cliBridges ?? []
  return ACP_ORDER.map((meta) => {
    const bridge: CliBridgeStatus | undefined = bridges.find(
      (b) => b.id === meta.id,
    )
    const installed = Boolean(bridge?.installed)
    const signedIn = installed && bridge?.accountState === 'signed_in'
    const quota = bridge?.quota ?? null
    const bars: AcpQuotaBar[] = []
    if (quota?.pools && quota.pools.length > 0) {
      for (const pool of quota.pools) {
        if (pool.fiveHourUsedPercent !== null) {
          const pct = Math.round(pool.fiveHourUsedPercent)
          const reset = formatResetCountdown(pool.fiveHourResetsAt)
          bars.push({
            key: `${pool.id}-5h`,
            label: `${pool.shortLabel} · 5h`,
            percent: Math.min(100, Math.max(0, pct)),
            meta: `已用 ${pct}%${reset ? ` · ${reset}` : ''}`,
            tone: percentTone(pct, pool.limited),
          })
        }
        if (pool.weeklyUsedPercent !== null) {
          const pct = Math.round(pool.weeklyUsedPercent)
          const reset = formatResetCountdown(pool.weeklyResetsAt)
          bars.push({
            key: `${pool.id}-week`,
            label: `${pool.shortLabel} · 周`,
            percent: Math.min(100, Math.max(0, pct)),
            meta: `已用 ${pct}%${reset ? ` · ${reset}` : ''}`,
            tone: percentTone(pct, pool.limited),
          })
        }
      }
    } else if (quota && quota.usedPercent !== null) {
      const pct = Math.round(quota.usedPercent)
      const win = formatWindowShort(quota)
      const reset = formatResetCountdown(quota.resetsAt)
      bars.push({
        key: `${meta.id}-main`,
        label: win === '5h' ? '5 小时窗口' : '周配额窗口',
        percent: Math.min(100, Math.max(0, pct)),
        meta: `已用 ${pct}%${reset ? ` · ${reset}` : ''}`,
        tone: percentTone(pct, quota.limited),
      })
    }

    const statParts: string[] = []
    if (quota) {
      statParts.push(`今日 ${quota.localStats.turnsToday} 轮`)
      if (quota.localStats.imagesToday > 0) {
        statParts.push(`生图 ${quota.localStats.imagesToday} 次`)
      }
      if (
        typeof quota.localStats.sessionTokens === 'number' &&
        quota.localStats.sessionTokens > 0
      ) {
        statParts.push(
          `会话 ${formatTokenCompact(quota.localStats.sessionTokens)}`,
        )
      }
    } else {
      statParts.push('今日 0 轮')
    }

    const subtitle = !installed
      ? '未检测到本机 CLI，安装并登录后自动展示额度'
      : !signedIn
        ? '已安装但未登录，前往 ACP 完成终端登录'
        : quota?.creditsBalance
          ? `AI Credits 余额：${quota.creditsBalance}`
          : bridge?.accountLabel ||
            (quota?.planLabel
              ? `${quota.planLabel} · 直连官方本地 CLI`
              : '已登录 · 直连官方本地 CLI')

    return {
      ...meta,
      installed,
      signedIn,
      badgeLabel: !installed
        ? '未安装'
        : !signedIn
          ? '未登录'
          : quota?.limited
            ? '已限流'
            : quota?.planLabel || '已登录',
      badgeTone: !installed
        ? 'neutral'
        : !signedIn
          ? 'warn'
          : quota?.limited
            ? 'error'
            : 'ok',
      subtitle,
      bars,
      footerStats: statParts.join(' · '),
      usageUrl: quota?.usageUrl ?? null,
    }
  })
})

const tokens = computed(() => ctx.tokens.value)
const totals = computed(() => rangeTotals(tokens.value, range.value))
const lifetime = computed(() => rangeTotals(tokens.value, 'all'))
const metrics = computed(() => usageMetrics(totals.value))
const empty = computed(
  () => Boolean(tokens.value) && lifetime.value.total === 0,
)
const updated = computed(() => generatedTime(tokens.value))
const rangeLabel = computed(
  () => RANGE_OPTIONS.find((option) => option.value === range.value)?.label,
)

const heatmap = computed(() => heatmapView(tokens.value))
const facts = computed(() => quickStats(tokens.value, totals.value))
const ranking = computed(() =>
  modelRankingItems(
    sortRanking(rankModels(tokens.value, range.value), sort.value),
  ),
)
const composition = computed(() => usageComposition(totals.value))
const cacheLines = computed(() => cacheTrend(tokens.value, range.value))
const cacheModels = computed(() =>
  cacheRankingItems(cacheModelRows(tokens.value, range.value)),
)
const cacheUsage = computed(() =>
  cacheRankingItems(cacheUsageRows(tokens.value)),
)
const recent = computed(() => recentCacheRows(tokens.value))

async function refreshAll() {
  await Promise.allSettled([
    access.load({ forceRefresh: true }),
    ctx.loadTokens(false),
  ])
}

useSettingsHeader({
  actions: () => [
    refreshAction(() => ctx.runSafely(refreshAll), {
      title: '刷新 ACP 额度与用量统计',
      busy: ctx.tokensLoading.value || access.busy.value,
    }),
  ],
})

onMounted(() => {
  void access.load()
  if (!ctx.tokens.value) void ctx.runSafely(() => ctx.loadTokens(true))
})

function partWidth(value: number, total: number) {
  if (!total) return '0%'
  return `${Math.max(2, (value / total) * 100)}%`
}
</script>

<template>
  <SettingsSection>
    <SettingsGroup
      title="ACP 模型实时额度"
      description="直连本机官方 CLI 读取套餐配额与今日轮次，不保存任何模型 API Key。"
      data-testid="acp-quota-panel"
    >
      <div class="acp-quota-grid">
        <article
          v-for="card in acpQuotaCards"
          :key="card.id"
          class="acp-quota-card"
          :class="{ 'is-muted': !card.signedIn }"
          :data-acp-quota="card.id"
        >
          <div class="acp-quota-head">
            <div class="acp-quota-title">
              <Avatar
                kind="logo"
                :icon-id="card.iconId"
                :label="card.title"
                :size="20"
              />
              <strong>{{ card.title }}</strong>
              <Badge :tone="card.badgeTone" variant="dot-label">
                {{ card.badgeLabel }}
              </Badge>
            </div>
            <Button
              v-if="!card.signedIn"
              size="sm"
              variant="ghost"
              @click="settings.selectSection('acp')"
            >
              去配置
            </Button>
          </div>

          <p class="acp-quota-sub">{{ card.subtitle }}</p>

          <div v-if="card.bars.length > 0" class="acp-quota-bars">
            <div v-for="bar in card.bars" :key="bar.key" class="acp-quota-bar">
              <div class="acp-quota-bar-meta">
                <span>{{ bar.label }}</span>
                <span>{{ bar.meta }}</span>
              </div>
              <div class="acp-quota-track">
                <div
                  class="acp-quota-fill"
                  :data-tone="bar.tone"
                  :style="{ width: `${bar.percent}%` }"
                />
              </div>
            </div>
          </div>

          <div class="acp-quota-foot">
            <span>{{ card.footerStats }}</span>
            <LinkButton
              v-if="card.usageUrl && card.signedIn"
              @click="openExternal(card.usageUrl)"
            >
              官方用量 ↗
            </LinkButton>
            <LinkButton v-else @click="settings.selectSection('acp')">
              管理 ACP →
            </LinkButton>
          </div>
        </article>
      </div>
    </SettingsGroup>

    <EmptyState
      v-if="!tokens"
      :title="
        ctx.tokensLoading.value ? '加载 Token 统计中…' : '暂无 Token 统计'
      "
    />
    <EmptyState
      v-else-if="empty"
      title="还没有本地 Token 明细记录"
      description="上方已实时展示 ACP 套餐额度；当 ACP 适配器返回详细 Token 用量时，此处会自动生成活跃度与模型排名。"
      framed
    />
    <div v-else class="dashboard">
      <div class="toolbar">
        <span class="updated">
          {{ updated ? `更新于 ${updated}` : '' }}
        </span>
        <Segmented
          v-model="range"
          :options="RANGE_OPTIONS"
          aria-label="统计范围"
        />
      </div>

      <div class="metrics" data-testid="token-metrics">
        <Metric
          v-for="metric in metrics"
          :key="metric.key"
          :label="metric.label"
          :value="metric.value"
          :hint="metric.hint"
          :title="metric.title"
          :data-metric="metric.key"
        />
      </div>

      <Segmented
        v-model="view"
        class="views"
        :options="VIEW_OPTIONS"
        size="md"
        block
        aria-label="用量视图"
      />

      <section v-if="view === 'activity'" class="panel" data-view="activity">
        <div class="heading">
          <h3>Token 活跃度</h3>
          <span class="caption">近 53 周 · 每格一天</span>
        </div>
        <TokenHeatmap :view="heatmap" label="近一年每日 Token 活跃热力图" />
        <dl class="facts">
          <div
            v-for="item in facts"
            :key="item.label"
            class="fact"
            :title="item.title"
          >
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </section>

      <section v-else-if="view === 'models'" class="panel" data-view="models">
        <div class="heading">
          <h3>模型排名</h3>
          <Select
            v-model="sort"
            :options="SORT_OPTIONS"
            size="sm"
            aria-label="排序方式"
          />
        </div>
        <TokenRankingList
          :items="ranking"
          :label="`${rangeLabel}模型用量排名`"
        />
      </section>

      <section v-else class="panel" data-view="cache">
        <div class="heading">
          <h3>输入缓存效率</h3>
          <strong class="rate">{{
            formatPercent(composition.cacheHit, composition.inputTotal)
          }}</strong>
        </div>
        <div
          class="meter"
          role="img"
          :aria-label="
            composition.parts
              .map((part) => `${part.label} ${formatTokenCompact(part.value)}`)
              .join('，')
          "
        >
          <span
            v-for="part in composition.parts"
            :key="part.key"
            :style="{
              width: partWidth(part.value, composition.total),
              background: part.color,
            }"
            :title="`${part.label}: ${formatNumber(part.value)} tokens`"
          />
        </div>
        <div class="meter-legend">
          <span
            v-for="part in composition.parts"
            :key="part.key"
            class="legend-item"
          >
            <i :style="{ background: part.color }" />
            {{ part.label }}
            <strong :title="`${formatNumber(part.value)} tokens`">{{
              formatTokenCompact(part.value)
            }}</strong>
          </span>
        </div>

        <div class="heading sub">
          <h3>缓存趋势</h3>
          <span class="caption">每日 KV Cache 读取 / 写入</span>
        </div>
        <TokenTrendChart
          :data="cacheLines"
          :label="`${rangeLabel}每日缓存趋势`"
        />

        <div class="heading sub">
          <h3>按模型</h3>
          <span class="caption">{{ cacheModels.length }} 个模型</span>
        </div>
        <TokenRankingList
          :items="cacheModels"
          label="模型缓存排名"
          empty-text="暂无模型产生缓存记录。"
        />

        <div class="heading sub">
          <h3>按用途</h3>
          <span class="caption">全部时间 · {{ cacheUsage.length }} 类</span>
        </div>
        <TokenRankingList
          :items="cacheUsage"
          label="用途缓存排名"
          empty-text="暂无用途维度缓存记录。"
        />

        <div class="heading sub">
          <h3>最近缓存调用</h3>
          <span class="caption">tokens.jsonl 中最新的命中 / 写入记录</span>
        </div>
        <p v-if="!recent.length" class="muted">还没有最近缓存调用。</p>
        <ul v-else class="recent" aria-label="最近缓存调用">
          <li v-for="row in recent" :key="row.key" class="recent-row">
            <span class="recent-time">{{ row.time }}</span>
            <span class="recent-main">
              <strong :title="row.model">{{ row.model }}</strong>
              <small>{{ row.usage }} · {{ row.detail }}</small>
            </span>
            <strong class="recent-total" :title="row.totalTitle">{{
              row.total
            }}</strong>
          </li>
        </ul>
      </section>
    </div>
  </SettingsSection>
</template>

<style scoped>
.acp-quota-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
  padding: var(--space-3);
}

.acp-quota-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  min-width: 0;
}

.acp-quota-card.is-muted {
  opacity: 0.78;
}

.acp-quota-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.acp-quota-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.acp-quota-title strong {
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
}

.acp-quota-sub {
  margin: 0;
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
}

.acp-quota-bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.acp-quota-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.acp-quota-bar-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-2));
  font-variant-numeric: tabular-nums;
}

.acp-quota-track {
  height: var(--space-1-5);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-raised));
  overflow: hidden;
}

.acp-quota-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: rgb(var(--ok));
}

.acp-quota-fill[data-tone='warn'] {
  background: rgb(var(--warn));
}

.acp-quota-fill[data-tone='error'] {
  background: rgb(var(--error));
}

.acp-quota-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-1-5);
  box-shadow: inset 0 0.5px 0 0 var(--stroke-1);
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
}

@container (max-width: 520px) {
  .acp-quota-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.dashboard {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-top: var(--space-1);
}

.updated {
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-2);
}

.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
  min-width: 0;
  min-height: 290px;
}

.heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
  min-width: 0;
}

.heading.sub {
  margin-top: var(--space-3);
}

.heading h3 {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.caption,
.muted {
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
}

.muted {
  margin: 0;
  padding: var(--space-3) 0;
  text-align: center;
}

.facts {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-2);
  margin: var(--space-1) 0 0;
}

.fact {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  min-width: 0;
  padding: var(--space-2) var(--space-2-5);
  border: 1px solid var(--stroke-1);
  border-radius: var(--radius-row);
}

.fact dt {
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
}

.fact dd {
  margin: 0;
  overflow: hidden;
  font-size: var(--fs-xxs);
  line-height: var(--lh-xs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rate {
  font-size: var(--fs-md);
  line-height: var(--lh-md);
  font-weight: var(--weight-semibold);
  color: rgb(var(--state-ok-label));
  font-variant-numeric: tabular-nums;
}

.meter {
  display: flex;
  gap: 2px;
  height: var(--space-2-5);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--surface-hover);
}

.meter span {
  display: block;
  min-width: 0;
  height: 100%;
}

.meter-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5) var(--space-4);
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--text-2));
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
}

.legend-item i {
  width: var(--space-2);
  height: var(--space-2);
  border-radius: 2px;
}

.legend-item strong {
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  font-variant-numeric: tabular-nums;
}

.recent {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.recent-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-2);
  border-bottom: 1px solid var(--stroke-1);
}

.recent-row:last-child {
  border-bottom: none;
}

.recent-time {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
}

.recent-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.recent-main strong {
  overflow: hidden;
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  font-weight: var(--weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-main small {
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  color: rgb(var(--text-3));
  overflow-wrap: anywhere;
}

.recent-total {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}

@container (max-width: 520px) {
  .facts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@container (max-width: 439px) {
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .recent-row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .recent-time {
    grid-column: 1 / -1;
  }
}
</style>
