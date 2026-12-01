// @vitest-environment jsdom
import { createApp, h, nextTick, ref, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_CONTEXT_KEY } from '../../../composables/useAppContext'
import type { ControlInteraction } from '../../../types'
import ApprovalPanel from './ApprovalPanel.vue'
import PlanReviewPanel from './PlanReviewPanel.vue'
import QuestionComposer from './QuestionComposer.vue'
import TakeoverSeat from './TakeoverSeat.vue'
import { approvalActions, approvalPresentation } from './approvalModel'
import {
  isTakeoverMinimized,
  minimizeTakeover,
  resetTakeoverMinimized,
} from './takeoverModel'

let container: HTMLDivElement | null = null
let unmount: (() => void) | null = null

afterEach(() => {
  unmount?.()
  unmount = null
  resetTakeoverMinimized()
  container?.remove()
  container = null
})

function fakeContext(extra: Record<string, unknown> = {}) {
  return {
    boot: ref<Record<string, unknown> | null>({}),
    sendInteractionAnswer: vi.fn(() => true),
    approvePlan: vi.fn(() => true),
    sendPlanComment: vi.fn(() => true),
    cancelInteraction: vi.fn(() => true),
    skipProfileInterview: vi.fn(async () => {}),
    runSafely: vi.fn(async (task: () => Promise<void>) => await task()),
    ...extra,
  }
}

async function mount(
  component: Component,
  props: Record<string, unknown>,
  ctx = fakeContext(),
) {
  container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render: () => h(component, props) })
  app.provide(APP_CONTEXT_KEY, ctx as never)
  app.mount(container)
  unmount = () => app.unmount()
  await nextTick()
  await nextTick()
  return { ctx, root: container }
}

function buttons(root: HTMLElement, text: string): HTMLButtonElement[] {
  return [...root.querySelectorAll('button')].filter((button) =>
    (button.textContent || '').includes(text),
  )
}

function button(root: HTMLElement, text: string): HTMLButtonElement {
  const found = buttons(root, text)[0]
  if (!found) throw new Error(`button "${text}" not found`)
  return found
}

function key(target: Element, keyName: string, init: KeyboardEventInit = {}) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: keyName, bubbles: true, ...init }),
  )
}

const ask = (extra: Partial<ControlInteraction> = {}): ControlInteraction => ({
  id: 'ask-1',
  kind: 'ask',
  status: 'waiting',
  meta: { interaction_type: 'question' },
  questions: [
    {
      id: 'style',
      header: '风格',
      question: '选择风格？',
      options: [
        { label: '完整', description: '完整实现' },
        { label: '快速', description: '先跑通' },
      ],
    },
    {
      id: 'colors',
      header: '颜色',
      question: '选颜色',
      multi_select: true,
      options: [{ label: 'red' }, { label: 'green' }, { label: 'blue' }],
    },
  ],
  ...extra,
})

const permission = (
  extra: Partial<ControlInteraction> = {},
): ControlInteraction => ({
  id: 'approval_1',
  kind: 'ask',
  status: 'waiting',
  context: 'internal context',
  questions: [
    {
      id: 'permission',
      header: '权限',
      question: '执行安装命令',
      options: [
        { id: 'allow_once', label: '允许本次' },
        { id: 'deny', label: '拒绝' },
      ],
    },
  ],
  meta: {
    interaction_type: 'permission',
    permission: {
      version: 2,
      operation_count: 1,
      operations: [
        {
          tool_name: 'run_command',
          risk: 'escalation',
          reason: '执行安装命令',
          summary: 'npm install',
          execution_boundary: 'host',
          authorization_id: 'must-not-leak',
        },
      ],
    },
  },
  ...extra,
})

const plan = (extra: Partial<ControlInteraction> = {}): ControlInteraction => ({
  id: 'plan-1',
  kind: 'plan',
  status: 'waiting',
  title: '重构计划',
  plan_markdown: '# 重构计划\n\n- 第一步',
  ...extra,
})

describe('QuestionComposer', () => {
  it('pages through questions and submits the plain answer payload', async () => {
    const { ctx, root } = await mount(QuestionComposer, { interaction: ask() })
    const submit = root.querySelector<HTMLButtonElement>(
      '[data-action="submit"]',
    )!
    expect(root.querySelector('.title')?.textContent).toBe('选择风格？')
    expect(root.querySelector('.progress')?.textContent).toContain('1 / 2')
    expect(submit.textContent).toContain('继续')
    expect(submit.disabled).toBe(true)

    button(root, '完整').click()
    await nextTick()
    expect(submit.disabled).toBe(false)
    submit.click()
    await nextTick()

    expect(root.querySelector('.title')?.textContent).toBe('选颜色')
    expect(submit.textContent).toContain('提交')
    // multi-select: checkboxes toggle membership in option order
    button(root, 'blue').click()
    button(root, 'red').click()
    await nextTick()
    button(root, 'blue').click()
    button(root, 'green').click()
    await nextTick()
    expect(
      root.querySelectorAll('[role="checkbox"][aria-checked="true"]').length,
    ).toBe(2)
    submit.click()

    expect(ctx.sendInteractionAnswer).toHaveBeenCalledWith(
      'ask-1',
      {
        style: { choice: '完整', freeform: '' },
        colors: {
          choice: 'red, green',
          freeform: '',
          selected: ['red', 'green'],
        },
      },
      undefined,
    )
  })

  it('uses the pager and keyboard shortcuts', async () => {
    const { ctx, root } = await mount(QuestionComposer, { interaction: ask() })
    const card = root.querySelector('.card')!
    const next = root.querySelector<HTMLButtonElement>('[aria-label="下一题"]')!
    expect(next.disabled).toBe(true)
    key(card, '2')
    await nextTick()
    expect(
      root.querySelector('[role="radio"][aria-checked="true"]')?.textContent,
    ).toContain('快速')
    expect(next.disabled).toBe(false)
    key(card, 'Enter')
    await nextTick()
    expect(root.querySelector('.title')?.textContent).toBe('选颜色')
    root.querySelector<HTMLButtonElement>('[aria-label="上一题"]')!.click()
    await nextTick()
    expect(root.querySelector('.title')?.textContent).toBe('选择风格？')
    // Esc confirming an input-method candidate does nothing; Esc itself only
    // folds the card away: the question stays open.
    key(card, 'Escape', { isComposing: true })
    expect(isTakeoverMinimized('ask-1')).toBe(false)
    key(card, 'Escape')
    expect(ctx.cancelInteraction).not.toHaveBeenCalled()
    expect(isTakeoverMinimized('ask-1')).toBe(true)
  })

  it('accepts a free-form answer in the custom box and supports combining options with custom input', async () => {
    const single = ask({ questions: [ask().questions![0]!] })
    const { ctx, root } = await mount(QuestionComposer, {
      interaction: single,
    })
    expect(root.querySelector('.progress')).toBeNull()
    const field = root.querySelector<HTMLTextAreaElement>('.field-input')!
    expect(field.placeholder).toContain('自定义要求')
    field.value = '自己判断'
    field.dispatchEvent(new Event('input'))
    await nextTick()
    key(field, 'Enter')
    expect(ctx.sendInteractionAnswer).toHaveBeenCalledWith(
      'ask-1',
      {
        style: { choice: '', freeform: '自己判断' },
      },
      undefined,
    )
  })

  it('splits long multi-paragraph proposals into a scrollable detail box with an expand modal while keeping options visible', async () => {
    const proposal = ask({
      id: 'ask-motion',
      questions: [
        {
          id: 'motion_proposal',
          header: '动效方案建议',
          question:
            '是否同意按以下动效方案制作？（共 4 幕）\n\n动效建议：插入四处数据卡。\n1. 三档额度对比\n2. 12.5 个窗口换算',
          options: [
            { label: '同意本次制作', description: '按提案制作本次动效' },
            { label: '暂不需要', description: '按普通剪辑继续' },
          ],
        },
      ],
    })
    const { root } = await mount(QuestionComposer, { interaction: proposal })
    expect(root.querySelector('.title')?.textContent).toBe(
      '是否同意按以下动效方案制作？（共 4 幕）',
    )
    expect(
      root.querySelector('[data-testid="question-detail-box"]')?.textContent,
    ).toContain('三档额度对比')
    expect(root.querySelectorAll('[role="radio"]').length).toBe(2)

    const expand = root.querySelector<HTMLButtonElement>(
      '[data-action="expand-question-detail"]',
    )!
    expand.click()
    await nextTick()
    expect(
      document.querySelector('[data-testid="question-detail-modal-body"]')
        ?.textContent,
    ).toContain('12.5 个窗口换算')

    // Esc while detail modal is open should not fold the underlying card
    key(root.querySelector('.card')!, 'Escape')
    expect(isTakeoverMinimized('ask-motion')).toBe(false)
  })
})

describe('ApprovalPanel', () => {
  it('renders structured operations without private fields', async () => {
    const { root } = await mount(ApprovalPanel, {
      interaction: permission(),
    })
    const text = root.textContent || ''
    expect(text).toContain('需要你的授权')
    expect(root.querySelector('.headline')?.textContent).toBe('执行安装命令')
    expect(root.querySelector('.command')?.textContent).toContain('npm install')
    expect(root.querySelector('.boundary')?.textContent).toContain('宿主直执')
    expect(text).not.toContain('must-not-leak')
    expect(text).not.toContain('internal context')
  })

  it('answers with the permission option ids', async () => {
    const { ctx, root } = await mount(ApprovalPanel, {
      interaction: permission(),
    })
    const deny = button(root, '拒绝')
    const allow = button(root, '允许本次')
    expect(deny.dataset.variant).toBe('danger')
    expect(allow.dataset.variant).toBe('secondary')
    allow.click()
    await nextTick()
    expect(ctx.sendInteractionAnswer).toHaveBeenCalledWith(
      'approval_1',
      {
        permission: {
          option_id: 'allow_once',
          choice: '允许本次',
          freeform: '',
        },
      },
      undefined,
    )
    // one-shot latch
    expect(allow.disabled).toBe(true)
    deny.click()
    expect(ctx.sendInteractionAnswer).toHaveBeenCalledTimes(1)
  })

  it('re-arms after a rejected send; Esc folds the card instead of cancelling', async () => {
    const ctx = fakeContext({ sendInteractionAnswer: vi.fn(() => false) })
    const { root } = await mount(
      ApprovalPanel,
      { interaction: permission() },
      ctx,
    )
    button(root, '拒绝').click()
    await nextTick()
    expect(ctx.sendInteractionAnswer).toHaveBeenCalledWith(
      'approval_1',
      {
        permission: { option_id: 'deny', choice: '拒绝', freeform: '' },
      },
      undefined,
    )
    await vi.waitFor(() => expect(button(root, '拒绝').disabled).toBe(false))
    key(root.querySelector('.card')!, 'Escape')
    expect(ctx.cancelInteraction).not.toHaveBeenCalled()
    expect(isTakeoverMinimized('approval_1')).toBe(true)
  })

  it('derives outline/primary from several allow options', () => {
    const actions = approvalActions(
      permission({
        questions: [
          {
            id: 'permission',
            header: '权限',
            question: '?',
            options: [
              { id: 'allow_once', label: '本次允许' },
              { id: 'allow_always', label: '总是允许' },
              { id: 'deny', label: '拒绝' },
            ],
          },
        ],
      }),
    )
    expect(actions.map((a) => [a.label, a.variant])).toEqual([
      ['拒绝', 'danger'],
      ['本次允许', 'ghost'],
      ['总是允许', 'secondary'],
    ])
  })

  it('asks before an external executor spends quota: 不允许 / 本次允许 / 以后都允许', async () => {
    // The shape Core projects for a `question/asked` with `consent`.
    const consent = permission({
      id: 'ask_consent-1',
      context:
        'Cutroom 想把这个子任务交给 Codex，会使用你的 ChatGPT 额度（或 API Key 计费）',
      questions: [
        {
          id: 'executor-consent',
          header: '子智能体',
          question:
            'Cutroom 想把这个子任务交给 Codex，会使用你的 ChatGPT 额度（或 API Key 计费）',
          options: [
            { id: 'allow_once', label: '本次允许' },
            { id: 'allow_always', label: '以后都允许' },
            { id: 'deny', label: '不允许' },
          ],
        },
      ],
      meta: {
        interaction_type: 'permission',
        question_id: 'consent-1',
        executor_consent: { backend: 'codex', profileId: 'codex-default' },
        permission: {
          version: 2,
          operation_count: 1,
          operations: [
            {
              tool_name: 'Codex',
              risk: 'quota',
              reason:
                'Cutroom 想把这个子任务交给 Codex，会使用你的 ChatGPT 额度（或 API Key 计费）',
              summary: 'Review parser',
            },
          ],
        },
      },
    })
    const { ctx, root } = await mount(ApprovalPanel, { interaction: consent })
    expect(root.querySelector('.headline')?.textContent).toContain('交给 Codex')
    expect(root.querySelector('.meta')?.textContent).toContain(
      'Codex · 使用额度',
    )
    expect(root.querySelector('.command')?.textContent).toBe('Review parser')
    expect(approvalActions(consent).map((a) => [a.label, a.variant])).toEqual([
      ['不允许', 'danger'],
      ['本次允许', 'ghost'],
      ['以后都允许', 'secondary'],
    ])
    button(root, '以后都允许').click()
    await nextTick()
    expect(ctx.sendInteractionAnswer).toHaveBeenCalledWith(
      'ask_consent-1',
      {
        'executor-consent': {
          option_id: 'allow_always',
          choice: '以后都允许',
          freeform: '',
        },
      },
      undefined,
    )
  })

  it('summarizes multi-operation requests', () => {
    const presentation = approvalPresentation(
      permission({
        meta: {
          interaction_type: 'permission',
          permission: {
            version: 2,
            operation_count: 2,
            operations: [
              { tool_name: 'a', risk: 'high', summary: 'x' },
              { tool_name: 'b', risk: 'low', summary: 'y' },
            ],
          },
        },
      }),
    )
    expect(presentation.headline).toBe('2 项操作需要权限确认')
    expect(presentation.operations.map((o) => o.tool)).toEqual(['a', 'b'])
  })
})

describe('PlanReviewPanel', () => {
  it('renders the plan markdown with only custom input, zoom modal, and 执行计划', async () => {
    const { ctx, root } = await mount(PlanReviewPanel, { interaction: plan() })
    expect(root.textContent).toContain('计划待确认')
    expect(root.textContent).toContain('放大阅读')
    expect(root.textContent).not.toContain('继续规划')
    expect(root.querySelector('.markdown-body')?.innerHTML).toContain('第一步')
    button(root, '执行计划').click()
    expect(ctx.approvePlan).toHaveBeenCalledWith('plan-1', undefined)
    expect(ctx.sendPlanComment).not.toHaveBeenCalled()
  })

  it('sends a trimmed custom adjustment comment via the inline send button or Enter', async () => {
    const { ctx, root } = await mount(PlanReviewPanel, { interaction: plan() })
    const send = root.querySelector<HTMLButtonElement>(
      '[data-action="comment"]',
    )!
    expect(send.disabled).toBe(true)
    const field = root.querySelector<HTMLTextAreaElement>('.comment')!
    field.value = '  拆小一点 '
    field.dispatchEvent(new Event('input'))
    await nextTick()
    expect(send.disabled).toBe(false)
    send.click()
    await nextTick()
    expect(ctx.sendPlanComment).toHaveBeenCalledWith(
      'plan-1',
      '拆小一点',
      undefined,
    )
    await vi.waitFor(() => expect(field.value).toBe(''))
    key(root.querySelector('.card')!, 'Escape', { keyCode: 229 })
    expect(isTakeoverMinimized('plan-1')).toBe(false)
    key(root.querySelector('.card')!, 'Escape')
    expect(ctx.cancelInteraction).not.toHaveBeenCalled()
    expect(isTakeoverMinimized('plan-1')).toBe(true)
  })

  it('opens the 840px zoom reading modal with synced actions', async () => {
    const { ctx, root } = await mount(PlanReviewPanel, { interaction: plan() })
    button(root, '放大阅读').click()
    await nextTick()
    const modalBody = document.body.querySelector(
      '[data-testid="plan-read-modal-body"]',
    )
    expect(modalBody?.textContent).toContain('第一步')
    const modalApprove = document.body.querySelector<HTMLButtonElement>(
      '[data-action="modal-approve"]',
    )!
    modalApprove.click()
    await nextTick()
    expect(ctx.approvePlan).toHaveBeenCalledWith('plan-1', undefined)
  })

  it('stays hidden for provisional or resolved plans', async () => {
    const { root } = await mount(PlanReviewPanel, {
      interaction: plan({ meta: { provisional: true } }),
    })
    expect(root.querySelector('.card')).toBeNull()
  })
})

describe('TakeoverSeat', () => {
  it('routes each waiting interaction to its card', async () => {
    const cases: Array<[ControlInteraction | null, string | null]> = [
      [permission(), 'approval'],
      [ask(), 'question'],
      [plan(), 'plan'],
      [plan({ meta: { provisional: true } }), null],
      [ask({ status: 'answered' }), null],
      [null, null],
    ]
    for (const [interaction, kind] of cases) {
      const { root } = await mount(TakeoverSeat, { interaction })
      const seat = root.querySelector('[data-takeover]')
      expect(seat?.getAttribute('data-takeover') ?? null).toBe(kind)
      unmount?.()
      unmount = null
      container?.remove()
      container = null
    }
  })
})

describe('folded takeover', () => {
  it('shows one line above the composer and unfolds on 展开', async () => {
    minimizeTakeover('ask-1')
    const { root } = await mount(TakeoverSeat, { interaction: ask() })
    expect(root.querySelector('.card')).toBeNull()
    expect(root.textContent).toContain('等待你回答')
    button(root, '展开').click()
    await nextTick()
    expect(isTakeoverMinimized('ask-1')).toBe(false)
    // The seat's transition is out-in: the card enters after the line leaves.
    for (let i = 0; i < 50 && !root.querySelector('.card'); i++)
      await new Promise((resolve) => setTimeout(resolve, 20))
    expect(root.querySelector('.card')).not.toBeNull()
  })
})
