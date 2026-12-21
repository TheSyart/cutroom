import { importedFileOrigin } from '../../media-gen/video-receipts'
import { createHash, randomUUID } from 'node:crypto'
import { constants, createReadStream, createWriteStream } from 'node:fs'
import {
  copyFile,
  link,
  readFile,
  writeFile,
  readlink,
  realpath,
  rename,
  stat,
  symlink,
  unlink,
} from 'node:fs/promises'
import { basename, extname, isAbsolute, relative } from 'node:path'
import {
  imageDimensions,
  referenceImageMediaType,
} from '../../attachments/image-dimensions'
import { writeJsonAtomic } from '../../store/atomic-json'
import { probeMedia } from '../analysis/media-process'
import { findExecutable } from '../analysis/paths'
import { PROJECT_PRIVATE_DIR } from '../project-layout'
import {
  fingerprintLinkedVideo,
  isLinkedVideoSource,
  isMissingFile,
} from '../linked-media'
import {
  type VideoAsset,
  type VideoProjectImportInput,
  type VideoProjectResult,
} from '../types'
import { type VideoProjectImportProgress } from './contracts'
import { error } from './errors'
import { shortenNarrationPauses } from '../narration-pauses'
import type { PauseRequest } from '../narration-take'

import type { ProjectStorePorts } from './ports'

export class ProjectAssetImports {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'history' | 'options' | 'playback' | 'repository'
    >,
  ) {}
  /** Local derivation only. The original remains in the project and on any existing clips. */
  async deriveNarrationTake(input: {
    sessionId: string
    projectId: string
    projectPath: string
    expectedRevision: number
    text: string
    request: PauseRequest
    displayName?: string
    signal?: AbortSignal
  }) {
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    if (root !== input.projectPath || project.projectId !== input.projectId)
      error('配音工程已切换。', 'revision_conflict')
    this.services.repository.assertRevision(project, input.expectedRevision)
    const original = project.assets.find((a) => a.id === input.request.assetId)
    if (
      !original ||
      original.kind !== 'audio' ||
      original.origin?.kind !== 'generated' ||
      original.origin.operation !== 'synthesizeSpeech' ||
      original.linkedSource ||
      original.libraryResourceId
    )
      error('仅支持工程内合成的旁白。', 'invalid_generated_audio')
    const path = await this.services.files.resolveAssetFile(root, original)
    if (!path || (await stat(path)).size > 128 * 1024 * 1024)
      error(
        '找不到可处理的本地配音，或单段大于 128 MiB。',
        'invalid_generated_audio',
      )
    const data = shortenNarrationPauses(
      original,
      input.text,
      input.request,
      await readFile(path, { signal: input.signal }),
    )
    const id = randomUUID()
    const dir = PROJECT_PRIVATE_DIR + '/voice-staging'
    await this.services.files.ensureDirectory(root, dir)
    const stage = this.services.files.assetPath(root, dir + '/' + id + '.wav')
    try {
      await writeFile(stage, data.wav, {
        flag: 'wx',
        mode: 0o600,
        signal: input.signal,
      })
      const result = await this.importAssets({
        sessionId: input.sessionId,
        expectedRevision: input.expectedRevision,
        source: 'agent-edit',
        sourcePaths: [stage],
        signal: input.signal,
        generatedSound: {
          id,
          projectPath: root,
          projectId: project.projectId,
          displayName:
            input.displayName ??
            original.displayName.slice(0, 140) + ' · 调整停顿',
          duration: data.duration,
          narrationTake: data.narrationTake,
          origin: {
            kind: 'generated',
            operation: 'synthesizeSpeech',
            provider: original.origin.provider,
            model: original.origin.model,
          },
        },
      })
      return { ...result, assetId: id }
    } finally {
      await unlink(stage).catch(() => {})
    }
  }

  async importAssets(
    input: VideoProjectImportInput & {
      source?: 'agent-edit' | 'user-ui'
      signal?: AbortSignal
      generatedSound?: {
        id: string
        projectId: string
        projectPath: string
        displayName: string
        duration: number
        narrationTake?: VideoAsset['narrationTake']
        origin: Extract<
          NonNullable<VideoAsset['origin']>,
          { kind: 'generated' }
        >
      }
      generated?: {
        id: string
        metadata: NonNullable<VideoAsset['generation']>
        projectPath: string
        projectId: string
        signal?: AbortSignal
      }
    },
  ): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      if (input.expectedRevision !== undefined)
        this.services.repository.assertRevision(current, input.expectedRevision)
      const sound = input.generatedSound
      if (
        sound &&
        (root !== sound.projectPath || current.projectId !== sound.projectId)
      )
        error('生成音效时工程已切换。', 'revision_conflict')
      if (
        sound &&
        (input.sourcePaths.length !== 1 ||
          extname(input.sourcePaths[0]!).toLowerCase() !== '.wav')
      )
        error('音效需要一个 WAV 文件。', 'invalid_generated_audio')
      if (input.generated) {
        const { id, projectPath, projectId, signal } = input.generated
        if (root !== projectPath || projectId !== current.projectId)
          error('生图工程已切换。', 'revision_conflict')
        signal?.throwIfAborted()
        const source = input.sourcePaths[0]!
        const staged = relative(root, source)
        if (
          !staged.startsWith(PROJECT_PRIVATE_DIR + '/image-gen-staging/') ||
          !(await this.services.files.assertAssetContained(root, staged))
        )
          error('生图暂存文件无效。', 'invalid_generated_image')
        const bytes = await readFile(source, { signal })
        const metadata = input.generated.metadata.cover
          ? {
              ...input.generated.metadata,
              cover: {
                ...input.generated.metadata.cover,
                pngSha256: createHash('sha256').update(bytes).digest('hex'),
              },
            }
          : input.generated.metadata
        const size = imageDimensions(bytes)
        if (!size || referenceImageMediaType(bytes) !== 'image/png')
          error('生图结果不是有效 PNG。', 'invalid_generated_image')
        await this.services.files.ensureDirectory(root, 'assets/generated')
        const slug =
          metadata.prompt
            .replace(/[^\p{L}\p{N}]+/gu, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 36) || 'image'
        const stamp = metadata.createdAt
          .replace(/[-:]/g, '')
          .replace('T', '-')
          .slice(0, 15)
        const path =
          'assets/generated/' + stamp + '-' + slug + '-' + id + '.png'
        const target = this.services.files.assetPath(root, path)
        const sidecar = target.slice(0, -4) + '.meta.json'
        const asset: VideoAsset = {
          id,
          kind: 'image',
          displayName: slug + '.png',
          path,
          ...size,
          duration: null,
          generation: metadata,
        }
        await link(source, target)
        try {
          await writeJsonAtomic(
            sidecar,
            { ...metadata, assetId: id, path, ...size },
            { signal },
          )
          const next = { ...current, assets: [...current.assets, asset] }
          const saved = await this.services.repository.saveNext(
            root,
            current,
            next,
            {
              source: input.source ?? 'user-ui',
              summary: '登记生成图片 ' + asset.displayName,
              generatedAssetId: asset.id,
            },
            signal,
          )
          this.services.history.history(root, current).revision = saved.revision
          return this.services.history.result(root, input.sessionId, saved)
        } catch (cause) {
          await Promise.all(
            [unlink(target), unlink(sidecar)].map((p) =>
              p.catch(() => undefined),
            ),
          )
          throw cause
        }
      }
      await this.services.files.ensureDirectory(root, 'assets')
      const sources = await Promise.all(
        input.sourcePaths.map((sourcePath) => this.importSource(sourcePath)),
      )
      const importId = randomUUID()
      const total = sources.length
      const totalBytes = sources.reduce((sum, item) => sum + item.size, 0)
      let copiedBytes = 0
      const emitProgress = (
        phase: VideoProjectImportProgress['phase'],
        completed: number,
        currentFile: string,
        bytes: number,
      ) => {
        this.services.options.onImportProgress?.({
          sessionId: input.sessionId,
          importId,
          phase,
          completed,
          total,
          currentFile,
          copiedBytes: Math.min(totalBytes, bytes),
          totalBytes,
        })
      }
      if (total > 0) {
        emitProgress('copying', 0, basename(sources[0]!.canonicalPath), 0)
      }
      const rollback: Array<() => Promise<void>> = []
      try {
        const ffmpeg =
          typeof this.services.options.analysis?.status === 'function'
            ? (await this.services.options.analysis.status()).ffmpegPath
            : findExecutable('ffmpeg')
        const next = structuredClone(current)
        const offline = new Set(
          this.services.repository.missingAssetIds(current) ?? [],
        )
        const assets: VideoAsset[] = []
        for (let index = 0; index < sources.length; index += 1) {
          input.signal?.throwIfAborted()
          const source = sources[index]!
          const displayName = basename(source.canonicalPath)
          const fileStartBytes = copiedBytes
          emitProgress('copying', index, displayName, fileStartBytes)
          const progress = (bytes: number) =>
            emitProgress('copying', index, displayName, fileStartBytes + bytes)
          const linkedSource =
            source.kind === 'video'
              ? await fingerprintLinkedVideo(source.canonicalPath, {
                  signal: input.signal,
                  progress,
                })
              : undefined
          const matches = linkedSource
            ? next.assets.filter(
                (asset) =>
                  !asset.libraryResourceId &&
                  offline.has(asset.id) &&
                  asset.linkedSource?.sha256 === linkedSource.sha256,
              )
            : []
          if (linkedSource && matches.length) {
            for (const asset of matches) {
              rollback.push(
                await this.replaceVideoLink(root, asset, linkedSource.path),
              )
              asset.linkedSource = linkedSource
              offline.delete(asset.id)
              assets.push(asset)
            }
            copiedBytes += source.size
            emitProgress('copying', index + 1, displayName, copiedBytes)
            continue
          }
          const id = sound?.id ?? randomUUID()
          const path = `assets/${id}${source.extension}`
          const destination = this.services.files.assetPath(root, path)
          if (linkedSource) {
            await symlink(linkedSource.path, destination, 'file')
          } else {
            await this.copyAssetFile(
              source.canonicalPath,
              destination,
              progress,
            )
          }
          copiedBytes = fileStartBytes + source.size
          rollback.push(() => unlink(destination))
          let duration: number | null = null
          let width: number | null = null
          let height: number | null = null
          let hasAudio: boolean | undefined
          if (source.kind === 'image') {
            const bytes = await readFile(destination).catch(() => null)
            const size = bytes ? imageDimensions(bytes) : null
            if (size) {
              width = size.width
              height = size.height
            }
          } else if (ffmpeg) {
            const probed = await probeMedia(
              ffmpeg,
              linkedSource?.path ?? destination,
            ).catch(() => null)
            if (probed && source.kind === 'video')
              hasAudio = Boolean(probed.audio)
            if (probed?.duration && probed.duration > 0) {
              duration = probed.duration
              if (source.kind === 'video') {
                width = probed.video?.width ?? null
                height = probed.video?.height ?? null
              }
            }
          }
          const asset: VideoAsset = {
            id,
            kind: source.kind,
            ...(sound?.narrationTake && { narrationTake: sound.narrationTake }),
            origin: sound
              ? {
                  ...sound.origin,
                  sha256: createHash('sha256')
                    .update(await readFile(destination))
                    .digest('hex'),
                }
              : await importedFileOrigin(
                  this.services.options.stateRoot,
                  linkedSource,
                ),
            ...(hasAudio !== undefined && { hasAudio }),
            path,
            displayName: sound?.displayName ?? displayName,
            duration: duration ?? sound?.duration ?? null,
            width,
            height,
            ...(linkedSource ? { linkedSource } : {}),
          }
          assets.push(asset)
          next.assets.push(asset)
          emitProgress('copying', index + 1, displayName, copiedBytes)
        }
        if (total > 0) {
          emitProgress(
            'finalizing',
            total,
            basename(sources[sources.length - 1]!.canonicalPath),
            totalBytes,
          )
        }
        const saved = await this.services.repository.saveNext(
          root,
          current,
          next,
          {
            source: input.source ?? 'user-ui',
            ...(sound && { generatedAssetId: sound.id }),
            summary: sound
              ? '登记生成音效 ' + sound.displayName
              : offline.size <
                  (this.services.repository.missingAssetIds(current)?.length ??
                    0)
                ? '导入并重新连接素材'
                : '导入素材',
          },
          input.signal,
        )
        rollback.length = 0
        this.services.history.history(root, current).revision = saved.revision
        this.services.playback.warmPlaybackProxies(root, assets)
        return this.services.history.result(root, input.sessionId, saved)
      } catch (cause) {
        for (const undo of rollback.reverse())
          await undo().catch(() => undefined)
        throw cause
      }
    })
  }

  async replaceVideoLink(root: string, asset: VideoAsset, source: string) {
    const existing = asset.linkedSource
    if (!existing) error('工程视频链接不存在。', 'asset_missing')
    const path = this.services.files.assetPath(root, asset.path)
    const previous = await readlink(path).catch((cause) => {
      if (isMissingFile(cause)) return null
      throw cause
    })
    if (previous !== null && !isAbsolute(previous))
      error('工程视频链接已被替换。', 'workspace_path_escape')
    if (previous === null) {
      await symlink(source, path, 'file')
      return () => unlink(path)
    }
    const replace = async (target: string) => {
      const pending = path + '.' + randomUUID() + '.tmp'
      await symlink(target, pending, 'file')
      try {
        await rename(pending, path)
      } finally {
        await unlink(pending).catch(() => undefined)
      }
    }
    await replace(source)
    return () => replace(previous)
  }

  private async copyAssetFile(
    sourcePath: string,
    destinationPath: string,
    onProgress?: (copiedForFile: number) => void,
  ): Promise<void> {
    if (constants.COPYFILE_FICLONE_FORCE) {
      try {
        await copyFile(
          sourcePath,
          destinationPath,
          constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE_FORCE,
        )
        return
      } catch (cause) {
        const errCode = (cause as NodeJS.ErrnoException).code
        if (errCode === 'EEXIST') throw cause
        await unlink(destinationPath).catch(() => undefined)
      }
    }
    await new Promise<void>((resolvePromise, rejectPromise) => {
      const reader = createReadStream(sourcePath, {
        highWaterMark: 1024 * 1024,
      })
      const writer = createWriteStream(destinationPath, { flags: 'wx' })
      let written = 0
      let lastReport = 0
      let settled = false
      const fail = (cause: unknown) => {
        if (settled) return
        settled = true
        reader.destroy()
        writer.destroy()
        void unlink(destinationPath)
          .catch(() => undefined)
          .finally(() => rejectPromise(cause))
      }
      reader.on('data', (chunk: string | Buffer) => {
        written +=
          typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length
        const now = Date.now()
        if (onProgress && now - lastReport >= 150) {
          lastReport = now
          onProgress(written)
        }
      })
      reader.on('error', fail)
      writer.on('error', fail)
      writer.on('finish', () => {
        if (settled) return
        settled = true
        onProgress?.(written)
        resolvePromise()
      })
      reader.pipe(writer)
    })
  }

  async importSource(sourcePath: string): Promise<{
    canonicalPath: string
    extension: string
    kind: VideoAsset['kind']
    size: number
  }> {
    if (!isAbsolute(sourcePath))
      error('导入路径必须是绝对路径。', 'invalid_import')
    const extension = extname(sourcePath).toLowerCase()
    const kind = isLinkedVideoSource(sourcePath)
      ? ('video' as const)
      : ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(extension)
        ? ('image' as const)
        : ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg'].includes(extension)
          ? ('audio' as const)
          : null
    if (kind === null)
      error(
        `不支持 ${extension || '这种'} 文件，请选择视频、音频或图片。`,
        'unsupported_media',
      )
    let canonicalPath: string
    let size = 0
    try {
      canonicalPath = await realpath(sourcePath)
      const info = await stat(canonicalPath)
      if (!info.isFile()) throw new Error('not file')
      size = info.size
    } catch {
      error('导入素材不存在或不是文件。', 'invalid_import')
    }
    return { canonicalPath, extension, kind, size }
  }
}
