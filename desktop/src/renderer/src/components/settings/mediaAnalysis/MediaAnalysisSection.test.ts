// @vitest-environment jsdom
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MediaAnalysisSection from './MediaAnalysisSection.vue'

const { core, selectDirectory, onCoreEvent } = vi.hoisted(() => ({
  core: vi.fn(),
  selectDirectory: vi.fn(),
  onCoreEvent: vi.fn(() => () => {}),
}))
vi.mock('../../../api/http', () => ({ core }))
vi.mock('../../../api/backend', () => ({
  selectDirectory,
  onCoreEvent,
}))

const defaults = {
  transcriptionProvider: 'fun-asr',
  speechPreset: 'cloud',
  ttsProvider: 'aliyun-qwen-tts',
  ttsVoice: 'Cherry',
  localModelTier: '0.6b',
  localHfMirror: 'hf-mirror',
  autoTranscribe: false,
  language: 'zh',
}
let config: Record<string, unknown>
let workspaceDir: string | null
let funAsrConfigured: boolean
let app: App

beforeEach(() => {
  config = { ...defaults }
  workspaceDir = null
  funAsrConfigured = false
  selectDirectory.mockReset()
  core.mockImplementation(async (operation, input) => {
    if (operation === 'videoProject.speechHardwareAdvice')
      return {
        profile: {
          platform: 'darwin',
          arch: 'arm64',
          cpuModel: 'Apple M5 Pro',
          cpuCores: 15,
          totalMemoryBytes: 48 * 1024 ** 3,
          freeMemoryBytes: 24 * 1024 ** 3,
          freeDiskBytes: 120 * 1024 ** 3,
          accelerator: 'apple-silicon',
          gpuName: 'Apple M5 Pro',
          vramBytes: 48 * 1024 ** 3,
          runtimeBackend: 'mlx',
          pythonPath: '/opt/homebrew/bin/python3',
          uvPath: '/opt/homebrew/bin/uv',
        },
        suitability: {
          verdict: 'recommended',
          recommendedTier: '1.7b',
          headline: '本机配备 Apple M5 Pro（48 GB 统一内存），本地运行非常流畅',
          detail: '支持 Apple MLX 原生 GPU 加速。',
          tiers: {
            lite06b: {
              supported: true,
              estimatedRamGb: 2.2,
              estimatedDiskGb: 2.6,
              label: '0.6B 轻量版（推荐 · 极速）',
            },
            pro17b: {
              supported: true,
              estimatedRamGb: 4.2,
              estimatedDiskGb: 3.8,
              label: '1.7B 高精版（流畅支持）',
            },
          },
          warnings: [],
        },
      }
    if (operation === 'videoProject.installLocalSpeech')
      return {
        backend: 'mlx',
        tier: '0.6b',
        venvPath: '/tmp/venv',
        pythonPath: '/tmp/venv/bin/python',
        runtimeInstalled: true,
        asrModelDownloaded: true,
        alignerModelDownloaded: true,
        ttsModelDownloaded: true,
        asrReady: true,
        ttsReady: true,
        cacheBytes: 2048,
        installing: false,
        models: {
          backend: 'mlx',
          tier: '0.6b',
          asrRepo: 'mlx-community/Qwen3-ASR-0.6B-8bit',
          alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
          ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit',
        },
      }
    if (operation === 'videoProject.previewTts')
      return {
        url: 'app://workspace-media/preview-audio',
        duration: 1.5,
        provider: 'aliyun-qwen-tts',
      }
    if (operation === 'videoProject.workspaceConfig')
      return {
        defaultDir: '/Users/tester/.cutroom/projects',
        configuredDir: workspaceDir,
        effectiveDir: workspaceDir ?? '/Users/tester/.cutroom/projects',
      }
    if (operation === 'videoProject.setWorkspaceConfig') {
      const next = (input as { defaultProjectsDir?: string | null })
        ?.defaultProjectsDir
      workspaceDir = next ?? null
      return {
        defaultDir: '/Users/tester/.cutroom/projects',
        configuredDir: workspaceDir,
        effectiveDir: workspaceDir ?? '/Users/tester/.cutroom/projects',
      }
    }
    if (operation === 'videoProject.mediaCacheUsage')
      return { bytes: 0, files: 0, removedBytes: 0, skipped: 0 }
    if (operation === 'videoProject.getAnalysisConfig') return { ...config }
    if (operation === 'videoProject.setAnalysisConfig') {
      const { funAsrApiKey, ...rest } = input as Record<string, unknown>
      if (funAsrApiKey === null) funAsrConfigured = false
      else if (typeof funAsrApiKey === 'string') funAsrConfigured = true
      config = { ...config, ...rest }
      return { ...config }
    }
    if (operation === 'videoProject.analysisStatus')
      return {
        transcriptionProvider: config.transcriptionProvider,
        funAsrConfigured,
        ffmpegPath: '/bin/ffmpeg',
        whisperPath: null,
        modelPath: null,
        ready: config.transcriptionProvider === 'fun-asr' && funAsrConfigured,
        language: config.language,
        autoTranscribe: config.autoTranscribe,
        ttsProvider: config.ttsProvider ?? 'aliyun-qwen-tts',
        ttsVoice: config.ttsVoice ?? 'Cherry',
        ttsModel: 'qwen3-tts-flash',
        ttsReady:
          (config.ttsProvider ?? 'aliyun-qwen-tts') === 'aliyun-qwen-tts' &&
          funAsrConfigured,
        localModelTier: config.localModelTier ?? '0.6b',
        localHfMirror: config.localHfMirror ?? 'hf-mirror',
        localRuntime: {
          backend: 'mlx',
          tier: config.localModelTier ?? '0.6b',
          venvPath: '/tmp/venv',
          pythonPath: null,
          runtimeInstalled: false,
          asrModelDownloaded: false,
          alignerModelDownloaded: false,
          ttsModelDownloaded: false,
          asrReady: false,
          ttsReady: false,
          cacheBytes: 0,
          installing: false,
          models: {
            backend: 'mlx',
            tier: config.localModelTier ?? '0.6b',
            asrRepo: 'mlx-community/Qwen3-ASR-0.6B-8bit',
            alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
            ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit',
          },
        },
        voices: [
          {
            id: 'Cherry',
            label: 'Cherry（阳光女声）',
            description: '',
            providers: ['aliyun-qwen-tts'],
          },
          {
            id: 'Vivian',
            label: 'Vivian（干练女声）',
            description: '',
            providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
          },
        ],
      }
    throw new Error(`unexpected ${operation}`)
  })
})

afterEach(() => {
  app?.unmount()
  document.body.innerHTML = ''
  core.mockReset()
})

async function flush() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve()
    await nextTick()
  }
}

function mountSection() {
  const root = document.createElement('div')
  document.body.append(root)
  app = createApp(MediaAnalysisSection)
  app.mount(root)
  return root
}

function button(label: string) {
  const target = Array.from(document.querySelectorAll('button')).find((el) =>
    el.textContent?.includes(label),
  )
  if (!target) throw new Error(`missing button ${label}`)
  return target as HTMLButtonElement
}

describe('MediaAnalysisSection (DS-02 4-section speech settings)', () => {
  it('opens in cloud mode with first-screen DashScope API Key and zero Whisper options', async () => {
    const root = mountSection()
    await flush()

    expect(root.textContent).toContain('语音与转写')
    expect(root.textContent).toContain('DashScope API Key')
    expect(root.textContent).not.toContain('本地 Whisper')
    expect(root.textContent).not.toContain('whisper-cli')
    expect(
      root.querySelector('[data-testid="legacy-whisper-notice"]'),
    ).toBeNull()
    expect(
      root.querySelector('[data-testid="hardware-advisor-card"]'),
    ).toBeNull()
    expect(
      root.querySelector('[data-testid="quick-switch-local"]'),
    ).not.toBeNull()

    const keyInput = root.querySelector(
      '#analysis-fun-asr-key',
    ) as HTMLInputElement
    keyInput.value = 'test-dashscope-key'
    keyInput.dispatchEvent(new Event('input'))
    await flush()
    button('保存密钥').click()
    await flush()

    expect(core).toHaveBeenCalledWith(
      'videoProject.setAnalysisConfig',
      expect.objectContaining({
        transcriptionProvider: 'fun-asr',
        funAsrApiKey: 'test-dashscope-key',
      }),
    )
    expect(keyInput.value).toBe('')
    expect(
      root.querySelector('[data-testid="asr-ready-badge"]')?.textContent,
    ).toContain('转写已就绪')
    expect(
      root.querySelector('[data-testid="tts-ready-badge"]')?.textContent,
    ).toContain('配音已就绪')

    button('移除密钥').click()
    await flush()
    expect(core).toHaveBeenCalledWith(
      'videoProject.setAnalysisConfig',
      expect.objectContaining({ funAsrApiKey: null }),
    )
  })

  it('switches to local Qwen3 mode, shows compact hardware advisor, and triggers one-click install', async () => {
    const root = mountSection()
    await flush()

    button('本地开源 Qwen3').click()
    await flush()

    expect(core).toHaveBeenCalledWith(
      'videoProject.setAnalysisConfig',
      expect.objectContaining({
        speechPreset: 'local',
        transcriptionProvider: 'qwen-local',
        ttsProvider: 'qwen-local-tts',
      }),
    )
    const advisor = root.querySelector('[data-testid="hardware-advisor-card"]')
    expect(advisor?.textContent).toContain('Apple M5 Pro')
    expect(advisor?.textContent).toContain('本机非常流畅')
    expect(root.querySelector('#analysis-fun-asr-key')).toBeNull()

    const installBtn = root.querySelector(
      '[data-testid="local-speech-install-btn"]',
    ) as HTMLButtonElement
    installBtn.click()
    await flush()

    expect(core).toHaveBeenCalledWith(
      'videoProject.installLocalSpeech',
      expect.objectContaining({
        components: ['runtime', 'asr', 'tts'],
      }),
    )
  })

  it('shows a migration banner when legacy Whisper config is loaded and migrates in one click', async () => {
    config.transcriptionProvider = 'whisper'
    const root = mountSection()
    await flush()

    const notice = root.querySelector('[data-testid="legacy-whisper-notice"]')
    expect(notice).not.toBeNull()
    expect(notice?.textContent).toContain('检测到旧版 Whisper 配置')

    const migrateBtn = root.querySelector(
      '[data-testid="migrate-whisper-local"]',
    ) as HTMLButtonElement
    migrateBtn.click()
    await flush()

    expect(config.transcriptionProvider).toBe('qwen-local')
    expect(config.ttsProvider).toBe('qwen-local-tts')
    expect(
      root.querySelector('[data-testid="legacy-whisper-notice"]'),
    ).toBeNull()
  })

  it('keeps Fun-ASR hotwords and engine mix-and-match inside the collapsed Advanced SettingsCard', async () => {
    funAsrConfigured = true
    const root = mountSection()
    await flush()

    expect(root.querySelector('#analysis-fun-asr-hotwords')).toBeNull()
    button('高级选项').click()
    await flush()

    const hotwords = root.querySelector(
      '#analysis-fun-asr-hotwords',
    ) as HTMLTextAreaElement
    expect(hotwords).not.toBeNull()
    hotwords.value = 'Cutroom\n月池, Cutroom'
    hotwords.dispatchEvent(new Event('input'))
    await flush()
    button('保存热词').click()
    await flush()

    expect(core).toHaveBeenCalledWith(
      'videoProject.setAnalysisConfig',
      expect.objectContaining({
        funAsrHotwords: ['Cutroom', '月池'],
      }),
    )
  })

  it('displays default project workspace path and supports changing and resetting it', async () => {
    const root = mountSection()
    await flush()

    expect(root.textContent).toContain('/Users/tester/.cutroom/projects')
    selectDirectory.mockResolvedValueOnce(
      '/Users/tester/Videos/CutroomProjects',
    )
    const chooseBtn = root.querySelector(
      '[data-testid="workspace-dir-choose"]',
    ) as HTMLButtonElement
    chooseBtn.click()
    await flush()

    expect(core).toHaveBeenCalledWith('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: '/Users/tester/Videos/CutroomProjects',
    })
    expect(root.textContent).toContain('/Users/tester/Videos/CutroomProjects')

    const resetBtn = root.querySelector(
      '[data-testid="workspace-dir-reset"]',
    ) as HTMLButtonElement
    resetBtn.click()
    await flush()
    expect(core).toHaveBeenCalledWith('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: null,
    })
  })
})
