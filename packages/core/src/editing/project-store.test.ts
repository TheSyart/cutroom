import { afterEach, describe, expect, it, vi } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  lstatSync,
  readlinkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  chmodSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  PROJECT_COVER_FILE,
  PROJECT_MANIFEST_FILE,
  readProjectManifest,
  VideoProjectService,
  type VideoProjectSession,
} from './index'

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'video-project-'))
  roots.push(root)
  const sessions = new Map<string, VideoProjectSession>()
  let sequence = 0
  const service = new VideoProjectService({
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: (projectPath, title) => {
      const session = {
        id: `session-${++sequence}`,
        mode: 'build',
        project_path: projectPath,
        title,
      }
      sessions.set(session.id, session)
      return session
    },
  })
  return { root, service, sessions }
}

async function initialized() {
  const context = setup()
  const opened = await context.service.open({
    projectPath: context.root,
    initialize: true,
  })
  return { ...context, opened, sessionId: opened.sessionId }
}

describe('VideoProjectService persistence and workspace ownership', () => {
  it('migrates an old zoom in one undoable camera edit, including after reading the persisted project', async () => {
    const { root, service, sessionId } = await initialized()
    await service.mutate({
      sessionId,
      expectedRevision: 0,
      command: { type: 'addSubtitle', start: 0, end: 3, text: '片头标题' },
    })
    const annotation = {
      kind: 'zoom' as const,
      x: 0.1,
      y: 0.2,
      width: 0.25,
      height: 0.3,
      start: 0,
      end: 3,
      color: '#ff9900',
    }
    const original = await service.mutate({
      sessionId,
      expectedRevision: 1,
      command: { type: 'addAnnotation', annotation },
    })
    const id = original.project.annotations![0]!.id
    const converted = await service.mutateBatch({
      sessionId,
      expectedRevision: 2,
      commands: [
        {
          type: 'updateCameraClip',
          cameraId: id,
          patch: { easing: 'ease-in' },
        },
      ],
    })
    expect(converted.selectedCameraClipId).toBe(id)
    expect(converted.project.annotations).toEqual([])
    expect(converted.project.cameraClips![0]!.to.zoom).toBeCloseTo(1 / 0.3)
    expect(
      (await service.open({ projectPath: root })).project.cameraClips,
    ).toEqual(converted.project.cameraClips)
    const undone = await service.undo({ sessionId, expectedRevision: 3 })
    expect(undone.project.cameraClips).toBeUndefined()
    expect(undone.project.annotations).toEqual(original.project.annotations)
    const redone = await service.redo({ sessionId, expectedRevision: 4 })
    expect(redone.project.cameraClips).toEqual(converted.project.cameraClips)
    expect(redone.project.annotations).toEqual([])
  })

  it('initializes and reopens one project with one persistent Build session', async () => {
    const { root, service, sessions, opened } = await initialized()
    expect(opened.project).toMatchObject({
      schemaVersion: 2,
      revision: 0,
      clips: [],
      subtitles: [],
      tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
    })
    expect(opened.sessionId).toBe('session-1')
    expect(sessions.get(opened.sessionId)?.project_path).toBe(
      opened.projectPath,
    )
    const again = await service.open({ projectPath: root })
    expect(again.sessionId).toBe(opened.sessionId)
    expect(again.project.projectId).toBe(opened.project.projectId)
    expect(sessions).toHaveProperty('size', 1)
    expect(
      JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8')),
    ).toEqual(opened.project)
    expect(existsSync(join(root, 'video-edit.json'))).toBe(false)
  })

  it('undoes and redoes motion and export settings in edit order without writing the timeline', async () => {
    const { service, sessionId, opened, root } = await initialized()
    const revision = { sessionId, expectedRevision: opened.project.revision }
    const timeline = () => readFileSync(join(root, 'timeline.json'))
    const original = timeline()
    await service.setMotionEnabled({ sessionId, enabled: true })
    await service.updateProjectSettings({
      sessionId,
      settings: { defaultExport: { brandOutro: false, format: 'mov' } },
    })
    await service.updateProjectSettings({
      sessionId,
      settings: { defaultExport: { brandOutro: false } },
    })
    await service.undo(revision)
    expect(
      (await service.getProjectManifest(sessionId)).settings,
    ).toMatchObject({
      motionEnabled: true,
      defaultExport: { brandOutro: true, format: 'mp4' },
    })
    expect((await service.undo(revision)).canUndo).toBe(false)
    expect((await service.motionSettings({ sessionId })).enabled).toBe(false)
    await service.redo(revision)
    await service.redo(revision)
    expect(
      (await service.getProjectManifest(sessionId)).settings,
    ).toMatchObject({
      motionEnabled: true,
      defaultExport: { brandOutro: false, format: 'mov' },
    })
    expect(timeline()).toEqual(original)
    const added = await service.mutate({
      ...revision,
      command: { type: 'addSubtitle', start: 0, end: 1, text: '原字幕' },
    })
    await service.setMotionEnabled({ sessionId, enabled: false })
    await service.undo({ sessionId, expectedRevision: added.project.revision })
    const removed = await service.undo({
      sessionId,
      expectedRevision: added.project.revision,
    })
    expect(removed.project.subtitles).toHaveLength(0)
    expect((await service.motionSettings({ sessionId })).enabled).toBe(true)
  })

  it('opens a folder containing only a timeline manifest', async () => {
    const source = await initialized()
    const { root, service } = setup()
    writeFileSync(
      join(root, 'timeline.json'),
      JSON.stringify(source.opened.project),
    )

    const opened = await service.open({ projectPath: root })
    expect(opened.project).toEqual(source.opened.project)
    expect(existsSync(join(root, 'video-edit.json'))).toBe(false)
  })

  it('reopens a legacy fast-cut timeline, repairs clips one at a time, and applies the saved editing rate', async () => {
    const { opened, root, service, sessionId } = await initialized()
    const asset = {
      id: 'source',
      path: 'assets/source.mp4',
      displayName: '素材',
      kind: 'video' as const,
      duration: 5,
      width: 640,
      height: 360,
    }
    const short = {
      id: 'a',
      assetId: asset.id,
      trackId: 'main',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 0.1,
      speed: 4,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
    const legacy = {
      ...opened.project,
      assets: [asset],
      clips: [short, { ...short, id: 'b', timelineStart: 1 }],
    }
    const path = join(root, 'timeline.json')
    writeFileSync(path, JSON.stringify(legacy))
    const bytes = readFileSync(path)
    const loaded = await service.open({ projectPath: root })
    expect(loaded.project.clips).toEqual(legacy.clips)
    expect(readFileSync(path)).toEqual(bytes)
    const fix = await service.mutate({
      sessionId,
      expectedRevision: loaded.project.revision,
      command: { type: 'updateClip', clipId: 'a', speed: 2 },
    })
    expect(fix.project.clips.map((c) => c.speed)).toEqual([2, 4])
    await expect(
      service.mutate({
        sessionId,
        expectedRevision: fix.project.revision,
        command: { type: 'updateClip', clipId: 'a', speed: 4 },
      }),
    ).rejects.toThrow(/30 fps/)
    expect((await service.open({ projectPath: root })).project.clips).toEqual(
      fix.project.clips,
    )
    await service.updateProjectSettings({ sessionId, settings: { fps: 60 } })
    const restored = await service.mutateBatch({
      sessionId,
      expectedRevision: fix.project.revision,
      commands: [{ type: 'updateClip', clipId: 'a', speed: 4 }],
    })
    expect(restored.project.clips).toEqual(legacy.clips)
    const undone = await service.undo({
      sessionId,
      expectedRevision: restored.project.revision,
    })
    expect(undone.project.clips).toEqual(fix.project.clips)
  })

  it('restores all tracks and subtitles in one undo after dropping a near-edge ripple fragment', async () => {
    const { opened, root, service, sessionId } = await initialized()
    const asset = {
      id: 'v',
      path: 'assets/v.mp4',
      displayName: '源片',
      kind: 'video' as const,
      duration: 9,
      width: 640,
      height: 360,
    }
    const clip = {
      id: 'm',
      assetId: asset.id,
      trackId: 'main',
      timelineStart: 0,
      sourceIn: 1,
      sourceOut: 9,
      speed: 2,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
    const original = {
      ...opened.project,
      assets: [asset],
      tracks: [
        ...opened.project.tracks,
        { id: 'overlay', kind: 'video' as const, name: '叠加', index: 1 },
      ],
      clips: [clip, { ...clip, id: 'slow', trackId: 'overlay', speed: 0.25 }],
      subtitles: [{ id: 's', start: 0.2, end: 0.4, text: '开头' }],
    }
    writeFileSync(join(root, 'timeline.json'), JSON.stringify(original))
    const cut = await service.mutate({
      sessionId,
      expectedRevision: 0,
      command: { type: 'rippleDeleteRange', start: 0.25, end: 3 },
    })
    expect(cut.project.clips).toHaveLength(3)
    expect(cut.project.clips.find((c) => c.id === 'slow')).toMatchObject({
      sourceIn: 1.75,
      timelineStart: 0.25,
    })
    expect(cut.project.subtitles).toEqual([])
    expect((await service.open({ projectPath: root })).project.clips).toEqual(
      cut.project.clips,
    )
    const undone = await service.undo({
      sessionId,
      expectedRevision: cut.project.revision,
    })
    expect(undone.project).toMatchObject({
      tracks: original.tracks,
      clips: original.clips,
      subtitles: original.subtitles,
    })
    expect(undone.canUndo).toBe(false)
  })

  it.each(['timeline.json', 'video-edit.json'])(
    'adopts and undoes a draft in the original %s manifest',
    async (filename) => {
      const source = await initialized()
      const { root, service } = setup()
      const path = join(root, filename)
      const alternate = join(
        root,
        filename === 'timeline.json' ? 'video-edit.json' : 'timeline.json',
      )
      writeFileSync(path, JSON.stringify(source.opened.project))
      const { project, sessionId } = await service.open({ projectPath: root })
      const draft = {
        ...project,
        annotations: [
          {
            id: 'box',
            kind: 'box' as const,
            start: 1,
            end: 2,
            x: 0,
            y: 0,
            width: 0.5,
            height: 0.5,
            color: '#ffcb46',
          },
        ],
        captionStyle: {
          fontSize: 72,
          color: '#ffffff',
          position: 'top' as const,
        },
      }
      const adopted = await service.commitEditDraft({
        sessionId,
        expectedRevision: project.revision,
        draft,
      })
      expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(adopted.project)
      expect(adopted.project.annotations).toEqual(draft.annotations)
      expect(adopted.project.captionStyle).toEqual(draft.captionStyle)
      expect(existsSync(alternate)).toBe(false)

      const undone = await service.undo({
        sessionId,
        expectedRevision: adopted.project.revision,
      })
      expect(undone.project.annotations).toBeUndefined()
      expect(undone.project.captionStyle).toBeUndefined()
      const redone = await service.redo({
        sessionId,
        expectedRevision: undone.project.revision,
      })
      expect(redone.project.annotations).toEqual(draft.annotations)
      expect(redone.project.captionStyle).toEqual(draft.captionStyle)
      expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(redone.project)
      expect((await service.open({ projectPath: root })).project).toEqual(
        redone.project,
      )
      expect(existsSync(alternate)).toBe(false)
    },
  )

  it('persists authored scenes, returns their selection and undoes or redoes a timeline split in one step', async () => {
    const { root, service, opened, sessionId } = await initialized()
    const scene = {
      id: 'title',
      name: '开场',
      version: 1,
      startFrame: 20,
      durationFrames: 41,
      sourceInFrame: 8,
      mode: 'overlay' as const,
      story: '片名从左侧进入',
      objects: [
        {
          id: 'heading',
          name: '标题',
          html: '<h1>开场</h1>',
          draw: 'root.style.opacity = t',
          bounds: { x: 0, y: 10, width: 900, height: 130 },
          markers: [{ frame: 10, label: '开始' }],
        },
      ],
    }
    const draft = { ...opened.project, motionScenes: [scene] }
    const saved = await service.commitEditDraft({
      sessionId,
      expectedRevision: opened.project.revision,
      draft,
    })
    const split = await service.mutate({
      sessionId,
      expectedRevision: saved.project.revision,
      command: { type: 'splitMotionScene', sceneId: scene.id, frame: 39 },
    })
    expect(split.selectedMotionSceneId).toBe(split.project.motionScenes![1]!.id)
    expect(split.project.motionScenes![1]!.sourceInFrame).toBe(27)
    const undone = await service.undo({
      sessionId,
      expectedRevision: split.project.revision,
    })
    expect(undone.project.motionScenes).toEqual([scene])
    const redone = await service.redo({
      sessionId,
      expectedRevision: undone.project.revision,
    })
    expect(redone.project.motionScenes).toEqual(split.project.motionScenes)
    expect(
      JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8'))
        .motionScenes,
    ).toEqual(redone.project.motionScenes)
    expect(
      (await service.open({ projectPath: root })).project.motionScenes,
    ).toEqual(redone.project.motionScenes)
  })

  it('writes a single object deletion as one reversible history entry without changing neighbouring scenes', async () => {
    const { service, opened, sessionId } = await initialized()
    const object = {
      id: 'one',
      name: '对象一',
      html: '',
      draw: '',
      bounds: { x: 0, y: 0, width: 10, height: 10 },
      markers: [{ frame: 0, label: '开始' }],
    }
    const scene = {
      id: 'a',
      name: '第一幕',
      mode: 'overlay' as const,
      story: '',
      startFrame: 0,
      durationFrames: 30,
      sourceInFrame: 0,
      version: 4,
      objects: [object, { ...object, id: 'two' }],
    }
    const scenes = [scene, { ...scene, id: 'b', startFrame: 30 }]
    const saved = await service.commitEditDraft({
      sessionId,
      expectedRevision: opened.project.revision,
      draft: { ...opened.project, motionScenes: scenes },
    })
    const deleted = await service.mutate({
      sessionId,
      expectedRevision: saved.project.revision,
      command: {
        type: 'deleteMotionObject',
        sceneId: 'a',
        objectId: 'one',
        expectedVersion: 4,
      },
    })
    expect(deleted.project.motionScenes).toEqual([
      { ...scene, objects: [scene.objects[1]], version: 5 },
      scenes[1],
    ])
    expect((await service.open({ sessionId })).project.motionScenes).toEqual(
      deleted.project.motionScenes,
    )
    const undone = await service.undo({
      sessionId,
      expectedRevision: deleted.project.revision,
    })
    expect(undone.project.motionScenes).toEqual(scenes)
    const redone = await service.redo({
      sessionId,
      expectedRevision: undone.project.revision,
    })
    expect(redone.project.motionScenes).toEqual(deleted.project.motionScenes)
  })

  it('keeps using its bound timeline when a legacy file also appears', async () => {
    const { root, service, sessionId, opened } = await initialized()
    const alternate = join(root, 'video-edit.json')
    const alternateBody = JSON.stringify({ ...opened.project, revision: 99 })
    writeFileSync(alternate, alternateBody)

    const reopened = await service.open({ projectPath: root })
    expect(reopened.project.revision).toBe(0)
    const changed = await service.mutate({
      sessionId,
      expectedRevision: 0,
      command: { type: 'updateCanvas', background: '#ffffff' },
    })
    expect(
      JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8')),
    ).toEqual(changed.project)
    expect(readFileSync(alternate, 'utf8')).toBe(alternateBody)
  })

  it('reports a missing bound manifest without switching to an alternate file', async () => {
    const { root, service, opened } = await initialized()
    const alternate = join(root, 'video-edit.json')
    const alternateBody = JSON.stringify({ ...opened.project, revision: 99 })
    writeFileSync(alternate, alternateBody)
    rmSync(join(root, 'timeline.json'))

    await expect(
      service.open({ projectPath: root, initialize: true }),
    ).rejects.toMatchObject({
      code: 'project_invalid',
    })
    expect(readFileSync(alternate, 'utf8')).toBe(alternateBody)
    expect(existsSync(join(root, 'timeline.json'))).toBe(false)
  })

  it('migrates a v1 project to sequential main-track clips and backs it up', async () => {
    const { root, service } = setup()
    mkdirSync(join(root, 'assets'), { recursive: true })
    writeFileSync(join(root, 'assets', 'a.mp4'), 'video')
    const v1 = {
      schemaVersion: 1,
      projectId: 'legacy-project',
      name: 'Legacy',
      revision: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      assets: [
        {
          id: 'asset-a',
          kind: 'video',
          path: 'assets/a.mp4',
          displayName: 'a.mp4',
          duration: 10,
          width: 1920,
          height: 1080,
        },
      ],
      clips: [
        {
          id: 'clip-a',
          assetId: 'asset-a',
          sourceIn: 0,
          sourceOut: 2,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'clip-b',
          assetId: 'asset-a',
          sourceIn: 2,
          sourceOut: 5,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      canvas: { fit: 'contain', background: '#000000' },
    }
    writeFileSync(join(root, 'video-edit.json'), JSON.stringify(v1))
    const opened = await service.open({ projectPath: root })
    expect(opened.project.schemaVersion).toBe(2)
    expect(opened.project.revision).toBe(5)
    expect(opened.project.tracks).toEqual([
      { id: 'main', kind: 'video', name: '主画面', index: 0 },
    ])
    expect(opened.project.clips.map((clip) => clip.timelineStart)).toEqual([
      0, 2,
    ])
    expect(opened.project.subtitles).toEqual([])
    const saved = JSON.parse(
      readFileSync(join(root, 'video-edit.json'), 'utf8'),
    )
    expect(saved.schemaVersion).toBe(2)
    const migrations = readdirSync(join(root, '.cutroom', 'migrations'))
    expect(migrations).toHaveLength(1)
    expect(
      JSON.parse(
        readFileSync(
          join(root, '.cutroom', 'migrations', migrations[0]!),
          'utf8',
        ),
      ).schemaVersion,
    ).toBe(1)
    const again = await service.open({ projectPath: root })
    expect(again.project.revision).toBe(5)
  })

  it('requires initialization before creating files or a session', async () => {
    const { root, service, sessions } = setup()
    await expect(service.open({ projectPath: root })).rejects.toMatchObject({
      code: 'project_not_initialized',
    })
    expect(sessions.size).toBe(0)
  })

  it('repairs missing workspace metadata without replacing the project', async () => {
    const { root, service, sessions, opened } = await initialized()
    rmSync(join(root, '.cutroom'), { recursive: true })
    const recovered = await service.open({ projectPath: root })
    expect(recovered.project.projectId).toBe(opened.project.projectId)
    expect(recovered.sessionId).not.toBe(opened.sessionId)
    expect(sessions.size).toBe(2)
  })

  it('rejects chat, draft, and unknown sessions for project operations', async () => {
    const { root, service, sessions } = await initialized()
    sessions.set('chat', { id: 'chat', mode: 'chat', project_path: root })
    sessions.set('draft:1', {
      id: 'draft:1',
      mode: 'build',
      project_path: root,
    })
    for (const sessionId of ['chat', 'draft:1', 'missing']) {
      await expect(service.open({ sessionId })).rejects.toMatchObject({
        code: 'workspace_session_required',
      })
    }
  })

  it('links videos with collision-safe names and preserves originals', async () => {
    const { root, service, opened, sessionId } = await initialized()
    const source = join(root, '..', `${Date.now()}-source.mp4`)
    writeFileSync(source, 'original-video')
    roots.push(source)
    const first = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const second = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    expect(first.project.assets).toHaveLength(1)
    expect(second.project.assets).toHaveLength(2)
    expect(second.project.assets[0]?.path).not.toBe(
      second.project.assets[1]?.path,
    )
    expect(readFileSync(source, 'utf8')).toBe('original-video')
    for (const asset of second.project.assets) {
      expect(asset.path).toMatch(/^assets\/[a-f0-9-]+\.mp4$/)
      expect(lstatSync(join(root, asset.path)).isSymbolicLink()).toBe(true)
      expect(readlinkSync(join(root, asset.path))).toBe(realpathSync(source))
      expect(readFileSync(join(root, asset.path), 'utf8')).toBe(
        'original-video',
      )
    }
    expect(opened.project.revision).toBe(0)
  })

  it('reconnects the same video from a new location without changing the clip or asset path', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'original.mp4')
    const moved = join(root, 'renamed.mp4')
    writeFileSync(source, 'same video bytes')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    const measured = await service.updateAssetMetadata({
      sessionId,
      expectedRevision: imported.project.revision,
      assetId: asset.id,
      duration: 10,
      width: 1920,
      height: 1080,
    })
    const edited = await service.mutate({
      sessionId,
      expectedRevision: measured.project.revision,
      command: { type: 'addClip', assetId: asset.id },
    })
    renameSync(source, moved)
    writeFileSync(source, 'other clip bytes')
    const different = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    expect(different.missingAssetIds).toContain(asset.id)
    const repaired = await service.importAssets({
      sessionId,
      sourcePaths: [moved],
    })
    expect(repaired.project.assets).toHaveLength(2)
    expect(repaired.project.assets[0]).toMatchObject({
      id: asset.id,
      path: asset.path,
    })
    expect(repaired.project.clips).toEqual(edited.project.clips)
    expect(repaired.missingAssetIds).toEqual([])
    expect(readlinkSync(join(root, asset.path))).toBe(realpathSync(moved))
    expect((await service.open({ sessionId })).missingAssetIds).toEqual([])
  })

  it('reconnects only matching linked videos from a selected folder in one revision', async () => {
    const { root, service, sessionId } = await initialized()
    const folder = join(root, 'recovered')
    const nested = join(folder, 'nested')
    const outside = join(root, 'elsewhere')
    mkdirSync(nested, { recursive: true })
    mkdirSync(outside)
    const files = ['camera.mp4', 'insert.mov', 'cutaway.mp4'].map((name) =>
      join(root, name),
    )
    for (let index = 0; index < files.length; index++)
      writeFileSync(files[index]!, `video-${index}`)
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: files,
    })
    const assetIds = imported.project.assets.map((asset) => asset.id)
    const movedFirst = join(nested, 'renamed.mp4')
    const movedSecond = join(folder, 'insert.mov')
    const movedThird = join(outside, 'cutaway.mp4')
    renameSync(files[0]!, movedFirst)
    renameSync(files[1]!, movedSecond)
    renameSync(files[2]!, movedThird)
    const wrong = join(folder, 'camera.mp4')
    writeFileSync(wrong, 'video-x')
    symlinkSync(outside, join(folder, 'outside-alias'), 'dir')
    symlinkSync(movedThird, join(folder, 'cutaway.mp4'), 'file')
    const revision = imported.project.revision
    const document = join(root, 'timeline.json')
    const before = readFileSync(document)

    const noMatch = await service.reconnectLinkedVideos({
      sessionId,
      expectedRevision: revision,
      assetIds: [assetIds[0]!],
      selection: { kind: 'file', path: wrong },
    })
    expect(noMatch.reconnectedAssetIds).toEqual([])
    expect(noMatch.result.project.revision).toBe(revision)
    expect(readFileSync(document)).toEqual(before)

    const restored = await service.reconnectLinkedVideos({
      sessionId,
      expectedRevision: revision,
      assetIds,
      selection: { kind: 'folder', path: folder },
    })
    expect(restored.reconnectedAssetIds).toEqual(assetIds.slice(0, 2))
    expect(restored.result.project.revision).toBe(revision + 1)
    expect(restored.result.missingAssetIds).toEqual([assetIds[2]])
    expect(
      restored.result.project.assets.map(({ id, path }) => ({ id, path })),
    ).toEqual(imported.project.assets.map(({ id, path }) => ({ id, path })))
    expect(
      restored.result.project.assets.map((asset) => asset.linkedSource?.path),
    ).toEqual([
      realpathSync(movedFirst),
      realpathSync(movedSecond),
      realpathSync(root) + '/cutaway.mp4',
    ])
    expect(readdirSync(join(root, 'assets'))).toHaveLength(3)
  })

  it('does not roll back a different service’s committed video link on revision conflict', async () => {
    const { root, service, sessions, sessionId } = await initialized()
    const original = join(root, 'original.mov')
    writeFileSync(original, 'same footage')
    const { project } = await service.importAssets({
      sessionId,
      sourcePaths: [original],
    })
    const contenders = ['first.mov', 'second.mov'].map((name) =>
      join(root, name),
    )
    for (const path of contenders) writeFileSync(path, 'same footage')
    rmSync(original)
    const other = new VideoProjectService({
      getSession: (id) => sessions.get(id) ?? null,
      createBuildSession: () => {
        throw new Error('already initialized')
      },
    })
    const asset = project.assets[0]!
    let waiting = 0
    let release!: () => void
    const bothRead = new Promise<void>((resolve) => {
      release = resolve
    })
    const reconnect = (writer: VideoProjectService, path: string) => {
      let ready = false
      return writer.reconnectLinkedVideos({
        sessionId,
        expectedRevision: project.revision,
        assetIds: [asset.id],
        selection: { kind: 'file', path },
        allowPath: async () => {
          if (!ready) {
            ready = true
            if (++waiting === 2) release()
            await bothRead
          }
          return true
        },
      })
    }
    const completed = await Promise.allSettled([
      reconnect(service, contenders[0]!),
      reconnect(other, contenders[1]!),
    ])
    expect(
      completed.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1)
    expect(
      completed.find((result) => result.status === 'rejected'),
    ).toMatchObject({ reason: { code: 'revision_conflict' } })
    const saved = await service.inspect(sessionId)
    expect(saved.project.revision).toBe(project.revision + 1)
    expect(saved.missingAssetIds).toEqual([])
    expect(readlinkSync(join(root, asset.path))).toEqual(
      saved.project.assets[0]!.linkedSource!.path,
    )
  })

  it('resolves original audition media only within the owning editing session', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'source.mov')
    writeFileSync(source, 'original audio and video')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    expect(
      await service.previewMedia({
        sessionId,
        assetId: asset.id,
        kind: 'source',
      }),
    ).toEqual({
      path: asset.path,
      proxy: false,
    })
    const otherPath = mkdtempSync(join(tmpdir(), 'other-project-'))
    roots.push(otherPath)
    const other = await service.open({
      projectPath: otherPath,
      initialize: true,
    })
    await expect(
      service.previewMedia({
        sessionId: other.sessionId,
        assetId: asset.id,
        kind: 'source',
      }),
    ).rejects.toMatchObject({ code: 'asset_not_found' })
  })

  it('rejects unsupported imports without modifying the project', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'notes.txt')
    writeFileSync(source, 'not media')
    await expect(
      service.importAssets({ sessionId, sourcePaths: [source] }),
    ).rejects.toThrow(/不支持/)
    const current = await service.open({ sessionId })
    expect(current.project.assets).toEqual([])
  })

  it('updates validated media metadata with revision checks', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'source.mp4')
    writeFileSync(source, 'video')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    const updated = await service.updateAssetMetadata({
      sessionId,
      expectedRevision: imported.project.revision,
      assetId: asset.id,
      duration: 4.5,
      width: 1280,
      height: 720,
    })
    expect(updated.project.assets[0]).toMatchObject({
      duration: 4.5,
      width: 1280,
      height: 720,
    })
    await expect(
      service.updateAssetMetadata({
        sessionId,
        expectedRevision: imported.project.revision,
        assetId: asset.id,
        duration: 4.5,
        width: 1280,
        height: 720,
      }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
  })

  it('never overwrites a newer revision on conflict', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'source.png')
    writeFileSync(source, 'image')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const assetId = imported.project.assets[0]!.id
    await expect(
      service.mutate({
        sessionId,
        expectedRevision: 0,
        command: { type: 'addClip', assetId },
      }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    expect(
      JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8')).revision,
    ).toBe(1)
  })

  it('undoes and redoes edits with monotonic revisions', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'source.png')
    writeFileSync(source, 'image')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const assetId = imported.project.assets[0]!.id
    const added = await service.mutate({
      sessionId,
      expectedRevision: imported.project.revision,
      command: { type: 'addClip', assetId },
    })
    expect(added).toMatchObject({ canUndo: true, canRedo: false })
    const undone = await service.undo({
      sessionId,
      expectedRevision: added.project.revision,
    })
    expect(undone.project.clips).toEqual([])
    expect(undone.project.revision).toBeGreaterThan(added.project.revision)
    expect(undone).toMatchObject({ canUndo: false, canRedo: true })
    const redone = await service.redo({
      sessionId,
      expectedRevision: undone.project.revision,
    })
    expect(redone.project.clips).toHaveLength(1)
    expect(redone.project.revision).toBeGreaterThan(undone.project.revision)
  })

  it('fails on damaged JSON without replacing it with an empty project', async () => {
    const { root, service, sessionId } = await initialized()
    const path = join(root, 'timeline.json')
    writeFileSync(path, '{broken')
    await expect(service.open({ sessionId })).rejects.toMatchObject({
      code: 'project_invalid',
    })
    expect(readFileSync(path, 'utf8')).toBe('{broken')
  })

  it('rejects project paths and symlinked assets that escape the workspace', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'source.png')
    writeFileSync(source, 'image')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const projectPath = join(root, 'timeline.json')
    const document = JSON.parse(readFileSync(projectPath, 'utf8')) as {
      assets: Array<{ path: string }>
    }
    document.assets[0]!.path = '../outside.png'
    writeFileSync(projectPath, JSON.stringify(document))
    await expect(service.open({ sessionId })).rejects.toMatchObject({
      code: 'project_invalid',
    })
    document.assets[0]!.path = imported.project.assets[0]!.path
    writeFileSync(projectPath, JSON.stringify(document))
    const target = join(root, 'outside.png')
    writeFileSync(target, 'outside')
    rmSync(join(root, imported.project.assets[0]!.path))
    symlinkSync(target, join(root, imported.project.assets[0]!.path))
    await expect(service.open({ sessionId })).rejects.toMatchObject({
      code: 'workspace_path_escape',
    })
  })
})

describe('project integrity on disk', () => {
  it('serializes initialization and restricts the bound session', async () => {
    const { root, service, sessions } = setup()
    const [a, b] = await Promise.all(
      [1, 2].map(() => service.open({ projectPath: root, initialize: true })),
    )
    expect(a!.project.projectId).toBe(b!.project.projectId)
    expect(a!.sessionId).toBe(b!.sessionId)
    sessions.set('other', { id: 'other', mode: 'build', project_path: root })
    await expect(service.open({ sessionId: 'other' })).rejects.toMatchObject({
      code: 'workspace_session_required',
    })
    await expect(service.inspect('other')).rejects.toMatchObject({
      code: 'workspace_session_required',
    })
  })

  it('rejects metadata that would invalidate a clip and preserves timeline undo across imports', async () => {
    const { root, sessionId, service } = await initialized()
    const source = join(root, 'demo.mp4')
    writeFileSync(source, 'demo')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const assetId = imported.project.assets[0]!.id
    const metadata = {
      sessionId,
      assetId,
      expectedRevision: 1,
      duration: 2,
      width: 320,
      height: 240,
    }
    await service.updateAssetMetadata(metadata)
    await service.mutate({
      sessionId,
      expectedRevision: 2,
      command: { type: 'addClip', assetId },
    })
    await expect(
      service.updateAssetMetadata({
        ...metadata,
        expectedRevision: 3,
        duration: 1,
      }),
    ).rejects.toThrow()
    const two = await service.importAssets({ sessionId, sourcePaths: [source] })
    expect(two.canUndo).toBe(true)
    const undone = await service.undo({ sessionId, expectedRevision: 4 })
    expect(undone.project.clips).toHaveLength(0)
    expect(undone.project.assets).toHaveLength(2)
  })

  it('opens missing media, relinks clips and removes unavailable references', async () => {
    const { root, service, sessionId } = await initialized()
    const source = join(root, 'test.png')
    writeFileSync(source, 'image')
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    const edited = await service.mutate({
      sessionId,
      expectedRevision: 1,
      command: { type: 'addClip', assetId: asset.id },
    })
    rmSync(join(root, asset.path))
    expect((await service.inspect(sessionId)).missingAssetIds).toEqual([
      asset.id,
    ])
    const restored = await service.relinkAsset({
      sessionId,
      assetId: asset.id,
      expectedRevision: 2,
      sourcePath: source,
    })
    expect(restored.project.clips).toEqual(edited.project.clips)
    expect(restored.project.assets[0]!.path).not.toBe(asset.path)
    rmSync(join(root, restored.project.assets[0]!.path))
    const removed = await service.removeMissingAsset({
      sessionId,
      assetId: asset.id,
      expectedRevision: 3,
    })
    expect(removed.project.assets).toHaveLength(0)
    expect(removed.project.clips).toHaveLength(0)
  })

  it.skipIf(
    ['ffmpeg', 'ffprobe'].some(
      (tool) => spawnSync(tool, ['-version']).status !== 0,
    ),
  )('leaves a used asset offline if the replacement is too short', async () => {
    const { root, service, sessionId } = await initialized()
    const original = join(root, 'original.mp4')
    const replacement = join(root, 'short.mp4')
    for (const [path, duration] of [
      [original, 2],
      [replacement, 1],
    ] as const)
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        `color=black:s=16x16:d=${duration}`,
        path,
      ])
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [original],
    })
    const asset = imported.project.assets[0]!
    const measured = await service.updateAssetMetadata({
      sessionId,
      expectedRevision: 1,
      assetId: asset.id,
      duration: 2,
      width: 16,
      height: 16,
    })
    const edited = await service.mutate({
      sessionId,
      expectedRevision: measured.project.revision,
      command: { type: 'addClip', assetId: asset.id },
    })
    rmSync(join(root, asset.path))
    await expect(
      service.relinkAsset({
        sessionId,
        expectedRevision: edited.project.revision,
        assetId: asset.id,
        sourcePath: replacement,
      }),
    ).rejects.toMatchObject({ code: 'replacement_too_short' })
    expect(await service.inspect(sessionId)).toMatchObject({
      missingAssetIds: [asset.id],
      project: { revision: edited.project.revision },
    })
  })
})

it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
  'imports and relinks real narration with no picture dimensions',
  async () => {
    const { service, root, sessionId } = await initialized()
    const source = join(root, 'narration.wav')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=d=1',
      source,
    ])
    const imported = await service.importAssets({
      sessionId,
      sourcePaths: [source],
    })
    const asset = imported.project.assets[0]!
    expect(asset).toMatchObject({ kind: 'audio', width: null, height: null })
    const identified = await service.updateAssetMetadata({
      sessionId,
      expectedRevision: imported.project.revision,
      assetId: asset.id,
      duration: 1,
      width: null,
      height: null,
    })
    const placed = await service.mutate({
      sessionId,
      expectedRevision: identified.project.revision,
      command: { type: 'addClip', assetId: asset.id },
    })
    rmSync(join(root, asset.path))
    const repaired = await service.relinkAsset({
      sessionId,
      expectedRevision: placed.project.revision,
      assetId: asset.id,
      sourcePath: source,
    })
    expect(repaired.project.assets[0]).toMatchObject({
      id: asset.id,
      kind: 'audio',
      width: null,
      height: null,
      duration: 1,
    })
    expect(repaired.project.clips[0]?.sourceOut).toBe(1)
  },
)

it('exposes a read-only snapshot for conflicting roots and retries without replacing user data', async () => {
  const { root, opened, service, sessionId } = await initialized()
  renameSync(join(root, '.cutroom'), join(root, '.video-edit-agent'))
  mkdirSync(join(root, '.cutroom'))
  writeFileSync(join(root, '.cutroom/other'), 'keep')
  const readonly = await service.open({ projectPath: root })
  expect(readonly.project).toEqual(opened.project)
  expect(readonly.readOnlyReason).toContain('冲突')
  expect(readFileSync(join(root, '.cutroom/other'), 'utf8')).toBe('keep')
  await expect(service.inspect(sessionId)).rejects.toMatchObject({
    code: 'project_migration_blocked',
  })
  renameSync(join(root, '.cutroom'), join(root, 'my-conflict-backup'))
  // A prior process was stopped after copying files to its private stage.
  mkdirSync(join(root, '.cutroom-migration-v1/data'), { recursive: true })
  writeFileSync(
    join(root, '.cutroom-migration-v1/owner'),
    'Cutroom migration staging area v1\n',
  )
  writeFileSync(join(root, '.cutroom-migration-v1/data/partial'), 'interrupted')
  const retried = await service.open({ projectPath: root })
  expect(retried.readOnlyReason).toBeUndefined()
  expect(retried.sessionId).toBe(sessionId)
  expect(existsSync(join(root, '.cutroom/partial'))).toBe(false)
  expect((await service.open({ projectPath: root })).project).toEqual(
    opened.project,
  )
})

it('views a legacy project on a read-only volume without creating files or rewriting its manifest', async () => {
  const { root, opened, service } = await initialized()
  renameSync(join(root, '.cutroom'), join(root, '.video-edit-agent'))
  const before = readFileSync(join(root, 'timeline.json'))
  chmodSync(root, 0o555)
  try {
    const snapshot = await service.open({ projectPath: root })
    expect(snapshot.readOnlyReason).toBeTruthy()
    expect(snapshot.project).toEqual(opened.project)
    expect(existsSync(join(root, '.cutroom'))).toBe(false)
    expect(readFileSync(join(root, 'timeline.json'))).toEqual(before)
  } finally {
    chmodSync(root, 0o700)
  }
})

it('preserves a signed record with no matching installation key and leaves the target uncommitted', async () => {
  const { root, service, opened } = await initialized()
  renameSync(join(root, '.cutroom'), join(root, '.video-edit-agent'))
  const folder = join(
    root,
    '.video-edit-agent/precision/b00f30ca-c926-41a6-9696-8c725cca80c8',
  )
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, 'run.json'), 'unverified original')
  const readOnly = await service.open({ projectPath: root })
  expect(readOnly.project).toEqual(opened.project)
  expect(readOnly.readOnlyReason).toContain('密钥')
  expect(existsSync(join(root, '.cutroom'))).toBe(false)
  expect(readFileSync(join(folder, 'run.json'), 'utf8')).toBe(
    'unverified original',
  )
})

describe('default workspace creation, unified project.json manifest and rename', () => {
  it('allocates collision-safe folders inside defaultProjectsRoot and initializes all base files', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'cutroom-default-ws-'))
    roots.push(workspaceRoot)
    const sessions = new Map<string, VideoProjectSession>()
    let sequence = 0
    let currentTime = new Date('2026-11-21T10:00:00.000Z')
    const service = new VideoProjectService({
      defaultProjectsRoot: () => workspaceRoot,
      now: () => currentTime,
      getSession: (id) => sessions.get(id) ?? null,
      createBuildSession: (projectPath, title) => {
        const session = {
          id: `session-${++sequence}`,
          mode: 'build',
          project_path: projectPath,
          title,
        }
        sessions.set(session.id, session)
        return session
      },
    })

    const first = await service.create()
    expect(first.projectPath.startsWith(realpathSync(workspaceRoot))).toBe(true)
    expect(first.project.name).toBe('未命名剪辑 11-21')
    expect(existsSync(join(first.projectPath, 'timeline.json'))).toBe(true)
    expect(existsSync(join(first.projectPath, 'assets'))).toBe(true)
    expect(existsSync(join(first.projectPath, '.cutroom/workspace.json'))).toBe(
      true,
    )
    expect(existsSync(join(first.projectPath, PROJECT_MANIFEST_FILE))).toBe(
      true,
    )
    const manifest = await readProjectManifest(first.projectPath)
    expect(manifest).toMatchObject({
      schemaVersion: 1,
      projectId: first.project.projectId,
      name: '未命名剪辑 11-21',
      lastOpenedAt: '2026-11-21T10:00:00.000Z',
      settings: {
        resolution: { preset: 'auto', width: 1920, height: 1080 },
        fps: 30,
        audioSampleRate: 48_000,
        defaultExport: { codec: 'h264', quality: 'high' },
        motionEnabled: false,
      },
      stats: {
        timelineRevision: 0,
        assetCount: 0,
        clipCount: 0,
        subtitleCount: 0,
        durationSeconds: 0,
      },
    })

    // Second creation on the same day avoids collision and numbers display name.
    const second = await service.create()
    expect(second.projectPath).not.toBe(first.projectPath)
    expect(second.project.name).toBe('未命名剪辑 11-21 (2)')

    // Reopening refreshes lastOpenedAt without bumping timeline.json revision.
    currentTime = new Date('2026-11-21T11:15:00.000Z')
    const reopened = await service.open({ projectPath: first.projectPath })
    expect(reopened.project.revision).toBe(0)
    const refreshedManifest = await readProjectManifest(first.projectPath)
    expect(refreshedManifest?.lastOpenedAt).toBe('2026-11-21T11:15:00.000Z')
    expect(refreshedManifest?.stats.timelineRevision).toBe(0)

    // Discovery returns projects in default workspace and ignores non-project dirs.
    mkdirSync(join(workspaceRoot, 'not-a-project'))
    mkdirSync(join(workspaceRoot, '.hidden-dir'))
    const discovered = await service.discoverDefaultWorkspaceProjects()
    expect(discovered.sort()).toEqual(
      [first.projectPath, second.projectPath].sort(),
    )
  })

  it('renames projects in place without moving directories or clearing undo history', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'cutroom-rename-ws-'))
    roots.push(workspaceRoot)
    const sessions = new Map<string, VideoProjectSession & { title: string }>()
    let sequence = 0
    const service = new VideoProjectService({
      defaultProjectsRoot: () => workspaceRoot,
      getSession: (id) => sessions.get(id) ?? null,
      createBuildSession: (projectPath, title) => {
        const session = {
          id: `session-${++sequence}`,
          mode: 'build',
          project_path: projectPath,
          title,
        }
        sessions.set(session.id, session)
        return session
      },
      renameSession: (id, title) => {
        const existing = sessions.get(id)
        if (existing) existing.title = title
      },
    })

    const created = await service.create({ name: '初稿' })
    const photo = join(workspaceRoot, 'sample.png')
    writeFileSync(photo, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2]))
    const imported = await service.importAssets({
      sessionId: created.sessionId,
      sourcePaths: [photo],
    })
    const asset = imported.project.assets[0]!
    const clipped = await service.mutate({
      sessionId: created.sessionId,
      expectedRevision: imported.project.revision,
      command: { type: 'addClip', assetId: asset.id, duration: 3 },
    })
    expect(clipped.canUndo).toBe(true)

    const renamed = await service.rename({
      sessionId: created.sessionId,
      name: '云南旅行精剪',
    })
    expect(renamed).toMatchObject({
      projectPath: created.projectPath,
      sessionId: created.sessionId,
      name: '云南旅行精剪',
      revision: clipped.project.revision + 1,
    })
    expect(sessions.get(created.sessionId)?.title).toBe('云南旅行精剪')
    expect((await readProjectManifest(created.projectPath))?.name).toBe(
      '云南旅行精剪',
    )

    // Undo remains valid and preserves the renamed project name.
    const undone = await service.undo({
      sessionId: created.sessionId,
      expectedRevision: renamed.revision,
    })
    expect(undone.project.name).toBe('云南旅行精剪')
    expect(undone.project.clips).toHaveLength(0)
    expect(
      (await readProjectManifest(created.projectPath))?.stats.clipCount,
    ).toBe(0)
  })

  it('discovers MCP bindings without probing linked media, rendering covers or computing library stats', async () => {
    const { root, service, sessionId, opened } = await initialized()
    const ports = service['services']
    const media = vi.spyOn(ports.files, 'resolveAssetFile')
    const stats = vi.spyOn(ports.manifests, 'computeProjectStats')
    const poster = vi.spyOn(ports.playback, 'resolveFfmpegPath')
    const timeline = vi.spyOn(ports.repository, 'loadProject')
    const expected = { name: opened.project.name, sessionId, missing: false }
    expect((await service.listSummaries([root], 'binding'))[0]).toMatchObject(
      expected,
    )
    expect(timeline).not.toHaveBeenCalled()
    rmSync(join(root, PROJECT_MANIFEST_FILE))
    expect((await service.listSummaries([root], 'binding'))[0]).toMatchObject(
      expected,
    )
    expect(timeline).toHaveBeenCalledWith(
      expect.any(String),
      'timeline.json',
      true,
    )
    expect(media).not.toHaveBeenCalled()
    expect(stats).not.toHaveBeenCalled()
    expect(poster).not.toHaveBeenCalled()
    expect(existsSync(join(root, PROJECT_MANIFEST_FILE))).toBe(false)
  })

  it('persists self-contained cover.jpg, serves fast-path summaries, and falls back when assets change externally', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'cutroom-summary-ws-'))
    roots.push(workspaceRoot)
    const sessions = new Map<string, VideoProjectSession>()
    let sequence = 0
    const grantedFiles: string[] = []
    const service = new VideoProjectService({
      defaultProjectsRoot: () => workspaceRoot,
      getSession: (id) => sessions.get(id) ?? null,
      createBuildSession: (projectPath, title) => {
        const session = {
          id: `session-${++sequence}`,
          mode: 'build',
          project_path: projectPath,
          title,
        }
        sessions.set(session.id, session)
        return session
      },
      grantPreview: ({ file }) => {
        grantedFiles.push(file)
        return `app://workspace-media/${grantedFiles.length}`
      },
    })

    const created = await service.create({ name: '封面自包含测试' })
    const photo = join(workspaceRoot, 'frame.png')
    writeFileSync(photo, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 5, 6]))
    const imported = await service.importAssets({
      sessionId: created.sessionId,
      sourcePaths: [photo],
    })
    const asset = imported.project.assets[0]!
    expect(existsSync(join(created.projectPath, PROJECT_COVER_FILE))).toBe(true)

    const [fastSummary] = await service.listSummaries([created.projectPath])
    expect(fastSummary).toMatchObject({
      projectPath: created.projectPath,
      name: '封面自包含测试',
      assetCount: 1,
      missing: false,
    })
    expect(fastSummary?.lastOpenedAt).toBeTruthy()
    expect(fastSummary?.settings?.fps).toBe(30)
    expect(grantedFiles.at(-1)).toContain(PROJECT_COVER_FILE)

    // External deletion in assets/ invalidates assetsDirMtimeMs and triggers live fallback.
    const beforeSize = fastSummary!.sizeBytes!
    rmSync(join(created.projectPath, asset.path))
    const [fallbackSummary] = await service.listSummaries([created.projectPath])
    expect(fallbackSummary?.sizeBytes).toBeLessThan(beforeSize)

    // Settings update syncs motionEnabled with workspace.json without bumping timeline revision.
    const updatedManifest = await service.updateProjectSettings({
      sessionId: created.sessionId,
      settings: {
        resolution: { preset: '9:16', width: 1080, height: 1920 },
        fps: 60,
        motionEnabled: true,
      },
    })
    expect(updatedManifest.settings).toMatchObject({
      resolution: { preset: '9:16', width: 1080, height: 1920 },
      fps: 60,
      motionEnabled: true,
    })
    expect(service.motionEnabled(created.sessionId)).toBe(true)
    expect((await service.inspect(created.sessionId)).project.revision).toBe(
      imported.project.revision,
    )
  })

  it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)(
    'reports linked originals going offline outside the project and preserves their cover when opened',
    async () => {
      const { root, service, sessionId } = await initialized()
      const external = mkdtempSync(join(tmpdir(), 'cutroom-cover-original-'))
      roots.push(external)
      const original = join(external, 'source.mp4')
      const moved = join(external, 'moved.mp4')
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=blue:s=32x32:d=1',
        '-y',
        original,
      ])
      const imported = await service.importAssets({
        sessionId,
        sourcePaths: [original],
      })
      const savedCover = join(root, PROJECT_COVER_FILE)
      const originalCover = readFileSync(savedCover)
      const timelineStamp = lstatSync(join(root, 'timeline.json')).mtimeMs
      const assetsStamp = lstatSync(join(root, 'assets')).mtimeMs

      renameSync(original, moved)
      expect(lstatSync(join(root, 'timeline.json')).mtimeMs).toBe(timelineStamp)
      expect(lstatSync(join(root, 'assets')).mtimeMs).toBe(assetsStamp)
      const [offline] = await service.listSummaries([root])
      expect(offline).toMatchObject({ offlineSourceCount: 1, missing: false })
      expect((await service.open({ sessionId })).missingAssetIds).toEqual([
        imported.project.assets[0]!.id,
      ])
      expect(readFileSync(savedCover)).toEqual(originalCover)

      renameSync(moved, original)
      const [restored] = await service.listSummaries([root])
      expect(restored).toMatchObject({ offlineSourceCount: 0, missing: false })
    },
  )

  it('emits real import progress events and generates voiceover clips with undo support', async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), 'cutroom-progress-ws-'))
    roots.push(workspaceRoot)
    const sessions = new Map<string, VideoProjectSession>()
    let sequence = 0
    const progressEvents: Array<{
      phase: string
      completed: number
      total: number
      copiedBytes: number
      totalBytes: number
    }> = []
    const duringSynthesis = vi.fn<() => Promise<void>>()
    const stubAnalysis = {
      synthesizeSpeech: async (input: {
        outputPath: string
        voice?: string
      }) => {
        writeFileSync(input.outputPath, Buffer.from('RIFFstub-voiceover'))
        await duringSynthesis()
        return {
          path: input.outputPath,
          duration: 3.2,
          provider: 'aliyun-qwen-tts' as const,
          model: 'qwen3-tts-flash',
          voice: input.voice ?? 'Cherry',
        }
      },
    }
    const service = new VideoProjectService({
      defaultProjectsRoot: () => workspaceRoot,
      analysis: stubAnalysis as never,
      onImportProgress: (event) => {
        progressEvents.push({
          phase: event.phase,
          completed: event.completed,
          total: event.total,
          copiedBytes: event.copiedBytes,
          totalBytes: event.totalBytes,
        })
      },
      getSession: (id) => sessions.get(id) ?? null,
      createBuildSession: (projectPath, title) => {
        const session = {
          id: `session-${++sequence}`,
          mode: 'build',
          project_path: projectPath,
          title,
        }
        sessions.set(session.id, session)
        return session
      },
    })

    const created = await service.create({ name: '导入与配音测试' })
    const fileA = join(workspaceRoot, 'a.png')
    const fileB = join(workspaceRoot, 'b.png')
    writeFileSync(fileA, Buffer.alloc(128, 1))
    writeFileSync(fileB, Buffer.alloc(256, 2))
    await service.importAssets({
      sessionId: created.sessionId,
      sourcePaths: [fileA, fileB],
    })
    expect(progressEvents.length).toBeGreaterThanOrEqual(4)
    expect(progressEvents[0]).toMatchObject({
      phase: 'copying',
      completed: 0,
      total: 2,
      totalBytes: 384,
    })
    expect(progressEvents.at(-1)).toMatchObject({
      phase: 'finalizing',
      completed: 2,
      total: 2,
      copiedBytes: 384,
      totalBytes: 384,
    })

    const voiceover = await service.generateVoiceover({
      sessionId: created.sessionId,
      text: '欢迎来到今天的视频',
      voice: 'Cherry',
      insertAtTime: 1.5,
      addSubtitle: true,
    })
    expect(voiceover.asset.kind).toBe('audio')
    expect(voiceover.asset.origin).toEqual({
      kind: 'generated',
      provider: voiceover.provider,
      operation: 'synthesizeSpeech',
      model: voiceover.model,
      sha256: createHash('sha256')
        .update(readFileSync(join(voiceover.projectPath, voiceover.asset.path)))
        .digest('hex'),
    })
    expect(
      voiceover.project.assets
        .filter((asset) => asset.id !== voiceover.asset.id)
        .map((asset) => asset.origin),
    ).toEqual([{ kind: 'imported' }, { kind: 'imported' }])
    expect(voiceover.asset.duration).toBe(3.2)
    expect(voiceover.clipId).toBeTruthy()
    expect(voiceover.subtitleId).toBeTruthy()
    expect(
      voiceover.project.tracks.some((track) => track.kind === 'audio'),
    ).toBe(true)
    expect(voiceover.project.subtitles).toHaveLength(1)
    expect(voiceover.canUndo).toBe(true)

    // Overlapping subtitle span must never throw or unlink the synthesized WAV
    const overlappingVoiceover = await service.generateVoiceover({
      sessionId: created.sessionId,
      text: '重叠时间测试',
      voice: 'Cherry',
      insertAtTime: 1.5,
      addSubtitle: true,
    })
    expect(overlappingVoiceover.asset.kind).toBe('audio')
    expect(overlappingVoiceover.clipId).toBeTruthy()
    expect(overlappingVoiceover.project.clips).toHaveLength(2)

    const undone = await service.undo({
      sessionId: created.sessionId,
      expectedRevision: overlappingVoiceover.project.revision,
    })
    expect(undone.project.clips).toHaveLength(1)
    const undoneAll = await service.undo({
      sessionId: created.sessionId,
      expectedRevision: undone.project.revision,
    })
    expect(undoneAll.project.clips).toHaveLength(0)
    expect(undoneAll.project.subtitles).toHaveLength(0)
    const before = (await service.inspect(created.sessionId)).project
    duringSynthesis.mockImplementationOnce(async () => {
      await service.mutate({
        sessionId: created.sessionId,
        expectedRevision: before.revision,
        command: { type: 'updateCanvas', background: '#112233' },
      })
    })
    const assetDir = join(created.projectPath, 'assets')
    const assetsBefore = readdirSync(assetDir).sort()
    await expect(
      service.generateVoiceover({
        sessionId: created.sessionId,
        expectedRevision: before.revision,
        text: '并发语音',
        insertAtTime: 1,
      }),
    ).rejects.toMatchObject({ code: 'revision_conflict' })
    const after = (await service.inspect(created.sessionId)).project
    expect(after.revision).toBe(before.revision + 1)
    expect(after.lastMutation).toMatchObject({
      revision: after.revision,
      source: 'user-ui',
      summary: 'updateCanvas',
      at: after.updatedAt,
    })
    expect(readdirSync(assetDir).sort()).toEqual(assetsBefore)
  })
})

it('allows exactly one durable revision across independent store instances, then preserves it on retry', async () => {
  const { root, service, sessions, sessionId, opened } = await initialized()
  const other = new VideoProjectService({
    getSession: (id) => sessions.get(id) ?? null,
    createBuildSession: () => {
      throw new Error('unexpected session')
    },
  })
  const requests = [
    {
      writer: service,
      command: { type: 'updateCanvas', background: '#112233' } as const,
    },
    {
      writer: other,
      command: { type: 'addSubtitle', start: 1, end: 2, text: '并发' } as const,
    },
  ]
  const first = await Promise.allSettled(
    requests.map(({ writer, command }) =>
      writer.mutate({
        sessionId,
        expectedRevision: opened.project.revision,
        command,
      }),
    ),
  )
  expect(first.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  const failed = first.findIndex((x) => x.status === 'rejected')
  expect(first[failed]).toMatchObject({
    status: 'rejected',
    reason: { code: 'revision_conflict' },
  })
  const pending = requests[failed]!
  await pending.writer.mutate({
    sessionId,
    expectedRevision: opened.project.revision + 1,
    command: pending.command,
  })
  const disk = JSON.parse(readFileSync(join(root, 'timeline.json'), 'utf8'))
  expect(disk).toMatchObject({
    revision: 2,
    canvas: { background: '#112233' },
    subtitles: [{ text: '并发' }],
    lastMutation: {
      source: 'user-ui',
      revision: 2,
      summary: pending.command.type,
      at: disk.updatedAt,
    },
  })
})

it.each([
  { schemaVersion: 3, future: 'untouched' },
  { production: { schemaVersion: 2, newObjects: [1, 2] } },
])('only previews future data and refuses stale writes (%j)', async (patch) => {
  const { root, opened, service } = await initialized()
  const file = join(root, 'timeline.json')
  const original = readFileSync(file)
  const updated = JSON.stringify({
    ...JSON.parse(original.toString()),
    ...patch,
  })
  writeFileSync(file, updated)
  const view = await service.open({ projectPath: root })
  expect(view.readOnlyReason).toContain('更新版本')
  expect(view.project.projectId).toBe(opened.project.projectId)
  expect(view.canUndo).toBe(false)
  await expect(
    service.mutate({
      sessionId: opened.sessionId,
      expectedRevision: opened.project.revision,
      command: { type: 'updateCanvas', width: 720, height: 720 },
    }),
  ).rejects.toThrow()
  expect(readFileSync(file, 'utf8')).toBe(updated)
  writeFileSync(file, original)
  expect(
    (await service.open({ projectPath: root })).readOnlyReason,
  ).toBeUndefined()
})
