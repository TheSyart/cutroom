/**
 * `ask_user_question` (ported from dsh-tool-ask-user): pauses until the
 * host answerer returns the human's answers, then feeds them back as an
 * ordinary tool result.
 */

import { z } from 'zod'
import { defineTool, ToolError, type ToolDefinition } from '../tools/definition'
import type {
  UserAnswers,
  UserQuestionItem,
  UserQuestionService,
} from './service'

const DESCRIPTION =
  'Ask the user one or more structured questions in an interactive card whenever you need confirmation, direction, editorial approach choices, or missing preferences before proceeding. ' +
  'Prefer this tool over writing A/B/C options in plain text. Use a single decision for alternative treatments of the same target. Ask separate decisions for independently reviewing individual captions. Use selection_mode independent_checklist only for actions on disjoint targets, and supply target_ids on each option; do not add an "Other / Custom" option because the UI always displays a dedicated custom input box alongside the options. ' +
  'Give each question and option a stable id. Results include selected_option_ids, selected labels and any custom text.'

const askInput = z.object({
  questions: z
    .array(
      z.looseObject({
        id: z
          .string()
          .describe('Stable id for this question; echoed in the answer.'),
        question: z.string().describe('The specific question to ask the user.'),
        header: z
          .string()
          .describe(
            'Optional short heading for the question, such as "Confirm" or "Choose Mode".',
          )
          .optional(),
        options: z
          .array(
            z.looseObject({
              id: z
                .string()
                .trim()
                .min(1)
                .describe('Stable option id.')
                .optional(),
              label: z.string().describe('Short user-facing option label.'),
              target_ids: z
                .array(z.string().trim().min(1))
                .describe(
                  'Checklist only: stable ids for every item affected by this option, e.g. caption-7.',
                )
                .optional(),
              description: z
                .string()
                .describe('One sentence explaining the tradeoff or impact.')
                .optional(),
            }),
          )
          .describe(
            'Optional choices to show the user. If you recommend one, put it first and append "(Recommended)" to that label.',
          )
          .optional(),
        selection_mode: z
          .enum(['decision', 'independent_checklist'])
          .describe(
            'Choose one strategy by default. Only independent actions with disjoint target_ids can be checked together.',
          )
          .optional(),
        multi_select: z
          .boolean()
          .describe('Legacy field. This alone never enables a checklist.')
          .optional(),
      }),
    )
    .describe('Questions to ask the user before continuing.'),
})

type AskArgs = z.output<typeof askInput>

/** dsh result encoding: `{ answers: [{ id, selected, custom? }] }` in question order. */
export function renderAnswers(
  questions: readonly { id: string }[],
  answers: UserAnswers,
): string {
  const list = questions.flatMap((question) => {
    const answer = answers[question.id]
    if (answer === undefined) return []
    return [
      {
        id: question.id,
        selected: [...answer.selected],
        ...(answer.selectedOptionIds
          ? { selected_option_ids: answer.selectedOptionIds }
          : {}),
        ...(answer.custom === undefined ? {} : { custom: answer.custom }),
      },
    ]
  })
  return JSON.stringify({ answers: list })
}

export function createAskUserQuestionTool(
  service: UserQuestionService,
): ToolDefinition<AskArgs> {
  return defineTool({
    name: 'ask_user_question',
    category: 'planning',
    description: DESCRIPTION,
    input: askInput,
    async execute(args, context) {
      if (context.agent === undefined)
        throw new ToolError(
          'ask_user_question requires a calling agent',
          'NO_AGENT',
        )
      const questions: UserQuestionItem[] = args.questions.map((question) => ({
        id: question.id,
        question: question.question,
        ...(question.header === undefined ? {} : { header: question.header }),
        ...(question.options === undefined
          ? {}
          : {
              options: question.options.map((o) => ({
                ...(o.id === undefined ? {} : { id: o.id }),
                label: o.label,
                ...(o.target_ids === undefined
                  ? {}
                  : { targetIds: o.target_ids }),
                ...(o.description === undefined
                  ? {}
                  : { description: o.description }),
              })),
            }),
        ...(question.selection_mode === undefined
          ? {}
          : { selectionMode: question.selection_mode }),
      }))
      const result = await service.ask({
        agent: context.agent,
        callId: context.callId,
        questions,
        signal: context.signal,
      })
      switch (result.outcome) {
        case 'cancelled':
          throw new ToolError(
            'ask_user_question was aborted before the user answered',
            'ASK_ABORTED',
          )
        case 'unavailable':
          throw new ToolError(
            'no user-questions answerer is available',
            'NO_PROVIDER',
          )
        case 'answered':
          return {
            content: renderAnswers(questions, result.answers),
            meta: { answers: structuredClone(result.answers) },
          }
      }
    },
  })
}
