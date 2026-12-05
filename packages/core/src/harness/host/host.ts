/** The Cutroom conversation host owns the model loop, project tools, approvals and durable history. */

import { join } from 'node:path'
import type { Agent } from '../agent/agent'
import { agentInstructionsMiddleware } from '../prompt/agent-instructions'
import { UserQuestionDismissed } from '../questions/service'
import { askNarrative } from '../../editing/narrative-review'
import { createSkillTool, skillMiddleware } from '../tools/builtin/skill'
import { createTodoWriteTool } from '../tools/builtin/todo'
import {
  createWebSearchTool,
  installWebSearchPromptSection,
} from '../tools/builtin/web-search'
import { createAskUserQuestionTool } from '../questions'
import { createMemoryTool, memoryMiddleware } from '../memory/memory'
import { ToolError } from '../tools/definition'
import {
  fallbackConfigMiddleware,
  fallbackErrorMiddleware,
  type ModelPolicySource,
} from '../agent/model-policy'
import { retryMiddleware } from '../agent/retry'
import { createRepeatReminder } from '../tools/repeat-reminder'
import { createSpillMiddleware } from '../tools/spill'
import { installLinkGuidancePromptSection } from './link-guidance'
import { createKeptServices } from './services'
import type { HarnessHostOptions } from './host-core'
import { SessionTurnRunnerHost } from './session-turn-runner'

export type {
  HarnessHostOptions,
  HookConfigPort,
  HostEventSink,
  QueuedPrompt,
  RawSessionTap,
  SubmitInput,
  SubmitResult,
} from './host-core'
export { sessionLogStateEvent } from './host-core'
export type { QueueActionRefusal } from './host-core'
export type { TurnResult } from './scope'

export class HarnessHost extends SessionTurnRunnerHost {
  protected compose(): void {
    const { tools, prompt, middleware } = this
    this.tools.setApprovalHandler((request) => this.approval.request(request))
    // A background turn nobody watches gets its approvals and questions
    // rejected at once instead of waiting on a card (KRN-01).
    this.approval.setAnswerer(this.pending.approvalAnswerer)
    this.questions.setManagedEditing((agent) =>
      Boolean(this.motionService?.isManaged(agent.id)),
    )
    this.questions.setAnswerer((request) => {
      const background = this.autoRejecting(request.agent)
      if (background === undefined) {
        if (this.eventSink === null && this.taps.size === 0)
          return Promise.reject(
            new UserQuestionDismissed('no interactive answerer is available'),
          )
        return this.pending.questionAnswerer(request)
      }
      const plan = request.intent?.kind === 'plan-review'
      background.rejected.push(plan ? 'plan review' : 'ask_user_question')
      if (plan) background.planRejected = true
      return Promise.reject(
        new UserQuestionDismissed(
          'nobody can answer during a background turn; it was rejected',
        ),
      )
    })
    this.planMode.setReviewer(
      async ({
        agent,
        callId,
        plan,
        title,
        signal,
        execution,
        narrativeReview,
      }) => {
        if (narrativeReview)
          return askNarrative(
            this.questions,
            { agent, callId, signal },
            narrativeReview,
            plan,
          )
        if (execution)
          return {
            kind: 'keep-planning',
            feedback: '当前会话无法确认执行明细所属工程。',
          }
        const inPlanMode = this.isPlanModeActive(agent)
        const subject = title === undefined ? 'this plan' : `"${title}"`
        const outcome = await this.questions.ask({
          agent,
          callId,
          signal,
          intent: { kind: 'plan-review', approve: 'Approve' },
          questions: [
            {
              id: 'plan-review',
              header: 'Plan review',
              question: inPlanMode
                ? `Approve ${subject} and leave plan mode?`
                : `Approve ${subject}?`,
              detail: plan,
              options: [
                {
                  label: 'Approve',
                  description: inPlanMode
                    ? 'Leave plan mode; the plan is carried out from the next step.'
                    : 'Carry out the proposed treatment.',
                },
                {
                  label: 'Keep planning',
                  description: inPlanMode
                    ? 'Stay in plan mode; feedback goes back to the model.'
                    : 'Return feedback and revise the proposed treatment.',
                },
              ],
            },
          ],
        })
        if (outcome.outcome !== 'answered') return { kind: outcome.outcome }
        const review = outcome.answers['plan-review']
        if (
          review?.selected.length === 1 &&
          review.selected[0] === 'Approve' &&
          review.custom === undefined
        ) {
          return { kind: 'approved' }
        }
        return {
          kind: 'keep-planning',
          ...(review?.custom === undefined ? {} : { feedback: review.custom }),
        }
      },
    )
    // Prompt: persona and variables.
    prompt.variable('model', ({ agent }) =>
      agent === undefined ? undefined : this.modelLabel(),
    )
    prompt.variable(
      'cwd',
      ({ agent }) => agent?.session.cwd ?? this.chatWorkspace(),
    )
    prompt.section({ name: 'persona', order: 0, text: this.personaText() })
    // The model and working directory change per session and on a model
    // switch: they live in the runtime context, never in the system prompt
    // prefix (provider prefix cache, replayed reasoning signatures).
    prompt.context({
      name: 'session:environment',
      order: 100,
      text: ({ agent }) =>
        agent === undefined
          ? ''
          : `Current model: ${this.modelLabel(agent)}. Working directory: ${JSON.stringify(agent.session.cwd ?? this.chatWorkspace())}.`,
    })
    installLinkGuidancePromptSection(prompt)
    this.sandbox.install(prompt)
    this.approval.install(prompt)
    this.planMode.install(prompt, middleware)
    prompt.tools(({ agent }) => tools.schemas(agent))
    // Tools.
    tools.register(createAskUserQuestionTool(this.questions))
    tools.register(createTodoWriteTool())
    tools.register(this.planMode.tool())
    const skills = {
      loaderFor: (agent: Agent | undefined) => this.skillsLoaderFor(agent),
    }
    tools.register(createSkillTool(skills))
    tools.register(
      createMemoryTool({
        memory: this.kept.sharedMemory,
        projects: this.kept.projectStore,
        sessionEntry: (agent) => this.entryFor(agent),
        approval: this.approval,
      }),
    )
    const webSearchVisible = () => this.kept.webSearchConfig.isActive()
    tools.register(
      createWebSearchTool(
        () => {
          const { key } = this.kept.webSearchConfig.resolveApiKey()
          if (!key) {
            throw new ToolError(
              'DeepSeek 联网搜索尚未配置 API Key，请在「设置 › 网络搜索」中填写后重试。',
              'WEB_SEARCH_UNAVAILABLE',
            )
          }
          return this.kept.webSearchConfig.createBackend(key)
        },
        { source: 'DeepSeek Search' },
      ),
      { visible: webSearchVisible },
    )
    installWebSearchPromptSection(prompt, {
      visible: webSearchVisible,
      fetchEnabled: false,
    })
    middleware.preStep.push(
      agentInstructionsMiddleware({
        globalDir: this.kept.paths.stateRoot,
        globalDisplay: '~/.emperor/AGENTS.md',
      }),
    )
    middleware.preStep.push(
      memoryMiddleware({
        memory: this.kept.sharedMemory,
        projects: this.kept.projectStore,
        sessionEntry: (agent) => this.entryFor(agent),
      }),
    )
    middleware.preStep.push(
      skillMiddleware(
        skills,
        (agent) => tools.get('skill', agent) !== undefined,
      ),
    )
    this.compaction.install(middleware)
    middleware.requestError.push(retryMiddleware())
    // Saved model execution policy: fallback after retries give up.
    const modelPolicy: ModelPolicySource = {
      policy: () => this.kept.modelConfig.policy,
    }
    middleware.requestError.push(fallbackErrorMiddleware(modelPolicy, this.llm))
    middleware.requestConfig.push(fallbackConfigMiddleware(this.llm))
    // Task budget (KRN-03): every request's usage, failed attempts too, is
    // charged to its root task; a spent budget ends the turn before its
    // next step (the policy's cost cap, now over the whole task).
    middleware.requestEnd.push(({ agent, provider, usage, attempt }) => {
      this.taskTreeOf(agent).charge({ routeId: provider, usage }, attempt)
    })
    middleware.budget.push(({ agent, step }) =>
      this.taskTreeOf(agent).check(agent, step),
    )
    const reminder = createRepeatReminder()
    middleware.preStep.push(reminder.preStep)
    tools.postExecute.push(reminder)
    tools.postExecute.push(
      createSpillMiddleware({ root: join(this.kept.paths.stateRoot, 'spill') }),
    )
    // Pending interactions change the control payload.
    this.pending.onChange((sessionId) => {
      this.emitHost({
        event: 'control_mode_update',
        session_id: sessionId,
        control: this.controlPayload(sessionId),
      })
    })
  }

  /** A built-in tool's group on 能力 › 工具, if it has one. */
  static async create(options: HarnessHostOptions): Promise<HarnessHost> {
    // Kept services call back into the host, which exists only after they do.
    const ref: { host?: HarnessHost } = {}
    const kept = await createKeptServices(options, {
      emit: (event) => ref.host?.emitHost(event),
    })
    const host = new HarnessHost(kept, options)
    ref.host = host
    await host.lifecycle.start(options.watchSkills)
    return host
  }

  // ── composition ──────────────────────────────────────────────────────
}
