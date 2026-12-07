export type SubscriptionImageProvider =
  | 'gpt_subscription'
  | 'gemini_subscription'
  | 'grok_subscription'
  | 'aliyun_image'
  | 'volcengine_image'
  | 'minimax_image'

export const ACP_IMAGE_PROVIDERS = [
  'gpt_subscription',
  'gemini_subscription',
  'grok_subscription',
] as const

export const CLOUD_IMAGE_PROVIDERS = [
  'volcengine_image',
  'aliyun_image',
  'minimax_image',
] as const

export type ImageGenerationPreference = 'auto' | SubscriptionImageProvider
export type ImageGenerationQuality = 'standard' | 'high'

export interface ImageProviderStatus {
  ready: boolean
  source:
    | 'codex_cli'
    | 'antigravity_cli'
    | 'grok_cli'
    | 'cutroom_oauth'
    | 'gemini_cli'
    | 'aliyun_dashscope'
    | 'volcengine_ark'
    | 'minimax_api'
    | 'none'
  label: string
  model?: string
  error: string | null
}

export interface ImageBackendRequest {
  prompt: string
  size: string
  quality: ImageGenerationQuality
  transparentBackground: boolean
  referenceImages: readonly {
    bytes: Uint8Array
    mediaType: 'image/png' | 'image/jpeg' | 'image/webp'
  }[]
  stagingDir: string
  signal?: AbortSignal
}

export interface ImageBackendResult {
  bytes: Buffer
  revisedPrompt?: string
  model?: string
  source: ImageProviderStatus['source']
}

export interface ImageGenerationBackend {
  provider: SubscriptionImageProvider
  getStatus(): Promise<ImageProviderStatus>
  generate(input: ImageBackendRequest): Promise<ImageBackendResult>
}
