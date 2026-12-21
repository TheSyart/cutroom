import { afterEach, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { userText } from '../types/messages'
import type { SessionEvent } from '../session-log/types'
import { withDirectionScope } from './review/agent'
import {
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AttachmentStore } from '../attachments/store'
import type { SessionHandle as Agent } from '../harness/session-handle'
import type { ApprovalService } from '../harness/approval/service'
import type { ToolRunContext } from '../harness/tools/definition'
import { createVideoProjectTools } from './tools'
import type { FilmStructureFacts } from './structure-facts'
import type { VideoProjectToolDeps } from './project-tool-types'
import { VideoProjectService, type VideoProjectSession } from './index'

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

async function seeded(
  writeSource: (source: string) => void = (source) =>
    writeFileSync(source, 'video-bytes'),
) {
  const root = mkdtempSync(join(tmpdir(), 'video-tools-'))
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
  const opened = await service.open({ projectPath: root, initialize: true })
  const source = join(root, 'interview.mp4')
  writeSource(source)
  const imported = await service.importAssets({
    sessionId: opened.sessionId,
    sourcePaths: [source],
  })
  const asset = imported.project.assets[0]!
  const withMetadata = await service.updateAssetMetadata({
    sessionId: opened.sessionId,
    expectedRevision: imported.project.revision,
    assetId: asset.id,
    duration: 10,
    width: 1920,
    height: 1080,
  })
  const added = await service.mutate({
    sessionId: opened.sessionId,
    expectedRevision: withMetadata.project.revision,
    command: { type: 'addClip', assetId: asset.id },
  })
  return {
    root,
    service,
    sessionId: opened.sessionId,
    assetId: asset.id,
    clipId: added.project.clips[0]!.id,
    result: added,
  }
}

function context(sessionId: string): ToolRunContext {
  const agent = { session: { id: sessionId } } as unknown as Agent
  return {
    callId: 'call-video',
    name: 'video',
    arguments: {},
    agent,
    signal: new AbortController().signal,
    deferContext: vi.fn(),
    concludeTurn: vi.fn(),
  }
}

function toolsFor(
  service: VideoProjectService,
  outcome: Awaited<ReturnType<ApprovalService['request']>> = 'allowed-once',
  focusDraft?: VideoProjectToolDeps['focusDraft'],
  narrativeQuestions?: VideoProjectToolDeps['narrativeQuestions'],
) {
  const approval = {
    request: vi.fn(
      async (_request: { toolName?: string; reason?: string; risk?: string }) =>
        outcome,
    ),
  }
  const emit = vi.fn()
  const attachmentRoot = mkdtempSync(join(tmpdir(), 'video-tools-state-'))
  roots.push(attachmentRoot)
  const tools = createVideoProjectTools({
    service,
    focusDraft,
    narrativeQuestions,
    approval: approval as unknown as ApprovalService,
    attachments: new AttachmentStore(attachmentRoot),
    visionRecipient: () => ({ label: '测试模型', scope: 'test-scope' }),
    emit,
  })
  const byName = new Map(tools.map((tool) => [tool.name, tool]))
  return { tools, byName, approval, emit }
}

async function run(
  tool: NonNullable<
    ReturnType<typeof toolsFor>['byName'] extends Map<string, infer T>
      ? T
      : never
  >,
  args: unknown,
  sessionId: string,
): Promise<Record<string, unknown>> {
  const parsed = tool.parse(args)
  const result = await tool.execute(parsed, context(sessionId))
  return JSON.parse(String(result)) as Record<string, unknown>
}

describe('video project agent tools', () => {
  it('guards actual subtitle writes, binds each approval to one user message and avoids a second dialog', async () => {
    const { service, sessionId } = await seeded()
    const ask = vi.fn()
    const { byName } = toolsFor(service, 'allowed-once', undefined, { ask })
    const events: SessionEvent[] = []
    const invoke = async (name: string, args: unknown) => {
      const tool = withDirectionScope(byName.get(name)!)
      const call = context(sessionId)
      Object.assign(call.agent!.session, { events })
      return JSON.parse(String(await tool.execute(tool.parse(args), call)))
    }
    const reply = () =>
      events.push({
        type: 'user/message',
        time: Date.now(),
        seq: events.length,
        data: userText('同意'),
      })
    await invoke('video_edit_apply', {
      command: { type: 'addSubtitle', start: 1, end: 2, text: '14:23' },
    })
    const before = (await service.inspect(sessionId)).project
    const task = await invoke('video_handoff_note', {
      taskAction: {
        kind: 'create',
        requestId: randomUUID(),
        policy: { direction: '时间不可改', input: 'lockedScript' },
      },
    })
    const decide = (questionId: string) =>
      invoke('video_handoff_note', {
        decision: {
          taskId: task.taskId,
          epoch: task.epoch,
          questionId,
          choice: 'approve',
          reply: '同意',
        },
      })
    await expect(decide(task.pending.questionId)).rejects.toMatchObject({
      code: 'user_reply_required',
    })
    reply()
    await decide(task.pending.questionId)
    const command = {
      type: 'updateSubtitle',
      subtitleId: before.subtitles[0]!.id,
      text: '14:24',
    }
    const preview = async () =>
      (await invoke('video_edit_preview', { command })).narrativeReview
        .proposalId
    const apply = async () =>
      invoke('video_edit_apply', {
        command,
        narrativeReviewId: await preview(),
        expectedRevision: before.revision,
      })
    const question = await apply()
    expect(question.status).toBe('pending_confirmation')
    expect((await service.inspect(sessionId)).project.subtitles[0]!.text).toBe(
      '14:23',
    )
    await expect(decide(question.questionId)).rejects.toMatchObject({
      code: 'user_reply_required',
    })
    reply()
    await decide(question.questionId)
    await expect(
      invoke('video_edit_apply', {
        command: { ...command, text: '14:25' },
        narrativeReviewId: question.proposalId,
      }),
    ).rejects.toMatchObject({ code: 'narrative_preview_required' })
    await apply()
    expect((await service.inspect(sessionId)).project.subtitles[0]!.text).toBe(
      '14:24',
    )
    expect(ask).not.toHaveBeenCalled()
  })
  it('lists the editing tools', async () => {
    const { service } = await seeded()
    const { tools } = toolsFor(service)
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'video_edit_apply',
      'video_edit_history',
      'video_edit_preview',
      'video_export_settings',
      'video_handoff_note',
      'video_handoff_read',
      'video_import_assets',
      'video_inspect_frames',
      'video_project_focus',
      'video_project_read',
      'video_reconnect_assets',
      'video_speech_audit',
      'video_structure_apply',
      'video_synthesize_speech',
      'video_transcribe',
      'video_tree_read',
    ])
    expect(tools.every((tool) => tool.category === 'editing')).toBe(true)
  })

  it('reconnects a moved original with the same asset and timeline clip after file access is approved', async () => {
    const { root, service, sessionId, assetId, clipId } = await seeded()
    const outside = mkdtempSync(join(tmpdir(), 'video-agent-reconnect-'))
    roots.push(outside)
    const moved = join(outside, 'interview-renamed.mp4')
    renameSync(join(root, 'interview.mp4'), moved)
    expect((await service.inspect(sessionId)).missingAssetIds).toContain(
      assetId,
    )

    const rejected = toolsFor(service, 'rejected')
    await expect(
      run(
        rejected.byName.get('video_import_assets')!,
        { sourcePaths: [moved] },
        sessionId,
      ),
    ).rejects.toMatchObject({ code: 'approval_rejected' })
    expect((await service.inspect(sessionId)).missingAssetIds).toContain(
      assetId,
    )
    expect(rejected.emit).not.toHaveBeenCalled()

    const { byName, approval, emit } = toolsFor(service)
    const imported = await run(
      byName.get('video_import_assets')!,
      { sourcePaths: [moved] },
      sessionId,
    )
    expect(approval.request).toHaveBeenCalledWith(
      expect.objectContaining({
        toolName: 'video_import_assets',
        risk: 'escalation',
        reason: expect.stringContaining('interview-renamed.mp4'),
      }),
    )
    expect(imported).toMatchObject({
      assets: [{ id: assetId, status: 'reconnected', missing: false }],
    })
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'video_project_changed' }),
    )
    expect(
      await run(
        byName.get('video_project_read')!,
        { clipIds: [clipId] },
        sessionId,
      ),
    ).toMatchObject({
      assets: [{ id: assetId, storage: 'linked', usedByClips: 1 }],
    })
    const current = await service.inspect(sessionId)
    expect(current.project.assets).toHaveLength(1)
    expect(current.project.clips).toEqual([
      expect.objectContaining({ id: clipId, assetId }),
    ])
    expect(current.missingAssetIds ?? []).not.toContain(assetId)
  })

  it('supports batch commands in preview/apply, assembleRoughCut, and video_export_settings readback', async () => {
    const { service, sessionId, assetId } = await seeded()
    const { byName } = toolsFor(service)
    const call = (name: string, args: unknown) =>
      run(byName.get(name)!, args, sessionId)
    const rough = await call('video_edit_apply', {
      commands: [
        {
          type: 'assembleRoughCut',
          beats: [
            { assetId, sourceIn: 0, sourceOut: 2.5, label: '起' },
            { assetId, sourceIn: 5, sourceOut: 8, label: '承' },
          ],
        },
        {
          type: 'addSubtitle',
          start: 0.1,
          end: 2.3,
          text: '开场白',
        },
      ],
    })
    expect(rough).toMatchObject({ applied: true })
    const afterRough = await service.inspect(sessionId)
    expect(afterRough.project.clips).toHaveLength(2)
    expect(afterRough.project.subtitles).toHaveLength(1)

    expect(await call('video_export_settings', {})).toMatchObject({
      defaultExport: { brandOutro: true },
    })
    const updatedExport = await call('video_export_settings', {
      brandOutro: false,
      action: 'update',
      fps: 60,
      format: 'mov',
      codec: 'hevc',
      resolutionPreset: '4k',
      exportAudio: true,
      audioFormat: 'wav',
    })
    expect(updatedExport).toMatchObject({
      updated: true,
      fps: 60,
      defaultExport: {
        format: 'mov',
        codec: 'hevc',
        resolutionPreset: '4k',
        exportAudio: true,
        audioFormat: 'wav',
      },
    })
    const readExport = await call('video_export_settings', {})
    expect(readExport).toMatchObject({
      fps: 60,
      defaultExport: { format: 'mov', codec: 'hevc', brandOutro: false },
    })
    expect(await call('video_edit_history', { action: 'undo' })).toMatchObject({
      applied: true,
    })
    expect(await call('video_export_settings', {})).toMatchObject({
      fps: 30,
      defaultExport: { format: 'mp4', brandOutro: true },
    })
    expect((await service.inspect(sessionId)).project).toEqual(
      afterRough.project,
    )
  })

  it('previews an occupied drop, reads the actual committed overlay, and undoes both writes together', async () => {
    const { service, sessionId, assetId } = await seeded()
    const { byName } = toolsFor(service)
    const call = (name: string, args: unknown) =>
      run(byName.get(name)!, args, sessionId)
    const command = {
      type: 'addClip',
      placement: 'available',
      timelineStart: 2.5,
      assetId,
      sourceOut: 1,
    }
    expect(await call('video_edit_preview', { command })).toMatchObject({
      valid: true,
      placement: { timelineStart: 2.5, timelineEnd: 3.5, trackName: '叠加 1' },
    })
    expect((await service.inspect(sessionId)).project.tracks).toHaveLength(1)
    const result = await call('video_edit_apply', { command })
    expect(result).toMatchObject({
      applied: true,
      placement: { clipId: result.selectedClipId, timelineStart: 2.5 },
    })
    expect(
      await call('video_project_read', { clipIds: [result.selectedClipId] }),
    ).toMatchObject({
      clips: [{ timelineRange: { start: 2.5, end: 3.5 }, trackName: '叠加 1' }],
    })
    await call('video_edit_history', { action: 'undo' })
    const undone = await service.inspect(sessionId)
    expect(undone.project.tracks).toHaveLength(1)
    expect(undone.project.clips).toHaveLength(1)
    await call('video_edit_history', { action: 'redo' })
    expect((await service.inspect(sessionId)).project.clips.at(-1)?.id).toBe(
      result.selectedClipId,
    )
  })

  it('reads a compact project view with computed timeline positions', async () => {
    const { service, sessionId, clipId, assetId } = await seeded()
    const { byName } = toolsFor(service)
    const view = await run(byName.get('video_project_read')!, {}, sessionId)
    expect(view).toMatchObject({
      project: { revision: 3, totalDuration: 10 },
      assets: [{ id: assetId, displayName: 'interview.mp4', usedByClips: 1 }],
      clips: [
        {
          id: clipId,
          index: 0,
          assetId,
          timelineStart: 0,
          timelineEnd: 10,
        },
      ],
      truncated: false,
    })
  })

  it('filters the current timeline before paging and reports source and timeline spans', async () => {
    const { root, service, sessionId, assetId } = await seeded()
    const image = join(root, 'overlay.png')
    writeFileSync(image, 'image-bytes')
    const { project } = await service.importAssets({
      sessionId,
      sourcePaths: [image],
    })
    const clip = project.clips[0]!
    const first = {
      ...clip,
      id: 'first',
      timelineStart: 4,
      sourceIn: 2,
      sourceOut: 6,
      speed: 2,
      fadeIn: 0.25,
    }
    const second = { ...clip, id: 'second', timelineStart: 8, sourceOut: 1 }
    await service.commitEditDraft({
      sessionId,
      expectedRevision: project.revision,
      draft: {
        ...project,
        tracks: [
          { id: 'upper', name: 'Upper', index: 1, kind: 'video' },
          ...project.tracks,
        ],
        clips: [
          second,
          {
            ...clip,
            id: 'overlay',
            trackId: 'upper',
            timelineStart: 5,
            sourceOut: 1,
          },
          {
            ...clip,
            id: 'other-source',
            assetId: project.assets[1]!.id,
            timelineStart: 6,
            sourceOut: 1,
          },
          { ...clip, id: 'other-id', timelineStart: 7, sourceOut: 1 },
          { ...clip, id: 'before', timelineStart: 2, sourceOut: 2 },
          first,
          { ...clip, id: 'after', timelineStart: 9, sourceOut: 1 },
        ],
        subtitles: [
          { id: 'old-cue', start: 1, end: 4, text: '早' },
          { id: 'cue', start: 5, end: 6, text: '中' },
        ],
        annotations: [
          {
            id: 'box',
            kind: 'box',
            start: 8,
            end: 9,
            x: 0,
            y: 0,
            width: 0.5,
            height: 0.5,
            color: '#ffcb46',
          },
          {
            id: 'old-box',
            kind: 'box',
            start: 1,
            end: 4,
            x: 0,
            y: 0,
            width: 0.5,
            height: 0.5,
            color: '#ffcb46',
          },
        ],
      },
    })
    const { byName } = toolsFor(service)
    const read = byName.get('video_project_read')!
    const filters = {
      timelineStart: 4,
      timelineEnd: 9,
      trackIds: ['main'],
      sourceAssetIds: [assetId],
      clipIds: [
        'after',
        'overlay',
        'second',
        'other-source',
        'first',
        'before',
      ],
      clipLimit: 1,
    }
    const page = await run(read, filters, sessionId)
    expect(page).toMatchObject({
      project: {
        revision: 5,
        totalDuration: 10,
        tracks: [
          { id: 'main', kind: 'video', clipCount: 6 },
          { id: 'upper', kind: 'video', clipCount: 1 },
        ],
      },
      totalClips: 7,
      matchedClips: 2,
      clipOffset: 0,
      clipLimit: 1,
      nextClipOffset: 1,
      truncated: true,
      clips: [
        {
          id: 'first',
          index: 1,
          speed: 2,
          duration: 2,
          timelineRange: { start: 4, end: 6 },
          sourceRange: { start: 2, end: 6 },
          timelineStart: 4,
          timelineEnd: 6,
          sourceIn: 2,
          sourceOut: 6,
          fadeIn: 0.25,
        },
      ],
      subtitles: [{ id: 'cue' }],
      annotations: [{ id: 'box' }],
    })
    const last = await run(
      read,
      { ...filters, clipOffset: page.nextClipOffset },
      sessionId,
    )
    expect(last).toMatchObject({
      clips: [{ id: 'second', index: 4 }],
      truncated: false,
      nextClipOffset: null,
    })
  })

  it('rejects an empty or reversed timeline range', async () => {
    const { service, sessionId } = await seeded()
    const { byName } = toolsFor(service)
    const read = byName.get('video_project_read')!
    await expect(
      run(read, { timelineStart: 5, timelineEnd: 5 }, sessionId),
    ).rejects.toMatchObject({
      code: 'invalid_timeline_range',
    })
  })

  it('previews a valid command without writing or asking for approval', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const { byName, approval, emit } = toolsFor(service)
    const preview = await run(
      byName.get('video_edit_preview')!,
      { command: { type: 'trimClip', clipId, sourceOut: 4 } },
      sessionId,
    )
    expect(preview).toMatchObject({ valid: true })
    expect(String(preview.summary)).toContain('修剪')
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project.revision).toBe(
      result.project.revision,
    )
  })

  it('previews an invalid command as a recoverable result', async () => {
    const { service, sessionId, clipId } = await seeded()
    const { byName, approval } = toolsFor(service)
    const preview = await run(
      byName.get('video_edit_preview')!,
      { command: { type: 'trimClip', clipId, sourceOut: 99 } },
      sessionId,
    )
    expect(preview).toMatchObject({ valid: false })
    expect(String(preview.error)).toContain('剪切范围')
    expect(approval.request).not.toHaveBeenCalled()
  })

  it('describes a normal deletion as a gap in preview and application', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    await service.mutate({
      sessionId,
      expectedRevision: result.project.revision,
      command: { type: 'splitClip', clipId, timelineOffset: 4 },
    })
    const { byName } = toolsFor(service)
    const args = { command: { type: 'deleteClip', clipId } }
    for (const name of ['video_edit_preview', 'video_edit_apply']) {
      const response = await run(byName.get(name)!, args, sessionId)
      expect(response.summary).toContain('留空')
    }
    expect(
      (await service.inspect(sessionId)).project.clips[0]?.timelineStart,
    ).toBe(4)
  })

  it('reports both timeline ripples of a reused source and undoes and redoes the whole edit once', async () => {
    const { service, sessionId, assetId, result } = await seeded()
    const track = await service.mutate({
      sessionId,
      expectedRevision: result.project.revision,
      command: { type: 'addTrack' },
    })
    const copy = await service.mutate({
      sessionId,
      expectedRevision: track.project.revision,
      command: {
        type: 'addClip',
        assetId,
        trackId: track.project.tracks[1]!.id,
      },
    })
    const before = await service.mutate({
      sessionId,
      expectedRevision: copy.project.revision,
      command: {
        type: 'trimClip',
        clipId: copy.project.clips[1]!.id,
        sourceIn: 6,
        edge: 'right',
      },
    })
    const { byName } = toolsFor(service)
    const edited = await run(
      byName.get('video_edit_apply')!,
      {
        command: {
          type: 'cutSourceRanges',
          assetId,
          ranges: [{ start: 8, end: 9 }],
          guardSeconds: 0,
        },
      },
      sessionId,
    )
    expect(edited).toMatchObject({
      removedTimelineRanges: [
        { start: 2, end: 3 },
        { start: 8, end: 9 },
      ],
      totalDuration: 8,
    })
    const after = await service.inspect(sessionId)
    const undo = await service.undo({
      sessionId,
      expectedRevision: after.project.revision,
    })
    expect(undo.project.clips).toEqual(before.project.clips)
    const redo = await service.redo({
      sessionId,
      expectedRevision: undo.project.revision,
    })
    expect(redo.project.clips).toEqual(after.project.clips)
  })

  it('reports the subtitle impact in a ripple preview and direct edit', async () => {
    const { service, sessionId, result } = await seeded()
    const captioned = await service.mutate({
      sessionId,
      expectedRevision: result.project.revision,
      command: { type: 'addSubtitle', start: 1, end: 2, text: '待重做' },
    })
    const { byName, approval } = toolsFor(service)
    const args = { command: { type: 'rippleDeleteRange', start: 1.5, end: 3 } }
    const impact = {
      removedSubtitleIds: [captioned.project.subtitles[0]!.id],
      retimeSubtitles: [{ start: 1, end: 1.5 }],
    }

    const preview = await run(
      byName.get('video_edit_preview')!,
      args,
      sessionId,
    )
    expect(preview).toMatchObject({ valid: true, ...impact })
    expect(String(preview.summary)).toContain('1 条')
    expect(approval.request).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project).toEqual(
      captioned.project,
    )

    const applied = await run(byName.get('video_edit_apply')!, args, sessionId)
    expect(applied).toMatchObject({
      applied: true,
      ...impact,
      totalDuration: 8.5,
    })
    expect(String(applied.summary)).toContain('1 条')
    expect(approval.request).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project.subtitles).toEqual([])
  })

  it('applies one command directly with the server revision and emits an event', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const { byName, approval, emit } = toolsFor(service, 'rejected')
    const applied = await run(
      byName.get('video_edit_apply')!,
      { command: { type: 'trimClip', clipId, sourceOut: 4 } },
      sessionId,
    )
    expect(applied).toMatchObject({
      applied: true,
      revision: result.project.revision + 1,
      totalDuration: 4,
    })
    expect(applied).not.toHaveProperty('approved')
    expect(String(applied.summary)).toContain('interview.mp4')
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'video_project_changed',
        session_id: sessionId,
        revision: result.project.revision + 1,
      }),
    )
    expect((await service.inspect(sessionId)).project.clips[0]!.sourceOut).toBe(
      4,
    )
  })

  it('writes nothing when the editing command is invalid', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const { byName, approval, emit } = toolsFor(service)
    const apply = byName.get('video_edit_apply')!
    await expect(
      apply.execute(
        apply.parse({ command: { type: 'trimClip', clipId, sourceOut: 99 } }),
        context(sessionId),
      ),
    ).rejects.toMatchObject({ code: 'invalid_edit' })
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project).toEqual(result.project)
  })

  it('returns a revision conflict instead of overwriting a newer project', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const mutate = service.mutate.bind(service)
    vi.spyOn(service, 'mutate').mockImplementationOnce(async (input) => {
      await mutate({
        sessionId,
        expectedRevision: result.project.revision,
        command: { type: 'updateCanvas', background: '#112233' },
      })
      return mutate(input)
    })
    const { byName, emit } = toolsFor(service)
    const apply = byName.get('video_edit_apply')!
    const parsed = apply.parse({
      command: { type: 'trimClip', clipId, sourceOut: 4 },
    })
    await expect(
      apply.execute(parsed, context(sessionId)),
    ).rejects.toMatchObject({
      code: 'revision_conflict',
      message: expect.stringContaining('已在别处修改'),
    })
    expect(emit).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project).toMatchObject({
      revision: result.project.revision + 1,
      canvas: { background: '#112233' },
      clips: [{ sourceOut: 10 }],
    })
  })

  it('skips approval and revision for a no-op command', async () => {
    const { service, sessionId, result } = await seeded()
    const { byName, approval, emit } = toolsFor(service)
    const applied = await run(
      byName.get('video_edit_apply')!,
      { command: { type: 'updateCanvas', fit: 'contain' } },
      sessionId,
    )
    expect(applied).toMatchObject({ applied: false, noChange: true })
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    expect((await service.inspect(sessionId)).project.revision).toBe(
      result.project.revision,
    )
  })

  it('undoes and redoes the latest edit directly and emits both revisions', async () => {
    const { service, sessionId, result } = await seeded()
    const { byName, approval, emit } = toolsFor(service, 'rejected')
    const history = byName.get('video_edit_history')!
    const undo = await run(history, { action: 'undo' }, sessionId)
    expect(undo).toMatchObject({
      applied: true,
      action: 'undo',
      revision: result.project.revision + 1,
    })
    expect((await service.inspect(sessionId)).project.clips).toHaveLength(0)

    const redo = await run(history, { action: 'redo' }, sessionId)
    expect(redo).toMatchObject({
      applied: true,
      action: 'redo',
      revision: result.project.revision + 2,
    })
    expect((await service.inspect(sessionId)).project.clips).toEqual(
      result.project.clips,
    )
    expect(undo).not.toHaveProperty('approved')
    expect(redo).not.toHaveProperty('approved')
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        event: 'video_project_changed',
        revision: result.project.revision + 1,
      }),
    )
    expect(emit).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        event: 'video_project_changed',
        revision: result.project.revision + 2,
      }),
    )
  })

  it('returns an unchanged revision when history is empty', async () => {
    const root = mkdtempSync(join(tmpdir(), 'video-tools-empty-'))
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
    const opened = await service.open({ projectPath: root, initialize: true })
    const { byName, approval, emit } = toolsFor(service)
    const undo = await run(
      byName.get('video_edit_history')!,
      { action: 'undo' },
      opened.sessionId,
    )
    expect(undo).toMatchObject({ applied: false, noHistory: true, revision: 0 })
    expect(approval.request).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
  })

  it('reports missing analysis configuration instead of inventing a transcript', async () => {
    const { service, sessionId, assetId } = await seeded()
    const { byName } = toolsFor(service)
    const transcribe = byName.get('video_transcribe')!
    await expect(
      transcribe.execute(transcribe.parse({ assetId }), context(sessionId)),
    ).rejects.toMatchObject({ code: 'analysis_unavailable' })
  })

  it('returns transcript pages and image blocks when analysis and vision are available', async () => {
    const { service, sessionId, assetId } = await seeded()
    const inspected = await service.inspect(sessionId)
    const asset = inspected.project.assets.find((item) => item.id === assetId)!
    const jpeg = Buffer.from(
      '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgKCgsKCw0NDQ0NDRAPEBAQEBAQEBAQEBASEhIVFRUSEhIQEBISFBQVFRcXFxUVFRUXFxkZGR4eHBwjIyQrKzP/xABMAAEBAAAAAAAAAAAAAAAAAAAABwEBAQAAAAAAAAAAAAAAAAAABQcQAQAAAAAAAAAAAAAAAAAAAAARAQAAAAAAAAAAAAAAAAAAAAD/wAARCAACAAIDASIAAhEAAxEA/9oADAMBAAIRAxEAPwCOAL+Lf//Z',
      'base64',
    )
    const fake = {
      inspect: service.inspect.bind(service),
      motionSettings: service.motionSettings.bind(service),
      mutate: service.mutate.bind(service),
      undo: service.undo.bind(service),
      redo: service.redo.bind(service),
      analysisStatus: async () => ({
        ffmpegPath: '/fake/ffmpeg',
        whisperPath: '/fake/whisper',
        modelPath: '/fake/model.bin',
        ready: true,
        language: 'zh' as const,
        autoTranscribe: false,
        transcriptionProvider: 'whisper' as const,
        funAsrConfigured: false,
        ttsProvider: 'aliyun-qwen-tts' as const,
        ttsVoice: 'Cherry',
        ttsModel: 'qwen3-tts-flash',
        ttsReady: false,
        localModelTier: '0.6b' as const,
        localHfMirror: 'official' as const,
        localRuntime: {
          backend: 'mlx' as const,
          tier: '0.6b' as const,
          venvPath: '/fake/venv',
          pythonPath: null,
          runtimeInstalled: false,
          asrModelDownloaded: false,
          alignerModelDownloaded: false,
          ttsModelDownloaded: false,
          asrReady: false,
          ttsReady: false,
          cacheBytes: 0,
          installing: false,
          models: {
            backend: 'mlx' as const,
            tier: '0.6b' as const,
            asrRepo: 'mlx-community/Qwen3-ASR-0.6B-8bit',
            alignerRepo: 'mlx-community/Qwen3-ForcedAligner-0.6B-8bit',
            ttsRepo: 'mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit',
          },
        },
        voices: [],
      }),
      transcribe: async () => ({
        asset,
        transcript: {
          assetId,
          language: 'zh',
          cached: true,
          model: '/fake/model.bin',
          peaks: [],
          segments: [
            { start: 0, end: 1, text: '第一句' },
            { start: 1, end: 2, text: '第二句' },
          ],
        },
      }),
      transcripts: async () => new Map(),
      inspectFrames: async () => ({
        asset,
        frames: [{ time: 0.5, bytes: jpeg }],
      }),
      generateVoiceover: vi.fn(),
      previewQuality: service.previewQuality.bind(service),
    }
    const attachmentRoot = mkdtempSync(join(tmpdir(), 'video-tools-state-'))
    roots.push(attachmentRoot)
    const tools = createVideoProjectTools({
      service: fake,
      approval: {
        request: vi.fn(async () => 'allowed-once'),
      } as unknown as ApprovalService,
      attachments: new AttachmentStore(attachmentRoot),
      visionRecipient: () => ({ label: '测试模型', scope: 'test-scope' }),
      emit: vi.fn(),
    })
    const transcribe = tools.find((tool) => tool.name === 'video_transcribe')!
    const transcript = JSON.parse(
      String(
        await transcribe.execute(
          transcribe.parse({ assetId, offset: 1, limit: 1 }),
          context(sessionId),
        ),
      ),
    ) as { segments: Array<{ text: string }>; truncated: boolean }
    expect(transcript.segments.map((segment) => segment.text)).toEqual([
      '第二句',
    ])
    expect(transcript.truncated).toBe(false)

    const frames = tools.find((tool) => tool.name === 'video_inspect_frames')!
    const result = (await frames.execute(
      frames.parse({ assetId, count: 1 }),
      context(sessionId),
    )) as {
      content: Array<{ type: string; attachment?: { mediaType: string } }>
      meta: { videoFrames: { times: number[] } }
    }
    expect(result.content.some((block) => block.type === 'image')).toBe(true)
    expect(result.content[0]?.attachment?.mediaType).toBe('image/jpeg')
    expect(result.meta.videoFrames.times).toEqual([0.5])
  })

  it('refuses frames when the active model has no vision', async () => {
    const { service, sessionId, assetId } = await seeded()
    const approval = { request: vi.fn() }
    const attachmentRoot = mkdtempSync(join(tmpdir(), 'video-tools-state-'))
    roots.push(attachmentRoot)
    const tools = createVideoProjectTools({
      service,
      approval: approval as unknown as ApprovalService,
      attachments: new AttachmentStore(attachmentRoot),
      visionRecipient: () => null,
      emit: vi.fn(),
    })
    const frames = tools.find((tool) => tool.name === 'video_inspect_frames')!
    await expect(
      frames.execute(frames.parse({ assetId }), context(sessionId)),
    ).rejects.toMatchObject({ code: 'vision_unavailable' })
  })

  it('rejects a missing media generation target before approving or creating an asset', async () => {
    const { service, sessionId } = await seeded()
    const { byName, approval } = toolsFor(service)
    const speech = byName.get('video_synthesize_speech')!
    await expect(
      run(
        speech,
        {
          text: '宇宙',
          engine: 'macos-say',
          location: { sceneId: 'deleted-scene' },
        },
        sessionId,
      ),
    ).rejects.toMatchObject({
      code: 'generation_target_missing',
    })
    expect(approval.request).not.toHaveBeenCalled()
  })

  it.skipIf(process.platform !== 'darwin')(
    'registers real offline system speech as a library-only generation',
    async () => {
      const { service, sessionId, result } = await seeded()
      const speech = toolsFor(service).byName.get('video_synthesize_speech')!
      const [receipt, second] = await Promise.all(
        ['宇宙在膨胀。', '看见遥远的微光。'].map((text) =>
          run(
            speech,
            { text, engine: 'macos-say', voice: 'Tingting' },
            sessionId,
          ),
        ),
      )
      expect(receipt!.assetId).not.toBe(second!.assetId)
      const saved = (await service.inspect(sessionId)).project
      const asset = saved.assets.find((item) => item.id === receipt!.assetId)
      expect(asset?.origin).toMatchObject({
        kind: 'generated',
        provider: 'macos-say',
        operation: 'synthesizeSpeech',
        sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
      })
      expect(asset?.duration).toBeGreaterThan(0)
      expect(saved.clips).toEqual(result.project.clips)
      expect(saved.assets.map((asset) => asset.id)).toEqual(
        expect.arrayContaining([receipt!.assetId, second!.assetId]),
      )
      expect(saved.revision).toBe(result.project.revision + 2)
      expect(receipt).toMatchObject({
        projectId: saved.projectId,
        clipId: null,
      })
    },
  )

  it('derives a new timed take locally and leaves the source and the timeline untouched', async () => {
    const { root, service, sessionId, result } = await seeded()
    const { byName, approval } = toolsFor(service, 'rejected')
    const speech = byName.get('video_synthesize_speech')!
    const read = byName.get('video_project_read')!
    const generate = vi.spyOn(service, 'generateVoiceover')
    const assetId = randomUUID()
    const text = '甲，乙。'
    // One second of mono PCM16 at 8 kHz. The gap is intentionally silent.
    const bytes = Buffer.alloc(44 + 16000)
    bytes.write('RIFF')
    bytes.writeUInt32LE(bytes.length - 8, 4)
    bytes.write('WAVEfmt ', 8)
    bytes.writeUInt32LE(16, 16)
    bytes.writeUInt16LE(1, 20)
    bytes.writeUInt16LE(1, 22)
    bytes.writeUInt32LE(8000, 24)
    bytes.writeUInt32LE(16000, 28)
    bytes.writeUInt16LE(2, 32)
    bytes.writeUInt16LE(16, 34)
    bytes.write('data', 36)
    bytes.writeUInt32LE(16000, 40)
    const path = join(root, 'voice.wav')
    writeFileSync(path, bytes)
    const source = await service.importAssets({
      sessionId,
      sourcePaths: [path],
      generatedSound: {
        id: assetId,
        projectId: result.project.projectId,
        projectPath: result.projectPath,
        duration: 1,
        displayName: '首录',
        origin: {
          kind: 'generated',
          operation: 'synthesizeSpeech',
          provider: 'test',
        },
        narrationTake: {
          text,
          effectiveVoice: 'local',
          timestampStatus: 'word_timestamps',
          wordTimestamps: [
            { text: '甲', startSec: 0.1, endSec: 0.3 },
            { text: '乙', startSec: 0.7, endSec: 0.9 },
          ],
        },
      },
    })
    const args = {
      text,
      shortenPauses: { assetId, removals: [{ startSec: 0.4, endSec: 0.5 }] },
    }
    await expect(
      run(speech, { ...args, insertAtTime: 0 }, sessionId),
    ).rejects.toMatchObject({ code: 'invalid_request' })
    await expect(
      run(speech, { ...args, text: '丙。' }, sessionId),
    ).rejects.toMatchObject({ code: 'invalid_generated_audio' })
    const receipt = await run(speech, args, sessionId)
    expect(receipt).toMatchObject({
      storageScope: 'project_only',
      clipId: null,
      effectiveVoice: 'local',
      listeningStatus: 'not_verified',
      duration: 0.9,
      edit: { sourceAssetId: assetId, removedFrames: 800 },
    })
    expect(receipt.assetId).not.toBe(assetId)
    const query = { narrationAssetId: receipt.assetId, wordOffset: 1 }
    expect(() => read.parse({ ...query, measureMasterAudio: true })).toThrow()
    expect(() => read.parse({ wordOffset: 1 })).toThrow()
    expect(await run(read, query, sessionId)).toMatchObject({
      text,
      wordTimestampsCount: 2,
      wordTimestamps: [{ text: '乙', startSec: 0.6, endSec: 0.8 }],
    })
    const after = (await service.inspect(sessionId)).project
    expect(after.revision).toBe(source.project.revision + 1)
    expect(after.clips).toEqual(source.project.clips)
    expect(after.assets).toEqual(expect.arrayContaining(source.project.assets))
    const original = after.assets.find((a) => a.id === assetId)!
    expect(readFileSync(join(result.projectPath, original.path))).toEqual(bytes)
    expect(generate).not.toHaveBeenCalled()
    expect(approval.request).not.toHaveBeenCalled()
  })

  it('requests the bound project and actual TTS provider before generating voiceover', async () => {
    const { service, sessionId, result } = await seeded()
    const status = { ttsProvider: 'aliyun-qwen-tts' } as Awaited<
      ReturnType<typeof service.analysisStatus>
    >
    vi.spyOn(service, 'analysisStatus').mockResolvedValue(status)
    const generate = vi
      .spyOn(service, 'generateVoiceover')
      .mockRejectedValue(new Error('test stops before network'))
    const { byName, approval } = toolsFor(service, 'rejected')
    const tts = byName.get('video_synthesize_speech')!
    const args = tts.parse({ text: '片头旁白' })
    await expect(tts.execute(args, context(sessionId))).rejects.toMatchObject({
      code: 'approval_rejected',
    })
    expect(approval.request).toHaveBeenCalledWith(
      expect.objectContaining({
        risk: 'disclosure',
        projectMedia: {
          projectPath: result.projectPath,
          projectId: result.project.projectId,
          recipient: status.ttsProvider,
        },
      }),
    )
    expect(generate).not.toHaveBeenCalled()
    const allowed = toolsFor(service).byName.get('video_synthesize_speech')!
    await expect(allowed.execute(args, context(sessionId))).rejects.toThrow(
      'test stops before network',
    )
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        expected: {
          projectPath: result.projectPath,
          projectId: result.project.projectId,
          provider: status.ttsProvider,
        },
      }),
    )
  })

  it('inspects one still image at zero with the existing project media permission', async () => {
    const { service, root, sessionId } = await seeded()
    const path = join(root, 'prop.png')
    writeFileSync(path, 'test image')
    const { project } = await service.importAssets({
      sessionId,
      sourcePaths: [path],
    })
    const asset = project.assets.at(-1)!
    const extraction = vi.spyOn(service, 'inspectFrames').mockResolvedValue({
      asset,
      frames: [{ time: 0, bytes: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) }],
    })
    const { byName, approval } = toolsFor(service)
    const tool = byName.get('video_inspect_frames')!
    await expect(
      tool.execute(
        tool.parse({ assetId: asset.id, times: [1] }),
        context(sessionId),
      ),
    ).rejects.toMatchObject({ code: 'frame_time_invalid' })
    expect(approval.request).not.toHaveBeenCalled()
    const actual = await tool.execute(
      tool.parse({ assetId: asset.id }),
      context(sessionId),
    )
    expect(approval.request).toHaveBeenCalledWith(
      expect.objectContaining({ risk: 'disclosure', toolName: tool.name }),
    )
    expect(extraction).toHaveBeenCalledWith(
      expect.objectContaining({ assetId: asset.id, times: [0] }),
    )
    expect(actual).toMatchObject({
      meta: { videoFrames: { assetId: asset.id, times: [0] } },
    })
  })

  it('does not extract or attach frames when the user denies model disclosure', async () => {
    const { service, sessionId, assetId } = await seeded()
    const extraction = vi.spyOn(service, 'inspectFrames')
    const { byName, approval } = toolsFor(service, 'rejected')
    const frames = byName.get('video_inspect_frames')!
    await expect(
      frames.execute(frames.parse({ assetId, times: [1] }), context(sessionId)),
    ).rejects.toMatchObject({ code: 'frame_disclosure_denied' })
    expect(approval.request).toHaveBeenCalledWith(
      expect.objectContaining({
        risk: 'disclosure',
        toolName: 'video_inspect_frames',
      }),
    )
    expect(extraction).not.toHaveBeenCalled()
  })

  it('focuses a clip without writing the project', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const { byName, emit } = toolsFor(service)
    const focused = await run(
      byName.get('video_project_focus')!,
      { clipId, time: 2.5 },
      sessionId,
    )
    expect(focused).toMatchObject({ focused: true, clipId, time: 2.5 })
    expect(emit).toHaveBeenCalledWith({
      event: 'video_project_focus',
      session_id: sessionId,
      clipId,
      time: 2.5,
    })
    expect((await service.inspect(sessionId)).project.revision).toBe(
      result.project.revision,
    )
  })

  it('focuses a stable asset use in the current draft and rejects stale use IDs', async () => {
    const { service, sessionId, clipId, result } = await seeded()
    const project = structuredClone(result.project)
    const clip = project.clips.find((c) => c.id === clipId)!
    clip.timelineStart = 2
    const { byName, emit } = toolsFor(service, 'allowed-once', async () => ({
      project,
      runId: 'asset-draft',
      generation: 0,
    }))
    const tree = await run(
      byName.get('video_tree_read')!,
      { includeBranchItems: true },
      sessionId,
    )
    const facts = tree.facts as FilmStructureFacts
    const use = facts.uses.find(
      (item) => item.kind === 'clip' && item.clipId === clipId,
    )
    if (!use) throw new Error('Expected the clip use in the draft tree')
    const focus = byName.get('video_project_focus')!
    const resolved = await run(focus, { useId: use.id }, sessionId)
    expect(resolved).toMatchObject({
      useId: use.id,
      clipId,
      time: 2,
      start: 2,
      end: use.end,
      generation: 0,
      runId: 'asset-draft',
    })
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'video_project_focus',
        useId: use.id,
        clipId,
        time: 2,
      }),
    )
    await expect(
      focus.execute(focus.parse({ useId: 'missing' }), context(sessionId)),
    ).rejects.toThrow(/已不存在/)
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('focuses a camera in the live program or the owning draft without writing either revision', async () => {
    const { service, sessionId, result } = await seeded()
    const added = await service.mutate({
      sessionId,
      expectedRevision: result.project.revision,
      command: {
        type: 'addAnnotation',
        annotation: {
          kind: 'zoom',
          start: 1,
          end: 2,
          x: 0.2,
          y: 0.2,
          width: 0.3,
          height: 0.3,
          color: '#ffaa00',
        },
      },
    })
    const id = added.project.annotations![0]!.id
    for (const draft of [false, true]) {
      const project = structuredClone(added.project)
      if (draft) project.annotations![0]!.start = 1.25
      const { byName, emit } = toolsFor(service, 'allowed-once', async () =>
        draft ? { project, runId: 'draft', generation: 3 } : undefined,
      )
      const input = { cameraId: id }
      const expected = {
        ...input,
        time: draft ? 1.25 : 1,
        ...(draft ? { runId: 'draft', generation: 3 } : {}),
      }
      expect(
        await run(byName.get('video_project_focus')!, input, sessionId),
      ).toMatchObject({ ...expected, revision: added.project.revision })
      expect(emit).toHaveBeenCalledWith({
        event: 'video_project_focus',
        session_id: sessionId,
        ...expected,
      })
    }
    expect((await service.inspect(sessionId)).project.revision).toBe(
      added.project.revision,
    )
  })

  it('rejects a focus on an unknown clip', async () => {
    const { service, sessionId } = await seeded()
    const { byName } = toolsFor(service)
    const focus = byName.get('video_project_focus')!
    const parsed = focus.parse({ clipId: 'missing' })
    await expect(focus.execute(parsed, context(sessionId))).rejects.toThrow(
      /找不到/,
    )
  })

  it('sets and reads back device preview quality without moving the playhead or writing the timeline', async () => {
    const { service, sessionId, result } = await seeded()
    const { byName, emit } = toolsFor(service)
    const tool = byName.get('video_project_focus')!
    expect(
      await run(tool, { previewQuality: 'read' }, sessionId),
    ).toMatchObject({ previewQuality: 'auto' })
    expect(emit).not.toHaveBeenCalled()
    expect(await run(tool, { previewQuality: 720 }, sessionId)).toMatchObject({
      previewQuality: 720,
    })
    expect(emit).toHaveBeenCalledWith({
      event: 'video_project_focus',
      session_id: sessionId,
      previewQuality: 720,
    })
    expect(
      await run(tool, { previewQuality: 'read' }, sessionId),
    ).toMatchObject({ previewQuality: 720 })
    expect(emit).toHaveBeenCalledTimes(1)
    expect((await service.inspect(sessionId)).project).toEqual(result.project)
  })

  it('navigates and auditions the selected cue in the live project or the owning precision draft', async () => {
    const { service, sessionId, result } = await seeded()
    const live = await service.mutate({
      sessionId,
      expectedRevision: result.project.revision,
      command: { type: 'addSubtitle', start: 1, end: 2, text: '试听' },
    })
    const cue = live.project.subtitles[0]!
    const draft = {
      ...live.project,
      subtitles: [{ ...cue, id: 'draft-cue', start: 3, end: 4 }],
    }
    for (const inDraft of [false, true]) {
      const source = inDraft ? draft : live.project
      const selected = source.subtitles[0]!
      const { byName, emit } = toolsFor(service, 'allowed-once', async () =>
        inDraft
          ? { project: draft, runId: 'test-run', generation: 2 }
          : undefined,
      )
      const focused = await run(
        byName.get('video_project_focus')!,
        { subtitleId: selected.id, audition: true },
        sessionId,
      )
      const view = {
        subtitleId: selected.id,
        time: selected.start,
        auditionEnd: selected.end,
        panel: 'subtitles',
        ...(inDraft ? { runId: 'test-run', generation: 2 } : {}),
      }
      expect(focused).toEqual({
        focused: true,
        revision: live.project.revision,
        ...view,
      })
      expect(emit).toHaveBeenCalledWith({
        event: 'video_project_focus',
        session_id: sessionId,
        ...view,
      })
    }
    expect((await service.inspect(sessionId)).project).toEqual(live.project)
  })

  it('validates command arguments through the shared schema', async () => {
    const { service } = await seeded()
    const { byName } = toolsFor(service)
    expect(() =>
      byName.get('video_edit_apply')!.parse({
        command: { type: 'trimClip', clipId: 'x', sourceOut: 0 },
      }),
    ).toThrow()
  })
})

it('reads the new-project loudness target, applies it to real media and undoes the project change', async () => {
  const { execFileSync, spawnSync } = await import('node:child_process')
  if (spawnSync('ffmpeg', ['-version']).status !== 0) return
  const { service, result, sessionId } = await seeded((file) => {
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'sine=f=300:d=10',
      '-c:a',
      'aac',
      file,
    ])
  })
  const { byName } = toolsFor(service)
  const initial = { targetLufs: -18.1, truePeakDbtp: -1 }
  const settings = { targetLufs: -21, truePeakDbtp: -2 }
  const command = { type: 'setMasterLoudness', settings }
  expect(result.project.masterLoudness).toEqual(initial)
  expect(
    await run(byName.get('video_edit_preview')!, { command }, sessionId),
  ).toMatchObject({
    beforeMasterLoudness: initial,
    afterMasterLoudness: settings,
  })
  const applied = await run(
    byName.get('video_edit_apply')!,
    { command },
    sessionId,
  )
  expect(applied).toMatchObject({
    applied: true,
    masterLoudness: settings,
    masterAudio: { encoded: { integratedLufs: expect.any(Number) } },
  })
  expect(
    await run(
      byName.get('video_project_read')!,
      { measureMasterAudio: true },
      sessionId,
    ),
  ).toMatchObject({
    project: { masterLoudness: settings },
    masterAudio: applied.masterAudio,
  })
  await run(byName.get('video_edit_history')!, { action: 'undo' }, sessionId)
  expect((await service.inspect(sessionId)).project.masterLoudness).toEqual(
    initial,
  )
})

it('derives one ordinary structure card from source audio, rejects feedback and stale approval, and skips a routine breath cut', async () => {
  const { service, sessionId, assetId, result } = await seeded()
  const source = [
    { start: 0, end: 1, text: '今天看我用 Cutroom Agent 剪一条视频。' },
    ...['一', '二', '三', '四', '五'].map((n, i) => ({
      start: i + 2,
      end: i + 2.8,
      text: '第' + n + '步，完成这一项。',
    })),
    { start: 8, end: 9, text: '这就是我这次实录的完整过程。' },
  ]
  vi.spyOn(service, 'transcripts').mockResolvedValue(
    new Map([
      [
        assetId,
        {
          version: 1,
          assetId,
          signature: 'fixture',
          createdAt: new Date().toISOString(),
          segments: source,
          language: 'zh',
          model: 'fixture',
          peaks: [],
        },
      ],
    ]),
  )
  let decision: 'approve' | 'revise' = 'revise'
  let intervene = false
  const ask = vi.fn<
    NonNullable<VideoProjectToolDeps['narrativeQuestions']>['ask']
  >(async (request) => {
    const review = request.questions[0]!.narrativeReview!
    expect(request.questions[0]).toMatchObject({
      id: 'narrative-structure',
      options: [{ id: 'approve' }, { id: 'revise' }],
    })
    expect(review.removed.some((row) => row.text === source[0]!.text)).toBe(
      true,
    )
    expect(
      review.candidate.some((row) => row.text === source.at(-1)!.text),
    ).toBe(true)
    expect(request.questions[0]!.detail).toContain(
      '#ve-source/' + assetId + '/0/1',
    )
    if (intervene) {
      await service.mutate({
        sessionId,
        expectedRevision: (await service.inspect(sessionId)).project.revision,
        command: { type: 'updateCanvas', background: '#112233' },
      })
    }
    return {
      outcome: 'answered',
      answers: {
        'narrative-structure': {
          selectedOptionIds: [decision],
          selected: [decision === 'approve' ? '采用这个剪法' : '退回修改'],
        },
      },
    }
  })
  const { byName } = toolsFor(service, 'allowed-once', undefined, { ask })
  const call = (name: string, args: unknown) =>
    run(byName.get(name)!, args, sessionId)
  const ordinary = {
    command: {
      type: 'cutSourceRanges',
      assetId,
      ranges: [{ start: 1.05, end: 1.9 }],
    },
  }
  expect(await call('video_edit_preview', ordinary)).not.toHaveProperty(
    'narrativeReview',
  )
  expect(await call('video_edit_apply', ordinary)).toMatchObject({
    applied: true,
  })
  expect(ask).not.toHaveBeenCalled()
  const batch = {
    command: {
      type: 'assembleRoughCut',
      beats: [{ assetId, sourceIn: 2, sourceOut: 9 }],
    },
  }
  await expect(call('video_edit_apply', batch)).rejects.toMatchObject({
    code: 'narrative_preview_required',
  })
  const preview = await call('video_edit_preview', batch)
  const id = (preview.narrativeReview as { proposalId: string }).proposalId
  await expect(
    call('video_edit_apply', { ...batch, narrativeReviewId: id }),
  ).rejects.toMatchObject({ code: 'narrative_review_declined' })
  expect((await service.inspect(sessionId)).project.revision).toBe(
    result.project.revision + 1,
  )
  decision = 'approve'
  await call('video_edit_preview', batch)
  intervene = true
  await expect(
    call('video_edit_apply', { ...batch, narrativeReviewId: id }),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  intervene = false
  await expect(
    call('video_edit_apply', { ...batch, narrativeReviewId: id }),
  ).rejects.toMatchObject({ code: 'narrative_preview_required' })
  const fresh = await call('video_edit_preview', batch)
  const nextId = (fresh.narrativeReview as { proposalId: string }).proposalId
  expect(nextId).not.toBe(id)
  expect(
    await call('video_edit_apply', { ...batch, narrativeReviewId: nextId }),
  ).toMatchObject({ applied: true })
  expect(ask).toHaveBeenCalledTimes(3)
  expect((await service.inspect(sessionId)).project.clips).toMatchObject([
    { assetId, sourceIn: 2, sourceOut: 9 },
  ])
  await expect(
    call('video_edit_apply', { ...batch, narrativeReviewId: nextId }),
  ).rejects.toMatchObject({ code: 'narrative_preview_required' })
})

it('records the reference plan and camera together on real local media and undoes both at one revision', async () => {
  const { execFileSync, spawnSync } = await import('node:child_process')
  if (spawnSync('ffmpeg', ['-version']).status !== 0) return
  const video = (file: string, color: string, duration: number) =>
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      `color=c=${color}:s=160x90:r=10:d=${duration}`,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      file,
    ])
  const { service, sessionId, root } = await seeded((file) =>
    video(file, 'blue', 10),
  )
  const path = join(root, 'camera-reference.mp4')
  video(path, 'gold', 3)
  const imported = await service.importAssets({
    sessionId,
    sourcePaths: [path],
  })
  const ref = imported.project.assets.find(
    (a) => a.displayName === 'camera-reference.mp4',
  )!
  const old = await service.updateAssetMetadata({
    sessionId,
    assetId: ref.id,
    expectedRevision: imported.project.revision,
    duration: 3,
    width: 160,
    height: 90,
  })
  const { byName } = toolsFor(service)
  const call = (name: string, args: unknown) =>
    run(byName.get(name)!, args, sessionId)
  const plan = {
    referencePath: ref.path,
    timeRange: { start: 0.2, end: 1.2 },
    dimensions: ['camera'],
    targetScope: { start: 1, end: 3 },
    preservedElements: ['captions', 'palette'],
  }
  const pose = {
    zoom: 1,
    focusX: 0.5,
    focusY: 0.5,
    tiltX: 0,
    tiltY: 0,
    rotation: 0,
  }
  const camera = {
    type: 'addCameraClip',
    clip: {
      id: 'push-in',
      target: { kind: 'main' },
      start: 1,
      end: 3,
      from: pose,
      to: { ...pose, zoom: 1.5 },
      enter: 2,
      exit: 0,
      easing: 'linear',
    },
  }
  const record = { type: 'setReferencePlan', plan }
  await expect(
    call('video_edit_apply', {
      commands: [
        record,
        {
          type: 'setCaptionStyle',
          style: { fontSize: 48, color: '#ff0000', position: 'top' },
        },
      ],
    }),
  ).rejects.toMatchObject({ code: 'edit_reference_scope' })
  await expect(
    call('video_edit_apply', {
      command: {
        ...record,
        plan: { ...plan, referencePath: 'assets/unregistered.mp4' },
      },
    }),
  ).rejects.toMatchObject({ code: 'edit_reference_invalid' })
  expect((await service.inspect(sessionId)).project).toEqual(old.project)
  await expect(
    call('video_edit_apply', {
      expectedRevision: old.project.revision - 1,
      commands: [record, camera],
    }),
  ).rejects.toMatchObject({ code: 'revision_conflict' })
  expect(
    await call('video_edit_apply', {
      expectedRevision: old.project.revision,
      commands: [record, camera],
    }),
  ).toMatchObject({
    applied: true,
    revision: old.project.revision + 1,
    referencePlan: plan,
  })
  const read = await call('video_project_read', {})
  expect(read).toMatchObject({
    referencePlan: plan,
    referenceComparison: {
      reference: { assetId: ref.id, start: 0.2, end: 1.2 },
      target: { start: 1, end: 3 },
    },
    cameraClips: [{ id: 'push-in' }],
  })
  const now = (await service.inspect(sessionId)).project
  expect(now.captionStyle).toEqual(old.project.captionStyle)
  expect(now.subtitles).toEqual(old.project.subtitles)
  expect(now.canvas).toEqual(old.project.canvas)
  await expect(
    call('video_edit_apply', {
      command: {
        type: 'updateCameraClip',
        cameraId: 'push-in',
        patch: { end: 4 },
      },
    }),
  ).rejects.toMatchObject({ code: 'edit_reference_scope' })
  await call('video_edit_history', { action: 'undo' })
  const undone = (await service.inspect(sessionId)).project
  expect(undone.referencePlan).toBeUndefined()
  expect(undone.cameraClips).toEqual(old.project.cameraClips)
})
