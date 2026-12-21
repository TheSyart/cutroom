// @vitest-environment jsdom
import { clearComposerDrafts } from '../../composables/useComposerDrafts'
import { serializeComposer } from '../composer/editor/composerDocument'
import {
  createApp,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  type App,
} from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  minimizeTakeover,
  restoreTakeover,
} from '../conversation/takeover/takeoverModel'
import EditorAgentDock from './EditorAgentDock.vue'
import { pendingShotFor, selectShot } from './shotSelection'
import {
  resetSelectedMotionStylesForTests,
  selectedMotionStyleIdsFor,
  setSelectedMotionStyleIds,
} from './motionStyleSelection'
import { composerView } from '../composer/editor/editorTesting'
import { TextSelection } from 'prosemirror-state'
import { answerConfirmsForTest } from '../ui/confirm'
import {
  clearEditorAgentFocus,
  editorAgentFocus,
  requestEditorAgentFocus,
} from './editorAgentFocus'
import {
  handTimelineReferenceTo,
  takeTimelineReferences,
} from './editorTimelineHandoff'

Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect ??= () => new DOMRect()

const mock = vi.hoisted(() => ({
  ctx: null as any,
  conversation: null as any,
  workspace: null as any,
  invokeCore: vi.fn(),
  core: vi.fn(),
  openSettings: vi.fn(),
  push: vi.fn(),
  listeners: [] as Array<(event: unknown) => void>,
}))

vi.mock('../../composables/useAppContext', () => ({
  useAppContext: () => mock.ctx,
}))
vi.mock('../../composables/useSessionConversation', () => ({
  useSessionConversation: () => mock.conversation,
}))
vi.mock('./editingStore', () => ({
  useEditingWorkspace: () => mock.workspace,
}))
vi.mock('../../api/backend', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/backend')>()),
  invokeCore: (...args: unknown[]) => mock.invokeCore(...args),
  onCoreEvent: (listener: (event: unknown) => void) => {
    mock.listeners.push(listener)
    return () => {
      mock.listeners = mock.listeners.filter((item) => item !== listener)
    }
  },
}))
vi.mock('../../api/http', () => ({
  core: (...args: unknown[]) => mock.core(...args),
}))
vi.mock('../settings/useSettingsRoute', () => ({
  useSettingsRoute: () => ({ openSettings: mock.openSettings }),
}))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push: mock.push }),
}))
vi.mock('../conversation/ChatTimeline.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { sessionId: { type: String, default: '' } },
      setup(props) {
        return () =>
          h('div', {
            'data-testid': 'timeline',
            'data-session': props.sessionId,
          })
      },
    }),
  }
})
vi.mock('../conversation/takeover/TakeoverSeat.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { interaction: { type: Object, required: true } },
      setup(props) {
        return () =>
          h('div', {
            'data-testid': 'takeover',
            'data-id': (props.interaction as { id: string }).id,
          })
      },
    }),
  }
})
let app: App | undefined
let mountPoint: HTMLDivElement
let root: HTMLElement
const sessionId = ref('session-1')

beforeEach(() => {
  clearComposerDrafts()
  mock.ctx = {
    boot: ref({
      modelConfig: {
        current: {
          displayName: 'DeepSeek',
          modelId: 'deepseek-chat',
          capabilities: { vision: true },
        },
        availability: { usable: true, message: '' },
      },
    }),
    pendingInteractionsBySession: reactive<Record<string, unknown>>({}),
    openModelSetup: vi.fn(),
  }
  mock.conversation = shallowRef({
    running: ref(false),
    order: ref([]),
  })
  mock.workspace = {
    displayProject: ref({ revision: 7 }),
    state: reactive({
      project: {
        name: 'Launch film',
        assets: [{ id: 'a1', displayName: 'interview.mp4' }],
        clips: [{ id: 'c1', assetId: 'a1' }],
      },
      selectedClipId: 'c1',
      motionEnabled: false,
      sessionId: 'session-1',
    }),
    referenceUnavailable: () => '',
    revealTimelineReference: vi.fn(),
    refreshFromDisk: vi.fn(async () => undefined),
    applyAgentFocus: vi.fn(),
    interruptMotion: vi.fn(),
    setMotionEnabled: vi.fn(),
  }
  mock.invokeCore.mockImplementation(async (key: string) =>
    key === 'videoProject.editRunStatus' ? null : {},
  )
  mock.core.mockResolvedValue({ pending: null })
  mock.openSettings.mockResolvedValue(undefined)
  mock.push.mockResolvedValue(undefined)
  mock.listeners = []
  sessionId.value = 'session-1'
  takeTimelineReferences('session-1')
  takeTimelineReferences('session-2')
  const focus = editorAgentFocus.value
  if (focus) clearEditorAgentFocus(focus.id)
  resetSelectedMotionStylesForTests()
  selectShot('session-1')
  root = document.body
  mountPoint = document.createElement('div')
  root.append(mountPoint)
})

afterEach(() => {
  answerConfirmsForTest(null)
  app?.unmount()
  mountPoint.remove()
  vi.clearAllMocks()
})

function seedConversation(text = '请查看本工程的剪辑历史') {
  mock.conversation.value.order.value = ['user-1']
  mock.conversation.value.node = () => ref({ kind: 'user', data: { text } })
}

async function openHistory() {
  if (root.querySelector('[role="dialog"][aria-label="剪辑对话历史"]')) return
  root
    .querySelector<HTMLButtonElement>('[aria-label="添加附件与能力"]')!
    .click()
  await nextTick()
  root
    .querySelector<HTMLElement>('[data-testid="open-editing-history"]')!
    .click()
  await nextTick()
}

async function openProgress(): Promise<void> {
  await openHistory()
  const toggle = root.querySelector<HTMLButtonElement>(
    '[aria-label="展开或收起精剪详情"]',
  )!
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  toggle.click()
  await nextTick()
}

async function mount(
  onViewCover?: (id: string) => void,
  directorContext?: import('./director/directorModel').DirectorContext,
) {
  app = createApp({
    render: () =>
      h(EditorAgentDock, {
        sessionId: sessionId.value,
        onViewCover,
        directorContext,
      }),
  })
  app.mount(mountPoint)
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function draftInput(): HTMLElement {
  return composerView(root).dom
}

function draftValue(): string {
  return serializeComposer(composerView(root).state.doc).content
}
function trayLabels(): string[] {
  return Array.from(
    root.querySelectorAll(
      '.composer-attachments-tray .timeline-reference .label',
    ),
    (label) => label.textContent ?? '',
  )
}
function cite(sessionId: string, label: string): void {
  handTimelineReferenceTo(sessionId, {
    kind: 'timeline',
    id: crypto.randomUUID(),
    label,
    timeline: {
      sessionId,
      projectId: 'project-1',
      projectName: 'Film',
      revision: 1,
      target: { kind: 'point', time: 2 },
      start: 2,
      end: 2,
    },
  })
}

async function writeDraft(text: string): Promise<void> {
  const view = composerView(root)
  const { state } = view
  const selection = TextSelection.create(
    state.doc,
    1,
    state.doc.content.size - 1,
  )
  view.dispatch(state.tr.setSelection(selection).insertText(text))
  await nextTick()
}

function agentButton(testId: 'send' | 'stop'): HTMLButtonElement {
  const label = testId === 'send' ? '发送' : '停止'
  return root.querySelector(
    `[data-testid="editor-agent-composer"] button[aria-label="${label}"]`,
  )!
}

function admitMessage(clientMessageId: string, owner = 'session-1'): void {
  for (const listener of mock.listeners) {
    listener({
      event: 'user_message',
      session_id: owner,
      client_message_id: clientMessageId,
    })
  }
}

function deferOperation(operation: string) {
  let resolve!: (value: unknown) => void
  let reject!: (reason: unknown) => void
  const result = new Promise<unknown>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  mock.invokeCore.mockImplementation(async (key: string) => {
    if (key === operation) return result
    if (key === 'videoProject.editRunStatus' && operation !== 'chat.submit')
      return result
    return null
  })
  return { resolve, reject }
}

function submittedClientMessageId(): string {
  const submission = mock.invokeCore.mock.calls.find(
    ([key]) => key === 'chat.submit',
  )
  return submission?.[1].clientMessageId
}

describe('editing agent dock', () => {
  it.each([
    ['session-1', '把火花绕行的幅度缩小，保留原声。', true],
    ['session-2', '不要修改别的工程。', false],
    ['session-1', '/help', false],
  ] as const)(
    'keeps pilot references local to ordinary messages in %s %s',
    async (owner, content, referenced) => {
      await mount(undefined, {
        sessionId: owner,
        label: '试拍 B · 火花',
        target: {
          pilotId: 'pilot-b',
          revision: 7,
          at: 29.25,
          object: { id: 'spark' },
        },
      })
      await writeDraft(content)
      agentButton('send').click()
      await nextTick()
      await Promise.resolve()
      const submitted = mock.invokeCore.mock.calls.find(
        ([key]) => key === 'chat.submit',
      )?.[1]
      if (referenced) {
        expect(submitted?.content).toContain('"pilotId":"pilot-b"')
        expect(submitted?.content).toContain('"id":"spark"')
        expect(submitted?.content).toContain('video_handoff_read')
        expect(submitted?.content.endsWith(content)).toBe(true)
      } else if (content.startsWith('/')) {
        expect(submitted?.content ?? '').not.toContain('pilot-b')
      } else expect(submitted?.content).toEqual(content)
    },
  )
  it('refuses to send a stale object selection after a revision change', async () => {
    await mount(undefined, {
      sessionId: 'session-1',
      label: '确认',
      target: { revision: 6, object: { id: 'deleted' } },
    })
    await writeDraft('改这个对象')
    agentButton('send').click()
    await nextTick()
    expect(
      mock.invokeCore.mock.calls.some(([key]) => key === 'chat.submit'),
    ).toBe(false)
  })
  it('keeps the bottom bar free of the motion trigger, pins styles selected from the topbar, and prepends the directive on submit', async () => {
    await mount()
    expect(
      root.querySelector('[data-testid="motion-style-trigger"]'),
    ).toBeNull()

    setSelectedMotionStyleIds('session-1', ['B6'])
    await nextTick()

    expect(
      root.querySelector('[data-testid="pinned-motion-style-B6"]'),
    ).not.toBeNull()

    await writeDraft('做一段开场动效')
    agentButton('send').click()
    await nextTick()
    await Promise.resolve()
    const submitted = mock.invokeCore.mock.calls.find(
      ([key]) => key === 'chat.submit',
    )?.[1]
    expect(submitted?.content).toContain('[Motion references B6 ')
    expect(submitted?.content).toContain('references/catalog/series-ag.md#B6')
    expect(submitted?.content).toContain('做一段开场动效')
  })

  it('sends only the requested photography and example references and consumes them on admission', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    selectShot('session-1', 'CAM08')
    setSelectedMotionStyleIds('session-1', ['EV1', 'EV2', 'B6'])
    await writeDraft('用这个镜头展示我的产品')
    expect(root.querySelector('[data-testid="pinned-shot-CAM08"]')).toBeTruthy()
    agentButton('send').click()
    const submitted = mock.invokeCore.mock.calls.find(
      ([key]) => key === 'chat.submit',
    )?.[1]
    expect(submitted.content).toContain('references/shot-library.md#CAM08')
    expect(submitted.content).toContain(
      'references/draw-crafted/benchmark.md#EV1',
    )
    expect(submitted.content).toContain(
      'references/draw-crafted/benchmark.md#EV2',
    )
    expect(submitted.content).toContain('for adaptation only')
    expect(submitted.content).toContain('single image')
    expect(submitted.content).toContain('用这个镜头展示我的产品')
    expect(submitted.displayContent).toContain('[镜头: CAM08 环绕]')
    expect(submitted.displayContent).not.toContain('references/')
    expect(submitted.attachments).toBeUndefined()
    expect(pendingShotFor('session-1')).toBeDefined()
    admitMessage(submittedClientMessageId())
    expect(pendingShotFor('session-1')).toBeUndefined()
    expect(selectedMotionStyleIdsFor('session-1')).toEqual(['B6'])
    selectShot('session-1', 'CAM08')
    chat.resolve(undefined)
    await nextTick()
    expect(pendingShotFor('session-1')?.shot.id).toBe('CAM08')
  })

  it('keeps the draft and references after a rejected send and removes the shot independently', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    selectShot('session-1', 'CAM11')
    setSelectedMotionStyleIds('session-1', ['EV1'])
    await writeDraft('只拍我的小车')
    agentButton('send').click()
    chat.reject(new Error('未发出'))
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe('未发出'),
    )
    expect(draftValue()).toBe('只拍我的小车')
    expect(selectedMotionStyleIdsFor('session-1')).toEqual(['EV1'])
    root
      .querySelector<HTMLButtonElement>('[data-testid="pinned-shot-CAM11"]')!
      .click()
    expect(pendingShotFor('session-1')).toBeUndefined()
    expect(selectedMotionStyleIdsFor('session-1')).toEqual(['EV1'])
  })

  it('binds the original timeline and composer to the workspace session', async () => {
    seedConversation()
    await mount()
    expect(root.querySelector('[role="log"]')).toBeNull()
    expect(root.querySelector('[data-testid="timeline"]')).toBeNull()
    await openHistory()
    expect(root.querySelector('[aria-label="Cutroom Agent"]')).toBeTruthy()
    expect(draftInput().getAttribute('aria-label')).toBe('消息输入框')
    expect(
      root
        .querySelector('[data-testid="timeline"]')
        ?.getAttribute('data-session'),
    ).toBe('session-1')
    expect(root.textContent).not.toContain('口播与画面精剪')
    expect(root.textContent).not.toContain('当前片段 · interview.mp4')
    for (const generic of ['轨迹', '环境卡', '计划模式', 'Goal'])
      expect(root.textContent).not.toContain(generic)
  })

  it('clears on submit before chat finishes and preserves the next message', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft(' 把第 2 段剪短 ')
    agentButton('send').click()
    await nextTick()
    expect(mock.invokeCore).toHaveBeenCalledWith('chat.submit', {
      sessionId: 'session-1',
      content: '把第 2 段剪短',
      displayContent: '把第 2 段剪短',
      clientMessageId: expect.any(String),
    })
    admitMessage('unrelated-id')
    admitMessage(submittedClientMessageId(), 'session-2')
    await nextTick()
    expect(draftValue()).toBe('')
    mock.conversation.value.running.value = true
    admitMessage(submittedClientMessageId())
    await nextTick()
    expect(draftValue()).toBe('')
    expect(agentButton('stop')).toBeTruthy()
    await writeDraft('回复之后再处理结尾')
    chat.resolve({ delivery: 'completed', content: '已完成' })
    await Promise.resolve()
    await nextTick()
    expect(draftValue()).toBe('回复之后再处理结尾')
  })

  it('shows only actual overlapping preparation steps before the first motion object', async () => {
    mock.workspace.state.motionEnabled = true
    mock.workspace.state.motionWork = {
      id: 'old',
      status: 'committed',
      target: 'live',
      message: '上次动效已完成',
    }
    await mount()
    await openHistory()
    const status = () =>
      root
        .querySelector('[data-testid=motion-work-status]')
        ?.textContent?.trim()
    const emit = (event: string, fields: Record<string, unknown>) =>
      mock.listeners.forEach((cb) =>
        cb({ event, session_id: 'session-1', ...fields }),
      )
    const chat = deferOperation('chat.submit')
    await writeDraft('给这句口播加动效')
    agentButton('send').click()
    await nextTick()
    expect(status()).toBeUndefined()
    // Hydration of an older terminal job can arrive after this submission.
    mock.workspace.state.motionWork = {
      id: 'late-history',
      status: 'failed',
      target: 'live',
      message: '旧任务失败',
    }
    await nextTick()
    expect(status()).toBeUndefined()
    emit('turn_phase', { phase: 'started', turn_id: 's:2' })
    emit('tool_call', {
      id: 'other',
      name: 'video_transcribe',
      session_id: 'unrelated',
    })
    await nextTick()
    expect(status()).toBeUndefined()
    emit('tool_call', { id: 'r', name: 'video_project_read', turn_id: 's:2' })
    emit('tool_run_started', {
      id: 'r',
      name: 'video_project_read',
      turn_id: 's:2',
    })
    await nextTick()
    expect(status()).toBe('正在读取工程时间线')
    emit('tool_call', { id: 'v', name: 'video_inspect_frames', turn_id: 's:2' })
    emit('tool_result', { id: 'r', turn_id: 's:2' })
    await nextTick()
    expect(status()).toBe('正在检查素材画面')
    emit('tool_run_failed', { id: 'v', turn_id: 's:2' })
    emit('tool_call', {
      id: 'late',
      name: 'video_project_read',
      turn_id: 's:1',
    })
    await nextTick()
    expect(status()).toBeUndefined()
    emit('tool_run_started', {
      id: 'audio',
      name: 'video_transcribe',
      turn_id: 's:2',
    })
    await nextTick()
    expect(status()).toBe('正在转写素材原声')
    mock.workspace.state.motionWork = {
      id: 'new',
      status: 'preparing',
      target: 'live',
      message: '正在准备动效「标注」。',
    }
    await nextTick()
    expect(status()).toBe('正在准备动效「标注」。')
    chat.resolve({ delivery: 'completed' })
  })

  it('shows precision preparation in the owning session even when legacy motionEnabled is false', async () => {
    mock.workspace.state.motionEnabled = true
    await mount()
    await openHistory()
    const emit = (event: string, id: string, name: string) =>
      mock.listeners.forEach((cb) =>
        cb({ event, session_id: 'session-1', id, name }),
      )
    const status = () =>
      root
        .querySelector('[data-testid=motion-work-status]')
        ?.textContent?.trim()
    emit('tool_call', 'p', 'video_analyze_workspace')
    await nextTick()
    expect(status()).toBe('正在分析精剪工程')
    sessionId.value = 'session-2'
    await nextTick()
    await openHistory()
    expect(status()).toBeUndefined()
    emit('tool_run_started', 'late', 'video_read_evidence')
    await nextTick()
    expect(status()).toBeUndefined()
    mock.workspace.state.motionEnabled = false
    mock.listeners.forEach((cb) =>
      cb({
        event: 'tool_call',
        session_id: 'session-2',
        id: 'q',
        name: 'video_read_video',
      }),
    )
    await nextTick()
    expect(status()).toBe('正在查看视频画面')
  })

  it('keeps the exact draft and reports an error when Core rejects before admitting the message', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft(' 保留原始草稿\n ')
    agentButton('send').click()
    chat.reject(new Error('提交失败，请重试'))
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        '提交失败，请重试',
      ),
    )
    expect(draftValue()).toBe(' 保留原始草稿\n ')
    expect(agentButton('send').disabled).toBe(false)
  })

  it('does not restore an admitted draft when the turn later fails', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft('把开头剪短')
    agentButton('send').click()
    admitMessage(submittedClientMessageId())
    chat.reject(new Error('本轮执行失败'))
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        '本轮执行失败',
      ),
    )
    expect(draftValue()).toBe('')
  })

  it('keeps a draft edited after submission even if the user types the same text again', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft('把开头剪短')
    agentButton('send').click()
    await writeDraft('把结尾剪短')
    await writeDraft('把开头剪短')
    admitMessage(submittedClientMessageId())
    chat.resolve({ delivery: 'completed' })
    await vi.waitFor(() =>
      expect(agentButton('send').getAttribute('aria-busy')).toBeNull(),
    )
    expect(draftValue()).toBe('把开头剪短')
  })

  it('keeps the current session draft when the former session is admitted and finishes', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft('工程 A 的草稿')
    agentButton('send').click()
    sessionId.value = 'session-2'
    await nextTick()
    await writeDraft('工程 B 的草稿')
    admitMessage(submittedClientMessageId())
    chat.resolve({ delivery: 'completed' })
    await Promise.resolve()
    await nextTick()
    expect(draftValue()).toBe('工程 B 的草稿')
  })

  it('stops the bound session', async () => {
    mock.conversation.value.running.value = true
    await mount()
    agentButton('stop').click()
    await Promise.resolve()
    expect(mock.invokeCore).toHaveBeenCalledWith('chat.stopRuntime', {
      sessionId: 'session-1',
    })
  })

  it('retains the draft but hides the composer throughout a pending question', async () => {
    await mount()
    await writeDraft('正在输入的剪辑要求')
    const input = root.querySelector<HTMLElement>('[contenteditable="true"]')!
    input.focus()
    mock.ctx.pendingInteractionsBySession['session-1'] = {
      id: 'deferred-caption',
      kind: 'ask',
      status: 'waiting',
      questions: [
        { id: 'q', header: '字幕', question: '保留原文？', options: [] },
      ],
    }
    await nextTick()
    expect(input.closest<HTMLElement>('.composer-root')?.style.display).toBe(
      'none',
    )
    minimizeTakeover('deferred-caption')
    await nextTick()
    expect(input.closest<HTMLElement>('.composer-root')!.style.display).toBe(
      'none',
    )
    restoreTakeover('deferred-caption')
    delete mock.ctx.pendingInteractionsBySession['session-1']
    await nextTick()
    expect(
      input.closest<HTMLElement>('.composer-root')!.style.display,
    ).not.toBe('none')
    expect(draftValue()).toBe('正在输入的剪辑要求')
  })

  it('shows the approval card in the composer seat for this session', async () => {
    const interaction = {
      id: 'approval-1',
      kind: 'ask',
      status: 'waiting',
      meta: { interaction_type: 'permission' },
      questions: [],
    }
    mock.ctx.pendingInteractionsBySession['session-1'] = interaction
    seedConversation()
    await mount()
    expect(
      root.querySelector('[data-testid="takeover"]')?.getAttribute('data-id'),
    ).toBe('approval-1')
    const approval = root.querySelector('[data-testid="takeover"]')!
    expect(
      approval.closest('[data-testid="editor-agent-composer"]'),
    ).toBeTruthy()
    expect(root.querySelector('[data-testid="timeline"]')).toBeNull()
  })

  it('removes a hydrated approval when it is answered after reopening the dock', async () => {
    const interaction = {
      id: 'approval-1',
      kind: 'ask',
      status: 'waiting',
      meta: { interaction_type: 'permission' },
      questions: [],
    }
    mock.core.mockResolvedValue({ pending: interaction })
    await mount()
    expect(root.querySelector('[data-testid="takeover"]')).toBeTruthy()
    for (const listener of mock.listeners) {
      listener({ event: 'ask_answered', session_id: 'session-1', interaction })
    }
    await nextTick()
    expect(root.querySelector('[data-testid="takeover"]')).toBeNull()
  })

  it('takes all queued references when the dock loads and leaves other sessions queued', async () => {
    cite('session-1', '片段 1 · 00:00–00:03')
    cite('session-2', '片段 3 · 00:08–00:12')
    cite('session-1', '片段 2 · 00:03–00:08')
    requestEditorAgentFocus('composer')
    await mount()
    expect(draftValue()).toBe('')
    expect(trayLabels()).toEqual([
      '片段 1 · 00:00–00:03',
      '片段 2 · 00:03–00:08',
    ])
    expect(document.activeElement).toBe(draftInput())
    sessionId.value = 'session-2'
    await nextTick()
    await vi.waitFor(() =>
      expect(trayLabels()).toEqual(['片段 3 · 00:08–00:12']),
    )
    sessionId.value = 'session-1'
    await nextTick()
    expect(draftValue()).toBe('')
    await vi.waitFor(() =>
      expect(trayLabels()).toEqual([
        '片段 1 · 00:00–00:03',
        '片段 2 · 00:03–00:08',
      ]),
    )
    expect(mock.invokeCore).not.toHaveBeenCalledWith(
      'chat.submit',
      expect.anything(),
    )
  })

  it('keeps the authored text and caret while adding two references with valid wire offsets', async () => {
    await mount()
    await writeDraft('甲乙')
    const view = composerView(root)
    view.dispatch(
      view.state.tr.setSelection(TextSelection.create(view.state.doc, 2)),
    )
    cite('session-1', '开头')
    cite('session-1', '结尾')
    await vi.waitFor(() => expect(trayLabels()).toEqual(['开头', '结尾']))
    expect(draftValue()).toBe('甲乙')
    expect(view.state.selection.from).toBe(2)
    const chips = root.querySelectorAll<HTMLButtonElement>(
      'button[data-kind=timeline]',
    )
    expect(chips).toHaveLength(2)
    chips[0]!.click()
    expect(mock.workspace.revealTimelineReference).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: 'session-1' }),
    )
    agentButton('send').click()
    await vi.waitFor(() =>
      expect(mock.invokeCore).toHaveBeenCalledWith(
        'chat.submit',
        expect.objectContaining({
          content: '甲乙',
          displayContent: '甲乙【开头】【结尾】',
          references: [
            expect.objectContaining({
              kind: 'timeline',
              start: 2,
              end: 6,
              timeline: expect.objectContaining({ start: 2 }),
            }),
            expect.objectContaining({ kind: 'timeline', start: 6, end: 10 }),
          ],
        }),
      ),
    )
  })

  it.each([
    ['before', '处理这一段\n'],
    ['after', '处理这一段'],
  ])(
    'clears only the sent text when the receipt arrives %s references reach the composer',
    async (receiptTiming, submittedText) => {
      await mount()
      const chat = deferOperation('chat.submit')
      await writeDraft(submittedText)
      agentButton('send').click()
      cite('session-1', '片段 1 · 00:02–00:06')
      if (receiptTiming === 'after') await nextTick()
      cite('session-1', '片段 2 · 00:07–00:09')
      admitMessage(submittedClientMessageId())
      chat.resolve({ delivery: 'completed' })
      await vi.waitFor(() =>
        expect(agentButton('send').getAttribute('aria-busy')).toBeNull(),
      )
      await vi.waitFor(() => {
        expect(draftValue()).toBe('')
        expect(trayLabels()).toEqual([
          '片段 1 · 00:02–00:06',
          '片段 2 · 00:07–00:09',
        ])
      })
    },
  )

  it('keeps user changes and appended references together when the previous draft is admitted', async () => {
    await mount()
    const chat = deferOperation('chat.submit')
    await writeDraft('处理这一段')
    agentButton('send').click()
    await writeDraft('处理这一段，再处理结尾')
    cite('session-1', '片段 1 · 00:02–00:06')
    admitMessage(submittedClientMessageId())
    chat.resolve({ delivery: 'completed' })
    await vi.waitFor(() =>
      expect(agentButton('send').getAttribute('aria-busy')).toBeNull(),
    )
    await vi.waitFor(() =>
      expect(trayLabels()).toEqual(['片段 1 · 00:02–00:06']),
    )
    expect(draftValue()).toBe('处理这一段，再处理结尾')
  })

  it('sends a plain editing request without attaching the selected clip', async () => {
    mock.workspace.state.selectedClipId = 'c1'
    await mount()
    await writeDraft('查看工程')
    agentButton('send').click()
    await vi.waitFor(() =>
      expect(mock.invokeCore).toHaveBeenCalledWith(
        'chat.submit',
        expect.objectContaining({ content: '查看工程' }),
      ),
    )
    const call = mock.invokeCore.mock.calls.find(
      ([key]) => key === 'chat.submit',
    )
    expect(call?.[1]).not.toHaveProperty('references')
    expect(trayLabels()).toEqual([])
  })

  it('offers the selected timeline item in the plus menu and keeps it above the editor', async () => {
    mock.workspace.timelineReference = vi.fn((target) => ({
      kind: 'timeline',
      id: 'selected-clip',
      label: '采访开头',
      timeline: {
        sessionId: 'session-1',
        projectId: 'project-1',
        projectName: 'Film',
        revision: 2,
        target,
        start: 1,
        end: 2,
      },
    }))
    await mount()
    const add = root.querySelector<HTMLButtonElement>(
      '[aria-label="添加附件与能力"]',
    )!
    add.click()
    await nextTick()
    const item = document.querySelector<HTMLButtonElement>(
      '[data-testid=attach-selected-timeline]',
    )!
    expect(item.textContent).toContain('添加所选时间线片段')
    item.click()
    await nextTick()
    expect(mock.workspace.timelineReference).toHaveBeenCalledWith({
      kind: 'clip',
      id: 'c1',
    })
    expect(trayLabels()).toEqual(['采访开头'])
    expect(draftValue()).toBe('')
    mock.workspace.state.selectedClipId = null
    add.click()
    await nextTick()
    expect(
      document.querySelector('[data-testid=attach-selected-timeline]'),
    ).toBeNull()
  })

  it('deduplicates and removes a timeline attachment, then sends a reference-only message', async () => {
    await mount()
    cite('session-1', '开头')
    cite('session-1', '开头')
    cite('session-1', '结尾')
    await vi.waitFor(() => expect(trayLabels()).toEqual(['开头', '结尾']))
    root.querySelector<HTMLButtonElement>('.timeline-remove')!.click()
    await nextTick()
    expect(trayLabels()).toEqual(['结尾'])
    expect(draftValue()).toBe('')
    expect(agentButton('send').disabled).toBe(false)
    agentButton('send').click()
    await vi.waitFor(() =>
      expect(mock.invokeCore).toHaveBeenCalledWith(
        'chat.submit',
        expect.objectContaining({
          content: '【结尾】',
          references: [
            expect.objectContaining({
              label: '结尾',
              timeline: expect.objectContaining({ sessionId: 'session-1' }),
            }),
          ],
        }),
      ),
    )
    expect(trayLabels()).toEqual([])
  })

  it('returns a refused send to its own project after switching away and back', async () => {
    await mount()
    cite('session-1', '开头')
    await vi.waitFor(() => expect(trayLabels()).toEqual(['开头']))
    const chat = deferOperation('chat.submit')
    agentButton('send').click()
    sessionId.value = 'session-2'
    await nextTick()
    await writeDraft('另一个工程')
    sessionId.value = 'session-1'
    await nextTick()
    await writeDraft('保留新输入')
    chat.reject(new Error('refused'))
    await vi.waitFor(() => expect(trayLabels()).toEqual(['开头']))
    expect(draftValue()).toBe('保留新输入')
    sessionId.value = 'session-2'
    await nextTick()
    expect(draftValue()).toBe('另一个工程')
    expect(trayLabels()).toEqual([])
  })

  it('sends whole-film work through the same chat as local edits', async () => {
    await mount()
    await writeDraft('看完整片，给我剪辑方案，确认后精剪交付。')
    agentButton('send').click()
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'chat.submit',
      expect.objectContaining({
        sessionId: 'session-1',
        content: '看完整片，给我剪辑方案，确认后精剪交付。',
      }),
    )
    expect(mock.invokeCore).not.toHaveBeenCalledWith(
      'videoProject.startEditRun',
      expect.anything(),
    )
  })

  it('retains the same composer draft across a pending question and restores it on settlement', async () => {
    await mount()
    await writeDraft('还没发送的修改意见')
    mock.ctx.pendingInteractionsBySession['session-1'] = {
      id: 'q1',
      kind: 'ask',
      status: 'waiting',
      questions: [],
    }
    await nextTick()
    expect(
      root.querySelector(
        '[data-testid="editor-agent-composer"] [data-testid="takeover"]',
      ),
    ).toBeTruthy()
    expect(draftValue()).toBe('还没发送的修改意见')
    delete mock.ctx.pendingInteractionsBySession['session-1']
    await nextTick()
    expect(root.querySelector('[data-testid="takeover"]')).toBeNull()
    expect(draftValue()).toBe('还没发送的修改意见')
  })

  it('changes between the two editing permissions on the bound project', async () => {
    mock.invokeCore.mockImplementation(async (key: string, input: any) =>
      key === 'videoProject.editingPermission'
        ? { mode: input.mode ?? 'full' }
        : null,
    )
    await mount()
    const trigger =
      root.querySelector<HTMLButtonElement>('[title="剪辑执行权限"]')!
    expect(trigger.textContent).toContain('完全权限')
    trigger.click()
    await nextTick()
    const items = [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ]
    expect(
      items.map((item) =>
        item.querySelector('.item-label')?.textContent?.trim(),
      ),
    ).toEqual(['完全权限', '完全托管'])
    items[1]!.click()
    await vi.waitFor(() => expect(trigger.textContent).toContain('完全托管'))
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'videoProject.editingPermission',
      { sessionId: 'session-1', mode: 'managed' },
    )
    trigger.click()
    await nextTick()
    document.querySelector<HTMLElement>('[role="menuitem"]')!.click()
    await vi.waitFor(() => expect(trigger.textContent).toContain('完全权限'))
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'videoProject.editingPermission',
      { sessionId: 'session-1', mode: 'full' },
    )
    expect(root.querySelector('[aria-label="退出计划"]')).toBeNull()
  })

  it('shows the current treatment while it is awaiting approval', async () => {
    mock.invokeCore.mockResolvedValue({
      runId: 'run-1',
      state: 'awaiting_approval',
      message: '等待确认',
      treatment: {
        summary: '按讲解主题组织',
        sections: ['开头点题'],
        mustKeep: ['关键演示'],
        pacing: '保留自然换气',
        picture: '口播与演示同步',
      },
    })
    seedConversation()
    await mount()
    await openHistory()
    await openProgress()
    const task = root.querySelector('[aria-label="精剪任务"]')!
    const history = root.querySelector('[data-testid="timeline"]')!
    expect(
      task.compareDocumentPosition(history) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(root.textContent).toContain('按讲解主题组织')
    expect(root.textContent).toContain('关键演示')
  })

  it('seeks to a review issue and resumes the current run', async () => {
    mock.invokeCore.mockImplementation(async (key: string) =>
      key === 'videoProject.editRunStatus'
        ? {
            runId: 'run-1',
            state: 'paused',
            message: '分析已暂停',
            canResume: true,
            issues: [
              {
                code: 'picture-gap',
                start: 3.5,
                end: 4,
                severity: 'warning',
                message: '画面短暂空缺',
              },
            ],
          }
        : { runId: 'run-1', state: 'reviewing', message: '正在审片' },
    )
    await mount()
    await openProgress()
    const button = (label: string) =>
      Array.from(root.querySelectorAll('button')).find((item) =>
        item.textContent?.includes(label),
      )
    button('画面短暂空缺')?.click()
    expect(mock.workspace.applyAgentFocus).toHaveBeenCalledWith({ time: 3.5 })
    button('继续精剪')?.click()
    await Promise.resolve()
    await nextTick()
    expect(mock.invokeCore).toHaveBeenCalledWith('videoProject.editRunAction', {
      sessionId: 'session-1',
      runId: 'run-1',
      action: 'resume',
    })
    expect(root.textContent).toContain('正在审片')
  })

  it('shows completed precision edits as synced to timeline without an adopt step', async () => {
    mock.invokeCore.mockResolvedValue({
      runId: 'run-1',
      state: 'delivered',
      message: '39 个片段已实时写入时间线',
      canAdopt: false,
      canRestore: true,
      canResume: false,
      treatment: {
        summary: '方案',
        mustKeep: [],
        pacing: '慢',
        picture: '沿用',
      },
    })
    await mount()
    await openHistory()
    const task = root.querySelector('[aria-label="精剪任务"]')!
    expect(task.textContent).toContain('剪辑已完成')
    expect(task.textContent).toContain('已同步时间线')
    expect(task.textContent).not.toContain('采用精剪草稿')
    expect(task.textContent).not.toContain('草稿待采用')
  })

  it('restores the automatically adopted film through its own run id and refreshes the project', async () => {
    const run = {
      runId: 'managed-run',
      state: 'delivered',
      permission: 'managed',
      message: '已交付',
      exportPath: 'exports/managed-run.mp4',
      canRestore: true,
    }
    mock.invokeCore.mockImplementation(async (key: string) => {
      if (key === 'videoProject.editRunStatus') return run
      if (key === 'videoProject.editRunAction')
        return { ...run, canRestore: false, exportPath: undefined }
      return null
    })
    mock.workspace.refreshDraft = vi.fn()
    answerConfirmsForTest(() => true)
    await mount()
    await openProgress()
    const restore = [...root.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('恢复剪辑前版本'),
    )
    expect(restore).toBeDefined()
    restore!.click()
    await vi.waitFor(() =>
      expect(mock.invokeCore).toHaveBeenCalledWith(
        'videoProject.editRunAction',
        {
          sessionId: 'session-1',
          runId: 'managed-run',
          action: 'restore',
        },
      ),
    )
    expect(mock.workspace.refreshFromDisk).toHaveBeenCalledWith('session-1')
  })

  it('preserves the reviewed pair after returning to the structure tree and requires a fresh review after adoption fails', async () => {
    const status = {
      runId: 'conflict-run',
      state: 'conflict',
      message: '时间线已有手改',
      canAdopt: true,
    }
    const current = {
      name: '影片',
      projectId: 'p',
      revision: 30,
      clips: [],
      subtitles: [{ id: 's', start: 0, end: 1, text: '用户保留的字幕' }],
      motionScenes: [],
      canvas: { background: '#ffffff' },
      tracks: [],
    }
    const candidate = {
      ...current,
      revision: 29,
      subtitles: [{ ...current.subtitles[0], text: '候选字幕' }],
      canvas: { background: '#000000' },
    }
    mock.workspace.state.sessionId = 'session-1'
    mock.workspace.state.project = current
    mock.workspace.state.draft = {
      runId: 'conflict-run',
      state: 'conflict',
      generation: 2,
      currentProject: current,
      project: candidate,
    }
    mock.workspace.selectView = vi.fn()
    mock.workspace.refreshDraft = vi.fn(async () => {})
    mock.invokeCore.mockImplementation(async (key: string) => {
      if (key === 'videoProject.editRunStatus') return status
      if (key === 'videoProject.editRunAction')
        throw Error('工程版本已变化，请重新比较')
      return null
    })
    await mount()
    await openProgress()
    const button = (label: string) =>
      Array.from(document.body.querySelectorAll('button')).find(
        (el) => el.textContent?.trim() === label,
      )!
    expect(root.textContent).toContain('工程已有手动修改')
    button('比较两版').click()
    await nextTick()
    expect(document.body.textContent).toContain('用户保留的字幕')
    expect(document.body.textContent).toContain('候选字幕')
    expect(button('采用此草稿').disabled).toBe(true)
    button('回看候选草稿').click()
    await nextTick()
    expect(mock.workspace.selectView).toHaveBeenCalledWith('draft')
    expect(
      document.body.querySelector('[aria-label="剪辑对话历史"]'),
    ).toBeNull()
    await openProgress()
    button('比较两版').click()
    await nextTick()
    expect(button('采用此草稿').disabled).toBe(false)
    button('采用此草稿').click()
    await vi.waitFor(() =>
      expect(mock.invokeCore).toHaveBeenCalledWith(
        'videoProject.editRunAction',
        {
          sessionId: 'session-1',
          runId: 'conflict-run',
          action: 'adopt',
          expectedRevision: 30,
        },
      ),
    )
    await vi.waitFor(() =>
      expect(mock.workspace.refreshDraft).toHaveBeenCalled(),
    )
    expect(root.textContent).toContain('工程版本已变化')
    await vi.waitFor(() => expect(button('比较两版').disabled).toBe(false))
    button('比较两版').click()
    await nextTick()
    expect(button('采用此草稿').disabled).toBe(true)
  })

  it('offers an inline retry for a failed precision action and clears it on success', async () => {
    const paused = {
      runId: 'run-1',
      state: 'paused',
      message: '等待继续',
      canResume: true,
    }
    let attempts = 0
    mock.invokeCore.mockImplementation(async (key: string) => {
      if (key === 'videoProject.editRunStatus') return paused
      if (key !== 'videoProject.editRunAction') return null
      if (++attempts === 1) throw new Error('暂时无法读取素材')
      return {
        ...paused,
        state: 'analyzing',
        message: '继续分析',
        canResume: false,
      }
    })
    await mount()
    await openProgress()
    const task = root.querySelector('[aria-label="精剪任务"]')!
    const action = () =>
      Array.from(task.querySelectorAll('button')).find((button) =>
        button.textContent?.includes('继续精剪'),
      )!
    action().click()
    await vi.waitFor(() =>
      expect(task.querySelector('[role="alert"]')?.textContent).toContain(
        '暂时无法读取素材',
      ),
    )
    expect(action().textContent).toContain('重试')
    action().click()
    await vi.waitFor(() => expect(task.textContent).toContain('继续分析'))
    expect(task.querySelector('[role="alert"]')).toBeNull()
  })

  it('updates the task phase when a draft change is announced', async () => {
    let run = { runId: 'run-1', state: 'rough_cut', message: '正在粗剪' }
    mock.invokeCore.mockImplementation(async (key: string) =>
      key === 'videoProject.editRunStatus' ? run : null,
    )
    await mount()
    await openProgress()
    expect(root.textContent).toContain('正在粗剪')
    run = { ...run, state: 'fine_cut', message: '正在精剪' }
    mock.listeners[0]?.({
      event: 'video_edit_draft_changed',
      session_id: 'session-1',
      run_id: 'run-1',
      generation: 2,
    })
    await vi.waitFor(() => expect(root.textContent).toContain('正在精剪'), {
      timeout: 200,
    })
  })

  it('loads the review preview lazily when the user expands details and toggles preview', async () => {
    const status = {
      runId: 'run-1',
      state: 'delivered',
      message: '审片完成并已写入时间线',
      previewPath: 'review/draft.mp4',
      canRestore: true,
    }
    mock.invokeCore.mockResolvedValue(status)
    mock.core.mockImplementation(async (key: string) =>
      key === 'files.mediaUrl'
        ? { url: 'https://example.invalid/preview' }
        : { pending: null },
    )
    await mount()
    await openHistory()
    expect(mock.core).not.toHaveBeenCalledWith(
      'files.mediaUrl',
      expect.anything(),
    )
    const expandBtn = root.querySelector(
      'button[aria-label="展开或收起精剪详情"]',
    ) as HTMLButtonElement
    expandBtn.click()
    await nextTick()
    const previewBtn = root.querySelector(
      '[data-testid="toggle-review-preview"]',
    ) as HTMLButtonElement
    previewBtn.click()
    await Promise.resolve()
    await nextTick()
    await vi.waitFor(() =>
      expect(mock.core).toHaveBeenCalledWith('files.mediaUrl', {
        source: 'project',
        sessionId: 'session-1',
        path: 'review/draft.mp4',
      }),
    )
    expect(root.querySelector('video')?.getAttribute('src')).toBe(
      'https://example.invalid/preview',
    )
  })

  it('supports cancelling an active precision run directly from the studio header', async () => {
    mock.invokeCore.mockImplementation(async (key: string) =>
      key === 'videoProject.editRunStatus'
        ? {
            runId: 'run-1',
            state: 'rough_cut',
            message: '正在按字幕重建时间线',
          }
        : { runId: 'run-1', state: 'cancelled', message: '精剪已取消' },
    )
    await mount()
    await openHistory()
    const cancelBtn = Array.from(root.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === '取消',
    )!
    cancelBtn.click()
    await Promise.resolve()
    await nextTick()
    expect(mock.invokeCore).toHaveBeenCalledWith('videoProject.editRunAction', {
      sessionId: 'session-1',
      runId: 'run-1',
      action: 'cancel',
    })
    // Cancelled non-restorable precision run hides cleanly from the top dock
    expect(
      root.querySelector('[data-testid="editor-current-tasks"]'),
    ).toBeNull()
  })

  it('refreshes precision run status on video_project_changed and preserves paused furthestStage step', async () => {
    let calls = 0
    mock.invokeCore.mockImplementation(async (key: string) => {
      if (key !== 'videoProject.editRunStatus') return null
      calls++
      return {
        runId: 'run-paused',
        state: 'paused',
        furthestStage: 3,
        message: '粗剪阶段暂停',
        canResume: true,
        canRestore: false,
        canAdopt: false,
        canRevise: false,
      }
    })
    await mount()
    await openProgress()
    const stepStates = () =>
      Array.from(root.querySelectorAll('.pr-step')).map((el) =>
        el.getAttribute('data-state'),
      )
    expect(stepStates()).toEqual(['done', 'done', 'active', 'pending'])

    const before = calls
    mock.listeners.forEach((cb) =>
      cb({ event: 'video_project_changed', session_id: 'session-1' }),
    )
    await vi.waitFor(() => expect(calls).toBeGreaterThan(before))
  })

  it('starts scoped revision from the delivered timeline and keeps manual export', async () => {
    mock.invokeCore.mockImplementation(async (key: string) =>
      key === 'videoProject.editRunStatus'
        ? {
            runId: 'run-1',
            state: 'delivered',
            message: '审片通过',
            canRestore: false,
            canRevise: true,
          }
        : { runId: 'run-2', state: 'analyzing', message: '开始返修' },
    )
    await mount()
    await openProgress()
    expect(root.textContent).toContain('完成后从工具栏导出')
    expect(root.textContent).not.toContain('局部返修')
    await writeDraft('把第 2 段剪短')
    agentButton('send').click()
    expect(mock.invokeCore).toHaveBeenCalledWith(
      'chat.submit',
      expect.objectContaining({
        sessionId: 'session-1',
        content: '把第 2 段剪短',
      }),
    )
  })

  it('opens the matching cover group from a link in the project conversation', async () => {
    const view = vi.fn()
    seedConversation()
    await mount(view)
    await openHistory()
    const setId = 'c69bc0b2-aaac-41f4-95cd-b31b789c0fbc'
    const link = document.createElement('a')
    link.href = '#ve-cover-' + setId
    root.querySelector('.dock-body')!.append(link)
    link.click()
    expect(view).toHaveBeenCalledWith(setId)
  })

  it('prefills the project cover request only into an empty draft and waits for Send', async () => {
    await mount()
    requestEditorAgentFocus('composer', 'session-1')
    await vi.waitFor(() => expect(draftValue()).toBe('为当前视频生成封面'))
    requestEditorAgentFocus('composer', 'session-1')
    await nextTick()
    await nextTick()
    expect(draftValue()).toBe('为当前视频生成封面')
    expect(
      mock.invokeCore.mock.calls.some(([op]) => op === 'chat.submit'),
    ).toBe(false)
  })

  it('focuses the composer when navigation asks for it', async () => {
    await mount()
    requestEditorAgentFocus('composer')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(draftInput())
  })

  it('loads context breakdown and triggers /compact directly when clicking the context ring or submitting /compact', async () => {
    const showToast = vi.fn()
    mock.ctx.showToast = showToast
    const sampleBreakdown = {
      sessionId: 'session-1',
      source: 'api_calibrated',
      usedTokens: 242_600,
      contextWindow: 1_000_000,
      ratio: 0.2426,
      remainingTokens: 757_400,
      autoCompactEnabled: true,
      autoCompactAtTokens: 850_000,
      categories: [
        {
          key: 'conversation',
          label: '对话消息',
          tokens: 242_600,
          ratio: 0.2426,
          shareOfUsed: 1,
          detail: '6 轮对话',
        },
      ],
      lastUsage: null,
      canCompact: true,
      isBusy: false,
      isCompacting: false,
      compactDisabledReason: null,
      model: 'GPT-6.2-Sol',
      provider: 'openai_codex',
    }
    mock.invokeCore.mockImplementation(async (key: string) => {
      if (key === 'sessions.contextBreakdown') return sampleBreakdown
      if (key === 'videoProject.editRunStatus') return null
      return {}
    })
    mock.core.mockImplementation(async (key: string) => {
      if (key === 'commands.invoke') {
        return {
          status: 'completed',
          receipt: {
            code: 'compacted',
            message: '已压缩上下文：242.6K → 71.4K',
          },
        }
      }
      return { pending: null }
    })

    await mount()
    await vi.waitFor(() =>
      expect(
        root.querySelector('.context-meter .trigger-pct')?.textContent?.trim(),
      ).toBe('24%'),
    )

    // Clicking the context ring directly triggers builtin.compact without a confirm dialog
    root.querySelector<HTMLButtonElement>('.context-meter .trigger')!.click()
    await vi.waitFor(() =>
      expect(mock.core).toHaveBeenCalledWith(
        'commands.invoke',
        expect.objectContaining({
          sessionId: 'session-1',
          commandId: 'builtin.compact',
          rawInput: '/compact',
        }),
      ),
    )
    expect(showToast).toHaveBeenCalledWith('已压缩上下文：242.6K → 71.4K')

    // Typing /compact in the editor composer also invokes builtin.compact instead of chat.submit
    mock.core.mockClear()
    await writeDraft('/compact')
    agentButton('send').click()
    await vi.waitFor(() =>
      expect(mock.core).toHaveBeenCalledWith(
        'commands.invoke',
        expect.objectContaining({
          sessionId: 'session-1',
          commandId: 'builtin.compact',
          rawInput: '/compact',
        }),
      ),
    )
    expect(
      mock.invokeCore.mock.calls.some(([key]) => key === 'chat.submit'),
    ).toBe(false)
  })
})
