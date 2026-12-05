<script setup lang="ts">
import { computed } from 'vue'
import {
  MOTION_FPS,
  resolveCanvasSize,
  resolvePictureShots,
  type VideoProject,
} from '@emperor/core/editing'
import AssetThumbnail from './AssetThumbnail.vue'
import MotionScopePreview from './MotionScopePreview.vue'
const p = defineProps<{
  project: VideoProject
  start: number
  end?: number
  sessionId: string
  draft: boolean
}>()
const poster = computed(() => {
  const shots = resolvePictureShots(p.project),
    end = p.end ?? p.start + 1
  const at = p.start + Math.min(0.75, Math.max(0, end - p.start) / 2)
  const s =
    shots.find(
      (x) => x.startFrame <= at * MOTION_FPS && x.endFrame > at * MOTION_FPS,
    ) ??
    shots.find(
      (x) =>
        x.endFrame > p.start * MOTION_FPS && x.startFrame < end * MOTION_FPS,
    )
  if (!s) return undefined
  const time = Math.max(
    s.startFrame / MOTION_FPS,
    Math.min(at, (s.endFrame - 1) / MOTION_FPS),
  )
  if (s.kind === 'motionScene')
    return { motion: p.project.motionScenes?.find((m) => m.id === s.id), time }
  const clip = p.project.clips.find((c) => c.id === s.id)
  if (clip)
    return {
      asset: p.project.assets.find((a) => a.id === clip.assetId),
      time: clip.sourceIn + (time - clip.timelineStart) * clip.speed,
    }
  return undefined
})
</script>
<template>
  <div class="editorial-poster">
    <MotionScopePreview
      v-if="poster?.motion"
      :scene="poster.motion"
      :canvas="resolveCanvasSize(project.canvas)"
      :range="{ start: poster.time, end: poster.time + 1 / MOTION_FPS }"
      compact
      :session-id="sessionId"
      :revision="project.revision"
      :draft="draft"
    />
    <AssetThumbnail
      v-else-if="poster?.asset"
      :asset="poster.asset"
      :session-id="sessionId"
      :poster-time="poster.time"
      fit="contain"
    />
  </div>
</template>
<style scoped>
.editorial-poster {
  aspect-ratio: 16/9;
  background: rgb(var(--editor-preview-matte));
  pointer-events: none;
}
.editorial-poster :deep(.scope-preview),
.editorial-poster :deep(.asset-thumbnail) {
  width: 100%;
  height: 100%;
}
</style>
