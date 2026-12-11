import { createHash } from 'node:crypto'
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  discoverProductionArtifacts,
  upsertProductionArtifacts,
} from './production-artifacts'
import type { VideoProjectResult } from './types'
import * as workspace from './workspace-inputs'

let root: string
let snapshot: VideoProjectResult
beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'video-workspace-media-')))
  const now = new Date().toISOString()
  snapshot = {
    projectPath: root,
    sessionId: 'thread',
    canUndo: false,
    canRedo: false,
    project: {
      schemaVersion: 2,
      projectId: 'project',
      name: 'test',
      revision: 0,
      createdAt: now,
      updatedAt: now,
      assets: [
        {
          id: 'original',
          kind: 'video',
          path: 'TAKE_001.MOV',
          displayName: 'TAKE_001.MOV',
          duration: 12,
          width: 720,
          height: 1280,
        },
      ],
      tracks: [{ id: 'main', name: 'Main', index: 0, kind: 'video' }],
      clips: [],
      subtitles: [],
      canvas: { fit: 'contain', background: '#000000' },
    },
  }
  await writeFile(join(root, 'TAKE_001.MOV'), 'original source data')
})
afterEach(async () => rm(root, { recursive: true, force: true }))

describe('workspace source inventory', () => {
  it('uses byte equality for legacy render copies and leaves lookalike names unresolved', async () => {
    const review = join(
      root,
      '.cutroom/precision/2579889b-757b-470c-8cbd-4407513322e8',
    )
    await mkdir(review, { recursive: true })
    await writeFile(join(review, 'review-9.mp4'), 'previous review file')
    await copyFile(join(review, 'review-9.mp4'), join(root, 'legacy.mp4'))
    await writeFile(join(root, 'TAKE_001-最终.mp4'), 'not a previous file!')
    const inventory = await workspace.workspaceMediaInventory(snapshot)
    expect(inventory.sources.map((entry) => entry.path)).toEqual([
      'TAKE_001.MOV',
    ])
    expect(inventory.outputs.map((entry) => entry.path)).toEqual(['legacy.mp4'])
    expect(inventory.unresolved.map((entry) => entry.path)).toEqual([
      'TAKE_001-最终.mp4',
    ])
    await expect(
      workspace.discoverWorkspaceMedia(snapshot, 'unused'),
    ).resolves.toEqual([])
    await expect(
      workspace.discoverWorkspaceMedia(snapshot, 'unused', ['legacy.mp4']),
    ).rejects.toMatchObject({ code: 'invalid_workspace_source_selection' })
  })

  it('records renamed exports and stops trusting a receipt when the file at that path changes', async () => {
    const output = join(root, 'delivered.mp4')
    await writeFile(output, 'published copy')
    await workspace.recordWorkspaceOutput(snapshot, output)
    expect(
      (await workspace.workspaceMediaInventory(snapshot)).outputs.map(
        (entry) => entry.path,
      ),
    ).toEqual(['delivered.mp4'])
    await writeFile(output, 'replacement')
    const inventory = await workspace.workspaceMediaInventory(snapshot)
    expect(inventory.outputs).toEqual([])
    expect(inventory.unresolved.map((entry) => entry.path)).toEqual([
      'delivered.mp4',
    ])
  })

  it('FL-02: tolerates benign ctimeNs drift on legacy receipts while still rejecting replaced bytes, and recognizes succeeded export-jobs outputs', async () => {
    const exportDir = join(root, 'exports/终版')
    await mkdir(exportDir, { recursive: true })
    const finalFile = join(exportDir, '宇宙起源-终版.mp4')
    const body = 'verified final mp4 bytes v1'
    await writeFile(finalFile, body)
    const info = await lstat(finalFile, { bigint: true })
    const relPath = 'exports/终版/宇宙起源-终版.mp4'

    // Simulate macOS ctimeNs drift on an existing legacy output-receipts.json (same path/size/mtimeNs/ino, different ctimeNs)
    await mkdir(join(root, '.cutroom'), { recursive: true })
    const driftedLegacyFingerprint = JSON.stringify([
      relPath,
      String(info.size),
      String(info.mtimeNs),
      String(info.ino),
      String(info.ctimeNs - 999_999n),
    ])
    await writeFile(
      join(root, '.cutroom/output-receipts.json'),
      JSON.stringify({
        projectId: snapshot.project.projectId,
        outputs: [{ path: relPath, fingerprint: driftedLegacyFingerprint }],
      }),
    )

    const inv1 = await workspace.workspaceMediaInventory(snapshot)
    expect(inv1.outputs.map((e) => e.path)).toEqual([relPath])
    expect(inv1.unresolved).toEqual([])

    // Replacing bytes invalidates the legacy receipt
    await writeFile(finalFile, 'tampered different bytes!!')
    const inv2 = await workspace.workspaceMediaInventory(snapshot)
    expect(inv2.outputs).toEqual([])
    expect(inv2.unresolved.map((e) => e.path)).toEqual([relPath])

    // Formal .cutroom/export-jobs/*.json with matching sizeBytes + sha256 classifies as output
    const jobOutPath = 'exports/managed-final.mp4'
    const jobBody = 'formal managed export payload'
    await writeFile(join(root, jobOutPath), jobBody)
    const sha256 = createHash('sha256').update(jobBody).digest('hex')
    await mkdir(join(root, '.cutroom/export-jobs'), { recursive: true })
    await writeFile(
      join(
        root,
        '.cutroom/export-jobs/11111111-1111-4111-8111-111111111111.json',
      ),
      JSON.stringify({
        jobId: '11111111-1111-4111-8111-111111111111',
        projectId: snapshot.project.projectId,
        revision: 0,
        status: 'succeeded',
        output: {
          path: jobOutPath,
          sizeBytes: Buffer.byteLength(jobBody),
          sha256,
        },
      }),
    )
    const inv3 = await workspace.workspaceMediaInventory(snapshot)
    expect(inv3.outputs.map((e) => e.path)).toContain(jobOutPath)
  })

  it('FL-02: strictly adapts and registers both legacy production/导出回执.json shapes while rejecting tampered or mismatched receipts', async () => {
    await mkdir(join(root, 'exports'), { recursive: true })
    await mkdir(join(root, 'production'), { recursive: true })
    const mp4Rel = 'exports/宇宙起源一分钟.mp4'
    const mp4Abs = join(root, mp4Rel)
    const payload = 'authentic legacy rendered film bytes'
    await writeFile(mp4Abs, payload)
    const sha256 = createHash('sha256').update(payload).digest('hex')

    // Shape 1: { projectId, revision, path, sha256 }
    await writeFile(
      join(root, 'production/导出回执.json'),
      JSON.stringify({
        projectId: snapshot.project.projectId,
        revision: 0,
        path: mp4Rel,
        sha256,
      }),
    )
    const verified1 =
      await workspace.registerVerifiedLegacyExportReceipt(snapshot)
    expect(verified1).toMatchObject({
      projectId: snapshot.project.projectId,
      revision: 0,
      path: mp4Rel,
      sha256,
      verified: true,
    })
    const inv1 = await workspace.workspaceMediaInventory(snapshot)
    expect(inv1.outputs.map((e) => e.path)).toEqual([mp4Rel])

    // Tampered sha256 fails verification
    await writeFile(
      join(root, 'production/导出回执.json'),
      JSON.stringify({
        projectId: snapshot.project.projectId,
        revision: 0,
        path: mp4Rel,
        sha256: '0'.repeat(64),
      }),
    )
    await expect(
      workspace.verifyLegacyExportReceipt(snapshot),
    ).resolves.toBeNull()

    // Shape 2: { kind: 'done', path: absolutePath, revision, sizeBytes }
    await writeFile(
      join(root, 'production/导出回执.json'),
      JSON.stringify({
        kind: 'done',
        path: mp4Abs,
        revision: 2,
        sizeBytes: Buffer.byteLength(payload),
      }),
    )
    const verified2 = await workspace.verifyLegacyExportReceipt(snapshot)
    expect(verified2).toMatchObject({
      projectId: snapshot.project.projectId,
      revision: 2,
      path: mp4Rel,
      sizeBytes: Buffer.byteLength(payload),
      verified: true,
    })

    // Wrong sizeBytes fails Shape 2 verification
    await writeFile(
      join(root, 'production/导出回执.json'),
      JSON.stringify({
        kind: 'done',
        path: mp4Abs,
        revision: 2,
        sizeBytes: 999999,
      }),
    )
    await expect(
      workspace.verifyLegacyExportReceipt(snapshot),
    ).resolves.toBeNull()
  })

  it('FL-01 & FL-04: discovers Chinese script JSON and SHOTBOOK.md by role, persists production-index.json, and excludes manifests/QA JSON/symlinks', async () => {
    await mkdir(join(root, 'generated-inputs'), { recursive: true })
    await mkdir(join(root, 'production'), { recursive: true })
    await mkdir(join(root, 'review/qa'), { recursive: true })
    await writeFile(join(root, 'timeline.json'), '{}')
    await writeFile(join(root, 'editing-brief.md'), '# Brief')
    await writeFile(join(root, 'production/SHOTBOOK.md'), '# Shotbook')
    await writeFile(
      join(root, 'generated-inputs/口播.json'),
      JSON.stringify([[0.25, 3.9, '如果把宇宙的历史倒放']]),
    )
    await writeFile(join(root, 'review/qa/browser-assets.json'), '{"qa":true}')
    await symlink(
      join(root, 'generated-inputs/口播.json'),
      join(root, 'generated-inputs/口播软链.json'),
    )

    const fallback = await discoverProductionArtifacts(
      root,
      snapshot.project.projectId,
    )
    expect(fallback.map((a) => ({ role: a.role, path: a.path }))).toEqual(
      expect.arrayContaining([
        { role: 'brief', path: 'editing-brief.md' },
        { role: 'shotbook', path: 'production/SHOTBOOK.md' },
        { role: 'script', path: 'generated-inputs/口播.json' },
      ]),
    )
    expect(fallback.map((a) => a.path)).not.toContain('timeline.json')
    expect(fallback.map((a) => a.path)).not.toContain(
      'review/qa/browser-assets.json',
    )
    expect(fallback.map((a) => a.path)).not.toContain(
      'generated-inputs/口播软链.json',
    )

    // Precision editingReferences includes discovered script JSON without leaking timeline.json
    const refs = workspace.editingReferences(
      await workspace.workspaceInputs(root),
      fallback.map((a) => a.path),
    )
    expect(refs).toContain('generated-inputs/口播.json')
    expect(refs).toContain('production/SHOTBOOK.md')
    expect(refs).not.toContain('timeline.json')

    // Explicit registration persists in .cutroom/production-index.json and rejects escaping/manifest paths
    const idx = await upsertProductionArtifacts(
      root,
      snapshot.project.projectId,
      [
        {
          role: 'script',
          path: 'generated-inputs/口播.json',
          status: 'confirmed',
          revision: 2,
          label: '终版口播稿',
        },
      ],
    )
    expect(idx.entries).toHaveLength(1)
    expect(idx.entries[0]).toMatchObject({
      role: 'script',
      path: 'generated-inputs/口播.json',
      format: 'json',
      status: 'confirmed',
      revision: 2,
    })
    await expect(
      upsertProductionArtifacts(root, snapshot.project.projectId, [
        { role: 'script', path: 'timeline.json' },
      ]),
    ).rejects.toMatchObject({ code: 'invalid_artifact_path' })
    await expect(
      upsertProductionArtifacts(root, snapshot.project.projectId, [
        { role: 'script', path: '../escape.json' },
      ]),
    ).rejects.toMatchObject({ code: 'invalid_artifact_path' })
  })
})
