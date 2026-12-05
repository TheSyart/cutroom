import type { DouyinCliService, DouyinStatus } from '../douyin/service'
import type {
  PlatformInstallResult,
  PlatformIntegration,
  PlatformLogin,
  PlatformOperationOptions,
  PlatformPublishInput,
  PlatformPublishReceipt,
  PlatformStatus,
} from './types'

type DouyinLogin = Awaited<ReturnType<DouyinCliService['beginLogin']>>

function mapLogin(login: DouyinLogin): PlatformLogin {
  if (login.state === 'pending')
    return {
      state: 'pending',
      loginId: login.loginId,
      expiresAt: login.expiresAt,
      nextPollAt: login.nextPollAt,
      qrImage: login.qrImage,
    }
  return { state: login.state }
}

function mapStatus(status: DouyinStatus): PlatformStatus {
  return {
    id: 'douyin',
    name: '抖音',
    state: status.state,
    installed: status.installed,
    currentVersion: status.currentVersion,
    latestVersion: status.latestVersion,
    updateAvailable: status.updateAvailable,
    checkError: status.checkError,
    capabilities: { read: true, publish: false },
    ...(status.path ? { path: status.path } : {}),
    ...(status.installed ? { managed: status.managed } : {}),
    ...(status.installGuide ? { installGuide: status.installGuide } : {}),
  }
}

/**
 * Douyin adapter. The official CLI currently exposes account and work
 * queries only; publish remains an explicit capability boundary.
 */
export class DouyinPlatform implements PlatformIntegration {
  readonly id = 'douyin'
  readonly name = '抖音'
  readonly capabilities = { read: true, publish: false } as const

  constructor(private readonly service: DouyinCliService) {}

  async status(_options?: PlatformOperationOptions): Promise<PlatformStatus> {
    return mapStatus(await this.service.status())
  }

  async publish(
    _input: PlatformPublishInput,
    _options?: PlatformOperationOptions,
  ): Promise<PlatformPublishReceipt> {
    const status = await this.service.status()
    const version = status.currentVersion ?? '未知版本'
    return {
      platform: this.id,
      published: false,
      unavailable: true,
      code: 'platform_publish_unavailable',
      message: `抖音官方 CLI v${version} 仅开放只读查询能力，未提供发布命令。请用通用 video_export 导出成片后，在抖音创作者平台手动发布。`,
    }
  }

  async beginLogin(
    input: { loginId: string },
    _options?: PlatformOperationOptions,
  ): Promise<PlatformLogin> {
    return mapLogin(await this.service.beginLogin(input))
  }

  async completeLogin(
    input: { loginId: string },
    _options?: PlatformOperationOptions,
  ): Promise<PlatformLogin> {
    return mapLogin(await this.service.completeLogin(input))
  }

  async cancelLogin(
    input: { loginId: string },
    _options?: PlatformOperationOptions,
  ): Promise<PlatformLogin> {
    return mapLogin(await this.service.cancelLogin(input))
  }

  async logout(): Promise<PlatformStatus> {
    return mapStatus(await this.service.logout({ confirmed: true }))
  }

  async installOrUpdate(): Promise<PlatformInstallResult> {
    const result = await this.service.installOrUpdate()
    return {
      install: result.install,
      ...(result.status ? { status: mapStatus(result.status) } : {}),
    }
  }

  installStatus() {
    return this.service.installStatus()
  }
}
