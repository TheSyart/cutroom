import { z } from 'zod'
import {
  loginInput,
  logoutInput,
  pageInput,
  textInput,
} from '../../douyin/response'
import { operation } from './definition'

const page = z.union([z.tuple([]), z.tuple([pageInput])])
export const douyinOperations = {
  'douyin.status': operation(z.tuple([]), (api) => api.douyin.status()),
  'douyin.installOrUpdate': operation(z.tuple([]), (api) =>
    api.douyin.installOrUpdate(),
  ),
  'douyin.installStatus': operation(z.tuple([]), (api) =>
    api.douyin.installStatus(),
  ),
  'douyin.beginLogin': operation(z.tuple([loginInput]), (api, [input]) =>
    api.douyin.beginLogin(input),
  ),
  'douyin.completeLogin': operation(z.tuple([loginInput]), (api, [input]) =>
    api.douyin.completeLogin(input),
  ),
  'douyin.cancelLogin': operation(z.tuple([loginInput]), (api, [input]) =>
    api.douyin.cancelLogin(input),
  ),
  'douyin.logout': operation(z.tuple([logoutInput]), (api, [input]) =>
    api.douyin.logout(input),
  ),
  'douyin.videos': operation(page, (api, args) => api.douyin.videos(args[0])),
  'douyin.videoText': operation(z.tuple([textInput]), (api, [input]) =>
    api.douyin.videoText(input),
  ),
  'douyin.favorites': operation(page, (api, args) =>
    api.douyin.favorites(args[0]),
  ),
} as const
