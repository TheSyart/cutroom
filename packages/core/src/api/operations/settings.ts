import { cutroomConfigUpdateSchema } from '../../config/cutroom-config'
import { z } from 'zod'
import { operation, viewOf } from './definition'

export const settingsOperations = {
  'config.get': operation(z.tuple([]), (api) => api.config.get()),
  'config.save': operation(
    z.tuple([
      z
        .union([
          z.string(),
          z.object({ content: z.unknown().optional() }).passthrough(),
        ])
        .optional(),
    ]),
    (api, [input], ctx) => api.config.save(input, viewOf(ctx, 'config.save')),
  ),
  'cutroomConfig.get': operation(z.tuple([]), (api) => api.cutroomConfig.get()),
  'cutroomConfig.update': operation(
    z.tuple([cutroomConfigUpdateSchema]),
    (api, [patch]) => api.cutroomConfig.update(patch),
  ),
} as const
