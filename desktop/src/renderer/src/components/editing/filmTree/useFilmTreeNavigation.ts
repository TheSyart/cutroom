import { computed, nextTick, reactive, ref, watch } from 'vue'
import {
  loadEditorialTreeResolver,
  loadFilmFactResolver,
  type FilmAssetUse,
  type ResolvedStructureChapter,
  type ResolvedStructureScene,
} from '@emperor/core/editing'
import type { EditingWorkspace } from '../editingStore'
import type { useFilmTreeCanvas } from './useFilmTreeCanvas'
import type { useFilmTreeLayout } from './useFilmTreeLayout'
import type { useFilmTreeModel } from './useFilmTreeModel'

interface SceneBranchHandle {
  revealNode(id: string): Promise<boolean>
}

interface AssetTreeHandle {
  revealAsset(id?: string | null): void
}

export function useFilmTreeNavigation(
  workspace: EditingWorkspace,
  model: Pick<
    ReturnType<typeof useFilmTreeModel>,
    | 'tree'
    | 'editorial'
    | 'facts'
    | 'allScenes'
    | 'editorialResolver'
    | 'factResolver'
  >,
  canvas: Pick<
    ReturnType<typeof useFilmTreeCanvas>,
    'pauseFollowOnUserAction' | 'stageRef' | 'revealElement' | 'revealBranch'
  >,
  layout: Pick<
    ReturnType<typeof useFilmTreeLayout>,
    'nodeEls' | 'nodeBoxes' | 'scheduleLayout' | 'computeWiresAndSlots'
  >,
) {
  const { tree, editorial, facts, allScenes, editorialResolver, factResolver } =
    model
  const { pauseFollowOnUserAction, stageRef, revealElement, revealBranch } =
    canvas
  const { nodeEls, nodeBoxes, scheduleLayout, computeWiresAndSlots } = layout
  const project = workspace.displayProject
  const showActs = ref(true)
  const openScenes = reactive(new Set<string>())
  const sceneBranches = new Map<string, SceneBranchHandle>()
  function bindSceneBranch(id: string, value: unknown) {
    if (value && typeof value === 'object' && 'revealNode' in value)
      sceneBranches.set(id, value as SceneBranchHandle)
    else sceneBranches.delete(id)
  }
  const openChapters = reactive(new Set<string>())
  function toggleScene(id: string) {
    pauseFollowOnUserAction()
    if (openScenes.delete(id)) return
    openScenes.add(id)
    void nextTick(() => {
      const el = Array.from(
        stageRef.value?.querySelectorAll<HTMLElement>(
          '[data-editorial-owner]',
        ) ?? [],
      ).find((row) => row.dataset.editorialOwner === id)
      if (el) revealElement(el)
    })
  }
  async function navigateEditorialNode(id: string) {
    const target = editorial.value?.nodes[id]?.target
    if (!target?.sceneId || !target.chapterId) return
    showActs.value = true
    openChapters.add(target.chapterId)
    openScenes.add(target.sceneId)
    await nextTick()
    await sceneBranches.get(target.sceneId)?.revealNode(id)
  }
  const selectedBoundary = ref<string | null>(null)

  const sourceWidth = ref(196)
  const sourceUse = ref<FilmAssetUse | null>(null)
  const assetTree = ref<AssetTreeHandle>()
  async function focusAssetUse(id: string, sceneId?: string) {
    const current = project.value
    if (!factResolver.value) factResolver.value = await loadFilmFactResolver()
    if (project.value !== current) return false
    const use = facts.value?.uses.find((item) => item.id === id)
    if (!use) return false
    assetTree.value?.revealAsset(use.assetId)
    await nextTick()
    if (project.value !== current) return false
    await locateAssetUse(use, sceneId)
    return true
  }
  function returnToUse() {
    const element = [
      ...(stageRef.value?.querySelectorAll<HTMLElement>('[data-use-id]') ?? []),
    ].find(
      (e) =>
        e.dataset.useId === sourceUse.value?.id &&
        e.hasAttribute('data-media-node'),
    )
    if (element) {
      revealElement(element)
      element.focus({ preventScroll: true })
    }
  }
  const sourcePreview = ref<{ url: string; title: string } | null>(null)
  function assetLayout() {
    const content = nodeEls.get('sources')
      ?.firstElementChild as HTMLElement | null
    sourceWidth.value = Math.max(196, content?.offsetWidth ?? 0)
    scheduleLayout()
  }
  function showAssetPreview(url: string, title: string) {
    sourcePreview.value = { url, title }
  }
  async function showBoundary(id: string) {
    pauseFollowOnUserAction()
    selectedBoundary.value = selectedBoundary.value === id ? null : id
    await nextTick()
    computeWiresAndSlots()
    const from = nodeBoxes.value[id],
      detail = nodeBoxes.value['detail-' + id]
    if (selectedBoundary.value && from && detail) revealBranch(from, detail)
  }
  async function locateAssetUse(use: FilmAssetUse, sceneId?: string) {
    pauseFollowOnUserAction()
    sourceUse.value = use
    const entry = facts.value?.sceneEntries.find(
      (e) => e.useId === use.id && (!sceneId || e.sceneId === sceneId),
    )
    const scene = allScenes.value.find(
      (s) => s.id === (entry?.sceneId ?? sceneId),
    )
    const chapter = tree.value?.chapters.find((ch) =>
      ch.scenes.some((s) => s.id === scene?.id),
    )
    if (chapter) {
      showActs.value = true
      openChapters.add(chapter.id)
    }
    workspace.setPlayhead(entry?.start ?? use.start)
    if (use.kind === 'clip') workspace.selectClip(use.clipId, false)
    if (!scene) return
    openScenes.add(scene.id)
    if (!editorialResolver.value)
      editorialResolver.value = await loadEditorialTreeResolver()
    const candidates = Object.values(editorial.value?.nodes ?? {}).filter(
      (n) =>
        n.target?.sceneId === scene.id &&
        (use.kind === 'motionObject'
          ? n.type === 'motion' &&
            n.target?.motionId === use.motionSceneId &&
            (use.scene3dPart
              ? n.target.scene3dElement?.kind === 'part' &&
                n.target.scene3dElement.id === use.objectId
              : n.target.objectId === use.objectId)
          : n.target?.clipId === use.clipId &&
            (n.type === 'audio' || n.type === 'picture')),
    )
    const node =
      candidates.find(
        (n) =>
          n.range &&
          n.range.start <= workspace.state.playhead &&
          workspace.state.playhead < n.range.end,
      ) ?? candidates[0]
    await nextTick()
    if (node) await sceneBranches.get(scene.id)?.revealNode(node.id)
  }
  watch(
    [
      () => workspace.state.sessionId,
      () => project.value?.projectId,
      () => workspace.state.view,
    ],
    () => {
      showActs.value = true
      sourceWidth.value = 196
      sourceUse.value = null
      openScenes.clear()
      selectedBoundary.value = null
      sourcePreview.value = null
    },
  )

  async function showMediaFile(assetId: string) {
    const current = project.value
    if (!factResolver.value) factResolver.value = await loadFilmFactResolver()
    await nextTick()
    if (project.value !== current) return
    pauseFollowOnUserAction()
    assetTree.value?.revealAsset(assetId)
    await nextTick()
    computeWiresAndSlots()
    const file = Array.from(
      nodeEls
        .get('sources')
        ?.querySelectorAll<HTMLElement>('[data-media-node]') ?? [],
    ).find((el) => el.dataset.mediaNode === 'file/' + assetId)
    if (file) revealElement(file)
  }
  const visibleScenes = computed<ResolvedStructureScene[]>(() => {
    const current = tree.value
    if (!current || !showActs.value) return []
    return current.chapters
      .filter((ch) => openChapters.has(ch.id))
      .flatMap((ch) => ch.scenes)
  })

  function selectAct(ch: ResolvedStructureChapter): void {
    pauseFollowOnUserAction()
    if (openChapters.has(ch.id)) {
      openChapters.delete(ch.id)
      return
    }
    openChapters.clear()
    openChapters.add(ch.id)
    void nextTick(() => {
      const el = nodeEls.get(ch.scenes[0]?.id ?? '')
      if (el) revealElement(el)
    })
  }

  const allExpanded = computed(() => {
    const current = tree.value
    if (!current || current.chapters.length === 0) return false
    return current.chapters.every((ch) => openChapters.has(ch.id))
  })

  function toggleExpandAll(): void {
    const current = tree.value
    if (!current) return
    showActs.value = true
    if (allExpanded.value) {
      openChapters.clear()
      if (current.chapters[0]) openChapters.add(current.chapters[0].id)
    } else {
      for (const ch of current.chapters) openChapters.add(ch.id)
    }
  }

  return {
    openScenes,
    openChapters,
    showActs,
    bindSceneBranch,
    toggleScene,
    navigateEditorialNode,
    selectedBoundary,
    showBoundary,
    sourceWidth,
    sourceUse,
    assetTree,
    focusAssetUse,
    returnToUse,
    sourcePreview,
    assetLayout,
    showAssetPreview,
    locateAssetUse,
    showMediaFile,
    visibleScenes,
    allExpanded,
    selectAct,
    toggleExpandAll,
  }
}
