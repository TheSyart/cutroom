import { readReceiptMedia } from './receipts-read'
import { createHash } from 'node:crypto'
import { expect } from 'vitest'
import { active, loadTasks, type Context, type Task } from './tasks'
import { projectOperation } from '../mcp-operation'
import { selfCheck, submitChildCheck } from './asset-check'
import { childDelivery, type ReviewBlock } from './receipts'
export const run = <T>(scope: string, f: () => Promise<T>) =>
  projectOperation.run(
    {
      source: 'external_mcp',
      externalScope: 'test/' + scope,
      externalCurrent: () => true,
      sessionId: 'owner',
    } as never,
    f,
  )
export async function reviewFixture(
  ctx: Context,
  o: NonNullable<Task['objects']>[number],
  frameCount: number,
  reusable: boolean,
) {
  const review = {
    verdict: 'passed' as const,
    sha256: o.sha256,
    reusable,
    evidence: '制作端自检 ' + o.id,
    views: { front: '正面居中', side: '侧面结构', back: '背面结构' },
  }
  const target = { objectId: o.id, pilotId: o.viewPilotId }
  const result = await run('main', () => selfCheck(ctx, target, review))
  const t = active(await loadTasks(ctx))!
  const grant = {
    projectId: ctx.project.projectId,
    taskId: t.taskId,
    epoch: t.epoch,
    subjectId: result.checkId,
    sha256: o.sha256,
    childSession: 'viewer',
    current: () => true,
  }
  return run('review/viewer', async () => {
    const blocks: ReviewBlock[] = []
    await childDelivery.run({ grant, blocks }, async () => {
      const call = async (
        action: 'claim' | 'read' | 'confirm',
        received?: string[],
      ) => {
        const response = await readReceiptMedia(ctx, {
          action,
          window: 0,
          subjectId: result.checkId,
          sha256: o.sha256,
          received,
        })
        return JSON.parse((response.content[0] as { text: string }).text)
      }
      await call('claim')
      const { challenge } = await call('read')
      expect(blocks).toHaveLength(frameCount)
      const received = blocks.map((b) =>
        createHash('sha256')
          .update(challenge)
          .update(Buffer.from(b.data, 'base64'))
          .digest('hex'),
      )
      await call('confirm', received)
    })
    const checkId = result.checkId
    const child = { ...review, evidence: '独立观察画面 ' + o.id }
    await expect(
      submitChildCheck(ctx, {
        checkId,
        review: { ...child, views: undefined },
      }),
    ).rejects.toThrow(/背面/)
    return submitChildCheck(ctx, {
      checkId,
      review: {
        ...child,
        views: {
          front: '前方无遮挡',
          side: '侧面边界清晰',
          back: '背面结构可见',
        },
      },
    })
  })
}
