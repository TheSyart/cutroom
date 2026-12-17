<script setup lang="ts">
import { computed } from 'vue'
import {
  AlertCircle,
  Check,
  Compass,
  FolderOpen,
  Sparkles,
  Upload,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import { useTheme } from '../../composables/useTheme'
import type { SettingsRouteTarget } from '../settings/useSettingsRoute'
import heroDark from '../../assets/workspace-init-hero-dark.webp'
import heroLight from '../../assets/workspace-init-hero-light.webp'
import type { WorkspaceReadinessState } from './useWorkspaceReadiness'

const props = defineProps<{
  readiness: WorkspaceReadinessState
  blankWorkspace?: boolean
  loading?: boolean
}>()

const emit = defineEmits<{
  importMedia: []
  openFolder: []
  openSettings: [section: SettingsRouteTarget]
  authorizeExternalAgents: []
  changeWorkspaceDir: []
  replayTour: []
}>()

const { theme } = useTheme()
const heroSrc = computed(() => (theme.value === 'light' ? heroLight : heroDark))

const summaryLabel = computed(() =>
  props.readiness.readyCount === props.readiness.totalCount
    ? `${props.readiness.readyCount} / ${props.readiness.totalCount} 项全部就绪 · 可直接开剪`
    : `${props.readiness.readyCount} / ${props.readiness.totalCount} 项已就绪`,
)

const extensions: ReadonlyArray<{
  label: string
  section: SettingsRouteTarget
}> = [
  { label: '媒体引擎', section: 'media_engine' },
  { label: '用量与额度', section: 'tokens' },
  { label: '工作区与缓存', section: 'workspace' },
  { label: '外部 Agent 插件', section: 'external_agents' },
]
</script>

<template>
  <section
    class="readiness-shell"
    aria-label="工作台初始化与开始剪辑"
    data-testid="workspace-readiness-card"
  >
    <article class="readiness-card" data-glass-host="">
      <LiquidGlassLayer preset="card" />
      <header class="readiness-hero">
        <img
          class="readiness-hero-img"
          :src="heroSrc"
          width="1600"
          height="600"
          alt=""
        />
        <div class="readiness-hero-copy">
          <span class="readiness-kicker">
            <Sparkles :size="12" aria-hidden="true" />
            AI 原生剪辑工作台
          </span>
          <h1>从这里直接开始剪辑</h1>
          <p>
            {{
              blankWorkspace
                ? '确认好模型与语音引擎后，导入视频素材或直接发指令即可自动建项；Agent 会先读片定方向，再带你按幕推进。'
                : '导入本地素材后，Agent 会先阅读视频内容并与你确认剪辑方向、生成全局大纲与思路，再按幕推进。'
            }}
          </p>
        </div>
      </header>

      <div class="readiness-body">
        <div class="checklist-head">
          <strong>工作台初始化检查</strong>
          <span class="checklist-summary" data-testid="readiness-summary">{{
            summaryLabel
          }}</span>
        </div>

        <div class="check-list">
          <div
            class="check-row"
            :class="{ 'is-needed': !readiness.modelReady }"
            data-testid="readiness-model-row"
          >
            <div class="check-left">
              <span
                class="check-icon"
                :data-state="readiness.modelReady ? 'ok' : 'warn'"
                aria-hidden="true"
              >
                <Check v-if="readiness.modelReady" :size="12" />
                <AlertCircle v-else :size="12" />
              </span>
              <div class="check-copy">
                <div class="check-title">
                  <span>应用内 ACP 智能体</span>
                  <span
                    class="status-pill"
                    :data-state="readiness.modelReady ? 'ok' : 'warn'"
                  >
                    {{ readiness.modelReady ? '已就绪' : '可选 · 待接入' }}
                  </span>
                </div>
                <p class="check-sub">{{ readiness.modelSummary }}</p>
              </div>
            </div>
            <Button
              size="sm"
              :variant="readiness.modelReady ? 'ghost' : 'primary'"
              data-testid="readiness-configure-model"
              @click="emit('openSettings', 'acp')"
            >
              {{ readiness.modelReady ? '调整 ACP' : '去配置 ACP' }}
            </Button>
          </div>

          <div class="check-row" data-testid="readiness-speech-row">
            <div class="check-left">
              <span
                class="check-icon"
                :data-state="readiness.speechReady ? 'ok' : 'idle'"
                aria-hidden="true"
              >
                <Check v-if="readiness.speechReady" :size="12" />
                <Sparkles v-else :size="12" />
              </span>
              <div class="check-copy">
                <div class="check-title">
                  <span>语音转写与配音</span>
                  <span
                    class="status-pill"
                    :data-state="readiness.speechReady ? 'ok' : 'idle'"
                  >
                    {{ readiness.speechReady ? '已就绪' : '推荐配置' }}
                  </span>
                </div>
                <p class="check-sub">{{ readiness.speechSummary }}</p>
              </div>
            </div>
            <Button
              size="sm"
              :variant="readiness.speechReady ? 'ghost' : 'secondary'"
              data-testid="readiness-configure-speech"
              @click="emit('openSettings', 'media_engine')"
            >
              {{ readiness.speechReady ? '调整引擎' : '配置语音引擎' }}
            </Button>
          </div>

          <div class="check-row" data-testid="readiness-dir-row">
            <div class="check-left">
              <span class="check-icon" data-state="ok" aria-hidden="true">
                <Check :size="12" />
              </span>
              <div class="check-copy">
                <div class="check-title">
                  <span>默认工程保存目录</span>
                  <span class="status-pill" data-state="ok">已就绪</span>
                </div>
                <p
                  class="check-sub mono-path"
                  :title="readiness.workspaceDir"
                  data-testid="readiness-workspace-dir"
                >
                  {{ readiness.workspaceDir }}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              :disabled="readiness.workspaceBusy"
              data-testid="readiness-change-dir"
              @click="emit('changeWorkspaceDir')"
            >
              更改目录
            </Button>
          </div>

          <div class="check-row" data-testid="readiness-external-agents-row">
            <div class="check-left">
              <span
                class="check-icon"
                :data-state="
                  readiness.connectedExternalAgentsCount > 0 ? 'ok' : 'idle'
                "
                aria-hidden="true"
              >
                <Check
                  v-if="readiness.connectedExternalAgentsCount > 0"
                  :size="12"
                />
                <Sparkles v-else :size="12" />
              </span>
              <div class="check-copy">
                <div class="check-title">
                  <span>外部 Agent 插件互联</span>
                  <span
                    class="status-pill"
                    :data-state="
                      readiness.connectedExternalAgentsCount > 0 ? 'ok' : 'idle'
                    "
                  >
                    {{
                      readiness.connectedExternalAgentsCount > 0
                        ? `已就绪 · 已连接 ${readiness.connectedExternalAgentsCount} 款`
                        : readiness.detectedExternalAgentsCount > 0
                          ? `推荐授权 · 检测到 ${readiness.detectedExternalAgentsCount} 款`
                          : '可选扩展'
                    }}
                  </span>
                </div>
                <p class="check-sub">{{ readiness.externalPluginsSummary }}</p>
              </div>
            </div>
            <Button
              size="sm"
              :variant="
                readiness.connectedExternalAgentsCount === 0 &&
                readiness.detectedExternalAgentsCount > 0
                  ? 'secondary'
                  : 'ghost'
              "
              data-testid="readiness-configure-external-agents"
              @click="
                readiness.connectedExternalAgentsCount === 0 &&
                readiness.detectedExternalAgentsCount > 0
                  ? emit('authorizeExternalAgents')
                  : emit('openSettings', 'external_agents')
              "
            >
              {{
                readiness.connectedExternalAgentsCount === 0 &&
                readiness.detectedExternalAgentsCount > 0
                  ? '一键授权安装'
                  : '管理插件'
              }}
            </Button>
          </div>
        </div>

        <div class="readiness-actions">
          <div class="primary-actions">
            <Button
              size="sm"
              variant="primary"
              aria-label="导入素材"
              :disabled="loading"
              data-testid="readiness-import-media"
              @click="emit('importMedia')"
            >
              <Upload :size="14" aria-hidden="true" />
              导入本地素材开始剪辑
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="loading"
              data-testid="readiness-open-folder"
              @click="emit('openFolder')"
            >
              <FolderOpen :size="14" aria-hidden="true" />
              打开已有文件夹
            </Button>
          </div>
          <Button
            size="sm"
            variant="ghost"
            data-testid="readiness-replay-tour"
            @click="emit('replayTour')"
          >
            <Compass :size="14" aria-hidden="true" />
            重看工作台指引
          </Button>
        </div>

        <footer class="readiness-extensions">
          <span>可选创作扩展</span>
          <div class="extension-links">
            <Button
              v-for="ext in extensions"
              :key="ext.label"
              size="sm"
              variant="ghost"
              class="ext-chip"
              @click="emit('openSettings', ext.section)"
            >
              {{ ext.label }}
            </Button>
          </div>
        </footer>
      </div>
    </article>
  </section>
</template>

<style scoped>
.readiness-shell {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  padding: calc(var(--editor-topbar-h) + var(--space-6)) var(--space-5)
    calc(var(--space-8) * 3);
  overflow: auto;
}

.readiness-card {
  position: relative;
  width: min(680px, 100%);
  border-radius: var(--r-xl);
  background: rgb(var(--editor-panel));
  box-shadow: var(--elev-2);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.readiness-hero {
  position: relative;
  min-height: 176px;
  padding: var(--space-5) var(--space-6);
  display: flex;
  align-items: flex-end;
  border-bottom: 0.5px solid var(--stroke-1);
  overflow: hidden;
}

.readiness-hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: right center;
  pointer-events: none;
}

.readiness-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--readiness-hero-scrim);
  pointer-events: none;
}

.readiness-hero-copy {
  position: relative;
  z-index: var(--z-raised);
  max-width: 390px;
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.readiness-kicker {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.9);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
}

.readiness-hero-copy h1 {
  margin: 0;
  color: rgb(var(--text-1));
  font-size: var(--fs-hero);
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-tight);
}

.readiness-hero-copy p {
  margin: 0;
  color: rgb(var(--text-2));
  font-size: var(--fs-xs);
  line-height: var(--leading-body);
}

.readiness-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
}

.checklist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--fs-xxs);
}

.checklist-head strong {
  color: rgb(var(--text-1));
  font-weight: var(--weight-semibold);
}

.checklist-summary {
  color: rgb(var(--text-3));
}

.check-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.check-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2-5) var(--space-3-5);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.check-row.is-needed {
  box-shadow: inset 0 0 0 0.5px var(--stroke-3);
}

.check-left {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.check-icon {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: var(--r-full);
  display: grid;
  place-items: center;
}

.check-icon[data-state='ok'] {
  background: rgb(var(--ok-soft));
  color: rgb(var(--ok));
}

.check-icon[data-state='warn'] {
  background: rgb(var(--warn-soft));
  color: rgb(var(--warn));
}

.check-icon[data-state='idle'] {
  background: rgb(var(--surface-selected));
  color: rgb(var(--text-2));
}

.check-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
}

.check-title {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}

.status-pill {
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.status-pill[data-state='ok'] {
  background: rgb(var(--ok-soft));
  color: rgb(var(--ok));
}

.status-pill[data-state='warn'] {
  background: rgb(var(--warn-soft));
  color: rgb(var(--warn));
}

.status-pill[data-state='idle'] {
  background: rgb(var(--surface-selected));
  color: rgb(var(--text-2));
}

.check-sub {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mono-path {
  font-family: var(--font-mono);
}

.readiness-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.primary-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.readiness-extensions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
  padding-top: var(--space-3);
  border-top: 0.5px solid var(--stroke-1);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}

.extension-links {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  flex-wrap: wrap;
}

.ext-chip {
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
}
</style>
