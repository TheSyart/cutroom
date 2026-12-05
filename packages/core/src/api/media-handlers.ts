import type { SessionAccess } from './session-access'
import type { ImageGenerationService } from '../media/image-gen/service'
import type { ResourceCandidates } from '../media/resource-candidates'
import type { GeneratedResourceLibrary } from '../media/resource-library'
import type { ImageGenerationConfigStore } from '../config/image-generation-config'
import { realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { EmperorError } from '../errors'
import type { AttachmentStore } from '../attachments/store'
import {
  filePreviewResult,
  previewCanonicalFile,
  type FilePreviewInput,
  type FilePreviewResult,
  type FileStatInput,
  type FileStatResult,
} from '../workspace/file-preview'
import type { HarnessHost } from '../harness/host/host'
import type {
  VideoGenService,
  VideoGenConfigPatch,
  VideoGenConfigPublic,
  VideoGenTestOutcome,
  VideoGenTestRequest,
} from '../media-gen/video-gen-service'
import type {
  AudioGenService,
  AudioGenConfigPatch,
  AudioGenConfigPublic,
  AudioGenTestOutcome,
  AudioGenTestRequest,
} from '../media-gen/audio-gen-service'
import {
  mimeFor,
  WorkspaceFilesService,
  type WorkspaceFileReadResult,
} from '../workspace/files'
import type { VideoProjectService } from '../editing/project-store'
import { WorkspaceOperationError } from '../workspace/common'
import type { WorkspaceReferenceService } from '../workspace/references'
import {
  WorkspaceMediaGrants,
  workspaceMediaUrl,
  type MediaGrant,
} from '../workspace/media-grants'
import {
  enrichFilePreview,
  type PreviewConverter,
  type EnrichedPreview,
} from '../workspace/preview-convert'

interface MediaHandlersOptions {
  host: HarnessHost
  videoProject: VideoProjectService
  imageService: ImageGenerationService
  resourceCandidates: ResourceCandidates
  resourceLibrary: GeneratedResourceLibrary
  videoGenService: VideoGenService
  audioGenService: AudioGenService
  attachmentStore: AttachmentStore
  mediaGrants: WorkspaceMediaGrants
  workspaceFilesService: WorkspaceFilesService
  workspaceReferenceService: WorkspaceReferenceService
  previewConverter: PreviewConverter
  access: SessionAccess
}
export class MediaHandlers {
  constructor(private readonly deps: MediaHandlersOptions) {}

  private imagePreview(
    result: Awaited<ReturnType<ImageGenerationService['generate']>>,
  ) {
    const { thumbnail, assetId, provider, width, height, revisedPrompt } =
      result
    return {
      assetId,
      provider,
      width,
      height,
      revisedPrompt,
      thumbnail: {
        mimeType: thumbnail.mime,
        data: Buffer.from(thumbnail.bytes).toString('base64'),
        width: thumbnail.width,
        height: thumbnail.height,
      },
    }
  }

  readonly imageGeneration = {
    getConfig: () => this.deps.host.kept.imageGenerationConfig.describe(),
    setConfig: (input: Parameters<ImageGenerationConfigStore['update']>[0]) =>
      this.deps.host.kept.imageGenerationConfig.update(input),
    test: async (input?: { sessionId?: string }) =>
      this.imagePreview(
        await this.deps.imageService.generate(
          {
            sessionId: input?.sessionId,
            prompt:
              '电影剪辑台，石墨色金属控制台与暖金侧光，简洁构图，无文字。',
          },
          { mutationSource: 'user-ui' },
        ),
      ),
    redraw: async (input: {
      sessionId: string
      assetId: string
      expectedRevision: number
    }) => this.imagePreview(await this.deps.imageService.redraw(input)),
  }

  async libraryMediaUrl(resourceId: string): Promise<{ url: string }> {
    return this.grantResourcePreview(
      await this.deps.resourceLibrary.originalPath(resourceId),
    )
  }

  async candidateMediaUrl(
    sessionId: string,
    candidateId: string,
  ): Promise<{ url: string }> {
    const { project } = await this.deps.videoProject.inspect(sessionId)
    const file = await this.deps.resourceCandidates.originalPath(
      project.projectId,
      candidateId,
    )
    return this.grantResourcePreview(file, sessionId)
  }

  private grantResourcePreview(
    original: string,
    sessionId = '',
  ): { url: string } {
    const canonical = realpathSync(original)
    const type = mimeFor(original)
    if (!/^(audio|video|image)\//.test(type))
      throw new EmperorError(
        '这种媒体格式无法在资源库中预览。',
        'resource_preview_unsupported',
      )
    const token = this.deps.mediaGrants.grant(
      {
        absPath: canonical,
        filePath: canonical,
        streamable: true,
        sessionId,
        mimeType: type,
      },
      { sliding: true },
    )
    return { url: workspaceMediaUrl(token.token) }
  }

  /** Video generation settings and connection checks. */
  readonly videoGen: {
    getConfig: () => VideoGenConfigPublic
    saveConfig: (patch: VideoGenConfigPatch) => VideoGenConfigPublic
    test: (req: VideoGenTestRequest) => Promise<VideoGenTestOutcome>
  } = {
    getConfig: () => this.deps.videoGenService.getPublicConfig(),
    saveConfig: (patch) => this.deps.videoGenService.saveConfig(patch),
    test: (req) => this.deps.videoGenService.testInvoke(req),
  }

  /** Audio generation settings and connection checks. */
  readonly audioGen: {
    getConfig: () => AudioGenConfigPublic
    saveConfig: (patch: AudioGenConfigPatch) => AudioGenConfigPublic
    test: (req: AudioGenTestRequest) => Promise<AudioGenTestOutcome>
  } = {
    getConfig: () => this.deps.audioGenService.getPublicConfig(),
    saveConfig: (patch) => this.deps.audioGenService.saveConfig(patch),
    test: (req) => this.deps.audioGenService.testSynthesize(req),
  }

  readonly attachments = {
    save: (opts: { raw: Buffer | Uint8Array; name: string; mime: string }) =>
      this.deps.attachmentStore.save(opts),
    rawPath: (attachmentId: string) => {
      const ref = this.deps.attachmentStore.get(attachmentId)
      return ref
        ? { path: join(this.deps.attachmentStore.root, ref.rel_path), ref }
        : null
    },
  }

  readonly references = {
    siteIcon: (input: Parameters<WorkspaceReferenceService['siteIcon']>[0]) =>
      this.deps.workspaceReferenceService.siteIcon(input),
    preview: (input: Parameters<WorkspaceReferenceService['preview']>[0]) =>
      this.deps.workspaceReferenceService.preview(input),
    image: async (input: { sessionId: string; referenceId: string }) => {
      this.deps.access.requireReadableSession(
        input.sessionId,
        'references.image',
      )
      const descriptor = this.deps.workspaceReferenceService.authorize(
        input.referenceId,
        input.sessionId,
      )
      const target = this.deps.workspaceReferenceService.previewPath(
        input.referenceId,
        input.sessionId,
      )
      if (!/\.(png|jpe?g|gif|webp)$/i.test(target))
        throw new WorkspaceOperationError(
          'reference_image_unsupported',
          '该文件不支持图片预览。',
        )
      if (descriptor.kind === 'project_file')
        // Same path as files.preview: works for Build projects and for the
        // workspace of an ordinary chat.
        return this.deps.workspaceReferenceService.previewFile(input)
      const ownedRoots = [this.deps.host.sessionWorkspaceRoot(input.sessionId)]
      for (const root of ownedRoots) {
        let cwd: string
        try {
          cwd = realpathSync(root)
        } catch {
          continue
        }
        const path = relative(cwd, target)
        if (
          !path ||
          isAbsolute(path) ||
          path === '..' ||
          path.startsWith('..' + sep)
        )
          continue
        const files = new WorkspaceFilesService({
          resolveProject: () => ({
            sessionId: input.sessionId,
            projectRoot: cwd,
          }),
        })
        return files.read({ sessionId: input.sessionId, relativePath: path })
      }
      throw new WorkspaceOperationError(
        'reference_image_outside_workspace',
        '图片不属于当前会话工作区。',
      )
    },
    resolve: (input: Parameters<WorkspaceReferenceService['resolve']>[0]) =>
      this.deps.workspaceReferenceService.resolve(input),
    /** Electron main-only capability; returns a path only after reference ownership checks. */
    revealPath: (input: { sessionId: string; referenceId: string }) =>
      this.deps.workspaceReferenceService.revealPath(
        input.referenceId,
        input.sessionId,
      ),
  }

  readonly files = {
    /**
     * What the Files pane shows (BUG-10 adds what macOS can make: HEIC as
     * PNG, a document's first page and text, and whether the file may be
     * opened in its default app).
     */
    preview: async (input: FilePreviewInput): Promise<FilePreviewResult> =>
      (await this.enrichedPreview(input)).preview,
    /**
     * An `app://workspace-media/<token>` address for a file the caller may
     * preview, under the same checks as files.preview (BUG-05, BUG-10). It
     * streams what the pane shows — a video, a song, a picture (or the PNG
     * of a HEIC), a document's first page — and nothing for other files;
     * either way it names the file to 用默认应用打开 and 在访达中显示.
     */
    mediaUrl: async (input: FilePreviewInput): Promise<{ url: string }> => {
      if (input.source === 'project') {
        const url = await this.deps.videoProject.linkedVideoMediaUrl(
          input.sessionId,
          input.path,
        )
        if (url) return { url }
      }
      const { preview, media } = await this.enrichedPreview(input)
      if (preview.kind === 'directory')
        throw new WorkspaceOperationError(
          'workspace_media_unsupported',
          '这个位置是目录，没有可以显示的内容。',
        )
      const grant = this.deps.mediaGrants.grant(
        {
          absPath: media?.path ?? preview.path,
          filePath: preview.path,
          streamable: media !== null,
          sessionId: input.source === 'attachment' ? '' : input.sessionId,
          // An attachment carries the mime it was saved with.
          mimeType:
            media && /^(?:video|audio|image)\//.test(media.mimeType)
              ? media.mimeType
              : 'application/octet-stream',
        },
        media !== null ? { sliding: true } : undefined,
      )
      return { url: workspaceMediaUrl(grant.token) }
    },
    /** Electron main only (not an operation): the file behind a media token. */
    mediaGrant: (token: string): MediaGrant | null =>
      this.deps.mediaGrants.lookup(token),
    /** Size and mtime of a preview that can change on disk (FIX-05). */
    stat: async (input: FileStatInput): Promise<FileStatResult> =>
      input.source === 'reference'
        ? this.deps.workspaceReferenceService.statFile(input)
        : this.deps.workspaceFilesService.stat({
            sessionId: input.sessionId,
            relativePath: input.path,
          }),
    read: async (
      input: Parameters<WorkspaceFilesService['read']>[0] & { turn?: number },
    ): Promise<WorkspaceFileReadResult> => {
      if (input.turn === undefined)
        return this.deps.workspaceFilesService.read(input)
      const sessionId = this.deps.access.requireReadableLogSession(
        input.sessionId,
        'files.read',
      )
      const recorded = this.deps.host
        .sessionLog(sessionId)
        ?.events.some(
          (event) =>
            event.type === 'turn/files' &&
            event.data.turn === input.turn &&
            event.data.status === 'recorded' &&
            event.data.files.some((file) => file.path === input.relativePath),
        )
      if (!recorded)
        throw new WorkspaceOperationError(
          'turn_file_not_recorded',
          '这份改动记录里没有这个文件。',
        )
      // The persisted record authorizes this exact path, not the whole Chat workspace.
      // Reuse the existing bounded reader and canonical path / symlink checks.
      return new WorkspaceFilesService({
        resolveProject: () => ({
          sessionId,
          projectRoot: this.deps.host.sessionWorkspaceRoot(sessionId),
        }),
      }).read({ sessionId, relativePath: input.relativePath })
    },
  }

  private async enrichedPreview(
    input: FilePreviewInput,
  ): Promise<EnrichedPreview> {
    return enrichFilePreview(
      await this.rawFilePreview(input),
      this.deps.previewConverter,
    )
  }

  private async rawFilePreview(
    input: FilePreviewInput,
  ): Promise<FilePreviewResult> {
    if (input.source === 'reference')
      return this.deps.workspaceReferenceService.previewFile(input)
    if (input.source === 'attachment') {
      const ref = this.deps.attachmentStore.get(input.attachmentId)
      if (!ref)
        throw new WorkspaceOperationError(
          'reference_attachment_unknown',
          '附件不存在或已被移除。',
        )
      // Managed attachments have the same global access as attachments.rawPath.
      const root = realpathSync(this.deps.attachmentStore.root)
      const path = resolve(root, ref.rel_path)
      const canonical = realpathSync(path)
      const fromRoot = relative(root, canonical)
      if (
        fromRoot.startsWith('..') ||
        isAbsolute(fromRoot) ||
        canonical !== path
      )
        throw new WorkspaceOperationError(
          'reference_attachment_invalid',
          '附件路径超出存储范围。',
        )
      const value = await previewCanonicalFile(canonical)
      const extracted =
        ref.mime === 'application/pdf' && ref.has_text
          ? this.deps.attachmentStore.readText(ref, 1024 * 1024)
          : ''
      return {
        ...value,
        name: ref.name,
        mimeType: ref.mime,
        revealable: true,
        ...(extracted
          ? {
              kind: 'document' as const,
              content: Buffer.from(extracted)
                .subarray(0, 1024 * 1024)
                .toString('utf8'),
              extractedText: true,
              truncated: Buffer.byteLength(extracted) >= 1024 * 1024,
            }
          : {}),
      }
    }
    return filePreviewResult(
      await this.files.read({
        sessionId: input.sessionId,
        relativePath: input.path,
        ...(input.source === 'turn' ? { turn: input.turn } : {}),
      }),
    )
  }
}
