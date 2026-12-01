export type SubscriptionImageProvider =
  'gpt_subscription' | 'gemini_subscription'
export type ImageGenerationPreference = 'auto' | SubscriptionImageProvider
export type ImageGenerationQuality = 'standard' | 'high'

export interface ImageProviderStatus {
  ready: boolean
  source:
    'cutroom_oauth' | 'codex_cli' | 'antigravity_cli' | 'gemini_cli' | 'none'
  label: string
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
  source: ImageProviderStatus['source']
}

export interface ImageGenerationBackend {
  provider: SubscriptionImageProvider
  getStatus(): Promise<ImageProviderStatus>
  generate(input: ImageBackendRequest): Promise<ImageBackendResult>
}
