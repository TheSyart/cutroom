import {
  reviewRole,
  reviewEvidence,
  explanationReview,
  sceneReviewInstruction,
  reviewTiming,
} from './review-instructions'
import { semanticReviewInstruction } from '../review/coverage'
import { verifiedReviewHost } from '../../bridge/verified-review-host'
import { projectOperation } from '../mcp-operation'
import { sceneReviewSchema } from '../review/scenes-schema'
import {
  recordTransportReceipt,
  selfReviewed,
  type ReceivedWindows,
  requireReceipt,
  pendingDirectorScenes,
} from '../review/receipts'
import { acpHostRoute } from './host-acp'
import type {
  IndependentMediaRoute,
  Kind,
  Source,
  Media,
  ReviewCall,
} from './review-transport'
export type { IndependentMediaRoute } from './review-transport'
import { ReviewFailure } from './review-failure'
import {
  dimensions,
  findingsSchema,
  panelDecision,
  requiresPanel,
  validateViewing,
  viewingReceipt,
  type ViewingReceipt,
} from '../review/panel'
import { createHash, randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { ProjectMediaGrants } from '../../harness/approval/project-media'
import { runMedia, streamInput, strictDecode } from '../analysis/media-process'
import { portableDigest } from '../project-layout'
import { referenceFile } from '../review/references'
import {
  assessmentInput,
  referenceComparison,
  comprehension,
} from '../review/assessment'
import { editionPath } from '../review/server'
import { digest, fail } from '../review/task-schema'
import { loadTasks, own, update } from '../review/tasks'
import { explanationPlan } from '../review/visual-explanation'
import { standards } from '../review/creative-schema'
import {
  audioTimeline,
  conflicts,
  contradictsStillness,
  uncertainAudio,
} from './review-checks'
import type { VideoProjectResult } from '../types'
import { reviewerRequestSchema, type ReviewerRequest } from './reviewer-request'
export { reviewerRequestSchema } from './reviewer-request'

const critique = assessmentInput
  .pick({ summary: true, issues: true, explanations: true })
  .extend({
    sceneItems: sceneReviewSchema.shape.items.optional(),
    intentReviews:
      assessmentInput.shape.hostReview.unwrap().shape.intentReviews,
    changes: assessmentInput.shape.hostReview.unwrap().shape.changes,
    playback: assessmentInput.shape.hostReview.unwrap().shape.playback,
    findings: findingsSchema.optional(),
    understanding: comprehension.optional(),
    comparisons: z.array(referenceComparison).max(12).optional(),
    judgment: z.enum(['meets', 'revise', 'uncertain']).optional(),
    observations: z
      .array(
        z
          .object({
            kind: z.enum(['video', 'audio', 'frames']),
            at: z.number().nonnegative(),
            detail: z.string().trim().min(1).max(600),
          })
          .strict(),
      )
      .min(1)
      .max(2048),
  })
interface Options {
  grants: Pick<ProjectMediaGrants, 'has'>
  ffmpegPath(): Promise<string | null>
  mediaRoutes?(): readonly IndependentMediaRoute[]
  remainingUsd?(sessionId: string): number | undefined
  chargeUsd?(sessionId: string, cost: number): void
}

type Candidate = {
  source: Source
  recipient: string
  kinds: Kind[]
  maxCostUsd?: number
  transport: IndependentMediaRoute
}
type Attempt = {
  reason?:
    | 'continuous_media_required'
    | 'model_not_calibrated'
    | 'reviewer_changed'
    | 'reference_grant_missing'
    | 'observation_kind_mismatch'
    | 'review_charge_pending'
    | ReviewFailure['reason']
  source: Source
  kinds: Kind[]
  recipientHash: string
  status:
    'unauthorized' | 'budget' | 'unavailable' | 'failed' | 'reviewed' | 'reused'
  maxCostUsd?: number
}

const system = [reviewRole, reviewEvidence].join('\n')
// Only the host may launch a fresh child. Never enumerate models, CLI
// subscriptions or local analyzers, even if the first reviewer fails.
function candidates(options: Options): Candidate[] {
  const verified = verifiedReviewHost.getStore()
  const internal = projectOperation.getStore()?.source !== 'external_mcp'
  const transport =
    options
      .mediaRoutes?.()
      .find((r) => r.source === 'host' && r.independent && r.recipient) ??
    (!options.mediaRoutes && (verified || internal)
      ? acpHostRoute(
          verified?.model ?? process.env.CUTROOM_HOST_CODEX_MODEL?.trim(),
          verified
            ? !!verified.codex
            : !!process.env.CUTROOM_HOST_CODEX_MODEL?.trim(),
        )
      : undefined)
  if (!transport) return []
  const kinds: Kind[] = []
  if (transport.video) kinds.push('video')
  if (transport.audio) kinds.push('audio')
  return [
    {
      source: 'host',
      recipient: transport.recipient,
      kinds,
      transport,
      maxCostUsd: transport.maxCostUsd,
    },
  ]
}

function makeMedia(kind: Kind, mime: string, data: Buffer): Media {
  return {
    kind,
    mime,
    data,
    sha256: createHash('sha256').update(data).digest('hex'),
  }
}

// A pipe is not seekable. FFmpeg leaves both lengths at 0xffffffff, which
// strict decoders treat as a truncated packet when the stream is replayed.
// Walk the chunks because a LIST or JUNK block can precede the PCM data.
function finishWave(data: Buffer) {
  if (
    data.toString('ascii', 0, 4) !== 'RIFF' ||
    data.toString('ascii', 8, 12) !== 'WAVE'
  )
    throw Error('Invalid WAV')
  for (let offset = 12; offset + 8 <= data.length;) {
    const size = data.readUInt32LE(offset + 4)
    if (data.toString('ascii', offset, offset + 4) === 'data') {
      const length = data.length - offset - 8
      if (!length || length % 2 || (size !== 0xffffffff && size !== length))
        throw Error('Invalid PCM data')
      data.writeUInt32LE(data.length - 8, 4)
      data.writeUInt32LE(length, offset + 4)
      return length / 2
    }
    offset += 8 + size + (size % 2)
  }
  throw Error('Missing PCM data')
}

// Count samples in our single-stream fragmented MP4. No estimate from
// duration * nominal fps, which loses partial frames and variable rates.
function videoSamples(data: Buffer) {
  let frames = 0
  function boxes(begin: number, end: number, depth: number) {
    for (let offset = begin; offset < end;) {
      if (offset + 8 > end) throw Error('truncated MP4')
      const size = data.readUInt32BE(offset)
      const type = data.toString('ascii', offset + 4, offset + 8)
      if (size < 8 || offset + size > end) throw Error('invalid MP4 box')
      if (type === ['moof', 'traf'][depth])
        boxes(offset + 8, offset + size, depth + 1)
      if (depth === 2 && type === 'trun') {
        if (size < 16) throw Error('truncated sample count')
        frames += data.readUInt32BE(offset + 12)
      }
      offset += size
    }
  }
  boxes(0, data.length, 0)
  if (!frames) throw Error('missing encoded frames')
  return frames
}

export async function extractMedia(
  kinds: Kind[],
  path: string,
  ffmpegPath: string,
  start: number,
  end: number,
  signal: AbortSignal,
  continuous = false,
) {
  const media: Media[] = []
  for (const kind of kinds) {
    if (kind === 'frames') continue
    const picturePtsUs: number[] | undefined =
      continuous && kind === 'video' ? [] : undefined
    let lastDuration = 0
    // Separate streams even for a multiplexed edition. A video receipt must
    // never authorize its soundtrack, or vice versa.
    const output =
      kind === 'video'
        ? [
            '-map',
            '0:V:0',
            '-an',
            '-vf',
            picturePtsUs
              ? `trim=end=${end - start},scale=640:-2,settb=AVTB,showinfo=checksum=0`
              : 'scale=640:-2',
            '-fps_mode',
            'passthrough',
            ...(picturePtsUs
              ? ['-enc_time_base', '1:1000000', '-bf', '0']
              : []),
            '-c:v',
            'libx264',
            '-crf',
            '25',
            '-f',
            'mp4',
            '-movflags',
            'frag_keyframe+empty_moov',
          ]
        : ['-map', '0:a:0', '-vn', '-ar', '16000', '-ac', '1', '-f', 'wav']
    try {
      const data = await runMedia(
        ffmpegPath,
        [
          ...strictDecode,
          '-v',
          ...(picturePtsUs ? ['info', '-nostats'] : ['error']),
          '-ss',
          String(start),
          ...streamInput(path),
          '-t',
          String(end - start),
          '-map_metadata',
          '-1',
          ...output,
          'pipe:1',
        ],
        {
          signal,
          timeoutMs: 90000,
          ...(picturePtsUs && {
            onDiagnosticLine(line: string) {
              const found = line.match(
                /^\[Parsed_showinfo_\d+ @ [^\]]+\]\s+n:\s*(\d+)\s+pts:\s*(-?\d+).*?\bduration:\s*(\d+)/,
              )
              if (!found) return
              if (Number(found[1]) !== picturePtsUs.length)
                throw Error('non-sequential video')
              picturePtsUs.push(Number(found[2]))
              lastDuration = Number(found[3])
            },
          }),
          // A continuous 3-minute review can exceed the normal 8 MB probe budget.
          maxOutputBytes: kind === 'video' ? 64_000_000 : 16_000_000,
        },
      )
      const units = kind === 'audio' ? finishWave(data) : videoSamples(data)
      if (
        picturePtsUs &&
        (units !== picturePtsUs.length ||
          lastDuration <= 0 ||
          picturePtsUs.at(-1)! + lastDuration < (end - start) * 1e6 - 1000)
      )
        throw Error('incomplete video timeline')
      if (data.length > 80)
        media.push({
          ...makeMedia(
            kind,
            kind === 'video' ? 'video/mp4' : 'audio/wav',
            data,
          ),
          units,
          ...(picturePtsUs && { picturePtsUs }),
        })
    } catch {
      signal.throwIfAborted()
      // A silent render, for instance, can still receive a picture critique.
    }
  }
  return media
}

async function sendStreams(
  transport: IndependentMediaRoute,
  call: ReviewCall,
  seconds: number,
  charge: (cost: number) => void,
  received: () => Promise<void>,
) {
  const { text, consumed, costUsd, receipt, child, windows } =
    await transport.send(call)
  if (costUsd !== undefined && Number.isFinite(costUsd) && costUsd >= 0)
    charge(costUsd)
  await received()
  if (
    child?.sessionId !== call.sessionId ||
    child.freshContext !== true ||
    child.subagent !== true
  )
    throw Error('missing fresh host child receipt')
  const unmatched = [...consumed]
  for (const item of call.media) {
    const index = unmatched.findIndex((r) => r.sha256 === item.sha256)
    const receipt = index < 0 ? undefined : unmatched.splice(index, 1)[0]
    if (
      !receipt ||
      !Number.isFinite(receipt.seconds) ||
      receipt.seconds < (item.referenceDuration ?? seconds) - 0.001
    )
      throw Error('incomplete AV playback')
  }
  if (!call.panel) return { text, windows, hostSession: child.hostSession }
  const proof = viewingReceipt.parse(receipt)
  if (
    proof.viewer !== call.panel.viewer ||
    !transport.calibrations?.some(
      (c) => c.model === proof.model && c.calibration === proof.calibration,
    )
  )
    throw Error('unverified reviewer')
  validateViewing(proof, call.sessionId, call.media, seconds)
  return { text, proof, windows, hostSession: child.hostSession }
}

async function withDeadline<T>(
  signal: AbortSignal,
  call: () => Promise<T>,
): Promise<T> {
  signal.throwIfAborted()
  let stop: () => void
  const deadline = new Promise<never>((_, reject) => {
    stop = () => reject(signal.reason)
    signal.addEventListener('abort', stop, { once: true })
  })
  try {
    return await Promise.race([deadline, call()])
  } finally {
    signal.removeEventListener('abort', stop!)
  }
}

export function createReviewer(options: Options) {
  return async function requestAssessment(
    snapshot: VideoProjectResult,
    input: ReviewerRequest,
    signal: AbortSignal,
    authorize?: () =>
      | Promise<{ model: string; current: () => Promise<boolean> } | undefined>
      | undefined,
    directorPass = false,
  ) {
    const request = reviewerRequestSchema.parse(input)
    signal.throwIfAborted()
    const { versionId, sha256 } = request
    const path = editionPath(snapshot, request)
    const task = own(snapshot, await loadTasks(snapshot))
    async function verify() {
      signal.throwIfAborted()
      const current = own(
        snapshot,
        await loadTasks(snapshot),
        task.taskId,
        task.epoch,
      )
      const v = current.versions.find((item) => item.versionId === versionId)
      if (
        snapshot.readOnlyReason ||
        !v?.author ||
        v.sha256 !== sha256 ||
        current.directionVersion !== task.directionVersion ||
        (v.directionVersion !== undefined &&
          v.directionVersion !== current.directionVersion) ||
        (await portableDigest(path)) !== sha256
      )
        fail('审片版本、作者、方向或文件已变化。', 'review_unavailable')
      return v
    }
    const edition = await verify()
    if (!directorPass && !selfReviewed(task, edition))
      return {
        unavailable: true as const,
        pendingReview: true as const,
        attempts: [] as Attempt[],
        reason: '请制作端先完整自检当前版本。',
      }
    const start = request.start ?? 0
    const stop = request.end ?? edition.duration
    if (start >= stop || stop > edition.duration)
      fail('审片区间超出版本时长。', 'analysis_range_invalid')
    const phase = request.phase ?? 'blind'
    const panel =
      requiresPanel(task, edition) && task.creative
        ? panelDecision(task.creative, edition)
        : undefined
    if (
      panel &&
      (!panel.seat ||
        phase !== panel.phase ||
        start !== 0 ||
        stop !== edition.duration ||
        (phase === 'informed' && !request.includeReferences))
    )
      fail(
        '请回读正式盲测进度，按席位顺序完整首看，再附标杆知题复核。',
        'creative_review_required',
      )
    const standardId = task.creative?.standardId
    const refs = task.creative?.brief.references ?? []
    const referencePaths = new Map<number, string>()
    if (request.includeReferences) {
      if (phase !== 'informed' || !task.creative)
        fail('参考片段仅用于知题复核。', 'creative_reference_invalid')
      const indexes = panel
        ? refs.flatMap((ref, i) => (ref.assetId ? [i] : []))
        : task.creative.brief.genres.map((g) =>
            refs.findIndex((r) => r.genre === g && r.assetId),
          )
      for (const index of indexes) {
        if (index < 0) continue
        const ref = refs[index]!
        const file = await referenceFile(snapshot, ref)
        if (
          !file ||
          ref.sha256 === sha256 ||
          ref.viewed.end - ref.viewed.start > 180 ||
          (panel &&
            (ref.viewed.start !== 0 ||
              Math.abs(
                (snapshot.project.assets.find((a) => a.id === ref.assetId)
                  ?.duration ?? 0) - ref.viewed.end,
              ) > 0.001))
        )
          fail(
            '请核验不同来源的参考，正式盲测须提供完整标杆，每部至多 180 秒。',
            'creative_reference_invalid',
          )
        referencePaths.set(index, file)
      }
      if (!referencePaths.size)
        fail('缺少可验证的参考片段。', 'creative_reference_invalid')
    }
    const firstLook =
      phase === 'informed'
        ? edition.assessments
            ?.slice()
            .reverse()
            .sort(
              (a, b) =>
                Number(b.visual === 'full') - Number(a.visual === 'full'),
            )
            .find(
              (r) =>
                r.role === 'independent' &&
                r.evidence?.protocol === 2 &&
                r.evidence.phase === 'blind' &&
                r.evidence.panel?.seat === panel?.seat &&
                r.evidence.source === 'host' &&
                r.evidence.hostSession === r.reviewer &&
                r.evidence.standardId === standardId &&
                !r.evidence.conflicts?.length &&
                r.evidence.start <= start &&
                r.evidence.end >= stop &&
                r.evidence.observations.some(
                  (o) => o.kind === 'video' || o.kind === 'frames',
                ),
            )
        : undefined
    if (phase === 'informed' && !firstLook)
      fail('先完成并保存无题首看，覆盖待复核区间。', 'creative_blind_required')
    const director = edition.assessments?.find(
      (r) => r.role === 'director' && r.reviewer === task.owner,
    )
    const pendingScenes = directorPass
      ? (edition.scenes ?? [])
      : pendingDirectorScenes(task, edition, director?.hostPrincipal)
    const scopeKey = digest([
      2,
      directorPass ? 'director-view-v1' : 'fresh-host-subagent-v3',
      task.epoch,
      panel?.seat,
      phase,
      standardId,
      task.directionVersion,
      firstLook?.reviewer,
      [...referencePaths.keys()],
      phase === 'informed' ? task.policy : null,
    ])
    const attempts: Attempt[] = []
    const unreadable = new Set<string>()
    let calls = 0,
      reserved = 0
    for (const candidate of candidates(options)) {
      signal.throwIfAborted()
      const { source, recipient, kinds, maxCostUsd } = candidate
      if (unreadable.has(recipient)) continue
      const recipientHash = digest(recipient)
      const attempt: Attempt = {
        source,
        kinds,
        recipientHash,
        maxCostUsd,
        status: 'unauthorized',
      }
      attempts.push(attempt)
      if (panel || referencePaths.size) {
        if (!kinds.includes('video') || !kinds.includes('audio')) {
          attempt.status = 'unavailable'
          attempt.reason = 'continuous_media_required'
          continue
        }
        if (panel) {
          const pins = candidate.transport.calibrations
          if (!pins?.length) {
            attempt.status = 'unavailable'
            attempt.reason = 'model_not_calibrated'
            continue
          }
          const first = firstLook?.evidence
          const identity = first?.panel?.receipt
          if (
            firstLook &&
            (first?.recipientHash !== recipientHash ||
              first?.source !== source ||
              !pins.some(
                (pin) =>
                  pin.model === identity?.model &&
                  pin.calibration === identity?.calibration,
              ))
          ) {
            attempt.status = 'unavailable'
            attempt.reason = 'reviewer_changed'
            continue
          }
        }
      }
      const receiver = verifiedReviewHost.getStore()
      let once: (() => Promise<boolean>) | undefined
      if (
        !options.mediaRoutes &&
        (recipient.startsWith('antigravity-acp:') ||
          recipient.startsWith('codex-cli:'))
      ) {
        if (receiver?.authorize) {
          if (
            !(await receiver.authorize({
              path: snapshot.projectPath,
              projectId: snapshot.project.projectId,
              name: snapshot.project.name,
            }))
          )
            continue
        } else if (
          projectOperation.getStore()?.source !== 'external_mcp' &&
          authorize
        ) {
          const access = await authorize()
          if (access && recipient === 'antigravity-acp:' + access.model)
            once = access.current
        }
      }
      const allowed = (kind: Kind | 'reference') =>
        once && (kind === 'audio' || kind === 'video')
          ? once()
          : options.grants.has(
              {
                projectPath: snapshot.projectPath,
                projectId: snapshot.project.projectId,
                recipient,
              },
              kind === 'frames'
                ? 'video_inspect_frames'
                : 'video_handoff_note:review-' + kind,
            )
      // A remote first look has to be usable again for the informed pass.
      // Never disclose a reference to a route authorized only for the cut.
      const needsReferenceGrant =
        source !== 'local' && !!(panel || referencePaths.size)
      const authorized = async (kinds: Kind[]) =>
        (!needsReferenceGrant || (await allowed('reference'))) &&
        (await Promise.all(kinds.map(allowed))).every(Boolean)
      const permitted: Kind[] = []
      for (const kind of kinds) if (await allowed(kind)) permitted.push(kind)
      if (!permitted.length) continue
      if (
        (panel || referencePaths.size) &&
        (!permitted.includes('video') || !permitted.includes('audio'))
      )
        continue
      if (needsReferenceGrant && !(await allowed('reference'))) {
        attempt.reason = 'reference_grant_missing'
        continue
      }
      const end = stop
      // Replay the exact review when a timed-out client retries. A broader
      // range or a newly authorized modality still requires actual media.
      const prior = edition.assessments?.find(
        (r) =>
          r.role === 'independent' &&
          r.versionId === versionId &&
          r.sha256 === sha256 &&
          r.evidence?.recipientHash === recipientHash &&
          r.evidence.protocol === 2 &&
          r.evidence.scopeKey === scopeKey &&
          !r.evidence.conflicts?.length &&
          r.evidence.start === start &&
          r.evidence.end === end &&
          r.evidence.source === source &&
          permitted.every((kind) =>
            r.evidence?.observations.some((o) => o.kind === kind),
          ) &&
          r.evidence.observations.every((o) => permitted.includes(o.kind)),
      )
      const cached =
        prior &&
        (() => {
          try {
            return !!requireReceipt(task, prior.reviewer, versionId, sha256)
          } catch {
            return false
          }
        })()
      if (prior?.evidence && cached && !pendingScenes.length) {
        const { submittedAt: _time, reviewer, evidence, ...report } = prior
        attempt.status = 'reused'
        return { report, reviewer, evidence, attempts, sceneReview: undefined }
      }
      const fits = () => {
        const remaining = options.remainingUsd?.(snapshot.sessionId)
        const limit = task.creative?.brief.limits
        if (Date.now() >= (limit?.deadlineMs ?? Infinity)) return false
        const cap = Math.min(
          limit?.maxCostUsd === undefined
            ? Infinity
            : limit.maxCostUsd - (task.creative?.reservedUsd ?? 0) - reserved,
          request.maxCostUsd === undefined
            ? Infinity
            : request.maxCostUsd - reserved,
          remaining ?? Infinity,
        )
        return (
          calls < (request.maxCalls ?? 2) &&
          (cap === Infinity ||
            (maxCostUsd !== undefined &&
              maxCostUsd >= 0 &&
              maxCostUsd <= cap + 1e-9))
        )
      }
      if (!fits()) {
        attempt.status = 'budget'
        continue
      }
      // A continuous video window can exceed the still-image timeout even
      // when it is a small part of the cut. Respect earlier task deadlines.
      let timeoutMs = 900000
      if (candidate.transport.windowed) {
        let seconds = stop - start
        for (const index of referencePaths.keys()) {
          const { start, end } = refs[index]!.viewed
          seconds += end - start
        }
        timeoutMs = Math.max(
          900000,
          Math.min(7200000, Math.ceil(seconds / 2.5 + 1) * 270000),
        )
      }
      const deadline = task.creative?.brief.limits?.deadlineMs
      const runSignal = AbortSignal.any([
        signal,
        AbortSignal.timeout(
          deadline === undefined
            ? timeoutMs
            : Math.min(timeoutMs, Math.max(0, deadline - Date.now())),
        ),
      ])
      try {
        attempt.status = 'unavailable'
        const ffmpegPath = await options.ffmpegPath()
        if (!ffmpegPath) continue
        const media = await extractMedia(
          permitted,
          path,
          ffmpegPath,
          start,
          end,
          runSignal,
          true,
        )
        if (!media.length || (panel && media.length !== 2)) continue
        const attachments: Media[] = []
        for (const [index, file] of referencePaths) {
          const { viewed } = refs[index]!
          const clips = await extractMedia(
            permitted,
            file,
            ffmpegPath,
            viewed.start,
            viewed.end,
            runSignal,
            !!panel,
          )
          if (
            !clips.some((m) => m.kind === 'video') ||
            (panel && clips.length !== 2) ||
            clips.some(
              (m) =>
                m.kind === 'video' && media.some((n) => n.sha256 === m.sha256),
            ) ||
            (await portableDigest(file)) !== refs[index]!.sha256
          )
            throw Error('reference unavailable')
          attachments.push(
            ...clips.map((m) => ({
              ...m,
              reference: index,
              referenceDuration: viewed.end - viewed.start,
            })),
          )
          if (
            attachments.reduce((sum, m) => sum + m.data.length, 0) >
            (panel ? 256_000_000 : 64_000_000)
          )
            throw Error('reference size limit')
        }
        const streams = [...media, ...attachments]
        const sessionId = randomUUID()
        const { direction, audience, protectedFacts } = task.policy
        const brief = JSON.stringify({
          phase,
          reviewWindows: edition.motionReview,
          intents: edition.intents,
          scenes: pendingScenes.map(({ sceneId, fingerprint, start, end }) => ({
            sceneId,
            fingerprint,
            start,
            end,
          })),
          ...(directorPass && {
            direction,
            audience,
            protectedFacts,
            explanationPlan: explanationPlan(task.policy.screenplay),
          }),
          ...(phase === 'informed' && {
            direction,
            audience,
            protectedFacts,
            ...(task.creative && {
              standards: {
                ...standards(task.creative.brief),
                references: refs.map(
                  ({ genre, viewed, technique, boundary }, index) => ({
                    index,
                    genre,
                    viewed,
                    technique,
                    boundary,
                    attached: referencePaths.has(index),
                  }),
                ),
              },
            }),
            firstLook:
              firstLook?.evidence?.recipientHash === recipientHash &&
              firstLook.evidence.observations.every((o) =>
                permitted.includes(o.kind),
              )
                ? firstLook.summary
                : undefined,
          }),
          start,
          end,
          media: streams.map(({ kind, data, times, columns, reference }) => ({
            ...(kind === 'audio' && {
              audioTimeline: audioTimeline(
                data,
                reference === undefined ? start : refs[reference]!.viewed.start,
              ),
            }),
            reference,
            kind,
            times,
            columns,
          })),
        })
        const instructions =
          phase === 'blind'
            ? 'Blind first viewing. Describe only the visible subject, action, outcome and legible values with units. Do not guess the commission.'
            : 'Independently check first impressions, facts and criteria. Watch on mute for focus and causes, then assess timing and sound with the available media. Locate the weakest interval and a repair for each. Compare the original account in understanding {result,at,detail}. Use understood, missed or uncertain with an observed second and evidence the main point was clear without prompting. Use uncertain if the first account or evidence is unavailable. Require repair for a clear misunderstanding. Give judgment as meets, revise or uncertain. Only pass sufficient evidence.'
        const beforeInference = async () => {
          runSignal.throwIfAborted()
          await verify()
          if (!(await authorized(permitted)))
            throw new ReviewFailure('review_access_revoked')
          runSignal.throwIfAborted()
        }
        const call: ReviewCall = {
          ...(!panel &&
            candidate.transport.windowed && {
              retryScope: digest([
                snapshot.project.projectId,
                task.taskId,
                task.epoch,
                versionId,
                sha256,
                scopeKey,
                recipientHash,
                start,
                end,
                streams.map((m) => m.sha256),
              ]),
            }),
          formatErrors(value) {
            const parsed = critique.safeParse(value)
            return parsed.success
              ? []
              : parsed.error.issues
                  .slice(0, 12)
                  .map((i) => i.path.join('.') + ' ' + i.code)
          },
          beforeInference,
          ffmpegPath,
          ...(panel?.seat && {
            panel: {
              viewer:
                firstLook?.evidence?.panel?.receipt.viewer ?? randomUUID(),
              seat: panel.seat,
              phase,
            },
          }),
          sessionId,
          signal: runSignal,
          brief,
          system:
            (directorPass
              ? 'Perform a production self-check. ' + system
              : system) +
            '\n' +
            (directorPass
              ? 'Check the direction, subtitles, picture, original audio and meaning scene by scene. An independent review follows. For a nonempty explanationPlan give explanations [{conceptId,start,end,before,after,inference,result}] for every concept. Use two distinct seconds inside the film. State what the images reveal with captions hidden. Use visible, textOnly, decoration, discontinuous or unclear.'
              : instructions) +
            explanationReview +
            (pendingScenes.length ? sceneReviewInstruction('sceneItems') : '') +
            ' For each intent give intentReviews [{requestId,at,confirmed,observation}]. Confirm only a visible match to the declared intent.' +
            (edition.motionReview?.length ? semanticReviewInstruction : '') +
            reviewTiming +
            (permitted.includes('audio')
              ? ' audioTimeline contains 0.1 s level samples with a floor of -100. Use levels to locate and compare against the recording. Levels alone do not establish content, quality or listening.'
              : '') +
            (panel
              ? ' Watch end to end independently. Timestamp the decisive changes and synchronous sound in the opening, middle and final passage.'
              : '') +
            (panel && phase === 'informed'
              ? ' Check the first viewing against declared intent. Include one timed video observation per intent.window and findings for concept, spatial blocking, motion, camera, rhythm and sound. Each finding needs dimension (one each of ' +
                dimensions.join(',') +
                '), result (meets, below or uncertain), at in film seconds and detail with an effect or counterexample. Restraint can work. Evaluate the whole film against the reference independently of individual scores.'
              : '') +
            (attachments.length
              ? ' Streams indexed by reference are separate comparisons. Keep observations and issues about the candidate. Watch each reference and include comparisons [{index,at,detail,result}] using original reference seconds, concrete differences and meets, below or uncertain.'
              : ''),
          media: streams,
        }
        await verify()
        if (!(await authorized(permitted))) {
          attempt.status = 'unauthorized'
          continue
        }
        if (!fits()) {
          attempt.status = 'budget'
          continue
        }
        runSignal.throwIfAborted()
        // Persist before sending. A lost transport reply must survive a process restart.
        if (maxCostUsd && maxCostUsd > 0) {
          const key = digest([sha256, phase, panel?.seat, start, end])
          let pending = false
          await update(snapshot, (db) => {
            const latest = own(snapshot, db, task.taskId, task.epoch)
            if (latest.pendingReviewCharges?.some((item) => item.key === key)) {
              pending = true
              return
            }
            if (latest.directionVersion !== task.directionVersion)
              fail('审片方向已变化。', 'review_unavailable')
            const c = latest.creative
            if (c && c.brief.limits?.maxCostUsd !== undefined) {
              if (c.reservedUsd + maxCostUsd > c.brief.limits.maxCostUsd + 1e-9)
                fail('评审额度不足。', 'creative_budget_exhausted')
              c.reservedUsd =
                Math.round((c.reservedUsd + maxCostUsd) * 1e9) / 1e9
            }
            ;(latest.pendingReviewCharges ??= []).push({
              key,
              sessionId,
              maxCostUsd,
            })
          })
          if (pending) {
            attempt.reason = 'review_charge_pending'
            return {
              unavailable: true as const,
              pendingReview: true as const,
              attempts,
              reason: '上次复审费用尚未确认，已暂停该区间的付费重试。',
            }
          }
        }
        calls++
        reserved += maxCostUsd ?? 0
        attempt.status = 'failed'
        const response = await withDeadline<{
          text: string
          windows?: ReceivedWindows
          hostSession?: string
          proof?: ViewingReceipt
        }>(runSignal, () =>
          sendStreams(
            candidate.transport,
            call,
            end - start,
            (cost) => options.chargeUsd?.(snapshot.sessionId, cost),
            async () => {
              if (maxCostUsd && maxCostUsd > 0) {
                await update(snapshot, (db) => {
                  const latest = own(snapshot, db, task.taskId, task.epoch)
                  latest.pendingReviewCharges =
                    latest.pendingReviewCharges?.filter(
                      (item) => item.sessionId !== sessionId,
                    )
                  if (!latest.pendingReviewCharges?.length)
                    delete latest.pendingReviewCharges
                })
              }
            },
          ),
        )
        runSignal.throwIfAborted()
        const {
          observations,
          changes,
          playback,
          intentReviews,
          explanations,
          sceneItems,
          findings,
          summary,
          issues,
          judgment,
          comparisons,
          understanding,
        } = (() => {
          try {
            return critique.parse(JSON.parse(response.text))
          } catch {
            throw new ReviewFailure('review_response_invalid')
          }
        })()
        if (
          panel &&
          phase === 'informed' &&
          (!findings ||
            task.creative?.brief.intent?.some(
              (i) =>
                !observations.some(
                  (o) =>
                    o.kind === 'video' &&
                    o.at >= i.window.start &&
                    o.at < i.window.end,
                ),
            ) ||
            findings.some((f) => f.at >= end) ||
            !understanding ||
            !judgment ||
            !comparisons ||
            comparisons.length !== referencePaths.size ||
            new Set(comparisons.map((c) => c.index)).size !==
              referencePaths.size)
        )
          continue
        if (
          panel &&
          phase === 'informed' &&
          (firstLook?.evidence?.panel?.receipt.model !==
            response.proof?.model ||
            firstLook?.evidence?.panel?.receipt.calibration !==
              response.proof?.calibration)
        )
          continue
        if (
          observations.some((o) => !media.some((m) => m.kind === o.kind)) ||
          media.some((m) => !observations.some((o) => o.kind === m.kind))
        ) {
          attempt.reason = 'observation_kind_mismatch'
          continue
        }
        if (
          (understanding &&
            (understanding.at < start || understanding.at >= end)) ||
          comparisons?.some(
            (c) =>
              !referencePaths.has(c.index) ||
              c.at < refs[c.index]!.viewed.start ||
              c.at >= refs[c.index]!.viewed.end,
          ) ||
          issues.some((i) => i.at < start || i.at >= end) ||
          observations.some(
            (o) =>
              o.at < start ||
              o.at >= end ||
              !media.some(
                (m) =>
                  m.kind === o.kind &&
                  (!m.times || m.times.some((t) => Math.abs(t - o.at) < 0.001)),
              ),
          )
        )
          continue
        await verify()
        const checkMotion =
          media.some((m) => m.kind === 'video') &&
          (await contradictsStillness(
            ffmpegPath,
            path,
            [summary, ...observations.map((o) => o.detail)].join('\n'),
            start,
            end,
            runSignal,
          ))
        const discrepancy = conflicts(
          media,
          summary,
          observations,
          protectedFacts ?? [],
          checkMotion,
          start,
        )
        const whole =
          start === 0 && end === edition.duration && !discrepancy.length
        const video = media.some((m) => m.kind === 'video')
        const audio = media.some((m) => m.kind === 'audio')
        const heard =
          audio &&
          whole &&
          !uncertainAudio(
            [
              summary,
              ...observations
                .filter((o) => o.kind === 'audio')
                .map((o) => o.detail),
            ].join('\n'),
          )
        const comprehensionResult =
          phase === 'informed' &&
          firstLook?.evidence?.recipientHash === recipientHash &&
          firstLook.evidence.observations.every((o) =>
            permitted.includes(o.kind),
          )
            ? understanding
            : undefined
        if (
          task.creative &&
          whole &&
          video &&
          firstLook?.visual === 'full' &&
          comprehensionResult?.result === 'missed' &&
          !issues.some((i) => i.severity === 'required')
        ) {
          issues.push({
            at: comprehensionResult.at,
            severity: 'required',
            observation: comprehensionResult.detail,
          })
        }
        if (panel && (!whole || !heard || !video || !response.proof)) continue
        if (panel && phase === 'informed') {
          for (const f of findings ?? [])
            if (
              f.result === 'below' &&
              !issues.some((i) => i.severity === 'required' && i.at === f.at)
            )
              issues.push({
                at: f.at,
                severity: 'required',
                observation: f.detail,
              })
        }
        const report = assessmentInput.parse({
          versionId,
          sha256,
          role: 'independent',
          ...(directorPass && explanations?.length && { explanations }),
          hostReview: {
            freshContext: true,
            subagent: true,
            observations,
            changes,
            playback,
            intentReviews,
          },
          summary,
          issues,
          visual:
            video && whole
              ? 'full'
              : media.some((m) => m.kind === 'frames')
                ? 'frames'
                : 'none',
          audio: heard ? 'listened' : audio && whole ? 'technical' : 'none',
          ...(!video || !heard || !whole
            ? {
                fallbackReason:
                  '实际检查 ' +
                  start +
                  '–' +
                  end +
                  ' 秒，收到 ' +
                  [...new Set(media.map((m) => m.kind))].join('、') +
                  '。未覆盖部分需另查。',
              }
            : {}),
        })
        const reviewer = digest([sessionId, recipient, response.hostSession])
        if (
          !directorPass &&
          start === 0 &&
          end === edition.duration &&
          video &&
          (edition.hasAudio === false || audio)
        ) {
          await beforeInference()
          await update(snapshot, async (db) => {
            const latest = own(snapshot, db, task.taskId, task.epoch)
            const v = latest.versions.find((v) => v.versionId === versionId)
            if (
              !v ||
              latest.directionVersion !== task.directionVersion ||
              v.sha256 !== sha256 ||
              (await portableDigest(path)) !== sha256
            )
              fail('审片版本已改变。', 'review_unavailable')
            runSignal.throwIfAborted()
            recordTransportReceipt(latest, v, reviewer, media, response.windows)
          })
        }
        attempt.status = 'reviewed'
        const evidence = {
          protocol: 2 as const,
          hostSession: reviewer,
          ...(panel?.seat &&
            response.proof && {
              panel: {
                seat: panel.seat,
                receipt: response.proof,
                ...(phase === 'informed' && { findings }),
              },
            }),
          phase,
          scopeKey,
          standardId,
          firstLook: firstLook?.reviewer,
          projectStart: (edition.locator?.start ?? 0) + start,
          conflicts: discrepancy,
          understanding: comprehensionResult,
          judgment: phase === 'informed' ? judgment : undefined,
          source,
          recipientHash,
          start,
          end,
          observations,
          comparisons,
          media: streams.map(
            ({
              mime,
              sha256,
              data,
              times,
              reference,
              units,
              picturePtsUs,
            }) => ({
              ...(units && { units }),
              ...(picturePtsUs && { picturePtsUs }),
              reference,
              mime,
              sha256,
              bytes: data.length,
              ...(times ? { times } : {}),
            }),
          ),
        }
        return {
          reviewer,
          sceneReview:
            sceneItems &&
            video &&
            whole &&
            (edition.hasAudio === false || heard)
              ? sceneReviewSchema.parse({
                  taskId: task.taskId,
                  epoch: task.epoch,
                  versionId,
                  role: 'independent',
                  items: sceneItems,
                })
              : undefined,
          report,
          attempts,
          evidence,
        }
      } catch (error) {
        signal.throwIfAborted()
        if (runSignal.aborted) attempt.reason = 'review_timed_out'
        else if (error instanceof ReviewFailure) {
          attempt.reason = error.reason
          if (error.reason === 'review_media_unreadable')
            unreadable.add(recipient)
          if (error.reason === 'review_access_revoked')
            attempt.status = 'unauthorized'
        }
        await verify()
      }
    }
    return {
      unavailable: true as const,
      attempts,
      pendingReview: true as const,
      reason: attempts.length
        ? '宿主子 Agent 未返回有效复审证据，保留待审预览。'
        : '宿主没有可用的独立子 Agent 通道。请由宿主创建全新上下文子 Agent，使用 reviewOnly 连接提交 hostReview。',
    }
  }
}
