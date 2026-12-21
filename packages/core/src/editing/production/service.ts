import type { ProductionDraftTarget } from './staging'
import { digest } from '../review/task-schema'
import { retimeTake } from './retime'
import { isFlow } from './flow'
import { randomUUID } from 'node:crypto'
import { lstat } from 'node:fs/promises'
import { relative } from 'node:path'
import { applyVideoProjectCommand, assertValidVideoProject } from '../commands'
import {
  nullOutput,
  probeMedia,
  runMedia,
  streamInput,
  strictDecode,
} from '../analysis/media-process'
import { portableDigest } from '../project-layout'
import { assertReferenceEdit } from '../reference-plan-edits'
import { mergeDirectionReview } from '../review/direction'
import {
  rehearsalPermit,
  requiresComparison,
  selectedTake,
} from '../review/creative'
import { statusOf, verifyAssessment } from '../review/assessment'
import {
  active,
  checkDirection,
  currentDirection,
  fail,
  loadTasks,
  own,
} from '../review/tasks'
import { type VideoProject, type VideoProjectResult } from '../types'
import type { VideoProjectToolDeps } from '../project-tool-types'
import { eventTimes, nativeEdit, readNative } from './native'
import {
  blob,
  checkout,
  inScratchCopy,
  inputFile,
  recoverSource,
  register,
  sourceHealth,
  storeFile,
  variant,
  verifyVersion,
  versionOf,
} from './files'
import {
  emptyProduction,
  productionAction,
  type Action,
  type Source,
  type Pilot,
} from './schema'

import { carryTakes, pictureKey, takeSelection } from './takes'
export { pictureKey } from './takes'

export async function readProduction(
  ctx: VideoProjectResult,
  sourceId?: string,
  version?: string,
  offset = 0,
  groupId?: string,
) {
  const p = ctx.project.production ?? emptyProduction()
  const base = pictureKey(ctx.project)
  const common = { revision: ctx.project.revision, base }
  if (sourceId) {
    const source = p.sources.find((s) => s.id === sourceId)
    if (!source) fail('制作源不存在。')
    const v = versionOf(source, version ?? source.head)
    await verifyVersion(ctx.projectPath, v)
    return {
      ...common,
      sourceId,
      head: source.head,
      version: v.id,
      entry: source.entry,
      engine: source.engine,
      fps: source.fps,
      bindings: v.bindings.slice(offset, offset + 40),
      files: v.files.slice(offset, offset + 40),
      nextOffset:
        Math.max(v.files.length, v.bindings.length) > offset + 40
          ? offset + 40
          : null,
    }
  }
  const select = takeSelection(ctx.project)
  const cache = new Map<string, string | undefined>()
  const sources = []
  for (const { versions, ...source } of p.sources) {
    const summaries = []
    for (const v of versions) {
      const { missing, recoverable } = await sourceHealth(
        ctx.projectPath,
        v,
        cache,
      )
      summaries.push({
        id: v.id,
        parent: v.parent,
        note: v.note,
        missing,
        recoverable,
      })
    }
    sources.push({ ...source, versions: summaries })
  }
  return {
    ...common,
    groups: readNative(ctx.project, p, offset, groupId),
    events: p.events,
    sources,
    pilots: p.pilots.map((v) => {
      const { stale, adopted } = select(v)
      return {
        ...v,
        stale,
        adopted,
        path: relative(ctx.projectPath, blob(ctx.projectPath, v.sha256, true)),
      }
    }),
  }
}

async function inspectPilot(
  ctx: VideoProjectResult,
  s: Source,
  a: Extract<Action, { kind: 'pilot' }>,
  ffmpeg: string,
  signal?: AbortSignal,
): Promise<Pilot> {
  const version = versionOf(s, a.version)
  await verifyVersion(ctx.projectPath, version)
  if (a.end <= a.start || a.base !== pictureKey(ctx.project))
    fail('试拍范围或基版已失效。', 'revision_conflict')
  const output = a.output.replace(/^production\//, '')
  const work = output.split('/')[0]
  if (!work?.startsWith('take-') || !/\.mp4$/i.test(a.output))
    fail('请从 checkout 工作副本交回 MP4。')
  for (const f of version.files) {
    if (
      (await portableDigest(
        await inputFile(ctx.projectPath, work + '/' + f.path),
      )) !== f.sha256
    )
      fail('试拍来源与登记版本不符：' + f.path, 'production_file_changed')
  }
  const file = await inputFile(ctx.projectPath, output)
  const sha256 = await portableDigest(file)
  if (!sha256) fail('试拍文件无效。')
  const { duration, video, audio } = await probeMedia(ffmpeg, file, signal)
  const [num, den] = video?.avg_frame_rate?.split('/').map(Number) ?? []
  if (
    !video?.width ||
    !video.height ||
    !duration ||
    !num ||
    !den ||
    Math.abs(num / den - s.fps) > 0.01 ||
    Math.abs(duration - (a.end - a.start)) > 1 / s.fps + 0.01
  )
    fail('试拍尺寸、帧率或时长与制作时钟不一致。', 'production_clock_mismatch')
  await runMedia(
    ffmpeg,
    [
      ...strictDecode,
      ...streamInput(file),
      '-map',
      '0:v:0',
      '-map',
      '0:a:0?',
      ...nullOutput,
    ],
    { signal, timeoutMs: 900000 },
  )
  if (!a.preview) await storeFile(ctx.projectPath, file, sha256, true)
  return {
    id: a.id,
    sourceId: s.id,
    version: version.id,
    base: a.base,
    start: a.start,
    end: a.end,
    concept: a.concept,
    ...(a.references?.length ? { references: a.references } : {}),
    sha256,
    bytes: (await lstat(file)).size,
    duration,
    width: video.width,
    height: video.height,
    hasAudio: !!audio,
    cost: a.cost,
  }
}
async function adopt(
  ctx: VideoProjectResult,
  draft: VideoProject,
  a: Extract<Action, { kind: 'adopt' }>,
  fps: number,
  signal?: AbortSignal,
) {
  const p = draft.production!
  const pilot = p.pilots.find((v) => v.id === a.pilotId)
  if (!pilot || pilot.clipId)
    fail('基版已改变，请重新试拍。', 'revision_conflict')
  const { current, stale } = takeSelection(draft)(
    pilot,
    a.retime ? a.replaceClipId : undefined,
  )
  if (
    stale ||
    (current && a.replaceClipId && current.clipId !== a.replaceClipId)
  )
    fail('基版或已采用的镜头已变化，请重新试拍。', 'revision_conflict')
  const replaceClipId = current?.clipId ?? a.replaceClipId
  if (
    replaceClipId &&
    p.pilots.some((v) => v !== current && v.clipId === replaceClipId)
  )
    fail('不能覆盖其他镜头已采用的试拍。', 'revision_conflict')
  const task = active(await loadTasks(ctx))
  if (task?.creative && !requiresComparison(task)) {
    const version = [...task.versions]
      .reverse()
      .find(
        (v) =>
          v.pilotId === pilot.id &&
          v.sha256 === pilot.sha256 &&
          v.directionVersion === task.directionVersion,
      )
    if (!version || version.qc.length)
      fail('请复核当前试拍。', 'creative_review_required')
    verifyAssessment(task, version)
  } else if (task?.creative && !selectedTake(task, pilot))
    fail(
      '该版本尚未通过本轮样片对看，请先完整复核候选并用 taskAction.direct 选片。',
      'creative_review_required',
    )
  const versions = task?.versions ?? []
  if (
    versions.some(
      (v) =>
        v.pilotId === pilot.id &&
        v.sha256 === pilot.sha256 &&
        statusOf(v).required.length,
    )
  )
    fail('试拍仍有必须返修的问题。', 'creative_repair_required')
  const s = p.sources.find((s) => s.id === pilot.sourceId)
  if (!s) fail('找不到指定的制作源。', 'production_target_lost')
  const sourceVersion = versionOf(s, pilot.version)
  if (a.preview) await verifyVersion(ctx.projectPath, sourceVersion)
  else await recoverSource(ctx.projectPath, sourceVersion, false, signal)
  const path = blob(ctx.projectPath, pilot.sha256, true)
  if ((await portableDigest(path)) !== pilot.sha256)
    fail('试拍已改变。', 'production_file_changed')
  const assetId = 'take-' + pilot.sha256
  const prior = draft.assets.find((v) => v.id === assetId)
  if (prior && prior.path !== relative(ctx.projectPath, path))
    fail('素材编号冲突。')
  if (!prior)
    draft.assets.push({
      id: assetId,
      kind: 'video',
      displayName: pilot.concept.slice(0, 480) + '.mp4',
      path: relative(ctx.projectPath, path),
      duration: pilot.duration,
      width: pilot.width,
      height: pilot.height,
      hasAudio: pilot.hasAudio,
      origin: {
        kind: 'generated',
        provider: 'Cutroom',
        operation: s.engine,
        sha256: pilot.sha256,
      },
    })
  pilot.reasons = a.reason
  s.head = pilot.version
  let timing: ReturnType<typeof retimeTake> | undefined
  if (replaceClipId) {
    const clip = draft.clips.find((c) => c.id === replaceClipId)
    if (!clip) fail('原镜头不存在。', 'production_target_lost')
    if (a.retime) {
      if (
        a.retime.narration &&
        ctx.missingAssetIds?.includes(a.retime.narration.assetId)
      )
        fail('配音素材已离线。', 'asset_missing')
      timing = retimeTake(draft, clip, pilot, assetId, a.retime)
    } else {
      if (
        Math.abs(clip.timelineStart - pilot.start) > 1e-6 ||
        (clip.sourceOut - clip.sourceIn) / clip.speed > pilot.duration + 1e-6 ||
        Math.abs(
          (clip.sourceOut - clip.sourceIn) / clip.speed - pilot.duration,
        ) >
          1 / fps
      )
        fail(
          '替换范围与原镜头不符。请预演带 retime 的联动替换。',
          'retime_conflict',
        )
      clip.assetId = assetId
      clip.sourceOut = (clip.sourceOut - clip.sourceIn) / clip.speed
      clip.sourceIn = 0
      clip.speed = 1
    }
    if (current) delete current.clipId
    pilot.clipId = clip.id
  } else {
    if (a.retime)
      fail('联动替换需要指定原镜头 replaceClipId。', 'retime_conflict')
    const applied = applyVideoProjectCommand(
      draft,
      {
        type: 'addClip',
        assetId,
        placement: 'available',
        timelineStart: pilot.start,
      },
      () => randomUUID(),
      fps,
    )
    draft = applied.project
    draft.production!.pilots.find((v) => v.id === pilot.id)!.clipId =
      applied.selectedClipId!
  }
  carryTakes(ctx.project, draft, pilot, a.retime ? replaceClipId : undefined)
  return {
    draft,
    assetId,
    timing,
    clipId: draft.production!.pilots.find((v) => v.id === pilot.id)!.clipId,
  }
}

export async function runProduction(
  service: VideoProjectToolDeps['service'],
  ctx: VideoProjectResult,
  raw: unknown,
  signal?: AbortSignal,
  stage?: ProductionDraftTarget,
  source: 'agent-edit' | 'user-ui' = 'agent-edit',
) {
  const a = productionAction.parse(raw)
  if (!service.getProjectManifest || !service.commitEditDraft)
    fail('当前宿主未提供制作事务。', 'production_unavailable')
  if (ctx.readOnlyReason) fail(ctx.readOnlyReason)
  if (ctx.project.revision !== a.expectedRevision)
    fail('工程已更新，请重新读取。', 'revision_conflict')
  if (a.kind === 'adopt' && a.narrativeReviewId && !stage)
    fail('精剪目标已切换，请重新预演。', 'draft_generation_conflict')
  const jobs = service.renderJobs
  if (a.kind === 'cancelRender') {
    if (!jobs) fail('当前宿主不支持后台制作。', 'production_unavailable')
    return jobs.cancel(ctx, a.jobId, a.preview)
  }
  const task = await currentDirection(ctx)
  if (task) {
    own(ctx, await loadTasks(ctx), task.taskId, task.epoch)
    if (!task.approved || task.pending)
      return { status: 'pending_confirmation', pending: task.pending }
  }
  let draft = structuredClone(ctx.project)
  const p = (draft.production ??= emptyProduction())
  const root = ctx.projectPath
  let detail: unknown, assetId: string | undefined
  if (a.kind === 'recover') {
    const record = p.sources.find((v) => v.id === a.sourceId)
    if (!record) fail('找不到指定的制作源。')
    const version = versionOf(record, a.version)
    const detail = await recoverSource(root, version, a.preview, signal)
    return {
      status: a.preview ? 'preview' : 'recovered',
      revision: draft.revision,
      detail,
    }
  }
  if (a.kind === 'register') detail = await register(root, p, a, signal)
  else if (
    a.kind === 'variant' ||
    a.kind === 'cueVariant' ||
    a.kind === 'checkout' ||
    a.kind === 'inspect' ||
    a.kind === 'pilot' ||
    a.kind === 'render'
  ) {
    const source = p.sources.find((s) => s.id === a.sourceId)
    if (!source) fail('找不到指定的制作源。')
    if (a.kind === 'inspect') {
      const { inspectSource } = await import('./inspect-source')
      return {
        revision: draft.revision,
        version: a.version,
        base: pictureKey(draft),
        detail: await inspectSource(root, source, a, signal),
      }
    }
    if (!a.preview) {
      const id =
        a.kind === 'variant' || a.kind === 'cueVariant' ? a.from : a.version
      await recoverSource(root, versionOf(source, id), false, signal)
    }
    if (a.kind === 'checkout') {
      const v = versionOf(source, a.version)
      return {
        revision: draft.revision,
        base: pictureKey(draft),
        version: v.id,
        entry: source.entry,
        directory: a.preview
          ? undefined
          : relative(root, await checkout(root, v, signal)),
      }
    }
    if (a.kind === 'cueVariant') {
      const clock = eventTimes(draft, p.events)
      const changes = a.cues.map((c) => {
        const at = clock.get(c.eventId)
        if (
          at === undefined ||
          at < (c.origin ?? 0) ||
          at > 86400 ||
          c.template.split('{time}').length !== 2
        )
          fail('需有效的事件和一个 {time} 时间占位符。')
        const t = at - (c.origin ?? 0)
        const n =
          c.unit === 'frames'
            ? Math.round(t * source.fps)
            : Number(t.toFixed(9))
        return {
          id: c.id,
          before: c.before,
          after: c.template.replace('{time}', String(n)),
        }
      })
      detail = await variant(root, source, { ...a, kind: 'variant', changes })
    } else if (a.kind === 'variant') detail = await variant(root, source, a)
    else {
      const currentTask = active(await loadTasks(ctx))
      const requestId = currentTask?.creative
        ? rehearsalPermit(
            own(
              ctx,
              await loadTasks(ctx),
              currentTask.taskId,
              currentTask.epoch,
            ),
            p.pilots,
            a.start,
            a.end,
            a.kind === 'pilot' ? a.cost : 0,
          )
        : undefined
      if (p.pilots.some((v) => v.id === a.id)) fail('试拍 ID 冲突。')
      const { ffmpegPath } = await service.analysisStatus()
      if (!ffmpegPath) fail('缺少 FFmpeg。', 'ffmpeg_missing')
      let candidate: Pilot
      if (a.kind === 'render') {
        const v = versionOf(source, a.version)
        const flow = isFlow(source.engine, source.entry)
        if (
          !flow &&
          source.engine !== 'remotion' &&
          source.engine !== 'blender'
        )
          fail(
            '该引擎请用 checkout，在受信的本机环境渲染后用 pilot 回交。',
            'production_engine_missing',
          )
        if (a.end <= a.start || a.base !== pictureKey(ctx.project))
          fail('基版或试拍区间已变化。', 'revision_conflict')
        if (a.background && a.jobId) fail('收取后台成片时请移除 background。')
        if (a.preview && !a.jobId) {
          await verifyVersion(root, v)
          if (flow)
            return inScratchCopy(root, v, signal, async (directory) => {
              const { inspectFlow } = await import('./flow')
              return inspectFlow(
                { directory, entry: source.entry, signal },
                {
                  width: a.width,
                  height: a.height,
                  fps: source.fps,
                  start: a.start,
                  end: a.end,
                },
              )
            })
          return source.engine === 'remotion'
            ? (await import('./remotion')).probeRemotion()
            : (await import('./blender')).probeBlender()
        }
        const execute = (
          signal?: AbortSignal,
          step?: (index: number, count: number, label: string) => void,
        ) =>
          inScratchCopy(root, v, signal, async (directory) => {
            const output = 'cutroom-' + randomUUID() + '.mp4'
            const options = {
              directory,
              entry: source.entry,
              start: a.start,
              end: a.end,
              width: a.width,
              height: a.height,
              fps: source.fps,
              composition: a.composition,
              signal,
              output,
            }
            let receipt: Pilot['flow']
            if (flow) {
              const result = await (
                await import('./flow')
              ).renderFlow(options, undefined, step)
              receipt = result.details
            } else {
              const render =
                source.engine === 'remotion'
                  ? (await import('./remotion')).renderRemotion
                  : (await import('./blender')).renderBlender
              await render(options)
            }
            const pilot = await inspectPilot(
              ctx,
              source,
              {
                ...a,
                kind: 'pilot',
                output: relative(root, directory) + '/' + output,
              },
              ffmpegPath,
              signal,
            )
            return receipt ? { ...pilot, flow: receipt } : pilot
          })
        if (a.jobId || a.background) {
          if (!jobs) fail('当前宿主不支持后台制作。', 'production_unavailable')
          const signature = digest([
            {
              ...a,
              preview: undefined,
              background: undefined,
              jobId: undefined,
            },
            currentTask?.taskId,
            currentTask?.epoch,
            currentTask?.directionVersion,
            requestId,
          ])
          signal?.throwIfAborted()
          if (!a.jobId) return jobs.start(ctx, a, signature, execute)
          const ready = jobs.result(ctx, a.jobId, signature)
          signal = signal
            ? AbortSignal.any([signal, ready.signal])
            : ready.signal
          candidate = ready.pilot
          await verifyVersion(root, v)
          if (
            (await portableDigest(blob(root, candidate.sha256, true))) !==
            candidate.sha256
          )
            fail('后台试片已离线或损坏。', 'production_file_changed')
        } else candidate = await execute(signal)
      } else candidate = await inspectPilot(ctx, source, a, ffmpegPath, signal)
      if (requestId) candidate.revisionRequestId = requestId
      p.pilots.push(candidate)
      detail = candidate
    }
  } else if (a.kind === 'adopt') {
    const { settings } = await service.getProjectManifest(ctx.sessionId)
    const result = await adopt(ctx, draft, a, settings.fps, signal)
    draft = result.draft
    assetId = result.assetId
    detail = {
      assetId,
      clipId: result.clipId,
      ...(result.timing ? { timing: result.timing } : {}),
    }
  } else {
    detail = nativeEdit(draft, p, a)
  }
  signal?.throwIfAborted()
  assertValidVideoProject(draft)
  if (ctx.project.referencePlan)
    assertReferenceEdit(ctx.project.referencePlan, ctx.project, draft)
  // A production take can replace protected speech or introduce a splice.
  // Use the same precision candidate on preview and apply. A preview must
  // never invoke the writer or consume the background render job.
  if (stage && a.preview && a.kind === 'adopt') {
    const proposed = await stage.preview(draft)
    if (task) {
      const waiting = await checkDirection(ctx, proposed.narrativeReview, draft)
      if (waiting) return waiting
    }
    return {
      status: 'preview',
      revision: ctx.project.revision,
      ...proposed,
      detail,
    }
  }
  if (stage && !a.preview) {
    const staged = await stage.apply(draft)
    if (a.kind === 'render' && a.jobId) jobs?.complete(a.jobId)
    return { status: 'staged', ...staged, base: pictureKey(draft), detail }
  }
  const review =
    task &&
    mergeDirectionReview(undefined, task.policy, ctx.project, draft, {
      revision: ctx.project.revision,
      action: { ...a, preview: undefined },
    })
  const question = await checkDirection(ctx, review, draft)
  if (question) return question
  if (a.preview)
    return { status: 'preview', revision: ctx.project.revision, detail }
  const saved = await service.commitEditDraft({
    sessionId: ctx.sessionId,
    expectedRevision: a.expectedRevision,
    draft,
    workspaceAssetIds: assetId ? [assetId] : [],
    signal,
    mutation: {
      source,
      summary: '导演制作 · ' + (a.kind === 'adopt' ? '采用试拍' : a.kind),
    },
  })
  if (a.kind === 'render' && a.jobId) jobs?.complete(a.jobId)
  return {
    status: 'committed',
    revision: saved.project.revision,
    base: pictureKey(saved.project),
    detail,
  }
}
