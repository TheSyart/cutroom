import { describe, expect, it } from 'vitest'
import {
  ApprovedEditingPlans,
  executionReviewMarkdown,
  type EditingExecution,
  type EditingPlanScope,
} from './approved-plan'

const scope: EditingPlanScope = {
  projectId: 'p1',
  projectPath: '/test/project',
  revision: 3,
  canvas: { aspectRatio: '9:16', width: 1080, height: 1920, backdrop: 'solid' },
  recipient: 'route-1',
}
const treatment: EditingExecution = {
  tool: 'video_propose_treatment',
  arguments: {
    summary: '保留问答',
    mustKeep: ['例子'],
    pacing: '自然',
    picture: '保留原画面',
  },
}
const motion: EditingExecution = {
  tool: 'video_motion_propose',
  arguments: {
    summary: '开场图解',
    canvasChange: { aspectRatio: '16:9', backdrop: 'blur' },
    scenes: [
      {
        name: '流程',
        mode: 'stage_pip',
        startSeconds: 0,
        durationSeconds: 3.125,
        intent: '用箭头表示顺序',
      },
    ],
  },
}
const session = {}

describe('one-time editing plan signatures', () => {
  it('binds exact signed motion details, canvas, and the next turn to one session', () => {
    const store = new ApprovedEditingPlans()
    const plan = '# 分镜\n改为 1920×1080 横屏。'
    expect(store.consume(session, 3, scope, motion)).toBe(false)
    store.record(session, 2, scope, plan, motion)
    expect(store.consume({}, 3, scope, motion)).toBe(false)
    expect(store.consume(session, 3, scope, structuredClone(motion))).toBe(true)
    expect(store.consume(session, 3, scope, motion)).toBe(false)
    for (const patch of [
      { projectId: 'p2' },
      { projectPath: '/copied' },
      { revision: 4 },
      { recipient: 'other' },
      { motionIntensity: 'high' as const },
      { canvas: { ...scope.canvas, width: 720 } },
    ]) {
      store.record(session, 2, scope, plan, motion)
      expect(store.consume(session, 2, { ...scope, ...patch }, motion)).toBe(
        false,
      )
    }
    store.record(session, 2, scope, plan, motion)
    expect(store.consume(session, 4, scope, motion)).toBe(false)
    const changed = structuredClone(motion)
    changed.arguments.scenes[0]!.durationSeconds = 3.126
    store.record(session, 2, scope, plan, motion)
    expect(store.consume(session, 2, scope, changed)).toBe(false)
    expect(store.consume(session, 2, scope, motion)).toBe(false)
    const rendered = executionReviewMarkdown(plan, motion, scope)
    expect(rendered).toContain('3.125')
    expect(rendered).toContain('"backdrop": "blur"')
    expect(rendered).toContain('"aspectRatio": "16:9"')
  })

  it('accepts a lossless ordinary motion review with the exact visible canvas transition', () => {
    const store = new ApprovedEditingPlans()
    const proposal: EditingExecution = {
      tool: 'video_motion_propose',
      arguments: {
        summary: '流程',
        canvasChange: { aspectRatio: '16:9' },
        scenes: [
          {
            name: '开场',
            mode: 'overlay',
            startSeconds: 0,
            durationSeconds: 3,
            intent: '显示标题',
          },
        ],
      },
    }
    const plain =
      '# 动效方案\n动效建议：流程\n画幅调整：9:16 → 16:9\n1. 开场（0.0s–3.0s · 浮层叠加（不动原画面））：显示标题'
    store.record(session, 2, scope, plain)
    expect(store.consume(session, 3, scope, proposal)).toBe(true)
    store.record(
      session,
      2,
      scope,
      plain.replace('画幅调整：9:16 → 16:9\n', ''),
    )
    expect(store.consume(session, 3, scope, proposal)).toBe(false)
  })

  it('reuses ordinary field-complete Markdown, and sends ambiguous prose or conflicting aspect changes back to review', () => {
    const store = new ApprovedEditingPlans()
    const plain =
      '# 剪辑计划\n\n- **思路**：保留问答\n- 必须保留：例子\n- 节奏：自然\n- 画面：保留原画面\n- 画幅：9:16'
    store.record(session, 2, scope, plain)
    expect(store.consume(session, 2, scope, treatment)).toBe(true)
    for (const text of [
      plain + '\n切勿用例子做开场。',
      plain.replace('9:16', '16:9'),
      plain.replace('自然', '快节奏'),
    ]) {
      store.record(session, 2, scope, text)
      expect(store.consume(session, 3, scope, treatment)).toBe(false)
    }
    // The historical audit used an ordinary, unstructured montage table with editorial constraints.
    const table =
      '# 口播分镜\n保留原声和已有字幕，不重剪。\n| 成片时间 | 左侧图解 |\n| --- | --- |\n| 00:00–00:03 | 用箭头表示顺序 |'
    store.record(session, 2, scope, table)
    expect(store.consume(session, 2, scope, motion)).toBe(false)
    store.record(session, 2, scope, '# 分镜\n保持竖屏画幅。', motion)
    expect(store.consume(session, 2, scope, motion)).toBe(false)
  })
})
