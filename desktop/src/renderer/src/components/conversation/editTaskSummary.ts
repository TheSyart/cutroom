import type { ChatSnapshot, ToolResultView } from '../../conversation/types'

type RunState = { runId: string; state?: string; deliveredAt?: number }
type Task = {
  first: number
  last: number
  precision: boolean
  delivered: boolean
  deliveredAt?: number
}

/** A precision run can hand off to a hidden turn or resume after an unrelated user request. */
export function editTaskSummaries(
  snapshot: ChatSnapshot,
  busy: boolean,
  current?: RunState | null,
): Map<number, number> {
  const requests = new Set<number>()
  const tails = new Set<number>()
  const precision = new Map<number, { runId?: string; delivered: boolean }>()
  for (const key of snapshot.order) {
    const node = snapshot.nodes.get(key)
    if (!node || node.turn == null) continue
    if (node.kind === 'user' && !node.data.steering) requests.add(node.turn)
    if (node.kind === 'turnTail' && node.data.closingText !== null)
      tails.add(node.turn)
    if (
      node.kind !== 'tool' ||
      ![
        'video_start_precision_edit',
        'video_analyze_workspace',
        'video_finish_draft',
      ].includes(node.data.name)
    )
      continue
    if (!node.data.result || node.data.result.isError) continue
    const result = runInfo(node.data.result)
    const previous = precision.get(node.turn)
    precision.set(node.turn, {
      runId: result?.runId ?? previous?.runId,
      delivered:
        previous?.delivered === true ||
        (node.data.name === 'video_finish_draft' &&
          result?.state === 'delivered'),
    })
  }

  const tasks = new Set<Task>()
  const runs = new Map<string, Task>()
  let task: Task | undefined
  for (const turn of snapshot.timeline.turnOrder) {
    const run = precision.get(turn)
    const resumed = run?.runId ? runs.get(run.runId) : undefined
    if (resumed) task = resumed
    else if (
      !task ||
      requests.has(turn) ||
      (run?.runId && task.precision && !runs.has(run.runId))
    )
      task = { first: turn, last: turn, precision: false, delivered: false }
    task.last = turn
    tasks.add(task)
    if (run) {
      task.precision = true
      if (run.runId) runs.set(run.runId, task)
      if (run.delivered) task.delivered = true
    }
  }
  if (current?.state === 'delivered') {
    const completed = runs.get(current.runId)
    if (completed) {
      completed.delivered = true
      completed.deliveredAt = current.deliveredAt
    }
  }
  const latest = snapshot.timeline.turnOrder.at(-1)
  const summaries = new Map<number, number>()
  for (const t of tasks) {
    const start = snapshot.timeline.turns.get(t.first)?.start
    const end = snapshot.timeline.turns.get(t.last)?.end
    if (!start || end?.data.reason.kind !== 'completed' || !tails.has(t.last))
      continue
    if (t.precision && !t.delivered) continue
    if (t.last === latest && (busy || snapshot.running)) continue
    summaries.set(t.last, Math.max(end.time, t.deliveredAt ?? 0) - start.time)
  }
  return summaries
}

function runInfo(result: ToolResultView): Partial<RunState> | undefined {
  for (const part of result.content) {
    if (part.type !== 'text') continue
    try {
      const data: unknown = JSON.parse(part.text)
      if (data && typeof data === 'object') {
        return {
          runId:
            'runId' in data && typeof data.runId === 'string'
              ? data.runId
              : undefined,
          state:
            'state' in data && typeof data.state === 'string'
              ? data.state
              : undefined,
        }
      }
    } catch {
      /* Partial tool output cannot confirm a delivery. */
    }
  }
}
