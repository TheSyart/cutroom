import { reviewRole } from './review-instructions'
import type { ReceivedWindows } from '../review/receipt-schema'
import { ReviewFailure } from './review-failure'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { IndependentMediaRoute } from './review-transport'
import type { ViewingReceipt } from '../review/panel'
import {
  soundAcknowledgement,
  uncertainAudio,
  audioTimeline,
} from './review-checks'
import type { reviewAcp } from './review-acp'
import { decodeForReview, reviewWindows, wavSlice } from './review-windows'

const hex = (b: string | Buffer) => createHash('sha256').update(b).digest('hex')
const compact = (s: string) =>
  s
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
const note = z
  .object({
    visibleFrames: z.number().int().nonnegative().optional(),
    audioReceived: z.boolean().optional(),
    unreadable: z.boolean().optional(),
    start: z.number().optional(),
    end: z.number().optional(),
    video: z.string().trim().min(1).max(4096),
    audio: z.string().trim().min(1).max(4096).optional(),
  })
  .strict()
// Bounded, process-only recovery for unfinished ordinary reviews. No media,
// no client-supplied IDs, no sharing between seats or formal review passes.
const pending = new Map<
  string,
  { when: number; answer: string; origin: string }
>()
const lifetime = 30 * 60 * 1000

export function windowedReview({
  stateRoot,
  model,
  recipient,
  av,
  calibration = '',
  infer,
  maxCostUsd,
  windowLimit,
  hostSession,
}: {
  stateRoot: string
  model: string
  recipient: string
  av: boolean
  calibration?: string
  infer: typeof reviewAcp
  maxCostUsd: number
  windowLimit?: number
  hostSession?: string
}): IndependentMediaRoute {
  const verified = av && /^[0-9a-f]{64}$/.test(calibration)
  return {
    source: 'configured',
    recipient,
    independent: true,
    windowed: true,
    maxCostUsd,
    video: true,
    audio: av,
    calibrations: verified ? [{ model, calibration }] : [],
    async send(call) {
      const { sessionId, signal, system, brief, panel, media, ffmpegPath } =
        call
      if (!ffmpegPath || !media.length || (panel && !verified))
        throw Error('Review unavailable')
      const spec = JSON.parse(brief)
      const primary = spec.end - spec.start
      const folder = join(
        stateRoot,
        'review-inference',
        z.uuid().parse(sessionId),
      )
      await mkdir(join(stateRoot, 'review-inference'), {
        recursive: true,
        mode: 0o700,
      })
      await mkdir(folder, { mode: 0o700 })
      const streams: ViewingReceipt['streams'] = []
      const consumed: { sha256: string; seconds: number }[] = []
      const delivered: ReceivedWindows = []
      const history: {
        reference?: number
        start: number
        end: number
        video: string
        audio?: string
      }[] = []
      // Bound prompt growth without cutting off the stored observation or
      // dropping windows. Mark any abbreviation visible to the next model.
      const excerpts = (items: typeof history, limit: number) => {
        const shorten = (v?: string) =>
          v && v.length > limit ? v.slice(0, limit) + '…[excerpt]' : v
        return items.map((h) => ({
          ...h,
          video: shorten(h.video),
          audio: shorten(h.audio),
        }))
      }
      const indexes = [...new Set(media.map((m) => m.reference))]
      let previous = ''
      let sequence = 0
      const save = async (key: string, value: unknown) =>
        writeFile(join(folder, key + '.json'), JSON.stringify(value), {
          mode: 0o600,
          flag: 'wx',
        })
      const resumed: { window: number; origin: string }[] = []
      const keys: string[] = []
      let checkpoint: (() => void) | undefined
      const request = async (
        text: string,
        frames: Buffer[],
        sound?: Buffer,
      ) => {
        await call.beforeInference?.()
        signal.throwIfAborted()
        const input = {
          model,
          previous,
          text,
          images: frames.map(hex),
          audio: sound && hex(sound),
        }
        const key =
          !hostSession && !panel && call.retryScope && frames.length
            ? hex(
                JSON.stringify([stateRoot, recipient, call.retryScope, input]),
              )
            : undefined
        const cached = key ? pending.get(key) : undefined
        checkpoint = undefined
        let answer: string
        if (cached && Date.now() - cached.when < lifetime) {
          answer = cached.answer
          resumed.push({ window: sequence, origin: cached.origin })
        } else {
          try {
            answer = await infer({ model, signal, text, frames, sound })
          } catch (error) {
            signal.throwIfAborted()
            if (error instanceof ReviewFailure) throw error
            throw new ReviewFailure('review_inference_failed')
          }
          if (key)
            checkpoint = () => {
              pending.set(key, {
                answer,
                when: Date.now(),
                origin: sessionId,
              })
              while (pending.size > 128)
                pending.delete(pending.keys().next().value!)
            }
        }
        if (key) keys.push(key)
        signal.throwIfAborted()
        const record = { ...input, answer }
        previous = hex(JSON.stringify(record))
        await save('call-' + sequence++, record)
        return answer
      }
      const rules =
        reviewRole +
        ' Describe uncertainty about movement or sound. Levels are timing aids only.'
      for (const reference of indexes) {
        const pair = media.filter((m) => m.reference === reference)
        const video = pair.find((m) => m.kind === 'video'),
          audio = pair.find((m) => m.kind === 'audio')
        if (
          (!av && audio) ||
          !video ||
          pair.length !== (audio ? 2 : 1) ||
          (panel && !audio)
        )
          throw Error('Expected a video track')
        const seconds = video.referenceDuration ?? primary
        const offset =
          reference === undefined
            ? spec.start
            : spec.standards.references[reference].viewed.start
        const vp: ViewingReceipt['streams'][number]['portions'] = [],
          ap: typeof vp = []
        await decodeForReview(
          ffmpegPath,
          pair,
          seconds,
          signal,
          async (pts, read) => {
            const windows = reviewWindows(pts, seconds, audio?.units)
            if (
              windowLimit !== undefined &&
              history.length + windows.length > windowLimit
            )
              throw new ReviewFailure('review_window_limit')
            for (const w of windows) {
              signal.throwIfAborted()
              const frames = await read(w.video)
              const sound =
                audio && w.audio
                  ? wavSlice(audio.data, audio.units!, w.audio)
                  : undefined
              const start = offset + w.video.start,
                end = offset + w.video.end
              const info = {
                reference,
                start,
                end,
                pictureSeconds: pts
                  .slice(w.video.first, w.video.first + w.video.count)
                  .map((t) => offset + t / 1e6),
                audioTimeline:
                  sound && audioTimeline(sound, offset + w.audio!.start),
                preceding: excerpts(
                  history.filter((h) => h.reference === reference).slice(-2),
                  600,
                ),
              }
              const text =
                rules +
                ' All frames for this interval are supplied in time order. pictureSeconds lists presentation starts, continuing until the next frame or the interval end. Include the last frame. Return integer visibleFrames by counting the actual visible images. Never infer the count from the timestamps. For placeholders, missing media or a mismatch, return {"unreadable":true}. Use absolute pictureSeconds for first and last states, direction, speed, relative position, cause, focus and risks of misreading. Return video as a string.' +
                (sound
                  ? (hostSession ? soundAcknowledgement : '') +
                    ' Include audio as a string. State the actual synchronized sound, time and relationship to a specific action.'
                  : ' No audio track. Omit audio.') +
                ' Return only the specified fields. Do not copy metadata. Limit each observation to 180 characters. ' +
                JSON.stringify(info)
              let answer = await request(text, frames, sound)
              if (hostSession && maxCostUsd === 0) {
                let raw
                try {
                  raw = JSON.parse(compact(answer))
                } catch {
                  raw = undefined
                }
                if (
                  raw === undefined ||
                  (raw?.visibleFrames === frames.length &&
                    !raw.unreadable &&
                    (!sound || raw.audioReceived === true) &&
                    !note.safeParse(raw).success)
                ) {
                  answer = await request(
                    ' The previous format was invalid. Rewatch this interval and preserve the judgments. Report unreadable if inaccessible. ' +
                      text,
                    frames,
                    sound,
                  )
                }
              }
              let observation: z.infer<typeof note>
              try {
                const raw = JSON.parse(compact(answer))
                if (
                  (hostSession && raw?.visibleFrames !== frames.length) ||
                  (hostSession && sound && raw?.audioReceived !== true) ||
                  raw?.unreadable === true ||
                  (raw?.visibleFrames !== undefined &&
                    raw.visibleFrames !== frames.length)
                )
                  throw new ReviewFailure('review_media_unreadable')
                observation = note.parse(raw)
                // Some providers accept attachments but expose only a textual
                // placeholder to the model. Never checkpoint that as a view.
                const placeholder =
                  /\[\s*unsupported (?:image|audio|video)\s*\]|(?:所有|全部)(?:图像|画面|图片)(?:均|都)?(?:无法(?:显示|解析|读取)|不可见)|(?:无法|未能)(?:读取|接收|解析)(?:任何|全部)(?:图像|画面|图片)/i
                if (
                  (sound && uncertainAudio(observation.audio ?? '')) ||
                  placeholder.test(observation.video) ||
                  placeholder.test(observation.audio ?? '')
                )
                  throw new ReviewFailure('review_media_unreadable')
              } catch (error) {
                if (error instanceof ReviewFailure) throw error
                throw new ReviewFailure('review_response_invalid')
              }
              if (
                (observation.start !== undefined ||
                  observation.end !== undefined) &&
                (observation.start !== start || observation.end !== end)
              )
                throw new ReviewFailure(
                  'review_response_invalid',
                  'Unexpected window timestamps',
                )
              if (Boolean(sound) !== Boolean(observation.audio))
                throw new ReviewFailure(
                  'review_response_invalid',
                  'Missing or unexpected audio notes',
                )
              if (hostSession && reference === undefined) {
                const tracks: ReceivedWindows[number]['tracks'] = [
                  {
                    kind: 'video',
                    first: w.video.first,
                    count: w.video.count,
                    sha256: hex(Buffer.concat(frames)),
                  },
                ]
                if (sound && w.audio)
                  tracks.push({
                    kind: 'audio',
                    first: w.audio.first,
                    count: w.audio.count,
                    sha256: hex(sound),
                  })
                delivered.push({
                  start: w.video.start,
                  end: w.video.end,
                  tracks,
                  confirmedAt: Date.now(),
                })
              }
              checkpoint?.()
              history.push({
                reference,
                start,
                end,
                video: observation.video,
                audio: observation.audio,
              })
              vp.push({ ...w.video, context: previous })
              if (w.audio) ap.push({ ...w.audio, context: previous })
            }
          },
        )
        for (const m of pair) {
          streams.push({
            reference,
            sha256: m.sha256,
            kind: m === video ? 'video' : 'audio',
            units: m.units!,
            portions: m === video ? vp : ap,
          })
          consumed.push({ sha256: m.sha256, seconds })
        }
      }
      const text =
        rules +
        ' Summarize the following chronological observations from this viewing only. Preserve uncertainties. Explain whether cause, action and result read, with specific obstruction, scale or pacing issues. Distinguish camera movement from subject movement and avoid guessing intent. Entries marked reference are separate material. Each at value must be numeric, at or after its window start and strictly before its end. ' +
        system +
        '\n' +
        brief +
        '\n' +
        JSON.stringify(
          excerpts(
            history,
            Math.min(4096, Math.max(180, Math.floor(40000 / history.length))),
          ),
        )
      let answer = await request(text, [])
      // Repair serialization in the original child only. Never retry a
      // verdict, a missing media acknowledgment or an authorization failure.
      if (hostSession && maxCostUsd === 0 && call.formatErrors) {
        for (let round = 0; round < 2; round++) {
          let parsed: unknown
          try {
            parsed = JSON.parse(compact(answer))
          } catch {
            parsed = undefined
          }
          if (parsed && typeof parsed === 'object' && 'unreadable' in parsed)
            break
          const errors =
            parsed === undefined ? ['JSON syntax'] : call.formatErrors(parsed)
          if (!errors.length) break
          answer = await request(
            ' Repair only the JSON structure of the previous summary. Preserve observations, all issues, severity and conclusions. Do not invent missing evidence. Resend the full object under the original requirements. Validation error ' +
              JSON.stringify(errors) +
              '\n' +
              system,
            [],
          )
        }
      }
      await call.beforeInference?.()
      const receipt = panel
        ? { sessionId, viewer: panel.viewer, model, calibration, streams }
        : undefined
      await save('coverage', {
        sessionId,
        model,
        streams,
        previous,
        receipt,
        resumed,
        hostSession: hostSession && hex(hostSession),
      })
      for (const key of keys) pending.delete(key)
      return {
        consumed,
        text: compact(answer),
        receipt,
        ...(hostSession && { windows: delivered }),
      }
    },
  }
}
