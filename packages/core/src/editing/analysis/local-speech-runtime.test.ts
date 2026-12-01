import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  buildLocalSpeechEnv,
  hfCacheRepoDir,
  LocalSpeechRuntime,
  resolveLocalSpeechModels,
} from './local-speech-runtime'

describe('LocalSpeechRuntime', () => {
  let root = ''

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'cutroom-local-speech-'))
  })

  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true })
  })

  it('maps Apple Silicon MLX and PyTorch HuggingFace repos accurately across tiers', () => {
    expect(resolveLocalSpeechModels('mlx', '0.6b')).toEqual({
      backend: 'mlx',
      tier: '0.6b',
      asrRepo: 'mlx-community/Qwen3-ASR-0.6B-8bit',
      alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
      ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit',
    })
    expect(resolveLocalSpeechModels('mlx', '1.7b')).toEqual({
      backend: 'mlx',
      tier: '1.7b',
      asrRepo: 'mlx-community/Qwen3-ASR-1.7B-4bit',
      alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
      ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-4bit',
    })
    expect(resolveLocalSpeechModels('pytorch', '0.6b')).toEqual({
      backend: 'pytorch',
      tier: '0.6b',
      asrRepo: 'Qwen/Qwen3-ASR-0.6B',
      alignerRepo: 'Qwen/Qwen3-ForcedAligner-0.6B',
      ttsRepo: 'Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice',
    })
  })

  it('sets HF_HOME and toggles HF_ENDPOINT cleanly for mirror selection', () => {
    const official = buildLocalSpeechEnv('/tmp/hf', 'official')
    expect(official.HF_HOME).toBe('/tmp/hf')
    expect(official.HF_ENDPOINT).toBeUndefined()

    const mirrored = buildLocalSpeechEnv('/tmp/hf', 'hf-mirror')
    expect(mirrored.HF_HOME).toBe('/tmp/hf')
    expect(mirrored.HF_ENDPOINT).toBe('https://hf-mirror.com')
  })

  it('detects downloaded HuggingFace snapshots and reports ready status when worker check succeeds', async () => {
    const runtime = new LocalSpeechRuntime(root)
    const models = resolveLocalSpeechModels('mlx', '0.6b')

    const initial = await runtime.inspectStatus({
      tier: '0.6b',
      backend: 'mlx',
    })
    expect(initial.runtimeInstalled).toBe(false)
    expect(initial.asrModelDownloaded).toBe(false)
    expect(initial.ttsModelDownloaded).toBe(false)
    expect(initial.asrReady).toBe(false)
    expect(initial.ttsReady).toBe(false)

    // Populate simulated cached snapshots + stub python executable returning installed=true.
    for (const repo of [models.asrRepo, models.alignerRepo, models.ttsRepo]) {
      const snapDir = join(hfCacheRepoDir(runtime.hfHome, repo), 'rev-1')
      await mkdir(snapDir, { recursive: true })
      await writeFile(join(snapDir, 'weights.safetensors'), 'stub-bytes')
    }
    const stubPython = join(root, 'fake-python')
    await writeFile(
      stubPython,
      '#!/bin/sh\necho \'{"ok":true,"installed":true}\'\n',
      { mode: 0o755 },
    )

    const ready = await runtime.inspectStatus({
      tier: '0.6b',
      backend: 'mlx',
      configuredPython: stubPython,
    })
    expect(ready.runtimeInstalled).toBe(true)
    expect(ready.asrModelDownloaded).toBe(true)
    expect(ready.alignerModelDownloaded).toBe(true)
    expect(ready.ttsModelDownloaded).toBe(true)
    expect(ready.asrReady).toBe(true)
    expect(ready.ttsReady).toBe(true)
    expect(ready.cacheBytes).toBeGreaterThan(0)
  })
})
