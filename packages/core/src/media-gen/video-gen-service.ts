import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { dirname, join } from 'node:path'
import { persistGeneratedVideo } from './video-receipts'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'
import type {
  AliyunRegion,
  AliyunVideoModel,
  MediaSuiteConfigService,
  VolcengineVideoModel,
} from './media-suite-config'

export type VideoGenProviderId = 'aliyun_wan' | 'volcengine_seedance'

export interface VideoGenConfigPublic {
  seedance: {
    hasApiKey: boolean
    apiKeyMask: string
    model: VolcengineVideoModel
    ratio: '16:9' | '9:16' | '1:1'
    duration: number
  }
  aliyun: {
    hasApiKey: boolean
    apiKeyMask: string
    model: AliyunVideoModel
  }
}

export interface VideoGenConfigPatch {
  seedance?: {
    apiKey?: string
    model?: VolcengineVideoModel
    ratio?: '16:9' | '9:16' | '1:1'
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
  seedance: {
    apiKey: string
    model: VolcengineVideoModel
    ratio: '16:9' | '9:16' | '1:1'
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
    seedance: {
      apiKey: '',
      model: 'doubao-seedance-2-5',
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
      if (raw.routing.videoProvider === 'aliyun') {
        return {
          provider: 'aliyun_wan',
          model: raw.aliyun.videoModel,
          hasApiKey: Boolean(raw.aliyun.apiKey),
        }
      }
      return {
        provider: 'volcengine_seedance',
        model: raw.volcengine.videoModel,
        hasApiKey: Boolean(raw.volcengine.arkApiKey),
      }
    }
    const cfg = this.loadRaw()
    return {
      provider: 'volcengine_seedance',
      model: cfg.seedance.model,
      hasApiKey: Boolean(cfg.seedance.apiKey),
    }
  }

  private resolveEffectiveSettings(provider: VideoGenProviderId): {
    apiKey: string
    model: string
    workspaceId?: string
    region?: AliyunRegion
    ratio?: '16:9' | '9:16' | '1:1'
    duration: number
  } {
    const legacy = this.loadRaw()
    const raw = this.suite?.loadRaw()
    if (provider === 'aliyun_wan') {
      return {
        apiKey: raw?.aliyun.apiKey ?? '',
        workspaceId: raw?.aliyun.workspaceId ?? '',
        region: raw?.aliyun.region ?? 'cn-beijing',
        model: raw?.aliyun.videoModel ?? 'wan3.0-video',
        duration: 5,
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
    const sdKey = raw?.volcengine.arkApiKey || cfg.seedance.apiKey
    const aliKey = raw?.aliyun.apiKey || ''
    return {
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
        model: raw?.aliyun.videoModel ?? 'wan3.0-video',
      },
    }
  }

  saveConfig(patch: VideoGenConfigPatch): VideoGenConfigPublic {
    const cur = this.loadRaw()
    const next: StoredVideoGenConfig = {
      schemaVersion: 1,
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
        ? '请先在「设置 › 媒体引擎 › 云凭据」填入阿里云百炼 API Key。'
        : '请先在「设置 › 媒体引擎 › 云凭据」填入火山方舟 Ark API Key。'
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
        const region = settings.region ?? 'cn-beijing'
        const base = settings.workspaceId
          ? `https://${settings.workspaceId}.${region}.maas.aliyuncs.com`
          : 'https://dashscope.aliyuncs.com'
        endpoint = `${base}/api/v1/services/aigc/video-generation/video-synthesis`
        headers['X-DashScope-Async'] = 'enable'
        requestBody = {
          model: settings.model,
          input: { prompt },
          parameters: { size: '1280*720', duration: settings.duration },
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
      const taskId = aliyun ? body.output?.task_id : body.id
      if (!response.ok || !taskId)
        throw new Error(
          body.error?.message ||
            body.message ||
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
    const settings = this.resolveEffectiveSettings(provider)
    const region = settings.region ?? 'cn-beijing'
    const endpoint = aliyun
      ? `${settings.workspaceId ? `https://${settings.workspaceId}.${region}.maas.aliyuncs.com` : 'https://dashscope.aliyuncs.com'}/api/v1/tasks/`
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
    const task = aliyun ? (body.output ?? body) : body
    const status = String(
      (aliyun ? task.task_status : task.status) ?? 'unknown',
    )
    const failed =
      !response.ok ||
      /^(failed|expired|cancelled|canceled|error)$/i.test(status)
    const videoUrl = aliyun ? task.video_url : task.content?.video_url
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
    const prefix = aliyun ? 'wan-' : 'seedance-'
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
