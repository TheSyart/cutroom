import { z } from 'zod'
import type {
  EditingTodoStage,
  TodoBoardPayload,
  TodoItem,
} from '../../../session-log/types'
import { defineTool, ToolError, type ToolDefinition } from '../definition'

const stageEnum = z.enum([
  'diagnose',
  'align',
  'cut',
  'audit',
  'captions',
  'motion',
  'deliver',
])

const todoItemInput = z.object({
  content: z
    .string()
    .trim()
    .min(1)
    .max(240)
    .describe('Short step label in the editing workflow.'),
  status: z
    .enum(['pending', 'in_progress', 'completed'])
    .describe('Step status: pending, in_progress, or completed.'),
  stage: stageEnum
    .optional()
    .describe(
      'Optional canonical editing stage (`captions` unlocks the subtitle detail sheet shortcut on the progress strip).',
    ),
})

const todoWriteInput = z.object({
  approach: z
    .string()
    .trim()
    .max(400)
    .optional()
    .describe(
      'Concise 1–2 sentence overall editing approach (narrative focus, cut rules, caption/motion strategy). Provide on the first call or when direction changes; omitted values inherit the previous approach.',
    ),
  title: z
    .string()
    .trim()
    .max(120)
    .optional()
    .describe('Optional short title for this workflow.'),
  todos: z
    .array(todoItemInput)
    .max(20)
    .describe(
      'Complete ordered list of workflow steps (replaces the previous list).',
    ),
})

export type TodoWriteArgs = z.output<typeof todoWriteInput>

const DESCRIPTION =
  'Record and update the editing workflow progress strip and overall editing approach (`approach` + `todos`). ' +
  'Send the ENTIRE `todos` list every call — it replaces the previous list. ' +
  'For multi-step video editing work, call this at the start with a concise `approach` (overall editing idea) and the applicable workflow steps (`diagnose` → `align` → `cut` → `audit` → `captions` → `motion` → `deliver`; set `stage: "captions"` on the subtitle step). ' +
  'Keep statuses live (`in_progress` when starting a step, `completed` right when finished). Skip for trivial single-step tweaks.'

function latestBoard(
  events: ReadonlyArray<{ type: string; data: unknown }>,
): TodoBoardPayload | undefined {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (event?.type === 'turn/start') break
    if (
      event?.type === 'todo/write' &&
      event.data &&
      typeof event.data === 'object'
    ) {
      return event.data as TodoBoardPayload
    }
  }
  return undefined
}

export function createTodoWriteTool(): ToolDefinition<TodoWriteArgs> {
  return defineTool({
    name: 'todo_write',
    category: 'planning',
    description: DESCRIPTION,
    input: todoWriteInput,
    async execute(args, context) {
      if (context.agent === undefined) {
        throw new ToolError('todo_write requires a calling agent', 'NO_AGENT')
      }
      const prev =
        args.todos.length > 0
          ? latestBoard(context.agent.session.events)
          : undefined
      const title = args.title || prev?.title
      const approach = args.approach || prev?.approach
      const todos: TodoItem[] = args.todos.map((item) => ({
        content: item.content,
        status: item.status,
        ...(item.stage ? { stage: item.stage as EditingTodoStage } : {}),
      }))
      const payload: TodoBoardPayload = {
        ...(title ? { title } : {}),
        ...(approach ? { approach } : {}),
        todos,
      }
      context.agent.session.append('todo/write', payload)

      const completed = todos.filter((t) => t.status === 'completed').length
      const inProgress = todos.filter((t) => t.status === 'in_progress').length
      const pending = todos.length - completed - inProgress
      return {
        content: `Updated todo list: ${pending} pending, ${inProgress} in progress, ${completed} completed.`,
        meta: {
          ...(title ? { title } : {}),
          ...(approach ? { approach } : {}),
          todos: todos.map((t) => ({ ...t })),
        },
      }
    },
  })
}
