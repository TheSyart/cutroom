import type { RecentVideoProject } from './editingStore'

export type ProjectSortKey = 'recent' | 'size' | 'duration' | 'name'
export type ProjectViewMode = 'grid' | 'list'

export const PROJECT_SORT_OPTIONS: ReadonlyArray<{
  key: ProjectSortKey
  label: string
}> = [
  { key: 'recent', label: '最近打开' },
  { key: 'size', label: '项目大小' },
  { key: 'duration', label: '成片时长' },
  { key: 'name', label: '项目名称' },
]

const fullDateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const shortDateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric',
  day: 'numeric',
})
const yearDateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const timeOnlyFormat = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatProjectSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const digits = value >= 100 || unit === 0 ? 0 : 1
  return `${value.toFixed(digits)} ${units[unit]}`
}

export function formatProjectDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(secs)}`
    : `${pad(minutes)}:${pad(secs)}`
}

export function projectDurationBadge(project: RecentVideoProject): string {
  if (typeof project.durationSeconds === 'number')
    return formatProjectDuration(project.durationSeconds)
  return ''
}

export function projectDurationTooltip(project: RecentVideoProject): string {
  if (typeof project.durationSeconds !== 'number') return ''
  if (
    project.durationSeconds === 0 &&
    typeof project.sourceDurationSeconds === 'number' &&
    project.sourceDurationSeconds > 0
  ) {
    return `成片 00:00 · 源素材总计 ${formatProjectDuration(project.sourceDurationSeconds)}`
  }
  return `成片时长 ${formatProjectDuration(project.durationSeconds)}`
}

export function projectResolutionLabel(project: RecentVideoProject): string {
  const width = project.width
  const height = project.height
  if (!width || !height) return ''
  const longEdge = Math.max(width, height)
  const shortEdge = Math.min(width, height)
  const tier =
    longEdge >= 3840 || shortEdge >= 2160
      ? '4K'
      : longEdge >= 2560 || shortEdge >= 1440
        ? '2K'
        : shortEdge >= 1080
          ? '1080p'
          : shortEdge >= 720
            ? '720p'
            : ''
  if (!tier) return ''
  return height > width ? `${tier} 竖屏` : tier
}

export function projectPrimaryMeta(project: RecentVideoProject): string {
  if (typeof project.sizeBytes === 'number') {
    const size = formatProjectSize(project.sizeBytes)
    if (typeof project.clipCount === 'number' && project.clipCount > 0)
      return `${size} · ${project.clipCount} 片段`
    if (typeof project.assetCount === 'number')
      return `${size} · ${project.assetCount} 素材`
    return size
  }
  const counts: string[] = []
  if (typeof project.assetCount === 'number')
    counts.push(`${project.assetCount} 个素材`)
  if (typeof project.clipCount === 'number')
    counts.push(`${project.clipCount} 个片段`)
  return counts.join(' · ') || '本地工程'
}

export function projectSmartDateLabel(project: RecentVideoProject): string {
  const time = Date.parse(project.openedAt)
  if (!Number.isFinite(time)) return ''
  const now = new Date()
  const target = new Date(time)
  const diffMs = now.getTime() - time
  const prefix = project.sessionId ? '' : '更新于 '
  if (diffMs >= 0 && diffMs < 60_000) return `${prefix}刚刚`
  if (diffMs >= 0 && diffMs < 3_600_000)
    return `${prefix}${Math.floor(diffMs / 60_000)} 分钟前`
  const sameDay =
    now.getFullYear() === target.getFullYear() &&
    now.getMonth() === target.getMonth() &&
    now.getDate() === target.getDate()
  if (sameDay) return `${prefix}今天 ${timeOnlyFormat.format(target)}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (
    yesterday.getFullYear() === target.getFullYear() &&
    yesterday.getMonth() === target.getMonth() &&
    yesterday.getDate() === target.getDate()
  )
    return `${prefix}昨天`
  if (now.getFullYear() === target.getFullYear())
    return `${prefix}${shortDateFormat.format(target)}`
  return `${prefix}${yearDateFormat.format(target)}`
}

export function projectFullDateTitle(project: RecentVideoProject): string {
  const time = Date.parse(project.openedAt)
  if (!Number.isFinite(time)) return ''
  return `${project.sessionId ? '上次打开' : '更新于'} ${fullDateFormat.format(time)}`
}

export function sortRecentProjects(
  projects: readonly RecentVideoProject[],
  sortKey: ProjectSortKey,
): RecentVideoProject[] {
  return [...projects].sort((a, b) => {
    switch (sortKey) {
      case 'size':
        return (
          (b.sizeBytes ?? -1) - (a.sizeBytes ?? -1) ||
          (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
        )
      case 'duration':
        return (
          (b.durationSeconds ?? -1) - (a.durationSeconds ?? -1) ||
          (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
        )
      case 'name':
        return a.name.localeCompare(b.name, 'zh-CN')
      default:
        return (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
    }
  })
}

export function projectsSummaryText(
  projects: readonly RecentVideoProject[],
): string {
  const parts: string[] = [`${projects.length} 个项目`]
  if (
    projects.length &&
    projects.every((project) => typeof project.assetCount === 'number')
  ) {
    const assets = projects.reduce(
      (sum, project) => sum + (project.assetCount ?? 0),
      0,
    )
    parts.push(`${assets} 个素材`)
  }
  const knownSizes = projects.filter(
    (project) => typeof project.sizeBytes === 'number',
  )
  if (knownSizes.length > 0) {
    const totalBytes = knownSizes.reduce(
      (sum, project) => sum + (project.sizeBytes ?? 0),
      0,
    )
    parts.push(`共 ${formatProjectSize(totalBytes)}`)
  }
  return parts.join(' · ')
}
