import type { GeneratedResourceLibrary } from '../../media/resource-library'
import { lstat, mkdir, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import {
  dirname,
  isAbsolute,
  join,
  posix,
  relative,
  resolve,
  sep,
} from 'node:path'
import { EmperorError } from '../../errors'
import { DRAFT_SESSION_PREFIX } from '../../sessions/constants'
import { writeJsonAtomic } from '../../store/atomic-json'
import { readPrivateMetadata } from '../project-layout'
import { validLibraryAssetLink, resolveLinkedVideo } from '../linked-media'
import { type VideoAsset } from '../types'
import { error } from './errors'

import type { VideoProjectServiceOptions } from './contracts'

import {
  VIDEO_PROJECT_MANIFEST_FILES,
  WORKSPACE_DIRECTORY,
  WORKSPACE_FILE,
  workspaceMetadataSchema,
  type ProjectManifestFile,
  type WorkspaceMetadata,
} from './manifest-format'

export class ProjectFiles {
  constructor(private readonly options: VideoProjectServiceOptions) {}
  async resolveDefaultProjectsRoot(): Promise<string> {
    if (this.options.defaultProjectsRoot) {
      return resolve(await this.options.defaultProjectsRoot())
    }
    if (this.options.stateRoot) {
      return join(this.options.stateRoot, 'user-projects')
    }
    return join(homedir(), '.cutroom', 'projects')
  }

  requireResourceLibrary(): GeneratedResourceLibrary {
    if (!this.options.resourceLibrary)
      error('未配置资源库。', 'resource_library_unavailable')
    return this.options.resourceLibrary
  }

  async rootForSession(sessionId: string): Promise<string> {
    if (!sessionId || sessionId.startsWith(DRAFT_SESSION_PREFIX))
      error('剪辑操作需要持久 Build 会话。', 'workspace_session_required')
    const session = this.options.getSession(sessionId)
    if (
      !session ||
      session.archived_at ||
      session.mode !== 'build' ||
      !session.project_path
    )
      error(
        '剪辑操作需要有效的 Build 工作区会话。',
        'workspace_session_required',
      )
    return this.canonicalRoot(session.project_path)
  }

  async canonicalRoot(projectPath: string): Promise<string> {
    try {
      const root = await realpath(resolve(projectPath))
      if (!(await stat(root)).isDirectory()) throw new Error('not directory')
      return root
    } catch {
      error('工作区文件夹不存在或不可读。', 'workspace_not_found')
    }
  }

  async findManifest(root: string): Promise<ProjectManifestFile | undefined> {
    for (const filename of VIDEO_PROJECT_MANIFEST_FILES)
      if (await this.exists(resolve(root, filename))) return filename
  }

  assetPath(root: string, projectRelativePath: string): string {
    if (
      isAbsolute(projectRelativePath) ||
      projectRelativePath.includes('\\') ||
      projectRelativePath.includes('\0') ||
      posix.normalize(projectRelativePath) !== projectRelativePath ||
      projectRelativePath.startsWith('../') ||
      projectRelativePath === '..'
    )
      error('工程包含无效素材路径。', 'project_invalid')
    const target = resolve(root, projectRelativePath)
    const rel = relative(root, target)
    if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel))
      error('工程素材路径超出工作区。', 'project_invalid')
    return target
  }

  async resolveAssetFile(
    root: string,
    asset: VideoAsset,
  ): Promise<string | null> {
    if (asset.libraryResourceId) {
      if (!validLibraryAssetLink(asset))
        error('资源库链接无效。', 'workspace_path_escape')
      const original = await this.requireResourceLibrary()
        .originalPath(asset.libraryResourceId)
        .catch((cause) => {
          if (
            cause instanceof EmperorError &&
            ['resource_not_found', 'resource_original_unavailable'].includes(
              cause.code,
            )
          )
            return null
          throw cause
        })
      if (!original || (await realpath(original)) !== asset.linkedSource!.path)
        return null
    }
    if (asset.linkedSource) return resolveLinkedVideo(root, asset)
    return (await this.assertAssetContained(root, asset.path))
      ? this.assetPath(root, asset.path)
      : null
  }

  async assertAssetContained(
    root: string,
    projectRelativePath: string,
  ): Promise<boolean> {
    const target = this.assetPath(root, projectRelativePath)
    // Inspect each existing parent even when the last path component is missing.
    let parent = root
    for (const component of relative(root, dirname(target))
      .split(sep)
      .filter(Boolean)) {
      parent = resolve(parent, component)
      if (!(await this.checkDirectory(parent))) return false
    }
    try {
      const info = await lstat(target)
      if (
        info.isSymbolicLink() ||
        !info.isFile() ||
        (await realpath(target)) !== target
      )
        error('工作区素材必须是工作区内的普通文件。', 'workspace_path_escape')
      return true
    } catch (cause) {
      if (cause instanceof EmperorError) throw cause
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      error('工程素材不可读。', 'asset_missing')
    }
  }

  private async checkDirectory(path: string): Promise<boolean> {
    try {
      if (!(await lstat(path)).isDirectory())
        error('工作区目录必须是普通目录。', 'workspace_path_escape')
      return true
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      throw cause
    }
  }

  async ensureDirectory(root: string, relativePath: string): Promise<void> {
    let path = root
    for (const component of relativePath.split('/')) {
      path = resolve(path, component)
      if (await this.checkDirectory(path)) continue
      try {
        await mkdir(path)
      } catch (cause) {
        if (
          (cause as NodeJS.ErrnoException).code !== 'EEXIST' ||
          !(await this.checkDirectory(path))
        )
          throw cause
      }
    }
  }

  async readWorkspaceMetadata(
    root: string,
    legacy = false,
  ): Promise<WorkspaceMetadata | null> {
    const raw = await readPrivateMetadata(root, legacy)
    if (raw === null) return null
    const parsed = workspaceMetadataSchema.safeParse(raw)
    if (!parsed.success)
      error('工作区绑定无效，请从备份恢复后重试。', 'project_invalid')
    return parsed.data
  }

  async writeWorkspaceMetadata(
    root: string,
    metadata: WorkspaceMetadata,
  ): Promise<void> {
    await this.ensureDirectory(root, WORKSPACE_DIRECTORY)
    await writeJsonAtomic(resolve(root, WORKSPACE_FILE), metadata)
  }

  async isRegularFile(path: string): Promise<boolean> {
    try {
      const info = await lstat(path)
      return !info.isSymbolicLink() && info.isFile()
    } catch {
      return false
    }
  }

  private async exists(path: string): Promise<boolean> {
    try {
      await lstat(path)
      return true
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return false
      error('剪辑工程清单无法读取。', 'project_invalid')
    }
  }
}
