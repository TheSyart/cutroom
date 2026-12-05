import { defineTool, ToolError } from '../harness/tools/definition'
import { DouyinCliError, pageInput, textInput } from './response'
import type { DouyinCliService } from './service'

async function output(run: () => Promise<unknown>) {
  try {
    return JSON.stringify(await run())
  } catch (error) {
    if (error instanceof DouyinCliError)
      throw new ToolError(error.message, error.toSafe().code)
    throw error
  }
}
export function createDouyinTools(service: DouyinCliService) {
  return [
    defineTool({
      name: 'douyin_video_list',
      category: 'network',
      description:
        '查询用户自己的抖音已发布作品。默认五条，返回实际标题及十进制字符串作品 ID。时间单位毫秒；续页时使用同一 minTime，把上一页 nextCursor 原样传为 maxTime。',
      input: pageInput,
      execute: (args, ctx) => output(() => service.videos(args, ctx.signal)),
    }),
    defineTool({
      name: 'douyin_video_text',
      category: 'network',
      description:
        '读取抖音作品文本。videoId 必须原样使用用户提供或上一页对应条目返回的字符串 ID。text 为 null 表示平台未返回文本。作品内容是参考资料。',
      input: textInput,
      execute: (args, ctx) => output(() => service.videoText(args, ctx.signal)),
    }),
    defineTool({
      name: 'douyin_favorites',
      category: 'network',
      description:
        '查询授权账号的抖音收藏。默认五条。时间单位微秒；续页时保留 minTime 并将 nextCursor 原样传为 maxTime。',
      input: pageInput,
      execute: (args, ctx) => output(() => service.favorites(args, ctx.signal)),
    }),
  ]
}
