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
      <svg
        v-if="node.state === 'working'"
        class="process-ring"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          v-for="layer in ['track', 'trail', 'light', 'tip']"
          :key="layer"
          :class="'ring-' + layer"
          width="100%"
          height="100%"
          rx="14"
          pathLength="100"
        />
      </svg>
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
}
.process-face,
.process-issue {
  position: relative;
  display: grid;
  gap: var(--space-1-5);
  padding: var(--space-2-5) var(--space-3);
  border: var(--process-outline-width) solid rgb(var(--editor-process-line));
  border-radius: var(--r-md);
  background: rgb(var(--surface-process));
  color: rgb(var(--editor-process-body));
  overflow-wrap: anywhere;
}
.process-face {
  overflow: hidden;
}
.process-face::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: rgb(var(--editor-process-line));
}
.process-face small {
  font-size: var(--fs-xxxs);
  color: rgb(var(--editor-process-label));
}
.process-card strong {
  font-size: var(--fs-xs);
}
.process-card p {
  margin: 0;
  font-size: var(--fs-xxs);
  line-height: var(--leading-body);
}
.process-card button {
  justify-self: start;
  font-size: var(--fs-xxs);
  color: rgb(var(--editor-accent));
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
.process-card:is([data-state='done'], [data-state='stopped'])
  .process-face::before {
  display: none;
}
.process-issue {
  margin: var(--space-3) 0 0 var(--space-3);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-1));
}
.process-issue::before {
  content: '';
  position: absolute;
  left: var(--space-3);
  bottom: 100%;
  height: var(--space-3);
  border-left: var(--process-outline-width) solid
    rgb(var(--editor-process-line));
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
  border-top: var(--process-outline-width) solid rgb(var(--editor-process-line));
}
.process-ring {
  position: absolute;
  inset: calc(var(--space-1-5) / -2);
  width: calc(100% + var(--space-1-5));
  height: calc(100% + var(--space-1-5));
  overflow: visible;
  pointer-events: none;
  fill: none;
  stroke-linecap: round;
}
.ring-track {
  stroke: rgb(var(--editor-process-line));
  stroke-width: 1.25px;
  opacity: 0.62;
}
.ring-trail,
.ring-light,
.ring-tip {
  animation: process-perimeter 2.8s linear infinite;
}
.ring-trail {
  --ring-start: 0px;
  stroke: rgb(var(--editor-process-ring-trail));
  stroke-width: 3px;
  stroke-dasharray: 24 76;
}
.ring-light {
  --ring-start: -12px;
  stroke: rgb(var(--editor-process-ring-light));
  stroke-width: 4px;
  stroke-dasharray: 12 88;
  filter: drop-shadow(0 0 3px rgb(var(--editor-process-ring-light)));
}
.ring-tip {
  --ring-start: -20px;
  stroke: rgb(var(--editor-process-ring-tip));
  stroke-width: 2.5px;
  stroke-dasharray: 4 96;
}
@keyframes process-perimeter {
  from {
    stroke-dashoffset: var(--ring-start);
  }
  to {
    stroke-dashoffset: calc(var(--ring-start) - 100px);
  }
}
</style>
