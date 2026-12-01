import { spawn } from 'node:child_process'
import { accessSync, constants } from 'node:fs'
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { EmperorError } from '../../errors'
import type { LocalHfMirror, LocalSpeechModelTier } from './config'
import type { TranscriptSegment } from './captions'
import type { TranscriptToken } from './evidence'
import {
  probeLocalSpeechHardware,
  type LocalSpeechRuntimeBackend,
} from './hardware-advisor'
import { SPEECH_WORKER_SCRIPT } from './worker/speech-worker-source'

export interface LocalSpeechModelSet {
  backend: LocalSpeechRuntimeBackend
  tier: LocalSpeechModelTier
  asrRepo: string
  alignerRepo: string
  ttsRepo: string
}

export interface LocalSpeechRuntimeStatus {
  backend: LocalSpeechRuntimeBackend
  tier: LocalSpeechModelTier
  venvPath: string
  pythonPath: string | null
  runtimeInstalled: boolean
  asrModelDownloaded: boolean
  alignerModelDownloaded: boolean
  ttsModelDownloaded: boolean
  asrReady: boolean
  ttsReady: boolean
  cacheBytes: number
  installing: boolean
  models: LocalSpeechModelSet
}

export interface LocalSpeechSetupProgress {
  stage: 'venv' | 'packages' | 'download' | 'done' | 'error' | 'cancelled'
  percent: number
  message: string
}

export function resolveLocalSpeechModels(
  backend: LocalSpeechRuntimeBackend,
  tier: LocalSpeechModelTier,
): LocalSpeechModelSet {
  if (backend === 'mlx') {
    return tier === '1.7b'
      ? {
          backend,
          tier,
          asrRepo: 'mlx-community/Qwen3-ASR-1.7B-4bit',
          alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
          ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-4bit',
        }
      : {
          backend,
          tier,
          asrRepo: 'mlx-community/Qwen3-ASR-0.6B-8bit',
          alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
          ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit',
        }
  }
  return tier === '1.7b'
    ? {
        backend,
        tier,
        asrRepo: 'Qwen/Qwen3-ASR-1.7B',
        alignerRepo: 'Qwen/Qwen3-ForcedAligner-0.6B',
        ttsRepo: 'Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice',
      }
    : {
        backend,
        tier,
        asrRepo: 'Qwen/Qwen3-ASR-0.6B',
        alignerRepo: 'Qwen/Qwen3-ForcedAligner-0.6B',
        ttsRepo: 'Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice',
      }
}

export function hfCacheRepoDir(hfHome: string, repoId: string): string {
  const folder = `models--${repoId.replace(/\//g, '--')}`
  return join(hfHome, 'hub', folder, 'snapshots')
}

function isExecutable(path: string | null | undefined): string | null {
  if (!path) return null
  try {
    accessSync(path, constants.X_OK)
    return path
  } catch {
    return null
  }
}

async function hasCachedSnapshots(
  hfHome: string,
  repoId: string,
): Promise<boolean> {
  try {
    const snapshots = await readdir(hfCacheRepoDir(hfHome, repoId))
    return snapshots.some((entry) => !entry.startsWith('.'))
  } catch {
    return false
  }
}

async function directorySizeBytes(root: string): Promise<number> {
  let total = 0
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    const full = join(root, entry.name)
    if (entry.isSymbolicLink()) continue
    if (entry.isDirectory()) {
      total += await directorySizeBytes(full)
    } else if (entry.isFile()) {
      const info = await stat(full).catch(() => null)
      if (info) total += info.size
    }
  }
  return total
}

export function buildLocalSpeechEnv(
  hfHome: string,
  mirror: LocalHfMirror,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HF_HOME: hfHome,
    PYTHONUNBUFFERED: '1',
    TOKENIZERS_PARALLELISM: 'false',
  }
  if (mirror === 'hf-mirror') {
    env.HF_ENDPOINT = 'https://hf-mirror.com'
  } else {
    delete env.HF_ENDPOINT
  }
  return env
}

export class LocalSpeechRuntime {
  readonly runtimeDir: string
  readonly venvDir: string
  readonly hfHome: string
  private activeInstallAbort: AbortController | null = null

  constructor(private readonly stateRoot: string) {
    this.runtimeDir = join(stateRoot, 'speech-runtime')
    this.venvDir = join(this.runtimeDir, 'venv')
    this.hfHome = join(this.runtimeDir, 'hf-cache')
  }

  venvPythonPath(): string {
    return process.platform === 'win32'
      ? join(this.venvDir, 'Scripts', 'python.exe')
      : join(this.venvDir, 'bin', 'python')
  }

  resolvePython(configuredPython?: string): string | null {
    return isExecutable(configuredPython) ?? isExecutable(this.venvPythonPath())
  }

  isInstalling(): boolean {
    return this.activeInstallAbort !== null
  }

  cancelInstall(): boolean {
    if (!this.activeInstallAbort) return false
    this.activeInstallAbort.abort()
    return true
  }

  async inspectStatus(options: {
    tier: LocalSpeechModelTier
    configuredPython?: string
    backend?: LocalSpeechRuntimeBackend
  }): Promise<LocalSpeechRuntimeStatus> {
    const backend =
      options.backend ??
      (await probeLocalSpeechHardware(this.stateRoot)).runtimeBackend
    const models = resolveLocalSpeechModels(backend, options.tier)
    const pythonPath = this.resolvePython(options.configuredPython)
    let runtimeInstalled = false
    if (pythonPath) {
      try {
        const checked = await this.runWorkerJson<{
          installed?: boolean
        }>(
          pythonPath,
          ['--task', 'check', '--backend', backend],
          buildLocalSpeechEnv(this.hfHome, 'official'),
          10_000,
        )
        runtimeInstalled = Boolean(checked.installed)
      } catch {
        runtimeInstalled = false
      }
    }
    const [
      asrModelDownloaded,
      alignerModelDownloaded,
      ttsModelDownloaded,
      cacheBytes,
    ] = await Promise.all([
      hasCachedSnapshots(this.hfHome, models.asrRepo),
      hasCachedSnapshots(this.hfHome, models.alignerRepo),
      hasCachedSnapshots(this.hfHome, models.ttsRepo),
      directorySizeBytes(this.hfHome),
    ])
    return {
      backend,
      tier: options.tier,
      venvPath: this.venvDir,
      pythonPath,
      runtimeInstalled,
      asrModelDownloaded,
      alignerModelDownloaded,
      ttsModelDownloaded,
      asrReady: runtimeInstalled && asrModelDownloaded,
      ttsReady: runtimeInstalled && ttsModelDownloaded,
      cacheBytes,
      installing: this.isInstalling(),
      models,
    }
  }

  async install(options: {
    tier: LocalSpeechModelTier
    mirror: LocalHfMirror
    components?: ('runtime' | 'asr' | 'tts')[]
    configuredPython?: string
    onProgress?: (progress: LocalSpeechSetupProgress) => void
  }): Promise<LocalSpeechRuntimeStatus> {
    if (this.activeInstallAbort) {
      throw new EmperorError(
        '本地语音模型正在安装中，请等待完成或先取消当前任务。',
        'local_speech_install_busy',
      )
    }
    const controller = new AbortController()
    this.activeInstallAbort = controller
    const signal = controller.signal
    const components = new Set(options.components ?? ['runtime', 'asr', 'tts'])

    try {
      const hardware = await probeLocalSpeechHardware(this.stateRoot)
      const backend = hardware.runtimeBackend
      const models = resolveLocalSpeechModels(backend, options.tier)
      const env = buildLocalSpeechEnv(this.hfHome, options.mirror)
      await mkdir(this.runtimeDir, { recursive: true })
      await mkdir(this.hfHome, { recursive: true })

      let pythonPath = this.resolvePython(options.configuredPython)
      if (!pythonPath) {
        options.onProgress?.({
          stage: 'venv',
          percent: 5,
          message: '正在创建独立 Python 虚拟环境…',
        })
        if (hardware.uvPath) {
          await this.runProcess(
            hardware.uvPath,
            ['venv', this.venvDir, '--python', '3.12'],
            env,
            signal,
            120_000,
          ).catch(async () => {
            await this.runProcess(
              hardware.uvPath!,
              ['venv', this.venvDir],
              env,
              signal,
              120_000,
            )
          })
        } else if (hardware.pythonPath) {
          await this.runProcess(
            hardware.pythonPath,
            ['-m', 'venv', this.venvDir],
            env,
            signal,
            120_000,
          )
        } else {
          throw new EmperorError(
            '未检测到 Python 3 或 uv，请先安装 Python 3.10+ 或 uv 后重试。',
            'local_speech_python_missing',
          )
        }
        pythonPath = this.resolvePython(options.configuredPython)
        if (!pythonPath) {
          throw new EmperorError(
            '虚拟环境创建完成但找不到 Python 可执行文件。',
            'local_speech_install_failed',
          )
        }
      }

      if (components.has('runtime')) {
        options.onProgress?.({
          stage: 'packages',
          percent: 20,
          message:
            backend === 'mlx'
              ? '正在安装 Apple MLX 语音依赖（mlx-audio、huggingface_hub）…'
              : '正在安装官方 Qwen3 语音依赖（qwen-asr、qwen-tts、huggingface_hub）…',
        })
        const packages =
          backend === 'mlx'
            ? ['mlx-audio', 'huggingface_hub', 'soundfile']
            : ['qwen-asr', 'qwen-tts', 'huggingface_hub', 'soundfile']
        if (hardware.uvPath) {
          await this.runProcess(
            hardware.uvPath,
            [
              'pip',
              'install',
              '--python',
              pythonPath,
              '--upgrade',
              ...packages,
            ],
            env,
            signal,
            15 * 60 * 1000,
          )
        } else {
          await this.runProcess(
            pythonPath,
            ['-m', 'pip', 'install', '--upgrade', ...packages],
            env,
            signal,
            15 * 60 * 1000,
          )
        }
      }

      const repos: string[] = []
      if (components.has('asr')) {
        repos.push(models.asrRepo, models.alignerRepo)
      }
      if (components.has('tts')) {
        repos.push(models.ttsRepo)
      }
      if (repos.length > 0) {
        options.onProgress?.({
          stage: 'download',
          percent: 50,
          message: `正在从 ${options.mirror === 'hf-mirror' ? 'HF-Mirror 国内镜像' : 'HuggingFace'} 下载开源权重…`,
        })
        const args = [
          '--task',
          'download',
          '--backend',
          backend,
          ...repos.flatMap((repo) => ['--repo', repo]),
        ]
        await this.runWorkerJson(
          pythonPath,
          args,
          env,
          30 * 60 * 1000,
          signal,
          (percent, message) => {
            options.onProgress?.({
              stage: 'download',
              percent: Math.round(50 + percent * 0.48),
              message,
            })
          },
        )
      }

      const status = await this.inspectStatus({
        tier: options.tier,
        configuredPython: options.configuredPython,
        backend,
      })
      options.onProgress?.({
        stage: 'done',
        percent: 100,
        message: '本地开源 Qwen3 语音套件安装完成，可立即离线使用。',
      })
      return status
    } catch (cause) {
      if (signal.aborted) {
        options.onProgress?.({
          stage: 'cancelled',
          percent: 0,
          message: '已取消本地语音模型安装。',
        })
        throw new EmperorError(
          '本地语音模型安装已取消。',
          'local_speech_cancelled',
        )
      }
      const text = cause instanceof Error ? cause.message : String(cause)
      options.onProgress?.({
        stage: 'error',
        percent: 0,
        message: text,
      })
      if (cause instanceof EmperorError) throw cause
      throw new EmperorError(
        `本地语音模型安装失败：${text}`,
        'local_speech_install_failed',
      )
    } finally {
      if (this.activeInstallAbort === controller) {
        this.activeInstallAbort = null
      }
    }
  }

  async transcribe(options: {
    wav: string
    language: 'auto' | 'zh' | 'en'
    tier: LocalSpeechModelTier
    mirror: LocalHfMirror
    configuredPython?: string
    signal?: AbortSignal
    onProgress?: (percent: number, message: string) => void
  }): Promise<{ segments: TranscriptSegment[]; tokens: TranscriptToken[] }> {
    const pythonPath = this.resolvePython(options.configuredPython)
    if (!pythonPath) {
      throw new EmperorError(
        '尚未安装本地 Qwen3 语音环境，请先在「设置 › 媒体与语音」中点击一键安装。',
        'local_speech_not_installed',
      )
    }
    const hardware = await probeLocalSpeechHardware(this.stateRoot)
    const models = resolveLocalSpeechModels(
      hardware.runtimeBackend,
      options.tier,
    )
    const result = await this.runWorkerJson<{
      segments?: TranscriptSegment[]
      tokens?: TranscriptToken[]
    }>(
      pythonPath,
      [
        '--task',
        'asr',
        '--backend',
        hardware.runtimeBackend,
        '--model',
        models.asrRepo,
        '--aligner',
        models.alignerRepo,
        '--wav',
        options.wav,
        '--language',
        options.language,
      ],
      buildLocalSpeechEnv(this.hfHome, options.mirror),
      15 * 60 * 1000,
      options.signal,
      options.onProgress,
    )
    return {
      segments: result.segments ?? [],
      tokens: result.tokens ?? [],
    }
  }

  async synthesize(options: {
    text: string
    voice: string
    language: 'auto' | 'zh' | 'en'
    instruct?: string
    outputPath: string
    tier: LocalSpeechModelTier
    mirror: LocalHfMirror
    configuredPython?: string
    signal?: AbortSignal
    onProgress?: (percent: number, message: string) => void
  }): Promise<{
    path: string
    duration: number
    model: string
    voice: string
  }> {
    const text = options.text.trim()
    if (!text) {
      throw new EmperorError('配音文案不能为空。', 'tts_invalid_input')
    }
    const pythonPath = this.resolvePython(options.configuredPython)
    if (!pythonPath) {
      throw new EmperorError(
        '尚未安装本地 Qwen3 语音环境，请先在「设置 › 媒体与语音」中点击一键安装。',
        'local_speech_not_installed',
      )
    }
    const hardware = await probeLocalSpeechHardware(this.stateRoot)
    const models = resolveLocalSpeechModels(
      hardware.runtimeBackend,
      options.tier,
    )
    const result = await this.runWorkerJson<{
      path?: string
      duration?: number
    }>(
      pythonPath,
      [
        '--task',
        'tts',
        '--backend',
        hardware.runtimeBackend,
        '--model',
        models.ttsRepo,
        '--text',
        text,
        '--voice',
        options.voice || 'Vivian',
        '--language',
        options.language,
        ...(options.instruct?.trim()
          ? ['--instruct', options.instruct.trim()]
          : []),
        '--output',
        options.outputPath,
      ],
      buildLocalSpeechEnv(this.hfHome, options.mirror),
      10 * 60 * 1000,
      options.signal,
      options.onProgress,
    )
    return {
      path: result.path || options.outputPath,
      duration: typeof result.duration === 'number' ? result.duration : 0,
      model: models.ttsRepo,
      voice: options.voice || 'Vivian',
    }
  }

  private async ensureWorkerScript(): Promise<string> {
    await mkdir(this.runtimeDir, { recursive: true })
    const scriptPath = join(this.runtimeDir, 'speech_worker.py')
    const current = await readFile(scriptPath, 'utf8').catch(() => null)
    if (current !== SPEECH_WORKER_SCRIPT) {
      await writeFile(scriptPath, SPEECH_WORKER_SCRIPT, {
        encoding: 'utf8',
        mode: 0o700,
      })
    }
    return scriptPath
  }

  private async runWorkerJson<T>(
    pythonPath: string,
    workerArgs: string[],
    env: NodeJS.ProcessEnv,
    timeoutMs: number,
    signal?: AbortSignal,
    onProgress?: (percent: number, message: string) => void,
  ): Promise<T> {
    const scriptPath = await this.ensureWorkerScript()
    return new Promise((resolvePromise, rejectPromise) => {
      if (signal?.aborted) {
        rejectPromise(
          new EmperorError('本地语音任务已取消。', 'local_speech_cancelled'),
        )
        return
      }
      const child = spawn(pythonPath, [scriptPath, ...workerArgs], {
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let stdout = ''
      let stderrBuf = ''
      let lastErrorLine = ''
      let settled = false
      const finishError = (cause: Error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        try {
          child.kill('SIGKILL')
        } catch {
          // Process already exited.
        }
        rejectPromise(cause)
      }
      const onAbort = () =>
        finishError(
          new EmperorError('本地语音任务已取消。', 'local_speech_cancelled'),
        )
      const timer = setTimeout(
        () =>
          finishError(
            new EmperorError('本地语音模型执行超时。', 'local_speech_failed'),
          ),
        timeoutMs,
      )
      signal?.addEventListener('abort', onAbort, { once: true })
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk: string) => {
        stdout += chunk
      })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk: string) => {
        stderrBuf += chunk
        let idx = stderrBuf.indexOf('\n')
        while (idx >= 0) {
          const line = stderrBuf.slice(0, idx).trim()
          stderrBuf = stderrBuf.slice(idx + 1)
          if (line.startsWith('{')) {
            try {
              const parsed = JSON.parse(line) as {
                type?: string
                percent?: number
                message?: string
              }
              if (
                parsed.type === 'progress' &&
                typeof parsed.percent === 'number' &&
                typeof parsed.message === 'string'
              ) {
                onProgress?.(parsed.percent, parsed.message)
              }
            } catch {
              lastErrorLine = line
            }
          } else if (line) {
            lastErrorLine = line
          }
          idx = stderrBuf.indexOf('\n')
        }
      })
      child.on('error', (cause) => {
        finishError(
          new EmperorError(
            `无法启动本地语音工作进程：${cause.message}`,
            'local_speech_failed',
          ),
        )
      })
      child.on('close', (exitCode) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        if (exitCode !== 0) {
          const tail = (stderrBuf.trim() || lastErrorLine).slice(0, 240)
          rejectPromise(
            new EmperorError(
              tail
                ? `本地语音模型运行失败：${tail}`
                : `本地语音模型运行失败（退出码 ${exitCode ?? 'unknown'}）。`,
              'local_speech_failed',
            ),
          )
          return
        }
        try {
          const lastJsonLine = stdout
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .at(-1)
          if (!lastJsonLine) throw new Error('empty worker output')
          resolvePromise(JSON.parse(lastJsonLine) as T)
        } catch {
          rejectPromise(
            new EmperorError(
              '本地语音模型返回了无法解析的结果。',
              'local_speech_failed',
            ),
          )
        }
      })
    })
  }

  private runProcess(
    executable: string,
    args: string[],
    env: NodeJS.ProcessEnv,
    signal: AbortSignal,
    timeoutMs: number,
  ): Promise<void> {
    return new Promise((resolvePromise, rejectPromise) => {
      if (signal.aborted) {
        rejectPromise(
          new EmperorError('本地语音安装已取消。', 'local_speech_cancelled'),
        )
        return
      }
      const child = spawn(executable, args, {
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let stderrTail = ''
      let settled = false
      const fail = (cause: Error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal.removeEventListener('abort', onAbort)
        try {
          child.kill('SIGKILL')
        } catch {
          // Ignore exit race.
        }
        rejectPromise(cause)
      }
      const onAbort = () =>
        fail(new EmperorError('本地语音安装已取消。', 'local_speech_cancelled'))
      const timer = setTimeout(
        () =>
          fail(
            new EmperorError(
              '本地语音依赖安装超时。',
              'local_speech_install_failed',
            ),
          ),
        timeoutMs,
      )
      signal.addEventListener('abort', onAbort, { once: true })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk: string) => {
        stderrTail = (stderrTail + chunk).slice(-600)
      })
      child.on('error', (cause) =>
        fail(
          new EmperorError(
            `启动安装命令失败：${cause.message}`,
            'local_speech_install_failed',
          ),
        ),
      )
      child.on('close', (code) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal.removeEventListener('abort', onAbort)
        if (code !== 0) {
          rejectPromise(
            new EmperorError(
              stderrTail.trim() ||
                `安装命令失败（退出码 ${code ?? 'unknown'}）`,
              'local_speech_install_failed',
            ),
          )
          return
        }
        resolvePromise()
      })
    })
  }
}
