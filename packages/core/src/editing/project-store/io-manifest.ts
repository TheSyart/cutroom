import { type MotionIntensity } from '../motion-intensity'
import { randomUUID } from 'node:crypto'
import { copyFile, lstat, rename, rm, unlink } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { withPersistenceLock } from '../../store/persistence/io'
import { timelineLayout } from '../timeline'
import { runMedia, streamInput } from '../analysis/media-process'
import {
  defaultProjectSettings,
  mergeProjectSettings,
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  readProjectCoverFile,
  readProjectManifest,
  readProjectStamps,
  writeProjectManifest,
  type ProjectBaseSettings,
  type ProjectBaseSettingsPatch,
  type ProjectCoverMeta,
  type ProjectManifest,
  type ProjectStatsSnapshot,
} from '../project-manifest'
import { type VideoAsset, type VideoProject } from '../types'
import {
  type ProjectManifestFile,
  WORKSPACE_DIRECTORY,
} from './manifest-format'

import type { ProjectStorePorts } from './ports'

export class ProjectManifestWriter {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'now' | 'playback' | 'repository'
    >,
  ) {}
  selectCoverCandidate(
    project: VideoProject,
    missingAssetIds: ReadonlySet<string>,
  ): { asset: VideoAsset; posterTime: number } | null {
    const assetsById = new Map(project.assets.map((asset) => [asset.id, asset]))
    const orderedClips = [...project.clips].sort(
      (a, b) => a.timelineStart - b.timelineStart,
    )
    for (const clip of orderedClips) {
      const candidate = assetsById.get(clip.assetId)
      if (
        candidate &&
        !candidate.generation?.cover &&
        !missingAssetIds.has(candidate.id) &&
        (candidate.kind === 'video' || candidate.kind === 'image')
      ) {
        return {
          asset: candidate,
          posterTime: candidate.kind === 'video' ? clip.sourceIn : 0,
        }
      }
    }
    const presentVisual = project.assets.find(
      (asset) =>
        !missingAssetIds.has(asset.id) &&
        !asset.generation?.cover &&
        (asset.kind === 'video' || asset.kind === 'image'),
    )
    if (!presentVisual) return null
    const posterTime =
      presentVisual.kind === 'video' &&
      presentVisual.duration &&
      presentVisual.duration > 1.5
        ? Math.min(1, presentVisual.duration * 0.15)
        : 0
    return { asset: presentVisual, posterTime }
  }

  async coverFingerprint(
    root: string,
    asset: VideoAsset,
    posterTime: number,
  ): Promise<string | null> {
    try {
      const source = await this.services.files.resolveAssetFile(root, asset)
      if (!source) return null
      const info = await lstat(source)
      if (!info.isFile()) return null
      const roundedTime = Math.round(posterTime * 100) / 100
      return [
        asset.id,
        asset.path,
        info.size,
        Math.round(info.mtimeMs),
        roundedTime,
      ].join(':')
    } catch {
      return null
    }
  }

  async computeProjectStats(
    root: string,
    project: VideoProject,
    manifestFile: ProjectManifestFile,
  ): Promise<ProjectStatsSnapshot> {
    const missingAssetIds = new Set(
      this.services.repository.missingAssetIds(project) ?? [],
    )
    const stamps = await readProjectStamps(root, manifestFile)
    let sizeBytes = 0
    try {
      const manifestStat = await lstat(resolve(root, manifestFile))
      if (manifestStat.isFile()) sizeBytes += manifestStat.size
    } catch {
      // Ignore manifest stat errors.
    }
    const presentAssets = project.assets.filter(
      (asset) => !missingAssetIds.has(asset.id),
    )
    for (let index = 0; index < presentAssets.length; index += 16) {
      const sizes = await Promise.all(
        presentAssets.slice(index, index + 16).map(async (asset) => {
          try {
            const info = await lstat(
              this.services.files.assetPath(root, asset.path),
            )
            return info.isFile() ? info.size : 0
          } catch {
            return 0
          }
        }),
      )
      for (const value of sizes) sizeBytes += value
    }
    const durationSeconds = timelineLayout(project).totalDuration
    const sourceDurationSeconds = project.assets.reduce(
      (sum, asset) =>
        sum +
        (typeof asset.duration === 'number' && Number.isFinite(asset.duration)
          ? asset.duration
          : 0),
      0,
    )
    const coverCandidate = this.selectCoverCandidate(project, missingAssetIds)
    const dimensioned =
      (coverCandidate?.asset.width && coverCandidate?.asset.height
        ? coverCandidate.asset
        : undefined) ??
      project.assets.find((asset) => asset.width && asset.height)
    const width =
      dimensioned?.width &&
      dimensioned.width >= 1 &&
      dimensioned.width <= 32_768
        ? Math.round(dimensioned.width)
        : undefined
    const height =
      dimensioned?.height &&
      dimensioned.height >= 1 &&
      dimensioned.height <= 32_768
        ? Math.round(dimensioned.height)
        : undefined
    return {
      timelineRevision: project.revision,
      timelineMtimeMs: stamps.timelineMtimeMs,
      assetsDirMtimeMs: stamps.assetsDirMtimeMs,
      assetCount: project.assets.length,
      clipCount: project.clips.length,
      subtitleCount: project.subtitles.length,
      durationSeconds,
      sourceDurationSeconds,
      sizeBytes,
      ...(width && height ? { width, height } : {}),
    }
  }

  private async syncProjectCover(
    root: string,
    project: VideoProject,
    existingCover?: ProjectCoverMeta,
  ): Promise<ProjectCoverMeta | undefined> {
    const missingAssetIds = new Set(
      this.services.repository.missingAssetIds(project) ?? [],
    )
    if (
      (existingCover?.mode === 'custom' ||
        this.isOfflineLinkedCover(project, existingCover, missingAssetIds)) &&
      (await readProjectCoverFile(root))
    )
      return existingCover
    const candidate = this.selectCoverCandidate(project, missingAssetIds)
    const target = resolve(root, PROJECT_COVER_FILE)
    if (!candidate) {
      await rm(target, { force: true }).catch(() => undefined)
      return undefined
    }
    const fingerprint = await this.coverFingerprint(
      root,
      candidate.asset,
      candidate.posterTime,
    )
    if (!fingerprint) return existingCover
    if (
      existingCover?.mode === 'auto' &&
      existingCover.fingerprint === fingerprint &&
      (await readProjectCoverFile(root))
    ) {
      return existingCover
    }
    const privateDir = resolve(root, WORKSPACE_DIRECTORY)
    const temp = resolve(privateDir, `.cover-${randomUUID()}.tmp.jpg`)
    try {
      await this.services.files.ensureDirectory(root, WORKSPACE_DIRECTORY)
      let written = false
      if (candidate.asset.kind === 'video') {
        const ffmpeg = await this.services.playback.resolveFfmpegPath()
        if (ffmpeg) {
          const prepared = await (
            await this.services.playback.previews()
          ).prepare(
            root,
            candidate.asset,
            ffmpeg,
            'poster',
            false,
            candidate.posterTime,
          )
          if (prepared.proxy) {
            await copyFile(prepared.path, temp)
            written = true
          }
        }
      } else if (candidate.asset.kind === 'image') {
        const source = this.services.files.assetPath(root, candidate.asset.path)
        const ffmpeg = await this.services.playback.resolveFfmpegPath()
        if (ffmpeg) {
          try {
            await runMedia(
              ffmpeg,
              [
                '-nostdin',
                '-v',
                'error',
                '-threads',
                '2',
                ...streamInput(source),
                '-map',
                '0:V:0',
                '-map_metadata',
                '-1',
                '-vf',
                "scale=w='max(2,trunc(oh*dar/2)*2)':h='max(2,trunc(min(ih,min(360,360/dar))/2)*2)',setsar=1",
                '-frames:v',
                '1',
                '-q:v',
                '3',
                '-update',
                '1',
                temp,
              ],
              { timeoutMs: 10_000 },
            )
            const scaled = await lstat(temp).catch(() => null)
            if (scaled?.isFile() && scaled.size > 0) written = true
          } catch {
            written = false
          }
        }
        if (!written) {
          const info = await lstat(source).catch(() => null)
          if (info?.isFile() && info.size > 0 && info.size <= 4 * 1024 * 1024) {
            await copyFile(source, temp)
            written = true
          }
        }
      }
      if (!written) {
        await rm(target, { force: true }).catch(() => undefined)
        return undefined
      }
      const statTemp = await lstat(temp).catch(() => null)
      if (!statTemp?.isFile() || statTemp.size <= 0) {
        await rm(target, { force: true }).catch(() => undefined)
        return undefined
      }
      await rename(temp, target)
      return {
        mode: 'auto',
        file: PROJECT_COVER_FILE,
        assetId: candidate.asset.id,
        posterTime: Math.round(candidate.posterTime * 100) / 100,
        fingerprint,
      }
    } catch {
      return undefined
    } finally {
      await unlink(temp).catch(() => undefined)
    }
  }

  isOfflineLinkedCover(
    project: VideoProject,
    cover: ProjectCoverMeta | undefined,
    missingAssetIds: ReadonlySet<string>,
  ): boolean {
    const assetId = cover?.assetId
    return Boolean(
      assetId &&
      missingAssetIds.has(assetId) &&
      project.assets.some(
        (asset) =>
          asset.id === assetId && asset.kind === 'video' && asset.linkedSource,
      ),
    )
  }

  async syncProjectManifest(
    root: string,
    project: VideoProject,
    options: {
      manifestFile: ProjectManifestFile
      touchOpenedAt?: boolean
      initialSettings?: ProjectBaseSettingsPatch
      settingsOverride?: ProjectBaseSettings
      motionIntensity?: MotionIntensity
    },
  ): Promise<ProjectManifest> {
    return withPersistenceLock(join(root, PROJECT_MANIFEST_FILE), async () => {
      const existingRaw = await readProjectManifest(root)
      const existing =
        existingRaw?.projectId === project.projectId ? existingRaw : null
      let settings: ProjectBaseSettings
      if (options.settingsOverride) {
        settings = options.settingsOverride
      } else if (existing) {
        const patch: ProjectBaseSettingsPatch = {
          ...(options.initialSettings ?? {}),
          ...(options.motionIntensity !== undefined
            ? { motionIntensity: options.motionIntensity }
            : {}),
        }
        settings =
          Object.keys(patch).length > 0
            ? mergeProjectSettings(existing.settings, patch)
            : existing.settings
      } else {
        settings = defaultProjectSettings({
          ...(options.initialSettings ?? {}),
          ...(options.motionIntensity !== undefined
            ? { motionIntensity: options.motionIntensity }
            : {}),
        })
      }
      const [stats, cover] = await Promise.all([
        this.computeProjectStats(root, project, options.manifestFile),
        this.syncProjectCover(root, project, existing?.cover),
      ])
      const nowIso = this.services.now().toISOString()
      const manifest: ProjectManifest = {
        schemaVersion: 1,
        projectId: project.projectId,
        name:
          project.name.trim().slice(0, 200) || basename(root) || '未命名剪辑',
        createdAt: existing?.createdAt ?? project.createdAt,
        updatedAt: project.updatedAt,
        lastOpenedAt: options.touchOpenedAt
          ? nowIso
          : (existing?.lastOpenedAt ?? project.updatedAt),
        settings,
        ...(cover ? { cover } : {}),
        ...(existing?.lineage ? { lineage: existing.lineage } : {}),
        stats,
      }
      await writeProjectManifest(root, manifest)
      return manifest
    })
  }
}
