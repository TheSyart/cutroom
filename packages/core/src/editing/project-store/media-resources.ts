import { libraryAssetInUse } from '../generation-location'
import { createHash, randomUUID } from 'node:crypto'
import { constants, createReadStream } from 'node:fs'
import {
  copyFile,
  link,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  stat,
  unlink,
} from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
  imageDimensions,
  referenceImageMediaType,
} from '../../attachments/image-dimensions'
import { withPersistenceLock } from '../../store/persistence/io'
import { probeMedia, runMedia, streamInput } from '../analysis/media-process'
import { PROJECT_PRIVATE_DIR } from '../project-layout'
import {
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  readProjectCoverFile,
  readProjectManifest,
  writeProjectManifest,
  type ProjectCoverMeta,
} from '../project-manifest'
import { validLibraryAssetLink } from '../linked-media'
import {
  type VideoAsset,
  type VideoProjectResult,
  type VideoProjectRevisionInput,
} from '../types'
import { type ProjectManifestFile } from './manifest-format'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectResources {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      | 'analysis'
      | 'files'
      | 'history'
      | 'manifests'
      | 'playback'
      | 'repository'
      | 'workspace'
    >,
  ) {}
  async addLibraryAsset(
    input: VideoProjectRevisionInput & {
      resourceId: string
      generation?: VideoAsset['generation']
      source?: 'agent-edit' | 'user-ui'
    },
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      if (
        current.assets.some(
          (item) => item.libraryResourceId === input.resourceId,
        )
      )
        return this.services.history.result(root, input.sessionId, current)
      const library = this.services.files.requireResourceLibrary()
      const entry = library.get(input.resourceId)
      const original = await realpath(await library.originalPath(entry.id))
      const source =
        entry.sources.find((item) => item.projectId === current.projectId) ??
        entry.sources[0]
      const assetKind: VideoAsset['kind'] =
        entry.kind === 'voice' ? 'audio' : entry.kind
      const asset: VideoAsset = {
        id:
          source?.projectId === current.projectId &&
          source.assetId.length <= 128 &&
          !current.assets.some((a) => a.id === source.assetId)
            ? source.assetId
            : randomUUID(),
        kind: assetKind,
        displayName: entry.name.slice(0, 512),
        libraryResourceId: entry.id,
        path: 'assets/library-' + entry.id + entry.extension,
        linkedSource: { path: original, sha256: entry.id },
        ...(entry.kind === 'image' &&
          input.generation && { generation: input.generation }),
        origin: {
          kind: 'generated',
          provider: source?.provider?.slice(0, 128) ?? 'resource-library',
          operation: 'resourceLibrary',
          sha256: entry.id,
          ...(source?.model && { model: source.model.slice(0, 128) }),
          ...(source?.receiptId && {
            receiptId: source.receiptId.slice(0, 128),
          }),
        },
        duration: null,
        width: null,
        height: null,
      }
      if (!validLibraryAssetLink(asset))
        error('资源类型或原件路径不受支持。', 'unsupported_media')
      if (entry.kind === 'image') {
        const size = imageDimensions(await readFile(original))
        asset.width = size?.width ?? null
        asset.height = size?.height ?? null
      } else {
        const ffmpeg = await this.services.playback.resolveFfmpegPath()
        if (!ffmpeg) error('读取资源时长需要 FFmpeg。', 'ffmpeg_missing')
        const media = await probeMedia(ffmpeg, original)
        const probeKey = assetKind === 'video' ? 'video' : 'audio'
        if (!media[probeKey] || !media.duration)
          error('资源原件没有对应的可播放轨道。', 'unsupported_media')
        asset.duration = media.duration
        asset.width = media.video?.width ?? null
        asset.height = media.video?.height ?? null
        asset.hasAudio = Boolean(media.audio)
      }
      const history = this.services.history.history(root, current)
      const next = { ...current, assets: [...current.assets, asset] }
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        {
          source: input.source ?? 'user-ui',
          summary: '从资源库添加素材',
          generatedAssetId: asset.id,
        },
      )
      this.services.history.pushUndo(history, current, saved.revision)
      return this.services.history.result(root, input.sessionId, saved)
    })
  }

  async removeLibraryAsset(
    input: VideoProjectRevisionInput & {
      assetId: string
      source?: 'agent-edit' | 'user-ui'
    },
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      this.services.repository.assertRevision(current, input.expectedRevision)
      if (
        !current.assets.find((asset) => asset.id === input.assetId)
          ?.libraryResourceId
      )
        error('找不到这项工程资源引用。', 'asset_not_found')
      if (libraryAssetInUse(current, input.assetId))
        error('请先移除使用这项素材的片段或动效。', 'asset_in_use')
      const history = this.services.history.history(root, current)
      const next = {
        ...current,
        assets: current.assets.filter((asset) => asset.id !== input.assetId),
      }
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        {
          source: input.source ?? 'user-ui',
          summary: '移除资源库素材引用',
          removedLibraryAssetId: input.assetId,
        },
      )
      this.services.history.pushUndo(history, current, saved.revision)
      return this.services.history.result(root, input.sessionId, saved)
    })
  }

  async setGeneratedProjectCover(input: {
    sessionId: string
    projectId: string
    assetId: string
  }): Promise<ProjectCoverMeta> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const project = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      if (project.projectId !== input.projectId)
        error('封面工程已切换。', 'revision_conflict')
      const asset = project.assets.find(
        (item) => item.id === input.assetId && item.generation?.cover,
      )
      if (
        !asset ||
        !(await this.services.files.assertAssetContained(root, asset.path))
      )
        error('找不到这张封面原图。', 'asset_missing')
      const ffmpeg = await this.services.playback.resolveFfmpegPath()
      if (!ffmpeg) error('工程缩略图需要 FFmpeg。', 'ffmpeg_missing')
      await this.services.files.ensureDirectory(root, PROJECT_PRIVATE_DIR)
      const target = join(root, PROJECT_COVER_FILE)
      const temp = join(
        root,
        PROJECT_PRIVATE_DIR,
        '.cover-' + randomUUID() + '.jpg',
      )
      const backup = temp + '.previous'
      const sourceSnapshot = temp + '.source.png'
      try {
        await copyFile(
          this.services.files.assetPath(root, asset.path),
          sourceSnapshot,
          constants.COPYFILE_EXCL,
        )
        const expected = asset.generation?.cover?.pngSha256
        if (expected) {
          const hash = createHash('sha256')
          for await (const chunk of createReadStream(sourceSnapshot))
            hash.update(chunk)
          if (hash.digest('hex') !== expected)
            error(
              '封面原图内容已变化，请重新选择版本。',
              'cover_original_changed',
            )
        }
        await runMedia(
          ffmpeg,
          [
            '-nostdin',
            '-v',
            'error',
            '-xerror',
            ...streamInput(sourceSnapshot),
            '-map',
            '0:V:0',
            '-map_metadata',
            '-1',
            '-vf',
            "scale='min(960,iw)':'min(960,ih)':force_original_aspect_ratio=decrease",
            '-frames:v',
            '1',
            '-q:v',
            '2',
            '-update',
            '1',
            temp,
          ],
          { timeoutMs: 15_000 },
        )
        const cover: ProjectCoverMeta = {
          mode: 'custom',
          file: PROJECT_COVER_FILE,
          assetId: asset.id,
        }
        const manifest = await this.services.manifests.syncProjectManifest(
          root,
          project,
          {
            manifestFile: basename(
              this.services.repository.manifestPath(project),
            ) as ProjectManifestFile,
          },
        )
        return await withPersistenceLock(
          join(root, PROJECT_MANIFEST_FILE),
          async () => {
            const latest = await readProjectManifest(root)
            if (
              !latest ||
              latest.projectId !== manifest.projectId ||
              (await this.services.files.rootForSession(input.sessionId)) !==
                root
            )
              error('封面工程已切换。', 'revision_conflict')
            const previous = await readProjectCoverFile(root)
            if (previous) await link(previous, backup)
            await rename(temp, target)
            try {
              await writeProjectManifest(root, { ...latest, cover })
            } catch (cause) {
              if (previous) await rename(backup, target)
              else await unlink(target)
              throw cause
            }
            return cover
          },
        )
      } finally {
        await Promise.all(
          [sourceSnapshot, temp, backup].map((file) =>
            rm(file, { force: true }),
          ),
        )
      }
    })
  }

  async imageGenerationStaging(
    sessionId: string,
    expected: { projectPath: string; projectId: string },
  ) {
    const root = await this.services.files.rootForSession(sessionId)
    return this.services.repository.serialized(root, async () => {
      const project = await this.services.repository.readBoundProject(
        root,
        sessionId,
      )
      if (
        root !== expected.projectPath ||
        project.projectId !== expected.projectId
      )
        error('生图工程已切换。', 'revision_conflict')
      await this.services.files.ensureDirectory(
        root,
        PROJECT_PRIVATE_DIR + '/image-gen-staging',
      )
      return mkdtemp(
        join(root, PROJECT_PRIVATE_DIR, 'image-gen-staging', 'job-'),
      )
    })
  }

  async imageReference(
    snapshot: VideoProjectResult,
    ref: { assetId: string; time?: number },
    signal?: AbortSignal,
  ): Promise<{
    bytes: Buffer
    mediaType: NonNullable<ReturnType<typeof referenceImageMediaType>>
  }> {
    signal?.throwIfAborted()
    const current = await this.services.workspace.inspect(snapshot.sessionId)
    const original = snapshot.project.assets.find((a) => a.id === ref.assetId)
    const asset = current.project.assets.find((a) => a.id === ref.assetId)
    if (
      current.projectPath !== snapshot.projectPath ||
      current.project.projectId !== snapshot.project.projectId ||
      !asset ||
      !original ||
      asset.path !== original.path
    )
      error('参考素材已变化或不在此工程。', 'image_reference_changed')
    if (asset.kind === 'video') {
      const time = ref.time ?? 0
      if (asset.duration !== null && time >= asset.duration)
        error('参考帧超出视频时长。', 'invalid_image_reference')
      const { frames } = await this.services.analysis.inspectFrames({
        sessionId: current.sessionId,
        assetId: asset.id,
        times: [time],
        signal,
        expected: {
          projectId: current.project.projectId,
          revision: current.project.revision,
          projectPath: current.projectPath,
        },
      })
      const frame = frames[0]
      if (!frame) error('未能提取视频参考帧。', 'invalid_image_reference')
      return { bytes: frame.bytes, mediaType: 'image/jpeg' as const }
    }
    if (asset.kind !== 'image' || ref.time !== undefined)
      error('参考图仅支持工程图片或视频源时间点。', 'invalid_image_reference')
    const path = await this.services.files.resolveAssetFile(
      current.projectPath,
      asset,
    )
    if (!path) error('参考图已缺失。', 'asset_missing')
    if ((await stat(path)).size > 16 * 1024 * 1024)
      error('单张参考图不能超过 16 MB。', 'invalid_image_reference')
    const bytes = await readFile(path, { signal })
    const coverHash = asset.generation?.cover?.pngSha256
    if (
      coverHash &&
      createHash('sha256').update(bytes).digest('hex') !== coverHash
    )
      error(
        '历史封面原图内容已变化，请恢复原图或选择其他版本。',
        'cover_original_changed',
      )
    const mediaType = referenceImageMediaType(bytes)
    if (
      bytes.length > 16 * 1024 * 1024 ||
      !mediaType ||
      !imageDimensions(bytes)
    )
      error(
        '参考图片须为 16 MB 以内的有效 PNG、JPEG 或 WebP。',
        'invalid_image_reference',
      )
    return { bytes, mediaType }
  }
}
