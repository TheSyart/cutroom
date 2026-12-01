import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  link,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  unlink,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { findExecutable } from './analysis/paths'
import { VideoAnalysisService } from './analysis/service'
import { EditRunService } from './edit-run'
import { renderVideoProject } from './export'
import { EditingMediaCache } from './media-cache'
import { PreviewMediaCache } from './preview-media'
import type { VideoProjectResult } from './types'

const ffmpeg = findExecutable('ffmpeg')
const haveTools = Boolean(ffmpeg && findExecutable('ffprobe'))
const fixtures: string[] = []
afterEach(async () => {
  await Promise.all(
    fixtures
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  )
})

async function linkedFixture() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-linked-media-')),
  )
  fixtures.push(root)
  const projectPath = join(root, 'project')
  await mkdir(join(projectPath, 'assets'), { recursive: true })
  const original = join(root, 'original.mp4')
  execFileSync(ffmpeg!, [
    '-nostdin',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=red:s=96x54:r=24:d=1',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    original,
  ])
  const originalBytes = await readFile(original)
  const asset = {
    id: '94c46bbd-e36a-4f78-a7ae-76366ea15635',
    kind: 'video' as const,
    path: 'assets/94c46bbd-e36a-4f78-a7ae-76366ea15635.mp4',
    displayName: 'original.mp4',
    duration: 1,
    width: 96,
    height: 54,
    linkedSource: {
      path: original,
      sha256: createHash('sha256').update(originalBytes).digest('hex'),
    },
  }
  const linkPath = join(projectPath, asset.path)
  await symlink(original, linkPath)
  const snapshot: VideoProjectResult = {
    projectPath,
    sessionId: 'editing',
    canUndo: false,
    canRedo: false,
    project: {
      schemaVersion: 2,
      projectId: 'fixture',
      name: 'linked source',
      revision: 1,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      canvas: {
        fit: 'contain',
        background: '#181818',
        width: 640,
        height: 360,
      },
      assets: [asset],
      tracks: [{ id: 'main', index: 0, kind: 'video', name: '主轨' }],
      clips: [
        {
          id: 'clip',
          assetId: asset.id,
          trackId: 'main',
          timelineStart: 0,
          sourceIn: 0,
          sourceOut: 1,
          speed: 1,
          muted: true,
          volume: 1,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      subtitles: [],
    },
  }
  return {
    root,
    projectPath,
    asset,
    snapshot,
    original,
    originalBytes,
    linkPath,
  }
}

it.skipIf(!haveTools)(
  'decodes a registered linked video for preview and evidence',
  async () => {
    const { root, projectPath, asset, linkPath } = await linkedFixture()
    const cache = new EditingMediaCache(root, join(root, 'cache'))
    const preview = new PreviewMediaCache(cache)
    const analysis = new VideoAnalysisService({
      stateRoot: root,
      mediaCache: cache,
    })
    const poster = await preview.prepare(
      projectPath,
      asset,
      ffmpeg,
      'poster',
      false,
      0.2,
    )
    expect((await readFile(poster.path)).length).toBeGreaterThan(0)
    expect(
      (await analysis.frames(projectPath, asset, [0.2]))[0]?.bytes.length,
    ).toBeGreaterThan(0)
    await unlink(linkPath)
    await expect(
      preview.prepare(projectPath, asset, ffmpeg, 'poster', false),
    ).rejects.toMatchObject({ code: 'asset_missing' })
  },
)

it.skipIf(!haveTools)(
  'exports a linked source without writing to the original or its hard links',
  async () => {
    const { root, snapshot, original, originalBytes, linkPath } =
      await linkedFixture()
    const destination = join(root, 'rendered.mp4')
    await renderVideoProject(snapshot, {
      destination,
      ffmpegPath: ffmpeg!,
      brandOutro: false,
    })
    expect((await readFile(destination)).length).toBeGreaterThan(0)
    await expect(
      renderVideoProject(snapshot, {
        destination: original,
        ffmpegPath: ffmpeg!,
        brandOutro: false,
      }),
    ).rejects.toMatchObject({ code: 'invalid_export_destination' })
    const alias = join(root, 'original-alias.mp4')
    await link(original, alias)
    await expect(
      renderVideoProject(snapshot, {
        destination: alias,
        ffmpegPath: ffmpeg!,
        brandOutro: false,
      }),
    ).rejects.toMatchObject({ code: 'invalid_export_destination' })
    expect(await readFile(original)).toEqual(originalBytes)
    const moved = join(root, 'moved-original.mp4')
    await rename(original, moved)
    await unlink(linkPath)
    await symlink(moved, linkPath)
    // An interrupted exact-file relink may leave the old manifest in place.
    await expect(
      renderVideoProject(snapshot, {
        destination: moved,
        ffmpegPath: ffmpeg!,
        brandOutro: false,
      }),
    ).rejects.toMatchObject({ code: 'invalid_export_destination' })
    expect(await readFile(moved)).toEqual(originalBytes)
  },
)

it.skipIf(!haveTools)(
  'registers a linked video as a precision-edit source',
  async () => {
    const { root, snapshot, asset, original, linkPath } = await linkedFixture()
    const editRun = new EditRunService({
      projects: {
        inspect: async () => snapshot,
        commitEditDraft: async () => snapshot,
      },
      stateRoot: join(root, 'state'),
      recipient: () => ({ scope: 'test-model', label: 'vision' }),
      ready: async () => ({ ffmpegPath: ffmpeg! }),
      review: async () => {
        throw new Error('review is not required here')
      },
      turn: async () => ({ kind: 'completed', turnId: 'test', content: '' }),
      emit: () => undefined,
      requireVisualCoverage: true,
    })
    await editRun.create(snapshot.sessionId, '剪辑链接的视频')
    const target = () =>
      editRun.visualTarget(snapshot.sessionId, 'test-model', {
        from: 'source',
        assetId: asset.id,
      })
    const source = await target()
    expect(source).toMatchObject({
      mediaPath: original,
      relativePath: asset.path,
    })
    const moved = join(root, 'moved.mp4')
    await rename(original, moved)
    await expect(target()).rejects.toMatchObject({
      code: 'draft_asset_changed',
    })
    await unlink(linkPath)
    await symlink(moved, linkPath)
    snapshot.project.assets[0] = {
      ...asset,
      linkedSource: { ...asset.linkedSource, path: moved },
    }
    expect(await target()).toMatchObject({
      mediaPath: moved,
      fingerprint: source.fingerprint,
    })
  },
)
