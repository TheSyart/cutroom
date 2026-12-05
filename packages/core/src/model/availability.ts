import {
  activeEntry,
  type ModelConfig,
  type ModelEntry,
  type ProviderConfig,
} from '../config/model-config'
import { ModelConfigurationError } from '../errors'
import { findByName } from '../llm/catalog'

export interface ModelAvailability {
  usable: boolean
  code: 'model_configuration_required' | null
  message: string
  action: 'open_model_settings' | null
  provider: string | null
  entryName: string | null
}

export interface ExternalAccessAvailability {
  /** Whether GPT Codex subscription OAuth credentials are currently usable. */
  codexSignedIn?: boolean
  /** Whether a given CLI bridge (`antigravity_cli` / `gemini_cli`) is ready. */
  cliBridgeReady?: Readonly<
    Record<string, { installed: boolean; signedIn: boolean }>
  >
}

export function modelAvailability(
  config: ModelConfig,
  access?: ExternalAccessAvailability,
): ModelAvailability {
  if (!config.models.length) {
    return unavailable('还没有可用模型。请先配置模型后再开始对话。', null, null)
  }

  const entry = activeEntry(config) ?? null
  if (!entry) {
    return unavailable(
      '当前没有激活的模型条目。请到模型配置中选择或添加一个模型。',
      null,
      null,
    )
  }
  const providerName = String(entry.provider || '').trim() || null
  const mainModelId = String(entry.mainModelId || entry.id || '').trim()
  const entryName =
    String(
      entry.displayName ||
        entry.label ||
        entry.modelId ||
        entry.mainModelId ||
        entry.id ||
        entry.name ||
        '',
    ).trim() || null
  if (!mainModelId) {
    return unavailable(
      `模型条目「${entryName || '未命名'}」缺少 Main Model ID。请先补全模型配置。`,
      providerName,
      entryName,
    )
  }

  const spec = findByName(providerName) ?? findByName('custom')
  if (
    entry.entryId &&
    config.credentialsNeedingReentry.includes(entry.entryId)
  ) {
    return unavailable(
      `模型条目「${entryName || mainModelId}」的凭据需要重新输入：保存它的本机密钥已不可用。请到模型配置中重新填写 ${spec?.displayName || providerName || 'Provider'} 的 API Key。`,
      spec?.name || providerName,
      entryName,
    )
  }
  const authMode =
    entry.authMode ??
    (entry.protocol === 'openai-codex'
      ? 'oauth'
      : entry.protocol === 'cli-bridge'
        ? 'external_cli'
        : 'api_key')
  if (authMode === 'oauth') {
    if (access && access.codexSignedIn === false) {
      return unavailable(
        `模型条目「${entryName || mainModelId}」需要登录 GPT 订阅账号。请前往「设置 › 套餐」完成 OpenAI Codex 授权。`,
        spec?.name || providerName,
        entryName,
      )
    }
    return {
      usable: true,
      code: null,
      message: '已连接 GPT 订阅',
      action: null,
      provider: spec?.name || providerName,
      entryName,
    }
  }
  if (authMode === 'external_cli') {
    const cliKey = entry.cliBridge?.cli ?? spec?.name ?? providerName ?? ''
    const status = access?.cliBridgeReady?.[cliKey]
    if (status && !status.installed) {
      return unavailable(
        `未检测到 ${spec?.displayName || cliKey}，请先在本机安装对应官方 CLI 后再使用。`,
        spec?.name || providerName,
        entryName,
      )
    }
    if (status && !status.signedIn) {
      return unavailable(
        `${spec?.displayName || cliKey} 尚未登录。请前往「设置 › 套餐」或终端完成登录后重试。`,
        spec?.name || providerName,
        entryName,
      )
    }
    return {
      usable: true,
      code: null,
      message: '官方 CLI 桥接已就绪',
      action: null,
      provider: spec?.name || providerName,
      entryName,
    }
  }
  if (
    !spec?.isLocal &&
    !spec?.isOauth &&
    !credentialFor(entry, config.providers[spec?.name || providerName || ''])
  ) {
    return unavailable(
      `模型条目「${entryName || mainModelId}」缺少 API Key。请到模型配置中填写 ${spec?.displayName || providerName || 'Provider'} 的 API Key。`,
      spec?.name || providerName,
      entryName,
    )
  }

  return {
    usable: true,
    code: null,
    message: '模型已配置',
    action: null,
    provider: spec?.name || providerName,
    entryName,
  }
}

export function assertModelAvailable(
  availability: ModelAvailability | null | undefined,
): void {
  if (!availability || availability.usable) return
  throw new ModelConfigurationError(availability.message)
}

function unavailable(
  message: string,
  provider: string | null,
  entryName: string | null,
): ModelAvailability {
  return {
    usable: false,
    code: 'model_configuration_required',
    message,
    action: 'open_model_settings',
    provider,
    entryName,
  }
}

function credentialFor(
  entry: ModelEntry,
  provider: ProviderConfig | null | undefined,
): string {
  return String(entry.apiKey || provider?.apiKey || '').trim()
}
