import fs from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { bundle } from '../library.mjs'
const root = resolve('dist/motion-ports')
const scope = Object.keys(
  JSON.parse(fs.readFileSync('packages/core/src/editing/reuse/port-lock.json')),
).map((id) => ({ id }))
export async function projectQA({ invoke, read, page, sessionId, runRoot }) {
  const code = bundle(
    "export {prepare} from './packages/core/src/editing/reuse/instance';export {recipes} from './packages/core/src/editing/reuse/recipe'",
  )
  const mod = { exports: {} }
  const { createRequire } = await import('node:module')
  new Function('require', 'module', 'exports', code)(
    createRequire(import.meta.url),
    mod,
    mod.exports,
  )
  const { prepare, recipes } = mod.exports
  const batch = Number(process.env.PORT_BATCH)
  if (!Number.isInteger(batch) || batch < 0 || batch >= 6)
    throw Error('Invalid batch')
  const ids = scope.slice(batch * 17, batch * 17 + 17).map((x) => x.id)
  fs.mkdirSync(root, { recursive: true })
  const receipt = { runRoot, version: [], posters: [], scenes: [], ids }
  const save = () =>
    fs.writeFileSync(
      join(root, 'P' + batch + '-app.json'),
      JSON.stringify(receipt, null, 2),
    )
  save()
  for (const id of ids) {
    const res = await invoke('video_resource_search', {
      mode: 'discover',
      intent: { goal: id, kinds: ['recipe'] },
    })
    const ref = res.hits[0]?.ref
    if (ref?.id !== id || ref.version !== recipes.get(id).version)
      throw Error('version ' + id)
    receipt.version.push(ref)
  }
  save()
  const n = 6
  const video = join(runRoot, 'source.mp4')
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=black:size=1280x720:rate=30',
    '-frames:v',
    String(ids.length * n),
    '-c:v',
    'libx264',
    video,
  ])
  const snap = await read()
  const scenes = receipt.version.map((ref, i) =>
    prepare(
      { snap },
      ref,
      {
        zoom: 1,
        speed: 1,
        startMs: (i * n * 1000) / 30,
        durationMs: (n * 1000) / 30,
      },
      { mode: 'stage', events: [] },
    ),
  )
  for (const o of scenes)
    if (!o.objects[0].draw.includes('dataset.cutroomPort')) throw Error(o.id)
  const result = await page.evaluate(
    async ({ sessionId, video, ids }) => {
      const b = window.emperor
      for (const id of ids) {
        const data = await b.motionPort(id, 'poster')
        if (data.length < 120) throw Error('poster ' + id)
      }
      const call = async (op, body = {}) => {
        const res = await b.invokeCore('videoProject.' + op, {
          sessionId,
          ...body,
        })
        if (!res.project) throw Error(JSON.stringify(res).slice(0, 320))
        return res
      }
      let s = await call('open')
      s = await call('importAssets', {
        expectedRevision: s.project.revision,
        sourcePaths: [video],
      })
      const mutate = async (command) => {
        s = await call('mutate', {
          expectedRevision: s.project.revision,
          command,
        })
      }
      await mutate({ type: 'addClip', assetId: s.project.assets[0].id })

      return {
        count: s.project.motionScenes?.length ?? 0,
        rev: s.project.revision,
        path: s.projectPath,
        projectId: s.project.projectId,
      }
    },
    { sessionId, video, ids },
  )
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]
    const { queryId, hits } = await invoke('video_resource_search', {
      mode: 'discover',
      intent: { goal: id, kinds: ['recipe'] },
    })
    const ref = hits[0].ref
    const base = {
      expectedRevision: result.rev,
      queryId,
      bindings: { durationMs: (n * 1000) / 30, startMs: (i * n * 1000) / 30 },
    }
    const a = (
      await invoke('video_resource_use', {
        ...base,
        mode: 'audition',
        refs: [ref],
        requestId: crypto.randomUUID(),
      })
    ).results[0]
    if (!a.path) throw Error(id + ' ' + JSON.stringify(a).slice(0, 400))
    const prepared = await invoke('video_resource_use', {
      ...base,
      mode: 'prepare',
      ref,
      requestId: crypto.randomUUID(),
      decision: { auditionId: a.auditionId, reason: '隔离工程按编号验证' },
    })
    const { seq, workId } = await invoke('video_motion_begin', prepared.begin)
    const obj = await invoke('video_motion_object', {
      workId,
      expectedSeq: seq,
      instanceId: prepared.instanceId,
    })
    const inspect = await invoke('video_motion_inspect', {
      workId,
      expectedSeq: obj.seq,
    })
    await invoke('video_motion_finish', { workId, expectedSeq: inspect.seq })
    const proj = (await read()).project
    const actual = proj.motionScenes.find(
      (x) => x.id === prepared.begin.sceneId,
    )
    if (!actual || actual.objects[0].draw !== scenes[i].objects[0].draw)
      throw Error(id + ' mismatch')
    result.rev = proj.revision
    receipt.scenes.push(actual.id)
    console.log('PASS', id, receipt.scenes.length)
    save()
  }
  if (receipt.scenes.length !== ids.length) throw Error(JSON.stringify(result))
  receipt.project = { ...result, count: ids.length }
  receipt.posters = ids
  receipt.scenes = (await read()).project.motionScenes.map((x) => x.id)
  save()
  console.log('exporting', receipt.project)
  const output = await page.evaluate(
    async ({ sessionId, result }) =>
      window.emperor.exportVideo({
        sessionId,
        projectId: result.projectId,
        expectedRevision: result.rev,
        runId: crypto.randomUUID(),
        options: {
          directory: result.path,
          filename: 'Motion101',
          brandOutro: false,
          resolutionPreset: '720p',
        },
      }),
    { sessionId, result },
  )
  receipt.output = output
  save()
  if (output.kind !== 'done') throw Error(JSON.stringify(output).slice(0, 500))
  console.log(output)
}
