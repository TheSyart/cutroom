import { expect, it } from 'vitest'
import type { SessionHandle as Agent } from '../harness/session-handle'
import type { VideoProjectService } from './project-store'
import { createMotionTools } from './motion-tools'
import { ApprovedEditingPlans } from './approved-plan'
import { resolveCanvasSize } from './canvas-size'
import {
  formatMotionProposalMarkdown,
  motionProposeSchema,
} from './motion-authoring'

const scene = {
  name: '回执落入槽口',
  mode: 'overlay',
  startSeconds: 0,
  durationSeconds: 3,
  intent: '接触后出现可编辑的确认状态',
}
const proposal = (assetPlan?: unknown[]) => ({
  summary: '完成归档',
  scenes: [{ ...scene, ...(assetPlan && { assetPlan }) }],
})
const frame = {
  source: 'reuse',
  purpose: '复用真实归档界面',
  key: 'app',
  assetId: 'source-video',
  sourceTime: 0,
}
const prop = {
  source: 'generate',
  purpose: '制作针毡回执道具',
  key: 'receipt',
  transparentBackground: true,
  fallback: '用 SVG 绘制纤维与轮廓',
}

it('shows real reference IDs, source time, needed prop and fallback in the review card', () => {
  const md = formatMotionProposalMarkdown(
    motionProposeSchema.parse(proposal([frame, prop])),
  )
  for (const s of [
    'source-video',
    '源 0s',
    'receipt',
    '透明底',
    prop.purpose,
    prop.fallback,
  ])
    expect(md).toContain(s)
})

it('accepts old proposals and rejects fabricated IDs on ungenerated images or an unspecified fallback', () => {
  expect(motionProposeSchema.safeParse(proposal()).success).toBe(true)
  for (const item of [
    { ...prop, assetId: 'made-up' },
    { ...frame, assetId: '' },
    { ...prop, fallback: '' },
  ])
    expect(motionProposeSchema.safeParse(proposal([item])).success).toBe(false)
})

it('reuses the reviewed motion plan and asks again only if its asset intent has changed', () => {
  const plans = new ApprovedEditingPlans()
  const scope = {
    projectId: 'synthetic',
    projectPath: '/synthetic',
    revision: 1,
    canvas: resolveCanvasSize({ aspectRatio: '16:9' }),
    recipient: 'test',
  }
  const execution = {
    tool: 'video_motion_propose' as const,
    arguments: motionProposeSchema.parse(proposal([frame, prop])),
  }
  const text =
    '# 动效分镜\n' + formatMotionProposalMarkdown(execution.arguments)
  const session = {}
  plans.record(session, 1, scope, text)
  expect(plans.consume(session, 1, scope, execution)).toBe(true)
  plans.record(session, 1, scope, text)
  expect(
    plans.consume(session, 1, scope, {
      ...execution,
      arguments: motionProposeSchema.parse(
        proposal([frame, { ...prop, purpose: '修改过的画面' }]),
      ),
    }),
  ).toBe(false)
})

it.each(['unknown', 'offline', 'audio'])(
  'rejects %s reuse references before presenting the proposal',
  async (assetId) => {
    const service = {
      inspect: async () => ({
        project: {
          assets: [
            { id: 'offline', kind: 'image' },
            { id: 'audio', kind: 'audio' },
          ],
        },
        missingAssetIds: ['offline'],
      }),
    }
    const tool = createMotionTools(
      service as unknown as VideoProjectService,
      () => 'scope',
    ).find((t) => t.name === 'video_motion_propose')!
    const args = tool.parse(proposal([{ ...frame, assetId }]))
    const agent = {
      id: 'project',
      position: { turn: 1 },
      session: { events: [] },
    } as unknown as Agent
    await expect(
      tool.execute(args as never, {
        agent,
        callId: 'call',
        name: tool.name,
        arguments: args,
        signal: new AbortController().signal,
        deferContext: () => {},
        concludeTurn: () => {},
      }),
    ).rejects.toMatchObject({ code: 'motion_proposal_asset_missing' })
  },
)
