import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'
import { realpath, mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ToolError } from '../../harness/tools/definition'
import { portableDigest } from '../project-layout'
import { applyVideoProjectCommand } from '../commands'
import { MOTION_FPS } from '../motion-constants'
import { findExecutable } from '../analysis/paths'
import type { VideoProjectToolDeps } from '../project-tool-types'
import type { VideoProject } from '../types'
import type { Bindings, Intent, Ref } from './contracts'
import { prepare } from './instance'
import { hash } from './recipe'
import type { Scope } from './discover'
import type { Receipt } from './compare'
import { trialMix } from './audio'
import { verifyVariants } from './portability'
import type { Package } from './package'

import { timelineLayout } from '../timeline'
const ttl = 15 * 60 * 1000
export async function render(
  ctx: Scope,
  deps: Pick<
    VideoProjectToolDeps,
    'service' | 'agentExport' | 'resourceCandidates'
  >,
  project: VideoProject,
  start: number,
  end: number,
  path: string,
) {
  const ffmpegPath = findExecutable('ffmpeg')
  if (!ffmpegPath) throw new ToolError('缺少 FFmpeg。', 'preview_unavailable')
  const { renderVideoProject } = await import('../export')
  const result = await renderVideoProject(
    { ...ctx.snap, project },
    {
      ...deps.agentExport?.renderer,
      ffmpegPath,
      signal: ctx.signal,
      reviewRange: { start, end, handles: 0, maxDimension: 640 },
      brandOutro: false,
      exportSrt: false,
      recordWorkspaceOutput: false,
      deliveryFolder: false,
      preferHardwareEncoding: false,
      destination: path,
      resolveMotionAssets: deps.service.resolveMotionAssets
        ? (s, signal) =>
            deps.service.resolveMotionAssets!(
              ctx.snap.sessionId,
              project,
              s,
              signal,
            )
        : undefined,
    },
  )
  const sha256 = await portableDigest(result.path)
  if (!sha256) throw new ToolError('无法验证试片。', 'preview_unavailable')
  return { path: result.path, sha256 }
}
// The portable schema has no audio slot. The compositor pads even empty
// timelines with silent AAC. Remove only that synthetic track before hashing.
export async function neutralVideo(
  path: string,
  out: string,
  signal: AbortSignal,
) {
  const ffmpeg = findExecutable('ffmpeg')
  if (!ffmpeg) throw new ToolError('缺少 FFmpeg。', 'preview_unavailable')
  await promisify(execFile)(
    ffmpeg,
    [
      '-v',
      'error',
      '-nostdin',
      '-i',
      path,
      '-map',
      '0:v:0',
      '-c:v',
      'copy',
      '-map_metadata',
      '-1',
      '-an',
      out,
    ],
    { signal, timeout: 30000 },
  )
  return readFile(out)
}
export async function renderPackage(
  ctx: Scope,
  deps: Pick<
    VideoProjectToolDeps,
    'service' | 'agentExport' | 'resourceCandidates'
  >,
  p: Package,
) {
  const [one, two] = verifyVariants(p)
  if (!one || !two) throw Error('missing variants')
  const dir = await mkdtemp(join(await realpath(tmpdir()), 'cutroom-neutral-'))
  try {
    const project: VideoProject = {
      ...ctx.snap.project,
      assets: [],
      clips: [],
      motionScenes: [
        one,
        { ...two, id: 'second', startFrame: one.durationFrames },
      ],
      subtitles: [],
      annotations: [],
      narrationBindings: [],
      pictureTransitions: [],
      cameraClips: [],
      production: undefined,
      referencePlan: undefined,
      structure: undefined,
      masterLoudness: undefined,
      canvas: { fit: 'contain', background: '#171717' },
    }
    const target = await render(
      ctx,
      deps,
      project,
      0,
      7,
      join(dir, 'variants.mp4'),
    )
    const bytes = await neutralVideo(
      target.path,
      join(dir, 'visual.mp4'),
      ctx.signal,
    )
    const version = hash(JSON.stringify(p))
    return await deps.resourceCandidates!.generate(
      {
        kind: 'video',
        name: '可替换主体双样本',
        purpose: '独立审查两个输入的动效与可迁移性',
        source: {
          projectId: project.projectId,
          projectName: 'Cutroom',
          assetId: version,
          prompt: version,
        },
      },
      hash(bytes),
      async () => ({
        bytes,
        extension: '.mp4',
        provider: 'cutroom-native',
        receiptId: version,
      }),
      ctx.signal,
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
function attachAudio(
  ref: Ref,
  project: VideoProject,
  start: number,
  duration: number,
) {
  const id = ref.id
  const asset = project.assets.find((a) => a.id === id && a.kind === 'audio')
  if (!asset) throw Error('missing_dependency')
  const mixed = applyVideoProjectCommand(project, {
    type: 'addClip',
    assetId: id,
    timelineStart: start,
    placement: 'available',
    sourceIn: 0,
    sourceOut: Math.min(duration, asset.duration ?? duration),
  }).project
  const clip = mixed.clips.find(
    (c) => !project.clips.some((x) => x.id === c.id),
  )
  if (clip) clip.volume = 0.25
  return mixed
}
export async function audition(
  ctx: Scope,
  deps: Pick<
    VideoProjectToolDeps,
    'service' | 'agentExport' | 'resourceCandidates'
  >,
  queryId: string,
  ref: Ref,
  b: Bindings,
  intent: Intent,
) {
  const started = Date.now(),
    auditionId = randomUUID()
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'cutroom-audition-')))
  const receipt: Receipt = {
    owner: ctx.owner,
    queryId,
    auditionId,
    ref,
    expires: started + ttl,
    binding: hash(JSON.stringify([ctx.owner, queryId, b])),
    elapsedMs: 0,
  }
  const cleanup = () =>
    rm(dir, { recursive: true, force: true }).catch(() => {})
  try {
    let project = structuredClone(ctx.snap.project)
    const start = b.startMs / 1000
    const duration = (b.durationMs ?? intent.durationMs ?? 6000) / 1000
    if (duration > 36) throw new ToolError('试演范围过长。', 'invalid_range')
    if (ref.kind === 'audio') {
      const end = Math.min(
        start + duration,
        timelineLayout(project).totalDuration,
      )
      if (end <= start)
        throw new ToolError('试混需要已有画面。', 'missing_dependency')
      receipt.baseline = await render(
        ctx,
        deps,
        project,
        start,
        end,
        join(dir, 'baseline.mp4'),
      )
      if (ref.scope !== 'project')
        Object.assign(
          receipt,
          await trialMix(ctx, ref, dir, receipt.baseline.path),
        )
      else {
        project = attachAudio(ref, project, start, end - start)
        Object.assign(
          receipt,
          await render(ctx, deps, project, start, end, join(dir, 'mix.mp4')),
        )
      }
    } else {
      const scene = prepare(ctx, ref, b, intent)
      project = applyVideoProjectCommand(project, {
        type: 'upsertMotionScene',
        scene,
      }).project
      Object.assign(
        receipt,
        await render(
          ctx,
          deps,
          project,
          scene.startFrame / MOTION_FPS,
          (scene.startFrame + scene.durationFrames) / MOTION_FPS,
          join(dir, 'sample.mp4'),
        ),
      )
    }
    ctx.signal.throwIfAborted()
    setTimeout(() => void cleanup(), ttl).unref()
  } catch (e) {
    await cleanup()
    ctx.signal.throwIfAborted()
    receipt.error =
      e instanceof Error && 'code' in e ? String(e.code) : 'preview_unavailable'
  }
  receipt.elapsedMs = Date.now() - started
  return receipt
}
