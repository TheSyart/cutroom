import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import {
  loadEditorialTreeResolver,
  loadFilmFactResolver,
  resolveFilmStructureTree,
  type EditingProcessTree,
  type FilmStructureCoverSummary,
  type FilmStructureSceneDiff,
  type FilmStructureTreeDiff,
  type ProjectStructureChapter,
  type StructureTiming,
} from '@emperor/core/editing'
import { core } from '../../../api/http'
import { pendingProcessChapter } from '../editingProcessLayout'
import type { EditingWorkspace } from '../editingStore'

export function useFilmTreeModel(
  workspace: EditingWorkspace,
  props: { coverRevision: number; process?: EditingProcessTree },
) {
  const project = workspace.displayProject
  const coverSummaries = ref<FilmStructureCoverSummary[]>([])
  const coverUrls = reactive(new Map<string, string>())
  const assetThumbUrls = reactive(new Map<string, string>())

  /* Real Undo-Backed Before/After Diff */
  const treeDiff = ref<FilmStructureTreeDiff | null>(null)
  const diffMode = ref(false)

  async function loadTreeDiff(): Promise<void> {
    const sessionId = workspace.state.sessionId
    if (!sessionId || !project.value) {
      treeDiff.value = null
      return
    }
    try {
      const next = await core('videoProject.treeDiff', { sessionId })
      treeDiff.value = next ?? null
      if (!next?.hasChanges) diffMode.value = false
    } catch {
      treeDiff.value = null
    }
  }

  watch(
    [
      () => workspace.state.sessionId,
      () => project.value?.projectId,
      () => project.value?.revision,
    ],
    () => {
      void loadTreeDiff()
    },
    { immediate: true },
  )

  const activeDiff = computed<FilmStructureTreeDiff | null>(() =>
    diffMode.value && treeDiff.value?.hasChanges ? treeDiff.value : null,
  )

  function sceneDiffFor(sceneId: string): FilmStructureSceneDiff | null {
    return activeDiff.value?.scenes[sceneId] ?? null
  }

  /* Load real cover sets + media URLs from Core */
  async function loadCovers(): Promise<void> {
    const sessionId = workspace.state.sessionId
    const projectId = project.value?.projectId
    if (!sessionId || !projectId) {
      coverSummaries.value = []
      return
    }
    try {
      const res = await core('videoCover.get', { sessionId, projectId })
      const items: FilmStructureCoverSummary[] = []
      for (const set of res.sets ?? []) {
        for (const variant of set.variants ?? []) {
          if (!variant.assetId) continue
          items.push({
            setId: set.id,
            variantId: variant.id,
            aspectRatio: variant.ratio,
            assetId: variant.assetId,
            title: set.brief?.title || variant.ratio,
            primary: items.length === 0,
          })
          if (variant.path && !coverUrls.has(variant.assetId)) {
            void core('files.mediaUrl', {
              source: 'project',
              sessionId,
              path: variant.path,
            })
              .then((media) => {
                if (media?.url) coverUrls.set(variant.assetId!, media.url)
              })
              .catch(() => undefined)
          }
        }
      }
      coverSummaries.value = items
    } catch {
      coverSummaries.value = []
    }
  }

  watch(
    [
      () => workspace.state.sessionId,
      () => project.value?.projectId,
      () => props.coverRevision,
    ],
    () => {
      void loadCovers()
    },
    { immediate: true },
  )

  const plannedChapter = computed<ProjectStructureChapter | undefined>(
    (previous) => {
      if (!project.value) return
      const chapter = pendingProcessChapter(project.value, props.process)
      return chapter &&
        previous &&
        JSON.stringify(chapter.scenes) === JSON.stringify(previous.scenes)
        ? previous
        : chapter
    },
  )
  const displayProject = computed(() => {
    const current = project.value
    if (!current) return null
    const chapter = plannedChapter.value
    const display = chapter
      ? {
          ...current,
          structure: {
            ...current.structure,
            chapters: [...(current.structure?.chapters ?? []), chapter],
          },
        }
      : current
    return display
  })
  const resolved = computed(() => {
    const display = displayProject.value
    if (!display) return null
    const timing: StructureTiming = { scenes: [], duration: 0 }
    const tree = resolveFilmStructureTree(display, coverSummaries.value, timing)
    return { tree, timing }
  })
  const tree = computed(() => resolved.value?.tree ?? null)
  const allScenes = computed(
    () => tree.value?.chapters.flatMap((ch) => ch.scenes) ?? [],
  )
  const factResolver =
    shallowRef<Awaited<ReturnType<typeof loadFilmFactResolver>>>()
  onMounted(async () => {
    factResolver.value = await loadFilmFactResolver()
  })
  const facts = computed(() => {
    const timing = resolved.value?.timing
    return timing && project.value && factResolver.value
      ? factResolver.value(project.value, timing.scenes, timing.duration)
      : null
  })
  const editorialResolver =
    shallowRef<Awaited<ReturnType<typeof loadEditorialTreeResolver>>>()
  onMounted(async () => {
    editorialResolver.value = await loadEditorialTreeResolver()
  })
  const editorial = computed(() =>
    displayProject.value &&
    resolved.value &&
    facts.value &&
    editorialResolver.value
      ? editorialResolver.value(displayProject.value, {
          ...resolved.value.tree,
          facts: facts.value,
        })
      : null,
  )
  const editorialScenes = computed(
    () =>
      new Map(
        Object.values(editorial.value?.nodes ?? {})
          .filter((n) => n.type === 'scene')
          .map((n) => [n.target?.sceneId, n]),
      ),
  )
  const actDirections = computed(
    () =>
      new Map(
        Object.values(editorial.value?.nodes ?? {})
          .filter(
            (n) =>
              n.type === 'direction' &&
              n.target?.chapterId &&
              !n.target.sceneId,
          )
          .map((n) => [n.target!.chapterId, n]),
      ),
  )
  // Media grants belong to a session and path. A reopened copy can reuse asset IDs.
  let imageSources = new Map<string, string>()
  watch(
    [() => workspace.state.sessionId, () => project.value?.assets],
    ([sessionId, assets]) => {
      const next = new Map(
        (assets ?? [])
          .filter((a) => a.kind === 'image' && a.path)
          .map((a) => [a.id, JSON.stringify([sessionId, a.path])]),
      )
      for (const [id, key] of imageSources)
        if (next.get(id) !== key) assetThumbUrls.delete(id)
      imageSources = next
      if (!sessionId) return
      for (const asset of assets ?? []) {
        const key = next.get(asset.id)
        if (!key || assetThumbUrls.has(asset.id)) continue
        void core('files.mediaUrl', {
          source: 'project',
          sessionId,
          path: asset.path,
        })
          .then((media) => {
            if (media?.url && imageSources.get(asset.id) === key)
              assetThumbUrls.set(asset.id, media.url)
          })
          .catch(() => undefined)
      }
    },
    { immediate: true },
  )
  const primaryCoverUrl = computed(() => {
    const first = tree.value?.covers[0]
    return first ? (coverUrls.get(first.assetId) ?? null) : null
  })

  return {
    tree,
    allScenes,
    facts,
    editorial,
    editorialScenes,
    actDirections,
    factResolver,
    editorialResolver,
    coverUrls,
    assetThumbUrls,
    treeDiff,
    diffMode,
    activeDiff,
    sceneDiffFor,
    primaryCoverUrl,
  }
}
