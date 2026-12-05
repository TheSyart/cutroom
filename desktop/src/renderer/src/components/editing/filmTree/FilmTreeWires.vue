<script setup lang="ts">
import type { WireEdge } from './types'
defineProps<{ wires: WireEdge[] }>()
</script>
<template>
  <svg class="tree-lines" aria-hidden="true">
    <g v-for="edge in wires" :key="edge.id">
      <path
        class="wire"
        :data-kind="edge.kind"
        :data-active="edge.active || undefined"
        :data-playing="edge.playing || undefined"
        :d="edge.d"
      />
      <path v-if="edge.active" class="wire-flow" :d="edge.d" />
      <circle
        class="port"
        :data-kind="edge.kind"
        :data-active="edge.active || edge.playing || undefined"
        :cx="edge.x2"
        :cy="edge.y2"
        r="2.6"
      />
    </g>
  </svg>
</template>
<style scoped>
.tree-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
  z-index: var(--z-base);
}

.wire {
  fill: none;
  stroke: rgb(var(--text-3) / 0.36);
  stroke-width: 1.3;
}

.wire[data-kind='satellite'] {
  stroke: rgb(var(--editor-accent) / 0.55);
  stroke-dasharray: 4 3;
}

.wire[data-kind='motion'] {
  stroke: rgb(var(--editor-motion) / 0.55);
  stroke-width: 1.45;
}

.wire[data-active],
.wire[data-playing] {
  stroke: rgb(var(--editor-accent));
  stroke-width: 1.9;
}

.wire-flow {
  fill: none;
  stroke: rgb(var(--editor-accent));
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 10 22;
  animation: wire-signal 1.05s linear infinite;
}

@keyframes wire-signal {
  from {
    stroke-dashoffset: 64;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.port {
  fill: rgb(var(--text-3) / 0.55);
}

.port[data-kind='motion'] {
  fill: rgb(var(--editor-motion));
}

.port[data-active] {
  fill: rgb(var(--editor-accent));
}
</style>
