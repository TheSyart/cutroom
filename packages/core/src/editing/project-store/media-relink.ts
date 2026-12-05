import { importedFileOrigin } from '../../media-gen/video-receipts'
import { trimMainCamerasToProgram } from '../camera-retime'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { copyFile, symlink, unlink } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { promisify } from 'node:util'
import { findExecutable } from '../analysis/paths'
import {
  fingerprintLinkedVideo,
  matchLinkedVideoSources,
  resolveLinkedVideo,
} from '../linked-media'
import {
  type VideoAsset,
  type VideoProject,
  type VideoProjectMetadataInput,
  type VideoProjectReconnectInput,
  type VideoProjectResult,
  type VideoProjectRelinkInput,
  type VideoProjectRemoveMissingAssetInput,
} from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

const runFile = promisify(execFile)

export class ProjectAssetRelinking {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'history' | 'imported' | 'options' | 'playback' | 'repository'
    >,
  ) {}
  async reconnectLinkedVideos(
    input: VideoProjectReconnectInput & {
      source?: 'agent-edit' | 'user-ui'
      signal?: AbortSignal
      allowPath?: (path: string) => Promise<boolean>
    },
  ): Promise<{ result: VideoProjectResult; reconnectedAssetIds: string[] }> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      const missing = new Set(this.services.repository.missingAssetIds(current))
      const requested = new Set(input.assetIds)
      const targets = current.assets.filter(
        (asset) =>
          asset.linkedSource &&
          !asset.libraryResourceId &&
          missing.has(asset.id) &&
          requested.has(asset.id),
      )
      const readback = (
        project: VideoProject,
        reconnectedAssetIds: string[] = [],
      ) => ({
        result: this.services.history.result(root, input.sessionId, project),
        reconnectedAssetIds,
      })
      if (!targets.length) return readback(current)
      const matches = await matchLinkedVideoSources(
        targets,
        input.selection,
        input,
      )
      if (!matches.size) return readback(current)

      const next = structuredClone(current)
      const offlineIds = new Set(targets.map((asset) => asset.id))
      const reconnected: VideoAsset[] = []
      for (const asset of next.assets) {
        if (!asset.linkedSource || !offlineIds.has(asset.id)) continue
        const source = matches.get(asset.linkedSource.sha256)
        if (!source) continue
        asset.linkedSource = source
        reconnected.push(asset)
      }
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        { source: input.source ?? 'user-ui', summary: '重新连接视频原片' },
        input.signal,
        undefined,
        async (recordRollback) => {
          await this.services.files.ensureDirectory(root, 'assets')
          for (const asset of reconnected) {
            input.signal?.throwIfAborted()
            recordRollback(
              await this.services.imported.replaceVideoLink(
                root,
                asset,
                asset.linkedSource!.path,
              ),
            )
            if (!(await resolveLinkedVideo(root, asset)))
              error('选中的视频原片已发生变化，请重新选择。', 'invalid_import')
          }
        },
      )
      this.services.history.history(root, current).revision = saved.revision
      this.services.playback.warmPlaybackProxies(root, reconnected)
      return readback(
        saved,
        reconnected.map((asset) => asset.id),
      )
    })
  }

  async relinkAsset(
    input: VideoProjectRelinkInput,
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      this.assertMissing(current, input.assetId)
      const next = structuredClone(current)
      const asset = next.assets.find((item) => item.id === input.assetId)!
      if (asset.libraryResourceId)
        error('请在资源库恢复该原件。', 'resource_original_unavailable')
      const source = await this.services.imported.importSource(input.sourcePath)
      if (source.kind !== asset.kind)
        error('替换文件的素材类型不匹配。', 'invalid_import')
      await this.services.files.ensureDirectory(root, 'assets')
      const linkedSource =
        source.kind === 'video'
          ? await fingerprintLinkedVideo(source.canonicalPath)
          : undefined
      if (linkedSource && linkedSource.sha256 === asset.linkedSource?.sha256) {
        const rollback = await this.services.imported.replaceVideoLink(
          root,
          asset,
          linkedSource.path,
        )
        asset.linkedSource = linkedSource
        let saved: VideoProject
        try {
          saved = await this.services.repository.saveNext(root, current, next, {
            source: 'user-ui',
            summary: '重新连接视频原片',
          })
        } catch (cause) {
          await rollback().catch(() => undefined)
          throw cause
        }
        this.services.history.history(root, current).revision = saved.revision
        this.services.playback.warmPlaybackProxies(root, [asset])
        return this.services.history.result(root, input.sessionId, saved)
      }
      const path = `assets/${randomUUID()}${source.extension}`
      const destination = this.services.files.assetPath(root, path)
      if (linkedSource) await symlink(linkedSource.path, destination, 'file')
      else
        await copyFile(
          source.canonicalPath,
          destination,
          constants.COPYFILE_EXCL,
        )
      let saved: VideoProject
      try {
        if (asset.kind !== 'image') {
          const history = this.services.history.history(root, current)
          let requiredEnd = 0
          for (const version of [current, ...history.undo, ...history.redo]) {
            if ('settings' in version) continue
            for (const clip of version.clips)
              if (clip.assetId === asset.id)
                requiredEnd = Math.max(requiredEnd, clip.sourceOut)
          }
          if (requiredEnd > 0) {
            const metadata = await this.probeReplacementVideo(
              linkedSource?.path ?? destination,
              asset.kind,
            )
            if (metadata.duration + 1e-6 < requiredEnd)
              error(
                '替换视频太短，无法覆盖当前片段及可撤销编辑所需的源区间。',
                'replacement_too_short',
              )
            Object.assign(asset, metadata)
          } else {
            asset.duration = null
            asset.width = null
            asset.height = null
          }
        }
        asset.path = path
        asset.origin = await importedFileOrigin(
          this.services.options.stateRoot,
          linkedSource,
        )
        delete asset.generation
        delete asset.hasAudio
        if (linkedSource) asset.linkedSource = linkedSource
        asset.displayName = basename(source.canonicalPath)
        saved = await this.services.repository.saveNext(root, current, next, {
          source: 'user-ui',
          summary: '重新定位素材',
        })
      } catch (cause) {
        await unlink(destination).catch(() => undefined)
        throw cause
      }
      this.services.history.history(root, current).revision = saved.revision
      return this.services.history.result(root, input.sessionId, saved)
    })
  }

  private async probeReplacementVideo(
    path: string,
    kind: VideoAsset['kind'],
  ): Promise<{
    duration: number
    width: number | null
    height: number | null
  }> {
    const ffmpeg = (await this.services.options.analysis?.status())?.ffmpegPath
    const ffprobe = findExecutable(
      'ffprobe',
      ffmpeg ? resolve(dirname(ffmpeg), 'ffprobe') : undefined,
    )
    if (!ffprobe)
      error(
        '重新定位时间线中的视频需要 ffprobe 来验证素材时长。',
        'ffprobe_missing',
      )
    try {
      const { stdout } = await runFile(
        ffprobe,
        [
          '-v',
          'error',
          '-protocol_whitelist',
          'file,pipe',
          '-select_streams',
          kind === 'audio' ? 'a:0' : 'v:0',
          '-show_entries',
          'stream=index,width,height:format=duration',
          '-of',
          'json',
          path,
        ],
        { timeout: 15_000, maxBuffer: 65_536 },
      )
      const media = JSON.parse(stdout) as {
        streams?: Array<{ width?: number; height?: number }>
        format?: { duration?: string }
      }
      const stream = media.streams?.[0]
      const duration = Number(media.format?.duration)
      if (
        !stream ||
        (kind !== 'audio' && (!stream.width || !stream.height)) ||
        !Number.isFinite(duration) ||
        duration <= 0
      )
        error('替换文件没有有效的视频信息。', 'invalid_import')
      return {
        duration,
        width: stream.width ?? null,
        height: stream.height ?? null,
      }
    } catch {
      error(
        '无法读取替换文件的视频信息，请选择可播放的视频。',
        'invalid_import',
      )
    }
  }

  async removeMissingAsset(
    input: VideoProjectRemoveMissingAssetInput,
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      this.assertMissing(current, input.assetId)
      const next = structuredClone(current)
      next.assets = next.assets.filter((item) => item.id !== input.assetId)
      next.clips = next.clips.filter((item) => item.assetId !== input.assetId)
      const remainingClips = new Set(next.clips.map((clip) => clip.id))
      if (
        next.referencePlan &&
        (!next.assets.some(
          (a) => a.path === next.referencePlan!.referencePath,
        ) ||
          next.referencePlan.targetScope.clipIds?.some(
            (id) => !remainingClips.has(id),
          ))
      )
        delete next.referencePlan
      for (const scene of next.motionScenes ?? [])
        if (scene.anchor && !remainingClips.has(scene.anchor.clipId))
          scene.anchor.status = 'lost'
      trimMainCamerasToProgram(next)
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        {
          source: 'user-ui',
          summary: '移除缺失素材',
        },
      )
      this.services.history.forget(root)
      return this.services.history.result(root, input.sessionId, saved)
    })
  }

  private assertMissing(project: VideoProject, assetId: string): void {
    if (!project.assets.some((asset) => asset.id === assetId))
      error('找不到这个素材。', 'asset_not_found')
    if (!this.services.repository.missingAssetIds(project)?.includes(assetId))
      error('素材文件仍然存在。', 'asset_not_missing')
  }

  async updateAssetMetadata(
    input: VideoProjectMetadataInput,
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      const next = structuredClone(current)
      const asset = next.assets.find((item) => item.id === input.assetId)
      if (!asset) error('找不到这个素材。', 'asset_not_found')
      if (asset.kind === 'image' && input.duration !== null)
        error('图片素材没有媒体时长。', 'invalid_metadata')
      asset.duration = input.duration
      asset.width = input.width
      asset.height = input.height
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        {
          source: 'user-ui',
          summary: '更新素材信息',
        },
      )
      this.services.history.history(root, current).revision = saved.revision
      return this.services.history.result(root, input.sessionId, saved)
    })
  }
}
