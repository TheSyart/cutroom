<script setup lang="ts">
/**
 * Settings › 开放平台 — the local open-platform registry. Every registered
 * adapter gets the same card (CLI state, QR authorization, capability
 * boundary); platform-specific contract copy lives in platformPresentation.
 * Douyin's account works list stays below the cards because it is content,
 * not registry chrome.
 */
import { computed, onMounted, ref } from 'vue'
import { core } from '../../../api/http'
import Button from '../../ui/Button.vue'
import { EmptyState, Notice, SettingsHero, SettingsSection } from '../ui'
import PlatformCard from './PlatformCard.vue'
import DouyinWorks from './DouyinWorks.vue'
import { errorText } from './errors'
import type { PlatformStatus } from './platformPresentation'

type CardHandle = { begin: () => void }

const statuses = ref<PlatformStatus[]>([])
const loading = ref(false)
const loadError = ref('')
const cards = new Map<string, CardHandle>()
let generation = 0

const douyin = computed(() =>
  statuses.value.find((status) => status.id === 'douyin'),
)

function setCard(id: string, element: unknown) {
  if (element) cards.set(id, element as CardHandle)
  else cards.delete(id)
}
function apply(next: PlatformStatus) {
  statuses.value = statuses.value.map((status) =>
    status.id === next.id ? next : status,
  )
}
function lostAuthorization(id: string, state: 'expired' | 'signedOut') {
  const current = statuses.value.find((status) => status.id === id)
  if (current) apply({ ...current, state })
}
function beginLogin(id: string) {
  cards.get(id)?.begin()
}
function lostDouyin(state: 'expired' | 'signedOut') {
  lostAuthorization('douyin', state)
}
async function load() {
  const current = ++generation
  loading.value = true
  loadError.value = ''
  try {
    const result = await core('platform.list')
    if (current === generation) statuses.value = result
  } catch (cause) {
    if (current === generation)
      loadError.value = errorText(cause, '无法读取开放平台状态。')
  } finally {
    if (current === generation) loading.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <SettingsSection class="platform-section">
    <SettingsHero
      title="开放平台授权"
      description="统一管理本机开放平台的 CLI 状态、账号授权与能力边界。新增平台只需注册适配器，不改变编辑器与导出流程。"
    />

    <Notice
      v-if="loadError"
      tone="error"
      title="没能读取开放平台"
      :description="loadError"
    >
      <template #actions>
        <Button size="sm" variant="secondary" @click="load">重新检测</Button>
      </template>
    </Notice>

    <p v-if="loading && !statuses.length && !loadError" class="loading">
      正在读取开放平台…
    </p>
    <EmptyState
      v-else-if="!loading && !statuses.length && !loadError"
      title="尚未注册开放平台"
      description="新增平台适配器后，会在这里显示统一的 CLI 与授权状态。"
      framed
    />
    <div v-else-if="statuses.length" class="platform-list">
      <PlatformCard
        v-for="status in statuses"
        :key="status.id"
        :ref="(element) => setCard(status.id, element)"
        :status="status"
        @refresh="load"
        @updated="apply"
      />
    </div>

    <DouyinWorks
      v-if="douyin"
      :connected="douyin.state === 'connected'"
      @recheck="load"
      @login="beginLogin('douyin')"
      @lost-authorization="lostDouyin"
    />

    <Notice tone="info" class="agent-note">
      <span>
        发布能力由 Agent 的 <code>platform_list</code> /
        <code>platform_publish</code> 工具与 <code>platform-publish</code>
        Skill 编排。当前官方 CLI
        仅提供只读查询；没有发布命令时如实返回能力边界，不接入匿名上传。
      </span>
    </Notice>
    <p class="registry-note">
      平台注册表已预留 B 站、小红书、YouTube、TikTok
      等适配器位置；新增平台复用同一套授权、状态检测与退出解绑交互。
    </p>
  </SettingsSection>
</template>

<style scoped>
@import './layout.css';
.platform-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.loading {
  margin: 0;
  padding: var(--space-4);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-3));
}
.platform-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.agent-note code {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-1));
}
.registry-note {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
  overflow-wrap: anywhere;
}
</style>
