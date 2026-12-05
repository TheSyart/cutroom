import { createHash } from 'node:crypto'
import { createAssistantMessage, createToolResultMessage } from '../llm/message'
import type { ToolExecutionResult } from '../harness/tools/definition'
import type { Session } from '../session-log/session'

/** Keep the provider transcript paired even when independent MCP calls settle out of order. */
export function finishBridgeTool(
  session: Session,
  callSeq: number,
  provider: string,
  result: ToolExecutionResult,
): void {
  const call = session.events[callSeq]
  if (call?.type !== 'tool/call')
    throw new Error('Missing recorded CLI tool call')
  const { turn, step, callId, name, arguments: args } = call.data
  const context = { surfaceOp: 'append' as const, sourceEventSeqs: [callSeq] }
  session.append(
    'assistant/message',
    {
      turn,
      step,
      message: createAssistantMessage({
        source: { provider, model: '' },
        content: [{ type: 'tool-call', id: callId, name, arguments: args }],
      }),
    },
    context,
  )
  session.append(
    'tool/result',
    {
      turn,
      step,
      message: createToolResultMessage({
        callId,
        content: result.content,
        isError: result.isError,
      }),
      ...(result.meta !== undefined ? { meta: result.meta } : {}),
      ...(result.error?.info ? { error: result.error.info } : {}),
    },
    context,
  )
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'mcp/request': {
      callId: string
      connectionId: string
      signature: string
      name: string
      arguments: string
      projectId: string | null
    }
    'mcp/receipt': {
      callId: string
      result: Pick<ToolExecutionResult, 'isError' | 'content' | 'meta'>
    }
  }
}

/** Standalone terminals have a transport connection, but no Cutroom model turn. */
export function beginExternalCall(
  session: Session,
  callId: string,
  connectionId: string,
  name: string,
  args: string,
  projectId: string | null,
): ToolExecutionResult | undefined {
  const signature = createHash('sha256')
    .update(JSON.stringify([name, args]))
    .digest('hex')
  const prior = session.events.find(
    (e) => e.type === 'mcp/request' && e.data.callId === callId,
  )
  if (prior?.type === 'mcp/request') {
    if (prior.data.signature === signature) {
      const receipt = session.events.find(
        (e) => e.type === 'mcp/receipt' && e.data.callId === callId,
      )
      if (receipt?.type === 'mcp/receipt') return receipt.data.result
    }
    const text =
      prior.data.signature !== signature
        ? '此操作 ID 已由另一组参数使用。'
        : '上次调用的结果尚未记录，请回读工程核对。'
    return { isError: true, content: [{ type: 'text', text }] }
  }
  session.append('mcp/request', {
    callId,
    connectionId,
    name,
    arguments: args,
    signature,
    projectId,
  })
}
