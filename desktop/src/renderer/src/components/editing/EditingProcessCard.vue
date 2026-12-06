<script setup lang="ts">
import { ref } from 'vue'
import LinkButton from '../ui/LinkButton.vue'
import type { EditingProcessNode } from '@emperor/core/editing'
const props = defineProps<{ node: EditingProcessNode; progress?: string }>()
const showReason = ref(false)
const labels = {
  working: '进行中',
  waiting: '待确认',
  issue: '待修正',
  stopped: '已停止',
  done: '已完成',
} as const
</script>

<template>
  <article
    class="process-card"
    :data-process-id="node.id"
    :data-state="node.state"
    :data-scope="node.scope"
  >
    <div class="process-front">
      <div class="process-face">
        <small>{{
          node.media && node.state === 'waiting' ? '等待中' : labels[node.state]
        }}</small>
        <strong>{{ node.title }}</strong>
        <p v-if="progress || node.body">{{ progress || node.body }}</p>
        <p v-if="node.check">✓ {{ node.check }}</p>
        <LinkButton
          v-if="node.history.length && !node.issue"
          :aria-expanded="showReason"
          @click="showReason = !showReason"
        >
          制作记录
        </LinkButton>
        <p v-if="showReason && !node.issue">
          {{ props.node.history.join(' · ') }}
        </p>
      </div>
    </div>
    <aside v-if="node.issue" class="process-issue">
      <strong>{{ node.state === 'working' ? '正在修正' : '待修问题' }}</strong>
      <p>{{ node.issue }}</p>
    </aside>
  </article>
</template>
<style scoped>
.process-card {
  position: relative;
  min-width: 0;
}

.process-front {
  position: relative;
  isolation: isolate;
}
.process-card[data-state='working'] .process-front::before {
  content: '';
  position: absolute;
  inset: calc(var(--space-1-5) * -1);
  border-radius: calc(var(--r-md) + var(--space-1-5));
  z-index: var(--z-backdrop);
  pointer-events: none;
  filter: blur(var(--aurora-blur));
  opacity: 0.68;
  background: conic-gradient(
    from var(--aurora-angle),
    rgb(var(--ai-live)) 0deg,
    rgb(var(--ai-live-2)) 95deg,
    rgb(var(--ai-live-rose)) 185deg,
    rgb(var(--ai-live-cyan)) 275deg,
    rgb(var(--ai-live)) 360deg
  );
  animation: process-aurora-spin 5.5s linear infinite;
}
.process-card[data-state='working'] .process-front::after {
  content: '';
  position: absolute;
  inset: -1.5px;
  border-radius: calc(var(--r-md) + 1.5px);
  z-index: var(--z-under);
  pointer-events: none;
  filter: blur(var(--aurora-edge-blur));
  opacity: 0.6;
  background: conic-gradient(
    from var(--aurora-angle),
    rgb(var(--ai-live)) 0deg,
    rgb(var(--ai-live-2)) 95deg,
    rgb(var(--ai-live-rose)) 185deg,
    rgb(var(--ai-live-cyan)) 275deg,
    rgb(var(--ai-live)) 360deg
  );
  animation: process-aurora-spin 5.5s linear infinite;
}
.process-face,
.process-issue {
  position: relative;
  display: grid;
  gap: var(--space-1-5);
  padding: var(--space-2-5) var(--space-3);
  border: var(--process-outline-width) solid var(--stroke-2);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
  overflow-wrap: anywhere;
}
.process-card[data-state='working'] .process-face {
  border-color: transparent;
}
.process-face {
  overflow: hidden;
}
.process-face small {
  font-size: var(--fs-xxxs);
  color: rgb(var(--ai-live));
}
.process-card strong {
  font-size: var(--fs-xs);
}
.process-card p {
  margin: 0;
  font-size: var(--fs-xxs);
  line-height: var(--leading-body);
  color: rgb(var(--text-2));
}
.process-card button {
  justify-self: start;
  font-size: var(--fs-xxs);
  color: rgb(var(--ai-live));
}
.process-card:is([data-state='done'], [data-state='stopped']) .process-face {
  background: rgb(var(--surface-base));
  border-color: var(--stroke-2);
  color: rgb(var(--text-1));
}
.process-card:is([data-state='done'], [data-state='stopped'])
  .process-face
  small {
  color: rgb(var(--text-3));
}
.process-issue {
  margin: var(--space-3) 0 0 var(--space-3);
  background: rgb(var(--surface-raised));
  border-color: rgb(var(--warn) / 0.45);
  color: rgb(var(--text-1));
}
.process-issue::before {
  content: '';
  position: absolute;
  left: var(--space-3);
  bottom: 100%;
  height: var(--space-3);
  border-left: var(--process-outline-width) solid rgb(var(--warn) / 0.65);
}
.process-card[data-scope='scene'] .process-issue {
  position: absolute;
  top: 0;
  left: calc(100% + 42px);
  width: 100%;
  margin: 0;
}
.process-card[data-scope='scene'] .process-issue::before {
  left: auto;
  right: 100%;
  bottom: 50%;
  width: 42px;
  height: 0;
  border-top: var(--process-outline-width) solid rgb(var(--warn) / 0.65);
}
@keyframes process-aurora-spin {
  to {
    --aurora-angle: 360deg;
  }
}
</style>
