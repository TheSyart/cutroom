import {
  mkdtemp,
  mkdir,
  rm,
  symlink,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  defaultProjectSettings,
  isProjectStatsFresh,
  mergeProjectSettings,
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  readProjectCoverFile,
  readProjectManifest,
  readProjectStamps,
  sanitizeProjectFolderName,
  updateProjectLineage,
  writeProjectManifest,
  type ProjectManifest,
} from './project-manifest'

describe('project-manifest', () => {
  let root = ''

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'cutroom-manifest-'))
  })

  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true })
  })

  it('builds and merges default project base settings cleanly', () => {
    const base = defaultProjectSettings()
    expect(base).toEqual({
      resolution: { preset: 'auto', width: 1920, height: 1080 },
      fps: 30,
      audioSampleRate: 48_000,
      defaultExport: {
        codec: 'h264',
        quality: 'high',
        format: 'mp4',
        resolutionPreset: 'canvas',
        exportVideo: true,
        brandOutro: true,
        exportSrt: false,
        exportAudio: false,
        audioFormat: 'mp3',
      },
      motionEnabled: false,
      motionIntensity: 'none',
    })

    const updated = mergeProjectSettings(base, {
      resolution: { preset: '9:16', width: 1080, height: 1920 },
      fps: 60,
      defaultExport: {
        codec: 'hevc',
        format: 'mov',
        exportAudio: true,
        audioFormat: 'wav',
        brandOutro: false,
      },
      motionEnabled: true,
    })
    expect(updated).toEqual({
      resolution: { preset: '9:16', width: 1080, height: 1920 },
      fps: 60,
      audioSampleRate: 48_000,
      defaultExport: {
        codec: 'hevc',
        quality: 'high',
        format: 'mov',
        resolutionPreset: 'canvas',
        exportVideo: true,
        brandOutro: false,
        exportSrt: false,
        exportAudio: true,
        audioFormat: 'wav',
      },
      motionEnabled: true,
      motionIntensity: 'medium',
    })
  })

  it('sanitizes project folder names safely across OSes', () => {
    expect(sanitizeProjectFolderName('旅行/Vlog: 2026*')).toBe('旅行 Vlog 2026')
    expect(sanitizeProjectFolderName('...   ...')).toBe('未命名剪辑')
    expect(sanitizeProjectFolderName('a'.repeat(80)).length).toBe(60)
  })

  it('round-trips .cutroom/project.json atomically and tolerates corrupt or symlinked files', async () => {
    const manifest: ProjectManifest = {
      schemaVersion: 1,
      projectId: 'proj-1',
      name: '海边日记',
      createdAt: '2026-11-21T08:00:00.000Z',
      updatedAt: '2026-11-21T09:00:00.000Z',
      lastOpenedAt: '2026-11-21T09:30:00.000Z',
      settings: defaultProjectSettings(),
      cover: {
        mode: 'auto',
        file: PROJECT_COVER_FILE,
        assetId: 'asset-1',
        posterTime: 1.5,
        fingerprint: 'fp-1',
      },
      stats: {
        timelineRevision: 3,
        timelineMtimeMs: 1_700_000_000_000,
        assetsDirMtimeMs: 1_700_000_000_100,
        assetCount: 4,
        clipCount: 2,
        subtitleCount: 5,
        durationSeconds: 18.5,
        sourceDurationSeconds: 62,
        sizeBytes: 12_345_678,
        width: 1920,
        height: 1080,
      },
    }

    await writeProjectManifest(root, manifest)
    expect(await readProjectManifest(root)).toEqual(manifest)
    const legacy = JSON.parse(JSON.stringify(manifest))
    delete legacy.settings.defaultExport.brandOutro
    await writeFile(join(root, PROJECT_MANIFEST_FILE), JSON.stringify(legacy))
    expect(
      (await readProjectManifest(root))?.settings.defaultExport.brandOutro,
    ).toBe(true)

    await writeFile(join(root, PROJECT_MANIFEST_FILE), '{invalid json', 'utf8')
    expect(await readProjectManifest(root)).toBeNull()

    const outside = join(tmpdir(), `outside-${Date.now()}.json`)
    await writeFile(outside, JSON.stringify(manifest), 'utf8')
    try {
      await rm(join(root, PROJECT_MANIFEST_FILE), { force: true })
      await symlink(outside, join(root, PROJECT_MANIFEST_FILE))
      expect(await readProjectManifest(root)).toBeNull()
    } finally {
      await rm(outside, { force: true })
    }
  })

  it('validates cover file presence and detects timeline or assets directory changes via stamps', async () => {
    await mkdir(join(root, 'assets'), { recursive: true })
    await mkdir(join(root, '.cutroom'), { recursive: true })
    const timelinePath = join(root, 'timeline.json')
    await writeFile(timelinePath, '{}', 'utf8')

    // Empty cover is ignored; non-empty regular file is accepted.
    await writeFile(join(root, PROJECT_COVER_FILE), Buffer.alloc(0))
    expect(await readProjectCoverFile(root)).toBeNull()
    await writeFile(join(root, PROJECT_COVER_FILE), Buffer.from('jpeg-bytes'))
    expect(await readProjectCoverFile(root)).toContain(PROJECT_COVER_FILE)

    const stamps = await readProjectStamps(root, 'timeline.json')
    expect(stamps.timelineMtimeMs).toBeGreaterThan(0)
    expect(stamps.assetsDirMtimeMs).toBeGreaterThan(0)

    const manifest: ProjectManifest = {
      schemaVersion: 1,
      projectId: 'proj-2',
      name: 'Stamp Test',
      createdAt: '2026-11-21T08:00:00.000Z',
      updatedAt: '2026-11-21T08:00:00.000Z',
      lastOpenedAt: '2026-11-21T08:00:00.000Z',
      settings: defaultProjectSettings(),
      stats: {
        timelineRevision: 0,
        timelineMtimeMs: stamps.timelineMtimeMs,
        assetsDirMtimeMs: stamps.assetsDirMtimeMs,
        assetCount: 0,
        clipCount: 0,
        subtitleCount: 0,
        durationSeconds: 0,
        sourceDurationSeconds: 0,
        sizeBytes: 2,
      },
    }
    expect(isProjectStatsFresh(manifest, stamps)).toBe(true)

    const later = new Date(Date.now() + 5_000)
    await utimes(timelinePath, later, later)
    const updatedStamps = await readProjectStamps(root, 'timeline.json')
    expect(isProjectStatsFresh(manifest, updatedStamps)).toBe(false)
  })

  it('FL-03: persists and updates explicit project lineage/variant metadata without breaking legacy manifests', async () => {
    const manifest: ProjectManifest = {
      schemaVersion: 1,
      projectId: 'proj-v6',
      name: '不卷模型卷调度-v6全篇3D成片',
      createdAt: '2026-12-08T01:00:00.000Z',
      updatedAt: '2026-12-08T02:00:00.000Z',
      lastOpenedAt: '2026-12-08T03:00:00.000Z',
      settings: defaultProjectSettings(),
      stats: {
        timelineRevision: 12,
        timelineMtimeMs: 1_700_000_000_000,
        assetsDirMtimeMs: 1_700_000_000_100,
        assetCount: 4,
        clipCount: 2,
        subtitleCount: 15,
        durationSeconds: 120,
        sourceDurationSeconds: 120,
        sizeBytes: 1024,
      },
    }
    await writeProjectManifest(root, manifest)
    expect((await readProjectManifest(root))?.lineage).toBeUndefined()

    const updated = await updateProjectLineage(root, 'proj-v6', {
      sourceProjectId: 'proj-v5',
      sourceProjectName: '不卷模型卷调度-本人音色成片-正式版',
      baseRevision: 8,
      variantLabel: 'v6-3d-console',
      variantNote: '升级为全篇 3D 工业控制台成片',
      evidence: 'explicit',
    })
    expect(updated).toMatchObject({
      sourceProjectId: 'proj-v5',
      baseRevision: 8,
      variantLabel: 'v6-3d-console',
      evidence: 'explicit',
    })
    expect((await readProjectManifest(root))?.lineage).toEqual(updated)
    expect(
      await updateProjectLineage(root, 'wrong-id', {
        variantLabel: 'noop',
        evidence: 'explicit',
      }),
    ).toBeNull()
  })
})
