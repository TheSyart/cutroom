<script setup lang="ts">
/**
 * One row of the open-platform registry. The card is generic: CLI install,
 * QR authorization and capability copy come from platformPresentation, so a
 * new platform adapter only changes its status shape, not this layout.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Music2, Plug } from 'lucide-vue-next'
import { core } from '../../../api/http'
import Button from '../../ui/Button.vue'
import Badge from '../../ui/Badge.vue'
import Notice from '../../ui/Notice.vue'
import SettingsCard from '../ui/SettingsCard.vue'
import { errorText } from './errors'
import { usePlatformConnection } from './usePlatformConnection'
import {
  authSummary,
  capabilitySummary,
  cliSummary,
  installPercent,
  installRunning,
  platformBadge,
  platformDetails,
  type PlatformInstall,
  type PlatformStatus,
} from './platformPresentation'

const props = defineProps<{ status: PlatformStatus }>()
const emit = defineEmits<{
  refresh: []
  updated: [status: PlatformStatus]
}>()

const presentation = computed(
  () =>
    platformDetails(props.status.id) ?? {
      name: props.status.name,
      description: '在本机管理授权与能力边界',
    },
)
const icon = computed(() => (props.status.id === 'douyin' ? Music2 : Plug))
const confirming = ref(false)
const install = ref<PlatformInstall>()
const installing = ref(false)
const actionError = ref('')
let installTimer: ReturnType<typeof setInterval> | undefined

const {
  stage,
  scan,
  busy,
  checking,
  error: loginError,
  begin,
  poll,
  cancel,
} = usePlatformConnection(
  () => props.status.id,
  () => {
    confirming.value = false
    emit('refresh')
  },
)

const state = computed(
  () =>
    scan.value?.state ??
    (props.status.state === 'connected' ? undefined : stage.value) ??
    props.status.state,
)
const installFailed = computed(
  () => !installing.value && install.value?.status === 'failed',
)
const installActive = computed(
  () => installing.value || installRunning(install.value),
)
const percent = computed(() => installPercent(install.value))
const badge = computed(() =>
  platformBadge(props.status, {
    state: state.value,
    installing: installActive.value,
    installFailed: installFailed.value,
  }),
)
const cli = computed(() =>
  cliSummary(props.status, install.value, installActive.value),
)
const auth = computed(() => authSummary(props.status, state.value))
const capability = computed(() =>
  capabilitySummary(props.status, state.value === 'connected'),
)
const showCli = computed(() => props.status.installable !== false)
const error = computed(() => actionError.value || loginError.value)
const showQr = computed(() => Boolean(scan.value))
const showAccount = computed(() => !scan.value && !confirming.value)

watch(state, () => {
  confirming.value = false
})

function stopTimer() {
  clearInterval(installTimer)
  installTimer = undefined
}
async function pollInstall() {
  try {
    const next = await core('platform.installStatus', {
      platform: props.status.id,
    })
    if (installing.value) {
      install.value = next
      return
    }
    install.value = next
    if (next.status === 'done') {
      install.value = undefined
      stopTimer()
      emit('refresh')
    } else if (next.status === 'failed') {
      stopTimer()
      emit('refresh')
    } else if (next.status === 'idle') {
      install.value = undefined
      stopTimer()
    }
  } catch {
    // A platform without an installer has no status to poll.
  }
}
function startTimer() {
  stopTimer()
  installTimer = setInterval(() => void pollInstall(), 500)
}
async function syncInstall() {
  if (!showCli.value) return
  try {
    const current = await core('platform.installStatus', {
      platform: props.status.id,
    })
    if (current.status === 'failed') install.value = current
    else if (installRunning(current)) {
      install.value = current
      startTimer()
    }
  } catch {
    // The adapter may not support installs; the CLI row is hidden then.
  }
}
async function runInstall() {
  if (installing.value) return
  installing.value = true
  confirming.value = false
  actionError.value = ''
  loginError.value = ''
  install.value = {
    status: 'resolving',
    percent: 1,
    message: '正在校验官方最新版本…',
  }
  startTimer()
  try {
    const result = await core('platform.installOrUpdate', {
      platform: props.status.id,
    })
    install.value = result.install
    if (result.status) emit('updated', result.status)
    else emit('refresh')
    if (result.install.status !== 'failed') install.value = undefined
  } catch (cause) {
    install.value = {
      status: 'failed',
      percent: 0,
      message: errorText(cause),
      error: 'platform_install_failed',
    }
    emit('refresh')
  } finally {
    installing.value = false
    stopTimer()
  }
}
async function logout() {
  if (busy.value) return
  busy.value = true
  actionError.value = ''
  try {
    const next = await core('platform.logout', {
      platform: props.status.id,
      confirmed: true,
    })
    emit('updated', next)
    confirming.value = false
  } catch (cause) {
    actionError.value = errorText(cause)
  } finally {
    busy.value = false
  }
}
function recheck() {
  actionError.value = ''
  loginError.value = ''
  install.value = undefined
  emit('refresh')
}

onMounted(() => {
  void syncInstall()
})
onBeforeUnmount(stopTimer)

defineExpose({ begin })
</script>

<template>
  <SettingsCard compact expandable :title="presentation.name">
    <template #leading>
      <component :is="icon" :size="16" aria-hidden="true" />
    </template>
    <template #meta>
      <Badge :tone="badge.tone" variant="dot-label">{{ badge.label }}</Badge>
    </template>

    <div class="platform-body">
      <p>{{ presentation.description }}</p>
      <div v-if="showCli" class="platform-row">
        <span class="row-label">官方 CLI</span>
        <div class="row-main">
          <strong>{{ cli.title }}</strong>
          <small>{{ cli.detail }}</small>
          <small v-if="cli.latest && !status.installed" class="mono">
            最新 v{{ cli.latest }}
          </small>
          <code v-if="cli.path" class="path">{{ cli.path }}</code>
        </div>
        <div class="row-actions">
          <Button
            v-if="cli.action"
            size="sm"
            variant="primary"
            :loading="installing"
            :disabled="installing"
            @click="runInstall"
            >{{ cli.actionLabel }}</Button
          >
          <Button
            v-if="cli.check"
            size="sm"
            variant="secondary"
            :disabled="installing"
            @click="recheck"
            >重新检测</Button
          >
        </div>
      </div>

      <div
        v-if="installActive"
        class="install-progress"
        role="status"
        aria-live="polite"
      >
        <div class="progress-head">
          <span>{{ install?.message || '正在准备安装…' }}</span>
          <span class="mono">{{ percent }}%</span>
        </div>
        <div
          class="progress-track"
          role="progressbar"
          aria-label="官方 CLI 安装进度"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="percent"
        >
          <span
            class="progress-fill"
            :style="{ transform: `scaleX(${percent / 100})` }"
          />
        </div>
      </div>

      <Notice
        v-if="installFailed"
        tone="error"
        :title="status.currentVersion ? '更新未完成' : '安装未完成'"
        :description="install?.message"
      />

      <div v-if="showAccount" class="platform-row">
        <span class="row-label">账号授权</span>
        <div class="row-main">
          <strong>{{ auth.title }}</strong>
          <small>{{ auth.description }}</small>
        </div>
        <div class="row-actions">
          <Button
            v-if="auth.action === 'login'"
            size="sm"
            variant="primary"
            :loading="busy"
            :disabled="busy"
            @click="begin"
            >{{ auth.actionLabel }}</Button
          >
          <Button
            v-else-if="auth.action === 'logout'"
            size="sm"
            variant="secondary"
            :disabled="busy"
            @click="confirming = true"
            >{{ auth.actionLabel }}</Button
          >
        </div>
      </div>

      <div v-if="showQr && scan" class="qr-panel">
        <img
          class="qr"
          :src="scan.qrImage"
          :alt="`${presentation.name}官方 CLI 本机登录二维码`"
        />
        <div class="qr-copy">
          <strong>请用{{ presentation.name }}「扫一扫」</strong>
          <p>
            在手机上确认授权后，回到此处核对连接结果。二维码只在本机显示，不会写入工程。
          </p>
          <div class="row-actions">
            <Button
              size="sm"
              variant="primary"
              :loading="checking"
              :disabled="checking"
              @click="poll()"
              >我已确认</Button
            >
            <Button size="sm" variant="secondary" @click="cancel"
              >取消连接</Button
            >
          </div>
        </div>
      </div>

      <Notice
        v-if="confirming && !scan"
        tone="warn"
        :title="`退出本机${presentation.name}账号？`"
        description="退出后，新的查询或发布编排需要重新扫码授权。已导出的成片不受影响。"
      >
        <template #actions>
          <Button
            size="sm"
            variant="danger"
            :loading="busy"
            :disabled="busy"
            @click="logout"
            >确认退出</Button
          >
          <Button
            size="sm"
            variant="secondary"
            :disabled="busy"
            @click="confirming = false"
            >保留连接</Button
          >
        </template>
      </Notice>

      <div v-if="error" class="inline-error">
        <p role="alert">{{ error }}</p>
        <Button
          v-if="!scan"
          size="sm"
          variant="secondary"
          :disabled="busy || installing"
          @click="recheck"
          >重新检测</Button
        >
      </div>

      <div class="platform-row">
        <span class="row-label">能力边界</span>
        <div class="row-main">
          <strong>{{ capability.title }}</strong>
          <small>{{ capability.description }}</small>
        </div>
      </div>
    </div>
  </SettingsCard>
</template>

<style scoped>
.platform-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.platform-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-3) 0;
  border-top: 0.5px solid var(--hairline);
}
.platform-body > .platform-row:first-child {
  border-top: none;
  padding-top: 0;
}
.row-label {
  flex: none;
  width: 68px;
  padding-top: var(--space-0-5);
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
}
.row-main {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}
.row-main strong,
.qr-copy strong {
  font-size: var(--fs-s);
  line-height: var(--lh-s);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
  overflow-wrap: anywhere;
}
.row-main small {
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
  overflow-wrap: anywhere;
}
.mono,
.path {
  font-family: var(--font-mono);
}
.path {
  padding: 0;
  background: none;
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--text-3));
  overflow-wrap: anywhere;
}
.row-actions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.install-progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) 0;
  border-top: 0.5px solid var(--hairline);
}
.progress-head {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-2));
  overflow-wrap: anywhere;
}
.progress-track {
  height: 4px;
  overflow: hidden;
  border-radius: var(--r-full);
  background: rgb(var(--surface-active));
}
.progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: rgb(var(--accent));
  transform-origin: left center;
  transition: transform var(--motion-fast) var(--ease-standard);
}
.qr-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3);
  border-radius: var(--radius-card);
  background: rgb(var(--surface-raised));
}
.qr {
  flex: none;
  width: 128px;
  height: 128px;
  object-fit: contain;
  image-rendering: pixelated;
  border-radius: var(--r-sm);
}
.qr-copy {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  gap: var(--space-1-5);
  min-width: 0;
}
.qr-copy p {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
  overflow-wrap: anywhere;
}
.inline-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) 0;
  border-top: 0.5px solid var(--hairline);
}
.inline-error p {
  flex: 1 1 220px;
  margin: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: var(--state-error-label);
  overflow-wrap: anywhere;
}
.platform-body > .platform-row:last-child {
  border-bottom: none;
}
</style>
