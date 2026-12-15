import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue'
import { core } from '../../../api/http'
import { openLink } from '../../../api/backend'
import type { EditingWorkspace } from '../editingStore'
import type { DirectorAction, DirectorState } from './directorModel'

export function useDirectorProject(workspace: EditingWorkspace) {
  const snapshot = shallowRef<DirectorState>()
  const busy = ref(''),
    failure = ref('')
  const state = workspace.state
  const locked = computed(
    () =>
      !!busy.value ||
      state.saving ||
      state.loading ||
      snapshot.value?.revision !== state.project?.revision,
  )
  let epoch = 0,
    closed = false
  const labels: Record<DirectorAction['kind'], string> = {
    confirmViewing: '正在记录整片复核',
    status: '正在读取制作源',
    recover: '正在恢复制作源',
    adopt: '正在采用试拍',
    review: '正在准备本机审片',
    pack: '正在收集工程素材',
    verify: '正在检查归档',
    copy: '正在另存副本',
    migrate: '正在迁移工程',
  }

  async function execute(
    action: DirectorAction,
  ): Promise<DirectorState | undefined> {
    const project = state.project,
      sessionId = state.sessionId
    if (!project || closed || busy.value || !sessionId) return
    const revision = project.revision,
      id = ++epoch
    const current = () =>
      !closed &&
      epoch === id &&
      state.sessionId === sessionId &&
      state.project?.projectId === project.projectId
    const isRead = action.kind === 'status'
    if (!isRead && locked.value) {
      failure.value = '工程进度已变化，请刷新后重试。'
      return
    }
    if (!isRead && workspace.readOnly.value) {
      failure.value = '请先切回正式时间线。'
      return
    }
    busy.value = labels[action.kind]
    failure.value = ''
    try {
      const input =
        action.kind === 'status'
          ? { ...action, sessionId }
          : { ...action, sessionId, expectedRevision: revision }
      const result = await core('videoProject.director', input)
      if (!current()) return
      if (result.projectId !== project.projectId)
        throw Error('当前工程已经切换。')
      if (
        action.kind === 'adopt' ||
        result.revision !== state.project?.revision
      )
        await workspace.refreshFromDisk(sessionId)
      if (!current()) return
      if (result.revision !== state.project?.revision)
        throw Error('工程已在其他位置更新，请刷新。')
      snapshot.value = result
      return result
    } catch (e) {
      if (current()) failure.value = e instanceof Error ? e.message : String(e)
    } finally {
      if (current()) busy.value = ''
    }
  }
  async function refresh() {
    return execute({ kind: 'status' })
  }
  async function review(ids?: string[]) {
    const result = await execute({
      kind: 'review',
      ...(ids ? { pilotIds: ids } : {}),
    })
    if (!result) return
    try {
      if (!result.url) throw Error('未获得本机审片地址。')
      const url = new URL(result.url)
      if (
        url.protocol !== 'http:' ||
        url.hostname !== '127.0.0.1' ||
        !url.port ||
        !/^\/r\/[A-Za-z0-9_-]+\/$/.test(url.pathname) ||
        url.search ||
        !/^#[a-f0-9-]{36}$/i.test(url.hash) ||
        url.username ||
        url.password
      )
        throw Error('审片地址无效，请重新生成。')
      await openLink(url.href)
    } catch (e) {
      failure.value = e instanceof Error ? e.message : String(e)
    }
  }
  async function history(redo = false) {
    if (locked.value || workspace.readOnly.value) return
    busy.value = redo ? '正在恢复操作' : '正在撤销操作'
    try {
      await (redo ? workspace.redo() : workspace.undo())
    } catch (e) {
      failure.value = e instanceof Error ? e.message : String(e)
      return
    } finally {
      busy.value = ''
    }
    await refresh()
  }
  // Refresh only on a real revision change or after returning from the review browser.
  watch(
    () => state.project?.revision,
    (rev) => {
      if (rev !== undefined && !busy.value && rev !== snapshot.value?.revision)
        void refresh()
    },
    { immediate: true },
  )
  function focus() {
    if (!busy.value) void refresh()
  }
  window.addEventListener('focus', focus)
  onBeforeUnmount(() => {
    closed = true
    epoch++
    window.removeEventListener('focus', focus)
  })
  return { snapshot, locked, busy, failure, execute, review, history, refresh }
}
