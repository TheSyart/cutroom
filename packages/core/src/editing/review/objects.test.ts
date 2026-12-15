import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, realpath, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { active, digest, loadTasks, previewTask, type Context } from './tasks'
import { storeFile, blob } from '../production/files'
import { findExecutable } from '../analysis/paths'
import { run, reviewFixture } from './objects-test-fixture'
import { checkObjects, registerObjects } from './objects'
import { scriptReferences } from './objects-source'
import { emptyProduction } from '../production/schema'

const objects = ['pool', 'swimmer', 'lifeguard'].map((id) => ({
  id,
  sceneId: 'motion',
  role: 'subject' as const,
  reference: id,
  viewPilotId: id,
  views: { front: 0, side: 0.25, back: 0.5 },
}))
const code = objects.map((o) => 'createObject("' + o.id + '")').join(';')
it('discovers multiple roots, interpolated identifiers and computed references without executing code', () => {
  expect(scriptReferences(code).roots).toEqual(objects.map((o) => o.id))
  expect(
    scriptReferences('createObject(runtime.key);objects[index];models["a"+b]')
      .dynamic,
  ).toHaveLength(3)
})
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
it('binds separate decoded views to each root and fails closed on incomplete, stale or missing evidence', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-objects-')))
  try {
    const production = emptyProduction()
    const ctx = {
      projectPath: root,
      sessionId: 'owner',
      project: {
        name: 'Pool',
        projectId: 'pool-test',
        revision: 1,
        clips: [],
        assets: [],
        production,
        motionScenes: [
          { id: 'motion', objects: [{ id: 'script', draw: code, html: '' }] },
        ],
      },
    } as unknown as Context
    const task = async () => active(await loadTasks(ctx))!
    await run('main', () => previewTask(ctx))
    await expect(checkObjects(ctx, await task())).rejects.toThrow(/lifeguard/)
    await checkObjects(ctx, await task(), [], ['unaffected'])
    for (const [i, { id }] of objects.entries()) {
      const bytes = Buffer.from('createObject("' + id + '")')
      await storeFile(root, bytes, sha(bytes))
      const files = [
        { path: 'model.js', bytes: bytes.length, sha256: sha(bytes) },
      ]
      const version = digest([files, []])
      production.sources.push({
        id,
        engine: 'custom',
        entry: 'model.js',
        fps: 8,
        head: version,
        versions: [{ id: version, files, bindings: [], note: 'fixture' }],
      })
      const path = join(root, id + '.mp4')
      execFileSync(findExecutable('ffmpeg')!, [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=s=128x96:r=8:d=1',
        '-vf',
        'hue=h=' + i * 40,
        '-c:v',
        'libx264',
        path,
      ])
      const film = await readFile(path)
      await storeFile(root, film, sha(film), true)
      production.pilots.push({
        id,
        concept: id,
        sourceId: id,
        version,
        base: version,
        start: 0,
        end: 1,
        sha256: sha(film),
        bytes: film.length,
        duration: 1,
        width: 128,
        height: 96,
        hasAudio: false,
      })
    }
    const first = await run('main', () =>
      registerObjects(ctx, {
        expectedRevision: 1,
        preview: true,
        objects: objects.slice(0, 2),
      }),
    )
    expect(first.issues).toEqual(['motion：漏登记 lifeguard'])
    expect((await task()).objects).toBeUndefined()
    await expect(
      run('main', () =>
        registerObjects(ctx, {
          expectedRevision: 1,
          objects: [
            { ...objects[0]!, views: { front: 0, side: 0.2, back: 0.2 } },
          ],
        }),
      ),
    ).rejects.toThrow(/不同/)
    await run('main', () =>
      registerObjects(ctx, { expectedRevision: 1, objects }),
    )
    await expect(checkObjects(ctx, await task())).rejects.toThrow(/双审/)
    for (const o of (await task()).objects!) {
      await reviewFixture(ctx, o, 8, false)
    }
    const complete = await task()
    await checkObjects(ctx, complete)
    await expect(
      checkObjects(ctx, { ...complete, receipts: [] }),
    ).rejects.toThrow(/凭据/)
    ctx.project.motionScenes![0]!.objects[0]!.draw += ';createObject(dynamic)'
    await expect(checkObjects(ctx, complete)).rejects.toThrow(/动态/)
    ctx.project.motionScenes![0]!.objects[0]!.draw = code
    await writeFile(
      blob(root, production.sources[0]!.versions[0]!.files[0]!.sha256),
      'changed',
    )
    await expect(checkObjects(ctx, complete)).rejects.toThrow(/制作文件/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 30000)
it('B02 rejects an unlisted lifeguard appearing only in later rendered frames, and unidentified meshes', async () => {
  const { captureModels, missingModels } = await import('./runtime-models')
  const scene = {
    id: 'motion',
    objects: [{ draw: 'cm.webgl(canvas,setup)' }],
  } as import('../motion').MotionScene
  const audit = captureModels(async (_, frame, _signal, o) => {
    o?.onModelRoots?.(
      frame === 0 ? ['pool', 'swimmer'] : frame === 1 ? ['lifeguard'] : [''],
    )
    return Buffer.from('frame')
  })
  const gaps = () =>
    missingModels([scene], ['motion'], objects.slice(0, 2), audit.read())
  expect(gaps()[0]).toContain('未解析')
  await audit.render!(scene, 0)
  expect(gaps()).toEqual([])
  await audit.render!(scene, 1)
  expect(gaps()[0]).toContain('lifeguard')
  expect(missingModels([scene], ['motion'], objects, audit.read())).toEqual([])
  await audit.render!(scene, 2)
  expect(gaps()[0]).toContain('未解析')
})

it('resolves only registered video links for both self-check and child media, rejecting changed originals', async () => {
  const { mkdir, symlink } = await import('node:fs/promises')
  const { fingerprintLinkedVideo } = await import('../linked-media')
  const { assetHash } = await import('./object-registry')
  const { resolveSubject } = await import('./receipts-media')
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-check-link-')),
  )
  try {
    const src = join(root, 'original.mp4'),
      projectPath = join(root, 'copy')
    await mkdir(join(projectPath, 'assets'), { recursive: true })
    await writeFile(src, 'first candidate')
    const link = await fingerprintLinkedVideo(src)
    const asset = {
      id: 'aa',
      path: 'assets/aa.mp4',
      kind: 'video',
      linkedSource: link,
    }
    await symlink(src, join(projectPath, asset.path))
    const ctx = {
      projectPath,
      project: { assets: [asset] },
    } as unknown as Context
    expect(await assetHash(ctx, asset.id)).toBe(link.sha256)
    expect(
      await resolveSubject(ctx, undefined, { assetId: asset.id }, link.sha256),
    ).toBe(src)
    await writeFile(src, 'unreviewed replacement')
    await expect(assetHash(ctx, asset.id)).rejects.toMatchObject({
      code: 'resource_review_stale',
    })
    delete ctx.project.assets[0]!.linkedSource
    await expect(
      resolveSubject(ctx, undefined, { assetId: asset.id }, link.sha256),
    ).rejects.toMatchObject({ code: 'resource_review_stale' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
