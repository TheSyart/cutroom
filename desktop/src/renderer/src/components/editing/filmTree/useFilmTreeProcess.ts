import { computed } from 'vue'
import type {
  EditingProcessNode,
  EditingProcessTree,
  VideoAgentActivityEvent,
} from '@emperor/core/editing'
import { sceneForProcess } from '../editingProcessLayout'
import type { EditingWorkspace } from '../editingStore'
import type { useFilmTreeModel } from './useFilmTreeModel'
export const motionKey = (sceneId: string, motionId: string) =>
  JSON.stringify(['motion', sceneId, motionId])
export const processKey = (n: EditingProcessNode) => 'process:' + n.id

export function useFilmTreeProcess(
  workspace: EditingWorkspace,
  model: Pick<
    ReturnType<typeof useFilmTreeModel>,
    'tree' | 'facts' | 'allScenes' | 'assetThumbUrls' | 'editorial'
  >,
  props: {
    process?: EditingProcessTree
    activity: VideoAgentActivityEvent | null
    analysisProgress?: { assetId: string; percent: number } | null
  },
) {
  const { tree, facts, allScenes, assetThumbUrls, editorial } = model
  const project = workspace.displayProject
  const processNodes = computed(() => props.process?.nodes ?? [])
  const outlineProcess = computed(() =>
    processNodes.value.filter((n) => n.scope === 'outline').at(-1),
  )
  const scopeCards = (scope: 'sources' | 'root') =>
    processNodes.value.filter(
      (n) =>
        !n.media &&
        n.scope === scope &&
        (n.state === 'working' || n.state === 'waiting'),
    )
  const checks = (scope: 'sources' | 'root') =>
    processNodes.value.filter(
      (n) =>
        n.scope === scope &&
        (n.state === 'done' || n.state === 'issue') &&
        n.checkOnly &&
        n.check,
    )
  const sceneWork = computed(() => {
    const groups = new Map<string, EditingProcessNode[]>()
    for (const n of processNodes.value) {
      if (n.media) continue
      const sc = sceneForProcess(n, allScenes.value)
      if (!sc) continue
      const group = groups.get(sc.id) ?? []
      group.push(n)
      groups.set(sc.id, group)
    }
    return groups
  })
  // File creation belongs to the library until an operation names a concrete target.
  const mediaMounts = computed(() => {
    const groups = new Map<string, EditingProcessNode[]>()
    const assets = new Map(
      project.value?.assets.map((asset) => [asset.id, asset]),
    )
    const files = new Map(
      facts.value?.files.map((file) => [file.assetId, file]),
    )
    const objects = new Map<string, string>()
    for (const node of processNodes.value) {
      const media = node.media
      if (!media) continue
      const isMaterializedProduct =
        node.state === 'done' &&
        Boolean(media.materialized) &&
        Boolean(media.assetId && files.has(media.assetId))
      const isActiveMediaWork = node.state === 'working'
      if (!isMaterializedProduct && !isActiveMediaWork) continue
      const target = media.sceneId ?? node.sceneId
      const entry =
        media.phase === 'place' && media.useId
          ? facts.value?.sceneEntries.find((e) => e.useId === media.useId)
          : undefined
      const scene =
        allScenes.value.find(
          (sc) =>
            sc.id === target || sc.motionNodes.some((m) => m.id === target),
        ) ??
        (entry
          ? allScenes.value.find((sc) => sc.id === entry.sceneId)
          : undefined) ??
        sceneForProcess(node, allScenes.value)
      let mount =
        scene?.id ??
        (media.phase === 'generate' && !target ? 'generated-library' : 'root')
      if (scene && media.objectId) {
        const objectId = media.objectId
        const anchored = facts.value?.actionSounds.find(
          (s) =>
            s.sceneId === scene.id &&
            s.reference?.objectId === objectId &&
            (target === scene.id || target === s.reference.motionSceneId),
        )
        const motion = project.value?.motionScenes?.find(
          (m) =>
            scene.motionNodes.some((item) => item.id === m.id) &&
            (!target || target === scene.id || target === m.id) &&
            m.objects.some((o) => o.id === objectId),
        )
        if (anchored) mount = 'effect-' + anchored.clipId
        else if (motion) mount = motionKey(scene.id, motion.id)
        objects.set(
          node.id,
          motion?.objects.find((o) => o.id === objectId)?.name ?? objectId,
        )
      }
      const group = groups.get(mount) ?? []
      // A placement of this generated file takes over its scene slot. Separate uses still get separate cards.
      const predecessor =
        media.phase === 'place' && media.assetId
          ? group.findIndex(
              (n) =>
                n.media?.phase === 'generate' &&
                n.media.materialized &&
                n.media.assetId === media.assetId &&
                n.media.objectId === media.objectId,
            )
          : -1
      if (predecessor >= 0) group.splice(predecessor, 1, node)
      else group.push(node)
      groups.set(mount, group)
    }
    return { groups, assets, files, objects }
  })
  function mediaAt(mount: string) {
    return mediaMounts.value.groups.get(mount) ?? []
  }
  function mediaCard(node: EditingProcessNode) {
    const id = node.media?.assetId ?? ''
    return {
      node,
      asset: mediaMounts.value.assets.get(id),
      file: mediaMounts.value.files.get(id),
      owner: mediaMounts.value.objects.get(node.id),
      imageUrl: assetThumbUrls.get(id),
      sessionId: workspace.state.sessionId ?? '',
    }
  }
  function sourceProgress(n: EditingProcessNode) {
    const analysis = props.analysisProgress
    if (n.state === 'working' && n.assetId && analysis?.assetId === n.assetId)
      return [
        tree.value?.sources.find((a) => a.id === n.assetId)?.displayName,
        analysis.percent + '%',
      ]
        .filter(Boolean)
        .join(' · ')
    const job = workspace.state.importJob
    if (
      !job ||
      n.state !== 'working' ||
      !['转写', '导入素材'].some((id) => n.id.startsWith(id))
    )
      return
    return [job.currentFile, job.percent + '%'].filter(Boolean).join(' · ')
  }
  /* ── Active Playing & Agent Activity Resolution ── */
  const playingContext = computed(() => {
    const current = tree.value
    if (!current || !workspace.state.playing) {
      return {
        chapterId: null as string | null,
        sceneId: null as string | null,
      }
    }
    const t = workspace.state.playhead
    for (const ch of current.chapters) {
      for (const sc of ch.scenes) {
        if (
          sc.status === 'active' &&
          t >= sc.start - 0.05 &&
          t <= sc.end + 0.05
        ) {
          return { chapterId: ch.id, sceneId: sc.id }
        }
      }
    }
    return { chapterId: null, sceneId: null }
  })

  const activeTargetNodeId = computed<string | null>(() => {
    const act = props.activity
    const current = tree.value
    if (!act || !current) return null
    if (
      act.toolName === 'video_motion_propose' ||
      act.toolName === 'video_propose_treatment'
    )
      return 'outline'
    const media = act.callId
      ? processNodes.value.find(
          (n) => n.media?.callId === act.callId && n.state === 'working',
        )
      : undefined
    if (media)
      return mediaAt('generated-library').includes(media)
        ? 'sources'
        : processKey(media)
    const matching = [...processNodes.value]
      .reverse()
      .find(
        (n) =>
          n.state === 'working' &&
          ((act.sceneId && n.sceneId === act.sceneId) ||
            (n.scope === 'scene' &&
              act.toolName.startsWith('video_motion_') &&
              !act.sceneId)),
      )
    if (matching && sceneForProcess(matching, allScenes.value))
      return processKey(matching)
    if (act.targetKind === 'sources') return 'sources'
    if (act.targetKind === 'outline') return 'outline'
    if (act.targetKind === 'cover')
      return current.covers.length > 0 ? 'cover-branch' : 'root'
    if (act.targetKind === 'chapter' && act.targetId) {
      if (current.chapters.some((c) => c.id === act.targetId))
        return act.targetId
    }
    if (act.targetKind === 'scene' && act.targetId) {
      for (const ch of current.chapters) {
        if (ch.scenes.some((s) => s.id === act.targetId)) return act.targetId
      }
    }
    const targets = Object.values(editorial.value?.nodes ?? {}).filter((n) => {
      const t = n.target
      if (!t?.sceneId) return false
      if (act.targetKind === 'clip')
        return (
          (n.type === 'audio' || n.type === 'picture') &&
          t.clipId === act.targetId
        )
      if (act.targetKind === 'subtitle')
        return n.type === 'caption' && t.subtitleId === act.targetId
      if (act.targetKind === 'camera')
        return (
          n.type === 'camera' &&
          (t.cameraId === act.targetId || t.annotationId === act.targetId)
        )
      if (n.type !== 'motion' || t.motionId !== (act.sceneId ?? act.targetId))
        return false
      if (act.partId)
        return t.partId === act.partId && t.objectId === act.objectId
      if (act.objectId) return t.objectId === act.objectId && !t.partId
      return !t.objectId
    })
    if (targets.length) {
      const time = act.time ?? workspace.state.playhead
      return (targets.find(
        (n) => n.range && n.range.start <= time && time < n.range.end,
      ) ?? targets[0])!.id
    }
    if (typeof act.time === 'number') {
      for (const ch of current.chapters) {
        for (const sc of ch.scenes) {
          if (act.time >= sc.start - 0.1 && act.time <= sc.end + 0.1)
            return sc.id
        }
      }
    }
    return 'root'
  })

  return {
    processNodes,
    outlineProcess,
    scopeCards,
    checks,
    sceneWork,
    mediaMounts,
    mediaAt,
    mediaCard,
    sourceProgress,
    playingContext,
    activeTargetNodeId,
  }
}
