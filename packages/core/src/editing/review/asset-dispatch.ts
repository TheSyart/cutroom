import { readReceiptMedia } from './receipts-read'
import { type VideoProjectToolDeps } from '../project-tool-types'
import { projectOperation } from '../mcp-operation'
import { active, digest, fail, loadTasks, own, type Context } from './tasks'
import { childCheck, submitChildCheck } from './asset-check'
import {
  bindReviewChild,
  childDelivery,
  receiptReadSchema,
  type ReviewBlock,
} from './receipts'
import { dispatchReview } from '../production/dispatch-review'

// Internal resource review uses the same narrowly scoped receiver as the
// external bridge. No session, approval or media path is supplied by the model.
export async function requestAssetReview(
  ctx: Context,
  checkId: string,
  signal: AbortSignal,
  authorize: VideoProjectToolDeps['authorizeReview'],
  tool: import('../../harness/tools/definition').ToolRunContext,
  lookup: NonNullable<Parameters<typeof submitChildCheck>[2]>,
  finish: (r: Awaited<ReturnType<typeof submitChildCheck>>) => Promise<string>,
) {
  const task = own(ctx, await loadTasks(ctx))
  const c = task.assetChecks?.find((x) => x.id === checkId)
  if (
    !c ||
    c.author !== task.owner ||
    c.epoch !== task.epoch ||
    c.host !== digest('cutroom-internal') ||
    projectOperation.getStore()?.source === 'external_mcp'
  )
    fail('请使用原宿主的自检任务。', 'reviewer_conflict')
  const grant = await authorize?.(ctx, tool, 'asset')
  if (!grant)
    return {
      status: 'preview_only',
      reason: '宿主未提供已获授权的独立素材视听通道。',
    }
  const model = grant.model
  const current = () => !signal.aborted
  return dispatchReview({
    task,
    projectId: ctx.project.projectId,
    key: ctx.project.projectId,
    subjectId: c.id,
    sha256: c.self.sha256,
    host: c.host,
    model: grant.model,
    codex: grant.codex,
    signal,
    current,
    authorized: grant.current,
    connect(ticket) {
      const grant = bindReviewChild(ticket)
      if (!grant) fail('独立审核授权已过期。')
      const closed = new AbortController()
      return {
        closed,
        async call(name, args, signal) {
          if (!grant.current() || closed.signal.aborted)
            fail('审核授权已失效。')
          const text = (value: string) => ({
            content: [{ type: 'text', text: value }],
          })
          if (
            name === 'cutroom_project' &&
            args.action === 'open' &&
            args.reviewOnly === true
          )
            return text('{}')
          const blocks: ReviewBlock[] = []
          const body = await childDelivery.run({ grant, blocks }, () =>
            projectOperation.run(
              {
                source: 'external_mcp',
                externalScope: 'cutroom-internal/review/' + grant.childSession,
                sessionId: grant.childSession,
                externalCurrent: () =>
                  grant.current() && !closed.signal.aborted,
                model,
                projectPath: ctx.projectPath,
                callId: c.id,
                turn: 0,
                observedRevision: ctx.project.revision,
                commits: [],
              },
              async () => {
                if (name === 'video_handoff_read' && args.view === 'media') {
                  const input = receiptReadSchema.parse(args.media)
                  const result = await readReceiptMedia(
                    ctx,
                    input,
                    signal,
                    lookup,
                  )
                  const first = result.content[0]
                  if (first?.type !== 'text') fail('读取媒体失败。')
                  return first.text
                }
                if (name === 'video_resource_collect') {
                  const input = childCheck.parse(args.independentCheck)
                  if (
                    input.checkId !== checkId ||
                    active(await loadTasks(ctx))?.taskId !== task.taskId
                  )
                    fail('审核对象已变化。')
                  return finish(await submitChildCheck(ctx, input, lookup))
                }
                return fail('此邀请仅允许复核指定素材。')
              },
            ),
          )
          return { content: [{ type: 'text', text: body }, ...blocks] }
        },
      }
    },
  })
}
