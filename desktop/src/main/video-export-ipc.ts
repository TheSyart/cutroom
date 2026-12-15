import {
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
  type SaveDialogOptions,
} from 'electron'
import * as fsPromises from 'node:fs/promises'
import * as path from 'node:path'
import { type TrustedRendererPolicy } from './trusted-renderer'
import {
  SAVE_DRAW_SOURCE_CHANNEL,
  VIDEO_EXPORT_CANCEL_CHANNEL,
  VIDEO_EXPORT_CHANNEL,
  VIDEO_EXPORT_PROGRESS_CHANNEL,
  VIDEO_EXPORT_REVEAL_CHANNEL,
  matchesVideoExport,
  type VideoExportOptions,
  type VideoExportOwner,
  type VideoExportResponse,
} from '../shared/ipc-contract'
import {
  type DesktopRuntime,
  errMessage,
  brandOutroDirectory,
} from './desktop-runtime'
import { exportMotionFrame, renderPipAssets } from './motion-preview-ipc'

export function registerVideoExportIpc(
  runtime: DesktopRuntime,
  trustedRendererPolicy: TrustedRendererPolicy,
  mainDir: string,
) {
  // Only a catalog ID crosses IPC. The main process owns the bundled
  // contents, and the user chooses the destination in the native dialog.
  ipcMain.handle(SAVE_DRAW_SOURCE_CHANNEL, async (event, id: unknown) => {
    trustedRendererPolicy.authorizeIpc(event)
    if (typeof id !== 'string' || !/^([A-Z][A-Z0-9]{1,9})$/.test(id))
      throw Error('无效的动效编号')
    const { default: sources } = await import('virtual:cutroom-draw-sources')
    if (!Object.hasOwn(sources, id)) throw Error('未找到动效源码')
    const owner = BrowserWindow.fromWebContents(event.sender)
    if (!owner || owner.isDestroyed()) return false
    const result = await dialog.showSaveDialog(owner, {
      title: '保存动效源码',
      defaultPath: id + '.draw.js',
      filters: [{ name: 'JavaScript', extensions: ['js'] }],
      properties: ['createDirectory', 'showOverwriteConfirmation'],
    })
    if (result.canceled || !result.filePath) return false
    if (path.extname(result.filePath).toLowerCase() !== '.js')
      throw Error('文件名须以 .js 结尾')
    await fsPromises.writeFile(
      result.filePath,
      'const params={zoom:1,speed:1};\n' + sources[id],
      'utf8',
    )
    return true
  })
  const videoExports = new Map<
    number,
    { owner: VideoExportOwner; controller: AbortController }
  >()
  const completedVideoExports = new Map<
    string,
    { owner: VideoExportOwner; path: string; audioPath?: string }
  >()

  ipcMain.handle(
    VIDEO_EXPORT_CHANNEL,
    async (event, input: unknown): Promise<VideoExportResponse> => {
      trustedRendererPolicy.authorizeIpc(event)
      const api = runtime.coreApi
      if (!api || !input || typeof input !== 'object')
        return { kind: 'failed', message: '剪辑工作区尚未就绪。' }
      const {
        sessionId,
        projectId,
        runId,
        expectedRevision,
        options: exportOptsRaw,
      } = input as Record<string, unknown>
      if (
        typeof sessionId !== 'string' ||
        !sessionId ||
        sessionId.length > 256 ||
        typeof projectId !== 'string' ||
        !projectId ||
        projectId.length > 128 ||
        typeof runId !== 'string' ||
        !runId ||
        runId.length > 128 ||
        typeof expectedRevision !== 'number' ||
        !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 0
      )
        return { kind: 'failed', message: '导出请求无效，请重新打开工程。' }
      const exportOpts =
        exportOptsRaw && typeof exportOptsRaw === 'object'
          ? (exportOptsRaw as VideoExportOptions)
          : undefined
      const owner = event.sender
      if (videoExports.has(owner.id))
        return { kind: 'failed', message: '此窗口正在导出另一个视频。' }
      const job = new AbortController()
      const abort = () => job.abort()
      const identity = { sessionId, projectId, runId }
      videoExports.set(owner.id, { owner: identity, controller: job })
      owner.once('destroyed', abort)
      const matches = (project: { projectId: string; revision: number }) =>
        project.projectId === projectId && project.revision === expectedRevision
      try {
        const current = await api.videoProject.inspect(sessionId)
        if (!matches(current.project))
          return { kind: 'failed', message: '工程已发生变化，请重新导出。' }
        const usedMissing = new Set(current.missingAssetIds ?? [])
        if (current.project.clips.some((clip) => usedMissing.has(clip.assetId)))
          return {
            kind: 'failed',
            message: '时间线中有离线素材，请先重新定位后再导出。',
          }
        const { ffmpegPath } = await api.videoProject.analysisStatus()
        if (!ffmpegPath)
          return {
            kind: 'failed',
            message: '请先在媒体分析设置中配置 FFmpeg。',
          }
        const baseFilename =
          (typeof exportOpts?.filename === 'string' &&
          exportOpts.filename.trim()
            ? path.basename(exportOpts.filename.trim())
            : current.project.name
          )
            .replace(/[\\/:\0]/g, '_')
            .slice(0, 100) || 'export'
        const exportVideo = exportOpts?.exportVideo !== false
        const exportAudio = exportOpts?.exportAudio === true
        if (!exportVideo && !exportAudio)
          return { kind: 'failed', message: '请至少选择视频导出或音频导出。' }
        if (
          exportOpts?.brandOutro !== undefined &&
          typeof exportOpts.brandOutro !== 'boolean'
        )
          return { kind: 'failed', message: '品牌片尾设置无效。' }
        if (
          exportOpts?.exportSrt !== undefined &&
          typeof exportOpts.exportSrt !== 'boolean'
        )
          return { kind: 'failed', message: '字幕导出设置无效。' }
        const format = exportOpts?.format === 'mov' ? 'mov' : 'mp4'
        const audioFormat =
          exportOpts?.audioFormat === 'wav' || exportOpts?.audioFormat === 'm4a'
            ? exportOpts.audioFormat
            : 'mp3'

        let targetFilePath: string
        if (
          typeof exportOpts?.directory === 'string' &&
          exportOpts.directory.trim() &&
          path.isAbsolute(exportOpts.directory)
        ) {
          const dirReal = await fsPromises.realpath(exportOpts.directory)
          const dirStat = await fsPromises.lstat(dirReal)
          if (!dirStat.isDirectory())
            return { kind: 'failed', message: '导出位置不是有效的文件夹。' }
          const ext = exportVideo ? format : audioFormat
          targetFilePath = path.join(dirReal, `${baseFilename}.${ext}`)
        } else {
          const dialogExt = exportVideo ? format : audioFormat
          const options: SaveDialogOptions = {
            title: exportVideo
              ? `导出 ${dialogExt.toUpperCase()}`
              : `导出 ${dialogExt.toUpperCase()} 音频`,
            defaultPath: path.join(
              current.projectPath,
              `${baseFilename}.${dialogExt}`,
            ),
            filters: [
              {
                name: `${dialogExt.toUpperCase()} 文件`,
                extensions: [dialogExt],
              },
            ],
          }
          const window = BrowserWindow.fromWebContents(owner)
          const target = window
            ? await dialog.showSaveDialog(window, options)
            : await dialog.showSaveDialog(options)
          if (target.canceled || !target.filePath || job.signal.aborted)
            return { kind: 'cancelled' }
          targetFilePath = target.filePath
        }

        // The file chooser can outlive an edit, a handoff or a review batch.
        // Validate the current task at submission, including exports opened outside the studio.
        if (exportVideo) {
          const delivery = await api.director({ kind: 'status', sessionId })
          if (!matches(delivery))
            return { kind: 'failed', message: '工程已发生变化，请重新导出。' }
          if (delivery.deliveryBlock)
            return { kind: 'failed', message: delivery.deliveryBlock }
        }
        const snapshot = await api.videoProject.inspect(sessionId)
        if (!matches(snapshot.project))
          return { kind: 'failed', message: '工程已发生变化，请重新导出。' }
        const task = await api.exportJobs.start(snapshot, 'manual', {
          ffmpegPath,
          destination: targetFilePath,
          recordWorkspaceOutput: true,
          deliveryFolder: exportVideo,
          exportVideo,
          brandOutro: exportOpts?.brandOutro,
          exportSrt: exportOpts?.exportSrt,
          brandOutroDirectory: brandOutroDirectory(mainDir),
          ...(exportOpts?.resolutionPreset
            ? { resolutionPreset: exportOpts.resolutionPreset }
            : {}),
          format,
          ...(exportOpts?.codec ? { codec: exportOpts.codec } : {}),
          ...(exportOpts?.quality ? { quality: exportOpts.quality } : {}),
          ...(exportOpts?.fps ? { fps: exportOpts.fps } : {}),
          ...(exportAudio
            ? {
                audioExport: {
                  enabled: true,
                  format: audioFormat,
                },
              }
            : {}),
          renderMotionFrame: exportMotionFrame,
          renderPipAssets,
          resolveMotionAssets: (scene, signal) =>
            api.videoProject.resolveMotionAssets(
              sessionId,
              snapshot.project,
              scene,
              signal,
            ),
          signal: job.signal,
          onProgress: (percent, meta) => {
            if (!owner.isDestroyed())
              owner.send(VIDEO_EXPORT_PROGRESS_CHANNEL, {
                ...identity,
                percent,
                ...(meta ?? {}),
              })
          },
        })
        const result = await task.done
        completedVideoExports.set(runId, {
          owner: identity,
          path: result.path,
          ...(result.audioPath ? { audioPath: result.audioPath } : {}),
        })
        if (completedVideoExports.size > 32) {
          const oldest = completedVideoExports.keys().next().value
          if (oldest) completedVideoExports.delete(oldest)
        }
        return { kind: 'done', ...result, runId, jobId: task.jobId }
      } catch (error) {
        return job.signal.aborted
          ? { kind: 'cancelled' }
          : { kind: 'failed', message: errMessage(error) }
      } finally {
        owner.removeListener('destroyed', abort)
        videoExports.delete(owner.id)
      }
    },
  )

  ipcMain.handle(VIDEO_EXPORT_CANCEL_CHANNEL, (event, owner: unknown) => {
    trustedRendererPolicy.authorizeIpc(event)
    const job = videoExports.get(event.sender.id)
    if (job && matchesVideoExport(job.owner, owner)) job.controller.abort()
  })

  ipcMain.handle(VIDEO_EXPORT_REVEAL_CHANNEL, (event, owner: unknown) => {
    trustedRendererPolicy.authorizeIpc(event)
    const runId =
      owner &&
      typeof owner === 'object' &&
      typeof (owner as Partial<VideoExportOwner>).runId === 'string'
        ? (owner as VideoExportOwner).runId
        : ''
    const entry = runId ? completedVideoExports.get(runId) : undefined
    if (!entry || !matchesVideoExport(entry.owner, owner))
      return { ok: false, error: '找不到已导出的文件。' }
    shell.showItemInFolder(entry.path)
    return { ok: true }
  })

  return {
    isExportingProject(projectId: string) {
      return [...videoExports.values()].some(
        ({ owner }) => owner.projectId === projectId,
      )
    },
    abortAll() {
      for (const job of videoExports.values()) job.controller.abort()
    },
  }
}
