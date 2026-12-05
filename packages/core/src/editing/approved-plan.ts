import {
  authorizedMotionIntensity,
  motionIntensityLabels,
} from './motion-intensity'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { editTreatmentSchema } from './edit-run'
import {
  formatMotionProposalMarkdown,
  motionProposeSchema,
} from './motion-authoring'
import { resolveCanvasSize } from './canvas-size'
import type { VideoProjectResult } from './types'

/** Optional execution detail shown verbatim with the plan before the user signs. */
const completeExecutionSchema = z.discriminatedUnion('tool', [
  z
    .object({
      tool: z.literal('video_propose_treatment'),
      arguments: editTreatmentSchema,
    })
    .strict(),
  z
    .object({
      tool: z.literal('video_motion_propose'),
      arguments: motionProposeSchema,
    })
    .strict(),
])
// Advertise the existing tool's arguments once in the model catalogue. At dispatch
// validate every field against that tool's actual schema before presenting the plan.
export const editingExecutionSchema = z
  .object({
    tool: z.enum(['video_propose_treatment', 'video_motion_propose']),
    arguments: z
      .record(z.string(), z.unknown())
      .describe('Complete arguments of the named editing tool.'),
  })
  .strict()
  .pipe(completeExecutionSchema)
export type EditingExecution = z.infer<typeof completeExecutionSchema>

function normalized(execution: EditingExecution): EditingExecution {
  if (execution.tool === 'video_propose_treatment')
    return {
      tool: execution.tool,
      arguments: {
        ...execution.arguments,
        captionPolicy: execution.arguments.captionPolicy ?? 'auto',
      },
    }
  return execution
}

export function editingPlanScope(
  snapshot: VideoProjectResult,
  recipient: string,
) {
  return {
    projectId: snapshot.project.projectId,
    projectPath: snapshot.projectPath,
    revision: snapshot.project.revision,
    canvas: resolveCanvasSize(snapshot.project.canvas),
    ...(snapshot.motionIntensity
      ? { motionIntensity: snapshot.motionIntensity }
      : {}),
    recipient,
  }
}
export type EditingPlanScope = ReturnType<typeof editingPlanScope>

export function executionReviewMarkdown(
  plan: string,
  execution: EditingExecution,
  scope: EditingPlanScope,
): string {
  const json = JSON.stringify(normalized(execution).arguments, null, 2)
  // Keep arbitrary user-supplied scene/brief strings inside the visible fenced block.
  const fence = '`'.repeat(
    Math.max(
      3,
      ...[...json.matchAll(/`+/g)].map(([ticks]) => ticks.length + 1),
    ),
  )
  const label =
    execution.tool === 'video_propose_treatment' ? '精剪方案' : '动效分镜'
  const level = scope.motionIntensity ?? 'none'
  const hasMotion =
    execution.tool === 'video_motion_propose' ||
    Boolean(execution.arguments.motionPlan?.length)
  const effective =
    execution.arguments.motionIntensity ??
    (hasMotion ? authorizedMotionIntensity(level) : level)
  const effect =
    execution.tool === 'video_propose_treatment'
      ? '确认后按这些字段执行精剪。如工程没有剪辑思路文件，将据此建立 editing-brief.md。'
      : '确认后制作本次分镜，并应用明细中声明的画幅调整。'
  // Put host-authored details before free Markdown (including unclosed fences or comments).
  // The normal project card still gets its title from the first heading.
  const heading = /^#\s+([^\r\n]+)/.exec(plan)
  const escape = (text: string) => text.replace(/[\\`*_[\]<>!#~&]/g, '\\$&')
  const title = heading ? escape(heading[1]!) : label
  return [
    `# ${title}`,
    '## 随计划签字的执行明细',
    `工程：${escape(scope.projectPath)} · 当前画幅：${scope.canvas.aspectRatio} · ${label}${scope.motionIntensity ? ' · 工程动效强度：' + motionIntensityLabels[scope.motionIntensity] : ''}`,
    effect,
    ...(hasMotion ? ['本次动效强度：' + motionIntensityLabels[effective]] : []),
    fence + 'json',
    json,
    fence,
    '## 计划正文',
    heading ? plan.slice(heading[0].length).trimStart() : plan,
  ].join('\n\n')
}

/** Ordinary Markdown is reusable only when its complete body has the same field values.
 * Extra prose, conditions, tables, Markdown links and hidden comments require fresh review.
 */
function matchesPlainTreatment(
  markdown: string,
  execution: EditingExecution,
  scope: EditingPlanScope,
) {
  if (execution.tool !== 'video_propose_treatment') return false
  const t = execution.arguments
  if (
    t.allowNonLinear ||
    t.coldOpenHook ||
    t.beats?.length ||
    t.fixedCaptionStyle ||
    t.projectBrief ||
    t.speechAnchors?.length ||
    t.excludedAssetIds?.length ||
    t.motionIntensity ||
    t.motionCoverage ||
    t.motionPlan?.length
  )
    return false
  const fields: Record<string, string> = {}
  const lines = markdown
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (!/^#\s+(?:精剪方案|剪辑方案|剪辑计划)$/.test(lines.shift() ?? ''))
    return false
  for (const line of lines) {
    const match =
      /^(?:[-*]\s+)?(?:\*\*)?(思路|节奏|画面|字幕|画幅|必须保留|段落安排)(?:\*\*)?[：:](?:\*\*)?\s*(.+)$/.exec(
        line,
      )
    if (!match || Object.hasOwn(fields, match[1]!)) return false
    fields[match[1]!] = match[2]!.trim()
  }
  const required: Record<string, string> = {
    思路: t.summary,
    节奏: t.pacing,
    画面: t.picture,
  }
  if (t.sections?.length) required.段落安排 = t.sections.join(' → ')
  if (t.mustKeep.length) required.必须保留 = t.mustKeep.join('、')
  if (t.captionPolicy === 'locked') required.字幕 = '保持现有样式'
  else if (fields.字幕 !== undefined) required.字幕 = '自动'
  if (fields.画幅 !== undefined) required.画幅 = scope.canvas.aspectRatio
  return isDeepStrictEqual(fields, required)
}

function matchesPlainMotion(
  markdown: string,
  execution: EditingExecution,
  scope: EditingPlanScope,
) {
  if (execution.tool !== 'video_motion_propose') return false
  const args = execution.arguments
  // The existing human-readable motion formatter rounds to tenths and omits some
  // optional fields; a plain-text signature cannot attest a more precise value.
  if (
    args.canvasChange?.backdrop === 'solid' ||
    args.scenes.some(
      (scene) =>
        Number(scene.startSeconds.toFixed(1)) !== scene.startSeconds ||
        Math.abs(
          Number((scene.startSeconds + scene.durationSeconds).toFixed(1)) -
            (scene.startSeconds + scene.durationSeconds),
        ) > 1e-9 ||
        (scene.pipPreset && scene.mode !== 'stage_pip'),
    )
  )
    return false
  const lines = markdown
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (!/^#\s+(?:动效方案|动效分镜|动效制作方案)$/.test(lines.shift() ?? ''))
    return false
  const expected = formatMotionProposalMarkdown(args, scope.canvas).split('\n')
  if (!args.canvasChange && lines[0] === `画幅：${scope.canvas.aspectRatio}`)
    lines.shift()
  return isDeepStrictEqual(lines, expected)
}

function compatibleCanvas(
  plan: string,
  execution: EditingExecution,
  scope: EditingPlanScope,
): boolean {
  const target =
    execution.tool === 'video_motion_propose'
      ? (execution.arguments.canvasChange?.aspectRatio ??
        scope.canvas.aspectRatio)
      : scope.canvas.aspectRatio
  const ratio = /(?<![\d:])(?:16:9|9:16|4:3|3:4|1:1)(?![\d:])/g
  // The canonical motion review declares both the current and destination ratios.
  // Strip only the exact approved transition, leaving all other declarations to check.
  const declared = plan.replace(
    `画幅调整：${scope.canvas.aspectRatio} → ${target}`,
    `画幅调整：${target}`,
  )
  const relevant = declared
    .split(/\r?\n/)
    .filter((line) => /画幅|横屏|竖屏|分辨率/.test(line))
    .join('\n')
  if ([...relevant.matchAll(ratio)].some(([value]) => value !== target))
    return false
  const [width, height] = target.split(':').map(Number)
  if (
    (/横屏/.test(relevant) && width! <= height!) ||
    (/竖屏/.test(relevant) && width! >= height!)
  )
    return false
  return ![...relevant.matchAll(/(\d{3,4})\s*[×xX]\s*(\d{3,4})/g)].some(
    ([, w, h]) => Number(w) * height! !== Number(h) * width!,
  )
}

interface ApprovedPlan {
  approvedAt: number
  turn: number
  scope: EditingPlanScope
  markdown: string
  execution?: EditingExecution
}

/** Session objects are distinct on fork/reopen. An intervening proposal consumes the signature. */
export class ApprovedEditingPlans<Session extends object> {
  private readonly lastApprovedPlan = new WeakMap<Session, ApprovedPlan>()

  has(session: Session) {
    return this.lastApprovedPlan.has(session)
  }

  clear(session: Session) {
    this.lastApprovedPlan.delete(session)
  }

  record(
    session: Session,
    turn: number,
    scope: EditingPlanScope,
    markdown: string,
    execution?: EditingExecution,
  ) {
    this.lastApprovedPlan.set(session, {
      approvedAt: Date.now(),
      turn,
      scope,
      markdown,
      execution,
    })
  }

  consume(
    session: Session,
    turn: number,
    scope: EditingPlanScope,
    actual: EditingExecution,
  ): boolean {
    const signed = this.lastApprovedPlan.get(session)
    this.clear(session)
    if (
      !signed ||
      turn < signed.turn ||
      turn > signed.turn + 1 ||
      !isDeepStrictEqual(signed.scope, scope)
    )
      return false
    if (!compatibleCanvas(signed.markdown, actual, scope)) return false
    if (signed.execution)
      return isDeepStrictEqual(normalized(signed.execution), normalized(actual))
    return (
      matchesPlainTreatment(signed.markdown, actual, scope) ||
      matchesPlainMotion(signed.markdown, actual, scope)
    )
  }
}
