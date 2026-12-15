import { readdir, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import {
  isProjectStatsFresh,
  PROJECT_MANIFEST_FILE,
  readProjectCoverFile,
  readProjectManifest,
  readProjectStamps,
} from '../project-manifest'
import { videoProjectSchema, type VideoProject } from '../types'
import {
  TIMELINE_FILE,
  type ProjectManifestFile,
  type WorkspaceMetadata,
} from './manifest-format'
import { type VideoProjectSummary } from './contracts'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

const projectAssetsSchema = videoProjectSchema.pick({ assets: true }).strip()

export class ProjectQueries {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      | 'files'
      | 'manifests'
      | 'options'
      | 'playback'
      | 'repository'
      | 'workspace'
    >,
  ) {}
  /** Read-only discovery of projects sitting inside the default projects workspace (1 level deep). */
  async discoverDefaultWorkspaceProjects(limit = 100): Promise<string[]> {
    const baseDir = await this.services.files.resolveDefaultProjectsRoot()
    let entries
    try {
      entries = await readdir(baseDir, { withFileTypes: true })
    } catch {
      return []
    }
    const discovered: string[] = []
    for (const entry of entries) {
      if (discovered.length >= limit) break
      if (
        entry.name.startsWith('.') ||
        entry.isSymbolicLink() ||
        !entry.isDirectory()
      )
        continue
      const candidate = resolve(baseDir, entry.name)
      const [hasProjectJson, hasTimeline, hasLegacyTimeline] =
        await Promise.all([
          this.services.files.isRegularFile(
            resolve(candidate, PROJECT_MANIFEST_FILE),
          ),
          this.services.files.isRegularFile(resolve(candidate, TIMELINE_FILE)),
          this.services.files.isRegularFile(
            resolve(candidate, 'video-edit.json'),
          ),
        ])
      if (!hasProjectJson && !hasTimeline && !hasLegacyTimeline) continue
      const canonical = await realpath(candidate).catch(() => candidate)
      discovered.push(canonical)
    }
    return discovered
  }

  /** Read current or legacy timelines without opening a session or migrating files. */
  async readForResourceScan(
    projectPath: string,
    { manifestOnly = false } = {},
  ) {
    const root = await this.services.files.canonicalRoot(projectPath)
    if (manifestOnly && root !== projectPath) return undefined
    const metadata =
      (await this.services.files.readWorkspaceMetadata(root)) ??
      (await this.services.files.readWorkspaceMetadata(root, true))
    const manifest =
      metadata?.manifest ?? (await this.services.files.findManifest(root))
    if (!manifest) return undefined
    const { project } = await this.services.repository.loadProject(
      root,
      manifest,
      manifestOnly,
    )
    if (metadata && metadata.projectId !== project.projectId)
      error('剪辑工程清单与绑定不符。', 'project_invalid')
    return { project, manifestPath: join(root, manifest) }
  }

  /** Read-only summaries for home project cards (never mutates, migrates, or creates sessions). */
  async listSummaries(
    projectPaths: readonly string[],
    purpose: 'home' | 'binding' = 'home',
  ): Promise<VideoProjectSummary[]> {
    const unique = [
      ...new Set(
        projectPaths
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    ].slice(0, 100)
    let ffmpegPromise: Promise<string | null> | null = null
    const getFfmpeg = () => {
      ffmpegPromise ??= this.services.playback.resolveFfmpegPath()
      return ffmpegPromise
    }
    const results: VideoProjectSummary[] = []
    for (let index = 0; index < unique.length; index += 4) {
      const batch = await Promise.all(
        unique
          .slice(index, index + 4)
          .map((projectPath) =>
            this.summarizeProject(projectPath, getFfmpeg, purpose),
          ),
      )
      results.push(...batch)
    }
    return results
  }

  private async summarizeProject(
    projectPath: string,
    getFfmpeg: () => Promise<string | null>,
    purpose: 'home' | 'binding',
  ): Promise<VideoProjectSummary> {
    let root: string
    try {
      root = await this.services.files.canonicalRoot(projectPath)
    } catch {
      return { projectPath, missing: true }
    }
    let metadata: WorkspaceMetadata | null = null
    try {
      metadata =
        (await this.services.files.readWorkspaceMetadata(root)) ??
        (await this.services.files.readWorkspaceMetadata(root, true))
    } catch {
      metadata = null
    }
    const manifestFile =
      metadata?.manifest ?? (await this.services.files.findManifest(root))
    if (!manifestFile) return { projectPath, missing: true }
    let sessionId: string | undefined
    if (metadata?.chatSessionId) {
      try {
        if (
          (await this.services.files.rootForSession(metadata.chatSessionId)) ===
          root
        )
          sessionId = metadata.chatSessionId
      } catch {
        sessionId = undefined
      }
    }
    // MCP discovery only needs an address and a display name. Resolving
    // linked originals or preparing posters here can block unrelated clients.
    // The selected project is still validated by inspect/open.
    if (purpose === 'binding') {
      const saved = await readProjectManifest(root)
      const summary = { projectPath, sessionId, missing: false }
      if (saved && (!metadata || saved.projectId === metadata.projectId))
        return { ...summary, name: saved.name }
      const legacy = await this.services.repository
        .loadProject(root, manifestFile, true)
        .catch(() => null)
      return { ...summary, name: legacy?.project.name }
    }
    const [projectManifest, stamps] = await Promise.all([
      readProjectManifest(root),
      readProjectStamps(root, manifestFile),
    ])
    const existingCoverFile = await readProjectCoverFile(root)
    if (
      projectManifest &&
      isProjectStatsFresh(projectManifest, stamps) &&
      (!projectManifest.cover || existingCoverFile)
    ) {
      // A source can move outside the project without changing either stamp.
      const offlineSourceCount = projectManifest.stats.assetCount
        ? await this.countOfflineSources(root, manifestFile)
        : 0
      let coverUrl: string | undefined
      if (existingCoverFile && this.services.options.grantPreview) {
        const grantSessionId =
          sessionId ?? `home-cover:${projectManifest.projectId}`
        try {
          coverUrl = this.services.options.grantPreview({
            sessionId: grantSessionId,
            file: existingCoverFile,
            source: existingCoverFile,
          })
        } catch {
          coverUrl = undefined
        }
      }
      return {
        projectPath,
        name: projectManifest.name,
        revision: projectManifest.stats.timelineRevision,
        ...(sessionId ? { sessionId } : {}),
        updatedAt: projectManifest.updatedAt,
        lastOpenedAt: projectManifest.lastOpenedAt,
        assetCount: projectManifest.stats.assetCount,
        ...(offlineSourceCount === undefined ? {} : { offlineSourceCount }),
        clipCount: projectManifest.stats.clipCount,
        durationSeconds: projectManifest.stats.durationSeconds,
        sourceDurationSeconds: projectManifest.stats.sourceDurationSeconds,
        sizeBytes: projectManifest.stats.sizeBytes,
        ...(projectManifest.stats.width && projectManifest.stats.height
          ? {
              width: projectManifest.stats.width,
              height: projectManifest.stats.height,
            }
          : {}),
        ...(coverUrl ? { coverUrl } : {}),
        settings: projectManifest.settings,
        missing: false,
      }
    }
    let project: VideoProject
    try {
      project = (await this.services.repository.loadProject(root, manifestFile))
        .project
    } catch {
      return { projectPath }
    }
    const missingAssetIds = new Set(
      this.services.repository.missingAssetIds(project) ?? [],
    )
    const offlineSourceCount = project.assets.filter(
      (asset) => Boolean(asset.linkedSource) && missingAssetIds.has(asset.id),
    ).length
    const stats = await this.services.manifests.computeProjectStats(
      root,
      project,
      manifestFile,
    )
    const coverCandidate = this.services.manifests.selectCoverCandidate(
      project,
      missingAssetIds,
    )
    let coverUrl: string | undefined
    if (this.services.options.grantPreview) {
      const grantSessionId = sessionId ?? `home-cover:${project.projectId}`
      const matchingManifest =
        projectManifest?.projectId === project.projectId
          ? projectManifest
          : null
      const savedCover = matchingManifest?.cover
      if (
        existingCoverFile &&
        (savedCover?.mode === 'custom' ||
          this.services.manifests.isOfflineLinkedCover(
            project,
            savedCover,
            missingAssetIds,
          ))
      ) {
        try {
          coverUrl = this.services.options.grantPreview({
            sessionId: grantSessionId,
            file: existingCoverFile,
            source: existingCoverFile,
          })
        } catch {
          coverUrl = undefined
        }
      } else if (coverCandidate) {
        const coverFingerprint = await this.services.manifests.coverFingerprint(
          root,
          coverCandidate.asset,
          coverCandidate.posterTime,
        )
        if (
          existingCoverFile &&
          coverFingerprint &&
          matchingManifest?.cover?.fingerprint === coverFingerprint
        ) {
          try {
            coverUrl = this.services.options.grantPreview({
              sessionId: grantSessionId,
              file: existingCoverFile,
              source: existingCoverFile,
            })
          } catch {
            coverUrl = undefined
          }
        }
        if (!coverUrl) {
          try {
            if (coverCandidate.asset.kind === 'image') {
              const source = this.services.files.assetPath(
                root,
                coverCandidate.asset.path,
              )
              coverUrl = this.services.options.grantPreview({
                sessionId: grantSessionId,
                file: source,
                source,
              })
            } else if (coverCandidate.asset.kind === 'video') {
              const ffmpeg = await getFfmpeg()
              if (ffmpeg) {
                const prepared = await (
                  await this.services.playback.previews()
                ).prepare(
                  root,
                  coverCandidate.asset,
                  ffmpeg,
                  'poster',
                  false,
                  coverCandidate.posterTime,
                )
                if (prepared.proxy) {
                  const source = await this.services.files.resolveAssetFile(
                    root,
                    coverCandidate.asset,
                  )
                  if (!source) error('视频原片不可用。', 'asset_missing')
                  coverUrl = this.services.options.grantPreview({
                    sessionId: grantSessionId,
                    file: prepared.path,
                    source,
                  })
                }
              }
            }
          } catch {
            coverUrl = undefined
          }
        }
      }
    }
    const matchedManifest =
      projectManifest?.projectId === project.projectId ? projectManifest : null
    return {
      projectPath,
      revision: project.revision,
      name: project.name,
      ...(sessionId ? { sessionId } : {}),
      updatedAt: project.updatedAt,
      ...(matchedManifest
        ? { lastOpenedAt: matchedManifest.lastOpenedAt }
        : {}),
      assetCount: stats.assetCount,
      offlineSourceCount,
      clipCount: stats.clipCount,
      durationSeconds: stats.durationSeconds,
      sourceDurationSeconds: stats.sourceDurationSeconds,
      sizeBytes: stats.sizeBytes,
      ...(stats.width && stats.height
        ? { width: stats.width, height: stats.height }
        : {}),
      ...(coverUrl ? { coverUrl } : {}),
      ...(matchedManifest ? { settings: matchedManifest.settings } : {}),
      missing: false,
    }
  }

  private async countOfflineSources(
    root: string,
    manifestFile: ProjectManifestFile,
  ): Promise<number | undefined> {
    const raw = await this.services.repository
      .readManifestJson(resolve(root, manifestFile))
      .catch(() => null)
    const parsed = projectAssetsSchema.safeParse(raw)
    if (!parsed.success) return undefined

    let count = 0
    for (const asset of parsed.data.assets) {
      if (!asset.linkedSource) continue
      if (
        !(await this.services.files
          .resolveAssetFile(root, asset)
          .catch(() => null))
      )
        count += 1
    }
    return count
  }

  /** Generate or fetch a cached 1fps contact-sheet JPEG strip for hover-to-scrub on a scene card. */
  async sceneFilmstrip(input: {
    sessionId: string
    assetId: string
    sourceIn: number
    sourceOut: number
    maxFrames?: number
    signal?: AbortSignal
  }): Promise<{
    url: string | null
    frameCount: number
    frameWidth: number
    frameHeight: number
    sourceIn: number
    sourceOut: number
  }> {
    const snapshot = await this.services.workspace.inspect(input.sessionId)
    const asset = snapshot.project.assets.find((a) => a.id === input.assetId)
    if (!asset || asset.kind !== 'video') {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const ffmpeg = await this.services.playback.resolveFfmpegPath()
    if (!ffmpeg || !this.services.options.grantPreview) {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const sourceFile = await this.services.files.resolveAssetFile(
      snapshot.projectPath,
      asset,
    )
    if (!sourceFile) {
      return {
        url: null,
        frameCount: 0,
        frameWidth: 240,
        frameHeight: 135,
        sourceIn: input.sourceIn,
        sourceOut: input.sourceOut,
      }
    }
    const cacheDir = await this.services.playback.mediaCache.directory(
      snapshot.projectPath,
      'thumbnails',
    )
    const { prepareSceneFilmstrip } = await import('../filmstrip')
    const strip = await prepareSceneFilmstrip({
      sourceFile,
      cacheDir,
      ffmpegPath: ffmpeg,
      sourceIn: input.sourceIn,
      sourceOut: input.sourceOut,
      maxFrames: input.maxFrames,
      beginWrite: (file) => this.services.playback.mediaCache.begin(file),
      signal: input.signal,
    })
    const url = this.services.options.grantPreview({
      sessionId: input.sessionId,
      file: strip.file,
      source: sourceFile,
    })
    return {
      url,
      frameCount: strip.frameCount,
      frameWidth: strip.frameWidth,
      frameHeight: strip.frameHeight,
      sourceIn: strip.sourceIn,
      sourceOut: strip.sourceOut,
    }
  }
}
