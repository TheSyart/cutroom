import {
  partAnimationPatch,
  partAddress,
  partEventStarts,
  samplePartAnimation,
} from './motion-part-animation'
import { createScene3dTools } from './scene3d-tools'
import {
  authorizedMotionIntensity,
  motionIntensitySchema,
} from './motion-intensity'
import { z } from 'zod'
import { projectOperation } from './mcp-operation'
import { currentTurnSource } from '../harness/host/turn-source'
import type { Agent } from '../harness/agent/agent'
import {
  UserQuestionDismissed,
  type UserQuestionService,
} from '../harness/questions/service'
import type { AttachmentStore } from '../attachments/store'
import { imageDimensions } from '../attachments/image-dimensions'
import type { ContentBlock } from '../llm/types'
import {
  defineTool,
  ToolError,
  type ToolRunContext,
} from '../harness/tools/definition'
import { resolveCanvasSize } from './canvas-size'
import {
  formatMotionProposalMarkdown,
  motionBeginSchema,
  motionInspectStepSchema,
  motionObjectStepSchema,
  motionProposeSchema,
  motionStepSchema,
} from './motion-authoring'
import { timelineLayout } from './timeline'
import { motionVisualParts } from './motion-parts'
import { motionPartAddressSchema, setMotionPartSchema } from './types'
import { motionPartTargetSchema, type MotionTarget } from './motion-authoring'
import type { VideoProjectService } from './project-store'

const OPT_APPROVE_ONCE = '同意本次制作'
const OPT_APPROVE_PROJECT = '同意且本工程后续直接制作'
const OPT_DECLINE = '暂不需要'

export interface MotionToolsDeps {
  onMediaStage?: import('./project-tool-types').VideoProjectToolDeps['onMediaStage']
  questions?: Pick<UserQuestionService, 'ask'>
  attachments?: AttachmentStore
  visionRecipient?(agent: Agent): { label: string; scope: string } | null
  emit?(event: {
    event: 'video_project_changed'
    session_id: string
    revision: number
    totalDuration: number
  }): void
}

function readPart(
  target: MotionTarget,
  address: {
    sceneId: string
    objectId: string
    partId?: string
    frame?: number
  },
) {
  const scene = target.project.motionScenes?.find(
    (s) => s.id === address.sceneId,
  )
  const object = scene?.objects.find((o) => o.id === address.objectId)
  if (!scene || !object)
    throw new ToolError('找不到指定动效场景或对象。', 'motion_object_missing')
  const parts = motionVisualParts(object, scene).filter(
    (p) => !address.partId || p.id === address.partId,
  )
  if (address.partId && !parts.length)
    throw new ToolError('找不到指定动效部件。', 'motion_part_missing')
  const starts = partEventStarts(scene.objects)
  return {
    ...(address.frame !== undefined
      ? {
          frame: address.frame,
          samples: parts.map((part) => ({
            partId: part.id,
            ...samplePartAnimation(
              part,
              starts.get(partAddress(object.id, part.id)) ?? 0,
              address.frame!,
            ),
            soundClip: part.soundClipId
              ? target.project.clips.find((c) => c.id === part.soundClipId)
              : undefined,
          })),
        }
      : {}),
    sceneId: scene.id,
    objectId: object.id,
    projectId: target.project.projectId,
    revision: target.project.revision,
    runId: target.runId,
    generation: target.generation,
    sceneVersion: scene.version,
    fps: 30,
    parts,
  }
}

export function createMotionTools(
  service: VideoProjectService,
  requestScope: (agent: Agent) => string | undefined,
  deps: MotionToolsDeps = {},
) {
  function context(call: ToolRunContext) {
    const agent = call.agent
    if (!agent || agent.owner !== undefined)
      throw new ToolError(
        '动效制作需要当前工程会话。',
        'workspace_session_required',
      )
    const scope = requestScope(agent)
    if (!scope)
      throw new ToolError('无法确认当前模型。', 'motion_model_missing')
    return {
      agent,
      ctx: {
        sessionId: agent.id,
        scope,
        turn: projectOperation.getStore()?.turn ?? agent.position.turn,
        precisionTurn:
          currentTurnSource(agent.session.events) === 'video-precision-edit',
        external: projectOperation.getStore()?.source === 'external_mcp',
        signal: call.signal,
      },
    }
  }

  return [
    ...createScene3dTools(service, context),
    defineTool({
      name: 'video_motion_part_read',
      category: 'editing',
      description:
        'Read stable editable parts of an existing motion object. Optional source frame returns resolved start, visibility, translation, scale, opacity and linked sound clip, with actual rotation, duration in local frames (30 fps), and project revision or draft runId/generation.',
      input: motionPartAddressSchema.partial({ partId: true }).extend({
        frame: z.number().int().nonnegative().max(2592000).optional(),
      }),
      isConcurrencySafe: () => true,
      execute: async (args, call) =>
        JSON.stringify(
          readPart(await service.motionTarget(context(call).ctx, true), args),
        ),
    }),
    defineTool({
      name: 'video_motion_part_set',
      category: 'editing',
      description:
        'Update only the named existing visual part. Positive rotationDegrees turns clockwise from zero by this total angle over durationFrames (30 fps), then holds. Set startFrame or dependsOn (start/end, local offsetFrames). Clear the old anchor with null when switching. Translation and scale are target values over durationFrames, opacity specifies from/to. Bind an existing soundEffect audio clip by soundClipId to place it at this event; downstream dependent sounds follow edits. Omitted values are preserved. Supply the revision or draft runId/generation from video_motion_part_read. Returns the saved part. One undoable project command.',
      input: motionPartAddressSchema
        .extend({
          ...partAnimationPatch.shape,
          rotationDegrees: setMotionPartSchema.shape.rotationDegrees,
          durationFrames: setMotionPartSchema.shape.durationFrames,
          ...motionPartTargetSchema.shape,
        })
        .refine(
          (a) =>
            a.rotationDegrees !== undefined ||
            a.durationFrames !== undefined ||
            Object.keys(partAnimationPatch.shape).some(
              (k) => a[k as keyof typeof a] !== undefined,
            ),
          '请指定转动角度或持续帧数。',
        )
        .refine(
          (a) =>
            a.runId
              ? a.expectedGeneration !== undefined &&
                a.expectedRevision === undefined
              : a.expectedRevision !== undefined &&
                a.expectedGeneration === undefined,
          '请指定工程 revision 或草稿 runId 和 generation。',
        ),
      execute: async (args, call) => {
        const { runId, expectedGeneration, expectedRevision, ...patch } = args
        const target = await service.setMotionPart(
          context(call).ctx,
          { runId, expectedGeneration, expectedRevision },
          { type: 'setMotionPart', ...patch },
        )
        return JSON.stringify(readPart(target, patch))
      },
    }),
    defineTool({
      name: 'video_motion_set_intensity',
      category: 'editing',
      description:
        'Set the persistent project motion preference ONLY when the user explicitly requests a level: none (无, no new motion), low (低, restrained emphasis), medium (中, a legible change or relationship), high (高, expressive choreography with paced transitions and holds). Any level can apply to a highlight or the whole film. Affects future motion objects and their explicit revisions only. Preserve captions, cue timing and styles, clip edits and source audio. Read existing scenes and current setting with video_motion_read. Preserve agreed composition, scope and proposal approvals.',
      input: z.object({ motionIntensity: motionIntensitySchema }).strict(),
      execute: async (args, call) => {
        const { ctx } = context(call)
        await service.setMotionIntensity({
          sessionId: ctx.sessionId,
          motionIntensity: args.motionIntensity,
        })
        const current = await service.inspect(ctx.sessionId)
        deps.emit?.({
          event: 'video_project_changed',
          session_id: ctx.sessionId,
          revision: current.project.revision,
          totalDuration: timelineLayout(current.project).totalDuration,
        })
        return JSON.stringify({
          ...(await service.motionSettings({ sessionId: ctx.sessionId })),
          projectId: current.project.projectId,
          revision: current.project.revision,
        })
      },
    }),
    defineTool({
      name: 'video_motion_propose',
      category: 'editing',
      description:
        'Propose motion graphics for approval. Load motion-director, inventory existing media with video_project_read, and identify each needed source in scenes[].assetPlan. Reuse real assets first. If video_generate_image is visible, proactively plan missing visual props, illustrations and textures with a local fallback, even when the brief only asks for motion. Keep factual UI, labels and data editable. Confirm unspecified form (overlay/stage/stage_pip/mixed) and coverage first.',
      input: motionProposeSchema,
      isConcurrencySafe: () => false,
      execute: async (args, call) => {
        const { agent, ctx } = context(call)
        const current = await service.inspect(ctx.sessionId)
        const reuse = args.scenes.flatMap((scene) =>
          (scene.assetPlan ?? []).filter((ref) => ref.source === 'reuse'),
        )
        const assetLibrary =
          ctx.precisionTurn &&
          reuse.some(
            (ref) =>
              !current.project.assets.some((entry) => entry.id === ref.assetId),
          )
            ? (await service.motionTarget(ctx)).project.assets
            : current.project.assets
        for (const ref of reuse) {
          const asset = assetLibrary.find((entry) => entry.id === ref.assetId)
          if (
            !asset ||
            asset.kind === 'audio' ||
            current.missingAssetIds?.includes(ref.assetId)
          )
            throw new ToolError(
              `请从工程中选择可用的图片或视频，或为「${ref.key}」注明素材缺口与替代画法。`,
              'motion_proposal_asset_missing',
            )
        }
        const canvas = resolveCanvasSize(current.project.canvas)
        const stored = current.motionIntensity ?? 'none'
        const motionIntensity =
          args.motionIntensity ?? authorizedMotionIntensity(stored)
        if (stored !== 'none' && motionIntensity !== stored)
          throw new ToolError(
            '分镜强度与工程设置不同，请读取当前设置后重新提案。',
            'motion_intensity_changed',
          )
        const detail = formatMotionProposalMarkdown(
          { ...args, motionIntensity },
          canvas,
        )
        let approved = false
        let persistent = false
        let feedback = ''

        if (deps.questions) {
          try {
            const outcome = await deps.questions.ask({
              agent,
              callId: call.callId,
              signal: call.signal,
              questions: [
                {
                  id: 'motion_proposal',
                  header: '动效方案建议',
                  question: `是否同意按以下动效方案制作？（共 ${args.scenes.length} 幕）`,
                  detail,
                  options: [
                    {
                      label: OPT_APPROVE_ONCE,
                      description: '同意按提案制作本次动效并应用画幅设置',
                    },
                    {
                      label: OPT_APPROVE_PROJECT,
                      description:
                        '同意本次提案，后续在本工程内可直接制作动效无需重复确认',
                    },
                    {
                      label: OPT_DECLINE,
                      description: '暂不制作动效，按普通剪辑继续',
                    },
                  ],
                },
              ],
            })
            if (outcome.outcome !== 'answered') {
              return JSON.stringify({
                approved: false,
                dismissed: true,
                instruction: '用户取消了动效提案确认，暂不制作动效。',
              })
            }
            const answer = outcome.answers.motion_proposal
            const choice = answer?.selected?.[0]?.trim() ?? ''
            feedback = answer?.custom?.trim() ?? ''
            if (choice === OPT_APPROVE_PROJECT) {
              approved = true
              persistent = true
            } else if (choice === OPT_APPROVE_ONCE) {
              approved = true
            } else if (choice === OPT_DECLINE) {
              approved = false
            } else if (feedback) {
              approved = false
            }
          } catch (cause) {
            if (cause instanceof UserQuestionDismissed) {
              return JSON.stringify({
                approved: false,
                dismissed: true,
                instruction: '用户取消了动效提案确认，暂不制作动效。',
              })
            }
            throw cause
          }
        } else {
          throw new ToolError(
            '当前环境无法发起动效方案确认。',
            'motion_approval_unavailable',
          )
        }

        if (!approved) {
          return JSON.stringify({
            approved: false,
            ...(feedback ? { feedback } : {}),
            instruction: feedback
              ? '请根据用户反馈调整动效方案，再重新调用 video_motion_propose。'
              : '用户暂不需要此动效方案，请继续普通剪辑或等待进一步指示。',
          })
        }

        call.signal.throwIfAborted()
        const settings = await service.motionSettings({
          sessionId: ctx.sessionId,
        })
        if (settings.motionIntensity !== stored)
          throw new ToolError(
            '审核期间工程动效强度已改变，请按新设置重新提案。',
            'motion_intensity_changed',
          )
        let revision = current.project.revision
        let nextCanvas = resolveCanvasSize(current.project.canvas)
        let canvasUpdated = false

        if (args.canvasChange) {
          const updated = await service.applyMotionCanvas(ctx, revision, {
            type: 'updateCanvas',
            aspectRatio: args.canvasChange.aspectRatio,
            ...(args.canvasChange.backdrop !== undefined
              ? { backdrop: args.canvasChange.backdrop }
              : {}),
          })
          revision = updated.project.revision
          nextCanvas = resolveCanvasSize(updated.project.canvas)
          canvasUpdated = true
          if (!updated.draft)
            deps.emit?.({
              event: 'video_project_changed',
              session_id: ctx.sessionId,
              revision,
              totalDuration: timelineLayout(updated.project).totalDuration,
            })
        }

        await service.grantMotionConsent(ctx.sessionId, {
          persistent,
          motionIntensity,
        })
        return JSON.stringify({
          approved: true,
          persistent,
          motionIntensity,
          revision,
          canvasUpdated,
          canvas: nextCanvas,
          nextStep: args.scenes.some((scene) =>
            scene.assetPlan?.some((asset) => asset.source === 'generate'),
          )
            ? '分镜已批准。先用 video_generate_image 制作提案中缺少的素材，沿用工具的订阅授权。成功后用返回的真实 assetId；被拒绝或工具不可用时直接采用提案中的替代画法。用 video_motion_read 刷新版本，在 video_motion_begin.assets 绑定 key，再用 cm.asset(key) 绘制、审片。'
            : '复用提案中的素材。使用当前 revision 调用 video_motion_begin 分层制作，逐幕 inspect 后提交。',
        })
      },
    }),
    defineTool({
      name: 'video_motion_read',
      category: 'editing',
      description:
        'Read motion consent state, canvas size, saved scenes, or one object by sceneId + objectId. includeSpeechAnchors ({ startSeconds, endSeconds }) returns timeline-mapped ASR token timestamps when present, otherwise segment bounds. Use the reported precision when anchoring a beat.',
      input: z
        .object({
          sceneId: z.string().max(128).optional(),
          objectId: z.string().max(128).optional(),
          sceneOffset: z.number().int().min(0).max(5000).default(0),
          includeSpeechAnchors: z
            .object({
              startSeconds: z.number().finite().min(0).max(86_400),
              endSeconds: z.number().finite().positive().max(86_400),
            })
            .strict()
            .optional(),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, call) => {
        const { ctx } = context(call)
        const target = await service.motionTarget(ctx, true)
        const scenes = target.project.motionScenes ?? []
        const scene = scenes.find((s) => s.id === args.sceneId)
        if (args.sceneId && !scene)
          throw new ToolError('找不到指定动效场景。', 'motion_scene_missing')
        const object = scene?.objects.find((o) => o.id === args.objectId)
        if (args.objectId && !object)
          throw new ToolError('找不到指定动效对象。', 'motion_object_missing')
        const work = service.motion.latest(ctx.sessionId)

        let speechAnchors:
          | Array<{
              timelineStart: number
              timelineEnd: number
              localStart: number
              precision: 'token' | 'segment'
              text: string
            }>
          | undefined
        if (args.includeSpeechAnchors) {
          const { startSeconds, endSeconds } = args.includeSpeechAnchors
          const inspected = await service.inspect(ctx.sessionId)
          const assetIds = [
            ...new Set(
              target.project.clips
                .filter((clip) => !clip.muted && clip.volume > 0)
                .map((clip) => clip.assetId),
            ),
          ]
          const transcripts = await service
            .transcripts(inspected, assetIds)
            .catch(() => new Map())
          const anchors: NonNullable<typeof speechAnchors> = []
          for (const clip of target.project.clips) {
            if (clip.muted || clip.volume <= 0) continue
            const clipStart = clip.timelineStart
            const clipEnd =
              clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed
            if (clipEnd <= startSeconds || clipStart >= endSeconds) continue
            const tr = transcripts.get(clip.assetId)
            if (!tr) continue
            const items = tr.tokens?.length ? tr.tokens : tr.segments
            for (const tok of items) {
              if (tok.end <= clip.sourceIn || tok.start >= clip.sourceOut)
                continue
              const tlStart =
                clipStart +
                (Math.max(clip.sourceIn, tok.start) - clip.sourceIn) /
                  clip.speed
              const tlEnd =
                clipStart +
                (Math.min(clip.sourceOut, tok.end) - clip.sourceIn) / clip.speed
              if (tlEnd <= startSeconds || tlStart >= endSeconds) continue
              anchors.push({
                precision: tr.tokens?.length ? 'token' : 'segment',
                timelineStart: Math.round(tlStart * 1000) / 1000,
                timelineEnd: Math.round(tlEnd * 1000) / 1000,
                localStart: Math.round((tlStart - startSeconds) * 1000) / 1000,
                text: tok.text.trim(),
              })
            }
          }
          anchors.sort((a, b) => a.timelineStart - b.timelineStart)
          speechAnchors = anchors.slice(0, 600)
        }

        return JSON.stringify({
          motionIntensity: (
            await service.motionSettings({ sessionId: ctx.sessionId })
          ).motionIntensity,
          authoringIntensity: target.motionIntensity ?? null,
          motionAuthorized: target.motionAuthorized,
          canvas: resolveCanvasSize(target.project.canvas),
          revision: target.project.revision,
          liveRevision: target.liveRevision,
          lastMutation: target.lastMutation ?? target.project.lastMutation,
          generation: target.generation,
          runId: target.runId,
          work: work && {
            workId: work.id,
            seq: work.seq,
            status: work.status,
            target: work.target,
            message: work.message,
          },
          nextSceneOffset:
            !scene && args.sceneOffset + 30 < scenes.length
              ? args.sceneOffset + 30
              : null,
          scenes: (scene
            ? [scene]
            : scenes.slice(args.sceneOffset, args.sceneOffset + 30)
          ).map((s) => ({
            ...s,
            objects: s.objects.map((item) => ({
              id: item.id,
              name: item.name,
              bounds: item.bounds,
              layer: item.layer ?? 'stage',
              markerCount: item.markers.length,
              parts: motionVisualParts(item, s),
            })),
          })),
          object,
          ...(speechAnchors !== undefined ? { speechAnchors } : {}),
        })
      },
    }),
    defineTool({
      name: 'video_motion_inspect_film',
      category: 'editing',
      description:
        'Read-only one-second timeline motion audit for the saved film or approved precision draft. Includes head/tail gaps, identified foreground subject pixels with global camera/background removed, reading holds and unverified intervals. Follow nextSecond to null for whole-film evidence. Review the footage for semantic meaning.',
      input: z
        .object({
          startSecond: z.number().int().min(0).max(86400).default(0),
          maxSeconds: z.number().int().min(1).max(120).default(30),
        })
        .strict(),
      isConcurrencySafe: () => true,
      execute: async (args, call) => {
        const { ctx } = context(call)
        const read = () => service.motionTarget(ctx, true)
        const target = await read()
        const evidence = await service.inspectMotionFilm(
          ctx.sessionId,
          target.project,
          { ...args, signal: ctx.signal },
        )
        const latest = await read()
        if (
          target.project.revision !== latest.project.revision ||
          target.runId !== latest.runId ||
          target.generation !== latest.generation
        )
          throw new ToolError(
            '检查期间工程已修改，请重新检查当前版本。',
            'motion_target_changed',
          )
        return JSON.stringify({
          projectId: target.project.projectId,
          revision: target.project.revision,
          runId: target.runId,
          generation: target.generation,
          ...evidence,
        })
      },
    }),
    defineTool({
      name: 'video_motion_begin',
      category: 'editing',
      description:
        'Start a transactional animation scene after user consent (via video_motion_propose or approved precision treatment). Choose mode: overlay (keep original video untouched), stage (motion-led full canvas, optionally after canvas ratio upgrade), or stage_pip (motion stage + talking-head portrait window with pip preset/sourceCrop/focus). For an explicitly requested final scene through the end of the film, set extendToProjectEnd:true to include the last output frame. Leave it unset for authored gaps. Use scene3d for editable three-dimensional parts, independent camera and lights; this runs through the same inspect and finish steps, and can be composed with ordinary 2D objects. Supports scene-level style, SVG defs, background, assets and designBrief. Omit hideProjectCaptions to retain caption visibility; change it only on a separate explicit user request. Every intensity and stage composition preserves project captions by default.',
      input: motionBeginSchema,
      execute: async (args, call) =>
        JSON.stringify(await service.motion.begin(context(call).ctx, args)),
    }),
    defineTool({
      name: 'video_motion_object',
      category: 'editing',
      description:
        'Draw one object (`object`) OR batch-upsert up to 24 objects (`objects: [...]`) in the open scene. Supports declarative `cues` (speech-anchored timestamps), `enter`/`exit` animation presets (hides elements before `at` so stages build progressively), HTML/SVG/canvas, optional `draw(root,t,frame,gsap,cm)` body (may use `cm.cue(key)` and `cm.enter`/`cm.exit`), bounds in canvas pixels, layer, and local frame markers. Pass latest seq from receipt.',
      input: motionObjectStepSchema,
      execute: async (args, call) =>
        JSON.stringify(await service.motion.object(context(call).ctx, args)),
    }),
    defineTool({
      name: 'video_motion_inspect',
      category: 'editing',
      description:
        'Inspect the current open motion scene before finishing: runs automated DOM/layout/font-floor (>=28px)/PiP-intrusion/subtitle-collision/static-frame checks, samples declared action beats, and compares isolated subject pixels with camera motion removed. Reports deliberate reading holds and returns a keyframe contact sheet + 390px mobile legibility preview to vision models. Call this before video_motion_finish and fix any P0/P1 defects with video_motion_object.',
      input: motionInspectStepSchema,
      execute: async (args, call) => {
        const { agent, ctx } = context(call)
        const result = await service.motion.inspectWork(ctx, args)
        const { contactSheetJpeg, mobilePreviewJpeg, ...report } =
          result.inspection
        const meta = {
          workId: result.workId,
          seq: result.seq,
          canvas: result.canvas,
          audit: report,
          reviewChecklist: [
            '核验最小字号是否 >= 28px（390px 手机端窄屏是否一眼清晰）',
            '核验文字与图形是否留在内容区内、未侵入人像小窗禁区、未压底部字幕',
            '核验入场/展开/峰值/停留四帧是否存在真实因果动作且落定后可读',
            '如发现裁切、重叠、留白失衡或敷衍感，请立即用 video_motion_object 精修对应对象再复检',
          ],
        }
        const recipient = deps.visionRecipient?.(agent)
        if (!recipient || !deps.attachments) return JSON.stringify(meta)
        const content: ContentBlock[] = []
        const attachImage = (bytes: Uint8Array | undefined, name: string) => {
          if (!bytes?.length) return
          const stored = deps.attachments!.save({
            raw: bytes,
            name,
            mime: 'image/jpeg',
          })
          const size = imageDimensions(bytes)
          content.push({
            type: 'image',
            recipientScope: recipient.scope,
            attachment: {
              attachmentId: stored.id,
              mediaType: stored.mime,
              bytes: stored.size,
              ...(size ?? {}),
            },
          })
        }
        attachImage(contactSheetJpeg, `motion-inspect-${result.seq}-sheet.jpg`)
        attachImage(
          mobilePreviewJpeg,
          `motion-inspect-${result.seq}-mobile390.jpg`,
        )
        content.push({ type: 'text', text: JSON.stringify(meta) })
        return content.length > 1 ? { content } : JSON.stringify(meta)
      },
    }),
    defineTool({
      name: 'video_motion_finish',
      category: 'editing',
      description:
        'Run final start/middle/last craft preflight (rejecting static or empty scenes and PiP intrusions), then save one undoable revision or stage once in the approved precision draft. Supply latest workId and expectedSeq.',
      input: motionStepSchema,
      execute: async (args, call) => {
        deps.onMediaStage?.(call, 'placing')
        return JSON.stringify(
          await service.motion.finish(context(call).ctx, args),
        )
      },
    }),
    defineTool({
      name: 'video_motion_cancel',
      category: 'editing',
      description:
        'Discard the current unfinished drawing without changing saved animation or the timeline.',
      input: motionStepSchema,
      execute: async (args, call) =>
        JSON.stringify(await service.motion.cancel(context(call).ctx, args)),
    }),
  ]
}
