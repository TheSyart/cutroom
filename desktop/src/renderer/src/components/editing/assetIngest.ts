import type { Ref } from 'vue'
import type {
  VideoAsset,
  VideoProjectMetadataInput,
  VideoProjectResult,
} from '@emperor/core/editing'
import type {
  EditingWorkspaceDependencies,
  ProjectOrigin,
} from './editingStateTypes'
import type { EditingState } from './projectState'
import type { Replay } from './projectWrites'
import type { createProjectWrites } from './projectWrites'
import { readLocalMediaMetadata } from './mediaMetadata'
import { message } from './editingErrors'

export interface AssetIngestContext {
  state: EditingState
  readOnly: Ref<boolean>
  dependencies: EditingWorkspaceDependencies
  livePosition: { selectedAssetId: string | null }
  offlineLinkedAssets: Ref<VideoAsset[]>
  writes: Pick<
    ReturnType<typeof createProjectWrites>,
    'captureProject' | 'isCurrent' | 'accepts' | 'enqueue' | 'writeRevision'
  >
  write: (
    origin: ProjectOrigin,
    action: (revision: number) => Promise<VideoProjectResult>,
    exact?: boolean,
    stillValid?: () => boolean,
    replay?: Replay,
    readOnlyOperation?: boolean,
  ) => Promise<void>
  applyResult: (result: VideoProjectResult, opening?: boolean) => void
  recordRecent: (result: VideoProjectResult) => void
  pickWorkspace: () => Promise<boolean>
}

function fileBasename(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
}

export function createAssetIngest(ctx: AssetIngestContext) {
  let importJobClearTimer: ReturnType<typeof setTimeout> | null = null

  let activeImportCount = 0

  function clearImportJobTimer(): void {
    if (importJobClearTimer !== null) {
      clearTimeout(importJobClearTimer)
      importJobClearTimer = null
    }
  }

  function scheduleImportJobClear(): void {
    clearImportJobTimer()
    importJobClearTimer = setTimeout(() => {
      importJobClearTimer = null
      if (ctx.state.importJob?.phase === 'done') ctx.state.importJob = null
    }, 3200)
  }

  function dismissImportJob(): void {
    clearImportJobTimer()
    ctx.state.importJob = null
  }

  function applyImportProgress(event: {
    phase: 'copying' | 'finalizing'
    completed: number
    total: number
    currentFile: string
    copiedBytes: number
    totalBytes: number
  }): void {
    clearImportJobTimer()
    const percent =
      event.phase === 'finalizing'
        ? 98
        : event.totalBytes > 0
          ? Math.max(
              2,
              Math.min(
                96,
                Math.round((event.copiedBytes / event.totalBytes) * 96),
              ),
            )
          : event.total > 0
            ? Math.max(
                2,
                Math.min(96, Math.round((event.completed / event.total) * 96)),
              )
            : 0
    ctx.state.importJob = {
      phase: event.phase,
      total: event.total,
      completed: event.completed,
      currentFile: event.currentFile,
      copiedBytes: event.copiedBytes,
      totalBytes: event.totalBytes,
      percent,
      message: '',
    }
  }

  function applyAnalysisProgress(event: {
    assetId: string
    stage: string
    progress: number
  }): void {
    if (ctx.state.importJob?.phase !== 'transcribing') return
    const total = Math.max(1, ctx.state.importJob.total)
    const assetFraction = Math.max(0, Math.min(100, event.progress)) / 100
    const overall = Math.round(
      ((ctx.state.importJob.completed + assetFraction) / total) * 100,
    )
    const assetName =
      ctx.state.project?.assets.find((item) => item.id === event.assetId)
        ?.displayName ?? ctx.state.importJob.currentFile
    ctx.state.importJob = {
      ...ctx.state.importJob,
      currentFile: assetName,
      percent: Math.max(0, Math.min(99, overall)),
    }
  }

  async function importAssets(): Promise<VideoAsset[]> {
    if (ctx.readOnly.value) return []
    if (!ctx.state.project && !(await ctx.pickWorkspace())) return []
    const origin = ctx.writes.captureProject()
    const sourcePaths = await ctx.dependencies.selectMediaFiles()
    if (!sourcePaths.length || !ctx.writes.isCurrent(origin)) return []
    clearImportJobTimer()
    activeImportCount += 1
    ctx.state.importJob = {
      phase: 'copying',
      total: sourcePaths.length,
      completed: 0,
      currentFile: fileBasename(sourcePaths[0] ?? ''),
      copiedBytes: 0,
      totalBytes: 0,
      percent: 4,
      message: '',
    }
    return ctx.writes.enqueue(async () => {
      if (!ctx.writes.isCurrent(origin)) {
        activeImportCount = Math.max(0, activeImportCount - 1)
        return []
      }
      let before = new Set<string>()
      try {
        const result = await ctx.writes.writeRevision(
          origin,
          (expectedRevision) => {
            before = new Set(ctx.state.project!.assets.map((asset) => asset.id))
            return ctx.dependencies.core('videoProject.importAssets', {
              sessionId: origin.sessionId,
              expectedRevision,
              sourcePaths,
            })
          },
          () => true,
        )
        if (!ctx.writes.accepts(origin, result)) return []
        ctx.applyResult(result)
        const assets = result.project.assets.filter(
          (asset) => !before.has(asset.id),
        )
        ctx.livePosition.selectedAssetId =
          assets[0]?.id ?? ctx.livePosition.selectedAssetId
        ctx.state.error = ''
        if (assets.length > 0) {
          ctx.state.importJob = {
            phase: 'probing',
            total: assets.length,
            completed: 0,
            currentFile: assets[0]!.displayName,
            copiedBytes: ctx.state.importJob?.totalBytes ?? 0,
            totalBytes: ctx.state.importJob?.totalBytes ?? 0,
            percent: 0,
            message: '',
          }
        } else {
          ctx.state.importJob = null
        }
        return assets
      } catch (cause) {
        if (ctx.writes.isCurrent(origin)) {
          const text = message(cause)
          ctx.state.error = text
          ctx.state.importJob = {
            phase: 'error',
            total: sourcePaths.length,
            completed: ctx.state.importJob?.completed ?? 0,
            currentFile: ctx.state.importJob?.currentFile ?? '',
            copiedBytes: ctx.state.importJob?.copiedBytes ?? 0,
            totalBytes: ctx.state.importJob?.totalBytes ?? 0,
            percent: 0,
            message: text,
          }
        }
        throw cause
      } finally {
        activeImportCount = Math.max(0, activeImportCount - 1)
      }
    })
  }
  function updateAssetMetadata(
    assetId: string,
    metadata: Pick<VideoProjectMetadataInput, 'duration' | 'width' | 'height'>,
    origin = ctx.writes.captureProject(),
  ): Promise<void> {
    return ctx.write(
      origin,
      (expectedRevision) =>
        ctx.dependencies.core('videoProject.updateAssetMetadata', {
          sessionId: origin.sessionId,
          expectedRevision,
          assetId,
          ...metadata,
        }),
      false,
      undefined,
      (base, latest) =>
        JSON.stringify(base.assets.find((asset) => asset.id === assetId)) ===
        JSON.stringify(latest.assets.find((asset) => asset.id === assetId)),
    )
  }

  async function probeAssets(
    assets: VideoAsset[],
    origin: ProjectOrigin,
    autoTranscribe = false,
  ) {
    const trackJob =
      assets.length > 0 &&
      (autoTranscribe || ctx.state.importJob?.phase === 'probing')
    const readyVideos: VideoAsset[] = []
    for (let index = 0; index < assets.length; index += 1) {
      const asset = assets[index]!
      if (!ctx.writes.isCurrent(origin)) return
      if (trackJob && activeImportCount === 0) {
        ctx.state.importJob = {
          phase: 'probing',
          total: assets.length,
          completed: index,
          currentFile: asset.displayName,
          copiedBytes: ctx.state.importJob?.copiedBytes ?? 0,
          totalBytes: ctx.state.importJob?.totalBytes ?? 0,
          percent: Math.round((index / assets.length) * 100),
          message: '',
        }
      }
      const hasServerMetadata =
        asset.kind !== 'image' &&
        asset.duration !== null &&
        asset.duration > 0 &&
        (asset.kind === 'audio' ||
          (asset.width !== null &&
            asset.width > 0 &&
            asset.height !== null &&
            asset.height > 0))
      if (hasServerMetadata) {
        delete ctx.state.metadataErrors[asset.id]
        readyVideos.push(asset)
        continue
      }
      try {
        const metadata = await readLocalMediaMetadata(origin.sessionId, asset)
        if (
          !ctx.writes.isCurrent(origin) ||
          !ctx.state.project?.assets.some(
            (a) => a.id === asset.id && a.path === asset.path,
          )
        )
          continue
        await updateAssetMetadata(asset.id, metadata, origin)
        if (!ctx.writes.isCurrent(origin)) return
        delete ctx.state.metadataErrors[asset.id]
        if (asset.kind !== 'image') readyVideos.push(asset)
      } catch (cause) {
        if (ctx.writes.isCurrent(origin))
          ctx.state.metadataErrors[asset.id] = message(cause)
      }
    }
    const finishImportJob = () => {
      if (!trackJob || !ctx.writes.isCurrent(origin) || activeImportCount > 0)
        return
      ctx.state.importJob = {
        phase: 'done',
        total: assets.length,
        completed: assets.length,
        currentFile: '',
        copiedBytes: ctx.state.importJob?.totalBytes ?? 0,
        totalBytes: ctx.state.importJob?.totalBytes ?? 0,
        percent: 100,
        message: `已导入 ${assets.length} 个素材`,
      }
      scheduleImportJobClear()
    }
    if (
      !autoTranscribe ||
      !readyVideos.length ||
      !ctx.writes.isCurrent(origin)
    ) {
      finishImportJob()
      return
    }
    const status = await ctx.dependencies
      .core('videoProject.analysisStatus')
      .catch(() => null)
    if (!status?.ready || !status.autoTranscribe) {
      finishImportJob()
      return
    }
    for (let index = 0; index < readyVideos.length; index += 1) {
      const asset = readyVideos[index]!
      if (!ctx.writes.isCurrent(origin)) return
      if (trackJob && activeImportCount === 0) {
        ctx.state.importJob = {
          phase: 'transcribing',
          total: readyVideos.length,
          completed: index,
          currentFile: asset.displayName,
          copiedBytes: ctx.state.importJob?.copiedBytes ?? 0,
          totalBytes: ctx.state.importJob?.totalBytes ?? 0,
          percent: Math.round((index / readyVideos.length) * 100),
          message: '',
        }
      }
      try {
        await ctx.dependencies.core('videoProject.transcribe', {
          sessionId: origin.sessionId,
          assetId: asset.id,
          language: status.language,
        })
      } catch (cause) {
        if (ctx.writes.isCurrent(origin))
          ctx.state.error = `${asset.displayName} 自动转写失败：${message(cause)}`
      }
    }
    finishImportJob()
  }

  function openOfflineRelink(assetId?: string): void {
    if (ctx.readOnly.value) return
    const assetIds = ctx.offlineLinkedAssets.value.map((asset) => asset.id)
    if (!assetIds.length) return
    ctx.state.playing = false
    ctx.state.sourcePlaying = false
    ctx.state.offlineRelink = {
      assetIds,
      selectedId:
        assetId && assetIds.includes(assetId) ? assetId : assetIds[0]!,
    }
  }

  function closeOfflineRelink(): void {
    ctx.state.offlineRelink = null
  }

  async function reconnectOfflineVideos(
    kind: 'file' | 'folder',
    assetIds: readonly string[],
  ): Promise<string[] | undefined> {
    if (ctx.readOnly.value) return
    const origin = ctx.writes.captureProject()
    const request = ctx.state.offlineRelink
    if (!request || !ctx.writes.isCurrent(origin)) return
    const targets = ctx.offlineLinkedAssets.value
      .filter(
        (asset) =>
          request.assetIds.includes(asset.id) && assetIds.includes(asset.id),
      )
      .map((asset) => asset.id)
    if (!targets.length) return []
    if (kind === 'file' && targets.length !== 1)
      throw new Error('请选择一条待链接的原片。')
    const selected =
      kind === 'file'
        ? await ctx.dependencies.selectMediaFiles()
        : [
            await ctx.dependencies.selectDirectory({
              title: '选择存有原片的文件夹',
            }),
          ]
    if (
      !ctx.writes.isCurrent(origin) ||
      ctx.state.offlineRelink !== request ||
      ctx.readOnly.value
    )
      return
    if (selected.length > 1)
      throw new Error('一次只能为选中的素材选择一个原片。')
    const path = selected[0]
    if (!path) return
    return ctx.writes.enqueue(async () => {
      if (
        !ctx.writes.isCurrent(origin) ||
        ctx.state.offlineRelink !== request ||
        ctx.readOnly.value
      )
        return
      const { result, reconnectedAssetIds } = await ctx.writes.writeRevision(
        origin,
        (expectedRevision) =>
          ctx.dependencies.core('videoProject.reconnectLinkedVideos', {
            sessionId: origin.sessionId,
            expectedRevision,
            assetIds: targets,
            selection: { kind, path },
          }),
      )
      if (!ctx.writes.accepts(origin, result)) return
      ctx.applyResult(result)
      ctx.recordRecent(result)
      return reconnectedAssetIds
    })
  }

  async function relinkAsset(assetId: string): Promise<void> {
    if (ctx.readOnly.value) return
    const origin = ctx.writes.captureProject()
    const files = await ctx.dependencies.selectMediaFiles()
    if (!ctx.writes.isCurrent(origin) || !files.length) return
    if (files.length !== 1) {
      ctx.state.error = '请选择一个替换文件。'
      return
    }
    await ctx.write(
      origin,
      (expectedRevision) =>
        ctx.dependencies.core('videoProject.relinkAsset', {
          sessionId: origin.sessionId,
          expectedRevision,
          assetId,
          sourcePath: files[0]!,
        }),
      false,
      undefined,
      (base, latest) =>
        JSON.stringify(base.assets.find((asset) => asset.id === assetId)) ===
        JSON.stringify(latest.assets.find((asset) => asset.id === assetId)),
    )
    const asset = ctx.state.project?.assets.find((item) => item.id === assetId)
    if (
      asset &&
      ctx.writes.isCurrent(origin) &&
      (asset.kind === 'image' || asset.duration === null)
    )
      await probeAssets([asset], origin)
  }

  async function changeLibraryAsset(
    input: { resourceId: string } | { assetId: string },
  ): Promise<void> {
    if (ctx.readOnly.value) throw new Error('请切回当前工程后再修改素材。')
    const origin = ctx.writes.captureProject()
    await ctx.write(
      origin,
      (expectedRevision) => {
        const target = { sessionId: origin.sessionId, expectedRevision }
        return 'resourceId' in input
          ? ctx.dependencies.core('videoProject.addLibraryAsset', {
              ...target,
              resourceId: input.resourceId,
            })
          : ctx.dependencies.core('videoProject.removeLibraryAsset', {
              ...target,
              assetId: input.assetId,
            })
      },
      false,
      undefined,
      () => true,
    )
  }

  async function removeMissingAsset(assetId: string): Promise<void> {
    if (ctx.readOnly.value) return
    const origin = ctx.writes.captureProject()
    const count =
      ctx.state.project?.clips.filter((clip) => clip.assetId === assetId)
        .length ?? 0
    if (
      !(await ctx.dependencies.confirm({
        title: '移除缺失素材？',
        body: `将移除素材记录及引用它的 ${count} 个片段，并清空本工程的撤销记录。`,
        confirmLabel: '移除',
        tone: 'danger',
      }))
    )
      return
    await ctx.write(origin, (expectedRevision) =>
      ctx.dependencies.core('videoProject.removeMissingAsset', {
        sessionId: origin.sessionId,
        expectedRevision,
        assetId,
      }),
    )
  }

  return {
    clearImportJobTimer,
    dismissImportJob,
    applyImportProgress,
    applyAnalysisProgress,
    importAssets,
    updateAssetMetadata,
    probeAssets,
    openOfflineRelink,
    closeOfflineRelink,
    reconnectOfflineVideos,
    relinkAsset,
    changeLibraryAsset,
    removeMissingAsset,
  }
}
