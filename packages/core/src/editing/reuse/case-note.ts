import { z } from 'zod'
const copy = z
  .string()
  .trim()
  .min(1)
  .max(280)
  .refine(
    (s) =>
      !/[\p{Cc}]|(?:file|https?):\/\/|\/(?:Users|home|private|var|tmp)\/|[a-z]:\\|(?:bearer |sk-|api[_ -]?key\s*=)/iu.test(
        s,
      ),
    'Use a short, non-private description',
  )
export const caseNote = z.strictObject({
  title: copy.refine((x) => x.length <= 64),
  lesson: copy,
  purpose: copy,
  medium: copy,
  technique: copy.optional(),
})
