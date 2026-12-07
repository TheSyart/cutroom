import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { dirname, join } from 'node:path'
import { persistGeneratedVideo } from './video-receipts'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'
import type {
  AliyunVideoModel,
  MediaSuiteConfigService,
} from './media-suite-config'

export type VideoGenProviderId =
  'aliyun_wan' | 'minimax_h3' | 'volcengine_seedance'

export interface VideoGenConfigPublic {
  minimax: {
    hasApiKey: boolean
    apiKeyMask: string
    model: 'MiniMax-H3' | 'MiniMax-H3-Highspeed' | 'MiniMax-H3-Lite'
    resolution: '768P' | '2K'
    duration: number
    generateAudio: boolean
  }
  seedance: {
    hasApiKey: boolean
    apiKeyMask: string
    model:
      | 'doubao-seedance-2-5-260628'
      | 'doubao-seedance-2-0-260128'
      | 'doubao-seedance-2-0-fast-260128'
    ratio: '16:9' | '9:16' | '1:1'
    duration: number
  }
  aliyun?: {
    hasApiKey: boolean
    apiKeyMask: string
    model: AliyunVideoModel
  }
}

export interface VideoGenConfigPatch {
  minimax?: {
    apiKey?: string
    model?: VideoGenConfigPublic['minimax']['model']
    resolution?: VideoGenConfigPublic['minimax']['resolution']
    duration?: number
    generateAudio?: boolean
  }
  seedance?: {
    apiKey?: string
    model?: VideoGenConfigPublic['seedance']['model']
    ratio?: VideoGenConfigPublic['seedance']['ratio']
    duration?: number
  }
}

export interface VideoGenTestRequest {
  provider: VideoGenProviderId
  prompt?: string
  /** If true, submits a real task and polls briefly; default submits and checks status. */
  pollOnce?: boolean
}

export interface VideoGenTestOutcome {
  ok: boolean
  provider: VideoGenProviderId
  taskId: string | null
  status: string | null
  videoUrl: string | null
  savedPath: string | null
  receiptId?: string
  message: string
}

interface StoredVideoGenConfig {
  schemaVersion: 1
  minimax: {
    apiKey: string
    model: VideoGenConfigPublic['minimax']['model']
    resolution: VideoGenConfigPublic['minimax']['resolution']
    duration: number
    generateAudio: boolean
  }
  seedance: {
    apiKey: string
    model: VideoGenConfigPublic['seedance']['model']
    ratio: VideoGenConfigPublic['seedance']['ratio']
    duration: number
  }
}

const VIDEO_GEN_CONFIG_FILE = 'video_gen_config.json'

function maskKey(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  if (s.length <= 8) return '••••••••'
  return `${s.slice(0, 4)}••••••••${s.slice(-4)}`
}

function defaultStored(): StoredVideoGenConfig {
  return {
    schemaVersion: 1,
    minimax: {
      apiKey: '',
      model: 'MiniMax-H3',
      resolution: '768P',
      duration: 6,
      generateAudio: true,
    },
    seedance: {
      apiKey: '',
      model: 'doubao-seedance-2-5-260628',
      ratio: '16:9',
      duration: 5,
    },
  }
}

export class VideoGenService {
  private readonly configPath: string

  constructor(
    private readonly stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly suite?: MediaSuiteConfigService,
  ) {
    this.configPath = join(stateRoot, VIDEO_GEN_CONFIG_FILE)
  }

  resolveActiveProvider(): {
    provider: VideoGenProviderId
    model: string
    hasApiKey: boolean
  } {
    if (this.suite) {
      const raw = this.suite.loadRaw()
      if (raw.activeProvider === 'aliyun') {
        return {
          provider: 'aliyun_wan',
          model: raw.aliyun.videoModel,
          hasApiKey: Boolean(raw.aliyun.apiKey),
        }
      }
      if (raw.activeProvider === 'minimax') {
        return {
          provider: 'minimax_h3',
          model: raw.minimax.videoModel,
          hasApiKey: Boolean(raw.minimax.apiKey),
        }
      }
      return {
        provider: 'volcengine_seedance',
        model: raw.volcengine.videoModel,
        hasApiKey: Boolean(raw.volcengine.arkApiKey),
      }
    }
    const cfg = this.loadRaw()
    if (cfg.seedance.apiKey) {
      return {
        provider: 'volcengine_seedance',
        model: cfg.seedance.model,
        hasApiKey: true,
      }
    }
    return {
      provider: 'minimax_h3',
      model: cfg.minimax.model,
      hasApiKey: Boolean(cfg.minimax.apiKey),
    }
  }

  private resolveEffectiveSettings(provider: VideoGenProviderId): {
    apiKey: string
    model: string
    workspaceId?: string
    region?: 'cn' | 'global'
    resolution?: '768P' | '2K'
    ratio?: '16:9' | '9:16' | '1:1'
    duration: number
    generateAudio?: boolean
  } {
    const legacy = this.loadRaw()
    const raw = this.suite?.loadRaw()
    if (provider === 'aliyun_wan') {
      return {
        apiKey: raw?.aliyun.apiKey ?? '',
        workspaceId: raw?.aliyun.workspaceId ?? '',
        model: raw?.aliyun.videoModel ?? 'wan2.7-t2v',
        duration: 5,
      }
    }
    if (provider === 'minimax_h3') {
      return {
        apiKey: raw?.minimax.apiKey || legacy.minimax.apiKey,
        region: raw?.minimax.region ?? 'cn',
        model: raw?.minimax.videoModel ?? legacy.minimax.model,
        resolution: raw?.minimax.videoResolution ?? legacy.minimax.resolution,
        duration: raw?.minimax.videoDuration ?? legacy.minimax.duration,
        generateAudio:
          raw?.minimax.generateAudio ?? legacy.minimax.generateAudio,
      }
    }
    return {
      apiKey: raw?.volcengine.arkApiKey || legacy.seedance.apiKey,
      model: raw?.volcengine.videoModel ?? legacy.seedance.model,
      ratio: raw?.volcengine.videoRatio ?? legacy.seedance.ratio,
      duration: raw?.volcengine.videoDuration ?? legacy.seedance.duration,
    }
  }

  private openSecret(value: string, ctx: string): string {
    if (!value) return ''
    if (!this.sealer || !isSealedSecret(value)) return value
    try {
      return this.sealer.open(value, ctx)
    } catch {
      return ''
    }
  }

  private sealSecret(value: string, ctx: string): string {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (!this.sealer) return trimmed
    return this.sealer.seal(trimmed, ctx)
  }

  private loadRaw(): StoredVideoGenConfig {
    const base = defaultStored()
    if (!existsSync(this.configPath)) return base
    try {
      const parsed = JSON.parse(
        readFileSync(this.configPath, 'utf8'),
      ) as Partial<StoredVideoGenConfig>
      return {
        schemaVersion: 1,
        minimax: {
          ...base.minimax,
          ...(parsed.minimax ?? {}),
          apiKey: this.openSecret(
            String(parsed.minimax?.apiKey ?? ''),
            `${VIDEO_GEN_CONFIG_FILE}#minimax/apiKey`,
          ),
        },
        seedance: {
          ...base.seedance,
          ...(parsed.seedance ?? {}),
          apiKey: this.openSecret(
            String(parsed.seedance?.apiKey ?? ''),
            `${VIDEO_GEN_CONFIG_FILE}#seedance/apiKey`,
          ),
        },
      }
    } catch {
      return base
    }
  }

  getPublicConfig(): VideoGenConfigPublic {
    const cfg = this.loadRaw()
    const raw = this.suite?.loadRaw()
    const mmKey = raw?.minimax.apiKey || cfg.minimax.apiKey
    const sdKey = raw?.volcengine.arkApiKey || cfg.seedance.apiKey
    const aliKey = raw?.aliyun.apiKey || ''
    return {
      minimax: {
        hasApiKey: Boolean(mmKey),
        apiKeyMask: maskKey(mmKey),
        model: raw?.minimax.videoModel ?? cfg.minimax.model,
        resolution: raw?.minimax.videoResolution ?? cfg.minimax.resolution,
        duration: raw?.minimax.videoDuration ?? cfg.minimax.duration,
        generateAudio: raw?.minimax.generateAudio ?? cfg.minimax.generateAudio,
      },
      seedance: {
        hasApiKey: Boolean(sdKey),
        apiKeyMask: maskKey(sdKey),
        model: raw?.volcengine.videoModel ?? cfg.seedance.model,
        ratio: raw?.volcengine.videoRatio ?? cfg.seedance.ratio,
        duration: raw?.volcengine.videoDuration ?? cfg.seedance.duration,
      },
      aliyun: {
        hasApiKey: Boolean(aliKey),
        apiKeyMask: maskKey(aliKey),
        model: raw?.aliyun.videoModel ?? 'wan2.7-t2v',
      },
    }
  }

  saveConfig(patch: VideoGenConfigPatch): VideoGenConfigPublic {
    const cur = this.loadRaw()
    const next: StoredVideoGenConfig = {
      schemaVersion: 1,
      minimax: {
        ...cur.minimax,
        ...(patch.minimax ?? {}),
        apiKey:
          patch.minimax?.apiKey !== undefined
            ? patch.minimax.apiKey.trim()
            : cur.minimax.apiKey,
      },
      seedance: {
        ...cur.seedance,
        ...(patch.seedance ?? {}),
        apiKey:
          patch.seedance?.apiKey !== undefined
            ? patch.seedance.apiKey.trim()
            : cur.seedance.apiKey,
      },
    }
    const persisted: StoredVideoGenConfig = {
      schemaVersion: 1,
      minimax: {
        ...next.minimax,
        apiKey: this.sealSecret(
          next.minimax.apiKey,
          `${VIDEO_GEN_CONFIG_FILE}#minimax/apiKey`,
        ),
      },
      seedance: {
        ...next.seedance,
        apiKey: this.sealSecret(
          next.seedance.apiKey,
          `${VIDEO_GEN_CONFIG_FILE}#seedance/apiKey`,
        ),
      },
    }
    mkdirSync(dirname(this.configPath), { recursive: true })
    durableReplaceSync(
      this.configPath,
      `${JSON.stringify(persisted, null, 2)}\n`,
    )
    return this.getPublicConfig()
  }

  async testInvoke(req: VideoGenTestRequest): Promise<VideoGenTestOutcome> {
    const settings = this.resolveEffectiveSettings(req.provider)
    const aliyun = req.provider === 'aliyun_wan'
    const minimax = req.provider === 'minimax_h3'
    const prompt =
      req.prompt?.trim() ||
      'A calm golden sunset over ocean waves, cinematic 24fps shot.'
    const content = [{ type: 'text', text: prompt }]
    const outcome: VideoGenTestOutcome = {
      ok: false,
      provider: req.provider,
      taskId: null,
      status: null,
      videoUrl: null,
      savedPath: null,
      message: '',
    }
    if (!settings.apiKey) {
      outcome.message = aliyun
        ? '请先在「设置 › 媒体引擎」填入阿里云百炼 API Key。'
        : minimax
          ? '请先填入 MiniMax API Key。'
          : '请先填入火山方舟 ARK API Key。'
      return outcome
    }
    try {
      let endpoint: string
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + settings.apiKey,
      }
      let requestBody: Record<string, unknown>
      if (aliyun) {
        const base = settings.workspaceId
          ? `https://${settings.workspaceId}.cn-beijing.maas.aliyuncs.com`
          : 'https://dashscope.aliyuncs.com'
        endpoint = `${base}/api/v1/services/aigc/video-generation/video-synthesis`
        headers['X-DashScope-Async'] = 'enable'
        requestBody = {
          model: settings.model,
          input: { prompt },
          parameters: { size: '1280*720', duration: settings.duration },
        }
      } else if (minimax) {
        const host =
          settings.region === 'global'
            ? 'https://api.minimax.io'
            : 'https://api.minimaxi.com'
        endpoint = `${host}/v2/video_generation`
        requestBody = {
          model: settings.model,
          content,
          duration: settings.duration,
          resolution: settings.resolution ?? '768P',
          ratio: '16:9',
          generate_audio: settings.generateAudio ?? true,
        }
      } else {
        endpoint =
          'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks'
        requestBody = {
          model: settings.model,
          content,
          duration: settings.duration,
          ratio: settings.ratio ?? '16:9',
        }
      }
      const response = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      })
      const body = await response.json()
      const taskId = aliyun
        ? body.output?.task_id
        : minimax
          ? body.task_id
          : body.id
      if (
        !response.ok ||
        !taskId ||
        Number(body.base_resp?.status_code ?? 0) !== 0
      )
        throw new Error(
          body.error?.message ||
            body.message ||
            body.base_resp?.status_msg ||
            '提交视频任务失败 (HTTP ' + response.status + ')',
        )
      Object.assign(outcome, {
        ok: true,
        taskId: String(taskId),
        status: (aliyun ? body.output?.task_status : body.status) || 'queued',
        message: '视频生成任务已提交',
      })
      if (req.pollOnce === false) return outcome
      return await this.queryTask(
        req.provider,
        String(taskId),
        prompt,
        settings.model,
        settings.apiKey,
      )
    } catch (error) {
      return {
        ...outcome,
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /** Resume the provider job by ID. A retry only polls the same submitted task. */
  async awaitResult(input: {
    provider: VideoGenProviderId
    taskId: string
    prompt: string
    model?: string
    signal?: AbortSignal
  }): Promise<VideoGenTestOutcome> {
    const settings = this.resolveEffectiveSettings(input.provider)
    if (!settings.apiKey) throw new Error('视频生成平台未配置密钥。')
    const deadline = AbortSignal.timeout(15 * 60_000)
    const signal = input.signal
      ? AbortSignal.any([input.signal, deadline])
      : deadline
    while (true) {
      signal.throwIfAborted()
      const result = await this.queryTask(
        input.provider,
        input.taskId,
        input.prompt,
        input.model ?? settings.model,
        settings.apiKey,
        signal,
      )
      if (!result.ok || result.savedPath) return result
      await delay(3000, undefined, { signal })
    }
  }

  private async queryTask(
    provider: VideoGenProviderId,
    taskId: string,
    prompt: string,
    model: string,
    apiKey: string,
    signal?: AbortSignal,
  ): Promise<VideoGenTestOutcome> {
    const aliyun = provider === 'aliyun_wan'
    const minimax = provider === 'minimax_h3'
    const settings = this.resolveEffectiveSettings(provider)
    const endpoint = aliyun
      ? `${settings.workspaceId ? `https://${settings.workspaceId}.cn-beijing.maas.aliyuncs.com` : 'https://dashscope.aliyuncs.com'}/api/v1/tasks/`
      : minimax
        ? `${settings.region === 'global' ? 'https://api.minimax.io' : 'https://api.minimaxi.com'}/v2/query/video_generation/`
        : 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/'
    const response = await this.fetchImpl(
      endpoint + encodeURIComponent(taskId),
      {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + apiKey },
        signal,
      },
    )
    const body = await response.json()
    const task = aliyun
      ? (body.output ?? body)
      : minimax
        ? (body.task ?? body)
        : body
    const status = String(
      (aliyun ? task.task_status : task.status) ?? 'unknown',
    )
    const failed =
      !response.ok ||
      Number(body.base_resp?.status_code ?? 0) !== 0 ||
      /^(failed|expired|cancelled|canceled|error)$/i.test(status)
    const videoUrl = aliyun
      ? task.video_url
      : minimax
        ? task.content?.url
        : task.content?.video_url
    const outcome: VideoGenTestOutcome = {
      ok: !failed,
      provider,
      taskId,
      status,
      videoUrl: null,
      savedPath: null,
      message: failed
        ? String(
            task.error?.message ||
              task.message ||
              body.message ||
              body.base_resp?.status_msg ||
              '视频任务失败 (' + status + ')',
          )
        : '视频任务状态 ' + status,
    }
    if (failed) return outcome
    if (!videoUrl) {
      if (/^(success|succeeded|completed)$/i.test(status))
        return {
          ...outcome,
          ok: false,
          message: '视频任务已结束，但平台未返回生成原文件。',
        }
      return outcome
    }
    if (typeof videoUrl !== 'string' || new URL(videoUrl).protocol !== 'https:')
      throw new Error('视频平台返回了无效的下载地址。')
    const media = await this.fetchImpl(videoUrl, { signal })
    if (!media.ok)
      throw new Error('下载生成视频失败 (HTTP ' + media.status + ')')
    const bytes = Buffer.from(await media.arrayBuffer())
    signal?.throwIfAborted()
    if (bytes.length < 12 || bytes.toString('ascii', 4, 8) !== 'ftyp')
      throw new Error('视频平台返回的文件不是有效的 MP4。')
    const prefix = aliyun ? 'wan-' : minimax ? 'minimax-' : 'seedance-'
    const fileName = prefix + taskId.replace(/[^A-Za-z0-9._-]/g, '_') + '.mp4'
    const artifact = await persistGeneratedVideo(
      this.stateRoot,
      fileName,
      bytes,
      {
        provider,
        taskId,
        model,
        operation: 'generateVideo',
        prompt,
      },
    )
    return {
      ...outcome,
      videoUrl,
      savedPath: artifact.path,
      receiptId: artifact.receipt.receiptId,
    }
  }
}
