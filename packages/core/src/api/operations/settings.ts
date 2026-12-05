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
  'webSearch.getConfig': operation(z.tuple([]), (api) =>
    api.webSearch.getConfig(),
  ),
  'webSearch.setConfig': operation(
    z.tuple([
      z
        .object({
          enabled: z.boolean().optional(),
          apiKey: z.string().trim().max(4096).nullable().optional(),
        })
        .strict(),
    ]),
    (api, [input]) => api.webSearch.setConfig(input),
  ),
  'webSearch.test': operation(
    z.union([
      z.tuple([]),
      z.tuple([
        z
          .object({
            apiKey: z.string().trim().max(4096).nullable().optional(),
            query: z.string().trim().min(1).max(200).optional(),
          })
          .strict(),
      ]),
    ]),
    (api, args) => api.webSearch.test(args[0]),
  ),
} as const
