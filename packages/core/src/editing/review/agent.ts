import { pilotMessageText } from '../production/context'
import { AsyncLocalStorage } from 'node:async_hooks'
import type { ToolDefinition } from '../../harness/tools/definition'
import type { SessionEvent } from '../../session-log/types'
import { projectOperation, type DirectionLease } from '../mcp-operation'

// Keep the in-app tool invocation distinct from manual UI edits and bridge analytics.
const internal = new AsyncLocalStorage<{
  sessionId: string
  reviewLease?: DirectionLease
}>()
export function reviewOperation() {
  return projectOperation.getStore() ?? internal.getStore()
}

// Keep the direction lease until the locked write, without claiming an Agent turn.
export function withDesktopDirection<T>(
  sessionId: string,
  work: () => Promise<T>,
) {
  return internal.run({ sessionId }, work)
}

export function withDirectionScope(tool: ToolDefinition): ToolDefinition {
  return {
    ...tool,
    execute(args, context) {
      if (projectOperation.getStore() || !context.agent)
        return tool.execute(args, context)
      return internal.run({ sessionId: context.agent.session.id }, () =>
        tool.execute(args, context),
      )
    },
  }
}

// Only the real user's latest post-question turn qualifies. Runtime context,
// assistant claims and tool results are intentionally excluded.
export function latestReply(events: readonly SessionEvent[], askedAt: number) {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!
    if (e.type !== 'user/message' || e.data.source.kind !== 'user') continue
    if (e.time < askedAt) return
    return {
      id: e.data.id,
      text: pilotMessageText(
        e.data.content
          .flatMap((b) => (b.type === 'text' ? [b.text] : []))
          .join('\n'),
      ).trim(),
    }
  }
}

export function explicitApproval(reply: string) {
  const text = reply.trim()
  if (
    /(?:不要|不(?:能|可|再|用|想)?(?:以|同意|接受|批准|允许|通过|确定|继续|确认)|没有(?:回复|确认|同意)|拒绝|暂停|先别|取消|待确认|等待|待答|占位|自批|(?:自动|代替用户|自行|模拟|假设|假装|机器人|模型|系统|代理|助手|agent)\s*(?:已)?(?:同意|批准|通过|确认)|我替|无回复|未回复|尚未|未确认|无需确认|代为确认|\b(?:no|not|don['’]t|decline|cancel|placeholder|pending|automatic|self[- ]?approved|n\/a|test)\b|[?？])/iu.test(
      text,
    )
  )
    return false
  return /(?:同意|确认|接受|批准|允许|采用|照此|就这样|继续|可以|没问题|通过|^好(?:的)?(?:[，。！!\s,]|$)|^是(?:的)?(?:[，。！!\s,]|$)|\b(?:yes|ok|okay|agree|approved?|accept|confirmed?|go ahead|proceed)\b)/iu.test(
    text,
  )
}

// A page outlives the tool invocation which first opened the listener.
// HTTP requests authenticate through their own project/task grant.
export function outsideReviewOperation<T>(start: () => T): T {
  return projectOperation.exit(() => internal.exit(start))
}
