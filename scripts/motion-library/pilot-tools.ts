import portIndex from '../../packages/core/src/editing/reuse/port-lock.json'
import { createMotionTools } from '../../packages/core/src/editing/motion-tools'
import { randomUUID, createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
export async function testPilot({
  service,
  runs,
  resources,
  precision,
  sessionId,
  model,
  root,
  mode,
}) {
  const tools = [...resources, ...createMotionTools(service, () => model)]
  const invoke = async (name, args) => {
    const tool = tools.find((t) => t.name === name)
    const r = await tool.execute(tool.parse(args), {
      agent: {
        id: sessionId,
        position: { turn: 1 },
        session: { id: sessionId, events: [] },
      },
      signal: AbortSignal.timeout(90000),
      name,
      callId: randomUUID(),
    })
    return JSON.parse(r)
  }
  const evidence = []
  const ids = 'IH1 IH2 M3D2 C2 L21 V4 M1 X29 M25 Z5 K20 H6 R1 O45 O47 V6'.split(
    ' ',
  )
  const all = process.argv.includes('--port-matrix')
  const selected = all
    ? Object.keys(portIndex).filter(
        (id) =>
          !process.env.PORT_IDS || process.env.PORT_IDS.split(' ').includes(id),
      )
    : ids.slice(0, precision ? 4 : 16)
  for (const id of selected) {
    const before = (await service.inspect(sessionId)).project
    const draft = precision ? await runs.draftSnapshot(sessionId) : null
    const { queryId, hits } = await invoke('video_resource_search', {
      mode: 'discover',
      intent: { goal: id, kinds: ['recipe'] },
    })
    const ref = hits[0].ref
    assert.equal(ref.id, id)
    const base = {
      queryId,
      bindings: { durationMs: all ? 200 : 6000 },
      ...(draft
        ? { runId: draft.runId, generation: draft.generation }
        : { expectedRevision: before.revision }),
    }
    const a = (
      await invoke('video_resource_use', {
        ...base,
        mode: 'audition',
        requestId: randomUUID(),
        refs: [ref],
      })
    ).results[0]
    assert(a.path, id + String(a.error))
    assert.equal(
      createHash('sha256').update(readFileSync(a.path)).digest('hex'),
      a.sha256,
    )
    const frames = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      a.path,
      '-vf',
      all ? 'scale=240:135' : 'fps=3,scale=96:54',
      '-f',
      'framemd5',
      '-',
    ])
      .toString()
      .split('\n')
      .filter((l) => l.startsWith('0,'))
      .map((l) => l.split(',').at(-1))
    assert(new Set(frames).size >= (all ? 2 : 3), id + ' little movement')
    const prepared = await invoke('video_resource_use', {
      ...base,
      mode: 'prepare',
      ref,
      requestId: randomUUID(),
      decision: {
        auditionId: a.auditionId,
        reason: '指定编号试演，核对版本及画面变化',
      },
    })
    const b = await invoke('video_motion_begin', prepared.begin)
    const workId = b.workId
    const o = await invoke('video_motion_object', {
      workId,
      expectedSeq: b.seq,
      instanceId: prepared.instanceId,
    })
    const i = await invoke('video_motion_inspect', {
      workId,
      expectedSeq: o.seq,
    })
    await invoke('video_motion_finish', { workId, expectedSeq: i.seq })
    const after = (await service.inspect(sessionId)).project
    const target = precision
      ? (await runs.draftSnapshot(sessionId)).project
      : after
    const scene = target.motionScenes.find(
      (x) => x.id === prepared.begin.sceneId,
    )
    assert(scene.objects.some((o) => o.id === 'art' + id))
    if (precision) {
      // PrecisionMerge synchronizes approved stages to the project.
      assert.deepEqual(target.motionScenes, after.motionScenes)
      assert.equal(
        (await runs.draftSnapshot(sessionId)).generation,
        draft.generation + 1,
      )
      assert.equal(after.lastMutation.source, 'agent-motion')
      assert.equal(after.revision, before.revision + 1)
    } else {
      await service.undo({ sessionId, expectedRevision: after.revision })
      assert.deepEqual(
        (await service.inspect(sessionId)).project.motionScenes,
        before.motionScenes,
      )
    }
    evidence.push({
      mode,
      id,
      ref,
      queryId,
      scene: scene.id,
      sha256: a.sha256,
      elapsedMs: a.elapsedMs,
      frames: new Set(frames).size,
      generation: draft?.generation,
      revision: after.revision,
    })
    writeFileSync(join(root, mode + '.json'), JSON.stringify(evidence, null, 2))
    console.log(mode, id, a.elapsedMs)
  }
}
