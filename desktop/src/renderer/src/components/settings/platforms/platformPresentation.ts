import type { CoreOperationResult } from '@emperor/core/api'

export type PlatformStatus = CoreOperationResult<'platform.list'>[number]
export type PlatformInstall = CoreOperationResult<'platform.installStatus'>
export type PlatformLogin = CoreOperationResult<'platform.beginLogin'>
export interface PlatformScan {
  state: 'pending'
  loginId: string
  expiresAt: number
  nextPollAt: number
  qrImage: string
}
export type PlatformState = PlatformStatus['state']
export type BadgeTone =
  'neutral' | 'accent' | 'ok' | 'warn' | 'error' | 'info' | 'attention'

/**
 * Copy that belongs to one platform. Everything else on the page is shared by
 * the registry, so a new adapter only adds an entry here.
 */
export const PLATFORM_DETAILS: Record<
  string,
  { name: string; description: string }
> = {
  douyin: {
    name: '抖音',
    description: '通过官方 douyin-open-cli 在本机授权',
  },
}

export function platformDetails(id: string) {
  return PLATFORM_DETAILS[id]
}

export interface PlatformBadge {
  tone: BadgeTone
  label: string
}

export function platformBadge(
  status: PlatformStatus,
  options: {
    state: PlatformState | undefined
    installing: boolean
    installFailed: boolean
  },
): PlatformBadge {
  if (options.installFailed)
    return {
      tone: 'error',
      label: status.currentVersion ? '更新失败' : '安装失败',
    }
  if (options.installing)
    return {
      tone: 'warn',
      label: status.currentVersion ? '更新中' : '安装中',
    }
  switch (options.state) {
    case 'pending':
      return { tone: 'warn', label: '待扫码' }
    case 'missing':
      return { tone: 'warn', label: '未安装' }
    case 'incompatible':
      return { tone: 'warn', label: '版本不兼容' }
    case 'connected':
      return { tone: 'ok', label: '已连接' }
    case 'expired':
      return { tone: 'warn', label: '授权过期' }
    case 'denied':
      return { tone: 'warn', label: '未授权' }
    case 'cancelled':
      return { tone: 'neutral', label: '已取消' }
  }
  if (status.updateAvailable) return { tone: 'warn', label: '有新版本' }
  if (status.checkError) return { tone: 'warn', label: '已安装' }
  if (status.installed) return { tone: 'ok', label: '已是最新' }
  return { tone: 'neutral', label: '未安装' }
}

export interface CliSummary {
  title: string
  detail: string
  action?: 'install' | 'update' | 'retry'
  actionLabel?: string
  check: boolean
  path?: string
  latest?: string
}

/** The official CLI block. Install state wins over the account state. */
export function cliSummary(
  status: PlatformStatus,
  install: PlatformInstall | undefined,
  installing: boolean,
): CliSummary {
  const current = status.currentVersion
  const latest = status.latestVersion ?? undefined
  const path = status.path ?? undefined
  if (installing)
    return {
      title: current ? '正在更新官方 CLI' : '正在安装官方 CLI',
      detail: '下载、校验与写入均在固定托管目录完成；校验失败不会覆盖旧文件。',
      check: false,
    }
  if (install?.status === 'failed')
    return {
      title: current ? `仍在使用 v${current}` : '安装未完成',
      detail: '旧版本未被改动，可重新尝试。',
      action: 'retry',
      actionLabel: current ? '重试更新' : '重试安装',
      check: true,
      ...(path ? { path } : {}),
    }
  if (!status.installed || !current)
    return {
      title:
        status.state === 'incompatible'
          ? '当前 CLI 版本不可用'
          : '未检测到官方 CLI',
      detail:
        status.state === 'incompatible'
          ? '请安装或更新到兼容版本。'
          : '安装后可在本机授权、查询作品并读取能力边界。',
      action: 'install',
      actionLabel: '一键安装',
      check: true,
      ...(latest ? { latest } : {}),
    }
  if (status.updateAvailable && latest)
    return {
      title: `已安装 v${current}`,
      detail: `官方最新版本 v${latest}；更新会校验官方 SHA-256 后原子替换。`,
      action: 'update',
      actionLabel: `一键更新至 v${latest}`,
      check: true,
      ...(path ? { path } : {}),
    }
  if (status.checkError)
    return {
      title: `已安装 v${current}`,
      detail: `${status.checkError.replace(/[。.!?！？]+$/, '')}。现有 CLI 与授权仍可使用。`,
      check: true,
      ...(path ? { path } : {}),
    }
  return {
    title: `已安装 v${current}`,
    detail: '官方版本已是最新。',
    check: true,
    ...(path ? { path } : {}),
  }
}

export interface AuthSummary {
  title: string
  description: string
  action?: 'login' | 'logout'
  actionLabel?: string
}

export function authSummary(
  status: PlatformStatus,
  state: PlatformState | undefined,
): AuthSummary {
  const name = platformDetails(status.id)?.name ?? status.name
  if (status.login === false)
    return {
      title: '暂不支持本机授权',
      description: '这个平台尚未注册本机账号授权流程。',
    }
  switch (state) {
    case 'pending':
      return {
        title: '待扫码',
        description: '请用手机扫码并确认。',
      }
    case 'missing':
    case 'incompatible':
      return {
        title: '安装后即可连接',
        description: '先安装官方 CLI，再扫码授权；安装前不进入扫码流程。',
      }
    case 'connected':
      return {
        title: '已连接',
        description: `本机已保存${name}授权。账号 token 不会进入工程文件；发布前仍需读取实际能力边界。`,
        action: 'logout',
        actionLabel: '退出连接',
      }
    case 'expired':
      return {
        title: '授权已到期',
        description: '重新扫码以恢复访问。',
        action: 'login',
        actionLabel: '重新连接',
      }
    case 'denied':
      return {
        title: '本次授权未获同意',
        description: '需要时可以重新连接。',
        action: 'login',
        actionLabel: '重新连接',
      }
    case 'cancelled':
      return {
        title: '已取消',
        description: '需要时可以重新连接。',
        action: 'login',
        actionLabel: '重新连接',
      }
    default:
      return {
        title: '未连接',
        description:
          '扫码授权后可查询本机账号的作品与收藏；发布能力以 platform_list 回读为准。',
        action: 'login',
        actionLabel: '扫码连接',
      }
  }
}

export interface CapabilitySummary {
  title: string
  description: string
}

export function capabilitySummary(
  status: PlatformStatus,
  connected: boolean,
): CapabilitySummary {
  const version = status.currentVersion ? `v${status.currentVersion}` : ''
  if (status.capabilities.publish)
    return {
      title: '可发布',
      description:
        '授权后可由 Agent 通过 platform_publish 发布通用 video_export 的成片。',
    }
  if (!status.installed || status.state === 'incompatible')
    return {
      title: '待安装后检测',
      description: '安装与本机授权完成后，Agent 才能读取真实能力边界。',
    }
  if (connected && status.id === 'douyin')
    return {
      title: '只读查询可用',
      description: `当前官方 CLI ${version} 开放作品、文本与收藏查询；未提供发布命令。发布编排会返回 unavailable，并保留本地成片路径。`,
    }
  if (connected)
    return {
      title: '只读查询可用',
      description: `当前适配器 ${version} 仅开放只读查询；发布编排会返回 unavailable，不伪造上传回执。`,
    }
  return {
    title: '只读查询',
    description:
      '授权后可查询作品与收藏；发布命令在当前版本不可用，系统不会伪造上传回执。',
  }
}

const INSTALL_RUNNING: ReadonlySet<PlatformInstall['status']> = new Set([
  'resolving',
  'downloading',
  'verifying',
  'extracting',
  'validating',
  'installing',
])

export function installRunning(state: PlatformInstall | undefined): boolean {
  return state ? INSTALL_RUNNING.has(state.status) : false
}

export function installPercent(state: PlatformInstall | undefined): number {
  return Math.max(0, Math.min(100, Math.round(state?.percent ?? 0)))
}
