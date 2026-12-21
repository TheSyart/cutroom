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
        'List registered publishing platforms, local authorization status, CLI version, updates and available capabilities. Check before publishing. A platform with capabilities.publish=false has no working publish command.',
      input: z.object({}).strict(),
      execute: async (_args, ctx) =>
        JSON.stringify({ platforms: await platforms.list(ctx.signal) }),
    }),
    defineTool({
      name: 'platform_publish',
      category: 'network',
      description:
        'Publish an approved video through an authorized platform. Call platform_list to verify capabilities.publish first, then export a local MP4 with video_export and pass its exact path as videoPath. An unsupported platform returns unavailable. Never upload anonymously or invent a receipt.',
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
