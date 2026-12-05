import { z } from 'zod'
import { operation } from './definition'

const platform = z
  .object({
    platform: z.string().trim().min(1).max(32),
  })
  .strict()
const login = platform.extend({ loginId: z.string().uuid() }).strict()
const logout = platform.extend({ confirmed: z.literal(true) }).strict()

export const platformOperations = {
  'platform.list': operation(z.tuple([]), (api) => api.platforms.list()),
  'platform.beginLogin': operation(z.tuple([login]), (api, [input]) =>
    api.platforms.beginLogin(input.platform, input.loginId),
  ),
  'platform.completeLogin': operation(z.tuple([login]), (api, [input]) =>
    api.platforms.completeLogin(input.platform, input.loginId),
  ),
  'platform.cancelLogin': operation(z.tuple([login]), (api, [input]) =>
    api.platforms.cancelLogin(input.platform, input.loginId),
  ),
  'platform.logout': operation(z.tuple([logout]), (api, [input]) =>
    api.platforms.logout(input.platform),
  ),
  'platform.installOrUpdate': operation(z.tuple([platform]), (api, [input]) =>
    api.platforms.installOrUpdate(input.platform),
  ),
  'platform.installStatus': operation(z.tuple([platform]), (api, [input]) =>
    api.platforms.installStatus(input.platform),
  ),
} as const
