import { equalsTimeline, visualCoverage } from '../draft-observation'
import { timelineLayout } from '../timeline'
import type { VideoProject } from '../types'
import type { Run, EditRunStatus } from './run-record'
import { previewPath } from './run-files'

export const runningStates = new Set<Run['state']>([
  'analyzing',
  'awaiting_approval',
  'rough_cut',
  'fine_cut',
  'reviewing',
  'repairing',
])
export function reviewLimit(run: Run): number {
  return run.transcriptionProvider === 'fun-asr' ||
    run.treatment?.speechAnchors?.length
    ? 6
    : 3
}

export function isSupersededPausedRun(
  run: Run,
  current: VideoProject,
): boolean {
  return (
    run.state === 'paused' &&
    !run.approved &&
    run.generation === 0 &&
    current.revision > run.base.revision &&
    !equalsTimeline(run.base, current)
  )
}

function furthestStageOf(run: Run): 1 | 2 | 3 | 4 {
  if (
    run.state === 'delivered' ||
    run.state === 'conflict' ||
    run.state === 'reviewing' ||
    run.review !== undefined ||
    run.reviewCount > 0
  )
    return 4
  if (
    run.approved ||
    run.generation > 0 ||
    run.state === 'rough_cut' ||
    run.state === 'fine_cut' ||
    run.state === 'repairing'
  )
    return 3
  if (
    run.treatment ||
    run.lastProposedTreatment ||
    run.state === 'awaiting_approval'
  )
    return 2
  return 1
}

export function show(run: Run): EditRunStatus {
  const review =
    run.review?.generation === run.generation ? run.review : undefined
  return {
    runId: run.runId,
    permission: run.permission,
    exportPath:
      run.state === 'delivered' && !run.restored ? run.exportPath : undefined,
    state: run.state,
    furthestStage: furthestStageOf(run),
    ...(run.state === 'delivered' && run.deliveredAt
      ? { deliveredAt: run.deliveredAt }
      : {}),
    message: run.message,
    treatment: run.treatment ?? run.lastProposedTreatment,
    editingBriefRevision: run.editingBrief?.revision,
    editingBriefChange: run.pendingEditingBrief,
    issues: review?.issues,
    bookmarks: run.delivery?.bookmarks,
    previewPath: review ? previewPath(run.runId, review.generation) : undefined,
    duration: review?.duration ?? timelineLayout(run.draft).totalDuration,
    revision: run.commitRevision,
    transcriptionProvider: run.transcriptionProvider ?? 'fun-asr',
    audioReview: review?.audio,
    captionReview: review?.captions && {
      total: review.captions.total,
      checked: review.captions.checked,
    },
    coverage:
      run.visual &&
      visualCoverage(run.visual, run.draft, run.generation, run.review),
    canRestore: run.state === 'delivered' && !run.restored,
    canAdopt:
      run.state === 'conflict' &&
      run.approved &&
      (run.permission !== 'managed' || Boolean(run.delivery && run.exportPath)),
    canResume:
      run.state === 'paused' &&
      (run.approved || !(run.treatment || run.lastProposedTreatment)),
    canRevise:
      run.state === 'delivered' && !run.restored && run.treatment !== undefined,
  }
}

export function markConflict(run: Run): void {
  run.state = 'conflict'
  run.message = '工程已有新修改，已保留当前时间线和精剪草稿。请比较两版后选择。'
  delete run.writeIntent
}

export function applyCommittedState(
  run: Run,
  purpose: NonNullable<Run['writeIntent']>['purpose'],
  revision: number,
): void {
  if (purpose === 'restore') {
    run.restored = true
    run.message = '已恢复采用精剪前的时间线。精剪预览仍可回看。'
  } else {
    run.commitRevision = revision
    if (purpose === 'deliver' || (purpose === 'adopt' && run.delivery)) {
      run.deliveredAt = Date.now()
      run.state = 'delivered'
      run.message = run.delivery?.summary ?? '剪辑已完成，已实时同步至时间线。'
    } else if (purpose === 'adopt') {
      run.state = 'paused'
      run.message = '已采用候选草稿，可以继续精剪和复检。'
    }
  }
}
