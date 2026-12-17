/**
 * Cutroom Session + Tool + ACP/MCP Host.
 *
 * Registers the Cutroom editing tools, approval/question answerers, and spill
 * middleware used by in-app ACP turns and external MCP clients.
 */

import { join } from 'node:path'
import { UserQuestionDismissed } from '../questions/service'
import { createAskUserQuestionTool } from '../questions'
import { createTodoWriteTool } from '../tools/builtin/todo'
import { createSpillMiddleware } from '../tools/spill'
import { createKeptServices } from './services'
import type { HarnessHostOptions } from './host-core'
import { VideoToolsInstallerHost } from './video-tools-installer'

export type {
  HarnessHostOptions,
  HostEventSink,
  QueuedPrompt,
  QueueActionRefusal,
  RawSessionTap,
  SessionLineage,
  SubmitInput,
  SubmitResult,
} from './host-core'
export { sessionLogStateEvent } from './host-core'
export type { TurnResult } from './scope'

export class HarnessHost extends VideoToolsInstallerHost {
  protected compose(): void {
    this.tools.setApprovalHandler((request) => this.approval.request(request))
    this.approval.setAnswerer(this.pending.approvalAnswerer)
    this.questions.setManagedEditing((agent) =>
      Boolean(this.motionService?.isManaged(agent.id)),
    )
    this.questions.setAnswerer((request) => {
      if (this.eventSink === null && this.taps.size === 0) {
        return Promise.reject(
          new UserQuestionDismissed('no interactive answerer is available'),
        )
      }
      return this.pending.questionAnswerer(request)
    })
    this.tools.register(createAskUserQuestionTool(this.questions))
    this.tools.register(createTodoWriteTool())
    this.tools.postExecute.push(
      createSpillMiddleware({ root: join(this.kept.paths.stateRoot, 'spill') }),
    )
    this.pending.onChange((sessionId) => {
      this.emitHost({
        event: 'control_mode_update',
        session_id: sessionId,
        control: this.controlPayload(sessionId),
      })
    })
  }

  static async create(options: HarnessHostOptions): Promise<HarnessHost> {
    const ref: { host?: HarnessHost } = {}
    const kept = await createKeptServices(options, {
      emit: (event) => ref.host?.emitHost(event),
    })
    const host = new HarnessHost(kept, options)
    ref.host = host
    await host.lifecycle.start(options.watchSkills)
    return host
  }
}
