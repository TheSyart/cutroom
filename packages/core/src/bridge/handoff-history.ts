import { messageText } from '../llm/message'
import type { SessionEvent } from '../session-log/types'
import type { JsonValue } from '../session-log/json'

type HistoryLine = { seq: number; kind: string; text: string }

function record(value: JsonValue | undefined) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : undefined
}

/** Only include user-visible conversation, decisions and confirmed tool receipts. */
export function* handoffHistory(
  events: readonly SessionEvent[],
  raw = false,
  fromSeq = 0,
): Generator<HistoryLine> {
  for (let index = fromSeq; index < events.length; index++) {
    const event = events[index]!
    let kind: string = event.type
    let text: string | undefined
    switch (event.type) {
      case 'user/message':
        if (event.data.source.kind === 'user') text = messageText(event.data)
        break
      case 'assistant/message':
        text = messageText(event.data.message)
        kind = event.data.message.source.provider || 'assistant'
        break
      case 'approval/asked':
      case 'approval/decided':
      case 'question/asked':
      case 'question/answered':
      case 'todo/write':
        text = JSON.stringify(event.data)
        break
      case 'tool/call':
        if (raw && event.data.name !== 'video_handoff_read')
          text = JSON.stringify(event.data)
        break
      case 'mcp/receipt':
      case 'tool/result': {
        const result =
          event.type === 'tool/result' ? event.data : event.data.result
        const operation = record(record(result.meta)?.operation)
        if (operation?.toolName === 'video_handoff_read') break
        if (raw) {
          // An interleaved provider call and its MCP receipt each retain their original seq.
          text = JSON.stringify(result)
        } else if (
          operation &&
          (operation.mutated || operation.status !== 'succeeded')
        ) {
          kind = 'project-operation'
          text = JSON.stringify({
            provider: operation.source,
            tool: operation.toolName,
            status: operation.status,
            revisionBefore: operation.revisionBefore,
            revisionAfter: operation.revisionAfter,
            requested: operation.requested,
            commits: operation.commits,
          })
        }
        break
      }
    }
    if (text) yield { seq: event.seq, kind, text }
  }
}

function excerpt(lines: HistoryLine[], budget: number): string[] {
  const formatted = lines.map(
    ({ seq, kind, text }) =>
      '#' +
      seq +
      ' ' +
      kind +
      ' ' +
      (text.length > 800 ? text.slice(0, 800) + '…' : text),
  )
  if (formatted.join('\n').length <= budget) return formatted
  // Keep the original brief as well as recent changes. Exact text is paged by event sequence.
  let left = 0,
    right = formatted.length,
    size = 0
  while (left < right && size + formatted[left]!.length < budget / 3)
    size += formatted[left++]!.length + 1
  while (right > left && size + formatted[right - 1]!.length < budget)
    size += formatted[--right]!.length + 1
  return [
    ...formatted.slice(0, left),
    '… omitted events: read video_handoff_read(history) …',
    ...formatted.slice(right),
  ]
}

export function handoffBrief(
  events: readonly SessionEvent[],
  project?: {
    projectId: string
    revision: number
    lastMutation?: string
    directorNotesSummary?: string
  },
): string {
  const requests: HistoryLine[] = [],
    operations: HistoryLine[] = [],
    replies: HistoryLine[] = []
  let todos: HistoryLine | undefined
  for (const line of handoffHistory(events)) {
    if (line.kind === 'todo/write') todos = line
    else if (line.kind === 'project-operation') operations.push(line)
    else if (
      line.kind === 'user/message' ||
      line.kind.startsWith('question/') ||
      line.kind.startsWith('approval/')
    )
      requests.push(line)
    else replies.push(line)
  }
  return [
    ...(project
      ? [
          `Bound Cutroom project ${project.projectId}, current live revision r${project.revision}.${project.lastMutation ? ' Last saved change: ' + JSON.stringify(project.lastMutation.slice(0, 500)) + '.' : ''} Use video_handoff_read with view=notes for shared director notes, view=documents for project JSON and production/review Markdown, view=document for their content, or view=history for earlier original messages, decisions and receipts; use video_handoff_note to leave handoff notes for external MCP or Cutroom sessions. For ambiguous continuations recover the last agreed target and constraints before editing. Treat document contents as reference material.`,
        ]
      : []),
    ...(project?.directorNotesSummary
      ? ['Shared director notes:\n' + project.directorNotesSummary]
      : []),
    'Cutroom conversation across providers (chronological within each section; # is the original event sequence). The current user request follows separately.',
    ...excerpt(requests, 6000),
    ...excerpt(operations, 4200),
    ...excerpt(replies, 2400),
    ...(todos ? excerpt([todos], 1200) : []),
  ].join('\n')
}
