import type {
  PlatformId,
  PlatformInstallResult,
  PlatformIntegration,
  PlatformLogin,
  PlatformPublishInput,
  PlatformPublishReceipt,
  PlatformStatus,
} from './types'

/** Ordered registry so new platforms only add an adapter at construction. */
export class PlatformRegistry {
  private readonly byId = new Map<PlatformId, PlatformIntegration>()

  constructor(readonly platforms: readonly PlatformIntegration[]) {
    for (const platform of platforms) {
      const id = platform.id.trim()
      if (!/^[a-z][a-z0-9_-]{1,31}$/.test(id))
        throw new Error('invalid platform id: ' + id)
      if (this.byId.has(id)) throw new Error('duplicate platform id: ' + id)
      this.byId.set(id, platform)
    }
  }

  get(id: PlatformId): PlatformIntegration | undefined {
    return this.byId.get(id)
  }

  async list(signal?: AbortSignal): Promise<PlatformStatus[]> {
    const result: PlatformStatus[] = []
    for (const platform of this.platforms) {
      signal?.throwIfAborted()
      const status = await platform.status({ signal })
      // Capability flags come from the adapter itself, so a settings UI can
      // reuse one shape for platforms with different local tooling.
      result.push({
        ...status,
        installable: typeof platform.installOrUpdate === 'function',
        login: typeof platform.beginLogin === 'function',
      })
    }
    return result
  }

  async publish(
    id: PlatformId,
    input: PlatformPublishInput,
    signal?: AbortSignal,
  ): Promise<PlatformPublishReceipt> {
    const platform = this.byId.get(id)
    if (!platform) throw new Error('未知的开放平台：' + id)
    if (!platform.capabilities.publish || !platform.publish) {
      return {
        platform: id,
        published: false,
        unavailable: true,
        code: 'platform_publish_unavailable',
        message: `${platform.name} 当前适配器仅支持只读能力，未提供发布命令。`,
      }
    }
    return platform.publish(input, { signal })
  }

  async beginLogin(
    id: PlatformId,
    loginId: string,
    signal?: AbortSignal,
  ): Promise<PlatformLogin> {
    const platform = this.required(id)
    if (!platform.beginLogin)
      throw new Error(`${platform.name} 当前适配器不支持扫码授权。`)
    return platform.beginLogin({ loginId }, { signal })
  }

  async completeLogin(
    id: PlatformId,
    loginId: string,
    signal?: AbortSignal,
  ): Promise<PlatformLogin> {
    const platform = this.required(id)
    if (!platform.completeLogin)
      throw new Error(`${platform.name} 当前适配器不支持扫码授权。`)
    return platform.completeLogin({ loginId }, { signal })
  }

  async cancelLogin(
    id: PlatformId,
    loginId: string,
    signal?: AbortSignal,
  ): Promise<PlatformLogin> {
    const platform = this.required(id)
    if (!platform.cancelLogin)
      throw new Error(`${platform.name} 当前适配器不支持扫码授权。`)
    return platform.cancelLogin({ loginId }, { signal })
  }

  async logout(id: PlatformId, signal?: AbortSignal): Promise<PlatformStatus> {
    const platform = this.required(id)
    if (!platform.logout)
      throw new Error(`${platform.name} 当前适配器不支持退出授权。`)
    return platform.logout({ signal })
  }

  async installOrUpdate(id: PlatformId): Promise<PlatformInstallResult> {
    const platform = this.required(id)
    if (!platform.installOrUpdate)
      throw new Error(`${platform.name} 当前适配器不支持 CLI 安装。`)
    return platform.installOrUpdate()
  }

  installStatus(id: PlatformId) {
    const platform = this.required(id)
    if (!platform.installStatus)
      throw new Error(`${platform.name} 当前适配器不支持 CLI 安装。`)
    return platform.installStatus()
  }

  private required(id: PlatformId): PlatformIntegration {
    const platform = this.byId.get(id)
    if (!platform) throw new Error('未知的开放平台：' + id)
    return platform
  }
}
