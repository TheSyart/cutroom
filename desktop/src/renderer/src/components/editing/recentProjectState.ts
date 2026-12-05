import {
  timelineLayout,
  type VideoProjectOpenInput,
  type VideoProjectResult,
} from '@emperor/core/editing'
import type {
  WorkspaceStorage,
  EditingWorkspaceDependencies,
  RecentVideoProject,
} from './editingStateTypes'
import { type EditingState } from './projectState'
import { message } from './editingErrors'

const RECENT_PROJECTS_KEY = 'video-edit-agent:recent-projects'

const HIDDEN_RECENT_PROJECTS_KEY = 'video-edit-agent:hidden-recent-projects'

const MAX_RECENT_PROJECTS = 48

function readHiddenRecentPaths(
  storage: WorkspaceStorage | undefined,
): Set<string> {
  if (!storage) return new Set()
  try {
    const parsed = JSON.parse(
      storage.getItem(HIDDEN_RECENT_PROJECTS_KEY) ?? '[]',
    ) as unknown
    if (!Array.isArray(parsed)) return new Set()
    return new Set(
      parsed.filter((item): item is string => typeof item === 'string'),
    )
  } catch {
    return new Set()
  }
}

function writeHiddenRecentPaths(
  storage: WorkspaceStorage | undefined,
  paths: ReadonlySet<string>,
): void {
  storage?.setItem(
    HIDDEN_RECENT_PROJECTS_KEY,
    JSON.stringify([...paths].slice(-100)),
  )
}

function serializeRecentProjects(items: readonly RecentVideoProject[]): string {
  return JSON.stringify(
    items.map(
      ({
        coverUrl: _coverUrl,
        missing: _missing,
        offlineSourceCount: _offline,
        ...rest
      }) => rest,
    ),
  )
}

export function browserStorage(): WorkspaceStorage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

export function readRecentProjects(
  storage: WorkspaceStorage | undefined,
): RecentVideoProject[] {
  if (!storage) return []
  try {
    const parsed = JSON.parse(
      storage.getItem(RECENT_PROJECTS_KEY) ?? '[]',
    ) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is Record<string, unknown> => {
        if (!item || typeof item !== 'object') return false
        const value = item as Record<string, unknown>
        return (
          typeof value.projectPath === 'string' &&
          typeof value.name === 'string' &&
          typeof value.sessionId === 'string' &&
          typeof value.openedAt === 'string'
        )
      })
      .map((value) => ({
        projectPath: value.projectPath as string,
        name: value.name as string,
        sessionId: value.sessionId as string,
        openedAt: value.openedAt as string,
        ...(typeof value.assetCount === 'number'
          ? { assetCount: value.assetCount }
          : {}),
        ...(typeof value.clipCount === 'number'
          ? { clipCount: value.clipCount }
          : {}),
        ...(typeof value.durationSeconds === 'number'
          ? { durationSeconds: value.durationSeconds }
          : {}),
        ...(typeof value.sourceDurationSeconds === 'number'
          ? { sourceDurationSeconds: value.sourceDurationSeconds }
          : {}),
        ...(typeof value.sizeBytes === 'number'
          ? { sizeBytes: value.sizeBytes }
          : {}),
        ...(typeof value.width === 'number' ? { width: value.width } : {}),
        ...(typeof value.height === 'number' ? { height: value.height } : {}),
      }))
      .slice(0, MAX_RECENT_PROJECTS)
  } catch {
    return []
  }
}
export function createRecentProjectState(
  state: Pick<EditingState, 'recentProjects' | 'error'>,
  dependencies: Pick<
    EditingWorkspaceDependencies,
    'core' | 'deleteProject' | 'storage'
  >,
  openProject: (input: VideoProjectOpenInput) => Promise<boolean>,
) {
  function persistRecentProjects(): void {
    dependencies.storage?.setItem(
      RECENT_PROJECTS_KEY,
      serializeRecentProjects(state.recentProjects),
    )
  }

  function recordRecent(result: VideoProjectResult): void {
    const previous = state.recentProjects.find(
      (item) => item.projectPath === result.projectPath,
    )
    const dimensioned = result.project.assets.find(
      (asset) => asset.width && asset.height,
    )
    const sourceDurationSeconds = result.project.assets.reduce(
      (sum, asset) =>
        sum +
        (typeof asset.duration === 'number' && Number.isFinite(asset.duration)
          ? asset.duration
          : 0),
      0,
    )
    const missingAssets = new Set(result.missingAssetIds)
    const entry: RecentVideoProject = {
      ...(previous?.sizeBytes !== undefined
        ? { sizeBytes: previous.sizeBytes }
        : {}),
      ...(previous?.coverUrl ? { coverUrl: previous.coverUrl } : {}),
      projectPath: result.projectPath,
      name: result.project.name,
      sessionId: result.sessionId,
      openedAt: new Date().toISOString(),
      assetCount: result.project.assets.length,
      offlineSourceCount: result.project.assets.filter(
        (asset) =>
          asset.kind === 'video' &&
          asset.linkedSource &&
          missingAssets.has(asset.id),
      ).length,
      clipCount: result.project.clips.length,
      durationSeconds: timelineLayout(result.project).totalDuration,
      sourceDurationSeconds,
      ...(dimensioned?.width && dimensioned?.height
        ? { width: dimensioned.width, height: dimensioned.height }
        : previous?.width && previous?.height
          ? { width: previous.width, height: previous.height }
          : {}),
      missing: false,
    }
    const hidden = readHiddenRecentPaths(dependencies.storage)
    if (hidden.delete(entry.projectPath))
      writeHiddenRecentPaths(dependencies.storage, hidden)
    state.recentProjects = [
      entry,
      ...state.recentProjects.filter(
        (item) => item.projectPath !== entry.projectPath,
      ),
    ].slice(0, MAX_RECENT_PROJECTS)
    persistRecentProjects()
  }

  /** Discover local projects already known to Core and enrich them with read-only summaries. */
  async function refreshRecentProjects(): Promise<void> {
    try {
      const projects = await dependencies.core('projects.list')
      if (Array.isArray(projects)) {
        const hidden = readHiddenRecentPaths(dependencies.storage)
        const stored = new Map(
          state.recentProjects.map((entry) => [entry.projectPath, entry]),
        )
        const discovered = projects
          .filter(
            (project) =>
              typeof project.project_path === 'string' &&
              project.project_path.trim() !== '' &&
              !hidden.has(project.project_path),
          )
          .map((project): RecentVideoProject => {
            const existing = stored.get(project.project_path)
            if (existing)
              return {
                ...existing,
                name: project.project_name || existing.name,
              }
            return {
              projectPath: project.project_path,
              name:
                project.project_name ||
                project.project_path.split('/').filter(Boolean).at(-1) ||
                '本地项目',
              sessionId: '',
              openedAt: project.updated_at || '',
            }
          })
        const discoveredPaths = new Set(
          discovered.map((project) => project.projectPath),
        )
        state.recentProjects = [
          ...discovered,
          ...state.recentProjects.filter(
            (project) =>
              !discoveredPaths.has(project.projectPath) &&
              !hidden.has(project.projectPath),
          ),
        ].slice(0, MAX_RECENT_PROJECTS)
      }
    } catch {
      // Keep the stored recents when Core cannot list projects.
    }
    const projectPaths = state.recentProjects.map(
      (project) => project.projectPath,
    )
    try {
      const summaries = await dependencies.core('videoProject.listSummaries', {
        projectPaths,
      })
      if (!Array.isArray(summaries)) return
      const hidden = readHiddenRecentPaths(dependencies.storage)
      const pickOpenedAt = (
        existingOpenedAt: string,
        summary: { lastOpenedAt?: string; updatedAt?: string },
      ): string => {
        if (summary.lastOpenedAt) {
          if (!existingOpenedAt) return summary.lastOpenedAt
          const existingMs = Date.parse(existingOpenedAt)
          const manifestMs = Date.parse(summary.lastOpenedAt)
          if (!Number.isFinite(existingMs)) return summary.lastOpenedAt
          if (Number.isFinite(manifestMs) && manifestMs >= existingMs)
            return summary.lastOpenedAt
          return existingOpenedAt
        }
        return existingOpenedAt || summary.updatedAt || ''
      }
      const byPath = new Map(
        summaries.map((summary) => [summary.projectPath, summary]),
      )
      const knownPaths = new Set<string>()
      const enriched = state.recentProjects.map((entry) => {
        knownPaths.add(entry.projectPath)
        const summary = byPath.get(entry.projectPath)
        if (!summary) return entry
        return {
          ...entry,
          ...(summary.name ? { name: summary.name } : {}),
          ...(summary.sessionId ? { sessionId: summary.sessionId } : {}),
          openedAt: pickOpenedAt(entry.openedAt, summary),
          ...(summary.assetCount !== undefined
            ? { assetCount: summary.assetCount }
            : {}),
          ...(summary.offlineSourceCount !== undefined
            ? { offlineSourceCount: summary.offlineSourceCount }
            : {}),
          ...(summary.clipCount !== undefined
            ? { clipCount: summary.clipCount }
            : {}),
          ...(summary.durationSeconds !== undefined
            ? { durationSeconds: summary.durationSeconds }
            : {}),
          ...(summary.sourceDurationSeconds !== undefined
            ? { sourceDurationSeconds: summary.sourceDurationSeconds }
            : {}),
          ...(summary.sizeBytes !== undefined
            ? { sizeBytes: summary.sizeBytes }
            : {}),
          ...(summary.width !== undefined ? { width: summary.width } : {}),
          ...(summary.height !== undefined ? { height: summary.height } : {}),
          ...(summary.coverUrl !== undefined
            ? { coverUrl: summary.coverUrl }
            : {}),
          ...(summary.missing !== undefined
            ? { missing: summary.missing }
            : {}),
        }
      })
      const workspaceDiscovered: RecentVideoProject[] = []
      for (const summary of summaries) {
        if (
          knownPaths.has(summary.projectPath) ||
          hidden.has(summary.projectPath) ||
          summary.missing
        )
          continue
        knownPaths.add(summary.projectPath)
        workspaceDiscovered.push({
          projectPath: summary.projectPath,
          name:
            summary.name ||
            summary.projectPath.split('/').filter(Boolean).at(-1) ||
            '本地项目',
          sessionId: summary.sessionId ?? '',
          openedAt: pickOpenedAt('', summary),
          ...(summary.assetCount !== undefined
            ? { assetCount: summary.assetCount }
            : {}),
          ...(summary.offlineSourceCount !== undefined
            ? { offlineSourceCount: summary.offlineSourceCount }
            : {}),
          ...(summary.clipCount !== undefined
            ? { clipCount: summary.clipCount }
            : {}),
          ...(summary.durationSeconds !== undefined
            ? { durationSeconds: summary.durationSeconds }
            : {}),
          ...(summary.sourceDurationSeconds !== undefined
            ? { sourceDurationSeconds: summary.sourceDurationSeconds }
            : {}),
          ...(summary.sizeBytes !== undefined
            ? { sizeBytes: summary.sizeBytes }
            : {}),
          ...(summary.width !== undefined ? { width: summary.width } : {}),
          ...(summary.height !== undefined ? { height: summary.height } : {}),
          ...(summary.coverUrl !== undefined
            ? { coverUrl: summary.coverUrl }
            : {}),
          missing: false,
        })
      }
      state.recentProjects = [...enriched, ...workspaceDiscovered].slice(
        0,
        MAX_RECENT_PROJECTS,
      )
      persistRecentProjects()
    } catch {
      // Summaries are progressive enhancement; keep base list on failure.
    }
  }

  function removeRecentProject(projectPath: string): void {
    const hidden = readHiddenRecentPaths(dependencies.storage)
    hidden.add(projectPath)
    writeHiddenRecentPaths(dependencies.storage, hidden)
    state.recentProjects = state.recentProjects.filter(
      (entry) => entry.projectPath !== projectPath,
    )
    persistRecentProjects()
  }

  async function deleteRecentProject(projectPath: string): Promise<void> {
    if (!dependencies.deleteProject) return
    state.error = ''
    try {
      const result = await dependencies.deleteProject(projectPath)
      if (result.status === 'deleted') removeRecentProject(projectPath)
      if (result.status === 'failed') state.error = result.message
    } catch (cause) {
      state.error = message(cause)
    }
  }

  async function openRecent(entry: RecentVideoProject): Promise<boolean> {
    if (entry.sessionId) {
      try {
        return await openProject({ sessionId: entry.sessionId })
      } catch {
        // The session can be deleted; the folder metadata is still enough.
      }
    }
    try {
      return await openProject({ projectPath: entry.projectPath })
    } catch {
      return false
    }
  }
  return {
    recordRecent,
    persistRecentProjects,
    refreshRecentProjects,
    removeRecentProject,
    deleteRecentProject,
    openRecent,
  }
}
