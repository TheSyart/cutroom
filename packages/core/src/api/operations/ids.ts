import { z } from 'zod'

export const idSchema = z.string().trim().min(1)

export const sessionLogIdSchema = idSchema
  .max(256)
  .refine(
    (value) =>
      /^[A-Za-z0-9_-][A-Za-z0-9_.:-]*$/.test(value) && !value.includes('..'),
    'invalid session id',
  )
