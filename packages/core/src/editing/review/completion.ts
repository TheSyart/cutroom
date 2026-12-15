import { verifyAssessment } from './assessment'
import { checkObjects } from './objects'
import { hasCompleteReceipt } from './review-status'
import { requireScenes } from './scenes'
import { fail, type Context, type Edition, type Task } from './task-schema'

// Both final delivery paths must call this inside the publish transaction.
// Evaluate each report separately: no stitching observations across children.
export async function checkCompletion(ctx: Context, t: Task, v: Edition) {
  const review = verifyAssessment(t, v)
  if (
    v.qc.length ||
    v.reviewRange ||
    v.pilotId ||
    t.pending ||
    v.directionVersion !== t.directionVersion ||
    !v.author
  )
    fail('方向、范围或文件检查未通过。', 'delivery_unverified')
  if (!hasCompleteReceipt(t, v))
    fail(
      '缺少当前授权、版本和审片人的完整媒体读取凭据，请补审。',
      'creative_review_required',
    )
  await checkObjects(ctx, t)
  requireScenes(t, v)
  return review
}
