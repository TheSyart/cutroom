import {
  reviewRole,
  explanationReview,
  sceneReviewInstruction,
} from './review-instructions'
import { findExecutable } from '../analysis/paths'
import { semanticReviewInstruction } from '../review/coverage'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { withReviewChild } from './review-acp'
import {
  inviteReviewChild,
  selfReviewed,
  pendingDirectorScenes,
} from '../review/receipts'
import type { Task } from '../review/task-schema'
import { assessmentInput } from '../review/assessment-schema'
import { sceneReviewSchema } from '../review/scenes-schema'
import { soundAcknowledgement, uncertainAudio } from './review-checks'
import { resourceReview } from '../../media/resource-review'

type Child = {
  call: (
    tool: string,
    args: Record<string, unknown>,
    signal: AbortSignal,
  ) => Promise<{ content: Record<string, unknown>[]; isError?: boolean }>
  closed: AbortController
}
const result = z.strictObject({
  assessment: assessmentInput
    .omit({ role: true, versionId: true, sha256: true, hostReview: true })
    .extend({
      hostReview: assessmentInput.shape.hostReview
        .unwrap()
        .omit({ freshContext: true, subagent: true }),
    })
    .optional(),
  items: sceneReviewSchema.shape.items.optional(),
  review: resourceReview.omit({ sha256: true }).optional(),
})
const parse = (s: string) =>
  JSON.parse(
    s
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, ''),
  )
const observed = z.strictObject({
  visibleFrames: z.number().int().nonnegative(),
  audioReceived: z.boolean().optional(),
  video: z.string().trim().min(2).optional(),
  audio: z.string().trim().min(2).optional(),
  unreadable: z.boolean().optional(),
})
const instruction =
  'You are an independent reviewer. ' +
  reviewRole +
  ' Return {"unreadable":true} if required media are missing or inaccessible. '
export async function dispatchReview(input: {
  task: Task
  projectId: string
  key: string
  subjectId: string
  sha256: string
  host: string
  codex?: boolean
  model: string
  signal: AbortSignal
  authorized?: () => Promise<boolean>
  current: () => boolean
  connect: (ticket: string) => Child
}) {
  const { task, subjectId, sha256, host, model, signal } = input
  const v = task.versions.find(
    (x) => x.versionId === subjectId && x.sha256 === sha256,
  )
  const c = task.assetChecks?.find(
    (x) =>
      x.id === subjectId &&
      x.self.sha256 === sha256 &&
      x.host === host &&
      x.author === task.owner &&
      x.epoch === task.epoch &&
      x.self.verdict === 'passed',
  )
  // Expose only an opaque version, never the maker's judgments or scores.
  let variant: string | undefined
  if (c?.archive?.candidateId) {
    try {
      const data = JSON.parse(c.self.evidence)
      if (
        typeof data?.version === 'string' &&
        /^[a-f0-9]{64}$/.test(data.version) &&
        Array.isArray(data.scores)
      )
        variant = data.version
    } catch {
      /* ordinary asset review */
    }
  }
  const film = v && selfReviewed(task, v, host)
  const scenes = v ? pendingDirectorScenes(task, v, host) : undefined
  if (!film && !scenes?.length && !c) throw Error('须先完成指定媒体自检。')
  if (c?.other) return { status: 'already_reviewed', subjectId }
  const deadline = task.creative?.brief.limits?.deadlineMs
  if (
    (deadline !== undefined && deadline <= Date.now()) ||
    task.creative?.brief.limits?.maxCostUsd !== undefined
  )
    throw Error('本宿主无法核实预算，或已到截止时间。')
  const child = input.codex
    ? (await import('./codex-review-child')).withCodexReview
    : withReviewChild
  return child(
    { model, signal, audio: !variant },
    async (childSession, infer) => {
      const current = () =>
        input.current() &&
        !signal.aborted &&
        (deadline === undefined || Date.now() < deadline)
      const { token, revoke } = inviteReviewChild({
        sceneIds: film ? undefined : scenes?.map((s) => s.sceneId),
        childSession,
        current,
        projectId: input.projectId,
        taskId: task.taskId,
        epoch: task.epoch,
        subjectId,
        sha256,
      })
      const child = input.connect(token)
      const call = async (tool: string, args: Record<string, unknown>) => {
        if (!current() || (input.authorized && !(await input.authorized())))
          throw Error('授权已失效。')
        const { content, isError } = await child.call(tool, args, signal)
        if (isError || typeof content[0]?.text !== 'string')
          throw Error('子会话操作未成功。')
        return { meta: JSON.parse(content[0].text), blocks: content.slice(1) }
      }
      const media = (action: string, window?: number, received?: string[]) =>
        call('video_handoff_read', {
          view: 'media',
          media: { subjectId, sha256, action, window, received },
        })
      try {
        await call('cutroom_project', {
          action: 'open',
          key: input.key,
          reviewOnly: true,
        })
        const { meta } = await media('claim')
        const scope = meta.kinds.includes('image')
          ? 'One original still. Inspect contours, edges, legibility and isolated reuse. Its interval is an index only. No sound or motion is required.'
          : !meta.kinds.includes('video')
            ? 'Audio only. Check audible quality, content, completeness and suitability for reuse. No picture is required.'
            : meta.kinds.includes('audio')
              ? 'Inspect actual movement, viewpoint and synchronized original sound frame by frame in presentation order.'
              : 'Silent footage. Check movement, viewpoint and subject frame by frame. No sound is required.'
        for (const { window, start, end } of meta.windows) {
          const { meta: read, blocks } = await media('read', window)
          const frames: Buffer[] = [],
            answers: string[] = []
          let sound: Buffer | undefined
          for (const b of blocks) {
            if (typeof b.data !== 'string' || !read.challenge)
              throw Error('未收到媒体。')
            const bytes = Buffer.from(b.data, 'base64')
            if (b.type === 'image') frames.push(bytes)
            else if (b.type === 'audio' && !sound) sound = bytes
            else throw Error('媒体类型不匹配。')
            answers.push(
              createHash('sha256')
                .update(read.challenge)
                .update(bytes)
                .digest('hex'),
            )
          }
          if (
            !answers.length ||
            Boolean(sound) !== meta.kinds.includes('audio') ||
            Boolean(frames.length) !==
              meta.kinds.some((k: string) => k !== 'audio')
          )
            throw Error('轨道不全。')
          const text =
            instruction +
            scope +
            (sound ? soundAcknowledgement : '') +
            ' Return {visibleFrames,video,audio}. Count visible frames, one for a still and zero for audio only. State visible evidence and effect in video and what you heard and its sync in audio. Omit unavailable kinds. ' +
            JSON.stringify({
              start,
              end,
              pictureSeconds: read.pictureSeconds,
              object: meta.object,
            })
          const note = observed.parse(
            parse(
              await infer({
                model,
                signal,
                text,
                frames,
                sound,
                ffmpegPath:
                  v || variant
                    ? (findExecutable('ffmpeg') ?? undefined)
                    : undefined,
              }),
            ),
          )
          if (
            note.unreadable ||
            note.visibleFrames !== frames.length ||
            (sound &&
              (note.audioReceived !== true ||
                uncertainAudio(note.audio ?? ''))) ||
            Boolean(note.video) !== Boolean(frames.length) ||
            Boolean(note.audio) !== Boolean(sound)
          )
            throw Error('未完整接收媒体。')
          await media('confirm', window, answers)
        }
        const text =
          instruction +
          scope +
          ' Summarize only the originals received this time. Use absolute seconds for timed material. Return only the requested fields. ' +
          (film && v?.motionReview?.length ? semanticReviewInstruction : '') +
          (film
            ? explanationReview +
              ' Include assessment {summary,visual:"full",audio:"listened" or "none" for silence without a track,issues:[{at,severity,observation,change}],hostReview:{observations:[{at,kind,detail}],changes:[{at,before,after}],intentReviews:[{requestId,at,confirmed,observation}],playback:[{start,end,rate:1,sync}]}}. Use required or suggestion and video or audio. Give changes and a timed video observation per review window. Confirm only visible declared intent. For sound cover the full film continuously with sync observations at most eight seconds apart. Omit playback when no audio track exists.'
            : '') +
          (scenes?.length ? sceneReviewInstruction('items') : '') +
          (c
            ? variant
              ? ' Return review {verdict,reusable,evidence}. Use passed or rejected and a boolean. Independently score communication, movement, visual quality, transfer and stability as integers 0–5. Three passes. Five requires both inputs to be stable and clearly useful. Encode evidence as a JSON string containing {version:"' +
                variant +
                '",scores:[five scores],observations:["0–3 s observation and effect","3–7 s observation and effect"]}. Reject if verification is incomplete.'
              : ' Return review {verdict,reusable,evidence}. Use passed or rejected, a boolean and concrete observations with impact. For an object also include review.views {front,side,back} with separate observations.'
            : '') +
          JSON.stringify({
            object: meta.object,
            windows: meta.windows.map(
              ({
                window,
                start,
                end,
              }: {
                window: number
                start: number
                end: number
              }) => ({ window, start, end }),
            ),
            intents: film ? v?.intents : undefined,
            reviewWindows: film ? v?.motionReview : undefined,
            scenes: scenes?.map(({ sceneId, fingerprint, start, end }) => ({
              sceneId,
              fingerprint,
              start,
              end,
            })),
          })
        const answer = result.parse(
          parse(await infer({ model, signal, text, frames: [] })),
        )
        const submitted: unknown[] = []
        if (c && answer.review)
          submitted.push(
            (
              await call('video_resource_collect', {
                independentCheck: {
                  checkId: subjectId,
                  review: { ...answer.review, sha256 },
                },
              })
            ).meta,
          )
        if (scenes?.length && answer.items)
          submitted.push(
            (
              await call('video_handoff_note', {
                sceneReview: {
                  taskId: task.taskId,
                  epoch: task.epoch,
                  versionId: subjectId,
                  role: 'independent',
                  items: answer.items,
                },
              })
            ).meta,
          )
        if (film && answer.assessment)
          submitted.push(
            (
              await call('video_handoff_note', {
                assessment: {
                  ...answer.assessment,
                  versionId: subjectId,
                  role: 'independent',
                  sha256,
                  hostReview: {
                    ...answer.assessment.hostReview,
                    subagent: true,
                    freshContext: true,
                  },
                },
              })
            ).meta,
          )
        if (!submitted.length) throw Error('未取得独立意见。')
        return { status: 'submitted', subjectId, jobId: meta.jobId, submitted }
      } finally {
        revoke()
        child.closed.abort()
      }
    },
  )
}
