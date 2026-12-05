import { z } from 'zod'

const gain = z.number().finite().min(0).max(1)
const seconds = z.number().finite().min(0).max(30)
export const clipGainKeyframesSchema = z
  .array(
    z
      .object({
        sourceTime: z.number().finite().min(0).max(86_400),
        gain,
      })
      .strict(),
  )
  .min(1)
  .max(128)
  .refine((points) =>
    points.every(
      (point, index) =>
        !index || point.sourceTime > points[index - 1]!.sourceTime,
    ),
  )

export const clipDuckingSchema = z
  .object({
    roles: z
      .array(z.enum(['narration', 'dialogue']))
      .min(1)
      .max(2)
      .refine((roles) => new Set(roles).size === roles.length),
    gain,
    attack: seconds,
    release: seconds,
  })
  .strict()
