<script lang="ts">
export const ONBOARDING_TOUR_STORAGE_KEY = 'cutroom:onboarding-tour-v1'
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'

interface TourStep {
  id: string
  selector: string
  title: string
  description: string
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'projects',
    selector: '[data-testid="project-switcher-trigger"]',
    title: '顶栏一键切换与管理全部项目',
    description:
      '打开 Cutroom 会直接进入最近编辑的项目；随时点这里切换最近工程、新建项目，或打开全部项目视图搜索、排序与管理。',
  },
  {
    id: 'island',
    selector: '[data-testid="activity-island"], .topbar-center',
    title: '顶部灵动岛 + 画布实时演播',
    description:
      'Agent 读片、定思路、分幕、剪辑和后台软动作都会在顶部灵动岛与画布节点中实时可视化呈现，让你随时掌握每一步进展。',
  },
  {
    id: 'composer',
    selector: '[data-testid="editor-agent-only-dock"], #editor-chat-panel',
    title: '自然语言下达剪辑指令',
    description:
      '在这里用自然语言指导剪辑方向、切换模型与思考强度，也可以通过 @ 引用画布片段或 / 调用内置剪辑技能。',
  },
  {
    id: 'settings',
    selector: '[data-testid="topbar-tools-group"]',
    title: '动效库、资源库、设置与主题',
    description:
      '顶栏右侧集成 372 种动效风格库与全局资源库，并独立提供设置（接入本地 Codex / Claude Code / Antigravity 或 API Key）与明暗主题切换。',
  },
]

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  complete: []
}>()

const stepIndex = ref(0)
const spotlightRect = ref<{
  left: number
  top: number
  width: number
  height: number
} | null>(null)
const cardPos = ref<{ left: number; top: number }>({ left: 24, top: 88 })

const currentStep = computed(
  () => TOUR_STEPS[stepIndex.value] ?? TOUR_STEPS[0]!,
)
const isFirst = computed(() => stepIndex.value === 0)
const isLast = computed(() => stepIndex.value === TOUR_STEPS.length - 1)

function measureCurrentStep(): void {
  if (!props.open || typeof window === 'undefined') return
  const step = currentStep.value
  const target = document.querySelector<HTMLElement>(step.selector)
  const vw = window.innerWidth || 1440
  const vh = window.innerHeight || 900
  const cardWidth = 340
  const cardHeight = 196
  if (target) {
    const rect = target.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      const pad = 6
      spotlightRect.value = {
        left: Math.max(4, rect.left - pad),
        top: Math.max(4, rect.top - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }
      const left = Math.min(vw - cardWidth - 20, Math.max(20, rect.left))
      let top = rect.bottom + 16
      if (top + cardHeight > vh - 16) {
        top = Math.max(20, rect.top - cardHeight - 16)
      }
      cardPos.value = { left, top }
      return
    }
  }
  spotlightRect.value = null
  cardPos.value = {
    left: Math.max(20, Math.round((vw - cardWidth) / 2)),
    top: Math.max(24, Math.round((vh - cardHeight) / 2)),
  }
}

function finishTour(): void {
  try {
    if (typeof localStorage !== 'undefined')
      localStorage.setItem(ONBOARDING_TOUR_STORAGE_KEY, 'done')
  } catch {
    // Ignore storage issues.
  }
  emit('update:open', false)
  emit('complete')
}

function prevStep(): void {
  if (stepIndex.value > 0) stepIndex.value -= 1
}

function nextStep(): void {
  if (isLast.value) {
    finishTour()
  } else {
    stepIndex.value += 1
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    finishTour()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      stepIndex.value = 0
      void nextTick(() => measureCurrentStep())
    }
  },
  { immediate: true },
)

watch(stepIndex, () => {
  void nextTick(() => measureCurrentStep())
})

onMounted(() => {
  window.addEventListener('resize', measureCurrentStep)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measureCurrentStep)
  window.removeEventListener('keydown', onKeydown)
})

const spotlightStyle = computed(() =>
  spotlightRect.value
    ? {
        left: `${spotlightRect.value.left}px`,
        top: `${spotlightRect.value.top}px`,
        width: `${spotlightRect.value.width}px`,
        height: `${spotlightRect.value.height}px`,
      }
    : undefined,
)

const cardStyle = computed(() => ({
  left: `${cardPos.value.left}px`,
  top: `${cardPos.value.top}px`,
}))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="tour-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Cutroom 工作台新手引导"
      data-testid="workspace-onboarding-tour"
    >
      <div
        v-if="spotlightStyle"
        class="tour-spotlight"
        :style="spotlightStyle"
        aria-hidden="true"
      />
      <div v-else class="tour-backdrop" aria-hidden="true" />

      <article
        class="tour-card"
        data-glass-host=""
        :style="cardStyle"
        data-testid="workspace-tour-card"
      >
        <LiquidGlassLayer preset="popover" />
        <div class="tour-meta">
          <span data-testid="workspace-tour-step"
            >指引 {{ stepIndex + 1 }} / {{ TOUR_STEPS.length }}</span
          >
          <div class="tour-dots" aria-hidden="true">
            <span
              v-for="(step, idx) in TOUR_STEPS"
              :key="step.id"
              class="tour-dot"
              :data-active="idx === stepIndex || undefined"
            />
          </div>
        </div>

        <h3>{{ currentStep.title }}</h3>
        <p>{{ currentStep.description }}</p>

        <div class="tour-actions">
          <Button
            size="sm"
            variant="ghost"
            data-testid="workspace-tour-skip"
            @click="finishTour"
          >
            跳过指引
          </Button>
          <div class="tour-nav">
            <Button
              v-if="!isFirst"
              size="sm"
              variant="secondary"
              data-testid="workspace-tour-prev"
              @click="prevStep"
            >
              上一步
            </Button>
            <Button
              size="sm"
              variant="primary"
              data-testid="workspace-tour-next"
              @click="nextStep"
            >
              {{ isLast ? '开始剪辑' : '下一步' }}
            </Button>
          </div>
        </div>
      </article>
    </div>
  </Teleport>
</template>

<style scoped>
.tour-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
}

.tour-backdrop {
  position: fixed;
  inset: 0;
  background: var(--scrim);
  pointer-events: none;
}

.tour-spotlight {
  position: fixed;
  border-radius: var(--r-md);
  box-shadow: var(--tour-spotlight-shadow);
  pointer-events: none;
}

.tour-card {
  position: fixed;
  width: 340px;
  padding: var(--space-4) var(--space-5);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-3);
  color: rgb(var(--text-1));
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
}

.tour-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.tour-dots {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.tour-dot {
  width: var(--dot-sm);
  height: var(--dot-sm);
  border-radius: var(--r-full);
  background: var(--stroke-3);
}

.tour-dot[data-active] {
  width: var(--space-4);
  background: rgb(var(--editor-accent));
}

.tour-card h3 {
  margin: 0;
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
}

.tour-card p {
  margin: 0;
  color: rgb(var(--text-2));
  font-size: var(--fs-xs);
  line-height: var(--leading-body);
}

.tour-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-top: var(--space-1-5);
}

.tour-nav {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
}
</style>
