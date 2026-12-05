import { computed, reactive, ref } from 'vue'
import type { EditingWorkspace } from './editingStore'
import { useMasterPreviewAudio } from './useMasterPreviewAudio'

export type PreviewTransport = ReturnType<typeof usePreviewTransport>

export function usePreviewTransport(
  workspace: EditingWorkspace,
  props: { readonly loopRange?: { start: number; end: number } },
) {
  // Card clocks are isolated from the editing playhead and the full-film monitor.
  const transport = props.loopRange
    ? reactive({
        playing: false,
        playhead: props.loopRange.start,
        seekRevision: 0,
        auditionEnd: null,
      })
    : workspace.state
  function reportPlayhead(time: number) {
    if (props.loopRange) transport.playhead = time
    else workspace.reportPlayhead(time)
  }
  function seekPlayhead(time: number) {
    if (!props.loopRange) return workspace.setPlayhead(time)
    transport.playhead = time
    transport.seekRevision++
  }
  const project = workspace.displayProject
  const sourceAsset = computed(() =>
    props.loopRange ? null : (workspace.previewSourceAsset?.value ?? null),
  )
  const offlineSourceIds = computed(() => {
    const missing = new Set(workspace.displayMissingAssetIds.value)
    return new Set(
      project.value?.assets
        .filter(
          (asset) =>
            asset.kind === 'video' &&
            asset.linkedSource &&
            missing.has(asset.id),
        )
        .map((asset) => asset.id),
    )
  })
  const masterTarget = computed(() => {
    const current = project.value
    const sessionId = workspace.state.sessionId
    const draft =
      workspace.state.view === 'draft' ? workspace.state.draft : null
    if (
      props.loopRange ||
      !current ||
      !(
        current.masterLoudness ||
        current.clips.some((clip) => clip.gainKeyframes || clip.ducking)
      ) ||
      !sessionId ||
      (workspace.state.view === 'draft' && !draft) ||
      current.clips.some((clip) => offlineSourceIds.value.has(clip.assetId))
    )
      return null
    return {
      sessionId,
      revision: current.revision,
      ...(draft ? { runId: draft.runId, generation: draft.generation } : {}),
    }
  })
  const monitorMuted = ref(Boolean(props.loopRange))
  const masterAudio = useMasterPreviewAudio(
    masterTarget,
    transport,
    monitorMuted,
  )

  return {
    transport,
    sourceAsset,
    offlineSourceIds,
    monitorMuted,
    masterAudio,
    reportPlayhead,
    seekPlayhead,
    get loopRange() {
      return props.loopRange
    },
  }
}
