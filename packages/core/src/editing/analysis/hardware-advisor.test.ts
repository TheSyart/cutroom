import { describe, expect, it } from 'vitest'
import {
  evaluateLocalSpeechSuitability,
  type LocalSpeechHardwareProfile,
} from './hardware-advisor'

const GIB = 1024 ** 3

function makeProfile(
  overrides: Partial<LocalSpeechHardwareProfile> = {},
): LocalSpeechHardwareProfile {
  return {
    platform: 'darwin',
    arch: 'arm64',
    cpuModel: 'Apple M5 Pro',
    cpuCores: 15,
    totalMemoryBytes: 48 * GIB,
    freeMemoryBytes: 24 * GIB,
    freeDiskBytes: 120 * GIB,
    accelerator: 'apple-silicon',
    gpuName: 'Apple M5 Pro',
    vramBytes: 48 * GIB,
    runtimeBackend: 'mlx',
    pythonPath: '/opt/homebrew/bin/python3',
    uvPath: '/opt/homebrew/bin/uv',
    ...overrides,
  }
}

describe('evaluateLocalSpeechSuitability', () => {
  it('recommends full local 1.7b on high-RAM Apple Silicon Macs', () => {
    const result = evaluateLocalSpeechSuitability(makeProfile())
    expect(result.verdict).toBe('recommended')
    expect(result.recommendedTier).toBe('1.7b')
    expect(result.tiers.lite06b.supported).toBe(true)
    expect(result.tiers.pro17b.supported).toBe(true)
    expect(result.warnings).toEqual([])
  })

  it('recommends 0.6b lite tier on 8 GB Apple Silicon Macs', () => {
    const result = evaluateLocalSpeechSuitability(
      makeProfile({
        cpuModel: 'Apple M2',
        gpuName: 'Apple M2',
        totalMemoryBytes: 8 * GIB,
        vramBytes: 8 * GIB,
      }),
    )
    expect(result.verdict).toBe('playable_lite')
    expect(result.recommendedTier).toBe('0.6b')
    expect(result.tiers.lite06b.supported).toBe(true)
    expect(result.tiers.pro17b.supported).toBe(false)
  })

  it('recommends CUDA desktop with >= 12 GB VRAM', () => {
    const result = evaluateLocalSpeechSuitability(
      makeProfile({
        platform: 'linux',
        arch: 'x64',
        cpuModel: 'AMD Ryzen 9',
        totalMemoryBytes: 32 * GIB,
        accelerator: 'cuda',
        gpuName: 'NVIDIA RTX 4070',
        vramBytes: 12 * GIB,
        runtimeBackend: 'pytorch',
      }),
    )
    expect(result.verdict).toBe('recommended')
    expect(result.recommendedTier).toBe('1.7b')
  })

  it('warns that CPU-only machines are slow and prefers cloud', () => {
    const result = evaluateLocalSpeechSuitability(
      makeProfile({
        platform: 'darwin',
        arch: 'x64',
        cpuModel: 'Intel Core i7',
        totalMemoryBytes: 16 * GIB,
        accelerator: 'cpu',
        gpuName: null,
        vramBytes: null,
        runtimeBackend: 'pytorch',
      }),
    )
    expect(result.verdict).toBe('cpu_slow')
    expect(result.recommendedTier).toBe('cloud')
    expect(result.tiers.lite06b.supported).toBe(true)
    expect(result.tiers.pro17b.supported).toBe(false)
  })

  it('recommends cloud when RAM or free disk space is insufficient and flags missing python', () => {
    const lowDisk = evaluateLocalSpeechSuitability(
      makeProfile({
        freeDiskBytes: 2 * GIB,
        pythonPath: null,
        uvPath: null,
      }),
    )
    expect(lowDisk.verdict).toBe('cloud_recommended')
    expect(lowDisk.recommendedTier).toBe('cloud')
    expect(lowDisk.warnings.length).toBe(2)

    const lowRam = evaluateLocalSpeechSuitability(
      makeProfile({ totalMemoryBytes: 4 * GIB, vramBytes: 4 * GIB }),
    )
    expect(lowRam.verdict).toBe('cloud_recommended')
    expect(lowRam.tiers.lite06b.supported).toBe(false)
  })
})
