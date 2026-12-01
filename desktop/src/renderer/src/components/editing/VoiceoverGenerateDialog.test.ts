// @vitest-environment jsdom
import { createApp, nextTick, reactive, ref, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VoiceoverGenerateDialog from './VoiceoverGenerateDialog.vue'

const { core, refreshFromDisk, openSettings } = vi.hoisted(() => ({
  core: vi.fn(),
  refreshFromDisk: vi.fn(),
  openSettings: vi.fn(),
}))

const workspaceState = reactive({
  sessionId: 'session-1',
  project: { revision: 7 },
  playhead: 2.5,
})

vi.mock('../../api/http', () => ({ core }))
vi.mock('../settings/useSettingsRoute', () => ({
  useSettingsRoute: () => ({ openSettings }),
}))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => ({
    state: workspaceState,
    refreshFromDisk,
  }),
}))

let app: App | undefined
let root: HTMLDivElement

beforeEach(() => {
  refreshFromDisk.mockResolvedValue(undefined)
  core.mockImplementation(async (op: string) => {
    if (op === 'videoProject.analysisStatus') {
      return {
        transcriptionProvider: 'fun-asr',
        funAsrConfigured: true,
        ffmpegPath: '/usr/bin/ffmpeg',
        whisperPath: null,
        modelPath: null,
        ready: true,
        language: 'zh',
        autoTranscribe: false,
        ttsProvider: 'aliyun-qwen-tts',
        ttsVoice: 'Cherry',
        ttsModel: 'qwen3-tts-flash',
        ttsReady: true,
        localModelTier: '0.6b',
        localHfMirror: 'official',
        localRuntime: {
          backend: 'mlx',
          tier: '0.6b',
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
            tier: '0.6b',
            asrRepo: 'a',
            alignerRepo: 'b',
            ttsRepo: 'c',
          },
        },
        voices: [
          {
            id: 'Cherry',
            label: 'Cherry（阳光女声）',
            description: '清亮自然',
            providers: ['aliyun-qwen-tts'],
          },
        ],
      }
    }
    if (op === 'videoProject.previewTts') {
      return {
        url: 'app://workspace-media/preview-1',
        duration: 2.0,
        provider: 'aliyun-qwen-tts',
        model: 'qwen3-tts-flash',
        voice: 'Cherry',
      }
    }
    if (op === 'videoProject.generateVoiceover') {
      return {
        asset: { id: 'a-tts' },
        clipId: 'c-tts',
        subtitleId: 's-tts',
      }
    }
    throw new Error(op)
  })
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  root.remove()
  document.body.innerHTML = ''
  core.mockReset()
  refreshFromDisk.mockReset()
})

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

describe('VoiceoverGenerateDialog', () => {
  it('previews and generates TTS voiceover at the playhead with a synced subtitle', async () => {
    const open = ref(true)
    app = createApp(VoiceoverGenerateDialog, {
      open: open.value,
      'onUpdate:open': (v: boolean) => {
        open.value = v
      },
    })
    app.mount(root)
    await flush()

    const textarea = document.querySelector<HTMLTextAreaElement>(
      '[data-testid="voiceover-text-input"]',
    )!
    expect(textarea).not.toBeNull()
    textarea.value = '欢迎来到今天的海边 Vlog！'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    document
      .querySelector<HTMLButtonElement>(
        '[data-testid="voiceover-preview-btn"]',
      )!
      .click()
    await flush()
    expect(core).toHaveBeenCalledWith(
      'videoProject.previewTts',
      expect.objectContaining({
        text: '欢迎来到今天的海边 Vlog！',
        voice: 'Cherry',
      }),
    )

    document
      .querySelector<HTMLButtonElement>(
        '[data-testid="voiceover-generate-btn"]',
      )!
      .click()
    await flush()
    expect(core).toHaveBeenCalledWith(
      'videoProject.generateVoiceover',
      expect.objectContaining({
        sessionId: 'session-1',
        text: '欢迎来到今天的海边 Vlog！',
        voice: 'Cherry',
        expectedRevision: 7,
        insertAtTime: 2.5,
        addSubtitle: true,
      }),
    )
    expect(refreshFromDisk).toHaveBeenCalledWith('session-1')
  })
})
