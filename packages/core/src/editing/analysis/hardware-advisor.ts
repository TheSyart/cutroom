import { execFile } from 'node:child_process'
import { statfs } from 'node:fs/promises'
import { arch, cpus, freemem, platform, totalmem } from 'node:os'
import { promisify } from 'node:util'
import { findExecutable } from './paths'

const runFile = promisify(execFile)
const GIB = 1024 ** 3

export type LocalSpeechAccelerator = 'apple-silicon' | 'cuda' | 'cpu'
export type LocalSpeechRuntimeBackend = 'mlx' | 'pytorch'
export type LocalSpeechVerdict =
  'recommended' | 'playable_lite' | 'cpu_slow' | 'cloud_recommended'

export interface LocalSpeechHardwareProfile {
  platform: NodeJS.Platform
  arch: string
  cpuModel: string
  cpuCores: number
  totalMemoryBytes: number
  freeMemoryBytes: number
  freeDiskBytes: number | null
  accelerator: LocalSpeechAccelerator
  gpuName: string | null
  vramBytes: number | null
  runtimeBackend: LocalSpeechRuntimeBackend
  pythonPath: string | null
  uvPath: string | null
}

export interface LocalSpeechTierSpec {
  supported: boolean
  estimatedRamGb: number
  estimatedDiskGb: number
  label: string
}

export interface LocalSpeechSuitability {
  verdict: LocalSpeechVerdict
  recommendedTier: '0.6b' | '1.7b' | 'cloud'
  headline: string
  detail: string
  tiers: {
    lite06b: LocalSpeechTierSpec
    pro17b: LocalSpeechTierSpec
  }
  warnings: string[]
}

export interface LocalSpeechHardwareAdvice {
  profile: LocalSpeechHardwareProfile
  suitability: LocalSpeechSuitability
}

function formatGib(bytes: number): string {
  return `${Math.round((bytes / GIB) * 10) / 10} GB`
}

async function detectAppleChip(): Promise<string | null> {
  if (platform() !== 'darwin') return null
  try {
    const { stdout } = await runFile(
      'sysctl',
      ['-n', 'machdep.cpu.brand_string'],
      { timeout: 2000 },
    )
    const value = stdout.trim()
    return value || null
  } catch {
    return null
  }
}

async function detectNvidiaGpu(): Promise<{
  gpuName: string
  vramBytes: number
} | null> {
  if (platform() === 'darwin') return null
  const smi = findExecutable('nvidia-smi')
  if (!smi) return null
  try {
    const { stdout } = await runFile(
      smi,
      ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits'],
      { timeout: 2000 },
    )
    const first = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean)
    if (!first) return null
    const [name, memMiB] = first.split(',').map((part) => part.trim())
    const parsedMiB = Number(memMiB)
    if (!name || !Number.isFinite(parsedMiB) || parsedMiB <= 0) return null
    return {
      gpuName: name,
      vramBytes: Math.round(parsedMiB * 1024 * 1024),
    }
  } catch {
    return null
  }
}

async function detectFreeDiskBytes(targetDir: string): Promise<number | null> {
  try {
    const stats = await statfs(targetDir)
    const free = Number(stats.bavail) * Number(stats.bsize)
    return Number.isFinite(free) && free >= 0 ? free : null
  } catch {
    return null
  }
}

export async function probeLocalSpeechHardware(
  stateRoot: string,
): Promise<LocalSpeechHardwareProfile> {
  const hostPlatform = platform()
  const hostArch = arch()
  const cpuList = cpus()
  const [appleBrand, nvidia, freeDiskBytes] = await Promise.all([
    detectAppleChip(),
    detectNvidiaGpu(),
    detectFreeDiskBytes(stateRoot),
  ])
  const cpuModel = appleBrand || cpuList[0]?.model?.trim() || hostArch
  const isAppleSilicon = hostPlatform === 'darwin' && hostArch === 'arm64'
  const accelerator: LocalSpeechAccelerator = isAppleSilicon
    ? 'apple-silicon'
    : nvidia
      ? 'cuda'
      : 'cpu'
  const totalMemoryBytes = totalmem()
  return {
    platform: hostPlatform,
    arch: hostArch,
    cpuModel,
    cpuCores: Math.max(1, cpuList.length),
    totalMemoryBytes,
    freeMemoryBytes: freemem(),
    freeDiskBytes,
    accelerator,
    gpuName: isAppleSilicon ? cpuModel : (nvidia?.gpuName ?? null),
    vramBytes: isAppleSilicon ? totalMemoryBytes : (nvidia?.vramBytes ?? null),
    runtimeBackend: isAppleSilicon ? 'mlx' : 'pytorch',
    pythonPath: findExecutable('python3') ?? findExecutable('python'),
    uvPath: findExecutable('uv'),
  }
}

/** Pure suitability evaluator for local Qwen3-ASR + Qwen3-TTS execution. */
export function evaluateLocalSpeechSuitability(
  profile: LocalSpeechHardwareProfile,
): LocalSpeechSuitability {
  const ramGb = profile.totalMemoryBytes / GIB
  const vramGb = profile.vramBytes !== null ? profile.vramBytes / GIB : 0
  const freeDiskGb =
    profile.freeDiskBytes !== null ? profile.freeDiskBytes / GIB : null
  const isMlx = profile.runtimeBackend === 'mlx'

  const liteRam = isMlx ? 2.2 : 3.2
  const liteDisk = isMlx ? 2.6 : 4.2
  const proRam = isMlx ? 4.2 : 6.0
  const proDisk = isMlx ? 3.8 : 7.5

  const warnings: string[] = []
  if (!profile.pythonPath && !profile.uvPath) {
    warnings.push(
      '未检测到 Python 3 或 uv，首次本地安装需先安装 Python 3.10+ 或 uv。',
    )
  }
  if (freeDiskGb !== null && freeDiskGb < 10) {
    warnings.push(
      `当前可用磁盘空间仅剩 ${formatGib(profile.freeDiskBytes!)}，建议预留至少 10 GB 用于模型与运行时。`,
    )
  }

  const diskTooLow = freeDiskGb !== null && freeDiskGb < 4
  const diskOkForPro = freeDiskGb === null || freeDiskGb >= proDisk + 2

  if (ramGb < 7.5 || diskTooLow) {
    const reason = diskTooLow
      ? `可用磁盘空间不足（仅剩 ${formatGib(profile.freeDiskBytes!)}）`
      : `系统内存不足（仅 ${formatGib(profile.totalMemoryBytes)}，至少需要 8 GB）`
    return {
      verdict: 'cloud_recommended',
      recommendedTier: 'cloud',
      headline: '当前电脑不建议本地运行语音模型，推荐使用阿里云云服务',
      detail: `${reason}。选择阿里云云端 Fun-ASR + Qwen3-TTS 零本机负担，即开即用。`,
      tiers: {
        lite06b: {
          supported: false,
          estimatedRamGb: liteRam,
          estimatedDiskGb: liteDisk,
          label: '0.6B 轻量版（资源不足）',
        },
        pro17b: {
          supported: false,
          estimatedRamGb: proRam,
          estimatedDiskGb: proDisk,
          label: '1.7B 高精版（资源不足）',
        },
      },
      warnings,
    }
  }

  if (profile.accelerator === 'apple-silicon') {
    if (ramGb >= 15) {
      const proSupported = diskOkForPro
      return {
        verdict: 'recommended',
        recommendedTier: proSupported && ramGb >= 23 ? '1.7b' : '0.6b',
        headline: `本机配备 ${profile.cpuModel}（${formatGib(profile.totalMemoryBytes)} 统一内存），本地运行非常流畅`,
        detail:
          ramGb >= 23 && proSupported
            ? '支持 Apple MLX 原生 GPU 加速，0.6B 轻量版与 1.7B 高精版均可流畅离线运行，兼顾高准确度与快速生成。'
            : '支持 Apple MLX 原生 GPU 加速，推荐 0.6B 轻量版实现秒级转写与配音，也可按需切换 1.7B 高精版。',
        tiers: {
          lite06b: {
            supported: true,
            estimatedRamGb: liteRam,
            estimatedDiskGb: liteDisk,
            label: '0.6B 轻量版（推荐 · 极速）',
          },
          pro17b: {
            supported: proSupported,
            estimatedRamGb: proRam,
            estimatedDiskGb: proDisk,
            label: proSupported
              ? '1.7B 高精版（流畅支持）'
              : '1.7B 高精版（磁盘空间不足）',
          },
        },
        warnings,
      }
    }
    return {
      verdict: 'playable_lite',
      recommendedTier: '0.6b',
      headline: `本机配备 ${profile.cpuModel}（${formatGib(profile.totalMemoryBytes)} 内存），适合运行 0.6B 轻量版`,
      detail:
        '通过 Apple MLX 8-bit 量化可流畅运行 0.6B 轻量模型（按需释放内存）；若常处理长视频或多段配音，也可改用阿里云云端。',
      tiers: {
        lite06b: {
          supported: true,
          estimatedRamGb: liteRam,
          estimatedDiskGb: liteDisk,
          label: '0.6B 轻量版（推荐）',
        },
        pro17b: {
          supported: false,
          estimatedRamGb: proRam,
          estimatedDiskGb: proDisk,
          label: '1.7B 高精版（建议 16 GB+ 内存）',
        },
      },
      warnings,
    }
  }

  if (profile.accelerator === 'cuda') {
    if (vramGb >= 7.5 && ramGb >= 15) {
      return {
        verdict: 'recommended',
        recommendedTier: diskOkForPro && vramGb >= 11 ? '1.7b' : '0.6b',
        headline: `检测到 ${profile.gpuName}（${formatGib(profile.vramBytes!)} 显存），本地运行非常流畅`,
        detail:
          '可利用 CUDA 独立显卡加速运行开源 Qwen3-ASR 与 Qwen3-TTS，离线快速完成转写与配音。',
        tiers: {
          lite06b: {
            supported: true,
            estimatedRamGb: liteRam,
            estimatedDiskGb: liteDisk,
            label: '0.6B 轻量版（极速）',
          },
          pro17b: {
            supported: diskOkForPro,
            estimatedRamGb: proRam,
            estimatedDiskGb: proDisk,
            label: diskOkForPro
              ? '1.7B 高精版（流畅支持）'
              : '1.7B 高精版（磁盘空间不足）',
          },
        },
        warnings,
      }
    }
    if (vramGb >= 3.5) {
      return {
        verdict: 'playable_lite',
        recommendedTier: '0.6b',
        headline: `检测到 ${profile.gpuName}（${formatGib(profile.vramBytes!)} 显存），适合 0.6B 轻量版`,
        detail:
          '显存可满足 0.6B 轻量级 ASR/TTS 运行；1.7B 模型显存不足，建议优先使用 0.6B 或阿里云云端。',
        tiers: {
          lite06b: {
            supported: true,
            estimatedRamGb: liteRam,
            estimatedDiskGb: liteDisk,
            label: '0.6B 轻量版（推荐）',
          },
          pro17b: {
            supported: false,
            estimatedRamGb: proRam,
            estimatedDiskGb: proDisk,
            label: '1.7B 高精版（建议 8 GB+ 显存）',
          },
        },
        warnings,
      }
    }
  }

  // CPU-only path
  if (ramGb >= 15) {
    warnings.push(
      '未检测到 Apple Silicon 或 NVIDIA CUDA 加速，纯 CPU 推理耗时较长。',
    )
    return {
      verdict: 'cpu_slow',
      recommendedTier: 'cloud',
      headline: '当前为纯 CPU 环境，本地运行会偏慢，建议优先选择阿里云云服务',
      detail: `本机内存 ${formatGib(profile.totalMemoryBytes)} 可运行 0.6B 轻量版，但无 GPU 加速时生成 10 秒配音可能耗时 30–60 秒；推荐使用阿里云云端获得秒级体验。`,
      tiers: {
        lite06b: {
          supported: true,
          estimatedRamGb: liteRam,
          estimatedDiskGb: liteDisk,
          label: '0.6B 轻量版（纯 CPU 较慢）',
        },
        pro17b: {
          supported: false,
          estimatedRamGb: proRam,
          estimatedDiskGb: proDisk,
          label: '1.7B 高精版（纯 CPU 过慢不推荐）',
        },
      },
      warnings,
    }
  }

  return {
    verdict: 'cloud_recommended',
    recommendedTier: 'cloud',
    headline: '无独立 GPU 且内存有限，强烈推荐使用阿里云云服务',
    detail: `当前为纯 CPU 环境且内存 ${formatGib(profile.totalMemoryBytes)}，本地运行大模型容易卡顿；建议使用阿里云 Fun-ASR + Qwen3-TTS 云端服务。`,
    tiers: {
      lite06b: {
        supported: false,
        estimatedRamGb: liteRam,
        estimatedDiskGb: liteDisk,
        label: '0.6B 轻量版（体验较差）',
      },
      pro17b: {
        supported: false,
        estimatedRamGb: proRam,
        estimatedDiskGb: proDisk,
        label: '1.7B 高精版（不支持）',
      },
    },
    warnings,
  }
}

export async function getLocalSpeechHardwareAdvice(
  stateRoot: string,
): Promise<LocalSpeechHardwareAdvice> {
  const profile = await probeLocalSpeechHardware(stateRoot)
  return {
    profile,
    suitability: evaluateLocalSpeechSuitability(profile),
  }
}
