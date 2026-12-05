import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import type { PlatformRegistry } from './registry'

const publishInput = z
  .object({
    platform: z.string().trim().min(1).max(32),
    videoPath: z.string().trim().min(1).max(4096),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).optional(),
    topics: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
    coverPath: z.string().trim().min(1).max(4096).optional(),
  })
  .strict()

export function createPlatformTools(platforms: PlatformRegistry) {
  return [
    defineTool({
      name: 'platform_list',
      category: 'network',
      description:
        '列出已注册的开放平台及其本机授权状态、CLI 版本、更新情况与实际能力边界。发布前先调用；capabilities.publish=false 表示该平台当前没有可用发布命令。',
      input: z.object({}).strict(),
      execute: async (_args, ctx) =>
        JSON.stringify({ platforms: await platforms.list(ctx.signal) }),
    }),
    defineTool({
      name: 'platform_publish',
      category: 'network',
      description:
        '通过已授权的开放平台发布成片。先调用 platform_list 检查 capabilities.publish，再用通用 video_export 导出本地 MP4，并把导出路径原样传给 videoPath。平台没有发布能力时会如实返回 unavailable，不做匿名上传或伪造回执。',
      input: publishInput,
      isConcurrencySafe: () => false,
      execute: async (args, ctx) => {
        if (!platforms.get(args.platform))
          throw new ToolError(
            '未注册的开放平台：' + args.platform,
            'platform_unknown',
          )
        try {
          return JSON.stringify(
            await platforms.publish(
              args.platform,
              {
                videoPath: args.videoPath,
                title: args.title,
                ...(args.description !== undefined
                  ? { description: args.description }
                  : {}),
                ...(args.topics !== undefined ? { topics: args.topics } : {}),
                ...(args.coverPath !== undefined
                  ? { coverPath: args.coverPath }
                  : {}),
              },
              ctx.signal,
            ),
          )
        } catch (error) {
          if (ctx.signal?.aborted) throw error
          throw new ToolError(
            error instanceof Error ? error.message : '平台发布失败。',
            'platform_publish_failed',
          )
        }
      },
    }),
  ]
}
